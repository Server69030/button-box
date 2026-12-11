/* Aufbau des Mischpults: Kanalzüge, Master-Sektion, Anzeige */
const UI={},METER={};      // UI['s0.gain'](wert) setzt einen Regler; METER['s0'] = Pegelanzeigen
let NAMES={};try{NAMES=JSON.parse(localStorage.sbxNames||'{}')}catch{}
const CHANNELS=[{k:'sb',name:'SOUNDBOARD',sb:true},...[0,1,2,3,4].map(i=>({k:'s'+i,name:'STRIP '+(i+1)}))];
const MASTERS=[{k:'b0',name:'A1'},{k:'b3',name:'B1'}];
const nameOf=c=>NAMES[c.k]||c.name;
const show=(l,t)=>{$('#dl').textContent=l;$('#dv').textContent=t};
const panTxt=v=>v<-.005?'L'+Math.round(-v*200):v>.005?'R'+Math.round(v*200):'C';
const dbTxt=db=>db<=-59.9?'-∞ dB':db.toFixed(1)+' dB';
const meter=(k,pk)=>{const m=mkMeter(pk);(METER[k]??=[]).push(m);return m};
const send=(p,v)=>link.send(p,v);

function knobBox(c,label,prop,o){
  const p=`${c.k}.${prop}`,box=document.createElement('div');box.className='kb';
  const kn=mkKnob({...o,on:v=>{v=Math.round(v*100)/100;send(p,v);show(nameOf(c)+' '+label,o.fmt(v))}});
  box.append(kn.el);const s=document.createElement('small');s.textContent=label;box.append(s);
  UI[p]=kn.set;return box;
}
function toggle(c,label,prop,cls){
  const p=`${c.k}.${prop}`,b=mkBtn(label,cls,on=>{send(p,on?1:0);show(nameOf(c),label+(on?' AN':' AUS'))});
  UI[p]=b.set;return b.el;
}
function fader(c,cls,pk){
  const mf=document.createElement('div');mf.className='mf';
  const fd=mkFader({min:-60,max:c.sb?0:12,def:0,cls,on:db=>{send(c.k+'.gain',db);show(nameOf(c),dbTxt(db))}});
  UI[c.k+'.gain']=fd.set;mf.append(meter(c.k,pk).el,fd.el);return mf;
}
function strip(c){
  const e=document.createElement('section');e.className='ch';
  e.innerHTML=`<header><b class="nm" title="Doppelklick: umbenennen">${esc(nameOf(c))}</b><u class="pk"></u></header>`;
  const nm=e.querySelector('.nm'),pk=e.querySelector('.pk');
  nm.ondblclick=()=>{const n=prompt('Name des Kanals?',nameOf(c));if(n){NAMES[c.k]=n.toUpperCase();localStorage.sbxNames=JSON.stringify(NAMES);nm.textContent=NAMES[c.k]}};
  if(c.sb){
    const i=document.createElement('div');i.className='sbx';i.innerHTML='🔊<br>Töne dieses<br>Soundboards';e.append(i,toggle(c,'MUTE','mute','mute'));
  }else{
    e.append(
      knobBox(c,'HIGH','eqgain3',{min:-12,max:12,def:0,color:'#3f6bd0',fmt:v=>v.toFixed(1)+' dB'}),
      knobBox(c,'MID','eqgain2',{min:-12,max:12,def:0,color:'#3f6bd0',fmt:v=>v.toFixed(1)+' dB'}),
      knobBox(c,'LOW','eqgain1',{min:-12,max:12,def:0,color:'#3f6bd0',fmt:v=>v.toFixed(1)+' dB'}),
      knobBox(c,'PAN','pan_x',{min:-.5,max:.5,def:0,color:'#f28a1e',fmt:panTxt}));
    const bt=document.createElement('div');bt.className='bt';bt.append(toggle(c,'MUTE','mute','mute'),toggle(c,'SOLO','solo','solo'));e.append(bt);
    const r=document.createElement('div');r.className='rts';r.append(toggle(c,'A1','A1','rt'),toggle(c,'A2','A2','rt'),toggle(c,'B1','B1','rt'));e.append(r);
  }
  e.append(fader(c,'',pk));return e;
}
function master(){
  const m=document.createElement('section');m.className='ms';
  m.innerHTML='<div class="lcd"><small id="dl">SOUNDBOARD MIX</small><b id="dv">--.-</b></div><div class="mrow"></div><div class="brand">SOUNDBOARD · MIX 12</div>';
  const row=m.querySelector('.mrow');
  MASTERS.forEach(c=>{
    const col=document.createElement('div');col.className='mcol';
    col.innerHTML=`<div class="nm">${c.name}</div>`;col.append(fader(c,'m'),toggle(c,'MUTE','mute','mute'));row.append(col);
  });
  return m;
}
$('#panel').append(...CHANNELS.map(strip),master());

/* Pegel von Bridge/Soundboard anzeigen */
function lv(m){
  if(m.sb!=null)METER.sb?.forEach(x=>x.set(m.sb));
  m.s?.forEach((d,i)=>METER['s'+i]?.forEach(x=>x.set(d)));
  m.b?.forEach((d,i)=>METER['b'+i]?.forEach(x=>x.set(d)));
}
