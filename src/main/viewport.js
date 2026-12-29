const SCENE_WIDTH = 420;
const SCENE_HEIGHT = 340;

// Keyboard modes use the same crop and base scale as the standalone game windows.
const KEYBOARD_WINDOW_SCALE = 1.55;
const FULL_VIEWPORT = Object.freeze({ x: 10, y: 38, width: 400, height: 260 });
const NUMPAD_VIEWPORT = Object.freeze({ x: 10, y: 38, width: 400, height: 260 });
const CAT_VIEWPORT = Object.freeze({ x: 126, y: 38, width: 174, height: 228 });

function viewportFor(keyboardVisible, numpad = false) {
  if (!keyboardVisible) return CAT_VIEWPORT;
  return numpad ? NUMPAD_VIEWPORT : FULL_VIEWPORT;
}

// Electron uses a fixed crop throughout a drag. Include the complete swing
// of lifted headwear and the separate hit targets of the envelope popover.
function petViewportFor(prefs) {
  const base = viewportFor(prefs.keyboard, prefs.numpad);
  const notes = prefs.showNoteFab !== false;
  const x = Math.min(base.x, notes ? 52 : 90);
  const y = notes ? 0 : base.y;
  const right = notes ? SCENE_WIDTH : Math.max(base.x + base.width, prefs.companionEnabled ? 352 : 330);
  return { x, y, width: right - x, height: Math.max(base.y + base.height, 286) - y };
}

function windowPointToScene(point, bounds, viewport) {
  return {
    x: viewport.x + (point.x - bounds.x) * viewport.width / bounds.width,
    y: viewport.y + (point.y - bounds.y) * viewport.height / bounds.height
  };
}

function scenePointToWindow(point, bounds, viewport) {
  return {
    x: bounds.x + (point.x - viewport.x) * bounds.width / viewport.width,
    y: bounds.y + (point.y - viewport.y) * bounds.height / viewport.height
  };
}

function sceneOriginFromWindow(bounds, viewport) {
  const scale = bounds.width / viewport.width;
  return {
    x: Math.round(bounds.x - viewport.x * scale),
    y: Math.round(bounds.y - viewport.y * scale)
  };
}

module.exports = {
  SCENE_WIDTH,
  SCENE_HEIGHT,
  KEYBOARD_WINDOW_SCALE,
  FULL_VIEWPORT,
  NUMPAD_VIEWPORT,
  CAT_VIEWPORT,
  viewportFor,
  petViewportFor,
  windowPointToScene,
  scenePointToWindow,
  sceneOriginFromWindow
};
