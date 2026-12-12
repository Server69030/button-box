/* Mehrere Sounds auf einmal hochladen: pro Datei ein Button, Name = Dateiname ohne Endung */
const AUD=/\.(mp3|wav|ogg|oga|opus|m4a|aac|flac|weba|webm|mp4)$/i;
const isAud=f=>(f.type||'').startsWith('audio/')||AUD.test(f.name);
const baseName=n=>n.replace(/\.[^.]+$/,'').trim()||n;
const PER_ROW=8;
let toastT=null;
function toast(t,sticky){const e=$('#toast');e.textContent=t;e.classList.add('show');clearTimeout(toastT);if(!sticky)toastT=setTimeout(()=>e.classList.remove('show'),4500)}

let busy=false;
async function addSounds(files){
  if(R||guest||busy)return;
  files=[...files];
  const list=files.filter(isAud).sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true,sensitivity:'base'}));
  if(!list.length)return toast('Keine Audio-Dateien gefunden.');
  busy=true;
  const target=cat(),made=[];let failed=0;
  for(let i=0;i<list.length;i++){
    toast(`Lade Sound ${i+1} von ${list.length} …`,true);
    const p=mk(baseName(list[i].name));p.a[0].f=list[i].name;
    try{await put(p.a[0].id,list[i]);made.push(p)}catch{failed++}
  }
  let row=target.rows[target.rows.length-1];
  for(const p of made){if(!row||row.length>=PER_ROW)target.rows.push(row=[]);row.push(p)}
  busy=false;save();render();
  const skipped=files.length-list.length;
  toast(`${made.length} Sound${made.length===1?'':'s'} zu „${target.name}“ hinzugefügt`
    +(skipped?` · ${skipped} keine Audio-Datei, übersprungen`:'')
    +(failed?` · ${failed} konnten nicht gespeichert werden (Speicher voll?)`:''));
}

$('#tabs').addEventListener('click',e=>{if(e.target.id==='upCat')$('#upIn').click()});
$('#upIn').onchange=e=>{const f=e.target.files;if(f.length)addSounds(f);e.target.value=''};

/* Dateien einfach auf die Seite ziehen */
const hasFiles=e=>[...(e.dataTransfer?.types||[])].includes('Files');
const dlgOpen=()=>document.querySelector('dialog[open]');
addEventListener('dragover',e=>{if(!hasFiles(e)||R||guest||dlgOpen())return;e.preventDefault();document.body.classList.add('drop')});
addEventListener('dragleave',e=>{if(!e.relatedTarget)document.body.classList.remove('drop')});
addEventListener('drop',e=>{document.body.classList.remove('drop');if(!hasFiles(e)||R||guest||dlgOpen())return;e.preventDefault();addSounds(e.dataTransfer.files)});
