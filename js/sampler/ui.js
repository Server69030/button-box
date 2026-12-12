/* Sampler: Oberfläche im Stil eines Hardware-Samplers */
const BL='ABCDEFGHIJ';
const KEYS=['Digit1','Digit2','Digit3','Digit4','KeyQ','KeyW','KeyE','KeyR','KeyA','KeyS','KeyD','KeyF','KeyZ','KeyX','KeyC','KeyV'];
const KL=['1','2','3','4','Q','W','E','R','A','S','D','F','Y','X','C','V'];
let bank=0,cur=0,shiftOn=false,mode=null,ctrl='fx',hold=false,rollOn=false,bpm=120,copySrc=null,rollT=null,vt=null;
const K=()=>bank*16+cur,p2=n=>String(n).padStart(2,'0');
const btn=(a,t,c='')=>`<button class="b ${c}" data-a="${a}">${t}</button>`;
const banks=['A/F','B/G','C/H','D/I','E/J'].map((t,i)=>btn('b'+i,t)).join('');
const pads=KL.map((l,i)=>`<button class="p4" data-i="${i}"><u>${l}</u><b>${i+1}</b><i></i></button>`).join('');
$('#sp').innerHTML=`
<div class="kpanel">${['VOLUME','CTRL 1','CTRL 2','CTRL 3'].map((t,i)=>`<div class="ks"><small>${t}</small><div id="k${i}"></div><small id="c${i}"></small></div>`).join('')}</div>
<div class="mid">
  <div class="fxs">${btn('fx0','FILTER<br>+DRIVE')}${btn('fx1','RESONATOR')}${btn('fx2','DELAY')}</div>
  <div class="ring"><div class="lcd"><small id="l1"></small><b id="l2">01</b></div></div>
  <div class="fxs">${btn('fx3','ISOLATOR')}${btn('x1','DJFX<br>LOOPER','off')}${btn('x2','MFX','off')}</div>
</div>
<div class="r6">${btn('x3','PATTERN<br>SELECT','off')}${btn('x4','PATTERN<br>EDIT','off')}${btn('x5','RECORD<br>SETTING','off')}${btn('trim','START/<br>END')}${btn('pitch','PITCH/<br>SPEED')}${btn('x6','MARK','off')}<div class="bk"><small>BPM</small><div id="kb"></div></div></div>
<div class="r6">${btn('del','DEL','r')}${btn('rec','REC','r')}${btn('res','RESAMPLE','r')}${btn('tap','BPM<br>SYNC')}${btn('gate','GATE')}${btn('loop','LOOP')}${btn('rev','REVERSE')}${btn('roll','ROLL')}</div>
<div class="r6">${btn('exit','EXIT')}${btn('copy','COPY')}${btn('x7','REMAIN','off')}<span class="bl">BANK</span>${banks}${btn('shift','SHIFT')}</div>
<div class="padarea"><div class="pg4" id="pg4">${pads}</div><div class="rcol">${btn('bus','BUS FX','big')}${btn('hold','HOLD','big')}${btn('x8','EXT<br>SOURCE','big off')}${btn('x9','SUB PAD','big off')}</div></div>
<p class="help">Pad antippen = abspielen · <b>SHIFT + Pad</b> = Sample laden (oder Datei auf ein Pad ziehen) · <b>REC + Pad</b> = Mikrofon aufnehmen · <b>RESAMPLE + Pad</b> = Ausgang aufnehmen · <b>DEL + Pad</b> = löschen · <b>COPY</b> → Quelle, dann Ziel · Tasten 1–4 / Q–R / A–F / Y–V</p>`;

/* Regler */
const KN=[0,1,2,3].map(i=>{
  const o=i===0?{min:0,max:127,def:100,on:v=>{mst.gain.value=Math.pow(v/127,1.5);showVal(Math.round(v))}}:{min:0,max:127,def:0,on:v=>knob(i-1,v)};
  const kn=mkKnob({...o,color:'#17181b',size:66});$('#k'+i).append(kn.el);return kn});
mst.gain.value=Math.pow(100/127,1.5);
const KB=mkKnob({min:60,max:180,def:120,color:'#17181b',size:52,on:v=>{bpm=Math.round(v);showVal(bpm)}});$('#kb').append(KB.el);
$('#c0').textContent='MIN · MAX';

const CAPS={fx:[['CUTOFF','RESONANCE','DRIVE'],['PITCH','FEEDBACK','MIX'],['TIME','FEEDBACK','LEVEL'],['LOW','MID','HIGH']],pitch:['PITCH','–','–'],trim:['START','END','–'],none:['CTRL 1','CTRL 2','CTRL 3']};
function knob(n,v){
  const s=st(K());
  if(ctrl==='pitch'){if(n===0){s.pitch=Math.round((v/127-.5)*24);saveSt();showVal((s.pitch>0?'+':'')+s.pitch)}}
  else if(ctrl==='trim'){if(n===0)s.start=Math.min(v/127,s.end-.02);if(n===1)s.end=Math.max(v/127,s.start+.02);saveSt();showVal(Math.round(v))}
  else if(sel>=0){kv[sel][n]=v/127;applyFx();showVal(Math.round(v))}
  else showVal(Math.round(v));
}
function syncCtrl(){   // Reglerstellungen und Beschriftung passend zum Modus setzen
  const s=st(K());let v=null,cap=CAPS.none;
  if(ctrl==='pitch'){v=[(s.pitch/24+.5)*127,0,0];cap=CAPS.pitch}
  else if(ctrl==='trim'){v=[s.start*127,s.end*127,0];cap=CAPS.trim}
  else if(sel>=0){v=kv[sel].map(x=>x*127);cap=CAPS.fx[sel]}
  if(v)[1,2,3].forEach(n=>KN[n].set(v[n-1]));
  cap.forEach((t,i)=>$('#c'+(i+1)).textContent=t);
}
function showVal(t){$('#l2').textContent=t;clearTimeout(vt);vt=setTimeout(()=>$('#l2').textContent=p2(cur+1),1300)}

/* Tasten */
const setMode=m=>{mode=mode===m?null:m;if(mode!=='copy')copySrc=null;refresh()};
const flag=n=>{const s=st(K());s[n]=s[n]?0:1;saveSt();refresh()};
const selFx=i=>{sel=sel===i?-1:i;ctrl='fx';applyFx();syncCtrl();refresh()};
const setCtrl=m=>{ctrl=ctrl===m?'fx':m;syncCtrl();refresh()};
const bankSel=n=>{bank=n+(shiftOn?5:0);shiftOn=false;preload();syncCtrl();refresh();showVal(BL[bank])};
let taps=[];
const A={fx0:()=>selFx(0),fx1:()=>selFx(1),fx2:()=>selFx(2),fx3:()=>selFx(3),trim:()=>setCtrl('trim'),pitch:()=>setCtrl('pitch'),
  del:()=>setMode('del'),rec:()=>rec?rec.mr.stop():setMode('rec'),res:()=>rec?rec.mr.stop():setMode('res'),copy:()=>setMode('copy'),
  gate:()=>flag('gate'),loop:()=>flag('loop'),rev:()=>flag('rev'),roll:()=>{rollOn=!rollOn;refresh()},
  tap:()=>{const t=performance.now();if(taps.length&&t-taps[taps.length-1]>2000)taps=[];taps=[...taps,t].slice(-5);
    if(taps.length>1){bpm=Math.round(Math.min(180,Math.max(60,60000/((taps[taps.length-1]-taps[0])/(taps.length-1)))));KB.set(bpm);showVal(bpm)}},
  exit:()=>{stopAll();if(rec)rec.mr.stop();mode=null;shiftOn=false;hold=false;copySrc=null;refresh()},
  shift:()=>{shiftOn=!shiftOn;refresh()},bus:()=>{busOn=!busOn;applyFx();refresh()},hold:()=>{hold=!hold;refresh()},
  b0:()=>bankSel(0),b1:()=>bankSel(1),b2:()=>bankSel(2),b3:()=>bankSel(3),b4:()=>bankSel(4)};
const isOn=a=>({fx0:sel===0,fx1:sel===1,fx2:sel===2,fx3:sel===3,trim:ctrl==='trim',pitch:ctrl==='pitch',del:mode==='del',rec:mode==='rec'||(rec&&rec.kind==='mic'),
  res:mode==='res'||(rec&&rec.kind==='res'),copy:mode==='copy',gate:st(K()).gate,loop:st(K()).loop,rev:st(K()).rev,roll:rollOn,shift:shiftOn,bus:busOn,hold,
  b0:bank%5===0,b1:bank%5===1,b2:bank%5===2,b3:bank%5===3,b4:bank%5===4})[a];
$('#sp').addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b)A[b.dataset.a]?.()});

/* Pads */
function pickFile(k){const f=document.createElement('input');f.type='file';f.accept='audio/*';
  f.onchange=async()=>{if(f.files[0]){await setSample(k,f.files[0]);refresh()}};f.click()}
function press(i,down){
  const k=bank*16+i;
  if(down){
    cur=i;
    if(mode==='del'){delSample(k).then(refresh);mode=null}
    else if(shiftOn){shiftOn=false;pickFile(k)}
    else if(mode==='rec'||mode==='res'){record(k,mode==='res'?'res':'mic',()=>{mode=null;refresh()})}
    else if(mode==='copy'){if(copySrc==null)copySrc=k;else{const s=copySrc;copySrc=null;mode=null;copySample(s,k).then(refresh)}}
    else if(!bufs[k])showVal('--');
    else{const s=st(k);
      if(hold||s.loop)voices[k]?stopPad(k):playPad(k);
      else if(rollOn){playPad(k);clearInterval(rollT);rollT=setInterval(()=>playPad(k),15000/bpm)}
      else playPad(k)}
    syncCtrl();clearTimeout(vt);$('#l2').textContent=p2(i+1);
  }else{clearInterval(rollT);if(!hold&&st(k).gate)stopPad(k)}
  refresh();
}
const held=new Set(),P=()=>document.querySelectorAll('.p4');
$('#pg4').addEventListener('pointerdown',e=>{const b=e.target.closest('.p4');if(b){held.add(+b.dataset.i);press(+b.dataset.i,true)}});
addEventListener('pointerup',()=>{held.forEach(i=>press(i,false));held.clear()});
$('#pg4').addEventListener('dragover',e=>e.preventDefault());
$('#pg4').addEventListener('drop',async e=>{e.preventDefault();const b=e.target.closest('.p4'),f=e.dataTransfer.files[0];
  if(b&&f){await setSample(bank*16+ +b.dataset.i,f);refresh()}});
addEventListener('keydown',e=>{if(e.repeat)return;const i=KEYS.indexOf(e.code);if(i>=0){e.preventDefault();press(i,true)}});
addEventListener('keyup',e=>{const i=KEYS.indexOf(e.code);if(i>=0)press(i,false)});

/* Anzeige */
const lamp=(k,on)=>{if(k>>4===bank)P()[k&15].classList.toggle('on',on)};
const lampRec=(k,on)=>{if(k>>4===bank)P()[k&15].classList.toggle('rec',on);refresh()};
function refresh(){
  const s=st(K());
  document.querySelectorAll('[data-a]').forEach(e=>e.classList.toggle('on',!!isOn(e.dataset.a)));
  P().forEach((e,i)=>{const k=bank*16+i;e.classList.toggle('has',!!bufs[k]);e.classList.toggle('cur',i===cur);e.classList.toggle('on',!!voices[k])});
  $('#l1').textContent=[`${BL[bank]}-${cur+1}`,s.loop?'LOOP':'',s.gate?'GATE':'',s.rev?'REV':'',sel>=0&&busOn?FXN[sel]:'',mode?mode.toUpperCase():'',copySrc!=null?'→ ZIEL':''].filter(Boolean).join(' ');
}
const preload=()=>{for(let i=0;i<16;i++)loadBuf(bank*16+i).then(refresh)};
preload();syncCtrl();refresh();
