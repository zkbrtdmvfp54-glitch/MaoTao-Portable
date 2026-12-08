export const GAME_WINDOW_WIDTH = 620;
export const GAME_WINDOW_HEIGHT = 403;
export const FULL_GAME_VIEWPORT = Object.freeze({
  x: 0,
  y: 0,
  width: GAME_WINDOW_WIDTH,
  height: GAME_WINDOW_HEIGHT
});
export const WOK_CAT_VIEWPORT = Object.freeze({ x: 204, y: 40, width: 212, height: 278 });

export function wokCatViewport(scale = 1) {
  const safeScale = Number.isFinite(scale) ? Math.max(0.55, Math.min(1.45, scale)) : 1;
  const width = Math.min(GAME_WINDOW_WIDTH, Math.round(WOK_CAT_VIEWPORT.width * safeScale));
  const height = Math.min(GAME_WINDOW_HEIGHT - 8, Math.round(WOK_CAT_VIEWPORT.height * safeScale));
  const centerX = WOK_CAT_VIEWPORT.x + WOK_CAT_VIEWPORT.width / 2;
  const centerY = WOK_CAT_VIEWPORT.y + WOK_CAT_VIEWPORT.height / 2;
  return {
    x: Math.max(0, Math.min(GAME_WINDOW_WIDTH - width, Math.round(centerX - width / 2))),
    y: Math.max(0, Math.min(GAME_WINDOW_HEIGHT - height, Math.round(centerY - height / 2))),
    width,
    height
  };
}

export function pizzaCatViewport(scale = 1) {
  const safeScale = Number.isFinite(scale) ? Math.max(0.55, Math.min(1.45, scale)) : 1;
  const width = Math.min(GAME_WINDOW_WIDTH, Math.round(210 * safeScale));
  const height = Math.min(GAME_WINDOW_HEIGHT - 8, Math.round(316 * safeScale));
  return {
    x: Math.round((GAME_WINDOW_WIDTH - width) / 2),
    y: Math.max(0, Math.min(GAME_WINDOW_HEIGHT - height, Math.round(164 - height / 2))),
    width,
    height
  };
}

export function pizzaEdgePeekViewport(side, scale = 1) {
  const safeScale = Number.isFinite(scale) ? Math.max(0.55, Math.min(1.45, scale)) : 1;
  const width = Math.max(40, Math.round(105 * safeScale));
  const height = Math.min(GAME_WINDOW_HEIGHT - 8, Math.round(236 * safeScale));
  const centerX = Math.round(GAME_WINDOW_WIDTH / 2);
  return {
    x: side === 'left' ? centerX : Math.max(0, centerX - width),
    y: Math.max(0, Math.min(GAME_WINDOW_HEIGHT - height, Math.round(120 - height / 2))),
    width,
    height
  };
}

function scaledSceneViewport(baseW, baseH, centerX, centerY, scale = 1) {
  const safeScale = Number.isFinite(scale) ? Math.max(0.55, Math.min(1.45, scale)) : 1;
  const width = Math.min(GAME_WINDOW_WIDTH, Math.max(220, Math.round(baseW * safeScale)));
  const height = Math.min(GAME_WINDOW_HEIGHT, Math.max(180, Math.round(baseH * safeScale)));
  return {
    x: Math.max(0, Math.min(GAME_WINDOW_WIDTH - width, Math.round(centerX - width / 2))),
    y: Math.max(0, Math.min(GAME_WINDOW_HEIGHT - height, Math.round(centerY - height / 2))),
    width,
    height
  };
}

export function wokSceneViewport(scale = 1) {
  return scaledSceneViewport(492, 352, 310, 206, scale);
}

export function pizzaSceneViewport(scale = 1) {
  return scaledSceneViewport(556, 330, 310, 196, scale);
}
