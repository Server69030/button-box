/* Backup und Übertragen: Layout + alle Sounds in EINE Datei (.sbxpack).
   Aufbau: 'SBXPACK1' | Länge des Kopfes (4 Byte) | Kopf (JSON: Layout + Liste der Dateien) | die Sounds hintereinander.
   Eine Backup-Datei kann von jemand anderem stammen: beim Laden wird das Layout aus einer Positivliste NEU aufgebaut,
   nichts Unbekanntes kommt durch (kein Einschleusen von Code über Namen, IDs, Farben …). */
const PACK_MAGIC='SBXPACK1';

/* alle Sound-Kennungen eines Layouts (jede Sound-Aktion hat eine eigene) */
const packIds=s=>{const ids=new Set();
  s.decks.forEach(d=>d.cats.forEach(c=>c.rows.forEach(r=>r.forEach(p=>{(p.a||[]).forEach(a=>{if(a.y==='s')ids.add(a.id)})}))));
  return[...ids]};

/* ---- Layout prüfen und sauber neu aufbauen (hier neue Button-Eigenschaften ergänzen) ---- */
const okId=s=>typeof s==='string'&&/^[\w-]{1,40}$/.test(s);
const _str=(v,n=80)=>String(v??'').slice(0,n),_num=(v,a,b,d)=>Number.isFinite(+v)&&v!==''&&v!==null?Math.min(b,Math.max(a,+v)):d;
const _col=v=>/^#[0-9a-f]{3,8}$/i.test(String(v))?String(v):'';
function cleanAction(a){
  if(!a||!okId(a.id))throw new Error('Die Backup-Datei ist beschädigt.');
  if(a.y==='k')return{id:a.id,y:'k',k:/^[A-Za-z0-9]{0,20}$/.test(a.k||'')?(a.k||''):'',h:_num(a.h,10,5000,60),hm:['ms','hold','tog'].includes(a.hm)?a.hm:'ms'};
  return{id:a.id,y:'s',v:_num(a.v,0,2,1),f:_str(a.f,120)};
}
function cleanPad(p){
  if(!p||!okId(p.id))throw new Error('Die Backup-Datei ist beschädigt.');
  return{id:p.id,n:_str(p.n,60),c:_col(p.c),m:p.m==='seq'?'seq':'par',mn:p.mn==null||p.mn===''?null:_num(p.mn,0,127,null),a:(Array.isArray(p.a)?p.a:[]).slice(0,30).map(cleanAction)};
}
function cleanLayout(l){
  if(!l||!Array.isArray(l.decks)||!l.decks.length||l.decks.length>100)throw new Error('Die Backup-Datei hat ein unbekanntes Format.');
  const decks=l.decks.map(d=>{
    if(!d||!Array.isArray(d.cats)||!d.cats.length)throw new Error('Die Backup-Datei ist beschädigt.');
    return{name:_str(d.name,40)||'Deck',cats:d.cats.map(c=>{
      if(!c||!Array.isArray(c.rows))throw new Error('Die Backup-Datei ist beschädigt.');
      return{id:okId(c.id)?c.id:undefined,name:_str(c.name,40)||'Kategorie',rows:c.rows.slice(0,200).map(r=>{
        if(!Array.isArray(r))throw new Error('Die Backup-Datei ist beschädigt.');return r.slice(0,200).map(cleanPad)})}})};
  });
  return{decks,theme:['neon','cyber','light','retro'].includes(l.theme)?l.theme:'neon',glow:_col(l.glow)||'#ff8a00',size:_num(l.size,40,260,100)};
}

/* ---- Packen ---- */
async function buildPack(){
  const files=[],blobs=[];let missing=0;
  for(const id of packIds(S)){const b=await get(id);if(b&&b.size!=null){files.push({id,type:b.type||'',size:b.size});blobs.push(b)}else missing++}
  const head=new TextEncoder().encode(JSON.stringify({v:1,layout:S,files}));
  const len=new Uint8Array(4);new DataView(len.buffer).setUint32(0,head.length);
  return{blob:new Blob([PACK_MAGIC,len,head,...blobs],{type:'application/octet-stream'}),count:files.length,missing};
}

/* ---- Lesen (wirft Fehler mit verständlichem Text) ---- */
async function readPack(file){
  const bad=()=>new Error('Das ist keine Soundboard-Backup-Datei.');
  if(file.size<12)throw bad();
  const h12=new Uint8Array(await file.slice(0,12).arrayBuffer());
  if(String.fromCharCode(...h12.slice(0,8))!==PACK_MAGIC)throw bad();
  const hl=new DataView(h12.buffer,h12.byteOffset).getUint32(8);
  if(hl<2||hl>64*1024*1024||12+hl>file.size)throw new Error('Die Backup-Datei ist beschädigt.');
  let h;try{h=JSON.parse(new TextDecoder().decode(await file.slice(12,12+hl).arrayBuffer()))}catch{throw new Error('Die Backup-Datei ist beschädigt.')}
  if(!h||h.v!==1||!Array.isArray(h.files))throw new Error('Die Backup-Datei hat ein unbekanntes Format.');
  let off=12+hl;const files=[];
  for(const f of h.files){
    const size=Number(f&&f.size);
    if(!f||!okId(f.id)||!Number.isInteger(size)||size<0||off+size>file.size)throw new Error('Die Backup-Datei ist unvollständig.');
    files.push({id:f.id,blob:file.slice(off,off+size,_str(f.type,60))});off+=size;
  }
  return{layout:cleanLayout(h.layout),files};
}

/* ---- Laden: ersetzt das Soundboard dieses Geräts ---- */
async function importPack(file){
  const{layout,files}=await readPack(file);
  const want=new Set(packIds(layout)),use=files.filter(f=>want.has(f.id));
  if(!confirm('Das Soundboard auf diesem Gerät wird durch das Backup ersetzt ('+layout.decks.length+' Deck(s), '+use.length+' Sound(s)). Fortfahren?'))return null;
  for(const f of use){await put(f.id,f.blob);delete bufs[f.id]}
  S=Object.assign({},S,layout);D=0;C=0;save();render();
  return{sounds:use.length,missing:want.size-use.length};
}

/* ---- Oberfläche ---- */
const bkSt=t=>$('#bkSt').textContent=t;
$('#bkBtn').onclick=()=>{bkSt('');$('#bk').showModal()};
$('#bkCl').onclick=()=>$('#bk').close();
$('#bkOut').onclick=async()=>{
  bkSt('Packe … (bei vielen Sounds kann das etwas dauern)');
  try{
    const{blob,count,missing}=await buildPack();
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='soundboard-'+new Date().toISOString().slice(0,10)+'.sbxpack';
    document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000);
    bkSt('✔ '+count+' Sound'+(count===1?'':'s')+' gesichert ('+(blob.size/1048576).toFixed(1)+' MB)'+(missing?' · '+missing+' Button(s) haben noch keinen Sound und sind ohne Ton enthalten':''));
  }catch(e){bkSt('✖ Das Backup konnte nicht erstellt werden: '+e.message)}
};
$('#bkLoad').onclick=()=>$('#bkIn').click();
$('#bkIn').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  bkSt('Lese Backup …');
  try{const r=await importPack(f);bkSt(r?'✔ Backup geladen: '+r.sounds+' Sound'+(r.sounds===1?'':'s')+(r.missing?' · '+r.missing+' Button(s) ohne Ton':''):'');if(r)$('#bk').close()}
  catch(err){bkSt('✖ '+(err&&err.message||'Das Backup konnte nicht geladen werden.'))}
};
