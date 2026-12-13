import { FISH_CATALOG, SPECIES_IDS, SPECIES_BY_RARITY, TOTAL_SPECIES_COUNT } from './fishing-catalog.js';

const api = window.maotao || null;
const STORAGE_KEY = 'maotao.fishing.v2';
const NEON_UNLOCK_KEY = 'maotao.chromaticKeyboardUnlocked';

/**
 * 1. 精品 16-bit 像素美术资源与 126 种海洋生物图集映射
 */
const SpriteAtlas = (() => {
  const FISH_TEMPLATES = FISH_CATALOG;

  const loadImg = src => {
    const im = new Image();
    im.src = src;
    return im;
  };

  const pierImg = loadImg('../../assets/pet/processed/fishing-pier-night.jpg');
  const aqImg = loadImg('../../assets/pet/processed/fishing-aquarium-bg.jpg');
  const sheetImg = loadImg('../../assets/pet/processed/fishing-sprites.png');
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

  return { FISH_TEMPLATES, pierImg, aqImg, sheetImg, catImg, crownCanvas, cellSize: 128 };
})();

/**
 * 2. 挂机钓鱼与数据引擎（真实小鱼干互通 + 持久化存档 + 巨无霸/异色/炫彩）
 */
class FishingEngine {
  constructor(onUpdate) {
    this.onUpdate = onUpdate;
    this.coins = 30;
    this.keyCount = 0;
    this.rodLevel = 1;
    this.specialBait = 1;
    this.pityShiny = 0;
    this.pityChromatic = 0;
    this.totalCaught = 0;
    this.jumboCount = 0;
    this.timeModeIdx = 0;
    this.autoMode = true;
    this.coat = 'maotao';

    this.state = 'WAITING';
    this.waitMax = 11.0;
    this.waitRemaining = 8.0;
    this.biteTimer = 0;
    // Stardew-style horizontal reeling minigame state (0..100 coordinates)
    this.reel = {
      fishPos: 50,
      fishTarget: 65,
      fishRetargetIn: 0.7,
      barPos: 34,     // left edge of golden catch bar
      barWidth: 32,
      barVel: 0,
      progress: 0.32, // 0..1 catch meter
      holding: false,
      inZone: true
    };
    this.caughtShowTimer = 0;
    this.lastCaught = null;
    this.keyBoostWindow = 0;

    this.inventory = [];
    this.aquarium = [];
    this.discovered = new Set();
    this.maxTankCapacity = 18;

    if (!this.load()) {
      this.seedInitialFish();
      this.save();
    }
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      const d = JSON.parse(raw);
      if (!d || !Array.isArray(d.inventory)) return false;
      this.rodLevel = Math.max(1, Number(d.rodLevel) || 1);
      this.specialBait = Math.max(0, Number(d.specialBait) || 0);
      this.pityShiny = Math.max(0, Number(d.pityShiny) || 0);
      this.pityChromatic = Math.max(0, Number(d.pityChromatic) || 0);
      this.totalCaught = Math.max(0, Number(d.totalCaught) || d.inventory.length);
      this.jumboCount = Math.max(0, Number(d.jumboCount) || 0);
      this.timeModeIdx = Number(d.timeModeIdx) || 0;
      this.autoMode = d.autoMode !== false;
      if (!api && Number.isFinite(d.localCoins)) this.coins = d.localCoins;
      this.inventory = d.inventory.slice(0, 80);
      const tankIds = new Set(Array.isArray(d.aquariumUids) ? d.aquariumUids : []);
      this.aquarium = this.inventory.filter(f => tankIds.has(f.uid)).slice(0, this.maxTankCapacity);
      this.discovered = new Set(Array.isArray(d.discovered) ? d.discovered : []);
      for (const f of this.inventory) this.discovered.add(`${f.speciesId}:${f.variant}`);
      this.waitMax = Math.max(4.5, 11.0 - (this.rodLevel - 1) * 1.0);
      this.waitRemaining = this.waitMax;
      return true;
    } catch { return false; }
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        rodLevel: this.rodLevel,
        specialBait: this.specialBait,
        pityShiny: this.pityShiny,
        pityChromatic: this.pityChromatic,
        totalCaught: this.totalCaught,
        jumboCount: this.jumboCount,
        timeModeIdx: this.timeModeIdx,
        autoMode: this.autoMode,
        localCoins: this.coins,
        inventory: this.inventory.slice(0, 80),
        aquariumUids: this.aquarium.map(f => f.uid),
        discovered: [...this.discovered]
      }));
    } catch {}
  }

  seedInitialFish() {
    const starters = [
      { speciesId: 'clownfish', variant: 'normal', jumbo: false },
      { speciesId: 'blue_tang', variant: 'shiny', jumbo: true },
      { speciesId: 'gold_koi', variant: 'chromatic', jumbo: true },
      { speciesId: 'jellyfish', variant: 'normal', jumbo: true },
      { speciesId: 'puffer', variant: 'normal', jumbo: false },
      { speciesId: 'seahorse', variant: 'normal', jumbo: false },
      { speciesId: 'octopus', variant: 'normal', jumbo: false },
      { speciesId: 'crab', variant: 'normal', jumbo: false }
    ];
    starters.forEach(s => {
      const fish = this.createFishInstance(s.speciesId, s.variant, s.jumbo);
      this.inventory.push(fish);
      this.aquarium.push(fish);
      this.discovered.add(`${fish.speciesId}:${fish.variant}`);
      this.totalCaught++;
      if (fish.jumbo) this.jumboCount++;
    });
  }

  createFishInstance(speciesId, forcedVariant = null, forcedJumbo = null) {
    const tpl = SpriteAtlas.FISH_TEMPLATES[speciesId] || SpriteAtlas.FISH_TEMPLATES.clownfish;
    let variant = forcedVariant;
    if (!variant) {
      this.pityShiny++;
      this.pityChromatic++;
      const roll = Math.random();
      if (roll < 0.045 || this.pityChromatic >= 60) {
        variant = 'chromatic'; this.pityChromatic = 0;
      } else if (roll < 0.18 || this.pityShiny >= 20) {
        variant = 'shiny'; this.pityShiny = 0;
      } else {
        variant = 'normal';
      }
    }
    const jumbo = forcedJumbo !== null ? forcedJumbo : (Math.random() < 0.22);
    const weightKg = Number((tpl.baseKg * (jumbo ? (1.45 + Math.random() * 0.45) : (0.75 + Math.random() * 0.45))).toFixed(2));
    const mult = (variant === 'chromatic' ? 4.5 : variant === 'shiny' ? 2.2 : 1) * (jumbo ? 1.4 : 1);
    return {
      uid: Math.random().toString(36).slice(2, 9),
      speciesId,
      name: tpl.name,
      rarity: tpl.rarity,
      variant,
      jumbo,
      weightKg,
      layer: tpl.layer,
      sellPrice: Math.round(tpl.price * mult)
    };
  }

  tick(dt) {
    if (this.state === 'WAITING') {
      this.waitRemaining -= dt;
      if (this.waitRemaining <= 0) {
        this.state = 'BITE';
        this.reel = {
          fishPos: 48 + (Math.random() - 0.5) * 20,
          fishTarget: 20 + Math.random() * 60,
          fishRetargetIn: 0.65,
          barPos: 34,
          barWidth: Math.min(44, 30 + (this.rodLevel - 1) * 2.5),
          barVel: 0,
          progress: 0.34,
          holding: false,
          inZone: true
        };
        this.onUpdate({ type: 'BITE_START' });
      }
    } else if (this.state === 'BITE') {
      const r = this.reel;
      // 1. Fish darts smoothly between random targets along the horizontal bar
      r.fishRetargetIn -= dt;
      if (r.fishRetargetIn <= 0) {
        r.fishTarget = 10 + Math.random() * 80;
        r.fishRetargetIn = 0.55 + Math.random() * 0.9;
      }
      const fDiff = r.fishTarget - r.fishPos;
      r.fishPos += Math.sign(fDiff) * Math.min(Math.abs(fDiff), (34 + Math.abs(fDiff) * 0.85) * dt);
      r.fishPos = Math.max(6, Math.min(94, r.fishPos));

      // 2. Player controls golden catch-zone bar (hold = accelerate right, release = glide left; autoMode gently tracks)
      const maxLeft = 100 - r.barWidth;
      if (this.autoMode && !r.holding) {
        const desired = Math.max(0, Math.min(maxLeft, r.fishPos - r.barWidth * 0.5));
        r.barPos += (desired - r.barPos) * Math.min(1, dt * 4.8);
        r.barVel = 0;
      } else {
        const accel = r.holding ? 185 : -165;
        r.barVel = Math.max(-92, Math.min(92, r.barVel + accel * dt));
        r.barPos += r.barVel * dt;
        if (r.barPos <= 0) { r.barPos = 0; r.barVel = Math.max(0, -r.barVel * 0.25); }
        if (r.barPos >= maxLeft) { r.barPos = maxLeft; r.barVel = Math.min(0, -r.barVel * 0.25); }
      }

      // 3. Fill progress while fish is inside golden bar, drain slowly when outside
      r.inZone = r.fishPos >= r.barPos - 2 && r.fishPos <= r.barPos + r.barWidth + 2;
      r.progress += (r.inZone ? 0.38 : -0.15) * dt;
      if (r.progress >= 1) {
        r.progress = 1;
        this.resolveCatch(!this.autoMode || r.holding);
      } else if (r.progress <= 0) {
        this.state = 'WAITING';
        this.waitRemaining = this.waitMax * 0.7;
        this.onUpdate({ type: 'BITE_MISSED' });
      }
    } else if (this.state === 'CAUGHT_SHOW') {
      this.caughtShowTimer -= dt;
      if (this.caughtShowTimer <= 0) {
        this.state = 'WAITING';
        this.waitMax = Math.max(4.5, 11.0 - (this.rodLevel - 1) * 1.0);
        this.waitRemaining = this.waitMax;
        this.keyBoostWindow = 0;
        this.lastCaught = null;
        this.onUpdate({ type: 'CAST_AGAIN' });
      }
    }
  }

  onKeyPress(fromGlobal = false) {
    if (!fromGlobal) this.keyCount++;
    if (this.state === 'WAITING' && this.keyBoostWindow < this.waitMax * 0.55) {
      const shave = 0.4;
      this.waitRemaining = Math.max(0.35, this.waitRemaining - shave);
      this.keyBoostWindow += shave;
      this.onUpdate({ type: 'KEY_BOOST', shave });
    } else {
      this.onUpdate({ type: 'KEY_ONLY' });
    }
  }

  manualHook() {
    if (this.state === 'BITE') this.resolveCatch(true);
  }

  resolveCatch(isManual) {
    const usedBait = this.specialBait > 0;
    if (usedBait) this.specialBait = Math.max(0, this.specialBait - 1);
    const bonus = (this.rodLevel - 1) * 0.03 + (usedBait ? 0.14 : 0) + (isManual ? 0.08 : 0);
    const roll = Math.random();
    const rarity = roll < (0.05 + bonus * 0.35) ? 'legendary'
      : roll < (0.18 + bonus * 0.75) ? 'epic'
      : roll < (0.48 + bonus) ? 'rare'
      : 'common';
    const bucket = SPECIES_BY_RARITY[rarity] || SPECIES_IDS;
    const pickedId = bucket[Math.floor(Math.random() * bucket.length)];

    const fish = this.createFishInstance(pickedId);
    const isNewDex = !this.discovered.has(`${fish.speciesId}:${fish.variant}`);
    this.inventory.unshift(fish);
    if (this.inventory.length > 120) this.inventory.pop();
    this.discovered.add(`${fish.speciesId}:${fish.variant}`);
    this.totalCaught++;
    if (fish.jumbo) this.jumboCount++;

    // 检查是否集齐全部 126 种炫彩图鉴 -> 解锁「万象幻彩闪光键盘」
    const chromaCount = SPECIES_IDS.filter(id => this.discovered.has(`${id}:chromatic`)).length;
    if (chromaCount >= TOTAL_SPECIES_COUNT) {
      try { localStorage.setItem(NEON_UNLOCK_KEY, '1'); } catch {}
    }

    if (this.aquarium.length < this.maxTankCapacity && (fish.variant !== 'normal' || fish.jumbo || fish.rarity !== 'common')) {
      this.aquarium.push(fish);
    }

    this.lastCaught = fish;
    this.state = 'CAUGHT_SHOW';
    this.caughtShowTimer = 3.2;
    this.save();
    this.onUpdate({ type: 'CAUGHT', fish, isManual, isNewDex });
  }

  toggleInTank(uid) {
    const idx = this.aquarium.findIndex(f => f.uid === uid);
    if (idx >= 0) {
      this.aquarium.splice(idx, 1);
      this.save();
      this.onUpdate({ type: 'TANK_CHANGED', action: 'removed' });
      return;
    }
    if (this.aquarium.length >= this.maxTankCapacity) {
      this.onUpdate({ type: 'TANK_FULL' });
      return;
    }
    const fish = this.inventory.find(f => f.uid === uid);
    if (fish) {
      this.aquarium.push(fish);
      this.save();
      this.onUpdate({ type: 'TANK_CHANGED', action: 'added', fish });
    }
  }

  sellCommonNormalFish() {
    let earned = 0;
    const kept = [];
    for (const f of this.inventory) {
      const inTank = this.aquarium.some(t => t.uid === f.uid);
      if (f.variant === 'normal' && !f.jumbo && f.rarity === 'common' && !inTank) {
        earned += f.sellPrice;
      } else {
        kept.push(f);
      }
    }
    this.inventory = kept;
    if (earned > 0) {
      this.coins += earned;
      api?.menuCommand?.({ type: 'fishingAdjustFish', value: earned });
    }
    this.save();
    this.onUpdate({ type: 'SOLD', earned });
  }

  upgradeRod() {
    const cost = this.rodLevel * 60;
    if (this.coins < cost) return false;
    this.coins -= cost;
    this.rodLevel++;
    this.waitMax = Math.max(4.5, 11.0 - (this.rodLevel - 1) * 1.0);
    api?.menuCommand?.({ type: 'fishingAdjustFish', value: -cost });
    this.save();
    this.onUpdate({ type: 'ROD_UPGRADED', nextCost: this.rodLevel * 60 });
    return true;
  }
}

/**
 * 3. 高清 16-bit 治愈系渲染器（640×360 原画场景 + 透明描边生物精灵 + 动态光效）
 */
class StudioPixelRenderer {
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
    return this.timeModes[this.engine.timeModeIdx % this.timeModes.length];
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
    const tpl = SpriteAtlas.FISH_TEMPLATES[fish.speciesId] || SpriteAtlas.FISH_TEMPLATES.clownfish;
    const cs = SpriteAtlas.cellSize;
    if (!SpriteAtlas.sheetImg.complete || !SpriteAtlas.sheetImg.naturalWidth) return;

    ctx.save();
    ctx.translate(Math.round(cx), Math.round(cy));
    const swimPulse = Math.sin(this.time * 5.2 + phase);
    const sx = (flipLeft ? -1 : 1) * (1 + swimPulse * 0.035);
    const sy = 1 - swimPulse * 0.035;
    ctx.rotate(Math.sin(this.time * 2.6 + phase) * 0.045);
    ctx.scale(sx, sy);

    const baseF = tpl.baseFilter ? `${tpl.baseFilter} ` : '';
    if (fish.variant === 'shiny') {
      ctx.filter = `${baseF}hue-rotate(135deg) saturate(1.28) brightness(1.06)`;
    } else if (fish.variant === 'chromatic') {
      const h = Math.round((this.time * 90 + phase * 40) % 360);
      ctx.filter = `${baseF}hue-rotate(${h}deg) saturate(1.45) brightness(1.12)`;
    } else if (baseF) {
      ctx.filter = baseF.trim();
    }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      SpriteAtlas.sheetImg,
      tpl.col * cs, tpl.row * cs, cs, cs,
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

    // 5. Sleek tapered bamboo fishing rod + cute raised kitten paw gripping the handle!
    const rodStartX = cx + 48, rodStartY = cy + 50;
    const rodTipX = cx + 174;
    const rodTipY = cy - 18 + (this.engine.state === 'BITE' ? Math.round(Math.sin(this.time * 26) * 5) : 0);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#4A2F1B';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(rodStartX, rodStartY); ctx.lineTo(rodTipX, rodTipY); ctx.stroke();
    ctx.strokeStyle = '#E6B95E';
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(rodStartX, rodStartY); ctx.lineTo(rodTipX, rodTipY); ctx.stroke();
    ctx.fillStyle = '#6E4726';
    for (const f of [0.22, 0.46, 0.70, 0.90]) {
      const jx = rodStartX + f * (rodTipX - rodStartX);
      const jy = rodStartY + f * (rodTipY - rodStartY);
      ctx.fillRect(Math.round(jx) - 1, Math.round(jy) - 1, 3, 3);
    }
    // Cute extended kitten forearm & white mitten paw holding the rod grip
    ctx.strokeStyle = '#2F2C36';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(cx + 42, cy + 52); ctx.lineTo(rodStartX + 12, rodStartY - 6); ctx.stroke();
    ctx.strokeStyle = '#D5D8E0';
    ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(cx + 42, cy + 52); ctx.lineTo(rodStartX + 12, rodStartY - 6); ctx.stroke();
    ctx.fillStyle = '#2F2C36';
    ctx.beginPath(); ctx.arc(rodStartX + 13, rodStartY - 7, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFFDF9';
    ctx.beginPath(); ctx.arc(rodStartX + 13, rodStartY - 7, 3.4, 0, Math.PI * 2); ctx.fill();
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

/**
 * 4. UI 交互绑定与桌面端实时互通
 */
const $ = id => document.getElementById(id);
const canvas = $('pixelCanvas');
const RARITY_LABELS = { common: '普通', rare: '稀有', epic: '史诗', legendary: '传说' };

function getChromaticDexCount() {
  let n = 0;
  for (const id of SPECIES_IDS) {
    if (engine.discovered.has(`${id}:chromatic`)) n++;
  }
  return n;
}

function getDiscoveredSpeciesCount() {
  let n = 0;
  for (const id of SPECIES_IDS) {
    if (engine.discovered.has(`${id}:normal`) || engine.discovered.has(`${id}:shiny`) || engine.discovered.has(`${id}:chromatic`)) n++;
  }
  return n;
}

function syncHud() {
  const discoveredSpecies = getDiscoveredSpeciesCount();
  const chromaCount = getChromaticDexCount();
  const unlocked = chromaCount >= TOTAL_SPECIES_COUNT || localStorage.getItem(NEON_UNLOCK_KEY) === '1';
  $('fishCoins').textContent = engine.coins;
  $('dexCount').textContent = `${discoveredSpecies}/${TOTAL_SPECIES_COUNT}`;
  $('footDex').textContent = `${discoveredSpecies}/${TOTAL_SPECIES_COUNT}`;
  $('footShiny').textContent = `${chromaCount}/${TOTAL_SPECIES_COUNT}`;
  $('footJumbo').textContent = engine.jumboCount;
  $('footTotal').textContent = engine.totalCaught;
  $('tankCount').textContent = `${engine.aquarium.length}/${engine.maxTankCapacity}`;
  $('bagCount').textContent = engine.inventory.length;
  $('rodLvlText').textContent = `竹竿 Lv.${engine.rodLevel}`;
  $('upgradeRodBtn').title = `点击升级鱼竿（需 ${engine.rodLevel * 60} 🐟）`;
  $('btnTimeMode').textContent = renderer.timeMode.icon;
  $('btnAutoMode').classList.toggle('active', engine.autoMode);
  $('autoModeText').textContent = engine.autoMode ? '挂机中' : '手动钓';
  const fill = $('chromaticFill');
  if (fill) fill.style.width = `${Math.min(100, (chromaCount / TOTAL_SPECIES_COUNT) * 100).toFixed(1)}%`;
  const sub = $('chromaticSub');
  if (sub) {
    sub.textContent = unlocked
      ? `🎉 已集齐 ${TOTAL_SPECIES_COUNT}/${TOTAL_SPECIES_COUNT} 炫彩鱼！已解锁「万象幻彩闪光键盘」`
      : `已收集 ${chromaCount}/${TOTAL_SPECIES_COUNT} 种炫彩鱼 · 集齐全部即可永久解锁`;
  }
  const eqBtn = $('btnEquipNeon');
  if (eqBtn) {
    eqBtn.disabled = !unlocked;
    eqBtn.textContent = unlocked ? '✨ 装备幻彩键盘' : `${chromaCount}/${TOTAL_SPECIES_COUNT}`;
  }
}

function renderInventory() {
  const drawer = $('inventoryDrawer');
  const tankSet = new Set(engine.aquarium.map(f => f.uid));
  drawer.innerHTML = engine.inventory.map(f => {
    const prefix = f.variant === 'chromatic' ? '✨' : f.variant === 'shiny' ? '🌟' : '🐟';
    const crown = f.jumbo ? ' 👑' : '';
    const inTank = tankSet.has(f.uid);
    return `<button type="button" class="fish-chip ${f.variant}${inTank ? ' in-tank' : ''}" data-uid="${f.uid}">${prefix} ${f.name}${crown} · ${f.weightKg}kg · ${f.sellPrice}🐟${inTank ? ' <span class="tank-dot">展缸中</span>' : ''}</button>`;
  }).join('');
}

function renderDex() {
  $('dexDrawer').innerHTML = Object.entries(SpriteAtlas.FISH_TEMPLATES).map(([id, tpl]) => {
    const gN = engine.discovered.has(`${id}:normal`);
    const gS = engine.discovered.has(`${id}:shiny`);
    const gC = engine.discovered.has(`${id}:chromatic`);
    return `<div class="dex-card">
      <div class="dex-title"><span>${tpl.name}</span><small style="color:#7C756B">${RARITY_LABELS[tpl.rarity]} · ${tpl.price}🐟</small></div>
      <div class="dex-badges">
        <span class="dex-b${gN ? ' got-normal' : ''}">普通</span>
        <span class="dex-b${gS ? ' got-shiny' : ''}">🌟异色</span>
        <span class="dex-b${gC ? ' got-chromatic' : ''}">✨炫彩</span>
      </div>
    </div>`;
  }).join('');
}

function openDrawer(tab = 'bag') {
  renderInventory();
  renderDex();
  syncHud();
  $('drawerBackdrop').hidden = false;
  document.querySelectorAll('.drawer-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  $('inventoryDrawer').hidden = tab !== 'bag';
  $('dexWrap').hidden = tab !== 'dex';
}

let tipTimer = null;
function showFishTooltip(ent, clientX, clientY) {
  const tt = $('fishTooltip');
  const rect = canvas.getBoundingClientRect();
  const tag = ent.fish.variant === 'chromatic' ? ' · ✨炫彩' : ent.fish.variant === 'shiny' ? ' · 🌟异色' : '';
  const crown = ent.fish.jumbo ? ' · 巨无霸 👑' : '';
  tt.textContent = `${ent.fish.name} · ${ent.fish.weightKg} kg${tag}${crown}`;
  tt.style.left = `${Math.max(85, Math.min(rect.width - 85, clientX - rect.left))}px`;
  tt.style.top = `${Math.max(46, clientY - rect.top)}px`;
  tt.hidden = false;
  clearTimeout(tipTimer);
  tipTimer = setTimeout(() => { tt.hidden = true; }, 2600);
}

const engine = new FishingEngine((ev) => {
  syncHud();
  if (ev.type === 'KEY_BOOST') {
    renderer.addFloatText('-0.4s', 352, 152, '#FFF3B0');
  } else if (ev.type === 'BITE_START') {
    $('biteCard').hidden = renderer.viewMode !== 'fishing';
    $('centerStatusChip').hidden = true;
  } else if (ev.type === 'BITE_MISSED' || ev.type === 'CAST_AGAIN') {
    $('biteCard').hidden = true;
    $('catchCard').hidden = true;
    $('centerStatusChip').hidden = renderer.viewMode !== 'fishing';
  } else if (ev.type === 'CAUGHT') {
    $('biteCard').hidden = true;
    $('centerStatusChip').hidden = true;
    const f = ev.fish;
    const tagEl = $('catchRarity');
    tagEl.textContent = RARITY_LABELS[f.rarity] || '普通';
    tagEl.className = `rarity-tag ${f.rarity}`;
    $('catchName').textContent = (f.variant === 'chromatic' ? '✨ ' : f.variant === 'shiny' ? '🌟 ' : '') + f.name;
    $('catchModeTag').textContent = ev.isManual ? '手钓' : '挂机';
    $('catchMeta').textContent = `${f.weightKg} kg · ${f.jumbo ? '巨无霸 👑' : '标准'} · ${ev.isNewDex ? '✨ 新图鉴解锁' : '已收录图鉴'}`;
    $('catchCard').hidden = renderer.viewMode !== 'fishing';
    renderInventory();
    renderDex();
  } else if (ev.type === 'SOLD') {
    if (ev.earned > 0) {
      $('walletBadge').classList.add('bump');
      setTimeout(() => $('walletBadge').classList.remove('bump'), 180);
      renderer.addFloatText(`+${ev.earned}🐟`, 320, 128, '#FFE58A');
    }
    renderInventory();
  } else if (ev.type === 'TANK_CHANGED') {
    renderInventory();
  }
});

const renderer = new StudioPixelRenderer(canvas, engine);
syncHud();
renderInventory();
renderDex();

function setViewMode(mode) {
  renderer.viewMode = mode;
  const isAq = mode === 'aquarium';
  $('btnSwitchView').textContent = isAq ? '去钓鱼' : '水族馆';
  $('aqBar').hidden = !isAq;
  $('fishTooltip').hidden = true;
  $('centerStatusChip').hidden = isAq || engine.state !== 'WAITING';
  $('biteCard').hidden = isAq || engine.state !== 'BITE';
  $('catchCard').hidden = isAq || engine.state !== 'CAUGHT_SHOW';
  $('footTip').textContent = isAq ? '轻点水面撒鱼食 · 点击鱼儿查看纪录' : '敲键加速咬钩 · 点水面提竿';
}

$('btnSwitchView').addEventListener('click', () => setViewMode(renderer.viewMode === 'fishing' ? 'aquarium' : 'fishing'));
$('btnCatchToTank').addEventListener('click', () => setViewMode('aquarium'));
$('btnToggleDex').addEventListener('click', () => openDrawer('dex'));
$('btnOpenBag').addEventListener('click', () => openDrawer('bag'));
$('btnAqBag').addEventListener('click', () => openDrawer('bag'));
$('btnCloseDrawer').addEventListener('click', () => { $('drawerBackdrop').hidden = true; });
$('btnEquipNeon')?.addEventListener('click', () => {
  api?.menuCommand?.({ type: 'set', key: 'keyboardNeon', value: true });
  renderer.addFloatText('🌈 已装备幻彩键盘!', 320, 120, '#F5D0FE');
});
$('drawerBackdrop').addEventListener('click', e => { if (e.target === $('drawerBackdrop')) $('drawerBackdrop').hidden = true; });

document.querySelectorAll('.drawer-tab').forEach(btn => {
  btn.addEventListener('click', () => openDrawer(btn.dataset.tab));
});
$('inventoryDrawer').addEventListener('click', e => {
  const chip = e.target.closest('.fish-chip[data-uid]');
  if (chip) engine.toggleInTank(chip.dataset.uid);
});

$('btnTimeMode').addEventListener('click', () => {
  engine.timeModeIdx = (engine.timeModeIdx + 1) % renderer.timeModes.length;
  engine.save();
  syncHud();
});
$('btnAutoMode').addEventListener('click', () => {
  engine.autoMode = !engine.autoMode;
  engine.save();
  syncHud();
});
$('feedBtn').addEventListener('click', () => renderer.spawnFood(320, 56));
$('sellCommonBtn').addEventListener('click', () => engine.sellCommonNormalFish());
$('upgradeRodBtn').addEventListener('click', () => {
  if (!engine.upgradeRod()) {
    renderer.addFloatText(`需${engine.rodLevel * 60}🐟`, 300, 120, '#FFD2D2');
  } else {
    renderer.addFloatText(`竹竿 Lv.${engine.rodLevel}!`, 300, 120, '#FFE58A');
  }
});

canvas.addEventListener('pointerdown', e => {
  if (renderer.viewMode === 'fishing' && engine.state === 'BITE') {
    engine.reel.holding = true;
  }
});
window.addEventListener('pointerup', () => {
  if (engine.reel) engine.reel.holding = false;
});
canvas.addEventListener('click', e => {
  const rect = canvas.getBoundingClientRect();
  const px = ((e.clientX - rect.left) / rect.width) * canvas.width;
  const py = ((e.clientY - rect.top) / rect.height) * canvas.height;
  if (renderer.viewMode === 'aquarium') {
    const hit = renderer.pickAquariumFish(px, py);
    if (hit) showFishTooltip(hit, e.clientX, e.clientY);
    else renderer.spawnFood(px, py);
  }
});

window.addEventListener('keydown', e => {
  if ((e.code === 'Space' || e.code === 'ArrowRight') && engine.state === 'BITE') {
    e.preventDefault();
    engine.reel.holding = true;
  } else if (!e.repeat) {
    engine.onKeyPress(false);
  }
});
window.addEventListener('keyup', e => {
  if (e.code === 'Space' || e.code === 'ArrowRight') {
    engine.reel.holding = false;
  }
});

// 真实桌面端同步
let lastFocusDone = null;
function applyDesktopState(st) {
  if (!st) return;
  if (typeof st.prefs?.coat === 'string' && st.prefs.coat) engine.coat = st.prefs.coat;
  if (Number.isFinite(st.wardrobe?.fish)) engine.coins = st.wardrobe.fish;
  if (Number.isFinite(st.stats?.todayKeys)) {
    const prev = engine.keyCount;
    engine.keyCount = st.stats.todayKeys;
    if (prev > 0 && engine.keyCount > prev) engine.onKeyPress(true);
  }
  const doneCount = st.stats?.focusSessions;
  if (Number.isFinite(doneCount)) {
    if (lastFocusDone !== null && doneCount > lastFocusDone) {
      engine.specialBait += (doneCount - lastFocusDone);
      engine.save();
    }
    lastFocusDone = doneCount;
  }
  syncHud();
}

if (api?.getMenuState) {
  api.getMenuState().then(applyDesktopState).catch(() => {});
  api.onMenuState?.(applyDesktopState);
  api.onInput?.(ev => { if (ev?.type === 'keydown') engine.onKeyPress(true); });
}

let lastTs = performance.now();
function loop(now) {
  const dt = Math.min(0.1, (now - lastTs) / 1000);
  lastTs = now;
  engine.tick(dt);
  if (renderer.viewMode === 'fishing') {
    if (engine.state === 'WAITING') {
      $('centerStatusChip').textContent = engine.autoMode
        ? `佛系挂机垂钓中... (${Math.ceil(engine.waitRemaining)}s)`
        : `静候鱼儿上钩... (${Math.ceil(engine.waitRemaining)}s)`;
    } else if (engine.state === 'BITE') {
      const r = engine.reel;
      $('biteCursor').style.left = `${r.fishPos.toFixed(1)}%`;
      const zone = $('biteZone');
      if (zone) {
        zone.style.left = `${r.barPos.toFixed(1)}%`;
        zone.style.width = `${r.barWidth.toFixed(1)}%`;
        zone.classList.toggle('hit', r.inZone);
      }
      const fill = $('biteProgFill');
      if (fill) fill.style.width = `${Math.max(0, Math.min(100, r.progress * 100)).toFixed(1)}%`;
      const title = $('biteTitle');
      if (title) {
        title.textContent = r.inZone
          ? '✨ 咬合中！保持鱼儿在金色区间内…'
          : (r.fishPos > r.barPos + r.barWidth ? '🐟 鱼儿向右游了！按住鼠标/空格向右追' : '🐟 鱼儿向左游了！松手向左追');
      }
    }
  }
  renderer.update(dt);
  renderer.render();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
