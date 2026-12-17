/* Admin-Seite: Bibliothek bauen (Packs, Sounds, Bilder) und veröffentlichen (ZIP oder GitHub).
   Der Entwurf liegt in diesem Browser (Aufbau in localStorage, Dateien in IndexedDB „sbx-admin“). */
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[<>&"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]));
const uid=()=>Math.random().toString(36).slice(2,9);

/* ---------- Speicher für Dateien ---------- */
const adb=new Promise((res,rej)=>{const o=indexedDB.open('sbx-admin',1);o.onupgradeneeded=()=>o.result.createObjectStore('f');o.onsuccess=()=>res(o.result);o.onerror=()=>rej(o.error)});
const atx=async(mode,fn)=>{const d=await adb;return new Promise((res,rej)=>{const t=d.transaction('f',mode),r=fn(t.objectStore('f'));t.oncomplete=()=>res(r&&r.result);t.onerror=t.onabort=()=>rej(t.error||new Error('Speicherfehler'))})};
const aput=(k,v)=>atx('readwrite',s=>s.put(v,k)),aget=k=>atx('readonly',s=>s.get(k)),adel=k=>atx('readwrite',s=>s.delete(k)),akeys=()=>atx('readonly',s=>s.getAllKeys());

/* ---------- Entwurf ---------- */
let L;try{L=libClean(JSON.parse(localStorage.sbxLib))}catch{L={v:1,name:'Meine Bibliothek',updated:'',packs:[]}}
let sel=L.packs[0]?L.packs[0].id:null,_tgt=null,_audio=null,busy=false;
const P=()=>L.packs.find(p=>p.id===sel);
const saveL=()=>{try{localStorage.sbxLib=JSON.stringify(L)}catch{msg('Der Entwurf konnte nicht gespeichert werden (Speicher voll?).','bad')}};
async function gc(){   // Dateien, die nirgends mehr vorkommen, aus dem Speicher werfen
  const used=new Set(libFiles(L));for(const k of await akeys())if(!used.has(k))await adel(k);
}
function msg(t,cls){const m=$('#msg');m.hidden=!t;m.textContent=t||'';m.className=cls||''}
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('show');clearTimeout(toast._t);toast._t=setTimeout(()=>e.classList.remove('show'),3500)}

/* ---------- Bilder verkleinern ---------- */
async function scaleImage(file,max=512){
  let src,w,h;
  try{src=await createImageBitmap(file);w=src.width;h=src.height}
  catch{src=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=URL.createObjectURL(file)});w=src.naturalWidth;h=src.naturalHeight}
  const k=Math.min(1,max/Math.max(w,h)),cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(w*k));cv.height=Math.max(1,Math.round(h*k));
  cv.getContext('2d').drawImage(src,0,0,cv.width,cv.height);
  const to=(t,q)=>new Promise(r=>cv.toBlob(b=>r(b),t,q)),wp=await to('image/webp',.88);
  return wp&&wp.type==='image/webp'?{blob:wp,ext:'webp'}:{blob:await to('image/jpeg',.88),ext:'jpg'};
}
const thumbs={};   // Vorschau-Adressen für Bilder
async function thumb(path){if(!path)return'';if(thumbs[path])return thumbs[path];const b=await aget(path);return b?(thumbs[path]=URL.createObjectURL(b)):''}

/* ---------- Anzeige ---------- */
async function renderAll(){
  $('#libName').value=L.name;
  $('#packs').innerHTML=L.packs.map(p=>'<button class="pk'+(p.id===sel?' sel':'')+'" data-sel="'+esc(p.id)+'"><i style="'+(p.color?'--g:'+esc(p.color):'')+'"></i><span>'+esc(p.name)+'</span><small>'+p.sounds.length+'</small></button>').join('')||'<p class="hint">Noch kein Pack.</p>';
  const n=L.packs.reduce((a,p)=>a+p.sounds.length,0);$('#stats').textContent=L.packs.length+' Pack'+(L.packs.length===1?'':'s')+' · '+n+' Sound'+(n===1?'':'s');
  const p=P();
  if(!p){$('#pack').innerHTML='<div class="card"><p>Lege links ein Pack an. Ein Pack ist eine Sammlung von Sounds, zum Beispiel „Memes“ oder „Stream-Effekte“.</p></div>';return}
  const cov=await thumb(p.cover);
  const rows=await Promise.all(p.sounds.map(async(s,i)=>{const im=await thumb(s.img);
    return '<div class="snd" data-id="'+esc(s.id)+'"><button class="pl" data-act="play" title="Probehören">▶</button><input class="nm" data-sn="'+esc(s.id)+'" value="'+esc(s.name)+'" maxlength="60">'
      +'<input type="color" data-sc="'+esc(s.id)+'" value="'+esc(s.color||p.color||'#ff8a00')+'" title="Farbe des Buttons">'
      +'<span class="thumb" data-act="simg" title="Bild für diesen Button">'+(im?'<img alt="" src="'+im+'">':'Bild')+'</span>'+(s.img?'<button data-act="simgx" title="Bild entfernen">✕</button>':'')
      +'<button data-act="sup"'+(i?'':' disabled')+'>↑</button><button data-act="sdn"'+(i<p.sounds.length-1?'':' disabled')+'>↓</button><button class="danger-t" data-act="sdel" title="Sound löschen">🗑</button></div>'}));
  $('#pack').innerHTML='<div class="card"><div class="bar"><b>Pack bearbeiten</b><div class="sp"></div><button data-act="pup">↑</button><button data-act="pdn">↓</button><button class="danger-t" data-act="pdel">Pack löschen</button></div>'
    +'<div class="two"><div><label>Name</label><input data-f="name" value="'+esc(p.name)+'" maxlength="60"></div><div><label>Farbe</label><input type="color" data-pc value="'+esc(p.color||'#ff8a00')+'"></div></div>'
    +'<label>Beschreibung (optional)</label><input data-f="desc" value="'+esc(p.desc)+'" maxlength="300">'
    +'<label>Titelbild (optional)</label><div class="cov"><span class="thumb">'+(cov?'<img alt="" src="'+cov+'">':'♪')+'</span><button data-act="cover">Bild wählen</button>'+(p.cover?'<button data-act="coverx">Entfernen</button>':'')+'</div></div>'
    +'<div class="card"><div class="bar"><b>Sounds ('+p.sounds.length+')</b><div class="sp"></div><button class="tab a" data-act="addSounds">＋ Sounds hinzufügen</button></div>'
    +(rows.join('')||'<p class="hint">Noch keine Sounds. Wähle beliebig viele Audio-Dateien aus, der Name kommt vom Dateinamen.</p>')+'</div>';
}

/* ---------- Bedienung ---------- */
$('#libName').oninput=e=>{L.name=e.target.value.slice(0,60);saveL()};
$('#addPack').onclick=()=>{const p={id:'p'+uid(),name:'Neues Pack',desc:'',color:'',cover:'',sounds:[]};L.packs.push(p);sel=p.id;saveL();renderAll()};
$('#packs').onclick=e=>{const b=e.target.closest('[data-sel]');if(b){sel=b.dataset.sel;renderAll()}};
function move(arr,i,d){const j=i+d;if(j<0||j>=arr.length)return;[arr[i],arr[j]]=[arr[j],arr[i]]}
$('#pack').addEventListener('input',e=>{
  const p=P(),d=e.target.dataset;if(!p)return;
  if(d.f)p[d.f]=e.target.value.slice(0,d.f==='name'?60:300);
  if(d.pc!==undefined)p.color=e.target.value;
  if(d.sn){const s=p.sounds.find(x=>x.id===d.sn);if(s)s.name=e.target.value.slice(0,60)}
  if(d.sc){const s=p.sounds.find(x=>x.id===d.sc);if(s)s.color=e.target.value}
  saveL();if(d.f==='name'){const b=$('.pk.sel span');if(b)b.textContent=p.name}
});
$('#pack').addEventListener('click',async e=>{
  const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act,p=P(),row=b.closest('.snd'),sid=row&&row.dataset.id;
  if(a==='addSounds')$('#fSounds').click();
  else if(a==='cover'){_tgt={kind:'cover'};$('#fImg').click()}
  else if(a==='simg'){_tgt={kind:'sound',id:sid};$('#fImg').click()}
  else if(a==='coverx'){p.cover='';saveL();await renderAll();gc()}
  else if(a==='simgx'){p.sounds.find(x=>x.id===sid).img='';saveL();await renderAll();gc()}
  else if(a==='play')playSound(p.sounds.find(x=>x.id===sid).file,row);
  else if(a==='sup'||a==='sdn'){move(p.sounds,p.sounds.findIndex(x=>x.id===sid),a==='sup'?-1:1);saveL();renderAll()}
  else if(a==='sdel'){p.sounds=p.sounds.filter(x=>x.id!==sid);saveL();await renderAll();gc()}
  else if(a==='pup'||a==='pdn'){move(L.packs,L.packs.indexOf(p),a==='pup'?-1:1);saveL();renderAll()}
  else if(a==='pdel'){if(!confirm('Pack „'+p.name+'“ mit allen '+p.sounds.length+' Sounds löschen?'))return;L.packs=L.packs.filter(x=>x!==p);sel=L.packs[0]?L.packs[0].id:null;saveL();await renderAll();gc()}
});
async function playSound(path,row){
  if(_audio){_audio.pause();_audio=null}document.querySelectorAll('.snd.play').forEach(r=>r.classList.remove('play'));
  const was=row.dataset.on==='1';document.querySelectorAll('.snd').forEach(r=>r.dataset.on='');if(was)return;
  const b=await aget(path);if(!b)return toast('Die Datei fehlt im Speicher.');
  _audio=new Audio(URL.createObjectURL(b));row.classList.add('play');row.dataset.on='1';
  _audio.onended=()=>{row.classList.remove('play');row.dataset.on=''};_audio.play().catch(()=>{});
}

/* Sounds hinzufügen (viele auf einmal, Name = Dateiname) */
$('#fSounds').onchange=async e=>{
  const files=[...e.target.files].sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));e.target.value='';const p=P();if(!p||!files.length)return;
  let skipped=0,add=0;
  for(const f of files){
    const ext=libExt(f);if(!ext||f.size>100*1024*1024||p.sounds.length>=500){skipped++;continue}
    const id='s'+uid(),path='files/'+id+'.'+ext;
    try{await aput(path,f)}catch{skipped++;continue}
    p.sounds.push({id,name:f.name.replace(/\.[^.]+$/,'').trim().slice(0,60)||'Sound',file:path,img:'',color:''});add++;
  }
  saveL();await renderAll();toast(add+' Sound'+(add===1?'':'s')+' hinzugefügt'+(skipped?' · '+skipped+' übersprungen (kein Audio oder zu groß)':''));
};
/* Bild für Pack-Titel oder einzelnen Sound */
$('#fImg').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';const p=P();if(!f||!p||!_tgt)return;
  try{
    const{blob,ext}=await scaleImage(f),path='files/i'+uid()+'.'+ext;await aput(path,blob);
    if(_tgt.kind==='cover')p.cover=path;else{const s=p.sounds.find(x=>x.id===_tgt.id);if(s)s.img=path}
    saveL();await renderAll();gc();
  }catch{toast('Dieses Bild konnte nicht gelesen werden.')}
};

/* ---------- Export ---------- */
async function buildExport(){
  const clean=libClean(L);clean.updated=new Date().toISOString();
  const files=[],missing=[];let total=0;
  for(const path of libFiles(clean)){const b=await aget(path);if(!b){missing.push(path);continue}files.push({path,blob:b});total+=b.size}
  if(missing.length)throw new Error(missing.length+' Datei(en) fehlen im Speicher. Entferne die betroffenen Sounds und füge sie neu hinzu.');
  return{index:JSON.stringify(clean,null,1)+'\n',files,total,big:files.filter(f=>f.blob.size>25*1024*1024).length};
}
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000)}
$('#aZip').onclick=async()=>{
  if(busy)return;busy=true;msg('Packe …');
  try{
    const x=await buildExport(),enc=new TextEncoder();
    const zip=await zipStore([{name:'library/index.json',data:enc.encode(x.index)},...x.files.map(f=>({name:'library/'+f.path,data:f.blob}))]);
    download(zip,'library.zip');
    msg('✔ library.zip erstellt ('+x.files.length+' Dateien, '+(x.total/1048576).toFixed(1)+' MB). Entpacke sie so, dass der Ordner „library“ neben index.html im Repository liegt.'+(x.big?' Achtung: '+x.big+' Datei(en) sind größer als 25 MB. Die Upload-Seite von GitHub nimmt nur bis 25 MB, nutze dann „Veröffentlichen“ oder Git.':''),'ok');
  }catch(e){msg('✖ '+e.message,'bad')}finally{busy=false}
};

/* ---------- Veröffentlichen auf GitHub (ein Commit über die Git-Data-API) ---------- */
const ghErr=(st,m)=>st===401?'Das Token wurde abgelehnt (falsch oder abgelaufen).':st===403?'Keine Schreibrechte oder Limit erreicht. Hat das Token „Contents: Read and write“ für dieses Repository?'
  :st===404?'Repository oder Branch nicht gefunden, oder das Token hat keinen Zugriff darauf.':'GitHub meldet: '+(m||('Fehler '+st));
async function b64(blob){const u=new Uint8Array(await blob.arrayBuffer());let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)}
async function ghPublish(o,prog){
  if(!/^[A-Za-z0-9_.-]{1,100}$/.test(o.owner)||!/^[A-Za-z0-9_.-]{1,100}$/.test(o.repo))throw new Error('Besitzer oder Repository sieht ungültig aus.');
  if(!/^[A-Za-z0-9_./-]{1,100}$/.test(o.branch)||o.branch.includes('..'))throw new Error('Der Branch-Name sieht ungültig aus.');
  if(!o.token)throw new Error('Bitte das Token eintragen.');
  const api='https://api.github.com/repos/'+o.owner+'/'+o.repo,br=o.branch.split('/').map(encodeURIComponent).join('/');
  const H={Authorization:'Bearer '+o.token,Accept:'application/vnd.github+json','Content-Type':'application/json'};
  const call=async(m,p,body)=>{const r=await fetch(api+p,{method:m,headers:H,body:body?JSON.stringify(body):undefined});
    if(!r.ok){let t='';try{t=(await r.json()).message}catch{}const e=new Error(ghErr(r.status,t));e.status=r.status;throw e}return r.json()};
  prog('Verbinde mit GitHub …');
  const ref=await call('GET','/git/ref/heads/'+br),parent=ref.object.sha,commit=await call('GET','/git/commits/'+parent),baseTree=commit.tree.sha;
  const old=await call('GET','/git/trees/'+baseTree+'?recursive=1');
  const tree=[];let n=0;const all=o.files.length+1;
  for(const f of[{path:'index.json',blob:new Blob([o.index])},...o.files]){
    prog('Lade hoch … '+(++n)+' von '+all);
    const b=await call('POST','/git/blobs',{content:await b64(f.blob),encoding:'base64'});
    tree.push({path:'library/'+f.path,mode:'100644',type:'blob',sha:b.sha});
  }
  let del=0;
  if(!old.truncated){const keep=new Set(tree.map(t=>t.path));
    for(const t of old.tree)if(t.type==='blob'&&t.path.startsWith('library/files/')&&!keep.has(t.path)){tree.push({path:t.path,mode:'100644',type:'blob',sha:null});del++}}
  prog('Erstelle Commit …');
  const nt=await call('POST','/git/trees',{base_tree:baseTree,tree}),
    nc=await call('POST','/git/commits',{message:'Bibliothek aktualisiert (Admin-Seite)',tree:nt.sha,parents:[parent]});
  await call('PATCH','/git/refs/heads/'+br,{sha:nc.sha});
  return{commit:nc.sha,files:o.files.length,deleted:del,truncated:!!old.truncated};
}
$('#aPub').onclick=()=>{$('#pubSt').textContent='';$('#pub').showModal()};
$('#pubCl').onclick=()=>$('#pub').close();
$('#pubGo').onclick=async()=>{
  if(busy)return;busy=true;const st=$('#pubSt');st.textContent='Bereite vor …';
  try{
    const x=await buildExport();
    const r=await ghPublish({owner:$('#gOwner').value.trim(),repo:$('#gRepo').value.trim(),branch:$('#gBranch').value.trim()||'main',token:$('#gToken').value.trim(),index:x.index,files:x.files},t=>st.textContent=t);
    st.textContent='✔ Veröffentlicht: '+r.files+' Datei(en)'+(r.deleted?', '+r.deleted+' alte entfernt':'')+'. GitHub Pages braucht ein bis zwei Minuten, bis es online ist.'+(r.truncated?' (Hinweis: alte Dateien wurden nicht aufgeräumt, das Repository ist sehr groß.)':'');
    $('#gToken').value='';
  }catch(e){st.textContent='✖ '+e.message}finally{busy=false}
};

/* ---------- Veröffentlichte Bibliothek laden ---------- */
$('#aLoad').onclick=async()=>{
  if(busy)return;if(L.packs.length&&!confirm('Dein aktueller Entwurf wird durch die veröffentlichte Bibliothek ersetzt. Fortfahren?'))return;
  busy=true;msg('Lade veröffentlichte Bibliothek …');
  try{
    const r=await fetch('library/index.json',{cache:'no-cache'});if(r.status===404)throw new Error('Es ist noch keine Bibliothek veröffentlicht.');if(!r.ok)throw new Error('Sie konnte nicht geladen werden.');
    const lib=libClean(await r.json()),paths=libFiles(lib);let n=0;
    for(const p of paths){msg('Lade Dateien … '+(++n)+' von '+paths.length);const f=await fetch('library/'+p);if(!f.ok)throw new Error('Die Datei '+p+' fehlt.');await aput(p,await f.blob())}
    L=lib;sel=L.packs[0]?L.packs[0].id:null;saveL();await renderAll();gc();msg('✔ Geladen: '+L.packs.length+' Pack(s). Du kannst jetzt weiterarbeiten.','ok');
  }catch(e){msg('✖ '+e.message,'bad')}finally{busy=false}
};
renderAll();
