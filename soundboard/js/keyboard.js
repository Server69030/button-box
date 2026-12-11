/* 100%-Tastatur zur Tastenauswahl */
const ROWS=['Escape F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12','Backquote Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9 Digit0 Minus Equal Backspace','Tab KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI KeyO KeyP BracketLeft BracketRight','CapsLock KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK KeyL Semicolon Quote Backslash Enter','ShiftLeft IntlBackslash KeyZ KeyX KeyC KeyV KeyB KeyN KeyM Comma Period Slash ShiftRight','ControlLeft MetaLeft AltLeft Space AltRight ControlRight'];
const NAV=['ArrowUp','ArrowLeft ArrowDown ArrowRight'],NUM=['NumLock NumpadDivide NumpadMultiply NumpadSubtract','Numpad7 Numpad8 Numpad9 NumpadAdd','Numpad4 Numpad5 Numpad6','Numpad1 Numpad2 Numpad3 NumpadEnter','Numpad0 NumpadDecimal'];
const W={Backspace:2,Tab:1.5,CapsLock:1.8,Enter:2,ShiftLeft:1.3,ShiftRight:2.4,Space:6,Numpad0:2};
function buildKb(){
  const blk=rs=>`<div>${rs.map(r=>`<div class="kr">${r.split(' ').map(c=>`<button class="k ${ed.a[tgt]?.k===c?'s':''}" data-k="${c}" style="flex-grow:${W[c]||1}">${lbl(c)}</button>`).join('')}</div>`).join('')}</div>`;
  $('#kb').innerHTML=blk(ROWS)+blk(NAV)+blk(NUM);
}
const pick=c=>{ed.a[tgt].k=c;acts();$('#kbd').close()};
$('#kb').onclick=e=>{const k=e.target.dataset.k;if(k)pick(k)};
$('#kcl').onclick=()=>$('#kbd').close();
addEventListener('keydown',e=>{if($('#kbd').open){e.preventDefault();pick(e.code)}});
