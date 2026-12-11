const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');

test('Step 4(C): 3-layer UI (menu Quick Card + console Desktop Console + wardrobe + notes) exposes all controls cleanly', () => {
  const menuHtml = fs.readFileSync(path.join(root, 'src/renderer/menu.html'), 'utf8');
  const consoleHtml = fs.readFileSync(path.join(root, 'src/renderer/console.html'), 'utf8');
  const consoleJs = fs.readFileSync(path.join(root, 'src/renderer/console.js'), 'utf8');
  const wardrobeHtml = fs.readFileSync(path.join(root, 'src/renderer/wardrobe.html'), 'utf8');
  const notesHtml = fs.readFileSync(path.join(root, 'src/renderer/notes.html'), 'utf8');

  // Quick Popover Card essentials
  for (const id of ['btn-pet-picker', 'btn-open-wardrobe', 'btn-focus-cta', 'tile-snow', 'btn-open-notes', 'btn-open-console']) {
    assert.ok(menuHtml.includes(`id="${id}"`), `Missing Quick Card control #${id}`);
  }

  // Console: 6 scale ticks (50%-200%), 14 switches, pitch, mouse sounds, outline/materials, backup/admin
  for (const s of ['0.5', '0.75', '1', '1.25', '1.5', '2']) {
    assert.ok(consoleHtml.includes(`data-scale="${s}"`), `Missing scale tick ${s}`);
  }
  assert.match(consoleHtml, /id="scale-slider"[^>]*min="50"[^>]*max="200"/);
  for (const sw of ['mahjong', 'woodenfish', 'piano', 'meowKey']) {
    assert.ok(consoleHtml.includes(`data-key-switch="${sw}"`), `Missing switch button ${sw}`);
  }
  assert.ok(consoleHtml.includes('id="key-pitch-slider"'));
  assert.match(consoleJs, /bindSlider\('key-pitch', 'keyPitch', pitchLabel\)/);
  for (const ms of ['off', 'crisp', 'silent', 'paw', 'bubble', 'musicbox']) {
    assert.ok(consoleHtml.includes(`data-mouse-sound="${ms}"`), `Missing mouse sound ${ms}`);
  }
  for (const mat of ['matte', 'pudding', 'jelly']) {
    assert.ok(consoleHtml.includes(`data-mat="${mat}"`), `Missing keyboard material ${mat}`);
  }
  for (const id of ['btn-undo-prefs', 'btn-reset-all-prefs', 'btn-relaunch-admin', 'btn-export-backup', 'btn-import-backup']) {
    assert.ok(consoleHtml.includes(`id="${id}"`), `Missing button #${id} in console.html`);
    assert.ok(consoleJs.includes(`'${id}'`), `Button #${id} is not wired in console.js`);
  }

  // Wardrobe & Notes
  assert.ok(wardrobeHtml.includes('id="btn-tryon-toggle"'));
  assert.ok(wardrobeHtml.includes('id="wd-tryon-dock"'));
  assert.ok(notesHtml.includes('id="nt-input"'));
});
