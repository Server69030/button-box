/* Gemeinsame PeerJS-Einstellungen und verständliche Fehlertexte für alle Seiten */
const PEER_OPTS={config:{iceServers:[
  {urls:'stun:stun.l.google.com:19302'},{urls:'stun:global.stun.twilio.com:3478'},
  {urls:['turn:eu-0.turn.peerjs.com:3478','turn:us-0.turn.peerjs.com:3478'],username:'peerjs',credential:'peerjsp'}]}};
const PEER_OK=()=>typeof Peer!=='undefined';
const PEER_MISSING='PeerJS konnte nicht geladen werden. Internetverbindung prüfen oder Werbeblocker für diese Seite ausschalten.';
const peerErr=e=>({
  'peer-unavailable':'Raum nicht gefunden. Code prüfen – und der Raum muss am PC noch offen sein (die Soundboard-Seite dort nicht neu laden).',
  'network':'Keine Verbindung zum Vermittlungsserver (Internet, Werbeblocker oder Firewall?).',
  'server-error':'Der Vermittlungsserver (PeerJS) antwortet nicht. Später noch einmal versuchen.',
  'socket-error':'Verbindung zum Vermittlungsserver unterbrochen.',
  'socket-closed':'Verbindung zum Vermittlungsserver geschlossen.',
  'unavailable-id':'Dieser Raumcode ist schon vergeben.',
  'browser-incompatible':'Dieser Browser unterstützt WebRTC nicht.',
  'webrtc':'WebRTC-Fehler – anderes Netzwerk probieren (WLAN statt Mobilfunk, VPN aus).'
}[e&&e.type]||('Fehler: '+((e&&e.type)||e)));
const PEER_TIMEOUT='Keine Antwort vom PC. Ist der Raum dort noch offen? Anderes Netzwerk probieren (WLAN statt Mobilfunk, VPN oder „Private Relay“ aus).';
