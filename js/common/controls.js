/* Bedienelemente der Mixer-Seite: Drehregler, Fader, Pegelanzeige, Taster */
const $=s=>document.querySelector(s);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const esc=s=>String(s).replace(/[<>&"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]));

function mkKnob({min,max,def,color='#8a8f99',size=44,on}){
  const el=document.createElement('div');el.className='kn';el.style.setProperty('--c',color);el.style.width=el.style.height=size+'px';
  el.innerHTML='<div class="tk">'+Array.from({length:11},(_,i)=>`<s style="transform:rotate(${-135+27*i}deg)"></s>`).join('')+'</div><div class="cap"><i></i></div>';
  const cap=el.querySelector('.cap');let v=def,drag=null;
  const draw=()=>cap.style.transform=`rotate(${-135+270*(v-min)/(max-min)}deg)`;
  const set=(x,emit)=>{v=clamp(x,min,max);draw();if(emit)on?.(v)};
  el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);drag={y:e.clientY,x:e.clientX,v};e.preventDefault()};
  el.onpointermove=e=>{if(drag)set(drag.v+((drag.y-e.clientY)+(e.clientX-drag.x)*.5)/180*(max-min),true)};
  el.onpointerup=el.onpointercancel=()=>drag=null;
  el.ondblclick=()=>set(def,true);
  el.onwheel=e=>{e.preventDefault();set(v-Math.sign(e.deltaY)*(max-min)/40,true)};
  draw();
  return{el,set:x=>{if(!drag)set(+x,false)},get:()=>v};
}

function mkFader({min,max,def,on,cls=''}){
  const el=document.createElement('div');el.className='fd '+cls;
  const marks=[12,6,0,-10,-20,-40,-60].filter(d=>d>=min&&d<=max);
  el.innerHTML=`<div class="trk"><div class="sc">${marks.map(d=>`<span style="bottom:${(d-min)/(max-min)*100}%">${d>-60?d:'∞'}</span>`).join('')}</div><div class="slot"></div><div class="cap"></div></div>`;
  const trk=el.querySelector('.trk'),cap=el.querySelector('.cap');let v=def,act=false;
  const draw=()=>cap.style.bottom=(v-min)/(max-min)*100+'%';
  const set=(x,emit)=>{v=clamp(x,min,max);draw();if(emit)on?.(Math.round(v*10)/10)};
  const mv=e=>{const r=trk.getBoundingClientRect();set(min+(1-(e.clientY-r.top)/r.height)*(max-min),true)};
  el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);act=true;mv(e);e.preventDefault()};
  el.onpointermove=e=>{if(act)mv(e)};
  el.onpointerup=el.onpointercancel=()=>act=false;
  el.ondblclick=()=>set(def,true);
  draw();
  return{el,set:x=>{if(!act)set(+x,false)},get:()=>v};
}

const METERS=[];
function mkMeter(pk,h){
  const el=document.createElement('div');el.className='vu'+(h?' h':'');
  el.innerHTML=Array.from({length:12},(_,i)=>`<s class="${i<7?'g':i<10?'y':'r'}"></s>`).join('');
  const segs=[...el.children],m={el,tgt:-100,disp:-100,t:0,set(db){m.tgt=db;m.t=Date.now()}};
  m.draw=()=>{if(Date.now()-m.t>400)m.tgt=-100;m.disp=m.tgt>m.disp?m.tgt:m.disp-3;
    segs.forEach((s,i)=>s.classList.toggle('on',m.disp>=-48+i*4.36));pk?.classList.toggle('on',m.disp>-3)};
  METERS.push(m);return m;
}
setInterval(()=>METERS.forEach(m=>m.draw()),50);

function mkBtn(label,cls,on){
  const el=document.createElement('button');el.className='hw '+cls;el.innerHTML=`<i></i>${label}`;let s=false;
  const set=(b,emit)=>{s=b;el.classList.toggle('on',b);if(emit)on?.(b)};
  el.onclick=()=>set(!s,true);
  return{el,set:b=>set(!!+b,false),get:()=>s};
}

/* XY-Feld (Voicemeeter-Intellipan): x = -0.5..0.5 (links/rechts), y = 0..1 */
function mkXY({on}){
  const el=document.createElement('div');el.className='xy';el.innerHTML='<i></i>';
  const dot=el.firstChild;let x=0,y=.5,act=false;
  const draw=()=>{dot.style.left=(x+.5)*100+'%';dot.style.top=(1-y)*100+'%'};
  const mv=e=>{const r=el.getBoundingClientRect();x=clamp((e.clientX-r.left)/r.width-.5,-.5,.5);y=clamp(1-(e.clientY-r.top)/r.height,0,1);draw();on?.(x,y)};
  el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);act=true;mv(e);e.preventDefault()};
  el.onpointermove=e=>{if(act)mv(e)};el.onpointerup=el.onpointercancel=()=>act=false;
  el.ondblclick=()=>{x=0;y=.5;draw();on?.(x,y)};
  draw();
  return{el,setX:v=>{if(!act){x=clamp(+v,-.5,.5);draw()}},setY:v=>{if(!act){y=clamp(+v,0,1);draw()}}};
}
