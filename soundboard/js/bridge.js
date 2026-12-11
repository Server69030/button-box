/* Verbindung zur PC-Bridge (Tasten, MIDI, Voicemeeter) */
const brs=m=>{if(br&&br.readyState===1)br.send(JSON.stringify(m))};
function brConnect(){
  try{br=new WebSocket($('#wsu').value)}catch{return}
  br.onopen=()=>{$('#brd').textContent='●';$('#brd').style.color='#3c3';$('#wss').textContent='✔ verbunden'};
  br.onclose=()=>{$('#brd').textContent='○';$('#brd').style.color='';$('#wss').textContent='✖ nicht verbunden'};
  br.onmessage=e=>{const m=JSON.parse(e.data);if(m.t==='gain')setFader(m.strip+1,(m.db+60)/72,'br')};
}

$('#wsu').value=S.ws||'ws://localhost:8765';
$('#brBtn').onclick=()=>$('#bridge').showModal();$('#bcl').onclick=()=>$('#bridge').close();
$('#wsb').onclick=()=>{S.ws=$('#wsu').value;save();brConnect()};
$('#dl').onclick=async()=>{try{const t=await(await fetch('bridge/soundboard_bridge.py')).text();const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t.replace('__ORIGIN__',location.origin)],{type:'text/x-python'}));a.download='soundboard_bridge.py';a.click()}catch{alert('Skript konnte nicht geladen werden. Die Seite muss über http(s), z. B. GitHub Pages, geöffnet sein.')}};
