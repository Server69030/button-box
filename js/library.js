/* Bibliothek: gemeinsames Format für die Admin-Seite (schreibt) und die öffentliche Seite (liest).
   library/index.json beschreibt Packs und Sounds, die Dateien liegen in library/files/.
   {v:1, name, updated, packs:[{id,name,desc,color,cover,sounds:[{id,name,file,img,color}]}]}  (Pfade relativ zu library/) */
const LIB_AUDIO=/\.(mp3|wav|ogg|oga|opus|m4a|aac|flac|webm|weba)$/i,LIB_IMG=/\.(webp|jpg|jpeg|png)$/i;
const LIB_PATH=/^files\/[A-Za-z0-9_-]{1,60}\.[A-Za-z0-9]{2,5}$/;
const libPath=(v,re)=>typeof v==='string'&&LIB_PATH.test(v)&&re.test(v)?v:'';

/* Fremde Daten prüfen und sauber neu aufbauen (die Datei kommt aus dem Netz) */
function libClean(j){
  if(!j||j.v!==1||!Array.isArray(j.packs))throw new Error('Die Bibliothek hat ein unbekanntes Format.');
  const str=(v,n)=>String(v==null?'':v).slice(0,n),col=v=>/^#[0-9a-f]{6}$/i.test(String(v))?String(v):'';
  const ids=new Set(),uniq=id=>{if(typeof id!=='string'||!/^[\w-]{1,40}$/.test(id)||ids.has(id))throw new Error('Die Bibliothek ist beschädigt.');ids.add(id);return id};
  return{v:1,name:str(j.name,60)||'Bibliothek',updated:str(j.updated,40),packs:j.packs.slice(0,200).map(p=>{
    if(!p||typeof p!=='object')throw new Error('Die Bibliothek ist beschädigt.');
    return{id:uniq(p.id),name:str(p.name,60)||'Pack',desc:str(p.desc,300),color:col(p.color),cover:libPath(p.cover,LIB_IMG),
      sounds:(Array.isArray(p.sounds)?p.sounds:[]).slice(0,500).map(s=>{
        if(!s||typeof s!=='object')throw new Error('Die Bibliothek ist beschädigt.');
        return{id:uniq(s.id),name:str(s.name,60)||'Sound',file:libPath(s.file,LIB_AUDIO),img:libPath(s.img,LIB_IMG),color:col(s.color)}}).filter(s=>s.file)}})};
}
const libFiles=L=>{const s=new Set();L.packs.forEach(p=>{if(p.cover)s.add(p.cover);p.sounds.forEach(x=>{s.add(x.file);if(x.img)s.add(x.img)})});return[...s]};

/* ---- ZIP ohne Komprimierung (Sounds sind schon komprimiert) ---- */
const _crcT=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc32(u){let c=0xFFFFFFFF;for(let i=0;i<u.length;i++)c=_crcT[(c^u[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0}
async function zipStore(entries){
  const enc=new TextEncoder(),parts=[],central=[];let off=0,csz=0;
  for(const e of entries){
    /* isView statt instanceof: funktioniert auch, wenn die Daten aus einem anderen Fenster stammen */
    const data=ArrayBuffer.isView(e.data)?new Uint8Array(e.data.buffer,e.data.byteOffset,e.data.byteLength):new Uint8Array(await e.data.arrayBuffer()),name=enc.encode(e.name),crc=crc32(data),sz=data.length;
    const lh=new DataView(new ArrayBuffer(30));lh.setUint32(0,0x04034b50,true);lh.setUint16(4,20,true);lh.setUint16(6,0x0800,true);lh.setUint16(12,0x21,true);
    lh.setUint32(14,crc,true);lh.setUint32(18,sz,true);lh.setUint32(22,sz,true);lh.setUint16(26,name.length,true);
    parts.push(lh.buffer,name,data);
    const ch=new DataView(new ArrayBuffer(46));ch.setUint32(0,0x02014b50,true);ch.setUint16(4,20,true);ch.setUint16(6,20,true);ch.setUint16(8,0x0800,true);ch.setUint16(14,0x21,true);
    ch.setUint32(16,crc,true);ch.setUint32(20,sz,true);ch.setUint32(24,sz,true);ch.setUint16(28,name.length,true);ch.setUint32(42,off,true);
    central.push(ch.buffer,name);csz+=46+name.length;off+=30+name.length+sz;
  }
  const end=new DataView(new ArrayBuffer(22));end.setUint32(0,0x06054b50,true);end.setUint16(8,entries.length,true);end.setUint16(10,entries.length,true);end.setUint32(12,csz,true);end.setUint32(16,off,true);
  return new Blob([...parts,...central,end.buffer],{type:'application/zip'});
}

/* ---- Dateiendung aus Name oder Typ ---- */
const AUDIO_TYPES={'audio/mpeg':'mp3','audio/mp3':'mp3','audio/wav':'wav','audio/x-wav':'wav','audio/ogg':'ogg','audio/mp4':'m4a','audio/x-m4a':'m4a','audio/aac':'aac','audio/flac':'flac','audio/webm':'webm'};
function libExt(file){const m=/\.([A-Za-z0-9]{2,5})$/.exec(file.name||'');const e=m&&m[1].toLowerCase();
  if(e&&LIB_AUDIO.test('.'+e))return e;return AUDIO_TYPES[file.type]||''}
