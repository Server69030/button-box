/* Spotify-Seite: zeigt, was läuft, und steuert es. Spotify selbst wird nur vom Soundboard am PC angesprochen;
   diese Seite bekommt den Stand per BroadcastChannel (gleicher PC) oder über den Raum (Handy/iPad). */
const UI={},VAL={},lv=()=>{};   // von link.js erwartet, hier ungenutzt
const E=id=>document.getElementById(id);
const fmt=ms=>{const s=Math.max(0,Math.floor(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const cmd=(a,v)=>link.cmd({t:'spc',a,v});

let st=null;                                   // letzter Stand vom PC
const pos=()=>!st||!st.on?0:st.playing?Math.min(st.dur||Infinity,st.prog+Date.now()-st.ts):st.prog;   // Position weiterrechnen
const isLocalPc=()=>!MOB&&!(link.room&&link.room.open);

/* ---------- Meldungen ---------- */
const ERR={
  noauth:()=>isLocalPc()?'Spotify ist noch nicht verbunden. Unten Schritt für Schritt einrichten.':'Spotify ist am PC noch nicht verbunden. Öffne am PC die Seite „Spotify“ und verbinde dort dein Konto.',
  expired:()=>'Der Spotify-Login ist abgelaufen (Spotify verlangt das alle 6 Monate). '+(isLocalPc()?'Bitte unten neu verbinden.':'Bitte am PC auf der Spotify-Seite neu verbinden.'),
  quota:s=>'Spotify hat die Anfragen dieser App vorübergehend gesperrt (Kontingent im Entwicklermodus)'+(s.retry?', versuche es in ca. '+wait(s.retry)+' wieder':'')+'. Die Seite fragt solange nicht mehr nach.',
  rate:s=>'Spotify bittet um eine kurze Pause'+(s.retry?' (ca. '+wait(s.retry)+')':'')+'.',
  premium:()=>'Spotify verweigert die Steuerung: Dafür ist Spotify Premium nötig (auch für den Besitzer der Spotify-App).',
  forbidden:()=>'Spotify verweigert den Zugriff (403). Prüfe: Ist der Besitzer der App Premium? Wurde bei der Anmeldung alles erlaubt?',
  nodevice:()=>'Kein aktives Spotify-Gerät gefunden. Starte Spotify auf PC oder Handy und spiele einen Titel ab.',
  net:()=>'Keine Verbindung zu Spotify.',
};
const wait=until=>{const s=Math.max(0,Math.round((until-Date.now())/1000));return s>=90?Math.ceil(s/60)+' Min.':s+' s'};
function say(t,cls){const m=E('msg');m.hidden=!t;m.textContent=t||'';m.className=cls||''}

/* ---------- Anzeige ---------- */
function draw(){
  const on=!!(st&&st.on),h=!st?(isLocalPc()&&!spTok()?'noauth':'waiting'):!st.auth?'noauth':!on?'idle':'play';
  E('card').classList.toggle('off',!on);
  E('title').textContent=on?st.title:'–';E('artist').textContent=on?st.artist:'';E('album').textContent=on?st.album:'';
  const cv=E('cover');cv.hidden=!(on&&st.cover);E('nocov').hidden=!cv.hidden;
  if(on&&st.cover&&cv.getAttribute('src')!==st.cover)cv.src=st.cover;
  E('pp').textContent=on&&st.playing?'⏸':'▶';
  E('shuf').classList.toggle('on',on&&st.shuffle);
  E('rep').classList.toggle('on',on&&st.repeat!=='off');E('rep').textContent=on&&st.repeat==='track'?'↻¹':'↻';
  const vo=E('vol');vo.disabled=!on||!st.volOk;vo.title=on&&!st.volOk?'Dieses Gerät erlaubt keine Lautstärke über Spotify':'';
  if(on&&st.vol!=null&&!drag.vol)vo.value=st.vol;
  E('dev').textContent=on?'auf '+st.dev:'';
  for(const id of['shuf','prev','pp','next','rep'])E(id).disabled=!on;
  E('seek').disabled=!on||!st.dur;
  /* Meldung: Fehler > Ablauf-Warnung > Zustand */
  if(st&&st.err)say(ERR[st.err]?.(st)||'Fehler: '+st.err,'bad');
  else if(st&&st.auth&&st.left!=null&&st.left<=14)say('Der Spotify-Login läuft in '+Math.max(0,st.left)+' Tag(en) ab. '+(isLocalPc()?'Unten neu verbinden.':'Am PC auf der Spotify-Seite neu verbinden.'),'warn');
  else if(h==='noauth')say(ERR.noauth(),'warn');
  else if(h==='idle')say(ERR.nodevice(),'warn');
  else if(h==='waiting')say(waitingText(),'');
  else say('');
  E('gear').hidden=!isLocalPc();
  E('conn').hidden=!(isLocalPc()&&(!spTok()||connOpen||(st&&(st.err==='expired'))));
  if(!E('conn').hidden)drawConn();
  if(on)loadLyrics();else{LY.key='';setLy('idle')}
}
const waitingText=()=>isLocalPc()?'Warte auf das Soundboard … Es muss in einem anderen Tab auf diesem PC offen sein (index.html).':'Verbinde mit dem PC …';

let drag={};
function tick(){
  if(!st||!st.on){E('seek').value=0;E('t0').textContent='0:00';E('t1').textContent='0:00';return}
  const p=pos();E('t1').textContent=fmt(st.dur);
  if(!drag.seek){E('seek').max=st.dur||1;E('seek').value=p;E('t0').textContent=fmt(p)}
  lyricTick(p);
}

/* ---------- Bedienung ---------- */
E('pp').onclick=()=>{if(!st||!st.on)return;cmd(st.playing?'pause':'play');st.playing?(st.prog=pos(),st.playing=false,st.ts=Date.now()):(st.playing=true,st.ts=Date.now());draw()};
E('next').onclick=()=>cmd('next');
E('prev').onclick=()=>cmd('prev');
E('shuf').onclick=()=>{if(st&&st.on){cmd('shuffle',!st.shuffle);st.shuffle=!st.shuffle;draw()}};
E('rep').onclick=()=>{if(st&&st.on){const n={off:'context',context:'track',track:'off'}[st.repeat]||'off';cmd('repeat',n);st.repeat=n;draw()}};
const seekTo=ms=>{if(!st||!st.on)return;cmd('seek',Math.round(ms));st.prog=ms;st.ts=Date.now();tick()};
E('seek').addEventListener('input',()=>{drag.seek=true;E('t0').textContent=fmt(+E('seek').value)});
E('seek').addEventListener('change',()=>{drag.seek=false;seekTo(+E('seek').value)});
let volT=0;
E('vol').addEventListener('input',()=>{drag.vol=true;const now=Date.now();if(now-volT>250){volT=now;cmd('vol',+E('vol').value)}});
E('vol').addEventListener('change',()=>{cmd('vol',+E('vol').value);setTimeout(()=>drag.vol=false,1500)});   // letzter Wert kommt immer an
addEventListener('keydown',e=>{if(/INPUT|TEXTAREA/.test(e.target.tagName))return;
  if(e.code==='Space'){e.preventDefault();E('pp').click()}if(e.code==='ArrowRight')E('next').click();if(e.code==='ArrowLeft')E('prev').click()});

/* ---------- Lyrics (LRCLIB, kostenlos, ohne Anmeldung) ---------- */
const LY={key:'',lines:null,idx:-1,cache:new Map(),hold:0};
function parseLrc(t){
  const out=[];
  for(const line of String(t).split(/\r?\n/)){
    const ts=[...line.matchAll(/\[(\d+):(\d{1,2})(?:[.:](\d{1,3}))?\]/g)];if(!ts.length)continue;
    const s=line.replace(/\[[^\]]*\]/g,'').trim();
    for(const m of ts)out.push({t:(+m[1])*60000+(+m[2])*1000+(m[3]?Math.round(+('0.'+m[3])*1000):0),s});
  }
  return out.sort((a,b)=>a.t-b.t);
}
const cleanTitle=t=>t.replace(/\s*[-–]\s*(remaster(ed)?|\d{4}\s*(remaster|mix|version)|live|mono|stereo|single version|radio edit).*$/i,'').replace(/\s*\((feat|ft|with)\.?[^)]*\)/i,'').trim();
async function lrclib(path,params){
  const ac=new AbortController(),to=setTimeout(()=>ac.abort(),8000);
  try{const r=await fetch('https://lrclib.net/api/'+path+'?'+new URLSearchParams(params),{signal:ac.signal});
    if(r.status===404)return null;if(!r.ok)throw new Error('HTTP '+r.status);return await r.json()}
  finally{clearTimeout(to)}
}
async function fetchLyrics(s){
  const dur=Math.round(s.dur/1000),art=s.artist1||s.artist;
  let r=await lrclib('get',{track_name:s.title,artist_name:art,album_name:s.album,duration:dur});
  if(r&&(r.syncedLyrics||r.plainLyrics||r.instrumental))return r;
  const list=await lrclib('search',{track_name:cleanTitle(s.title),artist_name:art})||[];
  const near=list.filter(x=>Math.abs((x.duration||0)-dur)<=5&&(x.syncedLyrics||x.plainLyrics||x.instrumental));
  return near.find(x=>x.syncedLyrics)||near[0]||null;
}
function setLy(kind,txt){
  const box=E('lines'),src=E('lsrc');LY.lines=null;LY.idx=-1;src.textContent='';
  const msg={load:'Lade Lyrics …',none:'Keine Lyrics gefunden.',err:'Lyrics konnten nicht geladen werden.',instr:'♪ Instrumental',idle:'Starte einen Titel, dann erscheinen hier die Lyrics.'}[kind];
  if(msg){box.className='note';box.textContent=msg;return}
  if(kind==='plain'){box.className='plain';box.innerHTML=esc(txt).replace(/\n/g,'<br>');src.textContent='Text ohne Zeitmarken · LRCLIB';return}
  box.className='sync';src.textContent='LRCLIB';
  box.innerHTML=txt.map((l,i)=>`<p data-i="${i}">${esc(l.s)||'♪'}</p>`).join('');LY.lines=txt;
}
function applyLy(r){
  if(!r)return setLy('none');if(r.instrumental)return setLy('instr');
  const lines=r.syncedLyrics?parseLrc(r.syncedLyrics):[];
  if(lines.length)setLy('sync',lines);else if(r.plainLyrics)setLy('plain',r.plainLyrics);else setLy('none');
}
async function loadLyrics(){
  if(!st||!st.on)return;
  const key=st.id||st.title+'|'+st.artist;if(LY.key===key)return;LY.key=key;
  if(st.ad||st.album==='Podcast'||!st.id)return setLy('none');
  if(LY.cache.has(key))return applyLy(LY.cache.get(key));
  setLy('load');
  try{const r=await fetchLyrics(st);LY.cache.set(key,r);if(LY.key===key)applyLy(r)}catch{if(LY.key===key)setLy('err')}
}
function lyricTick(p){
  if(!LY.lines)return;
  let i=-1;const t=p+300;                       // Anzeige minimal vorziehen (Netzwerk-Verzögerung)
  for(let k=LY.lines.length-1;k>=0;k--)if(LY.lines[k].t<=t){i=k;break}
  if(i===LY.idx)return;LY.idx=i;
  const box=E('lines'),ps=box.children;
  for(const el of ps)el.classList.remove('on');
  if(i<0)return;const el=ps[i];el.classList.add('on');
  if(Date.now()>LY.hold)box.scrollTo({top:el.offsetTop-box.clientHeight/2+el.clientHeight/2,behavior:'smooth'});
}
E('lines').addEventListener('wheel',()=>LY.hold=Date.now()+5000,{passive:true});
E('lines').addEventListener('touchmove',()=>LY.hold=Date.now()+5000,{passive:true});
E('lines').addEventListener('click',e=>{const p=e.target.closest('p[data-i]');if(p&&LY.lines)seekTo(LY.lines[+p.dataset.i].t)});   // Zeile antippen = dorthin springen

/* ---------- Verbinden (nur am PC) ---------- */
let connOpen=false;
function drawConn(){
  E('redir').textContent=SP_REDIRECT();
  if(document.activeElement!==E('cid'))E('cid').value=E('cid').value||spCid();
  const left=spDaysLeft(),t=spTok();
  E('cstat').textContent=t?('Verbunden'+(left!=null?' · Login gilt noch '+left+' Tage':'')):'Noch nicht verbunden';
  E('logout').hidden=!t;
  const bad=location.hostname==='localhost'?'Du hast die Seite über „localhost“ geöffnet. Spotify lehnt das ab: Öffne sie über http://127.0.0.1:… oder per https://.'
    :location.protocol==='file:'?'Diese Seite wurde als Datei geöffnet. Spotify braucht eine Webadresse (https:// oder http://127.0.0.1:…).':'';
  E('cwarn').textContent=bad;E('cwarn').hidden=!bad;
}
E('copyRedir').onclick=()=>navigator.clipboard?.writeText(SP_REDIRECT()).then(()=>E('copyRedir').textContent='Kopiert ✓');
E('login').onclick=async()=>{try{await spLogin(E('cid').value)}catch(e){E('cwarn').hidden=false;E('cwarn').textContent=e.message}};
E('logout').onclick=()=>{spLogout();st=null;draw()};
E('gear').onclick=()=>{connOpen=!connOpen;draw()};
addEventListener('storage',e=>{if(e.key==='sbxSpTok')draw()});

/* ---------- Nachrichten und Start ---------- */
window.onMsg=m=>{if(m.t==='sps'){st=m.d;draw()}};
setInterval(tick,250);
setInterval(()=>link.cmd({t:'spc',a:'ping'}),15000);   // „ich schaue zu“: nur dann fragt der PC Spotify ab
setTimeout(()=>{if(!st)draw()},3500);
(async()=>{
  try{if(await spCallback())connOpen=false}catch(e){connOpen=true;setTimeout(()=>{E('cwarn').hidden=false;E('cwarn').textContent=e.message},0)}
  draw();link.cmd({t:'spc',a:'hello'});
})();
