const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  FULL_VIEWPORT,
  NUMPAD_VIEWPORT,
  CAT_VIEWPORT,
  viewportFor,
  petViewportFor,
  windowPointToScene,
  scenePointToWindow,
  sceneOriginFromWindow
} = require('../src/main/viewport.js');
const { visiblePeekWidth } = require('../src/main/edge-peek.js');

test('WebView zoom and fractional DPI preserve the complete crop and client hit coordinates', async () => {
  const { sceneViewportStyle } = await import('../src/renderer/geometry.js');
  const { InteractionController } = await import('../src/renderer/interaction/InteractionController.js');
  for (const viewport of [{x:90,y:60,width:240,height:230}, FULL_VIEWPORT, NUMPAD_VIEWPORT, CAT_VIEWPORT]) {
    const css = sceneViewportStyle(viewport, 420, 340);
    for (const dpi of [1,1.25,1.5,1.75,2]) for (const zoom of [0.9,1,1.2,1.5,2]) {
      const px = size => Math.round(size * 0.75 * 1.28 * dpi) / (dpi * zoom);
      const w = px(viewport.width), h = px(viewport.height);
      const rect = {
        width: parseFloat(css.width)*w/100, height: parseFloat(css.height)*h/100,
        left: parseFloat(css.left)*w/100, top: parseFloat(css.top)*h/100
      };
      const ctx = {canvas: {getBoundingClientRect: () => rect}};
      for (const [u,v] of [[0,0], [.337,.654], [1,1]]) {
        const p = InteractionController.prototype.point.call(ctx, {clientX:u*w, clientY:v*h});
        assert.ok(Math.abs(p.x - viewport.x - viewport.width*u) < 1e-8);
        assert.ok(Math.abs(p.y - viewport.y - viewport.height*v) < 1e-8);
      }
    }
  }
});

test('Electron reserves room for both directions of lift and the note popover', () => {
  for (const keyboard of [true, false]) {
    for (const showNoteFab of [true, false]) {
      const { x, y, width, height } = petViewportFor({ keyboard, showNoteFab });
      assert.ok(x <= 90 && x + width >= 330 && y <= 59 && y + height >= 286);
      if (showNoteFab) assert.ok(y === 0 && x <= 58 && x + width >= 414);
    }
  }
  const duo = petViewportFor({ keyboard: false, showNoteFab: false, companionEnabled: true });
  assert.ok(duo.x + duo.width >= 352);
});

test('single-cat and desk viewports trim empty margins while keeping numpad clearance', () => {
  assert.deepEqual(viewportFor(false), CAT_VIEWPORT);
  assert.deepEqual(viewportFor(true, false), FULL_VIEWPORT);
  assert.deepEqual(viewportFor(true, true), NUMPAD_VIEWPORT);
  assert.deepEqual(CAT_VIEWPORT, { x: 126, y: 38, width: 174, height: 228 });
  assert.deepEqual(FULL_VIEWPORT, { x: 10, y: 38, width: 400, height: 260 });
  assert.deepEqual(NUMPAD_VIEWPORT, { x: 10, y: 38, width: 400, height: 260 });
  assert.ok(CAT_VIEWPORT.x > FULL_VIEWPORT.x && CAT_VIEWPORT.x + CAT_VIEWPORT.width < FULL_VIEWPORT.x + FULL_VIEWPORT.width);
  assert.deepEqual(FULL_VIEWPORT, NUMPAD_VIEWPORT);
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
