const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');

test('prepare scripts bundle all required web assets without missing relative imports', () => {
  for (const script of ['scripts/prepare-web.cjs', 'scripts/prepare-wok-web.cjs', 'scripts/prepare-pizza-web.cjs']) {
    execFileSync(process.execPath, [path.join(ROOT, script)], { cwd: ROOT, stdio: 'pipe' });
  }

  for (const rel of [
    'dist-web/src/desktop-wardrobe.js',
    'dist-web/src/ui-tokens.css',
    'dist-web/src/renderer/studio-preview.html',
    'dist-web/src/renderer/studio-preview.js',
    'dist-web/src/renderer/tauri-bridge.js',
    'dist-web/src/wok/cat-hoods.js',
    'dist-wok-web/src/shared-wardrobe-trial.mjs',
    'dist-wok-web/src/game-window-viewport.mjs',
    'dist-pizza-web/src/pizza/index.html',
    'dist-pizza-web/src/pizza/menu.html'
  ]) {
    assert.equal(fs.existsSync(path.join(ROOT, rel)), true, `Missing bundled file: ${rel}`);
  }
});

test('wokSceneViewport and pizzaSceneViewport tighten bounds and track scale 55%-145%', async () => {
  const { GAME_WINDOW_WIDTH, GAME_WINDOW_HEIGHT, wokSceneViewport, pizzaSceneViewport } = await import('../src/game-window-viewport.mjs');
  for (const fn of [wokSceneViewport, pizzaSceneViewport]) {
    const small = fn(0.55);
    const norm = fn(1.0);
    const large = fn(1.45);
    assert.ok(norm.width < GAME_WINDOW_WIDTH && norm.height < GAME_WINDOW_HEIGHT, 'normal viewport trims margins');
    assert.ok(small.width < norm.width && small.height < norm.height, '55% viewport is tighter than 100%');
    assert.ok(large.width <= GAME_WINDOW_WIDTH && large.height <= GAME_WINDOW_HEIGHT, '145% stays within window bounds');
    assert.ok(small.x >= 0 && small.y >= 0 && norm.x >= 0 && norm.y >= 0);
  }
});

test('wardrobe try-on previews without charging, rejects insufficient coins, and strips transient state on save', async () => {
  const {
    selectWardrobeItem,
    confirmWardrobeTrial,
    stripTransientTrial,
    attachTransientTrial,
    extractTransientTrial
  } = await import('../src/shared-wardrobe-trial.mjs');

  const item = { id: 'xmas_star', name: '圣诞星帽子', cost: 35 };
  const trialSel = selectWardrobeItem({ item, group: 'hats', slot: 'hat', owned: false });
  assert.equal(trialSel.mode, 'trial');
  assert.equal(trialSel.trial.id, 'xmas_star');

  const poor = confirmWardrobeTrial({ trial: trialSel.trial, coins: 10, unlockedList: ['none'] });
  assert.equal(poor.ok, false);
  assert.equal(poor.reason, 'insufficient_coins');

  const rich = confirmWardrobeTrial({ trial: trialSel.trial, coins: 50, unlockedList: ['none'] });
  assert.equal(rich.ok, true);
  assert.equal(rich.coins, 15);
  assert.deepEqual(rich.unlocked, ['none', 'xmas_star']);

  const synced = attachTransientTrial({ coins: 50, coat: 'solidblack' }, trialSel.trial);
  assert.equal(extractTransientTrial(synced)?.id, 'xmas_star');
  const persisted = stripTransientTrial(synced);
  assert.equal('_trial' in persisted, false);
});
