/* Verbindung zur PC-Bridge (Tasten, MIDI, Voicemeeter) */
const MS={};let KIND=null,BRM=false;   // BRM = diese Bridge kennt Medientasten (neue Version)
const mediaPing=()=>{if(typeof mediaPush==='function')mediaPush()};   // KIND = laufende Voicemeeter-Version laut Bridge
//   // zuletzt bekannte Mixer-Werte, z. B. 's0.gain' -> -6.5
const brs=m=>{if(br&&br.readyState===1)br.send(JSON.stringify(m))};
const brSt=(t,ok)=>{$('#wss').textContent=t;$('#brd').textContent=ok?'●':'○';$('#brd').style.color=ok?'#3c3':''};
let brTimer=null,brWant=false;
const brPerm=async()=>{try{return(await navigator.permissions.query({name:'loopback-network'})).state}catch{return'unknown'}};
function brConnect(){
  brWant=true;clearTimeout(brTimer);
  if(br&&br.readyState<2)return;
  brSt('Verbinde …');let ok=false,ws;
  try{ws=new WebSocket($('#wsu').value)}catch{brSt('✖ Ungültige Adresse');return}
  br=ws;
  ws.onopen=()=>{ok=true;BRM=false;BRG=false;brSt('✔ verbunden',true);mediaPing();brs({t:'gm',m:typeof gpMode==='function'?gpMode():'x360'});if(typeof gpStatus==='function')gpStatus()};
  ws.onmessage=e=>{const m=JSON.parse(e.data);
    if(m.t==='set'){MS[m.p]=m.v;if(host)bc({t:'m',p:m.p,v:m.v})}
    if(m.t==='sets'){Object.assign(MS,m.d);if(host)bc({t:'ms',d:m.d})}
    if(m.t==='caps'){BRM=!!m.media;BRG=!!m.gamepad;mediaPing();if(typeof gpStatus==='function')gpStatus()}
    if(m.t==='gperr'&&typeof toast==='function')toast('Gamepad: '+String(m.why).slice(0,200))
    if(m.t==='kind'){KIND=m.v;if(host)bc(m)}
    if(m.t==='lv'&&host)bc(m)};
  ws.onclose=async()=>{
    if(br!==ws)return;
    BRM=false;BRG=false;mediaPing();if(typeof gpStatus==='function')gpStatus();
    const st=await brPerm();
    brSt(st==='denied'
      ?'✖ Der Browser blockiert den Zugriff auf deinen PC. Schloss-Symbol neben der Adresse → Website-Einstellungen → „Lokales Netzwerk“ bzw. „Loopback“ auf Zulassen stellen.'
      :ok?'✖ Verbindung getrennt – neuer Versuch …'
      :'✖ Bridge nicht erreichbar. Läuft soundboard_bridge.py? Falls der Browser nach Zugriff auf das lokale Netzwerk fragt: Zulassen.');
    if(brWant&&(ok||st==='granted'||st==='unknown'))brTimer=setTimeout(brConnect,3000)};
}
const brAuto=async()=>{if(['granted','unknown'].includes(await brPerm()))brConnect()};

$('#wsu').value=S.ws||'ws://localhost:8765';
$('#brBtn').onclick=()=>$('#bridge').showModal();$('#bcl').onclick=()=>$('#bridge').close();
$('#wsb').onclick=()=>{S.ws=$('#wsu').value;save();brConnect()};
$('#dl').onclick=async()=>{try{const t=await(await fetch('bridge/soundboard_bridge.py')).text();const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t.replace('__ORIGIN__',location.origin)],{type:'text/x-python'}));a.download='soundboard_bridge.py';a.click()}catch{alert('Skript konnte nicht geladen werden. Die Seite muss über http(s), z. B. GitHub Pages, geöffnet sein.')}};
