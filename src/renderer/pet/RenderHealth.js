// A WebGL context may exist even if the driver silently paints transparent
// frames. Probe a small surface at boot only. Runtime checks reuse accounting
// from the live frame loop and do not read pixels on every frame.
export function surface(width, height) {
  if (typeof OffscreenCanvas === 'function') {
    try {
      const canvas = new OffscreenCanvas(width, height);
      if (canvas.getContext('2d', { willReadFrequently: true })) return canvas;
    } catch { /* Older WebKit / blocked offscreen surfaces */ }
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export function hasPaint(pixels) {
  let visible = 0;
  // A broken GPU may return a solid black surface as well as transparent black.
  let light = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 80) continue;
    visible++;
    if (Math.max(pixels[i], pixels[i + 1], pixels[i + 2]) > 38) light++;
  }
  return visible >= pixels.length / 400 && light >= 3;
}

export function hasCatFrame(model) {
  const sample = surface(84, 68);
  const ctx = sample.getContext('2d', {willReadFrequently:true});
  model.renderNow();
  ctx.drawImage(model.canvas, 0, 0, 84, 68);
  return hasPaint(ctx.getImageData(0, 0, 84, 68).data);
}

const pending = 'maotao.graphics.pending';
const status = 'maotao.graphics.status';
const cooldown = 30 * 60 * 1000;
function storage(fn) { try { return fn(localStorage); } catch { return null; } }
export function recoveryNeeded(now = Date.now()) {
  const start = Number(storage(db => db.getItem(pending)));
  return start > 0 && now >= start && now - start < cooldown;
}
export function graphicsState() {
  return storage(db => db.getItem(status)) || 'auto';
}
export function graphicsStarting() {
  // If the entire GPU process terminates during setup the next launch must
  // not repeatedly crash at the exact same instruction.
  storage(db => db.setItem(pending, String(Date.now())));
}
export function graphicsResult(mode) {
  storage(db => {
    if (mode === '3d' || mode === 'manual') db.removeItem(pending);
    else if (mode !== 'recovered') db.setItem(pending, String(Date.now()));
    db.setItem(status, mode);
  });
}
export function watchGraphicsNotice(element) {
  if (!element) return;
  const update = () => {
    const mode = graphicsState();
    element.textContent = mode === 'manual' ? '轻量小猫已开启，关闭后重试 3D'
      : mode === '3d' || mode === 'auto' ? '显卡异常时自动使用轻量小猫'
      : '已自动恢复到轻量小猫，开关一次可重试 3D';
  };
  update();
  window.addEventListener('storage', e => { if (e.key === status) update(); });
}
