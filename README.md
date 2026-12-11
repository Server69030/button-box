# Soundboard

Web-Soundboard mit Decks, Kategorien, Reihen, Raumcodes (Handy/iPad als Fernbedienung),
PC-Tasten, MIDI und Voicemeeter-Anbindung.

## Struktur

```
index.html              Seite und Dialoge
css/style.css           Design und Themes
js/state.js             Datenmodell, Speicherung
js/bridge.js            Verbindung zur PC-Bridge
js/audio.js             Audio und Ausführung der Aktionen
js/ui.js                Darstellung
js/editor.js            Button-Editor
js/keyboard.js          100%-Tastatur
js/mixer.js             Mixer-Regler
js/rooms.js             Raumcodes (PeerJS)
js/main.js              Start
bridge/soundboard_bridge.py   Skript für den PC (Tasten, MIDI, Voicemeeter)
```

## Auf GitHub veröffentlichen

1. Ordnerinhalt in ein GitHub-Repo hochladen.
2. Settings → Pages → Branch `main`, Ordner `/ (root)`.
3. Seite über den GitHub-Pages-Link öffnen.

## Bridge (am PC)

```
pip install websockets pynput mido python-rtmidi voicemeeter-api
python soundboard_bridge.py
```

Das Skript über den Button "Bridge" auf der Webseite herunterladen, damit die
richtige Adresse eingetragen wird. Für MIDI unter Windows loopMIDI installieren.
