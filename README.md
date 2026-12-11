# Soundboard

Web-Soundboard mit Decks, Kategorien, Reihen, Buttons mit mehreren Aktionen (Sounds und PC-Tasten),
Raumcodes (Handy/iPad als Fernbedienung), MIDI, Voicemeeter und einer eigenen Mixer-Seite.

## Struktur

```
index.html                    Soundboard
mixer.html                    Mixer-Seite (Pult mit Fadern, Drehreglern, Pegelanzeigen)
css/style.css                 Design Soundboard
css/mixer.css                 Design Mixer
js/state.js ... js/main.js    Soundboard (Daten, Audio, Darstellung, Editor, Tastatur, Räume)
js/mixer.js                   Soundboard-Lautstärke, Anbindung an die Mixer-Seite
js/mixer/controls.js          Drehregler, Fader, Pegel, Taster
js/mixer/console.js           Aufbau des Pults
js/mixer/link.js              Verbindung zu Bridge / Raum
bridge/soundboard_bridge.py   Skript für den PC (Tasten, MIDI, Voicemeeter)
```

## Auf GitHub veröffentlichen

1. Ordnerinhalt in ein GitHub-Repo hochladen.
2. Settings -> Pages -> Branch `main`, Ordner `/ (root)`.

## Bridge (am PC)

```
pip install websockets pynput rtmidi2 voicemeeter-api
python soundboard_bridge.py
```

Das Skript über den Button "Bridge" auf der Webseite herunterladen, damit die richtige Adresse
eingetragen wird. Für MIDI unter Windows loopMIDI installieren. Chrome/Edge fragen beim ersten
Verbinden nach dem Zugriff auf das lokale Netzwerk: Zulassen.

## Mixer

Am PC: mixer.html öffnen und auf "Mit Bridge verbinden" klicken. Am Handy/iPad: Raumcode eingeben
(der PC muss den Raum auf der Soundboard-Seite erstellt haben).
