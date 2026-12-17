import { Effects } from './key-effects.js?v=226';

// Use the desktop painter's 420-unit coordinate system. Only the band around
// the keyboard needs a backing store, even on a full-screen WebGL stage.
const WIDTH = 420, HEIGHT = 218, MID_Y = 166;

class HeroEffects extends Effects {
  // Adjacent keycaps are narrower than the badges. Reserve a nearby slot
  // above each key and ease into it over the desktop pop animation.
  arrange(letter, origin, minX, maxX, still) {
    const r = letter.label.length > 2 ? 32 : 17;
    letter.still = still;
    letter.startX = origin;
    letter.radius = r;
    letter.swayAmp *= .32;
    letter.driftX = 0;
    let best = Infinity;
    for (const lift of [0, 33, 60]) {
      for (let shift = 0; shift <= 54; shift += 6) {
        for (const dx of [shift, -shift]) {
          const x = Math.max(minX + r, Math.min(maxX - r, origin + dx));
          let cost = Math.abs(x - origin) + lift * 1.3;
          if (cost >= best) continue;
          for (const other of this.floatingLetters) {
            if (other === letter || other.age >= other.duration * .82) continue;
            if (other.lift === lift && Math.abs(other.toX - x) < r + other.radius + 2) cost += 160;
          }
          if (cost < best) {
            best = cost;
            letter.toX = x;
            letter.lift = lift;
          }
        }
      }
      if (best < 100) break;
    }
  }

  evaluateLetterTransform(letter) {
    if (letter.still) {
      return { x: letter.toX, y: letter.startY - 18 - letter.lift,
        scale: 1, rot: 0, glowAlpha: 0, fadeMix: 0, alpha: .94 };
    }
    const tf = super.evaluateLetterTransform(letter);
    const ease = 1 - Math.pow(1 - Math.min(1, letter.age / .16), 3);
    tf.x += (letter.toX - letter.startX) * ease;
    tf.y -= letter.lift * ease;
    return tf;
  }
}

export function createKeyBubbles(canvas, reducedMotion) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  let fx = new HeroEffects();
  let last = 0, viewWidth, viewHeight;
  function clear() {
    if (!last) return;
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    // Drop even the recycled letters as soon as the last stars disappear.
    fx = new HeroEffects();
    last = 0;
    canvas.hidden = true;
  }
  function press(label, x, y, cx, cy, boardWidth, width, height) {
    const scale = Math.max(1, boardWidth / 306);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const left = Math.round(cx - WIDTH * scale / 2);
    const top = Math.round(cy - MID_Y * scale);
    const pixels = Math.round(WIDTH * scale * dpr);
    if (width !== viewWidth || height !== viewHeight || canvas.width !== pixels) {
      clear();
      viewWidth = width;
      viewHeight = height;
      canvas.width = pixels;
      canvas.height = Math.round(HEIGHT * scale * dpr);
      ctx.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / HEIGHT, 0, 0);
      canvas.style.width = Math.round(WIDTH * scale) + 'px';
      canvas.style.height = Math.round(HEIGHT * scale) + 'px';
    }
    canvas.style.left = left + 'px';
    canvas.style.top = top + 'px';
    canvas.hidden = false;
    if (!last) last = performance.now();
    fx.spawnFloatingLetter(label, (x - left) / scale, (y - top) / scale, null, 'xmas');
    const letter = fx.floatingLetters.at(-1);
    fx.arrange(letter, (x - left) / scale, Math.max(8, 6 - left / scale),
      Math.min(WIDTH - 8, (width - left) / scale - 6), reducedMotion.matches);
    if (reducedMotion.matches) {
      letter.duration = .45;
      letter.stardustSpawned = true;
    } else {
      // Clear the taller foreground rows before the star trail fades.
      letter.riseDist += 12 + Math.max(0, (y - cy) / scale);
    }
  }
  function tick(now, width, height) {
    if (!last) return;
    if (viewWidth !== width || viewHeight !== height) return clear();
    fx.update(Math.max(0, now - last) / 1000, now);
    last = now;
    if (!fx.floatingLetters.length && !fx.particles.length) return clear();
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    fx.drawFloatingLetters(ctx);
    fx.drawParticles(ctx);
  }
  return { press, tick, clear };
}
