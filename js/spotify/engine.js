/* Spotify-Motor (läuft nur im Soundboard am PC): fragt Spotify ab, führt Befehle aus und verteilt den Stand
   an die Spotify-Seiten (anderer Tab per BroadcastChannel, Handys/iPads über den Raum).
   Spotify begrenzt Entwickler-Apps mit einem nicht genau genannten Kontingent. Deshalb wird nur abgefragt,
   solange jemand zuschaut, selten, und der Fortschritt wird auf den Seiten selbst weitergerechnet. */
const SPOT={state:{auth:false},timer:0,pause:0,seen:0,q:Promise.resolve()};
const spWatching=()=>Date.now()-SPOT.seen<35000||conns.some(c=>c.open&&c.ok&&c.panel==='mu');
const spClamp=(v,a,b)=>Math.min(b,Math.max(a,v));

function spPublish(st){
  SPOT.state=st;
  bcl.postMessage({t:'sps',d:st});
  conns.forEach(c=>c.open&&c.ok&&c.panel==='mu'&&c.send({t:'sps',d:st}));
}
const spSend=cn=>cn?cn.send({t:'sps',d:SPOT.state}):bcl.postMessage({t:'sps',d:SPOT.state});

/* Antwort von GET /v1/me/player in das, was die Seiten brauchen */
function spMap(j){
  if(!j||!j.device)return{auth:true,on:false};
  const it=j.item||{},ep=it.type==='episode',al=ep?it.show:it.album,img=(al?.images||it.images||[]);
  return{auth:true,on:true,playing:!!j.is_playing,ts:Date.now(),prog:j.progress_ms||0,dur:it.duration_ms||0,
    id:it.id||'',title:it.name||(j.currently_playing_type==='ad'?'Werbung':'–'),
    artist:ep?(it.show?.name||''):(it.artists||[]).map(a=>a.name).join(', '),artist1:ep?'':(it.artists?.[0]?.name||''),
    album:ep?'Podcast':(it.album?.name||''),
    cover:(img.find(i=>i.width&&i.width<=320&&i.width>=200)||img[1]||img[0]||{}).url||'',
    dev:j.device.name,vol:j.device.volume_percent??null,volOk:j.device.supports_volume!==false,
    shuffle:!!j.shuffle_state,repeat:j.repeat_state||'off',ad:j.currently_playing_type==='ad',left:spDaysLeft()};
}

async function spApi(method,path){
  if(Date.now()<SPOT.pause){const e=new Error('wait');e.code=SPOT.why||'rate';e.retry=Math.ceil((SPOT.pause-Date.now())/1000);throw e}
  let tok=await spAccess();if(!tok){const e=new Error('noauth');e.code='noauth';throw e}
  let r;
  for(let i=0;i<2;i++){
    r=await fetch('https://api.spotify.com'+path,{method,headers:{Authorization:'Bearer '+tok}});
    if(r.status!==401||i)break;
    tok=await spAccess(true);if(!tok)break;          // Token trotz Gültigkeit abgelehnt: einmal erzwungen erneuern
  }
  if(r.status===429){
    let reason='';try{reason=(await r.json()).error?.reason||''}catch{}
    const quota=reason==='QUOTA_EXCEEDED',ra=+r.headers.get('Retry-After')||(quota?900:30);
    SPOT.pause=Date.now()+ra*1000;SPOT.why=quota?'quota':'rate';
    const e=new Error('429');e.code=SPOT.why;e.retry=ra;throw e}
  if(r.status===204)return null;
  if(!r.ok){let reason='';try{reason=(await r.json()).error?.reason||''}catch{}
    const e=new Error('HTTP '+r.status);e.status=r.status;e.reason=reason;throw e}
  const t=await r.text();return t?JSON.parse(t):null;
}

/* Fehler in einen Code für die Seiten übersetzen (die Texte stehen in js/spotify/player.js) */
function spErrCode(e){
  if(e.code==='invalid_grant'||e.code==='invalid_client'||e.code==='invalid_request')return'expired';
  if(['noauth','quota','rate'].includes(e.code))return e.code;
  if(e.status===401)return'noauth';
  if(e.status===403)return e.reason==='PREMIUM_REQUIRED'?'premium':'forbidden';
  if(e.status===404)return'nodevice';
  return'net';
}
const spFail=e=>spPublish({...SPOT.state,auth:!!spTok(),err:spErrCode(e),retry:e.retry?Date.now()+e.retry*1000:0,left:spDaysLeft()});

/* Abfragen: nur wenn jemand zuschaut; spielt etwas, kurz vor Titelende erneut (Titelwechsel), sonst selten */
const spSoon=ms=>{clearTimeout(SPOT.timer);SPOT.timer=setTimeout(spPoll,ms)};
async function spPoll(){
  clearTimeout(SPOT.timer);let next=15000;
  if(guest||MOB)return spSoon(30000);        // nur der Host-PC fragt Spotify ab, nie ein Raum-Gast
  if(!spTok()){const st={auth:false,err:SPOT.state.err==='expired'?'expired':undefined};   // „abgelaufen“ bleibt sichtbar, bis neu verbunden wird
    if(SPOT.state.auth||SPOT.state.err!==st.err)spPublish(st);return spSoon(20000)}
  if(spWatching()&&Date.now()>=SPOT.pause){
    try{spPublish(spMap(await spApi('GET','/v1/me/player')))}catch(e){spFail(e)}
    const s=SPOT.state;
    next=s.playing&&s.dur?spClamp(s.dur-s.prog-(Date.now()-s.ts)+500,1500,6000):s.playing?6000:10000;
  }else if(Date.now()<SPOT.pause)next=Math.max(2000,SPOT.pause-Date.now()+500);
  spSoon(next);
}

/* Befehle: Name -> [Methode, Pfad] (oder null bei ungültigen Werten) und was sofort in der Anzeige angenommen wird */
const SPOT_CMD={
  play:()=>['PUT','/v1/me/player/play'],
  pause:()=>['PUT','/v1/me/player/pause'],
  next:()=>['POST','/v1/me/player/next'],
  prev:()=>['POST','/v1/me/player/previous'],
  seek:m=>Number.isFinite(m.v)?['PUT','/v1/me/player/seek?position_ms='+Math.round(spClamp(m.v,0,36e5))]:null,
  vol:m=>Number.isFinite(m.v)?['PUT','/v1/me/player/volume?volume_percent='+Math.round(spClamp(m.v,0,100))]:null,
  shuffle:m=>['PUT','/v1/me/player/shuffle?state='+(m.v?'true':'false')],
  repeat:m=>['off','context','track'].includes(m.v)?['PUT','/v1/me/player/repeat?state='+m.v]:null,
};
function spOptimistic(m){   // Anzeige sofort anpassen, die nächste Abfrage korrigiert falls nötig
  const s={...SPOT.state,err:undefined};
  if(m.a==='play'&&!s.playing){s.playing=true;s.ts=Date.now()}
  if(m.a==='pause'&&s.playing){s.prog=Math.min(s.dur||Infinity,s.prog+Date.now()-s.ts);s.playing=false;s.ts=Date.now()}
  if(m.a==='seek'){s.prog=spClamp(m.v,0,s.dur||36e5);s.ts=Date.now()}
  if(m.a==='vol')s.vol=Math.round(spClamp(m.v,0,100));
  if(m.a==='shuffle')s.shuffle=!!m.v;
  if(m.a==='repeat')s.repeat=m.v;
  spPublish(s);
}

/* Ausführen mit Schutz vor Überlastung: höchstens 20 Anfragen pro 10 Sekunden */
function spRun(c){
  const now=Date.now();SPOT.hist=(SPOT.hist||[]).filter(t=>now-t<10000);
  if(SPOT.hist.length>=20)return;SPOT.hist.push(now);
  const req=SPOT_CMD[c.a](c);if(!req)return;
  SPOT.q=SPOT.q.then(()=>spApi(req[0],req[1])).then(()=>spSoon(700)).catch(e=>{spFail(e);spSoon(e.retry?e.retry*1000+500:3000)});
}

/* Einstiegspunkt für Nachrichten {t:'spc', a:…, v:…} von Tabs (cn=null) und Geräten im Raum (cn=Verbindung) */
function spotifyCmd(m,cn){
  if(!cn)SPOT.seen=Date.now();
  let a=m.a;
  if(a==='hello'||a==='ping'){SPOT.seen=Date.now();if(a==='hello'){spSend(cn);spSoon(Date.now()-(SPOT.state.ts||0)>4000?150:4000)}return}
  if(a==='toggle')a=SPOT.state.playing?'pause':'play';
  const mk=SPOT_CMD[a];if(!mk)return;
  const c={a,v:m.v};if(!mk(c))return;
  if(!SPOT.state.auth||Date.now()<SPOT.pause)return;
  spOptimistic(c);
  if(a==='vol'||a==='seek'){   // Regler: viele Werte zu einer Anfrage zusammenfassen (letzter Wert gewinnt)
    SPOT.pend=SPOT.pend||{};SPOT.tm=SPOT.tm||{};SPOT.pend[a]=c;
    if(!SPOT.tm[a])SPOT.tm[a]=setTimeout(()=>{const x=SPOT.pend[a];delete SPOT.tm[a];spRun(x)},300);
  }else spRun(c);
}

addEventListener('storage',e=>{if(e.key==='sbxSpTok'||e.key==='sbxSpCid'||e.key===null)spSoon(200)});
spSoon(1500);
