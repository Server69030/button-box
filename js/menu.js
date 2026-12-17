/* Menü in der Kopfzeile: öffnet/schließt, schließt bei Klick daneben und mit Esc */
const _menu=$('#menu'),_mbtn=$('#menuBtn');
function setMenu(open){_menu.hidden=!open;_mbtn.setAttribute('aria-expanded',open?'true':'false');_mbtn.classList.toggle('a',open)}
_mbtn.onclick=e=>{e.stopPropagation();setMenu(_menu.hidden)};
addEventListener('click',e=>{if(!_menu.hidden&&!_menu.contains(e.target)&&e.target!==_mbtn)setMenu(false)});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!_menu.hidden){setMenu(false);_mbtn.focus()}});
_menu.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&b.id!=='size'&&['bkBtn','libBtn','mixBtn','ctlBtn','spBtn','muBtn','meBtn','brBtn'].includes(b.id))setMenu(false)});   // nach einer Auswahl zuklappen
