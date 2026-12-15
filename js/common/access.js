/* Geräte-Rechte (Gast-Seite): Kennung dieses Geräts, Anmeldung beim Raum, Sperrbildschirm.
   Welche Panels ein Gerät benutzen darf, entscheidet der PC (Host) – siehe js/perm.js. */
const PANELS={sb:'Soundboard',mx:'Mixer',ct:'Controller',sp:'Sampler',mu:'Spotify',me:'Medien'};
const PFILE={sb:'index.html',mx:'mixer.html',ct:'controller.html',sp:'sampler.html',mu:'spotify.html',me:'media.html'};
const PANEL={'':'sb','index.html':'sb','mixer.html':'mx','controller.html':'ct','sampler.html':'sp','spotify.html':'mu','media.html':'me'}[location.pathname.split('/').pop()]||'sb';
const DEV_ID=(()=>{try{let d=localStorage.sbxDev;if(!d){d='d'+Math.random().toString(36).slice(2,10);localStorage.sbxDev=d}return d}catch{return'd'+Math.random().toString(36).slice(2,10)}})();
const devName=()=>{
  const u=navigator.userAgent,n=/iPad/.test(u)||(/Macintosh/.test(u)&&navigator.maxTouchPoints>1)?'iPad':/iPhone/.test(u)?'iPhone':/Android/.test(u)?'Android':/Windows|Macintosh|Linux/.test(u)?'PC':'Gerät';
  return n+' '+DEV_ID.slice(-3).toUpperCase()};
const HELLO=()=>({t:'hi',dev:DEV_ID,name:devName(),panel:PANEL});   // erste Nachricht an den Host

/* Links zu den anderen Seiten behalten den Raumcode */
function patchLinks(code){document.querySelectorAll('.top a').forEach(a=>{a.href=a.getAttribute('href').split('?')[0]+'?room='+code})}

/* Antwort des Hosts: p = {sb:1,mx:0,ct:1,sp:1}. Gesperrte Links verschwinden, ein gesperrtes Panel zeigt einen Sperrbildschirm. */
function applyPerm(p,code){
  const hide=(sel,k)=>document.querySelectorAll(sel).forEach(e=>e.style.display=p[k]?'':'none');
  hide('#mixBtn,a[href^="mixer.html"]','mx');hide('#ctlBtn,a[href^="controller.html"]','ct');
  hide('#spBtn,a[href^="sampler.html"]','sp');hide('#muBtn,a[href^="spotify.html"]','mu');hide('#meBtn,a[href^="media.html"]','me');hide('a[href^="index.html"]','sb');
  let o=document.getElementById('lock');
  if(p[PANEL]){o?.remove();return}
  if(!o){o=document.createElement('div');o.id='lock';
    o.style.cssText='position:fixed;inset:0;z-index:99;background:#0b0c10f5;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;text-align:center;font:16px system-ui,sans-serif';
    document.body.append(o)}
  const q=code?'?room='+code:'',ok=Object.keys(PANELS).filter(k=>p[k]);
  o.innerHTML='<div style="font-size:3em">🔒</div><div><b>'+PANELS[PANEL]+'</b> ist für dieses Gerät nicht freigegeben.</div>'
    +(ok.length?'<div style="opacity:.75">Du darfst benutzen:</div><div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">'
      +ok.map(k=>'<a href="'+PFILE[k]+q+'" style="color:#fff;text-decoration:none;padding:10px 16px;border:1px solid #fff6;border-radius:10px;background:#ffffff14">'+PANELS[k]+'</a>').join('')+'</div>'
      :'<div style="opacity:.75">Für dieses Gerät ist nichts freigegeben. Frag den Host am PC.</div>');
}

/* Seiten ohne eigene Raumverbindung (Sampler): nur kurz anmelden und die Rechte abfragen */
function gateRoom(code){
  code=(code||'').replace(/\s/g,'').toUpperCase();if(!code||!PEER_OK())return;
  const p=new Peer(undefined,PEER_OPTS);
  p.on('error',()=>{});
  p.on('open',()=>{const cn=p.connect('sbx-'+code,{reliable:true});
    cn.on('open',()=>{cn.send(HELLO());patchLinks(code)});
    cn.on('data',m=>{if(m.t==='perm')applyPerm(m.p,code)})});
}
if(PANEL==='sp'){const mob=matchMedia('(pointer:coarse)').matches||innerWidth<700;
  gateRoom(new URLSearchParams(location.search).get('room')||(mob?localStorage.sbxRoom:''))}
