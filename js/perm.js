/* Geräte-Rechte (Host am PC): welches Gerät darf welches Panel benutzen */
const SCOPE={sb:['p','pu','x'],ct:['p','pu','m','x'],mx:['m'],sp:[]};   // Nachrichten, die ein Panel überhaupt senden darf
let PERM=null;try{PERM=JSON.parse(localStorage.sbxPerm)}catch{}
PERM=PERM||{};PERM.def=PERM.def||{sb:1,mx:1,ct:1,sp:1};PERM.dev=PERM.dev||{};
const savePerm=()=>{try{localStorage.sbxPerm=JSON.stringify(PERM)}catch{}};

/* Nachricht eines Gasts nur annehmen, wenn sein Gerät das Panel benutzen darf und das Panel diese Nachricht senden darf */
const allowed=(cn,m)=>!!cn.ok&&(SCOPE[cn.panel]||[]).includes(m.t);

/* Rechte an das Gerät schicken; wird ein Panel frisch freigegeben, bekommt es den aktuellen Stand */
function sendAccess(cn){
  const d=PERM.dev[cn.dev],was=cn.ok;cn.ok=!!(d&&d.p[cn.panel]);
  if(!d||!cn.open)return;
  cn.send({t:'perm',p:d.p});
  if(cn.ok&&!was&&cn.panel!=='sp'){cn.send({t:'s',d:S});if(KIND)cn.send({t:'kind',v:KIND});Object.entries(MS).forEach(([k,v])=>cn.send({t:'m',p:k,v}))}
  if(!cn.ok&&was){cn.hd?.forEach(releasePad);cn.hd=null}          // Rechte entzogen: gehaltene Tasten loslassen
}

/* Erste Nachricht eines Geräts ('hi'): erkennen oder neu anlegen (mit den Standardrechten für neue Geräte) */
function identify(cn,m){
  const id=String(m.dev||'').replace(/[^a-z0-9]/gi,'').slice(0,20);
  if(!id||!(m.panel in PANELS))return;
  let d=PERM.dev[id];
  if(!d)d=PERM.dev[id]={name:String(m.name||'Gerät').slice(0,30),p:{...PERM.def}};
  d.seen=Date.now();savePerm();
  cn.dev=id;cn.panel=m.panel;sendAccess(cn);devUI();
}

/* Oberfläche im Raum-Dialog */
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
      +`<button data-ren="${id}" title="Umbenennen">✎</button><button data-del="${id}" title="Gerät vergessen und trennen">✕</button></div>`}).join('')
    ||'<small style="opacity:.6">Noch kein Gerät verbunden. Geräte erscheinen hier, sobald sie den Raum betreten.</small>';
}
$('#devBox').addEventListener('change',e=>{const t=e.target,d=t.dataset;
  if(d.nd){PERM.def[d.nd]=t.checked?1:0;savePerm()}
  if(d.dv&&PERM.dev[d.dv]){PERM.dev[d.dv].p[d.pn]=t.checked?1:0;savePerm();conns.filter(c=>c.dev===d.dv&&c.open).forEach(sendAccess);devUI()}});
$('#devBox').addEventListener('click',e=>{const d=e.target.dataset;
  if(d.ren&&PERM.dev[d.ren]){const n=prompt('Name für dieses Gerät?',PERM.dev[d.ren].name);if(n){PERM.dev[d.ren].name=n.slice(0,30);savePerm();devUI()}}
  if(d.del&&PERM.dev[d.del]&&confirm('Gerät „'+PERM.dev[d.del].name+'“ vergessen und trennen?')){
    conns.filter(c=>c.dev===d.del).forEach(c=>{c.ok=false;c.hd?.forEach(releasePad);try{c.close()}catch{}});
    delete PERM.dev[d.del];savePerm();devUI()}});
