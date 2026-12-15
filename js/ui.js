/* Darstellung: Decks, Kategorien, Reihen, Buttons, Design */
const LB={KeyY:'Z',KeyZ:'Y',Minus:'ß',Equal:'´',BracketLeft:'Ü',BracketRight:'+',Semicolon:'Ö',Quote:'Ä',Backslash:'#',Backquote:'^',IntlBackslash:'<',Slash:'-',Comma:',',Period:'.',Escape:'Esc',Backspace:'⌫',Enter:'⏎',Space:'Leertaste',ShiftLeft:'⇧',ShiftRight:'⇧',ControlLeft:'Strg',ControlRight:'Strg',AltLeft:'Alt',AltRight:'AltGr',MetaLeft:'⊞',CapsLock:'⇪',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',NumpadAdd:'N+',NumpadSubtract:'N-',NumpadMultiply:'N*',NumpadDivide:'N/',NumpadEnter:'N⏎',NumpadDecimal:'N,'};
const lbl=c=>c?(LB[c]||c.replace(/^(Key|Digit)/,'').replace('Numpad','N')):'–';
const badge=p=>{const k=p.a.filter(a=>a.y==='k').map(a=>lbl(a.k)+(a.hm==='hold'?'↧':a.hm==='tog'?'⇅':'')).join(p.m==='seq'?'›':'+'),s=p.a.filter(a=>a.y==='s').length;return(s?'🔊'+(s>1?s:''):'')+(k?' ⌨ '+k:'')+(p.a.length>1?(p.m==='seq'?' ⇢':' ⇉'):'')};
function render(){
  if(guest&&edit){edit=false;$('#editBtn').classList.remove('a')}   // als Raum-Gast gibt es nichts zu bearbeiten
  document.body.classList.toggle('remote',!!guest);
  $('#roomBtn').textContent=guest?'⌁ Raum '+roomCode+' ●':'⌁ Raum';$('#rleave').style.display=guest?'':'none';
  const v=view();document.documentElement.dataset.theme=v.theme;document.documentElement.style.setProperty('--glow',v.glow);document.documentElement.style.setProperty('--ps',(S.size||100)+'px');
  $('#theme').value=v.theme;$('#glow').value=v.glow;
  D=Math.min(D,v.decks.length-1);C=Math.min(C,cur().cats.length-1);
  $('#deck').innerHTML=v.decks.map((d,i)=>`<option value="${i}" ${i==D?'selected':''}>${esc(d.name)}</option>`).join('');
  $('#tabs').innerHTML=cur().cats.map((c,i)=>`<button class="tab ${i==C?'a':''}" data-c="${i}">${esc(c.name)}</button>`).join('')+(edit?'<button class="edc" id="addCat">+ Kategorie</button><button class="edc" id="renCat">✎ Name</button><button class="edc" id="upCat" title="Mehrere Audio-Dateien auswählen – jede wird ein Button, der Name kommt vom Dateinamen">⬆ Sounds hochladen</button>':'');
  $('#grid').innerHTML=cat().rows.map((r,ri)=>`<div class="row">${r.map(p=>`<button class="pad ${cnt[p.id]>0?'on':''}" data-id="${esc(p.id)}" ${p.c?`style="--g:${esc(p.c)}"`:''}><b>${esc(p.n)}</b><i>${esc(badge(p))}</i></button>`).join('')}${edit?`<button class="pad add" data-ar="${ri}">+ Button</button>`:''}</div>`).join('')+(edit?'<button class="add" id="addRow" style="padding:14px">+ Reihe</button>':'');
  document.body.classList.toggle('edit',edit);
}
const ptr=new Map();   // welcher Finger/Mauszeiger hält welchen Button
$('#grid').addEventListener('pointerdown',e=>{
  const b=e.target.closest('.pad');if(!b||edit||b.dataset.ar)return;
  const p=allPads().find(x=>x.id===b.dataset.id);if(p){ptr.set(e.pointerId,p.id);trigger(p)}});
const up=e=>{const id=ptr.get(e.pointerId);if(id){ptr.delete(e.pointerId);untrigger({id})}};
addEventListener('pointerup',up);addEventListener('pointercancel',up);
$('#grid').addEventListener('contextmenu',e=>{if(!edit)e.preventDefault()});   // langes Drücken am Handy soll kein Menü öffnen
$('#grid').addEventListener('click',e=>{
  const t=e.target;
  if(t.id==='addRow'){cat().rows.push([]);save();render();return}
  const b=t.closest('.pad');if(!b||!edit)return;
  if(b.dataset.ar!=null){cat().rows[b.dataset.ar].push(mk('Neu'));save();render();return}
  openEd(allPads().find(x=>x.id===b.dataset.id));
});
$('#tabs').onclick=e=>{const t=e.target;
  if(t.dataset.c!=null){C=+t.dataset.c;render()}
  if(t.id==='addCat'){const n=prompt('Name der Kategorie?');if(n){cur().cats.push({name:n,rows:[[]]});C=cur().cats.length-1;save();render()}}
  if(t.id==='renCat'){const n=prompt('Neuer Name?',cat().name);if(n){cat().name=n;save();render()}}};
$('#deck').onchange=e=>{D=+e.target.value;C=0;render()};
$('#addDeck').onclick=()=>{const n=prompt('Name des Decks?');if(n){S.decks.push({name:n,cats:[{name:'Allgemein',rows:[[]]}]});D=S.decks.length-1;C=0;save();render()}};
$('#stop').onclick=()=>guest?guest.send({t:'x'}):stopAll();
$('#editBtn').onclick=e=>{edit=!edit;e.target.classList.toggle('a',edit);render()};
$('#theme').onchange=e=>{if(R)return;S.theme=e.target.value;save();render()};
$('#glow').oninput=e=>{if(R)return;S.glow=e.target.value;save();render()};

$('#size').value=S.size||100;
$('#size').oninput=e=>{S.size=+e.target.value;document.documentElement.style.setProperty('--ps',S.size+'px');localStorage.sbx=JSON.stringify(S)};
