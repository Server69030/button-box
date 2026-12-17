/* Geräte-Rechte (Host am PC): welches Gerät darf welches Panel benutzen */
const SCOPE={sb:['p','pu','x','cv','gv','img'],ct:['p','pu','m','x','cv','gv','img'],mx:['m'],sp:[],mu:['spc'],me:['med']};   // Nachrichten, die ein Panel überhaupt senden darf
let PERM=null;try{PERM=JSON.parse(localStorage.sbxPerm)}catch{}
PERM=PERM||{};PERM.def=PERM.def||{sb:1,mx:1,ct:1,sp:1};PERM.dev=PERM.dev||{};
/* Panels, die es beim letzten Speichern noch nicht gab (z. B. Spotify): Neue Geräte bekommen den Standard.
   Bestehende Geräte bekommen das neue Panel nur, wenn sie bisher alles durften; wer bewusst eingeschränkt wurde, bleibt eingeschränkt. */
for(const d of Object.values(PERM.dev)){if(!d.p)continue;const full=Object.values(d.p).every(Boolean);
  for(const k of Object.keys(PANELS))if(d.p[k]===undefined)d.p[k]=full?1:0}
for(const k of Object.keys(PANELS))if(PERM.def[k]===undefined)PERM.def[k]=1;
const savePerm=()=>{try{localStorage.sbxPerm=JSON.stringify(PERM)}catch{}};

/* Kategorien: d.cats = null (alle) oder {kategorieId:1, …} (nur diese). Gilt für Soundboard und Controller. */
const padCat=id=>{for(const d of S.decks)for(const c of d.cats)if(c.rows.some(r=>r.some(p=>p.id===id)))return c.id};
const catOk=(cn,catId)=>{const d=PERM.dev[cn.dev];return !!d&&(!d.cats||!!d.cats[catId])};

/* Nachricht eines Gasts nur annehmen, wenn sein Gerät das Panel benutzen darf, das Panel diese Nachricht senden darf
   und (bei Pads) die Kategorie des Pads freigegeben ist. Loslassen ('pu') ist immer erlaubt, damit nie eine Taste hängen bleibt. */
const allowed=(cn,m)=>{
  if(!cn.ok||!(SCOPE[cn.panel]||[]).includes(m.t))return false;
  if(m.t==='p')return catOk(cn,padCat(m.id));
  if(m.t==='cv'||m.t==='gv')return catOk(cn,ctlCat(m.id));                 // Regler: Kategorie des Reglers muss freigegeben sein
  if(m.t==='img')return imgOk(cn,m.id);                        // Bilder: nur solche, die das Gerät auf seinen Buttons sieht
  return true};
function imgOk(cn,id){return viewFor(cn).decks.some(d=>d.cats.some(c=>c.rows.some(r=>r.some(p=>p.img===id))))}

/* Das Layout, wie ein Gerät es sehen darf: nur seine Kategorien (Decks ohne freie Kategorie entfallen) */
function viewFor(cn){
  const d=PERM.dev[cn.dev];if(!d||!d.cats)return S;
  const decks=S.decks.map(k=>({...k,cats:k.cats.filter(c=>d.cats[c.id])})).filter(k=>k.cats.length);
  return {...S,decks:decks.length?decks:[{name:'–',cats:[{id:'none',name:'Keine Freigabe',rows:[[]]}]}]};
}
const sendLayout=c=>{if(c.open&&c.ok&&(c.panel==='sb'||c.panel==='ct')){c.send({t:'s',d:viewFor(c)});c.send({t:'cvall',d:CV})}};
function sendLayouts(){conns.forEach(sendLayout)}

/* Rechte an das Gerät schicken; wird ein Panel frisch freigegeben, bekommt es den aktuellen Stand */
function sendAccess(cn){
  const d=PERM.dev[cn.dev],was=cn.ok;cn.ok=!!(d&&d.p[cn.panel]);
  if(!d||!cn.open)return;
  cn.send({t:'perm',p:d.p});
  if(cn.ok&&!was&&cn.panel==='mu'&&typeof spSend==='function'){spSend(cn);spSoon(300)}
  if(cn.ok&&!was&&cn.panel==='me'&&typeof mediaPush==='function')mediaPush(cn);
  if(cn.ok&&!was){sendLayout(cn);if(['sb','mx','ct'].includes(cn.panel)){if(KIND)cn.send({t:'kind',v:KIND});Object.entries(MS).forEach(([k,v])=>cn.send({t:'m',p:k,v}))}}
  if(!cn.ok&&was){cn.hd?.forEach(releasePad);cn.hd=null;zeroSticks(cn)}          // Rechte entzogen: gehaltene Tasten loslassen
}

/* Erste Nachricht eines Geräts ('hi'): erkennen oder neu anlegen (mit den Standardrechten für neue Geräte) */
function identify(cn,m){
  const id=String(m.dev||'').replace(/[^a-z0-9]/gi,'').slice(0,20);
  if(!id||!(m.panel in PANELS))return;
  let d=PERM.dev[id];
  if(!d)d=PERM.dev[id]={name:String(m.name||'Gerät').slice(0,30),p:{...PERM.def},cats:null};
  d.seen=Date.now();savePerm();
  cn.dev=id;cn.panel=m.panel;sendAccess(cn);devUI();
}

/* Oberfläche im Raum-Dialog */
const openDev=new Set();   // aufgeklappte Kategorie-Bereiche bleiben beim Neuzeichnen offen
function catsUI(id,d){
  const all=S.decks.flatMap(k=>k.cats),n=d.cats?all.filter(c=>d.cats[c.id]).length:all.length;
  return `<details class="dc" data-dd="${id}" ${openDev.has(id)?'open':''}><summary>Kategorien (Soundboard + Controller): ${d.cats?`${n} von ${all.length} freigegeben`:'alle'}</summary>`
    +`<label><input type="checkbox" data-dall="${id}" ${d.cats?'':'checked'}> Alle Kategorien (auch neue)</label><div class="dcl">`
    +S.decks.map(k=>`<small>${esc(k.name)}</small>`+k.cats.map(c=>`<label><input type="checkbox" data-dc="${id}" data-cid="${esc(c.id)}" ${!d.cats||d.cats[c.id]?'checked':''} ${d.cats?'':'disabled'}> ${esc(c.name)}</label>`).join('')).join('')
    +`</div></details>`}
function devUI(){
  const box=$('#devBox');if(!box)return;
  box.style.display=host?'':'none';if(!host)return;
  $('#devNew').innerHTML='<b style="flex-basis:100%;font-weight:600">Neue Geräte dürfen:</b>'
    +Object.entries(PANELS).map(([k,n])=>`<label><input type="checkbox" data-nd="${k}" ${PERM.def[k]?'checked':''}> ${n}</label>`).join('');
  const on={};conns.filter(c=>c.open&&c.dev).forEach(c=>(on[c.dev]=on[c.dev]||new Set()).add(PANELS[c.panel]));
  const ids=Object.keys(PERM.dev).sort((a,b)=>(!!on[b]-!!on[a])||(PERM.dev[b].seen||0)-(PERM.dev[a].seen||0));
  $('#devList').innerHTML=ids.map(id=>{const d=PERM.dev[id];
    return `<div class="dv"><b style="flex:1;min-width:130px"><span style="color:${on[id]?'#3c3':'inherit'}">${on[id]?'●':'○'}</span> ${esc(d.name)}`
      +(on[id]?` <small style="opacity:.7;font-weight:400">· ${esc([...on[id]].join(', '))}</small>`:'')+`</b>`
      +Object.entries(PANELS).map(([k,n])=>`<label><input type="checkbox" data-dv="${id}" data-pn="${k}" ${d.p[k]?'checked':''}> ${n}</label>`).join('')
      +`<button data-ren="${id}" title="Umbenennen">✎</button><button data-del="${id}" title="Gerät vergessen und trennen">✕</button>`
      +catsUI(id,d)+`</div>`}).join('')
    ||'<small style="opacity:.6">Noch kein Gerät verbunden. Geräte erscheinen hier, sobald sie den Raum betreten.</small>';
}
$('#devBox').addEventListener('change',e=>{const t=e.target,d=t.dataset;
  if(d.nd){PERM.def[d.nd]=t.checked?1:0;savePerm()}
  if(d.dall&&PERM.dev[d.dall]){PERM.dev[d.dall].cats=t.checked?null:{};savePerm();conns.filter(c=>c.dev===d.dall).forEach(sendLayout);devUI()}
  if(d.dc&&PERM.dev[d.dc]){const v=PERM.dev[d.dc];v.cats=v.cats||{};t.checked?v.cats[d.cid]=1:delete v.cats[d.cid];savePerm();conns.filter(c=>c.dev===d.dc).forEach(sendLayout);devUI()}
  if(d.dv&&PERM.dev[d.dv]){PERM.dev[d.dv].p[d.pn]=t.checked?1:0;savePerm();conns.filter(c=>c.dev===d.dv&&c.open).forEach(sendAccess);devUI()}});
$('#devBox').addEventListener('click',e=>{const d=e.target.dataset;
  if(d.ren&&PERM.dev[d.ren]){const n=prompt('Name für dieses Gerät?',PERM.dev[d.ren].name);if(n){PERM.dev[d.ren].name=n.slice(0,30);savePerm();devUI()}}
  if(d.del&&PERM.dev[d.del]&&confirm('Gerät „'+PERM.dev[d.del].name+'“ vergessen und trennen?')){
    conns.filter(c=>c.dev===d.del).forEach(c=>{c.ok=false;c.hd?.forEach(releasePad);try{c.close()}catch{}});
    delete PERM.dev[d.del];savePerm();devUI()}});

$('#devBox').addEventListener('toggle',e=>{const id=e.target.dataset&&e.target.dataset.dd;if(id)e.target.open?openDev.add(id):openDev.delete(id)},true);
