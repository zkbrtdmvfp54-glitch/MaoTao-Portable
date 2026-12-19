import { FISH_CATALOG, SPECIES_IDS } from '../fishing-catalog.js';

// Only loaded while viewing the aquarium or if WebGL is unavailable.
const SpriteAtlas = (() => {
  const FISH_TEMPLATES = FISH_CATALOG;

  const loadImg = src => {
    const im = new Image();
    im.src = src;
    return im;
  };

  const pierImg = loadImg('../../assets/pet/processed/fishing-pier-night.jpg');
  const aqImg = loadImg('../../assets/pet/processed/fishing-aquarium-bg.jpg');
  const sheets = Object.fromEntries(['normal','shiny','chromatic'].map(id=>[id,loadImg('wardrobe-assets/fishing-'+id+'.webp')]));
  const catImg = loadImg('../../assets/pet/processed/fishing-cat.png');

  // Crisp 9x6 pixel golden crown
  const crownCanvas = document.createElement('canvas');
  crownCanvas.width = 9; crownCanvas.height = 6;
  const cg = crownCanvas.getContext('2d');
  const CROWN_GRID = [
    'O...O...O',
    'OY.OYO.YO',
    'OYYOYYOYO',
    'OYYYYYYYO',
    'OYWWWWYYO',
    '.OOOOOOO.'
  ];
  const cp = { O: '#693E0E', Y: '#FFD23F', W: '#FFF5A8' };
  for (let y = 0; y < 6; y++) {
    for (let x = 0; x < 9; x++) {
      const ch = CROWN_GRID[y][x];
      if (cp[ch]) { cg.fillStyle = cp[ch]; cg.fillRect(x, y, 1, 1); }
    }
  }

  return { FISH_TEMPLATES, pierImg, aqImg, sheets, catImg, crownCanvas, cellSize: 112 };
})();

export class StudioPixelRenderer {
  constructor(canvas, engine) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.engine = engine;
    this.W = canvas.width;
    this.H = canvas.height;
    this.viewMode = 'fishing';
    this.time = 0;

    this.timeModes = [
      { id: 'night', icon: '🌙', filter: 'none' },
      { id: 'dusk',  icon: '🌇', filter: 'sepia(0.28) saturate(1.35) hue-rotate(-14deg) brightness(1.06)' },
      { id: 'day',   icon: '☀️', filter: 'brightness(1.18) saturate(1.12) hue-rotate(-8deg)' }
    ];

    this.swimEntities = new Map();
    this.pellets = [];
    this.bubbles = [];
    this.sparkles = [];
    this.fireflies = Array.from({ length: 12 }, (_, i) => ({
      x: 70 + i * 44, y: 175 + (i % 4) * 32, phase: i * 1.1
    }));
    this.shadows = Array.from({ length: 4 }, (_, i) => ({
      x: 390 + i * 56, y: 225 + (i % 3) * 28, vx: (i % 2 === 0 ? -1 : 1) * (14 + i * 4)
    }));
    this.floatTexts = [];
  }

  get timeMode() {
    const index=this.viewMode==='aquarium'?this.engine.tankClock:this.engine.timeModeIdx;
    return this.timeModes[index] || this.timeModes[2];
  }

  syncAquariumEntities() {
    const activeIds = new Set(this.engine.aquarium.map(f => f.uid));
    for (const uid of this.swimEntities.keys()) {
      if (!activeIds.has(uid)) this.swimEntities.delete(uid);
    }
    for (const fish of this.engine.aquarium) {
      if (!this.swimEntities.has(fish.uid)) {
        const yRange = fish.layer === 'top' ? [62, 138] : fish.layer === 'bottom' ? [262, 276] : [132, 232];
        const baseY = yRange[0] + Math.random() * (yRange[1] - yRange[0]);
        this.swimEntities.set(fish.uid, {
          fish,
          x: 90 + Math.random() * 420,
          y: baseY,
          baseY,
          vx: (Math.random() > 0.5 ? 1 : -1) * (fish.layer === 'bottom' ? 16 : 24 + Math.random() * 20),
          phase: Math.random() * Math.PI * 2
        });
      }
    }
  }

  spawnFood(px, py) {
    for (let i = 0; i < 6; i++) {
      this.pellets.push({
        x: Math.max(50, Math.min(this.W - 50, px + (Math.random() - 0.5) * 48)),
        y: Math.max(46, py),
        vy: 24 + Math.random() * 14
      });
    }
  }

  addFloatText(text, x, y, color = '#FFF') {
    this.floatTexts.push({ text, x, y, life: 1.0, color });
  }

  pickAquariumFish(px, py) {
    for (const ent of [...this.swimEntities.values()].reverse()) {
      const tpl = SpriteAtlas.FISH_TEMPLATES[ent.fish.speciesId] || SpriteAtlas.FISH_TEMPLATES.clownfish;
      const sz = tpl.size * (ent.fish.jumbo ? 1.24 : 1.0);
      if (px >= ent.x - 6 && px <= ent.x + sz + 6 && py >= ent.y - 6 && py <= ent.y + sz + 6) {
        return ent;
      }
    }
    return null;
  }

  update(dt) {
    this.time += dt;
    this.syncAquariumEntities();

    for (const sh of this.shadows) {
      sh.x += sh.vx * dt;
      if (sh.x < 350) { sh.x = 350; sh.vx = Math.abs(sh.vx); }
      if (sh.x > 600) { sh.x = 600; sh.vx = -Math.abs(sh.vx); }
    }

    if (this.viewMode === 'aquarium' && Math.random() < dt * 4.5) {
      this.bubbles.push({ x: 80 + Math.random() * (this.W - 160), y: 310, vy: 28 + Math.random() * 18, r: Math.random() < 0.4 ? 4 : 2.5 });
    }
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.y -= b.vy * dt;
      b.x += Math.sin(this.time * 3.5 + i) * 7 * dt;
      if (b.y < 36) this.bubbles.splice(i, 1);
    }

    for (let i = this.pellets.length - 1; i >= 0; i--) {
      const p = this.pellets[i];
      p.y += p.vy * dt;
      if (p.y > 312) this.pellets.splice(i, 1);
    }

    for (const ent of this.swimEntities.values()) {
      const tpl = SpriteAtlas.FISH_TEMPLATES[ent.fish.speciesId] || SpriteAtlas.FISH_TEMPLATES.clownfish;
      const sz = tpl.size * (ent.fish.jumbo ? 1.24 : 1.0);
      const target = (this.pellets.length > 0 && ent.fish.layer !== 'bottom') ? this.pellets[0] : null;
      if (target) {
        const dx = target.x - (ent.x + sz * 0.5), dy = target.y - (ent.y + sz * 0.5);
        if (Math.hypot(dx, dy) < 18) {
          this.pellets.shift();
          this.addFloatText('♥', ent.x + sz * 0.45, ent.y - 4, '#FF8FA3');
        } else {
          ent.vx = Math.sign(dx) * 62;
          ent.x += ent.vx * dt;
          ent.y += Math.sign(dy) * 38 * dt;
        }
      } else {
        ent.x += ent.vx * dt;
        if (ent.x < 72) { ent.x = 72; ent.vx = Math.abs(ent.vx); }
        if (ent.x > this.W - 72 - sz) { ent.x = this.W - 72 - sz; ent.vx = -Math.abs(ent.vx); }
        if (ent.fish.layer !== 'bottom') {
          ent.y = ent.baseY + Math.sin(this.time * 2.0 + ent.phase) * 7.5;
        }
      }

      if ((ent.fish.variant === 'chromatic' || ent.fish.variant === 'shiny') && Math.random() < 0.25) {
        this.sparkles.push({
          x: ent.x + sz * 0.5 + (Math.random() - 0.5) * 18,
          y: ent.y + sz * 0.5 + (Math.random() - 0.5) * 14,
          life: 0.8,
          color: ent.fish.variant === 'chromatic' ? `hsl(${(this.time * 180 + ent.x) % 360},95%,78%)` : '#FFF3B0'
        });
      }
    }

    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      this.sparkles[i].y -= 14 * dt;
      this.sparkles[i].life -= dt;
      if (this.sparkles[i].life <= 0) this.sparkles.splice(i, 1);
    }
    for (let i = this.floatTexts.length - 1; i >= 0; i--) {
      this.floatTexts[i].y -= 24 * dt;
      this.floatTexts[i].life -= dt;
      if (this.floatTexts[i].life <= 0) this.floatTexts.splice(i, 1);
    }
  }

  drawFishSprite(ctx, fish, cx, cy, size, flipLeft = false, phase = 0) {
    const idx=SPECIES_IDS.indexOf(fish.speciesId);
    const sheet=SpriteAtlas.sheets[fish.variant]||SpriteAtlas.sheets.normal;
    const cs = SpriteAtlas.cellSize;
    if (idx<0||!sheet.complete||!sheet.naturalWidth) return;

    ctx.save();
    ctx.translate(Math.round(cx), Math.round(cy));
    const swimPulse = Math.sin(this.time * 5.2 + phase);
    const sx = (flipLeft ? -1 : 1) * (1 + swimPulse * 0.035);
    const sy = 1 - swimPulse * 0.035;
    ctx.rotate(Math.sin(this.time * 2.6 + phase) * 0.045);
    ctx.scale(sx, sy);

    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(
      sheet,
      (idx%14)*cs,Math.floor(idx/14)*cs,cs,cs,
      -size / 2, -size / 2, size, size
    );
    ctx.restore();
  }

  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.W, this.H);
    if (this.viewMode === 'fishing') this.renderFishingScene(ctx);
    else this.renderAquariumScene(ctx);

    ctx.font = '700 15px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    for (const ft of this.floatTexts) {
      ctx.globalAlpha = Math.max(0, Math.min(1, ft.life));
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
    }
    ctx.globalAlpha = 1;
  }

  renderFishingScene(ctx) {
    // 1. Studio 16-bit moonlit lakeside pier backdrop
    ctx.save();
    ctx.filter = this.timeMode.filter;
    if (SpriteAtlas.pierImg.complete && SpriteAtlas.pierImg.naturalWidth) {
      ctx.drawImage(SpriteAtlas.pierImg, 0, 0, this.W, this.H);
    } else {
      ctx.fillStyle = '#384674';
      ctx.fillRect(0, 0, this.W, this.H);
    }
    ctx.restore();

    // 2. Pulsing warm lantern halo
    const lanternPulse = 0.85 + 0.15 * Math.sin(this.time * 3.2);
    const lg = ctx.createRadialGradient(170, 190, 8, 170, 190, 88 * lanternPulse);
    lg.addColorStop(0, 'rgba(255, 224, 130, 0.36)');
    lg.addColorStop(0.55, 'rgba(255, 194, 96, 0.12)');
    lg.addColorStop(1, 'rgba(255, 194, 96, 0)');
    ctx.fillStyle = lg;
    ctx.fillRect(70, 95, 200, 190);

    // 3. Underwater swimming fish shadows in the lake
    ctx.fillStyle = 'rgba(20, 38, 58, 0.34)';
    for (const sh of this.shadows) {
      const sx = Math.round(sh.x), sy = Math.round(sh.y);
      ctx.fillRect(sx, sy, 20, 7);
      ctx.fillRect(sx + (sh.vx > 0 ? -5 : 20), sy - 1, 5, 9);
    }

    // 4. Studio 16-bit pixel cat angler sitting on the wooden pier (synced with desktop cat coat!)
    const cx = 318, cy = 172 + Math.round(Math.sin(this.time * 2.8) * 1.6);
    // Subtle soft contact shadow on the wooden pier planks
    ctx.fillStyle = 'rgba(28, 20, 18, 0.30)';
    ctx.beginPath();
    ctx.ellipse(cx + 39, cy + 74, 24, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    if (SpriteAtlas.catImg.complete && SpriteAtlas.catImg.naturalWidth) {
      const coatFilters = {
        maotao: 'none',
        silvertabby: 'none',
        silvershaded: 'brightness(1.08) contrast(0.96)',
        orange: 'sepia(0.72) saturate(2.35) hue-rotate(-14deg) brightness(1.06)',
        goldenshaded: 'sepia(0.65) saturate(2.05) hue-rotate(-8deg) brightness(1.10)',
        bengal: 'sepia(0.62) saturate(2.1) hue-rotate(-10deg) contrast(1.08)',
        solidblack: 'brightness(0.32) contrast(1.38) saturate(0.7)',
        black: 'brightness(0.42) contrast(1.32) saturate(0.75)',
        white: 'brightness(1.24) contrast(0.92) saturate(0.65)',
        ragdoll: 'brightness(1.14) sepia(0.18) saturate(0.95)',
        british: 'hue-rotate(195deg) saturate(0.85) brightness(0.90)',
        rusblue: 'hue-rotate(200deg) saturate(0.95) brightness(0.84)',
        calico: 'sepia(0.45) saturate(1.55) hue-rotate(-10deg) brightness(1.04)',
        siamese: 'sepia(0.38) saturate(1.25) brightness(0.98)',
        lihua: 'sepia(0.34) contrast(1.12) brightness(0.94)'
      };
      ctx.save();
      ctx.filter = coatFilters[this.engine.coat] || 'none';
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(SpriteAtlas.catImg, cx, cy, 78, 78);
      ctx.restore();
    }

    // 5. Sleek tapered bamboo fishing rod (tucked cleanly behind/beside the pixel cat's natural paw)
    const rodStartX = cx + 52, rodStartY = cy + 54;
    const rodTipX = cx + 174;
    const rodTipY = cy - 18 + (this.engine.state === 'BITE' ? Math.round(Math.sin(this.time * 26) * 5) : 0);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#4A2F1B';
    ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(rodStartX, rodStartY); ctx.lineTo(rodTipX, rodTipY); ctx.stroke();
    ctx.strokeStyle = '#E6B95E';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(rodStartX, rodStartY); ctx.lineTo(rodTipX, rodTipY); ctx.stroke();
    ctx.fillStyle = '#6E4726';
    for (const f of [0.22, 0.46, 0.70, 0.90]) {
      const jx = rodStartX + f * (rodTipX - rodStartX);
      const jy = rodStartY + f * (rodTipY - rodStartY);
      ctx.fillRect(Math.round(jx) - 1, Math.round(jy) - 1, 3, 3);
    }
    ctx.restore();

    const bobX = rodTipX + 36;
    const bobY = this.engine.state === 'BITE'
      ? 246 + (Math.floor(this.time * 18) % 2) * 7
      : 242 + Math.round(Math.sin(this.time * 3.2) * 3);

    if (this.engine.state === 'CAUGHT_SHOW' && this.engine.lastCaught) {
      // Radiant halo + popped-up studio pixel fish!
      const fx = rodTipX - 36, fy = rodTipY + 12 + Math.round(Math.sin(this.time * 5.5) * 4);
      const hg = ctx.createRadialGradient(fx, fy, 6, fx, fy, 58);
      hg.addColorStop(0, 'rgba(255, 245, 195, 0.90)');
      hg.addColorStop(0.55, 'rgba(180, 228, 255, 0.35)');
      hg.addColorStop(1, 'rgba(180, 228, 255, 0)');
      ctx.fillStyle = hg;
      ctx.beginPath(); ctx.arc(fx, fy, 58, 0, Math.PI * 2); ctx.fill();
      this.drawFishSprite(ctx, this.engine.lastCaught, fx, fy, 78, false, 0);
    } else {
      // Curved fishing line
      ctx.strokeStyle = 'rgba(28, 34, 48, 0.78)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(rodTipX + 2, rodTipY + 2);
      ctx.quadraticCurveTo((rodTipX + bobX) / 2 - 4, (rodTipY + bobY) / 2 + 12, bobX + 2, bobY);
      ctx.stroke();

      // Concentric water ripple rings around bobber
      const rip = (this.time * 24) % 26;
      ctx.strokeStyle = `rgba(255, 255, 255, ${(0.78 - rip / 32).toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(bobX + 2, bobY + 10, 10 + rip, 4 + rip * 0.32, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Outlined red-white bobber
      ctx.fillStyle = '#2B1B1B'; ctx.fillRect(bobX - 3, bobY - 2, 12, 14);
      ctx.fillStyle = '#EA4C4C'; ctx.fillRect(bobX - 1, bobY, 8, 6);
      ctx.fillStyle = '#FFFDF5'; ctx.fillRect(bobX - 1, bobY + 6, 8, 4);
    }

    // 6. Drifting golden fireflies
    for (const ff of this.fireflies) {
      const tw = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(this.time * 3.0 + ff.phase));
      const fx = Math.round(ff.x + Math.sin(this.time * 0.9 + ff.phase) * 18);
      const fy = Math.round(ff.y + Math.cos(this.time * 1.1 + ff.phase) * 12);
      ctx.fillStyle = `rgba(255, 242, 165, ${tw.toFixed(2)})`;
      ctx.fillRect(fx, fy, 4, 4);
    }
  }

  renderAquariumScene(ctx) {
    // 1. Studio 16-bit pastel aquarium backdrop
    ctx.save();
    ctx.filter = this.timeMode.filter;
    if (SpriteAtlas.aqImg.complete && SpriteAtlas.aqImg.naturalWidth) {
      ctx.drawImage(SpriteAtlas.aqImg, 0, 0, this.W, this.H);
    } else {
      ctx.fillStyle = '#7385CA';
      ctx.fillRect(0, 0, this.W, this.H);
    }
    ctx.restore();

    // 2. Rising translucent air bubbles
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 1.5;
    for (const b of this.bubbles) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 3. Golden pixel food pellets
    for (const p of this.pellets) {
      ctx.fillStyle = '#784410'; ctx.fillRect(Math.round(p.x) - 3, Math.round(p.y) - 3, 7, 7);
      ctx.fillStyle = '#FCD34D'; ctx.fillRect(Math.round(p.x) - 2, Math.round(p.y) - 2, 5, 5);
    }

    // 4. Studio 16-bit swimming sea creatures + radiant aura + floating pixel crown!
    for (const ent of this.swimEntities.values()) {
      const tpl = SpriteAtlas.FISH_TEMPLATES[ent.fish.speciesId] || SpriteAtlas.FISH_TEMPLATES.clownfish;
      const sz = tpl.size * (ent.fish.jumbo ? 1.24 : 1.0);
      const cx = ent.x + sz * 0.5;
      const cy = ent.y + sz * 0.5;

      if (ent.fish.jumbo || ent.fish.variant !== 'normal') {
        const rad = sz * 0.78;
        const ag = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
        ag.addColorStop(0, ent.fish.variant === 'chromatic' ? 'rgba(244, 180, 255, 0.48)' : 'rgba(255, 232, 150, 0.46)');
        ag.addColorStop(1, 'rgba(255, 232, 150, 0)');
        ctx.fillStyle = ag;
        ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.fill();
      }

      this.drawFishSprite(ctx, ent.fish, cx, cy, sz, ent.vx < 0, ent.phase);

      if (ent.fish.jumbo) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(SpriteAtlas.crownCanvas, Math.round(cx - 9), Math.round(ent.y - 10), 18, 12);
      }
    }

    // 5. Twinkling sparkles
    for (const sp of this.sparkles) {
      ctx.fillStyle = sp.color;
      ctx.fillRect(Math.round(sp.x), Math.round(sp.y), 4, 4);
    }
  }
}
