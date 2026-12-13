/* Verbindungen der Mixer-Seite: PC-Bridge (direkt), Raum (Handy/iPad), anderer Tab auf dem PC */
const MOB=matchMedia('(pointer:coarse)').matches||innerWidth<700;
if(MOB)document.body.classList.add('mob');
let cfg={};try{cfg=JSON.parse(localStorage.sbx||'{}')}catch{}
const WSU=cfg.ws||'ws://localhost:8765';
const bcl=new BroadcastChannel('sbx');
const link={bridge:null,room:null,last:{},pend:{}};
const chip=(sel,t,c)=>{const e=$(sel);e.textContent=t;e.className='chip '+(c||'')};
const hint=t=>$('#hint').textContent=t||'';
const apply=(p,v)=>{if(Date.now()-(link.last[p]||0)<200)return;VAL[p]=+v;UI[p]?.(+v)};   // eigene Bewegung nicht überschreiben

/* Senden: Raum hat Vorrang (der PC-Host leitet weiter), sonst Bridge bzw. Tab des Soundboards */
link.send=(p,v)=>{VAL[p]=+v;
  const go=()=>{link.last[p]=Date.now();
    if(link.room&&link.room.open)link.room.send({t:'m',p,v});
    else if(p.startsWith('sb.'))bcl.postMessage({t:'set',p,v});
    else if(link.bridge&&link.bridge.readyState===1)link.bridge.send(JSON.stringify({t:'set',p,v}))};
  const dt=Date.now()-(link.last[p]||0);clearTimeout(link.pend[p]);
  dt>=30?go():link.pend[p]=setTimeout(go,30-dt);
};

/* Buttons des Soundboards auslösen / alles stoppen (Controller-Seiten) */
link.play=id=>{if(link.room&&link.room.open)link.room.send({t:'p',id});else bcl.postMessage({t:'play',id})};
link.release=id=>{if(link.room&&link.room.open)link.room.send({t:'pu',id});else bcl.postMessage({t:'release',id})};
link.cmd=m=>{if(link.room&&link.room.open)link.room.send(m);else bcl.postMessage(m)};   // z. B. Spotify-Befehle
link.stop=()=>{if(link.room&&link.room.open)link.room.send({t:'x'});else bcl.postMessage({t:'stop'})};

/* Bridge (nur am PC) */
let want=false;
const perm=async()=>{try{return(await navigator.permissions.query({name:'loopback-network'})).state}catch{return'unknown'}};
function bconn(){
  want=true;if(link.bridge&&link.bridge.readyState<2)return;
  chip('#stB','Bridge: verbinde …');let ok=false,ws;
  try{ws=new WebSocket(WSU)}catch{hint('Ungültige Bridge-Adresse');return}
  link.bridge=ws;
  ws.onopen=()=>{ok=true;chip('#stB','Bridge ●','ok');hint('')};
  ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.t==='set')apply(m.p,m.v);if(m.t==='lv')lv(m);if(m.t==='kind')window.onKind?.(m.v);if(m.t==='sets')Object.entries(m.d).forEach(([p,v])=>apply(p,v))};
  ws.onclose=async()=>{
    if(link.bridge!==ws)return;chip('#stB','Bridge ○');
    const st=await perm();
    hint(st==='denied'?'Der Browser blockiert den Zugriff auf deinen PC: Schloss-Symbol neben der Adresse → Website-Einstellungen → „Lokales Netzwerk“ bzw. „Loopback“ auf Zulassen.'
      :ok?'Bridge getrennt – neuer Versuch …':'Bridge nicht erreichbar. Läuft soundboard_bridge.py? Falls der Browser nach Zugriff auf das lokale Netzwerk fragt: Zulassen.');
    if(want&&(ok||st==='granted'||st==='unknown'))setTimeout(bconn,3000)};
}
$('#bB').onclick=bconn;

/* Raum (Handy/iPad) */
function joinRoom(code){
  code=code.replace(/\s/g,'').toUpperCase();if(!code)return;
  if(!PEER_OK()){hint(PEER_MISSING);return}
  chip('#stR','Raum: verbinde …');hint('');
  const p=new Peer(undefined,PEER_OPTS);let done=false;
  const fail=t=>{if(done)return;done=true;chip('#stR','Raum ○');hint(t);try{p.destroy()}catch{}};
  const to=setTimeout(()=>fail(PEER_TIMEOUT),20000);
  p.on('error',e=>{clearTimeout(to);fail(peerErr(e))});
  p.on('open',()=>{
    const cn=p.connect('sbx-'+code,{reliable:true});link.room=cn;
    cn.on('error',e=>{clearTimeout(to);fail(peerErr(e))});
    cn.on('open',()=>{clearTimeout(to);done=true;cn.send(HELLO());localStorage.sbxRoom=code;chip('#stR','Raum '+code+' ●','ok');
      document.querySelectorAll('.top a').forEach(a=>a.href=a.getAttribute('href').split('?')[0]+'?room='+code);hint('')});
    cn.on('data',m=>{if(m.t==='perm')applyPerm(m.p,code);if(m.t==='m')apply(m.p,m.v);if(m.t==='ms')Object.entries(m.d).forEach(([p,v])=>apply(p,v));if(m.t==='kind')window.onKind?.(m.v);if(m.t==='lv')lv(m);if(m.t==='s')window.onLayout?.(m.d);if(m.t==='l')window.onLit?.(m.id,m.on);window.onMsg?.(m)});
    cn.on('close',()=>chip('#stR','Raum ○'));
  });
}
$('#rB').onclick=()=>joinRoom($('#rc').value);

/* Anderer Tab auf diesem PC (Lautstärke des Soundboards) */
bcl.onmessage=e=>{const m=e.data;if(m.t==='set')apply(m.p,m.v);if(m.t==='lv')lv(m);if(m.t==='layout')window.onLayout?.(m.d);if(m.t==='lit')window.onLit?.(m.id,m.on);window.onMsg?.(m)};
bcl.postMessage({t:'hello'});

/* Start */
const qroom=new URLSearchParams(location.search).get('room')||(MOB?localStorage.sbxRoom:'');
if(qroom){$('#rc').value=qroom;joinRoom(qroom)}
else if(!MOB&&!window.noBridge)perm().then(s=>{if(['granted','unknown'].includes(s))bconn()});
