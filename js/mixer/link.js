/* Verbindungen der Mixer-Seite: PC-Bridge (direkt), Raum (Handy/iPad), anderer Tab auf dem PC */
const MOB=matchMedia('(pointer:coarse)').matches||innerWidth<700;
if(MOB)document.body.classList.add('mob');
let cfg={};try{cfg=JSON.parse(localStorage.sbx||'{}')}catch{}
const WSU=cfg.ws||'ws://localhost:8765';
const bcl=new BroadcastChannel('sbx');
const link={bridge:null,room:null,last:{},pend:{}};
const chip=(sel,t,c)=>{const e=$(sel);e.textContent=t;e.className='chip '+(c||'')};
const hint=t=>$('#hint').textContent=t||'';
const apply=(p,v)=>UI[p]?.(+v);

/* Senden: Raum hat Vorrang (der PC-Host leitet weiter), sonst Bridge bzw. Tab des Soundboards */
link.send=(p,v)=>{
  const go=()=>{link.last[p]=Date.now();
    if(link.room&&link.room.open)link.room.send({t:'m',p,v});
    else if(p.startsWith('sb.'))bcl.postMessage({t:'set',p,v});
    else if(link.bridge&&link.bridge.readyState===1)link.bridge.send(JSON.stringify({t:'set',p,v}))};
  const dt=Date.now()-(link.last[p]||0);clearTimeout(link.pend[p]);
  dt>=30?go():link.pend[p]=setTimeout(go,30-dt);
};

/* Bridge (nur am PC) */
let want=false;
const perm=async()=>{try{return(await navigator.permissions.query({name:'loopback-network'})).state}catch{return'unknown'}};
function bconn(){
  want=true;if(link.bridge&&link.bridge.readyState<2)return;
  chip('#stB','Bridge: verbinde …');let ok=false,ws;
  try{ws=new WebSocket(WSU)}catch{hint('Ungültige Bridge-Adresse');return}
  link.bridge=ws;
  ws.onopen=()=>{ok=true;chip('#stB','Bridge ●','ok');hint('')};
  ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.t==='set')apply(m.p,m.v);if(m.t==='lv')lv(m)};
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
  code=code.trim().toUpperCase();if(!code)return;chip('#stR','Raum: verbinde …');
  const p=new Peer(),cn=p.connect('sbx-'+code,{reliable:true});link.room=cn;
  cn.on('open',()=>{localStorage.sbxRoom=code;chip('#stR','Raum '+code+' ●','ok');$('#back').href='index.html?room='+code;hint('')});
  cn.on('data',m=>{if(m.t==='m')apply(m.p,m.v);if(m.t==='lv')lv(m)});
  cn.on('close',()=>chip('#stR','Raum ○'));
  p.on('error',()=>{chip('#stR','Raum nicht gefunden');hint('Raumcode prüfen – der PC muss den Raum erstellt haben.')});
}
$('#rB').onclick=()=>joinRoom($('#rc').value);

/* Anderer Tab auf diesem PC (Lautstärke des Soundboards) */
bcl.onmessage=e=>{const m=e.data;if(m.t==='set')apply(m.p,m.v);if(m.t==='lv')lv(m)};
bcl.postMessage({t:'hello'});

/* Start */
const qroom=new URLSearchParams(location.search).get('room')||(MOB?localStorage.sbxRoom:'');
if(qroom){$('#rc').value=qroom;joinRoom(qroom)}
else if(!MOB)perm().then(s=>{if(['granted','unknown'].includes(s))bconn()});
