# Soundboard

Web-Soundboard mit Decks, Kategorien, Reihen, Buttons mit mehreren Aktionen (Sounds und PC-Tasten),
Raumcodes (Handy/iPad als Fernbedienung), MIDI, Voicemeeter und fünf Geräte-Seiten:
Mixer, Controller, Sampler, Spotify und Medien. Jedes Gerät kann einzeln freigegeben werden.

## Struktur

```
index.html                     Soundboard (Hauptseite, spielt die Sounds ab)
mixer.html                     Mischpult in 4 Versionen: Voicemeeter, Banana, Potato, Custom
controller.html                Pad-Controller: 4x5 Pads, 4 Lautstärke-Regler, Kategorien, Strobe/Blinder/Blackout
sampler.html                   Sampler: 16 Pads, 10 Bänke, Effekte, Aufnahme (läuft eigenständig)
css/style.css                  Design Soundboard
css/common.css                 gemeinsame Basis der Geräte-Seiten
css/mixer.css, controller.css, sampler.css
js/state.js ... js/main.js     Soundboard (Daten, Audio, Darstellung, Editor, Upload, Tastatur, Räume)
js/mixer.js                    Soundboard-Lautstärke, Anbindung der Geräte-Seiten
js/common/controls.js          Drehregler, Fader, Pegel, Taster
js/common/link.js              Verbindung der Geräte-Seiten zu Bridge / Raum / Soundboard
js/common/peer.js              PeerJS-Einstellungen und Fehlertexte
js/common/access.js            Geräte-Rechte, Gast-Seite (Kennung, Anmeldung, Sperrbildschirm)
js/perm.js                     Geräte-Rechte, Host-Seite (Liste, Prüfung der Befehle)
js/spotify/auth.js             Spotify-Login (PKCE)
js/spotify/engine.js           Spotify-Motor am PC (fragt ab, führt Befehle aus)
js/spotify/player.js           Spotify-Seite (Anzeige, Steuerung, Lyrics)
spotify.html, css/spotify.css  Spotify-Seite
media.html, css/media.css      Medien-Seite (Medientasten des PCs: Play/Pause, Weiter, Zurück, Lautstärke)
js/media/host.js, page.js      Medientasten: Weiterleitung am PC / Seite
js/backup.js                   Backup und Übertragen (.sbxpack)
js/items.js, js/gridedit.js    Formen, Bilder, Regler, freies Raster (Darstellung / Bearbeiten)
js/gamepad.js                  Gamepad: virtueller Controller, Joystick, Vorlage
admin.html, js/admin.js, css/admin.css   Admin-Seite für die öffentliche Bibliothek
js/library.js, js/libui.js     Bibliothek: Format, Prüfung, ZIP / öffentliche Ansicht
css/theme.css, js/menu.js      Erscheinungsbild (Themes, Glas-Optik, Animationen) und Menü der Kopfzeile
sw.js, manifest.webmanifest, icons/   App-Installation und Offline-Betrieb
tools/make-sw.py               erzeugt sw.js neu (nach dem Hinzufügen neuer Dateien ausführen)
js/mixer/console.js            Aufbau des Pults
js/controller/controller.js    Controller
js/sampler/engine.js, ui.js    Sampler (Audio, Effekte, Speicher / Oberfläche)
bridge/soundboard_bridge.py    Skript für den PC (Tasten, MIDI, Voicemeeter)
```

## Auf GitHub veröffentlichen

1. Ordnerinhalt in ein GitHub-Repo hochladen.
2. Settings -> Pages -> Branch `main`, Ordner `/ (root)`.

## Räume (Handy/iPad)

Am PC auf der Soundboard-Seite "Raum" -> "Raum erstellen". Die Seite danach offen lassen.
Am Handy/iPad den Code eingeben. Die Verbindung läuft über PeerJS (WebRTC), dafür ist Internet nötig.

## Bridge (am PC)

```
pip install websockets pynput rtmidi2 voicemeeter-api
python soundboard_bridge.py
```

Das Skript über den Button "Bridge" auf der Webseite herunterladen, damit die richtige Adresse
eingetragen wird. Für MIDI unter Windows loopMIDI installieren. Chrome/Edge fragen beim ersten
Verbinden nach dem Zugriff auf das lokale Netzwerk: Zulassen.

## Mixer-Versionen

Oben in der Mixer-Seite wählbar: Voicemeeter (3 Eingänge, A1/B1), Banana (5 Eingänge, A1-A3, B1-B2),
Potato (8 Eingänge, A1-A5, B1-B3) und Custom (Potato-Umfang im Hardware-Pult-Design).
Läuft die Bridge, wird die installierte Voicemeeter-Version automatisch gewählt.
Custom richtet sich in der Anzahl der Eingänge/Ausgänge nach der laufenden Voicemeeter-Version.
Voicemeeter ist immer maßgeblich: Die Regler zeigen, was Voicemeeter gerade hat.
Nicht jede Version unterstützt jeden Regler; die Bridge überspringt, was Voicemeeter nicht kennt.

## Controller und Mixer

Beide lösen Dinge im Soundboard aus, die Soundboard-Seite muss dafür auf dem PC offen sein.
Am PC direkt (gleicher Browser), am Handy/iPad über den Raumcode.

## PC-Tasten: kurz, halten, umschalten

Im Button-Editor hat jede PC-Taste einen Modus:

- **kurz drücken**: wie bisher, mit einstellbarer Dauer in ms
- **halten (solange Button gedrückt)**: die Taste bleibt unten, bis du den Button loslässt (Maus, Finger, Controller-Pad oder Raum-Handy)
- **umschalten (an/aus)**: erster Druck hält die Taste, der nächste Druck lässt sie los

„Stopp“ lässt alle gehaltenen Tasten los. Bricht die Verbindung (Bridge oder Raum) ab, werden sie ebenfalls freigegeben.
Nach dieser Änderung das Bridge-Skript **neu herunterladen** (Version 2026-12-13-a).

## Viele Sounds auf einmal hochladen

Im Bearbeiten-Modus (✎ Bearbeiten) bei den Kategorien auf **⬆ Sounds hochladen** klicken und beliebig viele Audio-Dateien
auswählen, oder die Dateien einfach auf die Seite ziehen. Pro Datei entsteht ein Button in der aktuellen Kategorie.
Der Name ist der Dateiname ohne Endung, die Reihenfolge ist nach Name sortiert (Sound 2 vor Sound 10), 8 Buttons pro Reihe.
Dateien, die keine Audio-Dateien sind, werden übersprungen.

## Rechte pro Gerät

Jedes Gerät (Handy, iPad, zweiter PC) bekommt beim ersten Beitritt eine feste Kennung und erscheint am PC unter
**⌁ Raum → Rechte der Geräte**. Pro Gerät lassen sich **Soundboard, Mixer, Controller und Sampler** einzeln erlauben.
Änderungen gelten sofort, auch während das Gerät verbunden ist. Unter „Neue Geräte dürfen“ stellst du ein,
was ein Gerät beim ersten Beitritt bekommt (Standard: alles). ✎ benennt ein Gerät um, ✕ vergisst und trennt es.

- Soundboard, Mixer und Controller werden **am PC erzwungen**: Befehle von gesperrten Seiten werden ignoriert,
  und eine Seite kann nur Befehle ihrer eigenen Art senden (der Mixer z. B. keine Pads auslösen).
- Auf dem Gerät sind gesperrte Panels ausgeblendet, ein gesperrtes Panel zeigt einen Sperrbildschirm.
- Der **Sampler** läuft lokal auf dem Gerät und berührt den PC nicht. Seine Sperre wirkt nur auf der Seite selbst
  (Sperrbildschirm und ausgeblendeter Link) und ist keine echte Sicherheitsgrenze.
- Der PC, auf dem das Soundboard läuft, ist nicht eingeschränkt. Die Rechte gelten nur für Geräte, die über den Raumcode beitreten.
- Geräte, die noch eine alte, im Browser zwischengespeicherte Version der Seite haben, melden sich nicht an und haben keinen Zugriff:
  Seite am Handy/iPad neu laden.

### Rechte pro Kategorie

Bei jedem Gerät gibt es zusätzlich den aufklappbaren Bereich **Kategorien (Soundboard + Controller)**. Standard ist „Alle Kategorien“
(auch neue). Nimmst du den Haken weg, wählst du einzelne Kategorien aus, nach Decks sortiert. Beispiel: Gerät 1 nur „Memes“,
Gerät 2 „Memes“ und „Allgemein“.

- Das Gerät bekommt nur seine Kategorien zu sehen (Tabs, Decks und Pads der anderen fehlen), und der PC lehnt Pads aus anderen Kategorien ab.
- Neue Kategorien sind für eingeschränkte Geräte erst nach dem Anhaken sichtbar.
- Jede Kategorie hat eine feste, unsichtbare ID: Umbenennen ändert die Rechte nicht.
- „Stopp“ stoppt immer alles, auch Sounds aus Kategorien, die das Gerät nicht sehen darf.
- Das Loslassen eines gehaltenen Buttons geht immer durch, damit keine Taste hängen bleibt.

## Spotify (Cover, Lyrics, Weiter, Zurück, Pause)

Die Seite **Spotify** zeigt den laufenden Titel mit Cover, Fortschritt und mitlaufenden Lyrics und steuert Spotify:
Pause/Play, Weiter, Zurück, Zufall, Wiederholen, Lautstärke, Springen im Titel (auch per Antippen einer Lyrics-Zeile).
Sie läuft am PC und auf Handy/iPad im Raum. Spotify selbst wird **nur vom Soundboard am PC** angesprochen
(das Soundboard muss dort offen sein). Handys schicken nur Befehle an den PC und melden sich nie bei Spotify an.

### Einrichtung (einmal, am PC)

1. Auf https://developer.spotify.com/dashboard mit einem **Premium**-Konto anmelden, **Create app**.
2. Bei **Redirect URI** die Adresse eintragen, die auf der Spotify-Seite unter „Spotify verbinden“ steht
   (z. B. `https://dein-name.github.io/soundboard/spotify.html`). Sie muss `https://` sein oder eine Loopback-Adresse
   wie `http://127.0.0.1:8000/spotify.html`. **`localhost` lehnt Spotify ab.**
3. Bei „Which API/SDKs…“ **Web API** ankreuzen, speichern.
4. Die **Client ID** auf der Spotify-Seite einfügen und auf „Mit Spotify verbinden“ klicken.

### Regeln von Spotify (Stand Dezember 2026), die du kennen solltest

- Der **Besitzer der Spotify-App braucht Premium**, sonst lehnt Spotify alle Anfragen ab. Zum Steuern braucht auch das gesteuerte Konto Premium.
- Apps im Entwicklermodus (jetzt „Personal Tier“) dürfen höchstens 5 Nutzer anmelden. Du brauchst nur dich selbst.
- Der Login gilt **6 Monate**, danach einmal neu verbinden. Die Seite warnt 14 Tage vorher.
- Spotify begrenzt Anfragen von solchen Apps mit einem **Kontingent**, das nicht genau genannt wird, und sperrt bei Überschreiten
  für einige Zeit (Fehler 429). Deshalb fragt das Soundboard nur ab, **solange eine Spotify-Seite offen ist**, selten (alle 1,5–10 s,
  kurz vor Titelende gezielt), und rechnet den Fortschritt selbst weiter. Reglerbewegungen werden zusammengefasst, und es gibt eine
  Obergrenze von 20 Befehlen pro 10 Sekunden. Bei einer Sperre zeigt die Seite die Wartezeit an und fragt nicht weiter.
- Spotify liefert **keine Lyrics**. Sie kommen vom kostenlosen Dienst LRCLIB (https://lrclib.net) und sind nicht für jeden Titel vorhanden.
  Fällt der Dienst aus, funktioniert der Player trotzdem.
- Die Tokens liegen nur im Browser am PC und werden nie an andere Geräte geschickt.

### Rechte

Spotify ist ein eigenes Panel in „Rechte der Geräte“. Geräte, die bisher alles durften, bekommen es automatisch;
bewusst eingeschränkte Geräte nicht. Neue Geräte: nach der Einstellung „Neue Geräte dürfen“.

## Medien (Pause, Weiter, Zurück für jeden Player)

Die Seite **Medien** (`media.html`) hat große Tasten für Zurück, Play/Pause, Weiter, Leiser, Stumm und Lauter. Sie wirken wie die
Medientasten einer Tastatur auf dem PC und steuern damit den Player, der dort **zuletzt Medien abgespielt hat**: Spotify, YouTube im
Browser, Apple Music, VLC und so weiter. Die Lautstärke ist die Systemlautstärke des PCs, und beim Halten der Lautstärke-Tasten
wiederholt sie sich. Am Rechner gehen auch Leertaste, ← →, ↑ ↓ und M.

- Läuft am PC und auf Handy/iPad im Raum. Die Befehle gehen über das Soundboard am PC an die Bridge, das offen sein muss.
- Braucht die **neue Bridge** (Version 2026-12-13-b). Die Seite meldet selbst, wenn die Bridge fehlt oder zu alt ist.
  Neu herunterladen: Soundboard → Bridge-Knopf → Herunterladen, dann `soundboard_bridge.py` neu starten.
- Medien ist ein eigenes Panel in „Rechte der Geräte“ (wie Spotify: Geräte mit vollem Zugriff bekommen es automatisch).
- Höchstens 12 Tasten pro Sekunde, und es gibt nur diese sechs festen Tasten, nichts anderes lässt sich darüber auslösen.
- Hinweis: Auf manchen Systemen (vor allem Linux und macOS) kennt `pynput` nicht jede Medientaste. Eine unbekannte Taste wird einfach ignoriert.

## Update-Checkliste (nach dem Einspielen dieser Version)

1. Alle Dateien auf GitHub ersetzen (die ZIP komplett entpacken).
2. **Bridge neu herunterladen und neu starten** (Tasten halten und Medientasten brauchen die neue Version).
3. Seiten auf Handy/iPad **neu laden** (ggf. Browser-Cache leeren), sonst melden sie sich nicht mehr an.
4. Spotify (falls gewünscht): einmal einrichten, siehe Abschnitt „Spotify“.
5. In „Rechte der Geräte“ prüfen, was welches Gerät darf.

## Soundboard komplett auf dem Handy (ohne PC)

Beim ersten Start auf dem Handy fragt das Soundboard: **„Auf diesem Handy benutzen“** oder mit dem Raumcode eines PCs verbinden.
Die Wahl wird gemerkt. Im eigenen Modus läuft alles auf dem Handy:

- Sounds abspielen, Buttons, Kategorien und Decks **bearbeiten**, Sounds **hochladen** (auch viele auf einmal), Design wählen.
- Alles wird auf dem Gerät gespeichert (kein Konto, kein Server) und funktioniert **offline**.
- Nicht sichtbar, weil sie einen PC brauchen: Mixer, Controller, Spotify, Medien, PC-Tasten, MIDI und Bridge.
  Sie erscheinen, sobald du über **⌁ Raum** einem PC beitrittst. Dort steuerst du das Board des PCs; Bearbeiten ist dann aus.
  **„Raum verlassen“** bringt dich zurück zu deinem eigenen Board.
- Der **Sampler** läuft immer lokal auf dem Gerät.

### Als App installieren

- iPhone/iPad (Safari): Teilen → **Zum Home-Bildschirm**. Android (Chrome): Menü → **App installieren**.
- Die installierte App öffnet im Vollbild und läuft offline. Updates kommen automatisch an, sobald das Gerät online ist.
- Der Offline-Betrieb braucht eine `https://`-Adresse (GitHub Pages passt). Nach dem Hinzufügen eigener Dateien einmal `python tools/make-sw.py` ausführen.

### Backup und Übertragen (💾)

Der Knopf **💾 Backup** packt Buttons, Kategorien und alle Sounds in **eine Datei** (`.sbxpack`). So bringst du dein Board vom PC aufs Handy
(oder zurück) per AirDrop, Cloud oder Kabel, oder sicherst es. **„Backup laden“ ersetzt** das Board auf dem Gerät (nach Rückfrage).
Eine Backup-Datei wird beim Laden geprüft und aus einer Positivliste neu aufgebaut, damit auch eine fremde Datei keinen Code einschleusen kann.

### Hinweise für iPhone und Handys allgemein

- **Stumm-Schalter:** Das Soundboard stellt die Tonausgabe auf „Wiedergabe“, damit der Ton auch bei aktivem Stumm-Schalter kommt
  (nötig: iOS 16.4 oder neuer). Bei älteren Versionen den Schalter ausstellen.
- Browser dürfen Daten von Webseiten löschen, die lange nicht geöffnet wurden (Safari nach ca. 7 Tagen). Eine **installierte App** ist davon
  ausgenommen, und das Soundboard bittet den Browser, die Daten dauerhaft zu halten. Mach trotzdem ab und zu ein Backup.
- Ist der Gerätespeicher voll, meldet das Soundboard jetzt, dass ein Sound nicht gespeichert werden konnte (früher fiel das nicht auf).

## Formen, Bilder, Regler und freies Raster

Im Bearbeiten-Modus (✎ Bearbeiten) erscheint unter den Kategorien eine Werkzeugleiste.

**Formen und Größe:** Im Button-Editor wählst du eine von 9 Formen (Quadrat, Abgerundet, Kreis, Pille, Sechseck, Achteck, Raute, Stern, Taste)
und die Größe in Feldern (Breite und Höhe 1–6).

**Bilder:** Im Button-Editor ein Bild auswählen. Es wird auf höchstens 512 Pixel verkleinert, auf dem Gerät gespeichert und füllt den Button.
„Name nicht anzeigen“ lässt nur Bild und Form übrig. Handys im Raum bekommen die Bilder automatisch vom PC.
Bilder sind im Backup (💾) enthalten.

**Regler:** „＋ Schieberegler“ und „＋ Drehregler“. Drehregler ziehst du nach oben/rechts (Shift = fein), per Mausrad oder du tippst doppelt für den Startwert.
Ein Regler steuert eines von:

- **Soundboard-Lautstärke** (getrennt vom Mixer), **Lautstärke einer Kategorie**, **Lautstärke eines Buttons**, **Tempo und Tonhöhe** aller Sounds (wirkt auch auf laufende Sounds)
- am PC zusätzlich **Spotify-Lautstärke**, **MIDI-Regler** (Control Change, Controller 0–127, Kanal 1–16) und **Voicemeeter-Parameter** (Lautstärke, Pan, EQ, Kompressor … von Eingängen und Ausgängen)

Reglerstände bleiben gespeichert. Beim Start werden nur Audio-Regler gesetzt; MIDI und Voicemeeter werden nie ungefragt verstellt.
Im Raum bedient ein Handy die Regler des PCs, alle Geräte sehen die Änderung live. Reglerrechte folgen den Kategorie-Rechten des Geräts.
(MIDI-Regler und Voicemeeter brauchen die neue Bridge, Version 2026-12-14-a.)

**Freies Raster:** „▦ Freies Raster“ macht aus einer Kategorie ein Raster, auf dem du Buttons und Regler frei anordnest:
ziehen zum Verschieben, die Ecke ◢ ziehen für die Größe, + und − für die Spaltenzahl (3–16). Elemente überlappen nie; ein besetztes Ziel
weicht auf das nächste freie Feld aus. „☰ Reihen-Ansicht“ wechselt zurück zu automatischen Reihen. Das Raster ist pro Kategorie einstellbar.
Auf dem Handy ist das Raster waagerecht scrollbar.

## Design

- **Kopfzeile:** nur das Wichtigste (Logo, Deck, Stopp, Bearbeiten, Raum). Alles andere steckt im **☰ Menü**: Button-Größe, Design, Leuchtfarbe,
  Backup, die weiteren Seiten und die PC-Bridge. Das Menü schließt bei Klick daneben, mit Esc und nach einer Auswahl.
- **8 Themes:** Neon, Cyber, Aurora, Sunset, Forest, Mono, Retro und Hell. Jedes hat eine zweite Akzentfarbe, die mit der Leuchtfarbe zusammen
  Logo, Hintergrund-Lichter und Linien färbt. Die Farben sind auf gute Lesbarkeit geprüft (Text mindestens 7:1, Nebenschrift mindestens 4,5:1).
- **Buttons:** mit Tiefe, Glanz, Hover-Anheben, Eindrücken beim Antippen und pulsierendem Leuchten während der Wiedergabe.
  Buttons mit eigener Leuchtfarbe tragen diese schon im Ruhezustand als feinen Rand.
- **Hintergrund:** langsam wandernde Lichter. Wer in den System-Einstellungen „Bewegung reduzieren“ gewählt hat, bekommt keine Animationen.
- Alle Farben und Formen stehen in `css/theme.css`. Dort kannst du eigene Themes ergänzen (Eintrag `[data-theme=name]` und im Menü
  `index.html` sowie in `js/backup.js` den Namen hinzufügen).

## Konsolen und Gamepad (virtueller Controller)

**Was geht, und was nicht:** PlayStation, Xbox und Switch haben keine offizielle Schnittstelle, über die ein Browser sie steuern könnte.
Inoffizielle Nachbauten sind fragil, ändern sich ständig und können gegen die Konto-Regeln der Hersteller verstoßen. Deshalb gibt es sie hier nicht.
Stattdessen meldet die Bridge am PC einen **virtuellen Controller** an. Den erkennen Spiele am PC **und** die offiziellen Streaming-Apps,
mit denen du deine Konsole am PC bedienst:

- **Xbox:** Xbox-App für Windows (Konsole streamen) oder Steam, Modus „Xbox 360“.
- **PlayStation:** PlayStation Remote Play für PC, Modus „DualShock 4“.
- **Switch:** keine Streaming-Möglichkeit ohne Zusatzhardware, also nicht unterstützt.
- Außerdem funktioniert er in jedem PC-Spiel und mit Steam Link oder Moonlight.

Dein Handy wird dadurch zum **Touch-Controller**: Im Raum drückst du die Tasten und bewegst die Joysticks, der PC reicht sie an die Konsole weiter.

**Einrichtung (am PC, einmal):**

1. `pip install vgamepad`. Unter Windows installiert das auch den Treiber **ViGEmBus** (die Installation fragt nach). Unter Linux wird `libevdev` genutzt.
2. Bridge neu herunterladen und starten (Version 2026-12-15-a). Im Menü unter „PC-Verbindung“ steht dann „Virtueller Controller bereit“.
3. Menü → **Virtueller Controller**: Xbox 360 oder DualShock 4 wählen.
4. Im Bearbeiten-Modus auf **🎮 Gamepad-Vorlage** klicken: Es entsteht eine fertige Kategorie „Gamepad“ mit allen Tasten, Steuerkreuz,
   Triggern, Start/Back/Home, L3/R3 und zwei Joysticks. Gerätetyp und Streaming-App musst du vorher gestartet haben.

**Selbst bauen:** Im Button-Editor „**+ Gamepad-Taste**“ (kurz, halten, umschalten wie bei PC-Tasten). Als Regler gibt es **Gamepad-Trigger** (LT/RT analog)
und den **Joystick** (2D, springt beim Loslassen in die Mitte).

**Sicherheit:** Bricht die Verbindung ab, Stopp wird gedrückt oder die Bridge beendet, lässt sie alle Tasten los und zentriert die Sticks.
Rechte pro Gerät und Kategorie gelten auch hier.

**Ehrlich dazu:** Ich konnte das ohne echten Controller-Treiber nicht mit einer Konsole ausprobieren. Die Tastenbelegung und die Schnittstelle
habe ich am Quelltext von `vgamepad` geprüft, die Logik mit einer Nachbildung getestet. Ob dein Spiel oder die Streaming-App den virtuellen Controller
annimmt, hängt von deinem System ab. Die Latenz der Streaming-App kommt dazu.

**Konsole mit Sound versorgen:** Willst du Soundboard-Sounds im Party-Chat einer Konsole abspielen, geht das über ein virtuelles Mikrofon
(z. B. Voicemeeter, siehe Mixer-Seite) oder ein USB-Audio-Interface. Auch das braucht keine Konsolen-Schnittstelle.

## Admin-Seite und öffentliche Bibliothek

Du kannst Sounds, die du allen anbieten willst, als **Bibliothek** veröffentlichen. Besucher öffnen im Menü **📚 Bibliothek**, hören Sounds probe
und übernehmen ganze Packs (werden zu einer neuen Kategorie) oder einzelne Sounds in ihr eigenes Soundboard. Die Sounds werden dabei auf das
Gerät des Besuchers geladen und laufen danach auch offline. Das gilt für PC und Handy.

**Die Admin-Seite** erreichst du unter `https://dein-name.github.io/dein-repo/admin.html`. Dort:

1. **＋ Neues Pack** anlegen (Name, Beschreibung, Farbe, Titelbild).
2. **＋ Sounds hinzufügen**: beliebig viele Audio-Dateien auf einmal, der Name kommt vom Dateinamen. Pro Sound lassen sich Name, Farbe und Bild ändern.
   Sounds und Packs lassen sich umsortieren, löschen und probehören.
3. Veröffentlichen, auf einem von zwei Wegen:
   - **📦 ZIP:** lädt `library.zip` herunter. Entpacke sie so, dass der Ordner `library` neben `index.html` im Repository liegt
     (auf GitHub: „Add file → Upload files“, Dateien bis 25 MB).
   - **🚀 Veröffentlichen:** schreibt `library/` direkt in dein GitHub-Repository, in **einem** Commit (auch große Dateien). Entfernte Sounds werden gelöscht.
     Du brauchst dafür ein **Fine-grained Token**: GitHub → Settings → Developer settings → Personal access tokens → Fine-grained → nur dieses Repository,
     Berechtigung **Contents: Read and write**. Das Token bleibt im Arbeitsspeicher der Seite und wird nirgends gespeichert; nach dem Veröffentlichen wird das Feld geleert.
   GitHub Pages braucht danach ein bis zwei Minuten.
4. **⬇ Veröffentlichte laden** holt die online stehende Bibliothek zurück in den Entwurf, zum Beispiel auf einem anderen Gerät.

**Wichtig zur Sicherheit:** Eine statische Webseite hat keinen Server, deshalb gibt es kein Passwort. Jeder kann `admin.html` öffnen und sich eine eigene Bibliothek
zusammenklicken, aber **nur wer ein Token mit Schreibrecht auf dein Repository hat, kann etwas veröffentlichen**. Das Token ist also die eigentliche Sperre. Gib es nie weiter.
Der Entwurf liegt nur in dem Browser, in dem du ihn baust.

**Format** (`library/index.json`, falls du es von Hand pflegen willst): `{"v":1,"name":"…","packs":[{"id","name","desc","color","cover","sounds":[{"id","name","file","img","color"}]}]}`.
Dateipfade sind `files/<name>.<mp3|wav|ogg|m4a|aac|flac|webm|opus>` für Sounds und `.webp/.jpg/.png` für Bilder, relativ zu `library/`.
Die Seite prüft die Datei beim Laden streng (nur diese Pfade, begrenzte Längen und Mengen), damit auch eine manipulierte Datei nichts anrichten kann.
