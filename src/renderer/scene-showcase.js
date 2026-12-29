// Keep a complete revolution separate from the scene's user-controlled yaw.
// One gentle ease-in/out, independent of frame rate and of the task in progress.
export function showcase(wake) {
  let began = null;
  return {
    start() {
      if (began !== null) return;
      began = performance.now();
      wake();
    },
    get active() { return began !== null; },
    angle(ms) {
      if (began === null) return 0;
      const t = Math.max(0, (ms - began) / 2950);
      if (t >= 1) {
        began = null;
        return 0;
      }
      // The full turn is intentional even with reduced motion on. Remove idle
      // movement in the caller, as for a user-initiated drag to rotate.
      return 2 * Math.PI * t * t * (3 - 2 * t);
    }
  };
}
