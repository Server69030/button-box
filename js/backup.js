/* Backup und Übertragen: Layout + alle Sounds in EINE Datei (.sbxpack).
   Aufbau: 'SBXPACK1' | Länge des Kopfes (4 Byte) | Kopf (JSON: Layout + Liste der Dateien) | die Sounds hintereinander.
   Eine Backup-Datei kann von jemand anderem stammen: beim Laden wird das Layout aus einer Positivliste NEU aufgebaut,
   nichts Unbekanntes kommt durch (kein Einschleusen von Code über Namen, IDs, Farben …). */
const PACK_MAGIC='SBXPACK1';

/* alle Sound-Kennungen eines Layouts (jede Sound-Aktion hat eine eigene) */
const packIds=s=>{const ids=new Set();
  s.decks.forEach(d=>d.cats.forEach(c=>c.rows.forEach(r=>r.forEach(p=>{(p.a||[]).forEach(a=>{if(a.y==='s')ids.add(a.id)});if(p.img)ids.add(p.img)}))));
  return[...ids]};

/* ---- Layout prüfen und sauber neu aufbauen (hier neue Button-Eigenschaften ergänzen) ---- */
const okId=s=>typeof s==='string'&&/^[\w-]{1,40}$/.test(s);
const _str=(v,n=80)=>String(v??'').slice(0,n),_num=(v,a,b,d)=>Number.isFinite(+v)&&v!==''&&v!==null?Math.min(b,Math.max(a,+v)):d;
const _col=v=>/^#[0-9a-f]{3,8}$/i.test(String(v))?String(v):'';
function cleanAction(a){
  if(!a||!okId(a.id))throw new Error('Die Backup-Datei ist beschädigt.');
  if(a.y==='g'){if(!GP_NAMES.includes(a.b))throw new Error('Die Backup-Datei ist beschädigt.');return{id:a.id,y:'g',b:a.b,h:_num(a.h,10,5000,60),hm:['ms','hold','tog'].includes(a.hm)?a.hm:'ms'}}
  if(a.y==='k')return{id:a.id,y:'k',k:/^[A-Za-z0-9]{0,20}$/.test(a.k||'')?(a.k||''):'',h:_num(a.h,10,5000,60),hm:['ms','hold','tog'].includes(a.hm)?a.hm:'ms'};
  return{id:a.id,y:'s',v:_num(a.v,0,2,1),f:_str(a.f,120)};
}
const _pos=(o,r)=>{const g=n=>o[n]==null||o[n]===''?undefined:_num(o[n],0,60,undefined);const x={};
  if(g('gx')!==undefined&&g('gy')!==undefined){x.gx=Math.round(g('gx'));x.gy=Math.round(g('gy'))}
  if(o.gw!=null)x.gw=Math.round(_num(o.gw,1,6,1));if(o.gh!=null)x.gh=Math.round(_num(o.gh,1,6,1));return x};
function cleanPad(p){
  if(!p||!okId(p.id))throw new Error('Die Backup-Datei ist beschädigt.');
  const o={id:p.id,n:_str(p.n,60),c:_col(p.c),m:p.m==='seq'?'seq':'par',mn:p.mn==null||p.mn===''?null:_num(p.mn,0,127,null),a:(Array.isArray(p.a)?p.a:[]).slice(0,30).map(cleanAction),..._pos(p)};
  if(SHAPE_IDS.includes(p.sh))o.sh=p.sh;if(p.nl)o.nl=true;if(p.img){if(!okId(p.img))throw new Error('Die Backup-Datei ist beschädigt.');o.img=p.img}
  return o;
}
const CTL_TG=['master','cat','pad','rate','spotify','midi','vm','gtrig','gstick'];
function cleanCtl(x){
  if(!x||!okId(x.id)||!CTL_TG.includes(x.tg))throw new Error('Die Backup-Datei ist beschädigt.');
  const tp=x.tp&&typeof x.tp==='object'?x.tp:{},T=CTL_T[x.tg],min=_num(x.min,-1000,1000,T.min);let max=_num(x.max,-1000,1000,T.max);if(!(max>min))max=min+1;
  const t={};
  if(x.tg==='cat'){if(!okId(tp.cat))throw new Error('Die Backup-Datei ist beschädigt.');t.cat=tp.cat}
  if(x.tg==='pad'){if(!okId(tp.pad))throw new Error('Die Backup-Datei ist beschädigt.');t.pad=tp.pad}
  if(x.tg==='midi'){t.cc=Math.round(_num(tp.cc,0,127,1));t.ch=Math.round(_num(tp.ch,1,16,1))}
  if(x.tg==='gtrig'||x.tg==='gstick')t.s=tp.s==='R'?'R':'L';
  if(x.tg==='vm'){if(!/^[sb][0-7]\.(gain|pan_x|pan_y|comp|gate|denoiser|eqgain1|eqgain2|eqgain3)$/.test(tp.p||''))throw new Error('Die Backup-Datei ist beschädigt.');t.p=tp.p}
  const o={id:x.id,t:'ctl',k:x.k==='stick'&&x.tg==='gstick'?'stick':x.k==='knob'?'knob':'slider',n:_str(x.n,40)||'Regler',tg:x.tg,tp:t,min,max,def:_num(x.def,min,max,min),..._pos(x)};
  if(_col(x.c))o.c=_col(x.c);return o;
}
function cleanLayout(l){
  if(!l||!Array.isArray(l.decks)||!l.decks.length||l.decks.length>100)throw new Error('Die Backup-Datei hat ein unbekanntes Format.');
  const decks=l.decks.map(d=>{
    if(!d||!Array.isArray(d.cats)||!d.cats.length)throw new Error('Die Backup-Datei ist beschädigt.');
    return{name:_str(d.name,40)||'Deck',cats:d.cats.map(c=>{
      if(!c||!Array.isArray(c.rows))throw new Error('Die Backup-Datei ist beschädigt.');
      const o={id:okId(c.id)?c.id:undefined,name:_str(c.name,40)||'Kategorie',rows:c.rows.slice(0,200).map(r=>{
        if(!Array.isArray(r))throw new Error('Die Backup-Datei ist beschädigt.');return r.slice(0,200).map(cleanPad)})};
      if(Array.isArray(c.ctls))o.ctls=c.ctls.slice(0,100).map(cleanCtl);
      if(c.free&&typeof c.free==='object')o.free={cols:Math.round(_num(c.free.cols,3,16,8))};
      return o}),};
  });
  return{decks,theme:['neon','cyber','aurora','sunset','forest','mono','retro','light'].includes(l.theme)?l.theme:'neon',glow:_col(l.glow)||'#ff8a00',size:_num(l.size,40,260,100)};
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
