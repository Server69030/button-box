/* Sampler-Engine: Audio-Kette, Effekte, Speicher (IndexedDB), Wiedergabe, Aufnahme */
const ac=new (window.AudioContext||window.webkitAudioContext)();
const mst=ac.createGain(),bus=ac.createGain(),recDest=ac.createMediaStreamDestination();
mst.connect(ac.destination);mst.connect(recDest);

/* ---- Effekte: je Effekt in/out und set(a,b,c,an) mit Werten 0..1 ---- */
function fxFilter(){
  const f=ac.createBiquadFilter(),sh=ac.createWaveShaper();f.type='lowpass';f.connect(sh);
  const curve=k=>{const n=256,c=new Float32Array(n);for(let i=0;i<n;i++){const x=i*2/n-1;c[i]=(1+k)*x/(1+k*Math.abs(x))}return c};
  return{in:f,out:sh,set(a,b,c,on){f.frequency.value=on?80*Math.pow(225,a):22000;f.Q.value=on?.5+b*17:.5;sh.curve=on&&c>.02?curve(c*40):null}};
}
function fxEcho(kind){   // 'delay' = Echo, 'reso' = Resonator (kurzer Kammfilter)
  const inn=ac.createGain(),out=ac.createGain(),dry=ac.createGain(),wet=ac.createGain(),d=ac.createDelay(1),fb=ac.createGain();
  inn.connect(dry);dry.connect(out);inn.connect(d);d.connect(wet);wet.connect(out);d.connect(fb);fb.connect(d);wet.gain.value=0;
  return{in:inn,out,set(a,b,c,on){
    if(kind==='delay'){d.delayTime.value=.04+a*.96;fb.gain.value=b*.9}
    else{d.delayTime.value=1/(80+a*920);fb.gain.value=.5+b*.45}
    wet.gain.value=on?c:0;dry.gain.value=on&&kind==='reso'?1-c*.5:1}};
}
function fxIso(){
  const lo=ac.createBiquadFilter(),mi=ac.createBiquadFilter(),hi=ac.createBiquadFilter();
  lo.type='lowshelf';lo.frequency.value=250;mi.type='peaking';mi.frequency.value=1200;mi.Q.value=.7;hi.type='highshelf';hi.frequency.value=4000;
  lo.connect(mi);mi.connect(hi);const g=v=>-40+v*46;
  return{in:lo,out:hi,set(a,b,c,on){lo.gain.value=on?g(a):0;mi.gain.value=on?g(b):0;hi.gain.value=on?g(c):0}};
}
const FX=[fxFilter(),fxEcho('reso'),fxEcho('delay'),fxIso()];
const FXN=['FILTER+DRIVE','RESONATOR','DELAY','ISOLATOR'];
const kv=[[1,.1,0],[.3,.6,.5],[.4,.4,.4],[.87,.87,.87]];   // Reglerstellungen je Effekt
let sel=-1,busOn=true;                                        // gewählter Effekt, BUS FX an/aus
bus.connect(FX[0].in);FX.forEach((f,i)=>f.out.connect(FX[i+1]?FX[i+1].in:mst));
const applyFx=()=>FX.forEach((f,i)=>f.set(...kv[i],busOn&&sel===i));
applyFx();

/* ---- Speicher: Samples in IndexedDB, Einstellungen je Pad in localStorage ---- */
const dbp=new Promise(r=>{const o=indexedDB.open('sbxSampler',1);o.onupgradeneeded=()=>o.result.createObjectStore('s');o.onsuccess=()=>r(o.result)});
const dbop=async(m,...a)=>{const d=await dbp;return new Promise(res=>{const q=d.transaction('s',m==='get'?'readonly':'readwrite').objectStore('s')[m](...a);q.onsuccess=()=>res(q.result)})};
let settings={};try{settings=JSON.parse(localStorage.sbxSp||'{}')}catch{}
const st=k=>settings[k]??={loop:0,gate:0,rev:0,pitch:0,start:0,end:1};
const saveSt=()=>localStorage.sbxSp=JSON.stringify(settings);
const bufs={},revs={},voices={};     // Schlüssel k = Bank*16 + Pad
async function loadBuf(k){
  if(bufs[k])return bufs[k];const b=await dbop('get',k);if(!b)return null;
  try{return bufs[k]=await ac.decodeAudioData(await b.arrayBuffer())}catch{return null}
}
async function setSample(k,blob){await dbop('put',blob,k);delete bufs[k];delete revs[k];return loadBuf(k)}
async function delSample(k){stopPad(k);await dbop('delete',k);delete bufs[k];delete revs[k];delete settings[k];saveSt()}
async function copySample(a,b){const bl=await dbop('get',a);if(!bl)return;await setSample(b,bl);settings[b]={...st(a)};saveSt()}
function reverse(b){const r=ac.createBuffer(b.numberOfChannels,b.length,b.sampleRate);
  for(let c=0;c<b.numberOfChannels;c++){const s=b.getChannelData(c),d=r.getChannelData(c);for(let i=0;i<s.length;i++)d[i]=s[s.length-1-i]}return r}

/* ---- Wiedergabe ---- */
function playPad(k){
  const b=bufs[k];if(!b)return;const s=st(k);stopPad(k);ac.resume();
  const buf=s.rev?(revs[k]??=reverse(b)):b,dur=buf.duration;
  let a=s.start*dur,e=s.end*dur;if(s.rev){[a,e]=[dur-e,dur-a]}
  const src=ac.createBufferSource();src.buffer=buf;src.playbackRate.value=Math.pow(2,s.pitch/12);
  if(s.loop){src.loop=true;src.loopStart=a;src.loopEnd=Math.max(e,a+.01);src.start(0,a)}else src.start(0,a,Math.max(.01,e-a));
  src.connect(bus);voices[k]=src;lamp(k,true);
  src.onended=()=>{if(voices[k]===src){delete voices[k];lamp(k,false)}};
}
function stopPad(k){const v=voices[k];if(v){delete voices[k];try{v.stop()}catch{}lamp(k,false)}}
const stopAll=()=>Object.keys(voices).forEach(k=>stopPad(+k));

/* ---- Aufnahme: kind 'mic' = Mikrofon, 'res' = Resample (Ausgang des Samplers) ---- */
let rec=null;
async function record(k,kind,done){
  if(rec){rec.mr.stop();return}
  try{
    const stream=kind==='res'?recDest.stream:await navigator.mediaDevices.getUserMedia({audio:true});
    const mr=new MediaRecorder(stream),ch=[];rec={mr,k,kind};
    mr.ondataavailable=e=>ch.push(e.data);
    mr.onstop=async()=>{if(kind!=='res')stream.getTracks().forEach(t=>t.stop());
      const blob=new Blob(ch,{type:mr.mimeType});rec=null;lampRec(k,false);await setSample(k,blob);done?.()};
    mr.start();lampRec(k,true);
  }catch(e){alert('Aufnahme nicht möglich: '+e.message)}
}
