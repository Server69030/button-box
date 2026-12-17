/* Raumcodes und Mehrbenutzer-Steuerung (PeerJS) */
let roomCode='',guestPeer=null,leaving=false;
const code=()=>Array.from({length:5},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.random()*32|0]).join('');
const rinfo=h=>{$('#rinfo').innerHTML=h;$('#mst').innerHTML=h};
const count=()=>{const e=$('#cn');if(e)e.textContent=conns.filter(c=>c.open).length;devUI()};
function relay(m,from){   // Mixer-Änderung eines Gasts: ausführen und an die anderen weitergeben
  MS[m.p]=m.v;
  if(m.p.startsWith('sb.'))setSb(m.p,m.v,'room');else brs({t:'set',p:m.p,v:m.v});
  conns.forEach(c=>c!==from&&c.open&&c.ok&&mixPanel(c)&&c.send({t:'m',p:m.p,v:m.v}));
}
$('#roomBtn').onclick=()=>{if(MOB&&!guest)$('#mobile').style.display='flex';else{devUI();$('#room').showModal()}};
$('#rcl').onclick=()=>$('#room').close();

/* ---- Host (PC): Raum erstellen ---- */
function startHost(c){
  rinfo('Verbinde mit dem Vermittlungsserver …');
  const pr=new Peer('sbx-'+c,PEER_OPTS);host=pr;roomCode=c;
  pr.on('open',()=>rinfo(`Raumcode: <b style="font-size:2em;color:var(--glow)">${c}</b><br>Link: ${location.origin+location.pathname}?room=${c}<br>Verbunden: <span id="cn">0</span><br><small>Diese Seite offen lassen – bei einem Neuladen ändert sich der Code.</small>`));
  pr.on('connection',cn=>{conns.push(cn);
    cn.on('open',count);      // Stand und Rechte gibt es erst nach der Anmeldung ('hi') des Geräts, siehe perm.js
    cn.on('close',()=>{cn.hd?.forEach(releasePad);zeroSticks(cn);count()});   // bricht die Verbindung ab, werden gehaltene Tasten losgelassen
    cn.on('data',m=>{if(m.t==='hi')return identify(cn,m);if(!allowed(cn,m))return;   // alles andere nur mit Recht für diese Seite
      if(m.t==='p'){const x=everyPad().find(y=>y.id===m.id);if(x){(cn.hd=cn.hd||new Set()).add(x.id);runPad(x,true)}}
      if(m.t==='pu'){cn.hd?.delete(m.id);releasePad(m.id)}
      if(m.t==='cv'){const c=findCtl(m.id);if(c)setCtl(c,m.v,{from:cn})}
      if(m.t==='gv'){const c=findCtl(m.id);if(c&&c.k==='stick'){const cl=v=>Math.max(-1,Math.min(1,+v||0)),x=cl(m.x),y=cl(m.y);applyStick(c,x,y);cn.gs=cn.gs||new Map();if(x||y)cn.gs.set(c.id,c);else cn.gs.delete(c.id)}}
      if(m.t==='img')sendImg(cn,m.id);
      if(m.t==='spc')spotifyCmd(m,cn);
      if(m.t==='med')mediaCmd(m,cn);
      if(m.t==='m')relay(m,cn);if(m.t==='x')stopAll()})});
  pr.on('disconnected',()=>{try{pr.reconnect()}catch{}});
  devUI();
  pr.on('error',e=>{if(e.type==='unavailable-id'){try{pr.destroy()}catch{}return startHost(code())}rinfo(peerErr(e))});
}
$('#rhost').onclick=()=>{
  if(!PEER_OK())return rinfo(PEER_MISSING);
  if(host){try{host.destroy()}catch{}conns.length=0;host=null}
  startHost(code());
};

/* ---- Gast (Handy/iPad/anderer PC): Raum beitreten ---- */
function join(c){
  c=c.replace(/\s/g,'').toUpperCase();if(!c)return;
  if(!PEER_OK())return rinfo(PEER_MISSING);
  rinfo('1/2 Verbinde mit dem Vermittlungsserver …');
  const p=new Peer(undefined,PEER_OPTS);let done=false;guestPeer=p;
  const fail=t=>{if(done)return;done=true;rinfo(t);try{p.destroy()}catch{}};
  const to=setTimeout(()=>fail(PEER_TIMEOUT),20000);
  p.on('error',e=>{clearTimeout(to);fail(peerErr(e))});
  p.on('open',()=>{
    rinfo('2/2 Suche Raum '+c+' … (kann bis zu 20 Sekunden dauern)');
    const cn=p.connect('sbx-'+c,{reliable:true});
    cn.on('error',e=>{clearTimeout(to);fail(peerErr(e))});
    cn.on('open',()=>{clearTimeout(to);done=true;guest=cn;roomCode=c;cn.send(HELLO());localStorage.sbxRoom=c;localStorage.sbxMode='room';render();$('#mobile').style.display='none';$('#room').close?.();document.title='Raum '+c});
    cn.on('data',m=>{if(m.t==='s'){R=m.d;render()}if(m.t==='l')lit(m.id,m.on);if(m.t==='perm')applyPerm(m.p,roomCode);
      if(m.t==='cv'&&Number.isFinite(+m.v)){RCV[m.id]=+m.v;paintCtl(m.id,+m.v)}
      if(m.t==='cvall'&&m.d&&typeof m.d==='object'){for(const k of Object.keys(RCV))delete RCV[k];for(const[k,v]of Object.entries(m.d))if(Number.isFinite(+v))RCV[k]=+v;if(guest)render()}
      if(m.t==='imgd'&&okId(m.id)&&/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+\/=]+$/.test(m.d||''))setImg(m.id,m.d)});
    cn.on('close',()=>{guest=null;R=null;rinfo('Verbindung getrennt');if(MOB&&!leaving)$('#mobile').style.display='flex';leaving=false;render()});
  });
}
/* Raum verlassen: zurück zum eigenen Soundboard dieses Geräts */
$('#rleave').onclick=()=>{
  leaving=true;localStorage.sbxMode='own';localStorage.removeItem('sbxRoom');
  try{guest&&guest.close()}catch{}try{guestPeer&&guestPeer.destroy()}catch{}
  guest=null;R=null;for(const k of Object.keys(RCV))delete RCV[k];document.title='Soundboard';$('#room').close();render();
};
$('#rjoin').onclick=()=>join($('#rcode').value);$('#mgo').onclick=()=>join($('#mcode').value);

/* Bild eines Buttons an ein Handy im Raum schicken (die Bilder liegen nur am PC) */
async function sendImg(cn,id){
  if(!okId(id))return;
  try{const b=await get(id);if(!b||b.size>800*1024)return;
    const u=new Uint8Array(await b.arrayBuffer());let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));
    const ty=/^image\/(webp|jpeg|png)$/.test(b.type)?b.type:'image/jpeg';
    if(cn.open)cn.send({t:'imgd',id,d:'data:'+ty+';base64,'+btoa(s)});
  }catch{}
}
