const { test } = require('node:test');
const assert = require('node:assert/strict');

const { FULL_GAME_VIEWPORT, WOK_CAT_VIEWPORT, GAME_WINDOW_WIDTH, GAME_WINDOW_HEIGHT, pizzaCatViewport } = require('../src/game-window-viewport.mjs');

test('cooking-cat stow viewport is centered, keeps the whole cat stage, and trims the game margins', () => {
  assert.deepEqual(FULL_GAME_VIEWPORT, { x: 0, y: 0, width: 620, height: 403 });
  assert.deepEqual(WOK_CAT_VIEWPORT, { x: 204, y: 40, width: 212, height: 278 });
  assert.equal(WOK_CAT_VIEWPORT.x + WOK_CAT_VIEWPORT.width / 2, GAME_WINDOW_WIDTH / 2);
  assert.ok(WOK_CAT_VIEWPORT.width < GAME_WINDOW_WIDTH / 2);
  assert.ok(WOK_CAT_VIEWPORT.height < GAME_WINDOW_HEIGHT);
});

test('pizza-cat stow viewport follows the selected cat size and stays inside the original scene', () => {
  const small = pizzaCatViewport(0.8);
  const normal = pizzaCatViewport(1);
  const large = pizzaCatViewport(1.25);
  for (const viewport of [small, normal, large, pizzaCatViewport(1.45)]) {
    assert.ok(viewport.x >= 0 && viewport.y >= 0);
    assert.ok(viewport.width > 0 && viewport.height > 0);
    assert.ok(viewport.x + viewport.width <= GAME_WINDOW_WIDTH);
    assert.ok(viewport.y + viewport.height <= GAME_WINDOW_HEIGHT);
    assert.ok(Math.abs(viewport.x + viewport.width / 2 - GAME_WINDOW_WIDTH / 2) <= 0.5);
  }
  assert.ok(small.width < normal.width && small.height < normal.height);
  assert.ok(large.width > normal.width && large.height > normal.height);
});
