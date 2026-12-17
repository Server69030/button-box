/* Button-Editor (Aktionen, Modus, MIDI-Note, Farbe) */
let editP=null;
function openEd(p){editP=p;ed=JSON.parse(JSON.stringify(p));edFiles={};$('#en').value=ed.n;$('#em').value=ed.m;$('#emn').value=ed.mn??'';$('#ec').value=ed.c||'#ff8a00';acts();padFormInit();$('#ed').showModal()}
function acts(){$('#acts').innerHTML=ed.a.map((a,i)=>a.y==='g'?gpRow(a,i)
  :a.y==='s'
  ?`<div class="act">🔊 <input type="file" data-fi="${i}" accept="audio/*"><input type="range" data-v="${i}" min="0" max="1" step=".01" value="${a.v??1}" title="Lautstärke"><button data-x="${i}">✕</button><small>${esc(a.f||'noch keine Datei')}</small></div>`
  :`<div class="act">⌨ <button data-k="${i}" style="flex:1">${lbl(a.k)}</button><select data-hm="${i}" title="Wie die Taste gedrückt wird" style="width:auto!important">${[['ms','kurz drücken'],['hold','halten (solange Button gedrückt)'],['tog','umschalten (an/aus)']].map(([v,t])=>`<option value="${v}" ${(a.hm||'ms')===v?'selected':''}>${t}</option>`).join('')}</select>${(a.hm||'ms')==='ms'?`<input type="number" data-h="${i}" value="${a.h||60}" min="10" step="10" title="Haltedauer ms"> ms`:''}<button data-x="${i}">✕</button>${a.hm==='hold'?'<small>Die Taste bleibt unten, solange du den Button gedrückt hältst, und wird beim Loslassen freigegeben.</small>':a.hm==='tog'?'<small>Erster Druck hält die Taste, der nächste Druck auf den Button lässt sie los. „Stopp“ löst sie ebenfalls.</small>':''}</div>`).join('')||'<small style="opacity:.6">Noch keine Aktion – füge einen Sound oder eine PC-Taste hinzu.</small>'}
$('#aS').onclick=()=>{ed.a.push({id:uid(),y:'s',v:1,f:''});acts()};
$('#aK').onclick=()=>{ed.a.push({id:uid(),y:'k',k:'',h:60});tgt=ed.a.length-1;acts();buildKb();$('#kbd').showModal()};
$('#acts').onclick=e=>{const d=e.target.dataset;if(d.x!=null){ed.a.splice(+d.x,1);acts()}if(d.k!=null){tgt=+d.k;buildKb();$('#kbd').showModal()}};
$('#acts').onchange=e=>{const d=e.target.dataset;
  if(d.fi!=null){const f=e.target.files[0];if(f){const a=ed.a[+d.fi];edFiles[a.id]=f;a.f=f.name;acts()}}
  if(d.h!=null)ed.a[+d.h].h=+e.target.value;
  if(d.gb!=null)ed.a[+d.gb].b=e.target.value;
  if(d.hm!=null){ed.a[+d.hm].hm=e.target.value;acts()}};
$('#acts').oninput=e=>{if(e.target.dataset.v!=null)ed.a[+e.target.dataset.v].v=+e.target.value};
$('#ec').oninput=e=>ed.c=e.target.value;$('#ecc').onclick=()=>{ed.c='';$('#ec').value='#ff8a00'};
$('#ecl').onclick=()=>$('#ed').close();
$('#edel').onclick=()=>{cat().rows.forEach(r=>{const i=r.indexOf(editP);if(i>=0)r.splice(i,1)});$('#ed').close();save();render()};
$('#eok').onclick=async()=>{
  ed.n=$('#en').value;ed.m=$('#em').value;ed.mn=$('#emn').value===''?null:+$('#emn').value;
  try{for(const[id,f]of Object.entries(edFiles)){await put(id,f);delete bufs[id]}await padFormSave()}
  catch{return toast('Der Sound konnte nicht gespeichert werden. Ist der Speicher des Geräts voll?')}
  Object.assign(editP,{n:ed.n,c:ed.c,m:ed.m,mn:ed.mn,a:ed.a,sh:ed.sh,gw:ed.gw,gh:ed.gh,nl:ed.nl,img:ed.img||''});
  if(!editP.img)delete editP.img;refit(cat(),editP);$('#ed').close();save();render()};
