/* Pad-Controller: 4×5 Pads, 4 Drehregler (Lautstärke), Kategorien links, Licht-/Effekttasten rechts */
const UI={},VAL={},lv=()=>{};
const PAL=['#f6a15d','#f4f4f4','#4fd4ea','#7ee08a','#e56fe9'];                       // Farbe je Pad-Reihe
const SC=['#fff','#4fd4ea','#7ee08a','#e56fe9','#f6b28a','#f6b28a','#f6b28a','#f6b28a']; // Schriftfarbe linke Tasten
const KEYS=['Digit1','Digit2','Digit3','Digit4','KeyQ','KeyW','KeyE','KeyR','KeyA','KeyS','KeyD','KeyF','KeyZ','KeyX','KeyC','KeyV','KeyB','KeyN','KeyM','Comma'];
const KL=['1','2','3','4','Q','W','E','R','A','S','D','F','Y','X','C','V','B','N','M',','];
let NAMES={};try{NAMES=JSON.parse(localStorage.sbxNames||'{}')}catch{}
const CH=[{k:'sb',n:'SOUNDBOARD',max:0},{k:'s0',n:'STRIP 1',max:12},{k:'s1',n:'STRIP 2',max:12},{k:'s2',n:'STRIP 3',max:12}];
const dbT=v=>v<=-59.9?'-∞ dB':v.toFixed(1)+' dB';
let L=null,D=0,C=0,RP=0,shift=false,bpm=120,spd=1,strobe=false,taps=[],sbDb=0,strobeT=null;
const lit=new Set();

/* Spalten A–D mit Drehreglern */
const updMain=()=>$('#mainv').textContent=Math.round(Math.pow(10,sbDb/20)*100)+'%';
CH.forEach((c,i)=>{
  const col=document.createElement('div');col.className='col';
  const labs=c.k==='sb'?['MUTE','STOP','FADE']:['MUTE','SOLO','A1'],props=['mute','solo','A1'];
  col.innerHTML=`<b class="ltr">${'ABCD'[i]}</b><small>${esc(NAMES[c.k]||c.n)}</small>`
    +labs.map((t,j)=>`<button class="cb c${j}" data-ch="${i}" data-j="${j}">${t}</button>`).join('')
    +`<small>VOLUME</small><em id="v${i}">0.0 dB</em>`;
  $('#cols').append(col);
  labs.forEach((t,j)=>{if(c.k==='sb'&&j>0)return;UI[`${c.k}.${props[j]}`]=v=>col.querySelector(`[data-j="${j}"]`).classList.toggle('on',!!v)});
  const slot=document.createElement('div');
  const kn=mkKnob({min:-60,max:c.max,def:0,color:'#222226',size:60,on:v=>{
    v=Math.round(v*10)/10;if(c.k==='sb'){sbDb=v;updMain()}link.send(c.k+'.gain',v);$('#v'+i).textContent=dbT(v)}});
  slot.append(kn.el);$('#kn4').append(slot);
  UI[c.k+'.gain']=v=>{kn.set(v);$('#v'+i).textContent=dbT(+v);if(c.k==='sb'){sbDb=+v;updMain()}};
});
$('#cols').onclick=e=>{
  const b=e.target.closest('.cb');if(!b)return;const c=CH[+b.dataset.ch],j=+b.dataset.j;
  if(c.k==='sb'&&j===1)return link.stop();
  if(c.k==='sb'&&j===2)return fade();
  const on=!b.classList.contains('on');b.classList.toggle('on',on);
  link.send(`${c.k}.${['mute','solo','A1'][j]}`,on?1:0);
};
function fade(){   // Soundboard in 3 Sekunden ausblenden, dann stoppen und Lautstärke zurücksetzen
  const start=sbDb;let t=0;
  const iv=setInterval(()=>{t+=.1;const v=start+(-60-start)*Math.min(1,t/3);link.send('sb.gain',v);UI['sb.gain'](v);
    if(t>=3){clearInterval(iv);link.stop();setTimeout(()=>{link.send('sb.gain',start);UI['sb.gain'](start)},400)}},100);
}

/* Seitentasten */
$('#sr').innerHTML=`<button class="sb" id="tapB">BPM TAP</button><small>GROUPS</small><button class="sb ico" id="grpB" title="Nächste Pad-Seite">◈</button>
<button class="sb" id="strB">STROBE</button><button class="sb" id="blB">BLINDER</button><button class="sb" id="spdB">SPEED<br><em id="spdv">x1</em></button>
<button class="sb" id="boB">BLACKOUT</button><button class="sb" id="fdB">FADE</button><button class="sb pre" id="preB" title="Nächstes Deck">PRESET</button>`;

function render(){
  if(!L)return;
  D=Math.min(D,L.decks.length-1);const deck=L.decks[D];C=Math.min(C,deck.cats.length-1);const cat=deck.cats[C];
  document.documentElement.style.setProperty('--glow',L.glow||'#ff8a00');
  $('#pg').textContent=cat.name.toUpperCase();$('#deckB').textContent=deck.name.toUpperCase();
  const off=shift?8:0;
  $('#sl').innerHTML=SC.map((col,i)=>{const c=deck.cats[off+i];
    return `<button class="sb ${c?'':'dis'} ${off+i===C?'act':''}" data-c="${off+i}" style="color:${col}">${c?esc(c.name):'–'}</button>`}).join('')
    +`<button class="sb sh ${shift?'act':''}" id="shiftB" title="Kategorien 9–16">SHIFT</button>`;
  const rows=cat.rows.slice(RP*5,RP*5+5);let h='';
  for(let r=0;r<5;r++)for(let c=0;c<4;c++){const p=rows[r]?.[c];
    h+=p?`<button class="pd ${lit.has(p.id)?'on':''}" data-id="${p.id}" style="--c:${p.c||PAL[(RP*5+r)%5]}"><span>${esc(p.n)}</span><u>${KL[r*4+c]}</u></button>`:'<button class="pd emp" disabled></button>'}
  $('#pads').innerHTML=h;
}
function onLayout(d){L=d;render()}
function onLit(id,on){on?lit.add(id):lit.delete(id);document.querySelectorAll(`[data-id="${id}"]`).forEach(e=>e.classList.toggle('on',on))}

$('#sl').onclick=e=>{const b=e.target.closest('.sb');if(!b)return;
  if(b.id==='shiftB')shift=!shift;else if(b.dataset.c!=null){C=+b.dataset.c;RP=0}render()};
/* Pads: beim Drücken auslösen, beim Loslassen melden (für Tasten, die gehalten werden sollen) */
const heldP=new Map(),heldK=new Map();
const relAll=()=>{[...heldP.values(),...heldK.values()].forEach(link.release);heldP.clear();heldK.clear()};
$('#pads').addEventListener('pointerdown',e=>{const b=e.target.closest('.pd');if(b&&b.dataset.id){heldP.set(e.pointerId,b.dataset.id);link.play(b.dataset.id)}});
const padUp=e=>{const id=heldP.get(e.pointerId);if(id){heldP.delete(e.pointerId);link.release(id)}};
addEventListener('pointerup',padUp);addEventListener('pointercancel',padUp);
$('#pads').addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{if(e.repeat||/INPUT/.test(e.target.tagName))return;
  const i=KEYS.indexOf(e.code),b=i>=0&&$('#pads').children[i];if(b&&b.dataset.id){e.preventDefault();heldK.set(e.code,b.dataset.id);link.play(b.dataset.id);b.classList.add('k')}});
addEventListener('keyup',e=>{const id=heldK.get(e.code);if(id){heldK.delete(e.code);link.release(id);document.querySelectorAll(`.pd.k`).forEach(x=>x.classList.remove('k'))}});
addEventListener('blur',relAll);addEventListener('pagehide',relAll);   // Fenster verlassen: nichts hängen lassen
const nextDeck=()=>{if(!L)return;D=(D+1)%L.decks.length;C=0;RP=0;render()};
$('#deckB').onclick=$('#preB').onclick=nextDeck;
$('#grpB').onclick=()=>{if(!L)return;const n=Math.max(1,Math.ceil(L.decks[D].cats[C].rows.length/5));RP=(RP+1)%n;render()};

/* Tempo, Strobe, Blinder, Blackout */
function runStrobe(){clearInterval(strobeT);if(!strobe)return;
  strobeT=setInterval(()=>{const p=$('#pads');p.classList.add('fl');setTimeout(()=>p.classList.remove('fl'),60)},60000/bpm/spd)}
$('#tapB').onclick=()=>{const t=performance.now();if(taps.length&&t-taps[taps.length-1]>2000)taps=[];taps=[...taps,t].slice(-5);
  if(taps.length>1){bpm=Math.min(240,Math.max(40,60000/((taps[taps.length-1]-taps[0])/(taps.length-1))));$('#bpmv').textContent=bpm.toFixed(1);runStrobe()}};
$('#strB').onclick=e=>{strobe=!strobe;e.currentTarget.classList.toggle('act',strobe);runStrobe()};
const bl=$('#blB');bl.onpointerdown=()=>$('#pads').classList.add('blind');bl.onpointerup=bl.onpointerleave=bl.onpointercancel=()=>$('#pads').classList.remove('blind');
$('#spdB').onclick=()=>{const S=[.5,1,2,4];spd=S[(S.indexOf(spd)+1)%S.length];$('#spdv').textContent='x'+spd;runStrobe()};
$('#boB').onclick=e=>{const on=!$('#dev').classList.contains('dark');$('#dev').classList.toggle('dark',on);e.currentTarget.classList.toggle('act',on);if(on)link.stop()};
$('#fdB').onclick=fade;

if(localStorage.sbx){try{onLayout(JSON.parse(localStorage.sbx))}catch{}}
