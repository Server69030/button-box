/* Gamepad: virtueller Controller am PC (Bridge). Gamepad-Tasten als Button-Aktion, Trigger und Sticks als Regler,
   dazu eine fertige Vorlage. Spiele und Streaming-Apps (Xbox-App, PlayStation Remote Play, Steam Link) sehen ihn wie einen echten Controller. */
const GP_BTNS=[['A','A (Xbox) / ✕ (PlayStation)'],['B','B / ○'],['X','X / □'],['Y','Y / △'],['LB','LB / L1'],['RB','RB / R1'],['LT','LT / L2 (Trigger)'],['RT','RT / R2 (Trigger)'],
  ['BACK','Back / Share'],['START','Start / Options'],['L3','Linken Stick drücken'],['R3','Rechten Stick drücken'],
  ['UP','Steuerkreuz hoch'],['DOWN','Steuerkreuz runter'],['LEFT','Steuerkreuz links'],['RIGHT','Steuerkreuz rechts'],['GUIDE','Xbox- / PS-Taste']];
const GP_NAMES=GP_BTNS.map(b=>b[0]);
const GP_SHORT={A:'A',B:'B',X:'X',Y:'Y',LB:'LB',RB:'RB',LT:'LT',RT:'RT',BACK:'Back',START:'Start',L3:'L3',R3:'R3',UP:'▲',DOWN:'▼',LEFT:'◀',RIGHT:'▶',GUIDE:'Home'};
let BRG=false;   // diese Bridge kann einen virtuellen Controller (Paket vgamepad installiert)

/* ---------- Button-Aktion ---------- */
const gd=a=>brs({t:'gb',b:a.b,d:1}),gu=a=>brs({t:'gb',b:a.b,d:0});
async function gpAct(a,p,canHold){
  if(!GP_NAMES.includes(a.b))return;
  if(a.hm==='hold'&&canHold&&pressed[p.id]){gd(a);await new Promise(r=>(holdW[p.id]=holdW[p.id]||[]).push(r));gu(a);return}   // solange der Button gedrückt ist
  if(a.hm==='tog'){if(latch[a.id]){latch[a.id]();return}gd(a);await new Promise(r=>latch[a.id]=()=>{delete latch[a.id];r()});gu(a);return}
  gd(a);await sleep(a.h||60);gu(a);await sleep(40);
}
function gpRow(a,i){
  const hm=a.hm||'ms';
  return '<div class="act">🎮 <select data-gb="'+i+'" style="flex:1;min-width:0">'+GP_BTNS.map(([k,n])=>'<option value="'+k+'"'+(a.b===k?' selected':'')+'>'+n+'</option>').join('')+'</select>'
    +'<select data-hm="'+i+'" title="Wie die Taste gedrückt wird" style="width:auto!important">'+[['ms','kurz drücken'],['hold','halten (solange Button gedrückt)'],['tog','umschalten (an/aus)']].map(([v,t])=>'<option value="'+v+'"'+(hm===v?' selected':'')+'>'+t+'</option>').join('')+'</select>'
    +(hm==='ms'?'<input type="number" data-h="'+i+'" value="'+(a.h||60)+'" min="10" step="10" title="Haltedauer ms"> ms':'')
    +'<button data-x="'+i+'">✕</button>'+(BRG?'':'<small>Braucht eine Bridge mit Gamepad-Unterstützung (siehe README).</small>')+'</div>';
}

/* ---------- Joystick-Regler ---------- */
function paintStick(cb,x,y){const p=cb.querySelector('.spuck');if(p)p.style.transform='translate('+(x*75).toFixed(1)+'%,'+(-y*75).toFixed(1)+'%)'}
function applyStick(c,x,y){brs({t:'gs',s:(c.tp&&c.tp.s)==='R'?'R':'L',x,y})}
function sendStick(c,x,y){x=Math.round(x*1000)/1000;y=Math.round(y*1000)/1000;if(guest){guest.send({t:'gv',id:c.id,x,y});return}applyStick(c,x,y)}
function zeroSticks(cn){if(cn&&cn.gs){[...cn.gs.values()].forEach(c=>applyStick(c,0,0));cn.gs=null}}   // Gerät weg: Sticks zurück in die Mitte
let _sd=null;
function moveStick(e){
  const d=_sd;if(!d)return;const r=d.base.getBoundingClientRect(),R=(r.width/2)||1;
  let x=(e.clientX-(r.left+R))/R,y=-(e.clientY-(r.top+R))/R;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}
  paintStick(d.cb,x,y);const now=Date.now();if(now-d.last>=33){d.last=now;sendStick(d.c,x,y)}
}
$('#grid').addEventListener('pointerdown',e=>{
  if(edit)return;const cb=e.target.closest('.cb.stick');if(!cb)return;const c=ctlView(cb.dataset.cid);if(!c)return;
  e.preventDefault();try{cb.setPointerCapture(e.pointerId)}catch{}
  _sd={c,cb,base:cb.querySelector('.sbase'),id:e.pointerId,last:0};moveStick(e);
});
addEventListener('pointermove',e=>{if(_sd&&e.pointerId===_sd.id)moveStick(e)});
const _se=e=>{if(_sd&&e.pointerId===_sd.id){const d=_sd;_sd=null;paintStick(d.cb,0,0);sendStick(d.c,0,0)}};   // loslassen = Mitte
addEventListener('pointerup',_se);addEventListener('pointercancel',_se);

/* ---------- Vorlage: ein fertiger Controller ---------- */
function addGamepadTemplate(){
  const mkp=(b,n,x,y,w,h,sh,col)=>{const p=mk(n);p.m='par';p.a=[{id:uid(),y:'g',b,h:60,hm:'hold'}];p.gx=x;p.gy=y;p.gw=w;p.gh=h;p.sh=sh;if(col)p.c=col;return p};
  const stick=(s,n,x,y)=>({id:uid(),t:'ctl',k:'stick',n,tg:'gstick',tp:{s},min:0,max:100,def:0,gx:x,gy:y,gw:3,gh:3});
  const rows=[[mkp('LT','LT',0,0,2,1,'pill'),mkp('LB','LB',2,0,2,1,'pill'),mkp('RB','RB',8,0,2,1,'pill'),mkp('RT','RT',10,0,2,1,'pill'),
    mkp('BACK','Back',4,1,1,1,'rsq'),mkp('GUIDE','Home',5,1,2,1,'pill'),mkp('START','Start',7,1,1,1,'rsq'),
    mkp('UP','▲',1,2,1,1,'rsq'),mkp('LEFT','◀',0,3,1,1,'rsq'),mkp('RIGHT','▶',2,3,1,1,'rsq'),mkp('DOWN','▼',1,4,1,1,'rsq'),
    mkp('Y','Y',10,2,1,1,'circle','#ffd83d'),mkp('X','X',9,3,1,1,'circle','#4aa3ff'),mkp('B','B',11,3,1,1,'circle','#ff5252'),mkp('A','A',10,4,1,1,'circle','#4cd964'),
    mkp('L3','L3',3,6,3,1,'pill'),mkp('R3','R3',6,6,3,1,'pill')]];
  const c={id:'c'+Math.random().toString(36).slice(2,8),name:'Gamepad',rows,ctls:[stick('L','Linker Stick',3,3),stick('R','Rechter Stick',6,3)],free:{cols:12}};
  cur().cats.push(c);C=cur().cats.length-1;save();render();return c;
}

/* ---------- Einstellung und Status ---------- */
const gpMode=()=>localStorage.sbxGpMode==='ds4'?'ds4':'x360';
function gpStatus(){
  const e=$('#gpSt');if(!e)return;
  e.textContent=!(br&&br.readyState===1)?'Bridge nicht verbunden':BRG?'Virtueller Controller bereit':'Bridge ohne Gamepad-Unterstützung (pip install vgamepad)';
}
$('#gpMode').value=gpMode();
$('#gpMode').onchange=e=>{localStorage.sbxGpMode=e.target.value==='ds4'?'ds4':'x360';brs({t:'gm',m:gpMode()})};
$('#aG').onclick=()=>{ed.a.push({id:uid(),y:'g',b:'A',h:60,hm:'ms'});acts()};
