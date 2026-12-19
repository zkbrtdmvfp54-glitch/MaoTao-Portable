const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const root = path.resolve(__dirname, '..');

test('T6-01 & T6-05 & T6-07: Rust backend wires single-instance menu wake, elevation, and backup/undo commands', () => {
  const mainRs = fs.readFileSync(path.join(root, 'src-tauri/src/main.rs'), 'utf8');
  assert.match(mainRs, /tauri_plugin_single_instance::init[\s\S]*toggle_menu_near/);
  for (const cmd of [
    'settings_undo',
    'settings_reset_key',
    'settings_reset_all',
    'settings_export_backup',
    'settings_import_backup',
    'system_is_elevated',
    'system_relaunch_as_admin'
  ]) {
    assert.ok(mainRs.includes(`fn ${cmd}(`), `missing Rust command fn ${cmd}`);
    assert.ok(mainRs.includes(`${cmd},`), `command ${cmd} not registered in generate_handler!`);
  }
  const settingsRs = fs.readFileSync(path.join(root, 'src-tauri/src/settings.rs'), 'utf8');
  assert.match(settingsRs, /with_extension\("json\.tmp"\)/);
  assert.match(settingsRs, /fs::rename\(&tmp,\s*&self\.file\)/);
  assert.match(settingsRs, /pub fn export_backup_json/);
  assert.match(settingsRs, /pub fn import_backup_json/);
});

test('T6-07: SettingsStore atomic persistence, undo snapshot, single/all reset, and backup export/import', () => {
  const { SettingsStore } = require(path.join(root, 'src/main/settings.js'));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'maotao-step1-'));
  try {
    const store = new SettingsStore(dir);
    store.set('position', { x: 120, y: 240 });
    store.set('volume', 0.35);
    assert.equal(store.prefs.volume, 0.35);

    // Undo restores previous value
    assert.equal(store.undo(), true);
    assert.equal(store.prefs.volume, 0.7);

    // Single-key reset
    store.set('keySwitch', 'blue');
    assert.equal(store.prefs.keySwitch, 'blue');
    assert.equal(store.resetKey('keySwitch'), true);
    assert.equal(store.prefs.keySwitch, 'brown');

    // Reset all preserves local window position
    store.set('sound', false);
    store.resetAll();
    assert.equal(store.prefs.sound, true);
    assert.deepEqual(store.prefs.position, { x: 120, y: 240 });

    // Export backup strips position and partitions config/stats/inventory/presets
    store.set('keySwitch', 'typewriter');
    store.earnFish(40);
    const raw = store.exportBackupJson();
    const parsed = JSON.parse(raw);
    assert.equal(parsed.schemaVersion, 1);
    assert.equal(parsed.config.position, null);
    assert.equal(parsed.config.keySwitch, 'typewriter');
    assert.ok(parsed.inventory.fish >= 55);

    // Import into a fresh store preserves the new machine's local position
    const dir2 = fs.mkdtempSync(path.join(os.tmpdir(), 'maotao-step1-restore-'));
    try {
      const store2 = new SettingsStore(dir2);
      store2.set('position', { x: 500, y: 600 });
      store2.importBackupJson(raw);
      assert.equal(store2.prefs.keySwitch, 'typewriter');
      assert.deepEqual(store2.prefs.position, { x: 500, y: 600 });
      assert.ok(fs.existsSync(path.join(dir2, 'preferences.json')));
    } finally {
      fs.rmSync(dir2, { recursive: true, force: true });
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('T6-06 & T6-09: PetEventBus emits all 6 standard lifecycle events and onSystemResume recovers cleanly', async () => {
  const { PetEventBus, PET_EVENTS } = await import(pathToFileURL(path.join(root, 'src/renderer/pet/PetEventBus.js')).href);
  const { PetStateMachine } = await import(pathToFileURL(path.join(root, 'src/renderer/pet/PetStateMachine.js')).href);
  const { Effects } = await import(pathToFileURL(path.join(root, 'src/renderer/pet/Effects.js')).href);

  const bus = new PetEventBus();
  const seen = new Set();
  for (const ev of Object.values(PET_EVENTS)) {
    bus.on(ev, () => seen.add(ev));
  }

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
  const sm = new PetStateMachine(assets, keyboard, sound, new Effects(), () => {});
  sm.setEventBus(bus);
  sm.configure({ keyboard: true, privacyMode: false, easterEggsEnabled: true, sleepMinutes: 5, focusMode: true, focusMinutes: 1, theme: 'cream', view: 'cat' });

  sm.key({ id: 'KeyA', cx: 120, cy: 260, uCenter: -0.5, row: 2, type: 'plain' }, 'A', true, { ctrl: false });
  sm.mouse(true, 'left');
  sm.pet(false, 'tap');
  sm.emitEvent('pet:combo', { level: 'frenzy', cps: 6.0 });
  sm.focusRemaining = 0.01;
  sm.typeEnergy = 0;
  sm.update(0.05, performance.now() + 15000);

  for (const ev of Object.values(PET_EVENTS)) {
    assert.ok(seen.has(ev), `Expected standard event ${ev} to be emitted`);
  }

  // Sleep/wake recovery clears transient frenzy/shake
  sm.frenzy = true;
  sm.shake = 1.0;
  sm.onSystemResume(performance.now() + 60000);
  assert.equal(sm.frenzy, false);
  assert.equal(sm.shake, 0);
});
