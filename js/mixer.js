/* Lautstärke des Soundboards und Anbindung an die Mixer-Seite (mixer.html) */
const bcl=new BroadcastChannel('sbx');   // Verbindung zu anderen Tabs auf diesem PC
MS['sb.gain']=0;MS['sb.mute']=0;
function setSb(p,v,src){
  MS[p]=v;
  const g=+MS['sb.gain'],mu=+MS['sb.mute'];
  master.gain.value=(mu||g<=-59)?0:Math.pow(10,g/20);
  if(src!=='bc')bcl.postMessage({t:'set',p,v});
  if(host&&src==='bc')bc({t:'m',p,v});
}
bcl.onmessage=e=>{if(guest)return;const m=e.data;if(m.t==='spc'&&typeof spotifyCmd==='function')spotifyCmd(m,null);if(m.t==='med'&&typeof mediaCmd==='function')mediaCmd(m,null);
  if(m.t==='set'&&m.p.startsWith('sb.'))setSb(m.p,m.v,'bc');
  if(m.t==='play'){const x=everyPad().find(y=>y.id===m.id);if(x)runPad(x,true)}
  if(m.t==='release')releasePad(m.id);
  if(m.t==='stop')stopAll();
  if(m.t==='hello'){bcl.postMessage({t:'set',p:'sb.gain',v:MS['sb.gain']});bcl.postMessage({t:'set',p:'sb.mute',v:MS['sb.mute']});bcl.postMessage({t:'layout',d:S})}};
/* Pegel des Soundboards für die Mixer-Seite */
const an=ac.createAnalyser();an.fftSize=512;master.connect(an);const ab=new Float32Array(512);
setInterval(()=>{if(guest)return;an.getFloatTimeDomainData(ab);let pk=0;for(const x of ab)pk=Math.max(pk,Math.abs(x));
  const d=pk>0?20*Math.log10(pk):-100;bcl.postMessage({t:'lv',sb:d});if(host&&conns.length)bc({t:'lv',sb:d})},90);
const go=p=>()=>{location.href=p+(guest?'?room='+roomCode:'')};
$('#mixBtn').onclick=go('mixer.html');$('#ctlBtn').onclick=go('controller.html');$('#spBtn').onclick=go('sampler.html');$('#muBtn').onclick=go('spotify.html');$('#meBtn').onclick=go('media.html');
