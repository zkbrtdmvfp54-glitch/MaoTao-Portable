const SCENE_WIDTH = 420;
const SCENE_HEIGHT = 340;

// Tightened viewports trim excess transparent borders while keeping Maine Coon ear tufts,
// accessories, focus timer, and 65%/104% desk sets + mouse cleanly inside bounds.
const FULL_VIEWPORT = Object.freeze({ x: 90, y: 38, width: 240, height: 252 });
const NUMPAD_VIEWPORT = Object.freeze({ x: 12, y: 38, width: 396, height: 260 });
const CAT_VIEWPORT = Object.freeze({ x: 126, y: 38, width: 174, height: 228 });

function viewportFor(keyboardVisible, numpad = false) {
  if (!keyboardVisible) return CAT_VIEWPORT;
  return numpad ? NUMPAD_VIEWPORT : FULL_VIEWPORT;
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
  FULL_VIEWPORT,
  NUMPAD_VIEWPORT,
  CAT_VIEWPORT,
  viewportFor,
  windowPointToScene,
  scenePointToWindow,
  sceneOriginFromWindow
};
