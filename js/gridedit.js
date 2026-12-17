/* Bearbeiten: Werkzeugleiste, Ziehen und Größe ändern im freien Raster, Regler-Editor, Form/Größe/Bild im Button-Editor */
let _dg=null,justDragged=0;

/* ---------- Werkzeugleiste (nur im Bearbeiten-Modus) ---------- */
function renderBar(){
  const b=$('#ebar');if(!b)return;
  if(!edit||guest){b.innerHTML='';b.hidden=true;return}
  const c=cat();b.hidden=false;
  b.innerHTML='<button data-b="pad">＋ Button</button><button data-b="slider">＋ Schieberegler</button><button data-b="knob">＋ Drehregler</button><button data-b="gptpl" class="pc" title="Fertiger Controller: Tasten, Steuerkreuz, Trigger und zwei Joysticks">🎮 Gamepad-Vorlage</button><span class="sp"></span>'
    +(c.free?'<span class="lab">Spalten</span><button data-b="cm" title="Weniger Spalten">−</button><b>'+c.free.cols+'</b><button data-b="cp" title="Mehr Spalten">+</button><button data-b="flow" title="Zurück zu automatischen Reihen">☰ Reihen-Ansicht</button>'
      :'<button data-b="free" title="Buttons und Regler frei auf einem Raster anordnen">▦ Freies Raster</button>');
}
function placeNew(c,it){if(c.free){const s=span(it);const[x,y]=findSpot(c,it,0,0,s.w,s.h);it.gx=x;it.gy=y}}
$('#ebar').addEventListener('click',e=>{
  const k=e.target.dataset.b;if(!k||guest)return;const c=cat();
  if(k==='pad'){const p=mk('Neu');(c.rows[c.rows.length-1]||(c.rows.push([]),c.rows[0])).push(p);placeNew(c,p)}
  else if(k==='slider'||k==='knob'){
    const T=CTL_T.master,x={id:uid(),t:'ctl',k,n:k==='knob'?'Regler':'Lautstärke',tg:'master',tp:{},min:T.min,max:T.max,def:T.def,gw:k==='knob'?1:2,gh:1};
    (c.ctls=c.ctls||[]).push(x);placeNew(c,x);save();render();return openCtl(x);
  }
  else if(k==='gptpl'){addGamepadTemplate();return}
  else if(k==='free')toFree(c);
  else if(k==='flow')toRows(c);
  else if(k==='cp'){c.free.cols=Math.min(16,c.free.cols+1)}
  else if(k==='cm'){const mx=itemsOf(c).reduce((m,o)=>Math.max(m,(o.gx||0)+span(o).w),1);c.free.cols=Math.max(mx,3,c.free.cols-1)}   // nie schmaler als der rechteste Button
  save();render();
});

/* ---------- Ziehen und Größe ändern ---------- */
$('#grid').addEventListener('pointerdown',e=>{
  if(!edit||guest)return;const c=cat();if(!c.free)return;
  const w=e.target.closest('.pw');if(!w)return;const it=itemsOf(c).find(o=>o.id===w.dataset.iid);if(!it)return;
  const g=w.closest('.fgrid');if(!g)return;
  _dg={it,w,c,mode:e.target.closest('[data-rz]')?'rz':'mv',x0:e.clientX,y0:e.clientY,id:e.pointerId,moved:false,unit:(+g.dataset.cell)+(+g.dataset.gap),cell:+g.dataset.cell,gap:+g.dataset.gap};
  try{w.setPointerCapture(e.pointerId)}catch{}
});
addEventListener('pointermove',e=>{
  if(!_dg||e.pointerId!==_dg.id)return;
  const dx=e.clientX-_dg.x0,dy=e.clientY-_dg.y0;
  if(!_dg.moved&&Math.hypot(dx,dy)<5)return;_dg.moved=true;
  const w=_dg.w;
  if(_dg.mode==='mv'){w.style.transform='translate('+dx+'px,'+dy+'px)';w.style.zIndex=5;w.style.opacity='.85'}
  else{const s=span(_dg.it);w.style.justifySelf='start';w.style.alignSelf='start';
    w.style.width=Math.max(_dg.cell,s.w*_dg.unit-_dg.gap+dx)+'px';w.style.height=Math.max(_dg.cell,s.h*_dg.unit-_dg.gap+dy)+'px'}
});
function endDrag(e,cancel){
  if(!_dg||e.pointerId!==_dg.id)return;const d=_dg;_dg=null;
  if(!d.moved||cancel){render();return}
  justDragged=Date.now();
  const dx=e.clientX-d.x0,dy=e.clientY-d.y0,s=span(d.it),c=d.c,cols=c.free.cols;
  if(d.mode==='mv'){
    const[x,y]=findSpot(c,d.it,Math.round(d.it.gx+dx/d.unit),Math.round(d.it.gy+dy/d.unit),s.w,s.h);
    d.it.gx=x;d.it.gy=y;
  }else{
    let nw=Math.max(1,Math.min(6,cols-d.it.gx,Math.round(s.w+dx/d.unit))),nh=Math.max(1,Math.min(6,Math.round(s.h+dy/d.unit)));
    while((nw>s.w||nh>s.h)&&collides(c,d.it,d.it.gx,d.it.gy,nw,nh)){if(nw-s.w>=nh-s.h&&nw>s.w)nw--;else if(nh>s.h)nh--;else nw--}   // wächst nur, soweit Platz ist
    d.it.gw=nw;d.it.gh=nh;
  }
  save();render();
}
addEventListener('pointerup',e=>endDrag(e,false));addEventListener('pointercancel',e=>endDrag(e,true));

/* ---------- Regler antippen im Bearbeiten-Modus -> Editor ---------- */
$('#grid').addEventListener('click',e=>{
  if(!edit||guest||Date.now()-justDragged<300)return;
  const cb=e.target.closest('.cb');if(!cb)return;
  const c=findCtl(cb.dataset.cid);if(c)openCtl(c);
});

/* ---------- Regler-Editor ---------- */
let _ctl=null;
const _opt=(v,t,sel)=>'<option value="'+esc(v)+'"'+(String(sel)===String(v)?' selected':'')+'>'+esc(t)+'</option>';
const _sizes=sel=>[1,2,3,4,5,6].map(n=>_opt(n,n,sel)).join('');
function ctlParamsHTML(tg,tp){
  tp=tp||{};
  if(tg==='cat')return '<label>Kategorie</label><select id="cdp1">'+S.decks.flatMap(d=>d.cats.map(c=>_opt(c.id,d.name+' › '+c.name,tp.cat))).join('')+'</select>';
  if(tg==='pad')return '<label>Button</label><select id="cdp1">'+S.decks.flatMap(d=>d.cats.flatMap(c=>c.rows.flat().map(p=>_opt(p.id,c.name+' › '+p.n,tp.pad)))).join('')+'</select>';
  if(tg==='gtrig'||tg==='gstick')return '<label>Seite</label><select id="cdp1">'+_opt('L','Links (L)',tp.s||'L')+_opt('R','Rechts (R)',tp.s)+'</select>';
  if(tg==='midi')return '<div style="display:flex;gap:8px"><div style="flex:1"><label>Controller-Nr. (CC 0–127)</label><input type="number" id="cdp1" min="0" max="127" value="'+(tp.cc??1)+'"></div><div style="flex:1"><label>Kanal 1–16</label><input type="number" id="cdp2" min="1" max="16" value="'+(tp.ch??1)+'"></div></div>';
  if(tg==='vm'){const m=/^([sb])(\d)\.(\w+)$/.exec(tp.p||'')||['','s','0','gain'];
    return '<div style="display:flex;gap:8px"><div style="flex:1"><label>Art</label><select id="cdp1">'+_opt('s','Eingang (Strip)',m[1])+_opt('b','Ausgang (Bus)',m[1])+'</select></div><div style="flex:1"><label>Nummer</label><select id="cdp2">'+[0,1,2,3,4,5,6,7].map(n=>_opt(n,n+1,m[2])).join('')+'</select></div></div>'
      +'<label>Eigenschaft</label><select id="cdp3">'+Object.entries(VM_PROPS).map(([k,v])=>_opt(k,v[0],m[3])).join('')+'</select>'}
  return '';
}
function readCtlParams(tg){
  const v=i=>{const e=document.getElementById('cdp'+i);return e?e.value:''};
  if(tg==='cat')return{cat:v(1)};if(tg==='pad')return{pad:v(1)};
  if(tg==='gtrig'||tg==='gstick')return{s:v(1)==='R'?'R':'L'};
  if(tg==='midi')return{cc:Math.min(127,Math.max(0,Math.round(+v(1)||0))),ch:Math.min(16,Math.max(1,Math.round(+v(2)||1)))};
  if(tg==='vm')return{p:v(1)+v(2)+'.'+v(3)};
  return{};
}
function ctlDefaults(tg,tp){   // sinnvolle Grenzen je Ziel
  if(tg==='vm'){const pr=VM_PROPS[(tp.p||'').split('.')[1]]||VM_PROPS.gain;return{min:pr[1],max:pr[2],def:pr[3]}}
  const T=CTL_T[tg];return{min:T.min,max:T.max,def:T.def};
}
function openCtl(c){
  _ctl=c;
  $('#cdn').value=c.n;$('#cdk').value=c.k;$('#cdc').value=c.c||'#ff8a00';
  $('#cdt').innerHTML=Object.entries(CTL_T).filter(([k,T])=>!(T.pc&&MOB&&!guest)).map(([k,T])=>_opt(k,T.n,c.tg)).join('');
  $('#cdp').innerHTML=ctlParamsHTML(c.tg,c.tp);
  $('#cdmin').value=c.min;$('#cdmax').value=c.max;$('#cddef').value=c.def??c.min;
  $('#cdgw').innerHTML=_sizes(span(c).w);$('#cdgh').innerHTML=_sizes(span(c).h);
  $('#ced').showModal();
}
$('#cdk').onchange=e=>{if(e.target.value==='stick'&&$('#cdt').value!=='gstick'){$('#cdt').value='gstick';$('#cdt').dispatchEvent(new Event('change'))}};
$('#cdt').onchange=e=>{const tg=e.target.value;if(tg==='gstick')$('#cdk').value='stick';else if($('#cdk').value==='stick')$('#cdk').value='slider';$('#cdp').innerHTML=ctlParamsHTML(tg,{});const d=ctlDefaults(tg,{});$('#cdmin').value=d.min;$('#cdmax').value=d.max;$('#cddef').value=d.def};
$('#cdp').onchange=e=>{if($('#cdt').value==='vm'){const d=ctlDefaults('vm',readCtlParams('vm'));$('#cdmin').value=d.min;$('#cdmax').value=d.max;$('#cddef').value=d.def}};
$('#cdcc').onclick=()=>$('#cdc').dataset.none='1';
$('#cdcl').onclick=()=>$('#ced').close();
$('#cddel').onclick=()=>{const c=cat();c.ctls=(c.ctls||[]).filter(x=>x!==_ctl);delete CV[_ctl.id];saveCV();$('#ced').close();save();render()};
$('#cdok').onclick=()=>{
  const min=+$('#cdmin').value,max=+$('#cdmax').value,tg=$('#cdt').value;
  if(!(max>min))return toast('Das Maximum muss größer als das Minimum sein.');
  const tp=readCtlParams(tg);
  if((tg==='cat'&&!tp.cat)||(tg==='pad'&&!tp.pad))return toast('Bitte wähle aus, was der Regler steuern soll.');
  const c=_ctl,def=Math.min(max,Math.max(min,Number.isFinite(+$('#cddef').value)?+$('#cddef').value:min));
  const kind=tg==='gstick'?'stick':($('#cdk').value==='stick'?'slider':$('#cdk').value);
  Object.assign(c,{n:$('#cdn').value.trim()||'Regler',k:kind,tg,tp,min,max,def,gw:+$('#cdgw').value,gh:+$('#cdgh').value});
  if($('#cdc').dataset.none==='1'){delete c.c}else c.c=$('#cdc').value;$('#cdc').dataset.none='';
  delete CV[c.id];refit(cat(),c);saveCV();applyCtl(c,cvGet(c));$('#ced').close();save();render();
};

/* ---------- Button-Editor: Form, Größe, Bild ---------- */
let edImg=null;   // neu gewähltes Bild {id, blob}, wird beim Speichern abgelegt
function padFormInit(){
  edImg=null;ed.sh=SHAPE_IDS.includes(ed.sh)?ed.sh:'sq';
  $('#eshs').innerHTML=SHAPES.map(([k,n])=>'<button type="button" data-sh="'+k+'" title="'+n+'" class="shp sh-'+k+(ed.sh===k?' a':'')+'"></button>').join('');
  $('#egw').innerHTML=_sizes(span(ed).w);$('#egh').innerHTML=_sizes(span(ed).h);
  $('#enl').checked=!!ed.nl;showEdImg(ed.img&&okId(ed.img)?imgUrl(ed.img):'');
}
function showEdImg(url){const i=$('#eimp');i.style.display=url?'block':'none';if(url)i.src=url;$('#eimx').style.display=url?'':'none'}
$('#eshs').onclick=e=>{const k=e.target.dataset.sh;if(!k)return;ed.sh=k;$('#eshs').querySelectorAll('.shp').forEach(b=>b.classList.toggle('a',b.dataset.sh===k))};
$('#eim').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  try{const blob=await scaleImage(f);edImg={id:'img'+uid(),blob};showEdImg(URL.createObjectURL(blob))}
  catch{toast('Dieses Bild konnte nicht gelesen werden.')}
};
$('#eimx').onclick=()=>{edImg=null;ed.img='';showEdImg('')};
async function scaleImage(file,max=512){
  let src,w,h;
  try{src=await createImageBitmap(file);w=src.width;h=src.height}
  catch{src=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=URL.createObjectURL(file)});w=src.naturalWidth;h=src.naturalHeight}
  const k=Math.min(1,max/Math.max(w,h)),cv=document.createElement('canvas');
  cv.width=Math.max(1,Math.round(w*k));cv.height=Math.max(1,Math.round(h*k));cv.getContext('2d').drawImage(src,0,0,cv.width,cv.height);
  const to=(t,q)=>new Promise(r=>cv.toBlob(b=>r(b),t,q));
  const wp=await to('image/webp',.88);return wp&&wp.type==='image/webp'?wp:await to('image/jpeg',.88);   // Safari kann kein WebP schreiben
}
/* beim Speichern: Bild ablegen, alte Bilddatei entfernen */
async function padFormSave(){
  ed.gw=+$('#egw').value;ed.gh=+$('#egh').value;ed.nl=$('#enl').checked;
  const old=editP.img;
  if(edImg){await put(edImg.id,edImg.blob);ed.img=edImg.id;setImg(edImg.id,URL.createObjectURL(edImg.blob))}
  if(old&&old!==ed.img){try{await delKey(old)}catch{}}
}
