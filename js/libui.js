/* Bibliothek (öffentlich): Packs und Sounds des Betreibers ansehen, probehören und ins eigene Soundboard übernehmen */
let LIB=null,_libAudio=null,_libBusy=false;
async function libLoad(){
  const r=await fetch('library/index.json',{cache:'no-cache'});
  if(r.status===404)throw new Error('none');
  if(!r.ok)throw new Error('http');
  LIB=libClean(await r.json());
}
async function libFetch(path){
  const r=await fetch('library/'+path);if(!r.ok)throw new Error('http');
  const b=await r.blob();if(b.size>30*1024*1024)throw new Error('zu groß');return b;
}
function libStop(){if(_libAudio){try{_libAudio.pause()}catch{}_libAudio=null}document.querySelectorAll('#libl .lplay.on').forEach(b=>{b.classList.remove('on');b.textContent='▶'})}
function libPlay(path,btn){
  const was=btn.classList.contains('on');libStop();if(was)return;
  _libAudio=new Audio('library/'+path);btn.classList.add('on');btn.textContent='■';
  _libAudio.onended=libStop;_libAudio.onerror=()=>{libStop();toast('Dieser Sound konnte nicht abgespielt werden.')};_libAudio.play().catch(()=>libStop());
}
/* Button aus einem Bibliotheks-Sound bauen (Sound und Bild werden auf dieses Gerät geladen) */
async function libPad(s,packColor){
  const blob=await libFetch(s.file),pad=mk(s.name);pad.a[0].f=s.file.split('/').pop();await put(pad.a[0].id,blob);
  const c=s.color||packColor;if(c)pad.c=c;
  if(s.img){try{const ib=await libFetch(s.img),id='img'+uid();await put(id,ib);pad.img=id}catch{}}   // fehlt das Bild, bleibt der Button trotzdem
  return pad;
}
async function libAddPack(p){
  if(_libBusy||guest)return;_libBusy=true;let fail=0;const rows=[];let row=[];
  try{
    for(let i=0;i<p.sounds.length;i++){
      toast('Lade „'+p.name+'“ … '+(i+1)+' von '+p.sounds.length,true);
      try{row.push(await libPad(p.sounds[i],p.color))}catch{fail++}
      if(row.length>=8){rows.push(row);row=[]}
    }
    if(row.length)rows.push(row);
    if(!rows.length){toast('Aus „'+p.name+'“ konnte nichts geladen werden (Verbindung?).');return}
    cur().cats.push({id:'c'+Math.random().toString(36).slice(2,8),name:p.name,rows});C=cur().cats.length-1;save();render();
    $('#lib').close();
    toast('„'+p.name+'“ hinzugefügt: '+rows.flat().length+' Sound'+(rows.flat().length===1?'':'s')+(fail?' · '+fail+' konnten nicht geladen werden':''));
  }finally{_libBusy=false}
}
async function libAddSound(s,p){
  if(_libBusy||guest)return;_libBusy=true;
  try{
    toast('Lade „'+s.name+'“ …',true);const pad=await libPad(s,p.color),c=cat();
    (c.rows[c.rows.length-1]||(c.rows.push([]),c.rows[0])).push(pad);placeNew(c,pad);save();render();
    toast('„'+s.name+'“ zu „'+c.name+'“ hinzugefügt');
  }catch{toast('Dieser Sound konnte nicht geladen werden.')}
  finally{_libBusy=false}
}
function libRender(){
  const q=($('#libq').value||'').trim().toLowerCase(),box=$('#libl');let shown=0;
  box.innerHTML=LIB.packs.map(p=>{
    const hit=!q||p.name.toLowerCase().includes(q)||p.desc.toLowerCase().includes(q),ss=p.sounds.filter(s=>!q||hit||s.name.toLowerCase().includes(q));
    if(!hit&&!ss.length)return'';shown++;
    const open=q&&!hit;   // Treffer nur bei Sounds: Pack aufklappen
    return '<div class="lp"><div class="lh2"><div class="lcov" style="'+(p.color?'--g:'+esc(p.color):'')+'">'+(p.cover?'<img alt="" src="library/'+esc(p.cover)+'" loading="lazy">':'♪')+'</div>'
      +'<div class="lt"><b>'+esc(p.name)+'</b><small>'+p.sounds.length+' Sound'+(p.sounds.length===1?'':'s')+(p.desc?' · '+esc(p.desc):'')+'</small></div>'
      +'<button data-addp="'+esc(p.id)+'" class="edc tab a" title="Alle Sounds als neue Kategorie hinzufügen">＋ Kategorie</button><button data-open="'+esc(p.id)+'" title="Sounds anzeigen">'+(open?'▴':'▾')+'</button></div>'
      +'<div class="ls"'+(open?'':' hidden')+'>'+ss.map(s=>'<div class="lrow"><button class="lplay" data-play="'+esc(s.file)+'" title="Probehören">▶</button><span>'+esc(s.name)+'</span><button data-adds="'+esc(s.id)+'" data-p="'+esc(p.id)+'" class="edc" title="Zu deiner aktuellen Kategorie hinzufügen">＋</button></div>').join('')+'</div></div>';
  }).join('');
  $('#libst').textContent=shown?'':'Nichts gefunden.';
}
async function libOpen(){
  $('#lib').showModal();$('#libst').textContent='Lade Bibliothek …';$('#libl').innerHTML='';
  try{await libLoad();$('#libt').textContent=LIB.name;$('#libst').textContent=LIB.packs.length?'':'Diese Bibliothek ist noch leer.';libRender()}
  catch(e){$('#libst').textContent=e.message==='none'?'Der Betreiber hat noch keine Bibliothek veröffentlicht.':'Die Bibliothek konnte nicht geladen werden. Bist du online?'}
}
$('#libBtn').onclick=libOpen;
$('#libcl').onclick=()=>{libStop();$('#lib').close()};
$('#lib').addEventListener('close',libStop);
$('#libq').oninput=()=>{if(LIB)libRender()};
$('#libl').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||!LIB)return;const d=b.dataset;
  if(d.play)libPlay(d.play,b);
  else if(d.open){const ls=b.closest('.lp').querySelector('.ls');ls.hidden=!ls.hidden;b.textContent=ls.hidden?'▾':'▴'}
  else if(d.addp){const p=LIB.packs.find(x=>x.id===d.addp);if(p)libAddPack(p)}
  else if(d.adds){const p=LIB.packs.find(x=>x.id===d.p),s=p&&p.sounds.find(x=>x.id===d.adds);if(s)libAddSound(s,p)}
});
