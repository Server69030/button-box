/* Start der Anwendung */
const qr=new URLSearchParams(location.search).get('room');
if(MOB)$('#mobile').style.display='flex'; else brConnect();
if(qr)join(qr);
render();
