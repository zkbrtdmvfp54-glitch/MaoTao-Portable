const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  FULL_VIEWPORT,
  NUMPAD_VIEWPORT,
  CAT_VIEWPORT,
  viewportFor,
  windowPointToScene,
  scenePointToWindow,
  sceneOriginFromWindow
} = require('../src/main/viewport.js');
const { visiblePeekWidth } = require('../src/main/edge-peek.js');

test('single-cat and desk viewports trim empty margins while keeping numpad clearance', () => {
  assert.deepEqual(viewportFor(false), CAT_VIEWPORT);
  assert.deepEqual(viewportFor(true, false), FULL_VIEWPORT);
  assert.deepEqual(viewportFor(true, true), NUMPAD_VIEWPORT);
  assert.deepEqual(CAT_VIEWPORT, { x: 126, y: 38, width: 174, height: 228 });
  assert.deepEqual(FULL_VIEWPORT, { x: 90, y: 38, width: 240, height: 252 });
  assert.deepEqual(NUMPAD_VIEWPORT, { x: 12, y: 38, width: 396, height: 260 });
  assert.ok(CAT_VIEWPORT.x > FULL_VIEWPORT.x && CAT_VIEWPORT.x + CAT_VIEWPORT.width < FULL_VIEWPORT.x + FULL_VIEWPORT.width);
  assert.ok(FULL_VIEWPORT.x > NUMPAD_VIEWPORT.x && FULL_VIEWPORT.width < NUMPAD_VIEWPORT.width);
});

test('compact-window pointer coordinates map back to the full scene in both directions', () => {
  const viewport = CAT_VIEWPORT;
  const bounds = { x: 1000, y: 400, width: 174 * 1.25, height: 228 * 1.25 };
  const scenePoint = { x: 213, y: 152 };
  const windowPoint = scenePointToWindow(scenePoint, bounds, viewport);
  assert.deepEqual(windowPoint, { x: 1000 + (213 - 126) * 1.25, y: 400 + (152 - 38) * 1.25 });
  const mapped = windowPointToScene(windowPoint, bounds, viewport);
  assert.ok(Math.abs(mapped.x - scenePoint.x) < 1e-9);
  assert.ok(Math.abs(mapped.y - scenePoint.y) < 1e-9);
});

test('switching between compact, 65%, and 104% views preserves the original scene position', () => {
  const origin = { x: 500, y: 240 };
  const fullBounds = { x: origin.x + FULL_VIEWPORT.x, y: origin.y + FULL_VIEWPORT.y, width: FULL_VIEWPORT.width, height: FULL_VIEWPORT.height };
  const numpadBounds = { x: origin.x + NUMPAD_VIEWPORT.x, y: origin.y + NUMPAD_VIEWPORT.y, width: NUMPAD_VIEWPORT.width, height: NUMPAD_VIEWPORT.height };
  const compactBounds = { x: origin.x + CAT_VIEWPORT.x, y: origin.y + CAT_VIEWPORT.y, width: CAT_VIEWPORT.width, height: CAT_VIEWPORT.height };
  assert.deepEqual(sceneOriginFromWindow(fullBounds, FULL_VIEWPORT), origin);
  assert.deepEqual(sceneOriginFromWindow(numpadBounds, NUMPAD_VIEWPORT), origin);
  assert.deepEqual(sceneOriginFromWindow(compactBounds, CAT_VIEWPORT), origin);
});

test('compact edge tuck exposes the clipped cat area on either side', () => {
  const bounds = { x: 0, y: 0, width: CAT_VIEWPORT.width, height: CAT_VIEWPORT.height };
  assert.equal(visiblePeekWidth(bounds, 216 - CAT_VIEWPORT.x, CAT_VIEWPORT.width), 90);
});
