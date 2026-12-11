/* Raumcodes und Mehrbenutzer-Steuerung (PeerJS) */
let roomCode='';
const code=()=>Array.from({length:5},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.random()*32|0]).join('');
const rinfo=h=>{$('#rinfo').innerHTML=h;$('#mst').innerHTML=h};
const count=()=>{const e=$('#cn');if(e)e.textContent=conns.filter(c=>c.open).length};
function relay(m,from){   // Mixer-Änderung eines Gasts: ausführen und an die anderen weitergeben
  MS[m.p]=m.v;
  if(m.p.startsWith('sb.'))setSb(m.p,m.v,'room');else brs({t:'set',p:m.p,v:m.v});
  conns.forEach(c=>c!==from&&c.open&&c.send({t:'m',p:m.p,v:m.v}));
}
$('#roomBtn').onclick=()=>{MOB&&!guest?($('#mobile').style.display='flex'):$('#room').showModal()};
$('#rcl').onclick=()=>$('#room').close();
$('#rhost').onclick=()=>{
  const c=code(),pr=new Peer('sbx-'+c);host=pr;roomCode=c;
  pr.on('open',()=>rinfo(`Raumcode: <b style="font-size:2em;color:var(--glow)">${c}</b><br>Link: ${location.origin+location.pathname}?room=${c}<br>Verbunden: <span id="cn">0</span>`));
  pr.on('connection',cn=>{conns.push(cn);
    cn.on('open',()=>{cn.send({t:'s',d:S});Object.entries(MS).forEach(([k,v])=>cn.send({t:'m',p:k,v}));count()});
    cn.on('close',count);
    cn.on('data',m=>{if(m.t==='p'){const x=everyPad().find(y=>y.id===m.id);if(x)runPad(x)}if(m.t==='m')relay(m,cn)})});
  pr.on('error',e=>rinfo('Fehler: '+e.type));
};
function join(c){
  c=c.trim().toUpperCase();if(!c)return;rinfo('Verbinde …');
  const p=new Peer(),cn=p.connect('sbx-'+c,{reliable:true});
  cn.on('open',()=>{guest=cn;roomCode=c;localStorage.sbxRoom=c;$('#mobile').style.display='none';$('#room').close?.();document.title='Raum '+c});
  cn.on('data',m=>{if(m.t==='s'){R=m.d;render()}if(m.t==='l')lit(m.id,m.on)});
  cn.on('close',()=>{guest=null;R=null;rinfo('Verbindung getrennt');if(MOB)$('#mobile').style.display='flex';render()});
  p.on('error',()=>rinfo('Raum nicht gefunden'));
}
$('#rjoin').onclick=()=>join($('#rcode').value);$('#mgo').onclick=()=>join($('#mcode').value);
