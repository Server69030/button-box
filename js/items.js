/* Elemente im Raster: Buttons mit Form, Bild und Größe, Regler (Schieberegler, Drehregler) und das freie Raster.
   Datenmodell: Buttons liegen weiter in cat.rows. Regler liegen in cat.ctls. Ist cat.free = {cols} gesetzt, haben alle Elemente
   Rasterfelder (gx, gy, gw, gh); sonst ordnen sich die Buttons in Reihen an (gw = Breite in Feldern). */
const SHAPES=[['sq','Quadrat'],['rsq','Abgerundet'],['circle','Kreis'],['pill','Pille'],['hex','Sechseck'],['oct','Achteck'],['dia','Raute'],['star','Stern'],['key','Taste']];
const SHAPE_IDS=SHAPES.map(s=>s[0]);
const GAP=12;
const cellPx=()=>Math.round((S.size||100)*(MOB?.78:1));

/* ---------- Hilfen ---------- */
const itemsOf=c=>[...c.rows.flat(),...(c.ctls||[])];
const allCtls=(src)=>(src||view()).decks.flatMap(d=>d.cats.flatMap(c=>c.ctls||[]));
const findCtl=(id,src)=>allCtls(src||S).find(c=>c.id===id);
const ctlCat=id=>{for(const d of S.decks)for(const c of d.cats)if((c.ctls||[]).some(x=>x.id===id))return c.id};
const catIdOfPad=id=>{for(const d of S.decks)for(const c of d.cats)if(c.rows.some(r=>r.some(p=>p.id===id)))return c.id};
const span=p=>({w:Math.max(1,Math.min(6,+p.gw||(p.sh==='pill'?2:1))),h:Math.max(1,Math.min(6,+p.gh||1))});

/* ---------- freies Raster: Kollision und Platzsuche ---------- */
function collides(c,it,x,y,w,h){
  return itemsOf(c).some(o=>{if(o===it||o.gx==null||o.gy==null)return false;const s=span(o);return x<o.gx+s.w&&x+w>o.gx&&y<o.gy+s.h&&y+h>o.gy})}
function findSpot(c,it,x,y,w,h){
  const cols=c.free.cols;w=Math.min(w,cols);x=Math.max(0,Math.min(cols-w,x));y=Math.max(0,y);
  const maxY=itemsOf(c).reduce((m,o)=>o.gy==null?m:Math.max(m,o.gy+span(o).h),0)+h+1;
  let best=null,bd=1e9;
  for(let yy=0;yy<=maxY;yy++)for(let xx=0;xx<=cols-w;xx++){
    if(collides(c,it,xx,yy,w,h))continue;
    const d=Math.abs(xx-x)+Math.abs(yy-y)*1.01;if(d<bd){bd=d;best=[xx,yy]}}
  return best||[0,maxY];
}
function ensurePos(c){
  if(!c.free)return;
  for(const it of itemsOf(c))if(it.gx==null||it.gy==null||it.gx<0||it.gy<0){const s=span(it);const[x,y]=findSpot(c,it,0,0,s.w,s.h);it.gx=x;it.gy=y}
}
function refit(c,it){   // nach Größenänderung: passt das Element noch an seine Stelle?
  if(!c.free)return;const s=span(it);
  if(it.gx==null||it.gx+s.w>c.free.cols||collides(c,it,it.gx,it.gy,s.w,s.h)){const[x,y]=findSpot(c,it,it.gx||0,it.gy||0,s.w,s.h);it.gx=x;it.gy=y}
}
function toFree(c){   // Reihen -> Raster: jede Reihe bleibt eine Zeile, Breiten und Höhen werden beachtet, nichts überlappt
  const cols=Math.min(12,Math.max(6,...c.rows.map(r=>r.reduce((n,p)=>n+span(p).w,0))));c.free={cols};
  itemsOf(c).forEach(o=>{o.gx=o.gy=null});
  let y=0;
  for(const r of c.rows){
    let x=0,mh=1;
    for(const p of r){const s=span(p);if(x+s.w>cols){x=0;y+=mh;mh=1}
      const[px,py]=findSpot(c,p,x,y,s.w,s.h);p.gx=px;p.gy=py;x+=s.w;mh=Math.max(mh,s.h)}
    y+=mh;
  }
  ensurePos(c);   // Regler kommen danach auf freie Felder
}
function toRows(c){
  const cols=c.free.cols,ps=c.rows.flat().sort((a,b)=>(a.gy-b.gy)||(a.gx-b.gx)),rows=[];
  for(let i=0;i<ps.length;i+=cols)rows.push(ps.slice(i,i+cols));
  c.rows=rows.length?rows:[[]];delete c.free;
  itemsOf(c).forEach(o=>{delete o.gx;delete o.gy});
}

/* ---------- Bilder ---------- */
const imgCache={},imgWant=new Set();
function setImg(id,url){imgCache[id]=url;document.querySelectorAll('.pw[data-im="'+id+'"]').forEach(w=>w.style.setProperty('--im',"url('"+url+"')"))}
async function loadImg(id){
  if(!okId(id))return;
  if(guest){guest.send({t:'img',id});return}                      // Handy im Raum: Bild kommt vom PC
  try{const b=await get(id);if(b)setImg(id,URL.createObjectURL(b))}catch{}
}
function imgUrl(id){if(imgCache[id])return imgCache[id];if(!imgWant.has(id)){imgWant.add(id);loadImg(id)}return''}

/* ---------- Regler: Ziele, Werte ---------- */
const CTL_T={
  master:{n:'Soundboard-Lautstärke',min:0,max:150,def:100,u:'%'},
  cat:{n:'Lautstärke einer Kategorie',min:0,max:150,def:100,u:'%'},
  pad:{n:'Lautstärke eines Buttons',min:0,max:200,def:100,u:'%'},
  rate:{n:'Tempo und Tonhöhe der Sounds',min:50,max:200,def:100,u:'%'},
  spotify:{n:'Spotify-Lautstärke',min:0,max:100,def:50,u:'%',pc:1},
  midi:{n:'MIDI-Regler (Control Change)',min:0,max:127,def:0,u:'',pc:1},
  vm:{n:'Voicemeeter-Parameter',min:-60,max:12,def:0,u:' dB',pc:1},
  gtrig:{n:'Gamepad-Trigger (LT/RT, analog)',min:0,max:100,def:0,u:'%',pc:1},
  gstick:{n:'Gamepad-Joystick (2D)',min:0,max:100,def:0,u:'',pc:1},
};
const VM_PROPS={gain:['Lautstärke (Gain)',-60,12,0,' dB'],pan_x:['Pan links/rechts',-0.5,0.5,0,''],pan_y:['Pan vorn/hinten',-0.5,0.5,0,''],comp:['Kompressor',0,10,0,''],gate:['Gate',0,10,0,''],denoiser:['Rauschfilter',0,10,0,''],eqgain1:['EQ Bass',-12,12,0,' dB'],eqgain2:['EQ Mitten',-12,12,0,' dB'],eqgain3:['EQ Höhen',-12,12,0,' dB']};
let CV={};try{CV=JSON.parse(localStorage.sbxCV)||{}}catch{}
const RCV={};                                   // Werte des fremden Boards, wenn man in einem Raum ist (nie gespeichert)
let _cvT=0;const saveCV=()=>{clearTimeout(_cvT);_cvT=setTimeout(()=>{try{localStorage.sbxCV=JSON.stringify(CV)}catch{}},400)};
const cvGet=c=>(guest?RCV:CV)[c.id]??(c.def??c.min);
const pctOf=(c,v)=>c.max===c.min?0:Math.min(1,Math.max(0,(v-c.min)/(c.max-c.min)));
const stepOf=c=>c.tg==='midi'?1:(c.max-c.min)>=50?1:(c.max-c.min)/200;
const unitOf=c=>c.u!=null?c.u:(c.tg==='vm'?((VM_PROPS[(c.tp&&c.tp.p||'').split('.')[1]]||[])[4]||''):(CTL_T[c.tg]||{}).u||'');
const fmtV=(c,v)=>(Math.abs(c.max-c.min)<=20?Math.round(v*10)/10:Math.round(v))+unitOf(c);

/* Wirkung eines Reglers (am PC bzw. auf dem eigenen Gerät) */
function applyCtl(c,v){
  const tp=c.tp||{};
  if(c.tg==='master')uGain.gain.value=v/100;
  else if(c.tg==='cat'&&tp.cat){catGain[tp.cat]=v/100;if(buses[tp.cat])buses[tp.cat].gain.value=v/100}
  else if(c.tg==='rate'){RATE=v/100;srcs.forEach(s=>{try{s.playbackRate.value=RATE}catch{}})}
  else if(c.tg==='pad'&&tp.pad){padGain[tp.pad]=v/100;srcs.forEach(s=>{if(s._pid===tp.pad)s._g.gain.value=s._base*v/100})}
  else if(c.tg==='spotify'){if(typeof spotifyCmd==='function')spotifyCmd({a:'vol',v:Math.round(v)},null)}
  else if(c.tg==='midi')brs({t:'cc',n:Math.round(+tp.cc)||0,ch:Math.round(+tp.ch)||1,v:Math.round(Math.min(127,Math.max(0,v)))});
  else if(c.tg==='vm'&&tp.p)brs({t:'set',p:tp.p,v:Math.round(v*100)/100});
  else if(c.tg==='gtrig')brs({t:'gt',s:tp.s==='R'?'R':'L',v:v/100});
}
const LOCAL_T=['master','cat','rate','pad'];
function applyAllCtls(){allCtls(S).forEach(c=>{if(LOCAL_T.includes(c.tg))applyCtl(c,cvGet(c))})}   // beim Start nur Audio-Regler setzen, nichts am PC verstellen

function paintCtl(id,v){
  const c=allCtls().find(x=>x.id===id);if(!c)return;
  document.querySelectorAll('.cb[data-cid="'+id+'"]').forEach(cb=>{
    const p=pctOf(c,v);
    if(cb.classList.contains('knob')){const L=KN_C*.75;cb.querySelector('.kv').setAttribute('stroke-dasharray',(L*p).toFixed(2)+' '+KN_C.toFixed(2));cb.querySelector('.kl').setAttribute('transform','rotate('+(-135+270*p).toFixed(1)+' 50 50)')}
    else{const i=cb.querySelector('input');if(i&&+i.value!==v)i.value=v}
    cb.querySelector('.cv').textContent=fmtV(c,v);
  });
}
/* Wert setzen. Eigenes Board: anwenden und speichern. Raum-Gast: an den PC schicken. Vom Gast empfangen (o.from): am PC anwenden, an andere melden. */
function setCtl(c,v,o={}){
  v=+v;if(!Number.isFinite(v))return;v=Math.min(c.max,Math.max(c.min,v));
  if(guest){RCV[c.id]=v;paintCtl(c.id,v);guest.send({t:'cv',id:c.id,v});return}
  CV[c.id]=v;saveCV();paintCtl(c.id,v);applyCtl(c,v);
  if(host)conns.forEach(x=>x!==o.from&&x.open&&x.ok&&(x.panel==='sb'||x.panel==='ct')&&x.send({t:'cv',id:c.id,v}));
}

/* ---------- Darstellung ---------- */
const KN_C=2*Math.PI*38;
function knobHTML(c,v){const p=pctOf(c,v),L=KN_C*.75;
  return '<svg viewBox="0 0 100 100" class="kn"><circle class="kt" cx="50" cy="50" r="38" stroke-dasharray="'+L.toFixed(2)+' '+KN_C.toFixed(2)+'" transform="rotate(135 50 50)"/>'
    +'<circle class="kv" cx="50" cy="50" r="38" stroke-dasharray="'+(L*p).toFixed(2)+' '+KN_C.toFixed(2)+'" transform="rotate(135 50 50)"/>'
    +'<line class="kl" x1="50" y1="50" x2="50" y2="22" transform="rotate('+(-135+270*p).toFixed(1)+' 50 50)"/></svg>'
    +'<b class="cn">'+esc(c.n)+'</b><i class="cv">'+esc(fmtV(c,v))+'</i>';
}
function posStyle(it,free){const s=span(it);return free?'grid-column:'+(it.gx+1)+'/span '+s.w+';grid-row:'+(it.gy+1)+'/span '+s.h+';':(s.w>1?'grid-column:span '+s.w+';':'')}
function padHTML(p,free){
  const s=span(p),sh=SHAPE_IDS.includes(p.sh)?p.sh:'sq',im=p.img&&okId(p.img)?imgUrl(p.img):'';
  const st=[];if(p.c)st.push('--g:'+esc(p.c));if(im)st.push("--im:url('"+im+"')");
  const cls='pad sh-'+sh+(cnt[p.id]>0?' on':'')+(p.img?' hasimg':'')+(p.nl?' nolabel':'');
  return '<div class="pw" data-iid="'+esc(p.id)+'"'+(p.img?' data-im="'+esc(p.img)+'"':'')+' style="'+posStyle(p,free)+st.join(';')+'">'
    +'<button class="'+cls+'" data-id="'+esc(p.id)+'" title="'+esc(p.n)+'"'+(free?'':' style="aspect-ratio:'+s.w+'/'+s.h+'"')+'>'
    +(p.nl?'':'<b>'+esc(p.n)+'</b>')+'<i>'+esc(badge(p))+'</i></button>'+(edit&&free?'<span class="rz" data-rz>◢</span>':'')+'</div>';
}
function ctlHTML(c,free){
  const s=span(c),v=cvGet(c),knob=c.k==='knob',stick=c.k==='stick';
  const inner=stick?'<div class="sbase"><div class="spuck"></div></div><b class="cn">'+esc(c.n)+'</b>':knob?knobHTML(c,v):'<b class="cn">'+esc(c.n)+'</b><input type="range" class="cs" min="'+c.min+'" max="'+c.max+'" step="'+stepOf(c)+'" value="'+v+'"><i class="cv">'+esc(fmtV(c,v))+'</i>';
  return '<div class="pw ctl" data-iid="'+esc(c.id)+'" style="'+posStyle(c,free)+(c.c?'--g:'+esc(c.c)+';':'')+'">'
    +'<div class="cb '+(stick?'stick':knob?'knob':'slider'+(s.h>s.w?' vert':''))+'" data-cid="'+esc(c.id)+'"'+(free?'':' style="aspect-ratio:'+s.w+'/'+s.h+'"')+'>'+inner+'</div>'
    +(edit&&free?'<span class="rz" data-rz>◢</span>':'')+'</div>';
}
function gridHTML(){
  const c=cat();
  if(c.free){
    ensurePos(c);const cols=c.free.cols,cell=cellPx();
    const rowsN=itemsOf(c).reduce((m,o)=>Math.max(m,o.gy+span(o).h),0)+(edit?2:0);
    return '<div class="fgrid'+(edit?' fedit':'')+'" data-cell="'+cell+'" data-gap="'+GAP+'" style="--cols:'+cols+';--cell:'+cell+'px;--rows:'+Math.max(1,rowsN)+'">'
      +c.rows.flat().map(p=>padHTML(p,true)).join('')+(c.ctls||[]).map(x=>ctlHTML(x,true)).join('')+'</div>';
  }
  return c.rows.map((r,ri)=>'<div class="row">'+r.map(p=>padHTML(p,false)).join('')+(edit?'<button class="pad add" data-ar="'+ri+'">+ Button</button>':'')+'</div>').join('')
    +(c.ctls&&c.ctls.length?'<div class="row ctlrow">'+c.ctls.map(x=>ctlHTML(x,false)).join('')+'</div>':'')
    +(edit?'<button class="add" id="addRow" style="padding:14px">+ Reihe</button>':'');
}

/* ---------- Bedienung der Regler ---------- */
const ctlView=id=>allCtls().find(x=>x.id===id);
const G=$('#grid');
G.addEventListener('input',e=>{if(edit)return;const cb=e.target.closest('.cb.slider');if(!cb)return;const c=ctlView(cb.dataset.cid);if(c)setCtl(c,+e.target.value)});
let _kd=null;
G.addEventListener('pointerdown',e=>{
  if(edit)return;const cb=e.target.closest('.cb.knob');if(!cb)return;const c=ctlView(cb.dataset.cid);if(!c)return;
  e.preventDefault();try{cb.setPointerCapture(e.pointerId)}catch{}
  _kd={c,x:e.clientX,y:e.clientY,v:cvGet(c),id:e.pointerId};
});
addEventListener('pointermove',e=>{
  if(!_kd||e.pointerId!==_kd.id)return;
  const d=((_kd.y-e.clientY)+(e.clientX-_kd.x))/(e.shiftKey?680:170);        // nach oben/rechts = mehr, Shift = fein
  setCtl(_kd.c,_kd.v+d*(_kd.c.max-_kd.c.min));
});
const _ke=e=>{if(_kd&&e.pointerId===_kd.id)_kd=null};addEventListener('pointerup',_ke);addEventListener('pointercancel',_ke);
G.addEventListener('dblclick',e=>{if(edit)return;const cb=e.target.closest('.cb');if(!cb)return;const c=ctlView(cb.dataset.cid);if(c)setCtl(c,c.def??c.min)});   // Doppeltippen = Startwert
G.addEventListener('wheel',e=>{if(edit)return;const cb=e.target.closest('.cb.knob');if(!cb)return;const c=ctlView(cb.dataset.cid);if(!c)return;
  e.preventDefault();setCtl(c,cvGet(c)+(e.deltaY<0?1:-1)*(c.max-c.min)/50)},{passive:false});
