export const GAME_WINDOW_WIDTH = 620;
export const GAME_WINDOW_HEIGHT = 403;
export const FULL_GAME_VIEWPORT = Object.freeze({
  x: 0,
  y: 0,
  width: GAME_WINDOW_WIDTH,
  height: GAME_WINDOW_HEIGHT
});
export const WOK_CAT_VIEWPORT = Object.freeze({ x: 204, y: 40, width: 212, height: 278 });

export function pizzaCatViewport(scale = 1) {
  const safeScale = Number.isFinite(scale) ? Math.max(0.55, Math.min(1.45, scale)) : 1;
  const width = Math.min(GAME_WINDOW_WIDTH, Math.round(250 * safeScale));
  const height = Math.min(GAME_WINDOW_HEIGHT - 8, Math.round(240 * safeScale));
  return {
    x: Math.round((GAME_WINDOW_WIDTH - width) / 2),
    y: Math.max(0, Math.min(GAME_WINDOW_HEIGHT - height, Math.round(118 - height / 2))),
    width,
    height
  };
}
