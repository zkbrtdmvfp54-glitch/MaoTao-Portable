// Generated from desktop pet/Effects.js by scripts/sync-key-effects.cjs
function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

const MAX_PARTICLES = 64;
const MAX_KEY_RIPPLES = 20;
const MAX_FLOATING_LETTERS = 24;
const MAX_MOUSE_CLICKS = 12;

export class Effects {
  constructor() {
    this.particles = [];
    this.floatingLetters = [];
    this.keyRipples = [];
    this.mouseClicks = [];
    this._particlePool = [];
    this._letterPool = [];
    this._ripplePool = [];
    this._mousePool = [];
    this.theme = 'cream';
    this.heartSequenceUntil = 0;
    this.lastLetterAt = 0;
    this.lastLetterX = null;
  }

  _acquire(pool) {
    return pool.length > 0 ? pool.pop() : {};
  }

  _release(pool, item, limit) {
    if (pool.length < limit) pool.push(item);
  }

  spawnParticle(type, x, y, opts = {}) {
    let pt;
    if (this.particles.length >= MAX_PARTICLES) {
      pt = this.particles.shift();
    } else {
      pt = this._acquire(this._particlePool);
    }
    pt.type = type;
    pt.x = x;
    pt.y = y;
    pt.delay = Math.max(0, opts.delay || 0);
    pt.vx = opts.vx !== undefined ? opts.vx : (Math.random() - 0.5) * 26;
    pt.vy = opts.vy !== undefined ? opts.vy : (type === 'zzz' ? -22 : type === 'sweat' ? 28 + Math.random() * 14 : -40 - Math.random() * 18);
    pt.life = 1.0;
    pt.decay = opts.decay || (type === 'stardust' ? 1.55 : type === 'zzz' ? 0.52 : type === 'sweat' ? 1.15 : 0.85);
    pt.size = opts.size || (type === 'heart' ? 10 + Math.random() * 5 : type === 'stardust' ? 2.5 + Math.random() * 2.5 : type === 'sweat' ? 8.5 : 14);
    pt.color = opts.color || (type === 'sweat' ? '#6BB6F0' : '#F4978E');
    pt.text = opts.text || '';
    pt.expression = opts.expression || '';
    pt.phase = Math.random() * Math.PI * 2;
    pt.rot = (Math.random() - 0.5) * 0.5;
    this.particles.push(pt);
    return pt;
  }

  spawnSweatDrops(x, y) {
    this.spawnParticle('sweat', x + 22, y + 6, { vx: 12, vy: 22, size: 8.5, decay: 1.1 });
    this.spawnParticle('sweat', x + 28, y + 14, { delay: 0.14, vx: 16, vy: 28, size: 6.5, decay: 1.25 });
  }

  spawnEasterBadge(x, y, text, color = '#8A5628') {
    return this.spawnHeadBubble('badge', x, y, { text, color, decay: 0.95, vy: -26 });
  }

  spawnHeadBubble(type, x, y, opts = {}) {
    const lifeSeconds = 1.58;
    const safeY = Math.max(28, y);
    return this.spawnParticle(type, x, safeY, {
      decay: 1 / lifeSeconds,
      vx: (Math.random() - 0.5) * 4,
      vy: -14 - Math.random() * 2,
      ...opts
    });
  }

  spawnHeartBubbles(x, y) {
    const now = performance.now();
    if (now < this.heartSequenceUntil) return;
    const spacing = 0.64;
    const lifeSeconds = 1.58;
    const offsets = [0, 4, -3];
    this.heartSequenceUntil = now + ((offsets.length - 1) * spacing + lifeSeconds) * 1000;
    offsets.forEach((offset, index) => this.spawnHeadBubble('heart', x + offset, y, {
      delay: spacing * index,
      color: '#f18aa9', size: 11.5 + Math.random() * 1.8
    }));
  }

  /** 触发星光奖励时绽放纯粹的柔暖光晕 + 四角星光飞散特效（无文字气泡） */
  spawnStarlightReward(x, y, { bonus = false } = {}) {
    const safeY = Math.max(30, y);
    // 1. 中心柔和暖金光晕扩散
    this.spawnParticle('starglow', x, safeY + 2, {
      vx: 0, vy: -3, size: bonus ? 34 : 26, decay: 1.8,
      color: bonus ? '#f7c95c' : '#fde293'
    });
    // 2. 7~10 颗轻盈四角星光沿弧线向四周自然飘散闪烁
    const count = bonus ? 10 : 7;
    const palette = ['#fff7d6', '#ffd873', '#ffbe86', '#f7b2c4', '#ffffff'];
    for (let i = 0; i < count; i++) {
      const spread = -Math.PI * 0.85 + (Math.PI * 0.70) * ((i + 0.5) / count) + (Math.random() - 0.5) * 0.22;
      const speed = (bonus ? 40 : 32) + Math.random() * 20;
      this.spawnParticle('starburst', x + (Math.random() - 0.5) * 16, safeY + (Math.random() - 0.5) * 6, {
        delay: i * 0.022,
        vx: Math.cos(spread) * speed,
        vy: Math.sin(spread) * speed - 6,
        size: (bonus ? 4.6 : 3.6) + Math.random() * 3.0,
        decay: 0.95 + Math.random() * 0.40,
        color: palette[i % palette.length]
      });
    }
  }

  spawnKaomojiBubble(type, x, y, opts = {}) {
    return this.spawnHeadBubble(type, x, y, opts);
  }

  /**
   * 在键帽实际 (x, y) 坐标位置弹出三段式「敲击 -> 悬浮 -> 渐变消散」字母！
   */
  spawnFloatingLetter(label, x, y, _keyType, bubbleStyle = 'classic') {
    const style = ['classic', 'xmas', 'iridescent'].includes(bubbleStyle) ? bubbleStyle : 'classic';
    const palettes = {
      classic: { fg: '#503c2d', bg: 'rgba(255, 250, 237, 0.98)', border: '#cdb997', glow: 'rgba(244, 211, 142, 0.48)', fade: 'rgba(191, 158, 111, 0.76)' },
      xmas: { fg: '#692c2b', bg: 'rgba(255, 246, 220, 0.98)', border: '#bd8b35', glow: 'rgba(222, 62, 56, 0.66)', fade: 'rgba(166, 58, 52, 0.78)' },
      iridescent: { fg: '#382754', bg: 'rgba(226, 218, 247, 0.94)', border: '#a777e8', glow: 'rgba(134, 92, 255, 0.9)', fade: 'rgba(111, 86, 151, 0.80)' }
    };
    const palette = palettes[style];

    const now = performance.now();
    let spawnX = x + (Math.random() - 0.5) * 14;
    if (this.lastLetterX !== null && now - this.lastLetterAt < 220 && Math.abs(spawnX - this.lastLetterX) < 16) {
      spawnX += (spawnX >= this.lastLetterX ? 1 : -1) * (14 + Math.random() * 8);
    }
    spawnX = clamp(spawnX, 34, 386);
    this.lastLetterAt = now;
    this.lastLetterX = spawnX;

    let fl;
    if (this.floatingLetters.length >= MAX_FLOATING_LETTERS) fl = this.floatingLetters.shift();
    else fl = this._acquire(this._letterPool);
    fl.label = label;
    fl.x = spawnX;
    fl.y = y - 4;
    fl.startX = spawnX;
    fl.startY = y - 4;
    fl.age = 0;
    fl.duration = 1.18 + Math.random() * 0.22;
    fl.tilt = (Math.random() - 0.5) * 0.30;
    fl.baseScale = 0.88 + Math.random() * 0.20;
    fl.driftX = (Math.random() - 0.5) * 18;
    fl.swayPhase = Math.random() * Math.PI * 2;
    fl.swayAmp = 4.5 + Math.random() * 4.0;
    fl.swayFreq = 3.8 + Math.random() * 1.4;
    fl.riseDist = 36 + Math.random() * 14;
    fl.palette = palette;
    fl.bubbleStyle = style;
    fl.stardustSpawned = false;
    this.floatingLetters.push(fl);
  }

  /** 在键帽敲击点绽放极细腻的手绘小星芒与水彩涟漪 */
  spawnKeyRipple(x, y, keyType) {
    const sparkCount = keyType === 'space' ? 5 : 4;
    const sparks = [];
    for (let i = 0; i < sparkCount; i++) {
      const ang = (Math.PI * 2 * i) / sparkCount + (Math.random() - 0.5) * 0.55;
      sparks.push({
        ang,
        dist: 11 + Math.random() * 10,
        size: 3 + Math.random() * 2.5
      });
    }
    let r;
    if (this.keyRipples.length >= MAX_KEY_RIPPLES) r = this.keyRipples.shift();
    else r = this._acquire(this._ripplePool);
    r.x = x;
    r.y = y;
    r.age = 0;
    r.duration = 0.38;
    r.color = { mint: '#8BC9A1', night: '#AAB8ED', green: '#74D690' }[this.theme]
      ?? (keyType === 'accent' ? '#F4A59E' : '#F3C669');
    r.sparks = sparks;
    this.keyRipples.push(r);
  }

  /** 鼠标点击时的轻盈暖色反馈特效（无青色） */
  spawnMouseClick(x, y, side = 'left') {
    const count = 6;
    const rays = [];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.28;
      rays.push({ ang, len: 5 + Math.random() * 4.5 });
    }
    let mc;
    if (this.mouseClicks.length >= MAX_MOUSE_CLICKS) mc = this.mouseClicks.shift();
    else mc = this._acquire(this._mousePool);
    mc.x = x + (side === 'right' ? 5 : -3);
    mc.y = y - 3;
    mc.age = 0;
    mc.duration = 0.36;
    mc.color = side === 'right' ? '#ec9383' : '#f2b85c';
    mc.rays = rays;
    this.mouseClicks.push(mc);
  }

  update(dt, now = performance.now()) {
    for (let i = this.mouseClicks.length - 1; i >= 0; i--) {
      const mc = this.mouseClicks[i];
      mc.age += dt;
      if (mc.age >= mc.duration) {
        this.mouseClicks.splice(i, 1);
        this._release(this._mousePool, mc, MAX_MOUSE_CLICKS);
      }
    }
    for (let i = this.keyRipples.length - 1; i >= 0; i--) {
      const r = this.keyRipples[i];
      r.age += dt;
      if (r.age >= r.duration) {
        this.keyRipples.splice(i, 1);
        this._release(this._ripplePool, r, MAX_KEY_RIPPLES);
      }
    }

    // 11) 更新三段式敲击悬浮字母（并在渐变消散期释放微小彩铅星尘）
    for (let i = this.floatingLetters.length - 1; i >= 0; i--) {
      const fl = this.floatingLetters[i];
      fl.age += dt;
      const p = fl.age / fl.duration;
      if (p >= 1) {
        this.floatingLetters.splice(i, 1);
        this._release(this._letterPool, fl, MAX_FLOATING_LETTERS);
        continue;
      }
      // 进入渐变消散阶段（70%）时绽放 2~3 颗彩铅星尘粒子
      if (p >= 0.70 && !fl.stardustSpawned) {
        fl.stardustSpawned = true;
        const cur = this.evaluateLetterTransform(fl);
        const count = 2 + (Math.random() < 0.5 ? 1 : 0);
        for (let s = 0; s < count; s++) {
          this.spawnParticle('stardust', cur.x + (Math.random() - 0.5) * 18, cur.y + (Math.random() - 0.5) * 10, {
            vx: (Math.random() - 0.5) * 34,
            vy: -16 - Math.random() * 24,
            color: s % 2 === 0 ? '#F3C669' : '#F4A59E'
          });
        }
      }
    }

    // 12) 更新通用粒子
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      if (pt.delay > 0) {
        pt.delay = Math.max(0, pt.delay - dt);
        continue;
      }
      const sharedFloat = pt.type === 'heart' || pt.type === 'purr' || pt.type === 'face' || pt.type === 'badge';
      if (pt.type === 'starburst') {
        const drag = Math.exp(-dt * 2.8);
        pt.vx *= drag;
        pt.vy = pt.vy * drag - 3 * dt;
        pt.x += pt.vx * dt;
        pt.y = Math.max(14, pt.y + pt.vy * dt);
        pt.rot += dt * 1.8 * (pt.phase > Math.PI ? 1 : -1);
      } else {
        const floatDrift = sharedFloat ? 5 : 12;
        pt.x += pt.vx * dt + Math.sin(now * 0.005 + pt.phase) * floatDrift * dt;
        const nextY = pt.y + pt.vy * dt;
        pt.y = (sharedFloat || pt.type === 'starglow') ? Math.max(18, nextY) : nextY;
      }
      pt.life -= pt.decay * dt;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
        this._release(this._particlePool, pt, MAX_PARTICLES);
      }
    }
  }

  evaluateLetterTransform(fl) {
    const p = clamp(fl.age / fl.duration, 0, 1);
    let yOffset = 0;
    let xOffset = 0;
    let scale = 1;
    let alpha = 1;
    let rot = fl.tilt;
    let glowAlpha = 0;

    if (p < 0.18) {
      // 阶段1：敲击弹出（0%~18%）——向上冲击 + 弹性缩放过冲 0.4 -> 1.28 -> 1.0
      const k = p / 0.18;
      const easeOut = 1 - Math.pow(1 - k, 3);
      yOffset = -easeOut * (fl.riseDist * 0.44);
      if (k < 0.62) {
        const sub = k / 0.62;
        scale = lerp(0.4, 1.28, 1 - Math.pow(1 - sub, 2.5));
      } else {
        const sub = (k - 0.62) / 0.38;
        scale = lerp(1.28, 1.0, smoothstep(0, 1, sub));
      }
      alpha = smoothstep(0, 0.25, k);
      rot = fl.tilt * (1.25 - k * 0.45);
      glowAlpha = Math.sin(k * Math.PI) * 0.95;
    } else if (p < 0.70) {
      // 阶段2：轻盈悬浮（18%~70%）——失重慢升 + 正弦波轻晃 + 呼吸微浮
      const k = (p - 0.18) / 0.52;
      const slowEase = 1 - Math.pow(1 - k, 1.45);
      yOffset = -(fl.riseDist * 0.44) - slowEase * (fl.riseDist * 0.38) + Math.sin(fl.age * 5.2 + fl.swayPhase) * 2.2;
      xOffset = Math.sin(fl.age * fl.swayFreq + fl.swayPhase) * fl.swayAmp * smoothstep(0, 0.2, k);
      scale = 1.0 + Math.sin(fl.age * 6.0 + fl.swayPhase) * 0.045;
      alpha = 1;
      rot = fl.tilt * 0.75 * Math.cos(fl.age * 3.1 + fl.swayPhase);
      glowAlpha = 0.28 * (1 - k * 0.5);
    } else {
      // 阶段3：渐变消散（70%~100%）——柔美渐隐 + 柔和淡出上飘
      const k = (p - 0.70) / 0.30;
      yOffset = -(fl.riseDist * 0.82) - k * (fl.riseDist * 0.22);
      xOffset = Math.sin(fl.age * fl.swayFreq + fl.swayPhase) * fl.swayAmp * (1 + k * 0.25);
      scale = lerp(1.0, 0.86, smoothstep(0, 1, k));
      alpha = 1 - smoothstep(0, 1, k);
      rot = fl.tilt * 0.5 * Math.cos(fl.age * 3.1 + fl.swayPhase);
      glowAlpha = 0.14 * (1 - k);
    }

    return {
      x: fl.startX + xOffset + (fl.driftX || 0) * smoothstep(0, 1, p),
      y: fl.startY + yOffset,
      scale: scale * (fl.baseScale || 1),
      alpha: alpha * 0.9,
      rot,
      glowAlpha,
      fadeMix: smoothstep(0.68, 1.0, p)
    };
  }

  drawKeyRipples(ctx) {
    void ctx;
  }

  drawMouseClicks(ctx) {
    for (const mc of this.mouseClicks) {
      const p = clamp(mc.age / mc.duration, 0, 1);
      const ease = 1 - Math.pow(1 - p, 2.4);
      const alpha = 1 - smoothstep(0.22, 1, p);
      const radius = lerp(5, 24, ease);
      ctx.save();
      ctx.translate(mc.x, mc.y);
      ctx.globalAlpha = alpha * 0.95;

      // Soft warm expanding ring
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.strokeStyle = mc.color;
      ctx.lineWidth = Math.max(1.2, 2.8 * (1 - p * 0.55));
      ctx.stroke();

      // Inner tap flash
      if (p < 0.5) {
        ctx.beginPath();
        ctx.arc(0, 0, lerp(7, 2, p / 0.5), 0, Math.PI * 2);
        ctx.fillStyle = mc.color;
        ctx.globalAlpha = (1 - p / 0.5) * 0.48;
        ctx.fill();
      }

      // Crisp short radial click ticks
      ctx.globalAlpha = alpha * 0.95;
      ctx.strokeStyle = mc.color;
      ctx.lineCap = 'round';
      ctx.lineWidth = 2.0;
      for (const ray of mc.rays) {
        const r0 = lerp(7, 17, ease);
        const r1 = r0 + ray.len * 1.2 * (1 - p * 0.45);
        ctx.beginPath();
        ctx.moveTo(Math.cos(ray.ang) * r0, Math.sin(ray.ang) * r0);
        ctx.lineTo(Math.cos(ray.ang) * r1, Math.sin(ray.ang) * r1);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  drawFloatingLetters(ctx) {
    const drawSparkle = (x, y, size, color, rotation = 0) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.quadraticCurveTo(size * 0.18, -size * 0.18, size, 0);
      ctx.quadraticCurveTo(size * 0.18, size * 0.18, 0, size);
      ctx.quadraticCurveTo(-size * 0.18, size * 0.18, -size, 0);
      ctx.quadraticCurveTo(-size * 0.18, -size * 0.18, 0, -size);
      ctx.fill();
      ctx.restore();
    };

    for (const fl of this.floatingLetters) {
      const tf = this.evaluateLetterTransform(fl);
      if (tf.alpha <= 0.01) continue;

      const isLong = fl.label.length > 2;
      ctx.font = `700 ${isLong ? 11 : 14}px "Segoe UI", "Microsoft YaHei UI", sans-serif`;
      const textW = ctx.measureText(fl.label).width;
      const style = fl.bubbleStyle || 'classic';
      const pillW = Math.max(28, textW + (style === 'xmas' ? 18 : style === 'iridescent' ? 20 : 14));
      const pillH = style === 'xmas' ? 25 : style === 'iridescent' ? 26 : 21;
      const safeMarginX = pillW * 0.5 * tf.scale + 10;
      const drawX = clamp(tf.x, safeMarginX, 420 - safeMarginX);

      ctx.save();
      ctx.translate(drawX, tf.y);
      ctx.rotate(tf.rot);
      ctx.scale(tf.scale, tf.scale);
      ctx.globalAlpha = tf.alpha;

      if (tf.glowAlpha > 0.02) {
        const haloRadius = pillW * (style === 'iridescent' ? 1.05 : style === 'xmas' ? 0.96 : 0.78);
        const halo = ctx.createRadialGradient(0, 0, 1, 0, 0, haloRadius);
        if (style === 'iridescent') {
          halo.addColorStop(0, 'rgba(202, 178, 255, 0.44)');
          halo.addColorStop(0.45, 'rgba(255, 186, 232, 0.28)');
          halo.addColorStop(0.75, 'rgba(154, 224, 255, 0.16)');
          halo.addColorStop(1, 'rgba(176, 150, 255, 0)');
        } else if (style === 'xmas') {
          halo.addColorStop(0, 'rgba(255, 212, 128, 0.52)');
          halo.addColorStop(0.48, 'rgba(204, 58, 56, 0.24)');
          halo.addColorStop(1, 'rgba(38, 91, 65, 0)');
        } else {
          halo.addColorStop(0, fl.palette.glow);
          halo.addColorStop(1, 'rgba(255, 232, 180, 0)');
        }
        ctx.save();
        ctx.globalAlpha = tf.alpha * tf.glowAlpha * (style === 'iridescent' ? 0.78 : 0.70);
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 0, haloRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      const radius = style === 'iridescent' ? pillH * 0.5 : style === 'xmas' ? 9.5 : 8.5;
      ctx.beginPath();
      ctx.roundRect(-pillW * 0.5, -pillH * 0.5, pillW, pillH, radius);
      if (tf.fadeMix > 0.35) {
        ctx.fillStyle = fl.palette.fade;
      } else if (style === 'classic') {
        const warmFill = ctx.createLinearGradient(0, -pillH * 0.5, 0, pillH * 0.5);
        warmFill.addColorStop(0, '#fffefb');
        warmFill.addColorStop(0.55, '#fff9eb');
        warmFill.addColorStop(1, '#f0dfc0');
        ctx.fillStyle = warmFill;
      } else if (style === 'xmas') {
        // 圣诞暖铃气泡：圣诞红到松林绿节庆玻璃渐变
        const xmasFill = ctx.createLinearGradient(-pillW * 0.45, -pillH * 0.5, pillW * 0.48, pillH * 0.55);
        xmasFill.addColorStop(0, '#dc3b39');
        xmasFill.addColorStop(0.46, '#a52630');
        xmasFill.addColorStop(0.76, '#4f4638');
        xmasFill.addColorStop(1, '#22593e');
        ctx.fillStyle = xmasFill;
      } else if (style === 'iridescent') {
        // 幻彩琉璃泡泡：半透明珠光肥皂泡质感，中心通透、边缘泛粉紫青金珠光
        const soapFill = ctx.createRadialGradient(
          -pillW * 0.14, -pillH * 0.18, 1.5,
          0, 0, Math.max(pillW, pillH) * 0.68
        );
        soapFill.addColorStop(0, 'rgba(255, 255, 255, 0.94)');
        soapFill.addColorStop(0.46, 'rgba(252, 244, 255, 0.86)');
        soapFill.addColorStop(0.74, 'rgba(248, 212, 242, 0.84)');
        soapFill.addColorStop(0.90, 'rgba(196, 224, 255, 0.86)');
        soapFill.addColorStop(1, 'rgba(255, 226, 186, 0.90)');
        ctx.fillStyle = soapFill;
      }
      if (tf.fadeMix <= 0.55 && (style === 'iridescent' || style === 'xmas')) {
        ctx.shadowColor = style === 'iridescent' ? 'rgba(164, 134, 255, 0.52)' : 'rgba(210, 152, 62, 0.46)';
        ctx.shadowBlur = style === 'iridescent' ? 12 : 9;
        ctx.shadowOffsetY = 1;
      }
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;

      // 边框：幻彩流动折光边 / 圣诞暖金雪霜边
      if (style === 'iridescent' && tf.fadeMix <= 0.35) {
        const ang = (fl.age || 0) * 1.4;
        const dx = Math.cos(ang) * pillW * 0.52;
        const dy = Math.sin(ang) * pillH * 0.52;
        const glassEdge = ctx.createLinearGradient(-dx, -dy, dx, dy);
        glassEdge.addColorStop(0, '#b99cff');
        glassEdge.addColorStop(0.24, '#f8a5e0');
        glassEdge.addColorStop(0.50, '#ffe39a');
        glassEdge.addColorStop(0.74, '#92ebd8');
        glassEdge.addColorStop(1, '#9ebeff');
        ctx.strokeStyle = glassEdge;
      } else if (style === 'xmas' && tf.fadeMix <= 0.35) {
        const frostEdge = ctx.createLinearGradient(0, -pillH * 0.5, 0, pillH * 0.5);
        frostEdge.addColorStop(0, '#fff7dc');
        frostEdge.addColorStop(0.45, '#f4c868');
        frostEdge.addColorStop(1, '#d39b38');
        ctx.strokeStyle = frostEdge;
      } else {
        ctx.strokeStyle = fl.palette.border || 'rgba(62, 43, 35, 0.38)';
      }
      ctx.lineWidth = style === 'classic' ? 1.25 : style === 'iridescent' ? 1.9 : 1.75;
      ctx.stroke();

      if (style === 'xmas' && tf.fadeMix <= 0.35) {
        // 顶部柔和雪霜高光弧 + 右上角闪耀暖金四角星
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(-pillW * 0.5 + 1.6, -pillH * 0.5 + 1.6, pillW - 3.2, pillH - 3.2, Math.max(4, radius - 1.5));
        ctx.clip();
        const topSheen = ctx.createLinearGradient(0, -pillH * 0.5, 0, 0);
        topSheen.addColorStop(0, 'rgba(255, 252, 236, 0.42)');
        topSheen.addColorStop(1, 'rgba(255, 252, 236, 0)');
        ctx.fillStyle = topSheen;
        ctx.fillRect(-pillW * 0.5, -pillH * 0.5, pillW, pillH * 0.48);
        ctx.restore();

        const starPulse = 0.78 + 0.22 * Math.sin((fl.age || 0) * 10);
        ctx.save();
        ctx.globalAlpha = tf.alpha * starPulse;
        ctx.shadowColor = 'rgba(255, 224, 120, 0.9)';
        ctx.shadowBlur = 5;
        drawSparkle(pillW * 0.5 - 1.5, -pillH * 0.5 + 1.5, 4.1 * (0.9 + 0.14 * starPulse), '#fff3b8', (fl.age || 0) * 0.9);
        ctx.restore();
      }
      if (style === 'iridescent' && tf.fadeMix <= 0.35) {
        // 泡面月牙高光 + 底部柔和折光弧 + 右上角暖金星尘
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(-pillW * 0.5 + 1.6, -pillH * 0.5 + 1.6, pillW - 3.2, pillH - 3.2, Math.max(4, radius - 1.5));
        ctx.clip();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
        ctx.beginPath();
        ctx.ellipse(-pillW * 0.18, -pillH * 0.30, pillW * 0.24, 2.3, -0.18, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.roundRect(-pillW * 0.5 + 2.0, -pillH * 0.5 + 2.0, pillW - 4.0, pillH - 4.0, Math.max(4, radius - 2.0));
        ctx.stroke();
        ctx.restore();

        const glint = 0.72 + Math.sin((fl.age || 0) * 9.5) * 0.28;
        ctx.save();
        ctx.globalAlpha = tf.alpha * glint;
        ctx.shadowColor = 'rgba(255, 232, 130, 0.85)';
        ctx.shadowBlur = 4;
        drawSparkle(pillW * 0.5 - 1.2, -pillH * 0.5 + 1.2, 4.0, '#ffe88a', (fl.age || 0) * 1.1);
        ctx.shadowColor = 'rgba(165, 235, 255, 0.75)';
        drawSparkle(-pillW * 0.5 + 1.8, pillH * 0.5 - 2.0, 2.3, '#d7f4ff', -(fl.age || 0) * 1.0);
        ctx.restore();
      }

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (style === 'iridescent' && tf.fadeMix <= 0.35) {
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
        ctx.strokeText(fl.label, 0, 0.6);
        ctx.fillStyle = '#362754';
      } else if (style === 'xmas' && tf.fadeMix <= 0.35) {
        ctx.shadowColor = 'rgba(72, 12, 18, 0.55)';
        ctx.shadowBlur = 3;
        ctx.shadowOffsetY = 0.8;
        ctx.fillStyle = '#fffdf4';
      } else {
        ctx.fillStyle = tf.fadeMix > 0.5 ? '#FFFDF8' : fl.palette.fg;
      }
      ctx.fillText(fl.label, 0, 0.6);
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;

      ctx.restore();
    }
  }

  /** 8. 绘制彩铅星尘、水彩爱心、瞌睡 Zzz、惊吓叹号与对话气泡 */
  drawParticles(ctx) {
    for (const pt of this.particles) {
      if (pt.delay > 0) continue;
      ctx.save();
      ctx.globalAlpha = (pt.type === 'heart' || pt.type === 'purr' || pt.type === 'face')
        ? smoothstep(0, 1, clamp(pt.life, 0, 1))
        : clamp(pt.life, 0, 1);
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot);

      if (pt.type === 'heart') {
        const s = pt.size * (0.86 + (1 - pt.life) * 0.16);
        const fill = ctx.createLinearGradient(-s * 0.6, -s * 0.7, s * 0.55, s * 0.85);
        fill.addColorStop(0, '#ffd9e5');
        fill.addColorStop(0.52, pt.color);
        fill.addColorStop(1, '#e96f94');
        ctx.shadowColor = 'rgba(232, 105, 145, .24)';
        ctx.shadowBlur = Math.max(2, s * 0.28);
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.moveTo(0, s * 0.78);
        ctx.bezierCurveTo(-s * 0.12, s * 0.6, -s * 0.78, s * 0.18, -s * 0.62, -s * 0.14);
        ctx.bezierCurveTo(-s * 0.51, -s * 0.42, -s * 0.13, -s * 0.38, 0, -s * 0.1);
        ctx.bezierCurveTo(s * 0.13, -s * 0.38, s * 0.51, -s * 0.42, s * 0.62, -s * 0.14);
        ctx.bezierCurveTo(s * 0.78, s * 0.18, s * 0.12, s * 0.6, 0, s * 0.78);
        ctx.closePath();
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(255, 218, 231, .78)';
        ctx.beginPath();
        ctx.ellipse(-s * 0.3, -s * 0.24, s * 0.075, s * 0.13, -0.48, 0, Math.PI * 2);
        ctx.fill();
      } else if (pt.type === 'purr') {
        this.drawKaomoji(ctx, '=^ω^=', pt, pt.size * (1.12 + (1 - pt.life) * 0.2));
      } else if (pt.type === 'face') {
        const s = pt.size * (0.9 + (1 - pt.life) * 0.18);
        const face = {
          happy: '>ω<', angry: '>_<', surprised: 'OvO',
          itchy: '≧ω≦', dizzy: '＠_＠', sleepy: '=ω='
        }[pt.expression] || 'OvO';
        this.drawKaomoji(ctx, face, pt, s);
      } else if (pt.type === 'stardust') {
        ctx.fillStyle = pt.color;
        this.drawFourPointStar(ctx, 0, 0, pt.size * (0.6 + pt.life * 0.6));
      } else if (pt.type === 'starglow') {
        const prog = 1 - clamp(pt.life, 0, 1);
        const r = pt.size * (0.45 + prog * 0.95);
        const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
        grad.addColorStop(0, 'rgba(255, 245, 200, 0.52)');
        grad.addColorStop(0.55, 'rgba(255, 214, 120, 0.22)');
        grad.addColorStop(1, 'rgba(255, 214, 120, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
      } else if (pt.type === 'starburst') {
        const prog = 1 - clamp(pt.life, 0, 1);
        const pop = prog < 0.2 ? smoothstep(0, 0.2, prog) : 1;
        const twinkle = 0.78 + 0.28 * Math.sin(performance.now() * 0.014 + pt.phase);
        const r = pt.size * pop * twinkle * (0.45 + pt.life * 0.65);
        ctx.globalAlpha = smoothstep(0, 0.16, prog) * smoothstep(0, 0.45, pt.life) * 0.95;
        ctx.shadowColor = 'rgba(255, 216, 115, 0.55)';
        ctx.shadowBlur = Math.max(3, r * 0.8);
        ctx.fillStyle = pt.color;
        this.drawFourPointStar(ctx, 0, 0, r);
      } else if (pt.type === 'starreward') {
        const prog = 1 - clamp(pt.life, 0, 1);
        const sc = prog < 0.18 ? lerp(0.6, 1.08, smoothstep(0, 0.18, prog)) : lerp(1.08, 0.96, smoothstep(0.18, 0.5, prog));
        ctx.scale(sc, sc);
        ctx.globalAlpha = smoothstep(0, 0.12, prog) * smoothstep(0, 0.38, pt.life);
        ctx.font = '700 11.5px "Segoe UI", "Microsoft YaHei UI", sans-serif';
        const tw = ctx.measureText(pt.text).width;
        ctx.beginPath();
        ctx.roundRect(-tw * 0.5 - 8, -10.5, tw + 16, 20, 10);
        ctx.fillStyle = 'rgba(255, 250, 236, 0.94)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(232, 184, 92, 0.85)';
        ctx.lineWidth = 1.25;
        ctx.stroke();
        ctx.fillStyle = pt.color || '#9c621d';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pt.text, 0, 0.2);
      } else if (pt.type === 'zzz') {
        const sc = 0.82 + (1 - pt.life) * 0.45;
        ctx.scale(sc, sc);
        ctx.font = '700 15px "Segoe UI", sans-serif';
        ctx.strokeStyle = '#FFFBF2';
        ctx.lineWidth = 3.5;
        ctx.strokeText(pt.text, 0, 0);
        ctx.fillStyle = '#6B88C8';
        ctx.fillText(pt.text, 0, 0);
      } else if (pt.type === 'exclaim') {
        const sc = 0.85 + Math.sin(pt.life * Math.PI) * 0.35;
        ctx.scale(sc, sc);
        ctx.font = '700 22px "Segoe UI", sans-serif';
        ctx.strokeStyle = '#FFFBF2';
        ctx.lineWidth = 4;
        ctx.strokeText('!', 0, 0);
        ctx.fillStyle = '#E87A64';
        ctx.fillText('!', 0, 0);
      } else if (pt.type === 'sweat') {
        const s = pt.size * (0.85 + pt.life * 0.2);
        ctx.fillStyle = pt.color || '#6BB6F0';
        ctx.strokeStyle = '#FFFBF2';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.bezierCurveTo(s * 0.72, -s * 0.1, s * 0.65, s * 0.78, 0, s * 0.85);
        ctx.bezierCurveTo(-s * 0.65, s * 0.78, -s * 0.72, -s * 0.1, 0, -s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (pt.type === 'badge') {
        ctx.font = '700 10.5px "Segoe UI", "Microsoft YaHei UI", sans-serif';
        const tw = ctx.measureText(pt.text).width;
        ctx.beginPath();
        ctx.roundRect(-tw * 0.5 - 7, -10, tw + 14, 19, 9.5);
        ctx.fillStyle = 'rgba(255, 251, 242, 0.94)';
        ctx.fill();
        ctx.strokeStyle = pt.color || '#8A5628';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.fillStyle = pt.color || '#4A352A';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pt.text, 0, 0);
      } else if (pt.type === 'bubble') {
        ctx.font = '600 12px "Segoe UI", "Microsoft YaHei UI", sans-serif';
        const tw = ctx.measureText(pt.text).width;
        ctx.beginPath();
        ctx.roundRect(-tw * 0.5 - 9, -12, tw + 18, 23, 11);
        ctx.fillStyle = '#FFFBF2';
        ctx.fill();
        ctx.strokeStyle = '#3E2B23';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        ctx.fillStyle = '#4A352A';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pt.text, 0, -0.5);
      }

      ctx.restore();
    }
  }

  drawKaomoji(ctx, text, pt, size) {
    const scale = 0.92 + Math.sin(performance.now() * 0.009 + pt.phase) * 0.035;
    ctx.save();
    ctx.scale(scale, scale);
    ctx.font = `500 ${size}px "Segoe UI", Arial, "Microsoft YaHei UI", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = pt.color;
    ctx.shadowColor = 'rgba(25, 20, 24, .25)';
    ctx.shadowBlur = 2;
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }

  /** 辅助绘制柔和手绘四角星芒 */
  drawFourPointStar(ctx, cx, cy, r) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.quadraticCurveTo(cx + r * 0.18, cy - r * 0.18, cx + r, cy);
    ctx.quadraticCurveTo(cx + r * 0.18, cy + r * 0.18, cx, cy + r);
    ctx.quadraticCurveTo(cx - r * 0.18, cy + r * 0.18, cx - r, cy);
    ctx.quadraticCurveTo(cx - r * 0.18, cy - r * 0.18, cx, cy - r);
    ctx.closePath();
    ctx.fill();
  }
}
