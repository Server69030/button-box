# Soundboard-Bridge: drueckt PC-Tasten, sendet MIDI, steuert Voicemeeter
# pip install websockets pynput mido python-rtmidi voicemeeter-api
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

port = None
try:
    import mido
    names = mido.get_output_names()
    for n in names:
        if 'loop' in n.lower() or 'soundboard' in n.lower():
            port = mido.open_output(n); break
    if port is None:
        try: port = mido.open_output('Soundboard', virtual=True)
        except Exception: port = mido.open_output(names[0]) if names else None
    print('MIDI-Ausgang:', port.name if port else 'keiner')
except Exception as e:
    print('MIDI nicht verfuegbar:', e)

vm = None
try:
    import voicemeeterlib
    kind = sys.argv[1] if len(sys.argv) > 1 else 'banana'
    vm = voicemeeterlib.api(kind); vm.login()
    print('Voicemeeter verbunden:', kind)
except Exception as e:
    print('Voicemeeter nicht verfuegbar:', e)

clients = set()
async def handler(ws):
    clients.add(ws)
    try:
        async for raw in ws:
            m = json.loads(raw); t = m.get('t')
            if t == 'key': asyncio.create_task(press(m['code'], m.get('k', ''), m.get('hold', 60)))
            elif t == 'note' and port:
                port.send(mido.Message('note_on' if m['on'] else 'note_off', note=m['n'], velocity=100 if m['on'] else 0))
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
