/* Zustand, Datenmodell, Hilfsfunktionen */
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[<>&"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]));
const MOB=matchMedia('(pointer:coarse)').matches||innerWidth<700;
if(MOB)document.body.classList.add('mob');
const uid=()=>'p'+Math.random().toString(36).slice(2,9);
const mk=n=>({id:uid(),n,c:'',m:'par',mn:null,a:[{id:uid(),y:'s',v:1,f:''}]});
const def=()=>({decks:[{name:'Deck 1',cats:[{name:'Allgemein',rows:[[mk('Pad 1'),mk('Pad 2'),mk('Pad 3'),mk('Pad 4')],[mk('Pad 5'),mk('Pad 6'),mk('Pad 7'),mk('Pad 8')]]},{name:'Memes',rows:[[mk('Meme 1'),mk('Meme 2')]]}]}],theme:'neon',glow:'#ff8a00',ws:'ws://localhost:8765'});
let S;try{S=JSON.parse(localStorage.sbx)}catch{}S=S||def();
S.decks.forEach(d=>d.cats.forEach(c=>c.rows.forEach(r=>r.forEach(p=>{if(!p.a){p.a=p.s?[{id:p.id,y:'s',v:p.v??1,f:p.s}]:[]}p.m=p.m||'par'}))));
/* Jede Kategorie bekommt eine feste ID (für die Rechte pro Gerät; Umbenennen ändert sie nicht) */
const ensureIds=()=>S.decks.forEach(d=>d.cats.forEach(c=>{c.id=c.id||'c'+Math.random().toString(36).slice(2,8)}));
ensureIds();
let R=null,D=0,C=0,edit=false,host=null,guest=null,conns=[],ed=null,edFiles={},tgt=0,gen=0,br=null;
const view=()=>R||S,cur=()=>view().decks[Math.min(D,view().decks.length-1)],cat=()=>cur().cats[Math.min(C,cur().cats.length-1)];
const save=()=>{ensureIds();localStorage.sbx=JSON.stringify(S);if(host&&typeof sendLayouts==='function')sendLayouts();if(typeof bcl!=='undefined')bcl.postMessage({t:'layout',d:S})};
const mixPanel=c=>c.panel==='sb'||c.panel==='mx'||c.panel==='ct';   // nur diese Seiten brauchen Pegel, Lautstärken und Layout
const bc=m=>conns.forEach(c=>c.open&&c.ok&&mixPanel(c)&&c.send(m));   // nur an Geräte mit Rechten für ihre Seite
const allPads=()=>cur().cats.flatMap(c=>c.rows.flat());
const everyPad=()=>S.decks.flatMap(d=>d.cats.flatMap(c=>c.rows.flat()));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
