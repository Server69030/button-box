# Soundboard-Bridge: drueckt PC-Tasten, sendet MIDI, steuert Voicemeeter
# pip install websockets pynput rtmidi2 voicemeeter-api
# Start: python soundboard_bridge.py [banana|potato|basic]
import asyncio, json, math, re, sys
import websockets
BRIDGE_VERSION = '2026-12-14-a'
print('Soundboard-Bridge', BRIDGE_VERSION)
from pynput.keyboard import Controller, Key

ORIGINS = ['__ORIGIN__']  # wird beim Download von der Webseite automatisch eingesetzt
if ORIGINS == ['__' + 'ORIGIN__']:
    # Skript wurde nicht über den Download-Button der Webseite geholt: Adresse der Seite einmal abfragen und merken
    import os
    from urllib.parse import urlparse
    cfg = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bridge_origin.txt')
    saved = open(cfg, encoding='utf-8').read().strip() if os.path.exists(cfg) else ''
    if not saved:
        saved = input('Adresse deiner Soundboard-Seite (z. B. https://name.github.io): ').strip()
        open(cfg, 'w', encoding='utf-8').write(saved)
    ORIGINS = []
    for a in saved.replace(';', ',').split(','):
        a = a.strip()
        if a:
            u = urlparse(a if '://' in a else 'https://' + a)
            ORIGINS.append(('%s://%s' % (u.scheme, u.netloc)).lower())
kb = Controller()
SPECIAL = {'Enter': Key.enter, 'NumpadEnter': Key.enter, 'Space': Key.space, 'Tab': Key.tab,
           'Escape': Key.esc, 'Backspace': Key.backspace, 'ArrowUp': Key.up, 'ArrowDown': Key.down,
           'ArrowLeft': Key.left, 'ArrowRight': Key.right, 'ShiftLeft': Key.shift_l, 'ShiftRight': Key.shift_r,
           'ControlLeft': Key.ctrl_l, 'ControlRight': Key.ctrl_r, 'AltLeft': Key.alt_l, 'AltRight': Key.alt_gr,
           'MetaLeft': Key.cmd, 'CapsLock': Key.caps_lock}
for i in range(1, 13):
    SPECIAL['F%d' % i] = getattr(Key, 'f%d' % i)
# Medientasten des Betriebssystems (wirken auf den Player, der zuletzt Medien abgespielt hat)
MEDIA = {'play_pause': 'media_play_pause', 'next': 'media_next', 'prev': 'media_previous',
         'vol_up': 'media_volume_up', 'vol_down': 'media_volume_down', 'mute': 'media_volume_mute'}

def media_key(name):
    attr = MEDIA.get(name)
    k = getattr(Key, attr, None) if attr else None   # nicht jede Plattform kennt jede Taste
    if k is not None: kb.tap(k)

NUMOPS = {'NumpadAdd': '+', 'NumpadSubtract': '-', 'NumpadMultiply': '*', 'NumpadDivide': '/', 'NumpadDecimal': ','}

def resolve(code, ch):
    if code in SPECIAL: return SPECIAL[code]
    if code in NUMOPS: return NUMOPS[code]
    if code.startswith('Numpad') and code[6:].isdigit(): return code[6:]
    return ch.lower() if ch and len(ch) == 1 else None

async def press(code, ch, hold):
    k = resolve(code, ch)
    if k is None: return
    kb.press(k)
    await asyncio.sleep(hold / 1000)
    kb.release(k)

# Gehaltene Tasten (Button gedrückt halten / umschalten): Taste -> (pynput-Taste, Verbindung)
held = {}

def key_down(ws, code, ch):
    k = resolve(code, ch)
    if k is None or code in held: return
    held[code] = (k, ws)
    kb.press(k)

def key_up(code):
    h = held.pop(code, None)
    if h: kb.release(h[0])

def release_all(ws=None):
    """Alle gehaltenen Tasten loslassen (ws=None: wirklich alle, sonst nur die einer Verbindung)."""
    for code in [c for c, (k, w) in held.items() if ws is None or w is ws]:
        key_up(code)

midi = None
def send_note(n, on):
    if not midi: return
    if on: midi.send_noteon(0, n, 100)
    else: midi.send_noteoff(0, n)

def send_cc(n, v, ch=1):
    """MIDI Control Change (für Regler im Soundboard)."""
    if not midi: return
    try: midi.send_cc(max(1, min(16, int(ch))) - 1, max(0, min(127, int(n))), max(0, min(127, int(v))))
    except Exception as e: print('MIDI-CC nicht gesendet:', e)

try:
    import rtmidi2
    names = rtmidi2.get_out_ports()
    idx = next((i for i, n in enumerate(names) if 'loop' in n.lower() or 'soundboard' in n.lower()), None)
    midi = rtmidi2.MidiOut()
    if idx is not None:
        midi.open_port(idx); print('MIDI-Ausgang:', names[idx])
    else:
        try:
            midi.open_virtual_port('Soundboard'); print('MIDI-Ausgang: virtueller Port "Soundboard"')
        except Exception:
            if names: midi.open_port(0); print('MIDI-Ausgang:', names[0])
            else: midi = None; print('Kein MIDI-Port gefunden (unter Windows loopMIDI installieren)')
except Exception as e:
    midi = None
    print('MIDI nicht verfuegbar:', e)

VMKIND = None
vm = None
KINDS = ('basic', 'banana', 'potato')

def kind_from_lib(v):
    k = str(v.type).lower()
    return next((n for n in KINDS if n in k), None)

def kind_from_dll():
    """Fragt die Voicemeeter-DLL direkt (1 = Basic, 2 = Banana, 3 = Potato)."""
    import ctypes, os, winreg
    key = winreg.OpenKey(winreg.HKEY_LOCAL_MACHINE, r'SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\VB:Voicemeeter {17359A74-1236-5467}')
    folder = os.path.dirname(winreg.QueryValueEx(key, 'UninstallString')[0])
    dll = ctypes.CDLL(os.path.join(folder, 'VoicemeeterRemote64.dll'))
    t = ctypes.c_long()
    dll.VBVMR_GetVoicemeeterType(ctypes.byref(t))
    return {1: 'basic', 2: 'banana', 3: 'potato'}.get(t.value)

def kind_from_probe(v):
    """Notlösung: prüfen, wie viele Strips es gibt."""
    for idx, name in ((7, 'potato'), (4, 'banana')):
        try: v.get('Strip[%d].Gain' % idx); return name
        except Exception: pass
    return 'basic'

def real_kind(v):
    for name, fn in (('API', kind_from_lib), ('DLL', lambda x: kind_from_dll()), ('Test', kind_from_probe)):
        try:
            k = fn(v)
            if k: return k, name
        except Exception as e:
            print('  Versionserkennung per', name, 'nicht möglich:', e)
    return None, None

try:
    import voicemeeterlib
    arg = sys.argv[1].lower() if len(sys.argv) > 1 else ''
    kinds = [arg] if arg in KINDS else ['potato', 'banana', 'basic']
    err = None
    for kind in kinds:
        try:
            v = voicemeeterlib.api(kind); v.login()
            real, how = real_kind(v)
            print('Voicemeeter-Version laut Programm:', real or 'unbekannt', '(erkannt über %s)' % how if how else '')
            if real and real != kind and arg not in KINDS:       # läuft eine andere Version als angenommen -> passend neu verbinden
                try: v.logout()
                except Exception: pass
                v = voicemeeterlib.api(real); v.login(); kind = real
            vm, VMKIND = v, kind
            print('Voicemeeter verbunden als:', kind)
            if real is None: print('Hinweis: Version nicht erkennbar. Bridge mit Version starten, z. B.: python soundboard_bridge.py potato')
            break
        except Exception as e:
            vm = None; err = e
    if vm is None: print('Voicemeeter nicht verfuegbar:', err)
except Exception as e:
    print('Voicemeeter nicht verfuegbar:', e)

# ---- Voicemeeter: Parameter setzen, lesen, Pegel ----
BOOLS = {'mute', 'solo', 'mono', 'A1', 'A2', 'A3', 'A4', 'A5', 'B1', 'B2', 'B3'}
STRIP_P = BOOLS | {'gain', 'pan_x', 'pan_y', 'comp', 'gate', 'denoiser', 'eqgain1', 'eqgain2', 'eqgain3'}
BUS_P = {'gain', 'mute', 'mono'}
RAW = {'gain': 'Gain', 'mute': 'Mute', 'solo': 'Solo', 'mono': 'Mono', 'pan_x': 'Pan_x', 'pan_y': 'Pan_y', 'comp': 'Comp',
       'gate': 'Gate', 'denoiser': 'Denoiser', 'eqgain1': 'EQGain1', 'eqgain2': 'EQGain2', 'eqgain3': 'EQGain3'}
PRM = re.compile(r'^([sb])(\d)\.(\w+)$')
last = {}      # zuletzt bekannte Voicemeeter-Werte
fails = {}
timers = {}

def rawname(k, i, prop):
    return '%s[%d].%s' % ('Strip' if k == 's' else 'Bus', i, RAW.get(prop, prop))

def getv(k, i, prop):
    try:
        return vm.get(rawname(k, i, prop))                 # Remote-API-Name, gilt für alle Strips (auch virtuelle)
    except Exception:
        obj = (vm.strip if k == 's' else vm.bus)[i]
        v = getattr(obj, prop)
        return v.knob if hasattr(v, 'knob') else v

def setv(k, i, prop, v):
    try:
        vm.set(rawname(k, i, prop), v)
    except Exception:
        obj = (vm.strip if k == 's' else vm.bus)[i]
        try: setattr(obj, prop, v)
        except Exception: getattr(obj, prop).knob = v

def norm(prop, v):
    return int(bool(float(v))) if prop in BOOLS else round(float(v), 2)

def parse(p):
    m = PRM.match(p or '')
    if not m: return None
    k, i, prop = m.group(1), int(m.group(2)), m.group(3)
    return (k, i, prop) if prop in (STRIP_P if k == 's' else BUS_P) else None

def apply(p, v):
    t = parse(p)
    if not t or not vm: return False
    k, i, prop = t
    try:
        setv(k, i, prop, (1 if float(v) else 0) if prop in BOOLS else float(v))
        last[p] = norm(prop, v)
        schedule_verify(p)
        return True
    except Exception as e:
        print('Parameter nicht gesetzt:', p, e); return False

def schedule_verify(p):
    """Kurz nach der letzten Änderung den echten Wert aus Voicemeeter lesen und an ALLE melden."""
    h = timers.pop(p, None)
    if h: h.cancel()
    timers[p] = asyncio.get_running_loop().call_later(0.3, verify, p)

def verify(p):
    timers.pop(p, None)
    t = parse(p)
    if not t or not vm: return
    try: v = norm(t[2], getv(*t))
    except Exception: return
    last[p] = v
    websockets.broadcast(clients, json.dumps({'t': 'set', 'p': p, 'v': v}))

def read_all():
    out = {}
    for k, objs, props in (('s', vm.strip, STRIP_P), ('b', vm.bus, BUS_P)):
        for i in range(min(len(objs), 8)):
            for prop in props:
                if fails.get((k, prop), 0) > 3: continue      # von dieser Version nicht unterstützt
                try: out['%s%d.%s' % (k, i, prop)] = norm(prop, getv(k, i, prop))
                except Exception: fails[(k, prop)] = fails.get((k, prop), 0) + 1
    return out

def sync(full=False):
    changed = {}
    for p, v in read_all().items():
        if full or last.get(p) != v: changed[p] = v
        last[p] = v
    if changed and clients:
        websockets.broadcast(clients, json.dumps({'t': 'sets', 'd': changed}))

# Pegel: Hardware-Strips haben 2 Kanäle, virtuelle Strips 8, Busse 8 (Reihenfolge laut Voicemeeter Remote API)
PHYS = {'basic': 2, 'banana': 3, 'potato': 5}
warned = set()

def to_db(x):
    if x < 0: return x                       # schon in dB
    if x == 0: return -200.0
    return 20 * math.log10(x) if x <= 8 else x   # linearer Wert -> dB

def raw_level(mode, start, n):
    return max(to_db(vm.get_level(mode, c)) for c in range(start, start + n))

def strip_level(i):
    """Pegel hinter Fader und Mute – so zeigt ihn auch Voicemeeter selbst."""
    best = -200.0
    lv = vm.strip[i].levels
    for name in ('postmute', 'postfader'):
        try: best = max(best, max(getattr(lv, name))); break
        except Exception: pass
    try:
        n = PHYS.get(VMKIND, 5)
        start, cnt = (i * 2, 2) if i < n else (n * 2 + (i - n) * 8, 8)
        best = max(best, raw_level(2, start, cnt))
    except Exception as e:
        if ('s', i) not in warned: warned.add(('s', i)); print('Pegel Strip', i, 'nicht lesbar:', e)
    return best

def bus_level(i):
    best = -200.0
    try: best = max(best, max(vm.bus[i].levels.all))
    except Exception: pass
    try: best = max(best, raw_level(3, i * 8, 8))
    except Exception as e:
        if ('b', i) not in warned: warned.add(('b', i)); print('Pegel Bus', i, 'nicht lesbar:', e)
    return best

def levels():
    return {'t': 'lv', 's': [strip_level(i) for i in range(min(len(vm.strip), 8))],
            'b': [bus_level(i) for i in range(min(len(vm.bus), 8))]}

clients = set()
async def handler(ws):
    clients.add(ws)
    try:
        await ws.send(json.dumps({'t': 'caps', 'v': BRIDGE_VERSION, 'media': True, 'cc': True}))   # sagt der Seite, was diese Bridge kann
        if VMKIND: await ws.send(json.dumps({'t': 'kind', 'v': VMKIND}))
        if vm:
            if last: await ws.send(json.dumps({'t': 'sets', 'd': dict(last)}))
            else: sync()
        async for raw in ws:
            m = json.loads(raw); t = m.get('t')
            if t == 'key': asyncio.create_task(press(m['code'], m.get('k', ''), m.get('hold', 60)))
            elif t == 'kd': key_down(ws, m['code'], m.get('k', ''))
            elif t == 'ku': key_up(m['code'])
            elif t == 'ka': release_all()
            elif t == 'media': media_key(m.get('a'))
            elif t == 'note': send_note(m['n'], m['on'])
            elif t == 'cc': send_cc(m.get('n', 0), m.get('v', 0), m.get('ch', 1))
            elif t == 'set' and apply(m.get('p'), m.get('v')):
                websockets.broadcast(clients - {ws}, json.dumps({'t': 'set', 'p': m['p'], 'v': m['v']}))
    finally:
        release_all(ws)          # bricht die Verbindung ab, bleibt keine Taste haengen
        clients.discard(ws)

async def poll():
    n = 0
    while True:
        await asyncio.sleep(0.1)
        n += 1
        if not vm or not clients: continue
        websockets.broadcast(clients, json.dumps(levels()))
        try: dirty = bool(vm.pdirty)                  # Voicemeeter meldet, dass sich Werte geändert haben
        except Exception: dirty = n % 3 == 0
        if dirty or n % 30 == 0: sync(full=(n % 30 == 0))

async def main():
    asyncio.create_task(poll())
    async with websockets.serve(handler, 'localhost', 8765, origins=ORIGINS):
        print('Bridge laeuft auf ws://localhost:8765 - erlaubt:', ORIGINS)
        await asyncio.Future()

try:
    asyncio.run(main())
finally:
    release_all()
