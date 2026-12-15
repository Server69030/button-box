/* Start der Anwendung */
const qr=new URLSearchParams(location.search).get('room');
if(!MOB)brAuto();
else if(!qr&&localStorage.sbxMode!=='own'){$('#mcode').value=localStorage.sbxRoom||'';$('#mobile').style.display='flex'}   // Handy: erst wählen, selbst benutzen oder Raum
$('#mown').onclick=()=>{localStorage.sbxMode='own';$('#mobile').style.display='none'};
if(qr)join(qr);
render();applyAllCtls();

/* App-Funktionen: installierbar, offline, Speicher dauerhaft halten */
try{if(MOB&&navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch{}
if('serviceWorker' in navigator&&(location.protocol==='https:'||/^(127\.0\.0\.1|localhost)$/.test(location.hostname)))
  navigator.serviceWorker.register('sw.js').catch(()=>{});
