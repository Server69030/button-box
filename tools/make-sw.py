#!/usr/bin/env python3
"""Erzeugt sw.js neu: trägt alle Dateien des Soundboards ein, damit es offline funktioniert.
Aufruf im Projektordner:  python tools/make-sw.py
(Nach dem Hinzufügen neuer Dateien einmal ausführen. Ohne das läuft alles weiter, nur die neue Datei fehlt dann offline.)"""
import os, re, hashlib, json
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXT = ('.html', '.css', '.js', '.png', '.webmanifest', '.svg', '.json')
SKIP = {'sw.js'}
files = []
for d, dirs, fs in os.walk(root):
    dirs[:] = [x for x in dirs if not x.startswith('.') and x not in ('tools', 'node_modules', 'tests')]
    for f in fs:
        rel = os.path.relpath(os.path.join(d, f), root).replace(os.sep, '/')
        if f.endswith(EXT) and rel not in SKIP:
            files.append(rel)
files.sort()
h = hashlib.sha1()
for f in files:
    h.update(f.encode()); h.update(open(os.path.join(root, f), 'rb').read())
version = h.hexdigest()[:10]
tpl = open(os.path.join(root, 'tools', 'sw.template.js'), encoding='utf-8').read()
out = tpl.replace('__VERSION__', version).replace('__FILES__', json.dumps(['./'] + files, indent=2))
open(os.path.join(root, 'sw.js'), 'w', encoding='utf-8').write(out)
print('sw.js erzeugt: %d Dateien, Version %s' % (len(files) + 1, version))
