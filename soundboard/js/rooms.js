/* Raumcodes und Mehrbenutzer-Steuerung (PeerJS) */
const code=()=>Array.from({length:5},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.random()*32|0]).join('');
const rinfo=h=>{$('#rinfo').innerHTML=h;$('#mst').innerHTML=h};
$('#roomBtn').onclick=()=>{MOB&&!guest?($('#mobile').style.display='flex'):$('#room').showModal()};
$('#rcl').onclick=()=>$('#room').close();
$('#rhost').onclick=()=>{
  const c=code(),p=new Peer('sbx-'+c);host=p;
  p.on('open',()=>rinfo(`Raumcode: <b style="font-size:2em;color:var(--glow)">${c}</b><br>Link: ${location.origin+location.pathname}?room=${c}<br>Verbunden: <span id="cn">0</span>`));
  p.on('connection',cn=>{conns.push(cn);cn.on('open',()=>{cn.send({t:'s',d:S});fv.forEach((v,i)=>cn.send({t:'f',i,v}));$('#cn').textContent=conns.filter(c=>c.open).length});
    cn.on('close',()=>{$('#cn').textContent=conns.filter(c=>c.open).length});
    cn.on('data',m=>{if(m.t==='p'){const x=everyPad().find(y=>y.id===m.id);if(x)runPad(x)}if(m.t==='f')setFader(m.i,m.v,'ext')})});
  p.on('error',e=>rinfo('Fehler: '+e.type));
};
function join(c){
  c=c.trim().toUpperCase();if(!c)return;rinfo('Verbinde …');
  const p=new Peer(),cn=p.connect('sbx-'+c,{reliable:true});
  cn.on('open',()=>{guest=cn;$('#mobile').style.display='none';$('#room').close?.();document.title='Raum '+c});
  cn.on('data',m=>{if(m.t==='s'){R=m.d;render()}if(m.t==='l')lit(m.id,m.on);if(m.t==='f')setFader(m.i,m.v,'ext')});
  cn.on('close',()=>{guest=null;R=null;rinfo('Verbindung getrennt');if(MOB)$('#mobile').style.display='flex';render()});
  p.on('error',()=>rinfo('Raum nicht gefunden'));
}
$('#rjoin').onclick=()=>join($('#rcode').value);$('#mgo').onclick=()=>join($('#mcode').value);
