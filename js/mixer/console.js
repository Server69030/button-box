/* Mischpult-Aufbau: Voicemeeter, Banana, Potato oder Custom */
const UI={},METER={},VAL={};     // UI['s0.gain'](wert) setzt einen Regler · VAL = zuletzt bekannte Werte
let NAMES={};try{NAMES=JSON.parse(localStorage.sbxNames||'{}')}catch{}

/* Versionen: Anzahl Hardware-/virtuelle Eingänge, A-/B-Ausgänge, Skin */
const VERS={
  basic :{title:'VOICEMEETER',        cls:'skin-vm basic', hw:2,virt:1,nA:1,nB:1},
  banana:{title:'VOICEMEETER BANANA', cls:'skin-vm banana',hw:3,virt:2,nA:3,nB:2},
  potato:{title:'VOICEMEETER POTATO', cls:'skin-vm potato',hw:5,virt:3,nA:5,nB:3},
  custom:{title:'SOUNDBOARD MIX · CUSTOM',cls:'skin-hw custom',hw:5,virt:3,nA:5,nB:3}
};
let ver='custom',DET=null;   // DET = laufende Voicemeeter-Version laut Bridge
const SBC={k:'sb',n:'SOUNDBOARD',t:'tSb'};
const dB=v=>v.toFixed(1)+' dB',n1=v=>v.toFixed(1);
const KS={
  comp:{l:'COMP',p:'comp',min:0,max:10,def:0,c:'#f28a1e',f:n1},
  gate:{l:'GATE',p:'gate',min:0,max:10,def:0,c:'#e5484d',f:n1},
  den:{l:'DENOISE',p:'denoiser',min:0,max:10,def:0,c:'#2dd4bf',f:n1},
  bass:{l:'BASS',p:'eqgain1',min:-12,max:12,def:0,c:'#3f6bd0',f:dB},
  mid:{l:'MID',p:'eqgain2',min:-12,max:12,def:0,c:'#3f6bd0',f:dB},
  treb:{l:'TREBLE',p:'eqgain3',min:-12,max:12,def:0,c:'#3f6bd0',f:dB}};
const knobsFor=(v,c)=>v==='basic'?[]:v==='banana'?(c.t==='tHw'?['comp','gate']:['bass','mid','treb'])
  :(c.t==='tHw'?['comp','gate','den','bass','mid','treb']:['comp','gate','bass','mid','treb']);
const nameOf=c=>NAMES[c.k]||c.n;
const show=(l,t)=>{$('#dl').textContent=l;$('#dv').textContent=t};
const dbTxt=db=>db<=-59.9?'-∞ dB':db.toFixed(1)+' dB';
const send=(p,v)=>link.send(p,v);
const meter=(k,pk,h)=>{const m=mkMeter(pk,h);(METER[k]??=[]).push(m);return m};
const div=(c,h='')=>{const d=document.createElement('div');d.className=c;d.innerHTML=h;return d};

/* ---- Bausteine ---- */
function knobBox(c,K,size){
  const p=`${c.k}.${K.p}`,box=div('kb');
  const kn=mkKnob({min:K.min,max:K.max,def:K.def,color:K.c,size,on:v=>{v=Math.round(v*100)/100;send(p,v);show(nameOf(c)+' '+K.l,K.f(v))}});
  box.append(kn.el,Object.assign(document.createElement('small'),{textContent:K.l}));
  UI[p]=kn.set;return box;
}
function toggle(c,label,prop,cls){
  const p=`${c.k}.${prop}`,b=mkBtn(label,cls,on=>{send(p,on?1:0);show(nameOf(c),label+(on?' AN':' AUS'))});
  UI[p]=b.set;return b.el;
}
function panPad(c){
  const box=div('kb'),p=mkXY({on:(x,y)=>{x=Math.round(x*100)/100;y=Math.round(y*100)/100;send(c.k+'.pan_x',x);send(c.k+'.pan_y',y);show(nameOf(c)+' PAN',`X ${x.toFixed(2)}  Y ${y.toFixed(2)}`)}});
  UI[c.k+'.pan_x']=p.setX;UI[c.k+'.pan_y']=p.setY;
  box.append(p.el,Object.assign(document.createElement('small'),{textContent:'PAN'}));return box;
}
function fader(c,pk){
  const w=div('fw'),mf=div('mf'),ro=div('ro','0.0 dB');
  const fd=mkFader({min:-60,max:c.t==='tSb'?0:12,def:0,on:db=>{send(c.k+'.gain',db);ro.textContent=dbTxt(db);show(nameOf(c),dbTxt(db))}});
  UI[c.k+'.gain']=db=>{fd.set(db);ro.textContent=dbTxt(+db)};
  mf.append(meter(c.k,pk).el,fd.el);w.append(mf,ro);return w;
}
function head(c){
  const h=document.createElement('header');h.innerHTML=`<b class="nm" title="Doppelklick: umbenennen">${esc(nameOf(c))}</b><u class="pk"></u>`;
  const nm=h.querySelector('.nm');
  nm.ondblclick=()=>{const n=prompt('Name des Kanals?',nameOf(c));if(n){NAMES[c.k]=n.toUpperCase();localStorage.sbxNames=JSON.stringify(NAMES);nm.textContent=NAMES[c.k]}};
  return h;
}
function layout(V){
  const st=[SBC];
  for(let i=0;i<V.hw;i++)st.push({k:'s'+i,n:`HARDWARE INPUT ${i+1}`,t:'tHw'});
  for(let i=0;i<V.virt;i++)st.push({k:'s'+(V.hw+i),n:'VIRTUAL INPUT'+(V.virt>1?' '+(i+1):''),t:'tVirt'});
  const bs=[];
  for(let i=0;i<V.nA;i++)bs.push({k:'b'+i,n:'A'+(i+1),t:'tBus'});
  for(let i=0;i<V.nB;i++)bs.push({k:'b'+(V.nA+i),n:'B'+(i+1),t:'tBus'});
  return{st,bs};
}

/* ---- Kanalzüge ---- */
function strip(c,V,C){
  const e=document.createElement('section');e.className='ch '+c.t;const h=head(c);e.append(h);
  const pk=h.querySelector('.pk'),size=V.cls.includes('skin-vm')?36:42;
  if(c.t==='tSb'){
    e.append(div('sbx','🔊<br>Töne dieses<br>Soundboards'),toggle(c,'MUTE','mute','mute'));
  }else{
    if(ver!=='basic')e.append(panPad(c));
    const ks=knobsFor(ver,c);
    if(ks.length){const g=div('kg');ks.forEach(x=>g.append(knobBox(c,KS[x],size)));e.append(g)}
    const f=div('bt');f.append(toggle(c,'MONO','mono','mono'),toggle(c,'SOLO','solo','solo'),toggle(c,'MUTE','mute','mute'));e.append(f);
    const r=div('rts');
    for(let i=1;i<=C.nA;i++)r.append(toggle(c,'A'+i,'A'+i,'rtA'));
    for(let i=1;i<=C.nB;i++)r.append(toggle(c,'B'+i,'B'+i,'rtB'));
    e.append(r);
  }
  e.append(fader(c,pk));return e;
}
function busStrip(c){
  const e=document.createElement('section');e.className='ch tBus';const h=head(c);e.append(h);
  const f=div('bt');f.append(toggle(c,'MONO','mono','mono'),toggle(c,'MUTE','mute','mute'));e.append(f);
  e.append(fader(c,h.querySelector('.pk')));return e;
}

function build(v){
  ver=VERS[v]?v:'custom';const V=VERS[ver];
  Object.keys(UI).forEach(k=>delete UI[k]);Object.keys(METER).forEach(k=>delete METER[k]);METERS.length=0;
  $('#desk').className='desk '+V.cls;$('#vtitle').textContent=V.title;$('#ver').value=ver;
  const C=(ver==='custom'&&DET&&VERS[DET])?VERS[DET]:V;   // Custom richtet sich nach der laufenden Voicemeeter-Version
  const {st,bs}=layout(C),panel=$('#panel');panel.innerHTML='';
  panel.append(...st.map(c=>strip(c,V,C)),div('dvd'),...bs.map(busStrip));
  const mb=$('#mbridge');mb.innerHTML='';   // Pegelleiste mit allen Ausgängen (nur Custom)
  if(ver==='custom')[SBC,...bs].forEach(c=>{const d=div('mb',`<small>${c.n}</small>`);d.append(meter(c.k,null,true).el);mb.append(d)});
  Object.entries(VAL).forEach(([p,x])=>UI[p]?.(x));
}
$('#ver').onchange=e=>{localStorage.sbxVer=e.target.value;build(e.target.value)};
function onKind(k){     // Bridge meldet die laufende Voicemeeter-Version
  if(!VERS[k])return;DET=k;
  if(!localStorage.sbxVer)build(k);
  else if(ver==='custom')build('custom');
  else if(ver!==k)hint(`Voicemeeter läuft als ${VERS[k].title}. Du hast ${VERS[ver].title} gewählt – Regler, die es dort nicht gibt, wirken nicht.`);
}
build(localStorage.sbxVer||'custom');

/* Pegel von Bridge/Soundboard anzeigen */
function lv(m){
  if(m.sb!=null)METER.sb?.forEach(x=>x.set(m.sb));
  m.s?.forEach((d,i)=>METER['s'+i]?.forEach(x=>x.set(d)));
  m.b?.forEach((d,i)=>METER['b'+i]?.forEach(x=>x.set(d)));
}
