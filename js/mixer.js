/* Mixer: Regler für Master und Voicemeeter */
const FN=['Master','VM Strip 1','VM Strip 2','VM Strip 3','VM Strip 4','VM Strip 5'];
$('#faders').innerHTML=FN.map((n,i)=>`<div class="f"><b>${n}</b><input type="range" min="0" max="1" step=".005" value="${fv[i]}" data-f="${i}"><span id="fl${i}"></span></div>`).join('');
const db=v=>(-60+v*72).toFixed(1)+' dB';
function setFader(i,v,src){
  fv[i]=v;document.querySelector(`[data-f="${i}"]`).value=v;
  $('#fl'+i).textContent=i?db(v):Math.round(v*100)+'%';
  if(i===0&&!guest)master.gain.value=v;
  if(i>0&&src!=='br')brs({t:'gain',strip:i-1,db:-60+v*72});
  if(guest&&src==='ui')guest.send({t:'f',i,v});
  if(host)bc({t:'f',i,v});
}
$('#faders').oninput=e=>setFader(+e.target.dataset.f,+e.target.value,'ui');
fv.forEach((v,i)=>setFader(i,v,'init'));
$('#mixBtn').onclick=()=>$('#mix').classList.toggle('o');
