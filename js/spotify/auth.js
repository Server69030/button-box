/* Spotify-Login: Authorization Code mit PKCE (ohne Client-Secret).
   Die Tokens liegen nur im Browser des PCs (localStorage) und werden nie an andere Geräte geschickt. */
const SP_SCOPES='user-read-playback-state user-modify-playback-state user-read-currently-playing';
const SP_REDIRECT=()=>{const u=new URL('spotify.html',location.href);u.search='';u.hash='';return u.href};   // genau diese Adresse im Spotify-Dashboard eintragen
const spCid=()=>localStorage.sbxSpCid||'';
const spTok=()=>{try{return JSON.parse(localStorage.sbxSpTok)||null}catch{return null}};
const spLogout=()=>{localStorage.removeItem('sbxSpTok');localStorage.removeItem('sbxSpV')};
/* Refresh-Tokens gelten bei Spotify 6 Monate ab dem Login (Verlängern per Refresh gibt es nicht) */
const spDaysLeft=()=>{const t=spTok();return t&&t.auth?Math.floor((t.auth+180*864e5-Date.now())/864e5):null};

const b64u=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const spRnd=n=>b64u(crypto.getRandomValues(new Uint8Array(n)));
const spChallenge=async v=>b64u(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v)));

async function spToken(body){
  const r=await fetch('https://accounts.spotify.com/api/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},
    body:new URLSearchParams({client_id:spCid(),...body})});
  const j=await r.json().catch(()=>({}));
  if(!r.ok){const e=new Error(j.error_description||j.error||'HTTP '+r.status);e.code=j.error;throw e}
  return j;
}
function spSave(j,authTs){const old=spTok()||{};
  localStorage.sbxSpTok=JSON.stringify({a:j.access_token,r:j.refresh_token||old.r,exp:Date.now()+(j.expires_in-60)*1000,auth:authTs||old.auth||Date.now()})}

/* 1) Weiterleitung zu Spotify */
async function spLogin(cid){
  cid=String(cid||'').trim();
  if(!/^[a-f0-9]{32}$/i.test(cid))throw new Error('Die Client-ID besteht aus 32 Zeichen (0–9 und a–f). Du findest sie im Spotify-Dashboard bei deiner App.');
  if(!crypto.subtle)throw new Error('Der Login braucht eine sichere Verbindung (https://… oder http://127.0.0.1).');
  if(location.hostname==='localhost')throw new Error('Spotify akzeptiert „localhost“ nicht. Öffne die Seite stattdessen über http://127.0.0.1:… oder per https://.');
  localStorage.sbxSpCid=cid;
  const v=spRnd(64),state=spRnd(16);
  localStorage.sbxSpV=JSON.stringify({v,state,ts:Date.now()});
  location.href='https://accounts.spotify.com/authorize?'+new URLSearchParams({client_id:cid,response_type:'code',redirect_uri:SP_REDIRECT(),
    code_challenge_method:'S256',code_challenge:await spChallenge(v),scope:SP_SCOPES,state});
}

/* 2) Rückkehr von Spotify (?code=…): gegen Tokens tauschen. Gibt true zurück, wenn gerade ein Login abgeschlossen wurde. */
async function spCallback(){
  const q=new URLSearchParams(location.search);
  if(!q.has('code')&&!q.has('error'))return false;
  history.replaceState(null,'',location.pathname);   // Code aus der Adresszeile entfernen
  let pend=null;try{pend=JSON.parse(localStorage.sbxSpV)}catch{}
  localStorage.removeItem('sbxSpV');
  if(q.get('error'))throw new Error(q.get('error')==='access_denied'?'Du hast den Zugriff abgelehnt.':'Spotify meldet: '+q.get('error'));
  if(!pend||pend.state!==q.get('state')||Date.now()-pend.ts>10*60e3)throw new Error('Der Login ist abgelaufen oder ungültig. Bitte nochmal auf „Mit Spotify verbinden“ klicken.');
  spSave(await spToken({grant_type:'authorization_code',code:q.get('code'),redirect_uri:SP_REDIRECT(),code_verifier:pend.v}),Date.now());
  return true;
}

/* Gültiges Access-Token (1 Stunde) holen, bei Bedarf erneuern. Nur der Motor am PC ruft das auf,
   damit nie zwei Tabs gleichzeitig erneuern. Ein fehlgeschlagenes Erneuern wird nicht wiederholt (Vorgabe von Spotify). */
let spRefreshing=null;
async function spAccess(force){
  const t=spTok();if(!t)return null;
  if(!force&&t.a&&Date.now()<t.exp)return t.a;
  if(!t.r)return null;
  spRefreshing=spRefreshing||spToken({grant_type:'refresh_token',refresh_token:t.r})
    .then(j=>{spSave(j);return j.access_token})
    .catch(e=>{if(e.code==='invalid_grant')spLogout();throw e})
    .finally(()=>{spRefreshing=null});
  return spRefreshing;
}
