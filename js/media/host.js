/* Medientasten (Host am PC): Befehle der Medien-Seite an die Bridge weiterreichen */
const MEDIA_KEYS=['play_pause','next','prev','vol_up','vol_down','mute'];
const MED={hist:[]};

/* Zustand für die Seiten: ok = Bridge verbunden UND neu genug; why = Grund, falls nicht */
function mediaState(){
  const open=!!(br&&br.readyState===1);
  return{t:'mes',ok:open&&BRM,why:!open?'nobridge':!BRM?'old':''};
}
function mediaPush(cn){
  const m=mediaState();
  if(cn)return cn.send(m);
  bcl.postMessage(m);
  conns.forEach(c=>c.open&&c.ok&&c.panel==='me'&&c.send(m));
}

/* Nachrichten {t:'med', a:…} von Tabs (cn=null) und Geräten im Raum (cn=Verbindung) */
function mediaCmd(m,cn){
  if(m.a==='hello'){cn?cn.send(mediaState()):bcl.postMessage(mediaState());return}
  if(!MEDIA_KEYS.includes(m.a))return;                       // nur diese festen Tasten, nichts anderes
  const now=Date.now();MED.hist=MED.hist.filter(t=>now-t<1000);
  if(MED.hist.length>=12)return;MED.hist.push(now);          // höchstens 12 Tasten pro Sekunde
  if(!mediaState().ok)return mediaPush(cn);
  brs({t:'media',a:m.a});
}
