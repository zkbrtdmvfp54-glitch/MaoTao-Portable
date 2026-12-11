const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const root = path.resolve(__dirname, '..');

test('M1: 7paws.js uses preserveDrawingBuffer:false, adaptive idle throttle, and matches docs/demo/7paws.js', () => {
  const desktop = fs.readFileSync(path.join(root, 'assets/pet/third-party/7paws/7paws.js'), 'utf8');
  const demo = fs.readFileSync(path.join(root, 'docs/demo/7paws.js'), 'utf8');
  assert.equal(desktop, demo, 'docs/demo/7paws.js must stay byte-for-byte identical');
  assert.match(desktop, /preserveDrawingBuffer:\s*false/);
  assert.match(desktop, /powerPreference:\s*'low-power'/);
  assert.match(desktop, /setIdleFpsThrottle\s*\(/);
  assert.match(desktop, /renderNow\s*\(/);
});

test('M2 & M3: PetStateMachine shortcut easter eggs respect cooldown and privacy redline', async () => {
  const { PetStateMachine } = await import(pathToFileURL(path.join(root, 'src/renderer/pet/PetStateMachine.js')).href);
  const { Effects } = await import(pathToFileURL(path.join(root, 'src/renderer/pet/Effects.js')).href);
  const { PetEventBus } = await import(pathToFileURL(path.join(root, 'src/renderer/pet/PetEventBus.js')).href);

  const assets = {
    layers: {
      left: { anchor: [120, 220] },
      right: { anchor: [240, 220] },
      mouse: { anchor: [70, 287] },
      keyboard: { box: [80, 240, 240, 60] }
    },
    states: { type_left: { duration: 0.1 }, type_right: { duration: 0.1 } },
    hotspots: { head: [166, 102] }
  };
  const keyboard = { mode: 'cat', keys: [], setMode() {}, pressKey() {}, update() {} };
  const chimes = [];
  const sound = {
    configure() {},
    playKeyClick() {},
    playMeow() {},
    playPurr() {},
    playMouseClick() {},
    playEasterChime(k) { chimes.push(k); }
  };
  const effects = new Effects();
  const bus = new PetEventBus();
  const events = [];
  bus.on('pet:shortcut', e => events.push(e.action));

  const sm = new PetStateMachine(assets, keyboard, sound, effects, () => {});
  sm.setEventBus(bus);
  sm.configure({ keyboard: true, privacyMode: false, easterEggsEnabled: true, sleepMinutes: 5, theme: 'cream', view: 'cat' });

  // Ctrl+S triggers save easter egg
  sm.key({ id: 'KeyS', cx: 140, cy: 260, uCenter: -0.3, row: 2, type: 'plain' }, 'S', true, { ctrl: true });
  assert.deepEqual(events, ['save']);
  assert.deepEqual(chimes, ['save']);

  // Cooldown prevents immediate repeat of Ctrl+S
  sm.key({ id: 'KeyS', cx: 140, cy: 260, uCenter: -0.3, row: 2, type: 'plain' }, 'S', true, { ctrl: true });
  assert.deepEqual(events, ['save']);

  // Privacy mode blocks Ctrl+C/V/S/Z easter eggs
  sm.configure({ keyboard: true, privacyMode: true, easterEggsEnabled: true, sleepMinutes: 5, theme: 'cream', view: 'cat' });
  sm.key({ id: 'KeyC', cx: 140, cy: 260, uCenter: -0.3, row: 2, type: 'plain' }, 'C', true, { ctrl: true });
  assert.deepEqual(events, ['save']);

  // Backspace burst (>= 4 presses) triggers sweat drops
  const bsKey = { id: 'Backspace', cx: 280, cy: 250, uCenter: 0.7, row: 1, type: 'accent' };
  for (let i = 0; i < 4; i++) sm.key(bsKey, '⌫', true, { ctrl: false });
  assert.ok(events.includes('backspace_burst'));
  assert.ok(effects.particles.some(p => p.type === 'sweat'));
});

test('M3: Effects object pools enforce hard limits and recycle released particles', async () => {
  const { Effects } = await import(pathToFileURL(path.join(root, 'src/renderer/pet/Effects.js')).href);
  const fx = new Effects();
  for (let i = 0; i < 120; i++) {
    fx.spawnParticle('stardust', 100, 100);
    fx.spawnKeyRipple(120, 250, 'plain');
    fx.spawnFloatingLetter('A', 120, 250, 'plain');
    fx.spawnMouseClick(80, 280, 'left');
  }
  assert.ok(fx.particles.length <= 64);
  assert.ok(fx.keyRipples.length <= 20);
  assert.ok(fx.floatingLetters.length <= 24);
  assert.ok(fx.mouseClicks.length <= 12);

  // Advance time to expire all effects and verify pool recycling
  fx.update(5.0, performance.now() + 5000);
  assert.equal(fx.particles.length, 0);
  assert.ok(fx._particlePool.length > 0);
  assert.ok(fx._ripplePool.length > 0);
  assert.ok(fx._letterPool.length > 0);
  assert.ok(fx._mousePool.length > 0);
});

test('M3: SoundManager caches noise buffers and caps max concurrent voices at 4', async () => {
  const { SoundManager } = await import(pathToFileURL(path.join(root, 'src/renderer/audio/SoundManager.js')).href);
  const sm = new SoundManager();
  let createdBuffers = 0;
  sm.ctx = {
    sampleRate: 44100,
    currentTime: 0,
    state: 'running',
    createBuffer(ch, len) {
      createdBuffers++;
      const data = new Float32Array(len);
      return { getChannelData: () => data };
    },
    createOscillator() {
      return { type: '', frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() { return this; }, start() {}, stop() {}, onended: null };
    },
    createGain() {
      return { gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() { return this; } };
    },
    createBufferSource() {
      return { buffer: null, connect() { return this; }, start() {} };
    },
    createBiquadFilter() {
      return { type: '', frequency: { setValueAtTime() {} }, Q: { setValueAtTime() {} }, connect() { return this; } };
    }
  };
  sm.output = { gain: { setTargetAtTime() {} }, connect() {} };
  sm.configure({ sound: true, keySound: true, keySwitch: 'brown', volume: 0.7 });

  // Call 6 times bypassing 36ms throttle without ending voices -> must cap at 4
  for (let i = 0; i < 6; i++) {
    sm.lastKey = -Infinity;
    sm.playKeyClick(0, 2, false);
  }
  assert.equal(sm.activeVoices, 4);
  assert.equal(createdBuffers, 1, 'noise buffer must be created once and cached per switch profile');
});

test('M4: SettingsStore defaults and persists easterEggsEnabled and idleFpsThrottle', () => {
  const { SettingsStore } = require(path.join(root, 'src/main/settings.js'));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'maotao-parity-'));
  const store = new SettingsStore(dir);
  assert.equal(store.prefs.easterEggsEnabled, true);
  assert.equal(store.prefs.idleFpsThrottle, true);
  store.set('easterEggsEnabled', false);
  store.set('idleFpsThrottle', false);
  assert.equal(store.prefs.easterEggsEnabled, false);
  assert.equal(store.prefs.idleFpsThrottle, false);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('Polish: heavy Enter slam triggers damped micro-shake and high CPS enters frenzy with COMBO badge', async () => {
  const { PetStateMachine } = await import(pathToFileURL(path.join(root, 'src/renderer/pet/PetStateMachine.js')).href);
  const { Effects } = await import(pathToFileURL(path.join(root, 'src/renderer/pet/Effects.js')).href);
  const { PetEventBus } = await import(pathToFileURL(path.join(root, 'src/renderer/pet/PetEventBus.js')).href);

  const assets = {
    layers: {
      left: { anchor: [120, 220] },
      right: { anchor: [240, 220] },
      mouse: { anchor: [70, 287] },
      keyboard: { box: [80, 240, 240, 60] }
    },
    states: { type_left: { duration: 0.1 }, type_right: { duration: 0.1 } },
    hotspots: { head: [166, 102] }
  };
  const keyboard = { mode: 'cat', keys: [], setMode() {}, pressKey() {}, update() {} };
  const sound = { configure() {}, playKeyClick() {}, playMeow() {}, playPurr() {}, playMouseClick() {}, playEasterChime() {} };
  const effects = new Effects();
  const bus = new PetEventBus();
  const combos = [];
  bus.on('pet:combo', e => combos.push(e));

  const sm = new PetStateMachine(assets, keyboard, sound, effects, () => {});
  sm.setEventBus(bus);
  sm.configure({ keyboard: true, privacyMode: false, easterEggsEnabled: true, sleepMinutes: 5, theme: 'cream', view: 'cat' });

  // Double Enter triggers heavy slam micro-shake
  const enterKey = { id: 'Enter', cx: 280, cy: 260, uCenter: 0.8, row: 2, type: 'accent' };
  sm.key(enterKey, '⏎', true, { ctrl: false });
  sm.key(enterKey, '⏎', true, { ctrl: false });
  assert.equal(sm.shake, 1.0);
  sm.update(0.1, performance.now() + 100);
  assert.ok(sm.shake < 0.1, 'micro-shake should decay quickly within ~100ms');

  // High CPS (>= 5.5 keys/s => >= 11 keys in 2s window) enters frenzy after 300ms debounce
  const k = { id: 'KeyA', cx: 120, cy: 260, uCenter: -0.5, row: 2, type: 'plain' };
  const t0 = performance.now();
  for (let i = 0; i < 12; i++) sm.key(k, 'A', true, { ctrl: false });
  sm.update(0.05, t0 + 50);
  sm.update(0.05, t0 + 400);
  assert.equal(sm.frenzy, true);
  assert.equal(combos.length, 1);
  assert.ok(effects.particles.some(p => p.type === 'badge' && p.text === 'COMBO!'));
});
