# Soundboard-Bridge: drueckt PC-Tasten, sendet MIDI, steuert Voicemeeter
# pip install websockets pynput rtmidi2 voicemeeter-api
# Start: python soundboard_bridge.py [banana|potato|basic]
import asyncio, json, sys
import websockets
from pynput.keyboard import Controller, Key

ORIGINS = ['__ORIGIN__']  # wird beim Download von der Webseite automatisch eingesetzt
kb = Controller()
SPECIAL = {'Enter': Key.enter, 'NumpadEnter': Key.enter, 'Space': Key.space, 'Tab': Key.tab,
           'Escape': Key.esc, 'Backspace': Key.backspace, 'ArrowUp': Key.up, 'ArrowDown': Key.down,
           'ArrowLeft': Key.left, 'ArrowRight': Key.right, 'ShiftLeft': Key.shift_l, 'ShiftRight': Key.shift_r,
           'ControlLeft': Key.ctrl_l, 'ControlRight': Key.ctrl_r, 'AltLeft': Key.alt_l, 'AltRight': Key.alt_gr,
           'MetaLeft': Key.cmd, 'CapsLock': Key.caps_lock}
for i in range(1, 13):
    SPECIAL['F%d' % i] = getattr(Key, 'f%d' % i)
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

midi = None
def send_note(n, on):
    if not midi: return
    if on: midi.send_noteon(0, n, 100)
    else: midi.send_noteoff(0, n)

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

vm = None
try:
    import voicemeeterlib
    arg = sys.argv[1].lower() if len(sys.argv) > 1 else ''
    kinds = [arg] if arg in ('basic', 'banana', 'potato') else ['banana', 'potato', 'basic']
    err = None
    for kind in kinds:
        try:
            vm = voicemeeterlib.api(kind); vm.login()
            print('Voicemeeter verbunden:', kind); break
        except Exception as e:
            vm = None; err = e
    if vm is None: print('Voicemeeter nicht verfuegbar:', err)
except Exception as e:
    print('Voicemeeter nicht verfuegbar:', e)

clients = set()
async def handler(ws):
    clients.add(ws)
    try:
        async for raw in ws:
            m = json.loads(raw); t = m.get('t')
            if t == 'key': asyncio.create_task(press(m['code'], m.get('k', ''), m.get('hold', 60)))
            elif t == 'note': send_note(m['n'], m['on'])
            elif t == 'gain' and vm: vm.strip[m['strip']].gain = m['db']
    finally:
        clients.discard(ws)

async def poll():
    last = {}
    while True:
        await asyncio.sleep(0.25)
        if not vm or not clients: continue
        for i in range(5):
            try: g = round(vm.strip[i].gain, 1)
            except Exception: continue
            if last.get(i) != g:
                last[i] = g
                websockets.broadcast(clients, json.dumps({'t': 'gain', 'strip': i, 'db': g}))

async def main():
    asyncio.create_task(poll())
    async with websockets.serve(handler, 'localhost', 8765, origins=ORIGINS):
        print('Bridge laeuft auf ws://localhost:8765 - erlaubt:', ORIGINS)
        await asyncio.Future()

asyncio.run(main())
