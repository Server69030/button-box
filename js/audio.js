/* Audio-Engine und Ausführung der Button-Aktionen */
const ac=new (window.AudioContext||window.webkitAudioContext)(),master=ac.createGain();master.connect(ac.destination);
const idb=new Promise(r=>{const o=indexedDB.open('sbx',1);o.onupgradeneeded=()=>o.result.createObjectStore('s');o.onsuccess=()=>r(o.result)});
const put=async(k,v)=>(await idb).transaction('s','readwrite').objectStore('s').put(v,k);
const get=async k=>{const d=await idb;return new Promise(r=>{const o=d.transaction('s').objectStore('s').get(k);o.onsuccess=()=>r(o.result)})};
const bufs={},cnt={},srcs=[];
async function buf(id){if(bufs[id])return bufs[id];const b=await get(id);if(!b)return null;return bufs[id]=await ac.decodeAudioData(await b.arrayBuffer())}
function lit(id,on){document.querySelectorAll(`[data-id="${id}"]`).forEach(e=>e.classList.toggle('on',on));if(host)bc({t:'l',id,on});if(typeof bcl!=='undefined')bcl.postMessage({t:'lit',id,on})}
async function snd(a){
  await ac.resume();const b=await buf(a.id);if(!b)return sleep(300);
  return new Promise(res=>{const s=ac.createBufferSource(),g=ac.createGain();g.gain.value=a.v??1;s.buffer=b;s.connect(g).connect(master);s.onended=res;srcs.push(s);s.start()});
}
const act=async a=>{if(a.y==='k'){brs({t:'key',code:a.k,k:lbl(a.k),hold:a.h||60});await sleep((a.h||60)+60)}else await snd(a)};
const note=p=>p.mn!=null&&p.mn!==''?+p.mn:36+Math.max(0,allPads().findIndex(x=>x.id===p.id))%92;
async function runPad(p){
  const g=gen;cnt[p.id]=(cnt[p.id]||0)+1;lit(p.id,true);brs({t:'note',n:note(p),on:1});
  if(p.m==='seq'){for(const a of p.a){if(g!==gen)break;await act(a)}}else await Promise.all(p.a.map(act));
  await sleep(150);brs({t:'note',n:note(p),on:0});
  if(--cnt[p.id]<=0)lit(p.id,false);
}
const trigger=p=>guest?guest.send({t:'p',id:p.id}):runPad(p);
function stopAll(){gen++;srcs.splice(0).forEach(s=>{try{s.stop()}catch{}})}
