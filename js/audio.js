/* Audio-Engine und Ausführung der Button-Aktionen */
const ac=new (window.AudioContext||window.webkitAudioContext)(),master=ac.createGain();master.connect(ac.destination);
/* Regler im Raster: eigene Lautstärke (getrennt vom Mixer), Kategorie-Lautstärken, Tempo, Button-Lautstärken */
const uGain=ac.createGain();uGain.connect(master);
const buses={},catGain={},padGain={};let RATE=1;
const busFor=cid=>{if(!cid)return uGain;return buses[cid]||(buses[cid]=(()=>{const g=ac.createGain();g.gain.value=catGain[cid]??1;g.connect(uGain);return g})())};
const idb=new Promise((r,x)=>{const o=indexedDB.open('sbx',1);o.onupgradeneeded=()=>o.result.createObjectStore('s');o.onsuccess=()=>r(o.result);o.onerror=()=>x(o.error)});
/* Speichern wartet jetzt, bis der Sound wirklich geschrieben ist, und meldet Fehler (z. B. Speicher voll, vor allem auf Handys) */
const delKey=async k=>{const d=await idb;return new Promise(res=>{const t=d.transaction('s','readwrite');t.objectStore('s').delete(k);t.oncomplete=t.onerror=t.onabort=()=>res()})};
const put=async(k,v)=>{const d=await idb;return new Promise((res,rej)=>{const t=d.transaction('s','readwrite');t.objectStore('s').put(v,k);t.oncomplete=()=>res();t.onerror=t.onabort=()=>rej(t.error||new Error('Speichern fehlgeschlagen'))})};
const get=async k=>{const d=await idb;return new Promise(r=>{const o=d.transaction('s').objectStore('s').get(k);o.onsuccess=()=>r(o.result)})};
const bufs={},cnt={},srcs=[];
/* iPhone/iPad: Audio startet erst nach einer echten Berührung (nicht schon bei pointerdown) und folgt sonst dem Stumm-Schalter */
try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
const UNLOCK=['touchend','click','pointerup','keydown'];
function unlockAudio(){
  if(ac.state==='suspended')ac.resume().catch(()=>{});
  try{const s=ac.createBufferSource();s.buffer=ac.createBuffer(1,1,22050);s.connect(ac.destination);s.start(0)}catch{}
  if(ac.state==='running')UNLOCK.forEach(e=>removeEventListener(e,unlockAudio,true));
}
UNLOCK.forEach(e=>addEventListener(e,unlockAudio,true));
async function buf(id){if(bufs[id])return bufs[id];const b=await get(id);if(!b)return null;return bufs[id]=await ac.decodeAudioData(await b.arrayBuffer())}
function lit(id,on){document.querySelectorAll(`[data-id="${id}"]`).forEach(e=>e.classList.toggle('on',on));if(host)bc({t:'l',id,on});if(typeof bcl!=='undefined')bcl.postMessage({t:'lit',id,on})}
async function snd(a,p){
  await ac.resume();const b=await buf(a.id);if(!b)return sleep(300);
  return new Promise(res=>{const s=ac.createBufferSource(),g=ac.createGain(),base=a.v??1,pid=p&&p.id;
    g.gain.value=base*(pid&&padGain[pid]!=null?padGain[pid]:1);s.buffer=b;s.playbackRate.value=RATE;s._g=g;s._base=base;s._pid=pid;
    s.connect(g).connect(busFor(pid?catIdOfPad(pid):null));s.onended=res;srcs.push(s);s.start()});
}
/* PC-Tasten: kurz (ms), halten solange der Button gedrückt ist ('hold'), umschalten ('tog') */
const holdW={},latch={},pressed={};
const kd=a=>brs({t:'kd',code:a.k,k:lbl(a.k)}),ku=a=>brs({t:'ku',code:a.k,k:lbl(a.k)});
const tap=async a=>{brs({t:'key',code:a.k,k:lbl(a.k),hold:a.h||60});await sleep((a.h||60)+60)};
const act=async(a,p,canHold)=>{
  if(a.y==='g')return gpAct(a,p,canHold);
  if(a.y!=='k')return snd(a,p);
  if(!a.k)return;
  if(a.hm==='hold'&&canHold&&pressed[p.id]){      // Taste bleibt unten, bis der Button losgelassen wird
    kd(a);await new Promise(r=>(holdW[p.id]=holdW[p.id]||[]).push(r));ku(a);return}
  if(a.hm==='tog'){
    if(latch[a.id]){latch[a.id]();return}          // zweiter Druck: Taste loslassen
    kd(a);await new Promise(r=>latch[a.id]=()=>{delete latch[a.id];r()});ku(a);return}
  return tap(a)};                                   // sonst (oder Button schon losgelassen): kurz antippen
function releasePad(id){pressed[id]=false;(holdW[id]||[]).splice(0).forEach(r=>r())}
const note=p=>p.mn!=null&&p.mn!==''?+p.mn:36+Math.max(0,allPads().findIndex(x=>x.id===p.id))%92;
async function runPad(p,canHold){   // canHold: der Auslöser meldet auch das Loslassen (releasePad)
  const g=gen;cnt[p.id]=(cnt[p.id]||0)+1;lit(p.id,true);brs({t:'note',n:note(p),on:1});
  if(canHold)pressed[p.id]=true;
  if(p.m==='seq'){for(const a of p.a){if(g!==gen)break;await act(a,p,canHold)}}else await Promise.all(p.a.map(a=>act(a,p,canHold)));
  await sleep(150);brs({t:'note',n:note(p),on:0});
  if(--cnt[p.id]<=0)lit(p.id,false);
}
const trigger=p=>guest?guest.send({t:'p',id:p.id}):runPad(p,true);
const untrigger=p=>guest?guest.send({t:'pu',id:p.id}):releasePad(p.id);
function stopAll(){gen++;srcs.splice(0).forEach(s=>{try{s.stop()}catch{}});Object.keys(pressed).forEach(releasePad);Object.values(latch).forEach(f=>f())}
