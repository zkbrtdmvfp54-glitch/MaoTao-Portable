const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const root = path.resolve(__dirname, '..');

test('T3-07: Rust main.rs registers all 6 global hotkeys (P/L/T/M/K/D)', () => {
  const mainRs = fs.readFileSync(path.join(root, 'src-tauri/src/main.rs'), 'utf8');
  for (const combo of ['Alt+Shift+P', 'Alt+Shift+L', 'Alt+Shift+T', 'Alt+Shift+M', 'Alt+Shift+K', 'Alt+Shift+D']) {
    assert.ok(mainRs.includes(`"${combo}"`), `Missing global shortcut registration ${combo}`);
  }
});

test('T3-11 & T3-12: SoundManager exposes 14 key switches, keyPitch, and 5 mouse sound profiles', async () => {
  const { KEY_SWITCH_PROFILES, MOUSE_SOUND_PROFILES, SoundManager } = await import(
    pathToFileURL(path.join(root, 'src/renderer/audio/SoundManager.js')).href
  );
  assert.equal(Object.keys(KEY_SWITCH_PROFILES).length, 14);
  for (const k of ['mahjong', 'woodenfish', 'piano', 'meowKey']) {
    assert.ok(KEY_SWITCH_PROFILES[k], `Missing key switch profile ${k}`);
  }
  assert.equal(Object.keys(MOUSE_SOUND_PROFILES).length, 6); // off + 5 profiles

  const sm = new SoundManager();
  sm.configure({ sound: true, keySound: true, keySwitch: 'mahjong', keyPitch: 0.15, mouseSound: 'paw', purrSound: false, volume: 0.6 });
  assert.equal(sm.keySwitch, 'mahjong');
  assert.equal(sm.keyPitch, 0.15);
  assert.equal(sm.mouseSound, 'paw');
  assert.equal(sm.purrEnabled, false);
});

test('T3-01 & T2-03: mirrorMouse flips horizontal head tilt and mouse tracking cleanly', async () => {
  const { PetStateMachine } = await import(pathToFileURL(path.join(root, 'src/renderer/pet/PetStateMachine.js')).href);
  const { Effects } = await import(pathToFileURL(path.join(root, 'src/renderer/pet/Effects.js')).href);
  const assets = {
    layers: { left: { anchor: [120, 220] }, right: { anchor: [240, 220] }, mouse: { anchor: [70, 287] }, keyboard: { box: [80, 240, 240, 60] } },
    states: { type_left: { duration: 0.1 }, type_right: { duration: 0.1 } },
    hotspots: { head: [166, 102] }
  };
  const sm = new PetStateMachine(assets, { mode: 'cat', keys: [], setMode() {}, pressKey() {}, update() {} }, { configure() {} }, new Effects(), () => {});
  sm.configure({ keyboard: true, mirrorMouse: false, sleepMinutes: 5, theme: 'cream', view: 'cat' });
  sm.cursor(350, 140, true);
  const normalTilt = sm.targetTilt;
  sm.configure({ keyboard: true, mirrorMouse: true, sleepMinutes: 5, theme: 'cream', view: 'cat' });
  sm.cursor(350, 140, true);
  assert.ok(normalTilt > 0 && sm.targetTilt < 0, 'mirrorMouse should invert targetTilt sign');
});
