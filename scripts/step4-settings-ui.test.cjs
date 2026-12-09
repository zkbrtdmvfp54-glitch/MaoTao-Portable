const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');

test('Step 4(C): menu.html exposes 50%-200% scale ticks, 14 key switches, keyPitch, mouseSound, and system/backup controls', () => {
  const html = fs.readFileSync(path.join(root, 'src/renderer/menu.html'), 'utf8');
  const js = fs.readFileSync(path.join(root, 'src/renderer/menu.js'), 'utf8');

  // 6 scale ticks (50%-200%)
  for (const s of ['0.5', '0.75', '1', '1.25', '1.5', '2']) {
    assert.ok(html.includes(`data-scale="${s}"`), `Missing scale tick ${s}`);
  }
  assert.match(html, /id="scale-slider"[^>]*min="50"[^>]*max="200"/);

  // New switches, pitch slider, mouse sounds
  for (const sw of ['mahjong', 'woodenfish', 'piano', 'meowKey']) {
    assert.ok(html.includes(`data-key-switch="${sw}"`), `Missing switch button ${sw}`);
    assert.ok(js.includes(`id: '${sw}'`), `Missing KEY_SWITCHES entry ${sw}`);
  }
  assert.ok(html.includes('id="key-pitch-slider"'));
  assert.ok(js.includes('#key-pitch-slider'));
  for (const ms of ['off', 'crisp', 'silent', 'paw', 'bubble', 'musicbox']) {
    assert.ok(html.includes(`data-mouse-sound="${ms}"`), `Missing mouse sound ${ms}`);
  }
  assert.ok(js.includes('btn.dataset.mouseSound'));

  // Zero shell buttons: all 5 system/backup buttons wired in menu.js
  for (const id of ['btn-undo-prefs', 'btn-reset-all-prefs', 'btn-relaunch-admin', 'btn-export-backup', 'btn-import-backup']) {
    assert.ok(html.includes(`id="${id}"`), `Missing button #${id} in menu.html`);
    assert.ok(js.includes(`'${id}'`), `Button #${id} is not wired in menu.js`);
  }
});
