/* Medien-Seite: Medientasten des PCs (Play/Pause, Weiter, Zurück, Lautstärke, Stumm).
   Die Befehle gehen an das Soundboard am PC, das sie an die Bridge weiterreicht. */
const UI={},VAL={},lv=()=>{};   // von link.js erwartet, hier ungenutzt
const E=id=>document.getElementById(id);
let st=null;                    // letzter Zustand vom PC: {ok, why}

const WHY={
  nobridge:()=>'Die PC-Bridge ist nicht verbunden. Starte am PC „soundboard_bridge.py“ und verbinde sie im Soundboard über den Bridge-Knopf.',
  old:()=>'Die laufende Bridge ist zu alt für Medientasten. Lade sie im Soundboard über den Bridge-Knopf neu herunter und starte sie neu.',
};
const waiting=()=>!MOB&&!(link.room&&link.room.open)
  ?'Warte auf das Soundboard … Es muss in einem anderen Tab auf diesem PC offen sein (index.html).':'Verbinde mit dem PC …';
function say(t,cls){const m=E('msg');m.hidden=!t;m.textContent=t||'';m.className=cls||''}
function draw(){
  const ok=!!(st&&st.ok);
  for(const b of document.querySelectorAll('.k'))b.disabled=!ok;
  say(!st?waiting():st.ok?'':(WHY[st.why]?.()||'Medientasten sind gerade nicht verfügbar.'),!st?'':st.ok?'':'warn');
}
const send=a=>{if(st&&st.ok)link.cmd({t:'med',a})};

/* Tasten: einmal drücken = einmal senden; Lautstärke wiederholt sich, solange man hält */
let rep=null;
const stop=()=>{clearInterval(rep);rep=null};
for(const b of document.querySelectorAll('.k')){
  b.addEventListener('pointerdown',e=>{
    if(b.disabled)return;e.preventDefault();stop();
    send(b.dataset.a);
    if(b.classList.contains('rep'))rep=setInterval(()=>send(b.dataset.a),180);
  });
  b.addEventListener('contextmenu',e=>e.preventDefault());
}
addEventListener('pointerup',stop);addEventListener('pointercancel',stop);addEventListener('blur',stop);

addEventListener('keydown',e=>{
  if(/INPUT|TEXTAREA/.test(e.target.tagName)||e.repeat&&!/Arrow(Up|Down)/.test(e.code))return;
  const a={Space:'play_pause',ArrowLeft:'prev',ArrowRight:'next',ArrowUp:'vol_up',ArrowDown:'vol_down',KeyM:'mute'}[e.code];
  if(!a)return;e.preventDefault();send(a);
  const b=document.querySelector(`.k[data-a="${a}"]`);b.classList.add('hit');setTimeout(()=>b.classList.remove('hit'),120);
});

window.onMsg=m=>{if(m.t==='mes'){st=m;draw()}};
setInterval(()=>{if(!st)link.cmd({t:'med',a:'hello'})},3000);   // solange noch keine Antwort da ist, erneut fragen
draw();link.cmd({t:'med',a:'hello'});
