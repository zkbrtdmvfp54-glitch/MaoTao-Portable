const api = window.maotao || null;
const STORAGE_KEY = 'maotao.fishing.v1';

/**
 * 1. 程序化像素精灵烘焙器（2 帧摆尾动画 + 自动异色/炫彩色板）
 */
const SpriteBaker = (() => {
  const FISH_TEMPLATES = {
    clownfish: {
      name: '小丑鱼', rarity: 'common', price: 8, layer: 'top',
      grid1: [
        '....BBBB....',
        '..BBBBWBBB..',
        '.BBBBWWBBBBB',
        'BBBBBWWEBBBB',
        'BBBBBWWEBBBB',
        '.BBBBWWBBBBB',
        '..BBBBWBBB..',
        '....BBBB....'
      ],
      grid2: [
        '....BBBB....',
        '..BBBBWBBB..',
        '.BBBBWWBBBB.',
        'BBBBBWWEBBBB',
        'BBBBBWWEBBBB',
        '.BBBBWWBBBB.',
        '..BBBBWBBB..',
        '....BBBB....'
      ],
      normal: { B: '#FF7A2F', W: '#FFFFFF', E: '#1A1A1A' },
      shiny:  { B: '#FF7EB6', W: '#FFF5F9', E: '#1A1A1A' },
      chromatic: { B: '#A78BFA', W: '#FEF08A', E: '#1E1B4B' }
    },
    blue_tang: {
      name: '蓝雀鲷', rarity: 'rare', price: 24, layer: 'mid',
      grid1: [
        '...BBBBBB...',
        '.BBBBBBBBBB.',
        'BBBBBBBBBEBB',
        'BBBBBBBBBBBB',
        'BBBBBBBBBBBB',
        'BBBBBBBBBBBY',
        '.BBBBBBBBBY.',
        '...BBBBBB...'
      ],
      grid2: [
        '...BBBBBB...',
        '.BBBBBBBBBB.',
        'BBBBBBBBBEBB',
        'BBBBBBBBBBBB',
        'BBBBBBBBBBBB',
        'BBBBBBBBBBBB',
        '.BBBBBBBBBB.',
        '...BBBBBB...'
      ],
      normal: { B: '#2B7FFF', Y: '#FFD13B', E: '#111111' },
      shiny:  { B: '#34D399', Y: '#FEF08A', E: '#111111' },
      chromatic: { B: '#F472B6', Y: '#67E8F9', E: '#1E1B4B' }
    },
    gold_koi: {
      name: '皇冠锦鲤', rarity: 'epic', price: 75, layer: 'mid',
      grid1: [
        '....RRRR....',
        '..WWWWWWWW..',
        '.WWWRRWWWEW.',
        'WWWWWRRWWWWW',
        'WWWWWWWWWWWR',
        '.WWWWWWWWWR.',
        '..WWWWWWWW..',
        '....RRRR....'
      ],
      grid2: [
        '....RRRR....',
        '..WWWWWWWW..',
        '.WWWRRWWWEW.',
        'WWWWWRRWWWWW',
        'WWWWWWWWWWWW',
        '.WWWWWWWWWW.',
        '..WWWWWWWW..',
        '....RRRR....'
      ],
      normal: { W: '#FFFDF7', R: '#F43F5E', E: '#1E1E1E' },
      shiny:  { W: '#27272A', R: '#FBBF24', E: '#FFFFFF' },
      chromatic: { W: '#E0F2FE', R: '#C084FC', E: '#1E1B4B' }
    },
    jellyfish: {
      name: '月光水母', rarity: 'legendary', price: 220, layer: 'top',
      grid1: [
        '...BBBBBB...',
        '..BBBBBBBB..',
        '.BBBBEBEBBB.',
        '.BBBBBBBBBB.',
        '..T..T..T...',
        '.T...T...T..',
        '..T..T..T...',
        '............'
      ],
      grid2: [
        '...BBBBBB...',
        '..BBBBBBBB..',
        '.BBBBEBEBBB.',
        '.BBBBBBBBBB.',
        '..T..T..T...',
        '...T.T.T....',
        '....T.T.....',
        '............'
      ],
      normal: { B: '#A78BFA', T: '#DDD6FE', E: '#FFFFFF' },
      shiny:  { B: '#38BDF8', T: '#BAE6FD', E: '#FEF08A' },
      chromatic: { B: '#F9A8D4', T: '#A5F3FC', E: '#FEF08A' }
    },
    crab: {
      name: '沙滩小蟹', rarity: 'rare', price: 30, layer: 'bottom',
      grid1: [
        '.C........C.',
        'CC.BBBBBB.CC',
        '.BBBBBBBBBB.',
        '.BBBEBBBEBB.',
        '.BBBBBBBBBB.',
        '..B.B..B.B..',
        '.B..B..B..B.',
        '............'
      ],
      grid2: [
        '.C........C.',
        'CC.BBBBBB.CC',
        '.BBBBBBBBBB.',
        '.BBBEBBBEBB.',
        '.BBBBBBBBBB.',
        '.B..B..B..B.',
        '..B.B..B.B..',
        '............'
      ],
      normal: { B: '#EF4444', C: '#F87171', E: '#111111' },
      shiny:  { B: '#F59E0B', C: '#FCD34D', E: '#111111' },
      chromatic: { B: '#818CF8', C: '#F472B6', E: '#FFFFFF' }
    }
  };

  const cache = {};
  function bakeSingleFrame(grid, palette) {
    const h = grid.length;
    const w = grid[0].length;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const ch = grid[y][x];
        if (ch !== '.' && palette[ch]) {
          ctx.fillStyle = palette[ch];
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    return c;
  }

  function getSprites(speciesId, variant) {
    const key = `${speciesId}_${variant}`;
    if (cache[key]) return cache[key];
    const tpl = FISH_TEMPLATES[speciesId] || FISH_TEMPLATES.clownfish;
    const pal = variant === 'chromatic' ? (tpl.chromatic || tpl.shiny) : variant === 'shiny' ? tpl.shiny : tpl.normal;
    cache[key] = [bakeSingleFrame(tpl.grid1, pal), bakeSingleFrame(tpl.grid2, pal)];
    return cache[key];
  }

  return { FISH_TEMPLATES, getSprites };
})();

/**
 * 2. 挂机钓鱼与数据引擎（支持持久化存档 & 真实桌面小鱼干联动）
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
    this.themeIdx = 0;

    this.state = 'WAITING';
    this.waitMax = 12.0;
    this.waitRemaining = 10.0;
    this.biteTimer = 0;
    this.keyBoostWindow = 0;

    this.inventory = [];
    this.aquarium = [];
    this.discovered = new Set();
    this.maxTankCapacity = 12;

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
      this.themeIdx = Number(d.themeIdx) || 0;
      if (!api && Number.isFinite(d.localCoins)) this.coins = d.localCoins;
      this.inventory = d.inventory.slice(0, 60);
      const tankIds = new Set(Array.isArray(d.aquariumUids) ? d.aquariumUids : []);
      this.aquarium = this.inventory.filter(f => tankIds.has(f.uid)).slice(0, this.maxTankCapacity);
      this.discovered = new Set(Array.isArray(d.discovered) ? d.discovered : []);
      for (const f of this.inventory) this.discovered.add(`${f.speciesId}:${f.variant}`);
      this.waitMax = Math.max(4.5, 12.0 - (this.rodLevel - 1) * 1.1);
      this.waitRemaining = this.waitMax;
      return true;
    } catch {
      return false;
    }
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        rodLevel: this.rodLevel,
        specialBait: this.specialBait,
        pityShiny: this.pityShiny,
        pityChromatic: this.pityChromatic,
        themeIdx: this.themeIdx,
        localCoins: this.coins,
        inventory: this.inventory.slice(0, 60),
        aquariumUids: this.aquarium.map(f => f.uid),
        discovered: [...this.discovered]
      }));
    } catch {}
  }

  seedInitialFish() {
    const starters = [
      { speciesId: 'clownfish', variant: 'normal' },
      { speciesId: 'blue_tang', variant: 'shiny' },
      { speciesId: 'gold_koi', variant: 'chromatic' },
      { speciesId: 'crab', variant: 'normal' }
    ];
    starters.forEach(s => {
      const fish = this.createFishInstance(s.speciesId, s.variant);
      this.inventory.push(fish);
      this.aquarium.push(fish);
      this.discovered.add(`${fish.speciesId}:${fish.variant}`);
    });
  }

  createFishInstance(speciesId, forcedVariant = null) {
    const tpl = SpriteBaker.FISH_TEMPLATES[speciesId];
    let variant = forcedVariant;
    if (!variant) {
      this.pityShiny++;
      this.pityChromatic++;
      const roll = Math.random();
      if (roll < 0.04 || this.pityChromatic >= 80) {
        variant = 'chromatic';
        this.pityChromatic = 0;
      } else if (roll < 0.16 || this.pityShiny >= 25) {
        variant = 'shiny';
        this.pityShiny = 0;
      } else {
        variant = 'normal';
      }
    }
    const mult = variant === 'chromatic' ? 5 : variant === 'shiny' ? 2.5 : 1;
    return {
      uid: Math.random().toString(36).slice(2, 9),
      speciesId,
      name: tpl.name,
      rarity: tpl.rarity,
      variant,
      layer: tpl.layer,
      sellPrice: Math.round(tpl.price * mult)
    };
  }

  tick(dt) {
    if (this.state === 'WAITING') {
      this.waitRemaining -= dt;
      if (this.waitRemaining <= 0) {
        this.state = 'BITE';
        this.biteTimer = 2.6;
        this.onUpdate({ type: 'BITE_START' });
      }
    } else if (this.state === 'BITE') {
      this.biteTimer -= dt;
      if (this.biteTimer <= 0) {
        this.resolveCatch(false);
      }
    }
  }

  onKeyPress(fromGlobal = false) {
    if (!fromGlobal) this.keyCount++;
    if (this.state === 'WAITING' && this.keyBoostWindow < this.waitMax * 0.5) {
      const shave = 0.35;
      this.waitRemaining = Math.max(0.4, this.waitRemaining - shave);
      this.keyBoostWindow += shave;
      this.onUpdate({ type: 'KEY_BOOST', shave });
    } else {
      this.onUpdate({ type: 'KEY_ONLY' });
    }
  }

  manualHook() {
    if (this.state === 'BITE') this.resolveCatch(true);
  }

  resolveCatch(isPerfectManual) {
    const pool = ['clownfish', 'clownfish', 'blue_tang', 'crab', 'gold_koi', 'jellyfish'];
    let idx = Math.floor(Math.random() * pool.length);
    const usedBait = this.specialBait > 0;
    if (usedBait) this.specialBait = Math.max(0, this.specialBait - 1);
    if (usedBait || isPerfectManual) idx = Math.min(pool.length - 1, idx + 1);

    const fish = this.createFishInstance(pool[idx]);
    this.inventory.unshift(fish);
    if (this.inventory.length > 60) this.inventory.pop();
    this.discovered.add(`${fish.speciesId}:${fish.variant}`);

    if (this.aquarium.length < this.maxTankCapacity && (fish.variant !== 'normal' || fish.rarity !== 'common')) {
      this.aquarium.push(fish);
    }

    this.state = 'WAITING';
    this.waitMax = Math.max(4.5, 12.0 - (this.rodLevel - 1) * 1.1);
    this.waitRemaining = this.waitMax;
    this.keyBoostWindow = 0;
    this.save();

    this.onUpdate({ type: 'CAUGHT', fish, isPerfectManual });
  }

  toggleInTank(uid) {
    const idx = this.aquarium.findIndex(f => f.uid === uid);
    if (idx >= 0) {
      this.aquarium.splice(idx, 1);
      this.save();
      this.onUpdate({ type: 'TANK_CHANGED', action: 'removed' });
      return 'removed';
    }
    if (this.aquarium.length >= this.maxTankCapacity) {
      this.onUpdate({ type: 'TANK_FULL' });
      return 'full';
    }
    const fish = this.inventory.find(f => f.uid === uid);
    if (fish) {
      this.aquarium.push(fish);
      this.save();
      this.onUpdate({ type: 'TANK_CHANGED', action: 'added', fish });
      return 'added';
    }
    return 'none';
  }

  sellCommonNormalFish() {
    let earned = 0;
    const kept = [];
    for (const f of this.inventory) {
      const inTank = this.aquarium.some(t => t.uid === f.uid);
      if (f.variant === 'normal' && f.rarity === 'common' && !inTank) {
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
    this.waitMax = Math.max(4.5, 12.0 - (this.rodLevel - 1) * 1.1);
    api?.menuCommand?.({ type: 'fishingAdjustFish', value: -cost });
    this.save();
    this.onUpdate({ type: 'ROD_UPGRADED', nextCost: this.rodLevel * 60 });
    return true;
  }
}

/**
 * 3. 像素渲染器（垂钓池 + 动态海洋馆）
 */
class PixelTankRenderer {
  constructor(canvas, engine) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.engine = engine;

    this.viewMode = 'fishing';
    this.themes = [
      { name: '珊瑚浅海', top: '#2B6CB0', bot: '#1A365D', sand: '#E6CCB2' },
      { name: '极简玻璃', top: '#4A7C89', bot: '#2C5364', sand: '#D8D4C8' },
      { name: '深海秘境', top: '#1E1B4B', bot: '#090D16', sand: '#312E81' }
    ];
    this.themeIdx = engine.themeIdx % this.themes.length;

    this.swimEntities = new Map();
    this.pellets = [];
    this.sparkles = [];
    this.floatTexts = [];
    this.time = 0;
  }

  syncAquariumEntities() {
    const activeIds = new Set(this.engine.aquarium.map(f => f.uid));
    for (const uid of this.swimEntities.keys()) {
      if (!activeIds.has(uid)) this.swimEntities.delete(uid);
    }
    for (const fish of this.engine.aquarium) {
      if (!this.swimEntities.has(fish.uid)) {
        const yRange = fish.layer === 'top' ? [16, 30] : fish.layer === 'bottom' ? [62, 65] : [32, 54];
        this.swimEntities.set(fish.uid, {
          fish,
          x: 20 + Math.random() * 120,
          y: yRange[0] + Math.random() * (yRange[1] - yRange[0]),
          baseY: yRange[0] + Math.random() * (yRange[1] - yRange[0]),
          vx: (Math.random() > 0.5 ? 1 : -1) * (fish.layer === 'bottom' ? 6 : 12 + Math.random() * 8),
          phase: Math.random() * Math.PI * 2,
          animTimer: 0,
          frame: 0
        });
      }
    }
  }

  spawnFood(px, py) {
    for (let i = 0; i < 4; i++) {
      this.pellets.push({
        x: Math.max(10, Math.min(154, px + (Math.random() - 0.5) * 14)),
        y: Math.max(12, py),
        vy: 7 + Math.random() * 3
      });
    }
  }

  addFloatText(text, x, y, color = '#FFF') {
    this.floatTexts.push({ text, x, y, life: 1.0, color });
  }

  update(dt) {
    this.time += dt;
    this.syncAquariumEntities();

    for (let i = this.pellets.length - 1; i >= 0; i--) {
      const p = this.pellets[i];
      p.y += p.vy * dt;
      if (p.y > 68) this.pellets.splice(i, 1);
    }

    for (const ent of this.swimEntities.values()) {
      ent.animTimer += dt;
      if (ent.animTimer > 0.25) {
        ent.animTimer = 0;
        ent.frame = 1 - ent.frame;
      }

      let targetPellet = null;
      if (this.pellets.length > 0 && ent.fish.layer !== 'bottom') targetPellet = this.pellets[0];

      if (targetPellet) {
        const dx = targetPellet.x - ent.x;
        const dy = targetPellet.y - ent.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 4) {
          this.pellets.shift();
          this.addFloatText('♥', ent.x, ent.y - 4, '#FF8FA3');
        } else {
          ent.vx = Math.sign(dx) * 22;
          ent.x += ent.vx * dt;
          ent.y += Math.sign(dy) * 14 * dt;
        }
      } else {
        ent.x += ent.vx * dt;
        if (ent.x < 12) { ent.x = 12; ent.vx = Math.abs(ent.vx); }
        if (ent.x > 142) { ent.x = 142; ent.vx = -Math.abs(ent.vx); }
        if (ent.fish.layer !== 'bottom') {
          ent.y = ent.baseY + Math.sin(this.time * 2.4 + ent.phase) * 2.5;
        }
      }

      if (ent.fish.variant === 'chromatic' && Math.random() < 0.25) {
        this.sparkles.push({ x: ent.x + 5, y: ent.y + 3, life: 0.7, hue: (this.time * 180) % 360 });
      }
    }

    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      this.sparkles[i].y -= 5 * dt;
      this.sparkles[i].life -= dt;
      if (this.sparkles[i].life <= 0) this.sparkles.splice(i, 1);
    }
    for (let i = this.floatTexts.length - 1; i >= 0; i--) {
      this.floatTexts[i].y -= 10 * dt;
      this.floatTexts[i].life -= dt;
      if (this.floatTexts[i].life <= 0) this.floatTexts.splice(i, 1);
    }
  }

  render() {
    const ctx = this.ctx;
    const W = 164, H = 78;
    ctx.clearRect(0, 0, W, H);
    if (this.viewMode === 'fishing') this.renderFishingScene(ctx, W, H);
    else this.renderAquariumScene(ctx, W, H);

    ctx.font = 'bold 7px monospace';
    for (const ft of this.floatTexts) {
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
    }
  }

  renderFishingScene(ctx, W, H) {
    ctx.fillStyle = '#FCE7C8';
    ctx.fillRect(0, 0, W, 42);
    ctx.fillStyle = '#F9C784';
    ctx.fillRect(118, 12, 16, 16);

    ctx.fillStyle = '#2A6F97';
    ctx.fillRect(0, 42, W, 36);
    ctx.fillStyle = '#468FAF';
    for (let x = 0; x < W; x += 18) {
      const waveX = (x + Math.floor(this.time * 8)) % W;
      ctx.fillRect(waveX, 46, 8, 1);
      ctx.fillRect((waveX + 7) % W, 56, 6, 1);
    }

    ctx.fillStyle = '#6F4E37';
    ctx.fillRect(0, 38, 42, 6);
    ctx.fillRect(8, 44, 4, 34);
    ctx.fillRect(30, 44, 4, 34);

    const catBob = Math.floor(this.time * 2) % 2;
    ctx.fillStyle = '#E08A2E';
    ctx.fillRect(22, 27 + catBob, 10, 11);
    ctx.fillRect(23, 21 + catBob, 8, 6);
    ctx.fillRect(23, 19 + catBob, 2, 2);
    ctx.fillRect(29, 19 + catBob, 2, 2);

    ctx.fillStyle = '#3D2B1F';
    ctx.fillRect(32, 26 + catBob, 14, 1);
    ctx.fillRect(46, 24 + catBob, 12, 1);

    const bobberY = this.engine.state === 'BITE'
      ? 43 + (Math.floor(this.time * 16) % 2) * 2
      : 41 + Math.floor(Math.sin(this.time * 3));

    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillRect(58, 25 + catBob, 1, bobberY - (25 + catBob));
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(57, bobberY, 3, 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(57, bobberY + 2, 3, 1);

    if (this.engine.state === 'BITE') {
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(56, 27, 5, 9);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(58, 29, 1, 4);
      ctx.fillRect(58, 34, 1, 1);
    }
  }

  renderAquariumScene(ctx, W, H) {
    const theme = this.themes[this.themeIdx];
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, theme.top);
    grad.addColorStop(1, theme.bot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = theme.sand;
    ctx.fillRect(0, 70, W, 8);
    ctx.fillStyle = '#2D936C';
    const sway = Math.floor(Math.sin(this.time * 2) * 1.5);
    [16, 48, 132, 148].forEach((wx, idx) => {
      const h = idx % 2 === 0 ? 14 : 10;
      ctx.fillRect(wx + sway, 70 - h, 2, h);
    });

    ctx.fillStyle = '#FBBF24';
    for (const p of this.pellets) ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2);

    for (const ent of this.swimEntities.values()) {
      const sprites = SpriteBaker.getSprites(ent.fish.speciesId, ent.fish.variant);
      const sprite = sprites[ent.frame];
      ctx.save();
      ctx.translate(Math.round(ent.x), Math.round(ent.y));
      if (ent.vx < 0) {
        ctx.scale(-1, 1);
        ctx.drawImage(sprite, -sprite.width, 0);
      } else {
        ctx.drawImage(sprite, 0, 0);
      }
      ctx.restore();
    }

    for (const sp of this.sparkles) {
      ctx.fillStyle = `hsl(${sp.hue}, 95%, 72%)`;
      ctx.fillRect(Math.round(sp.x), Math.round(sp.y), 1, 1);
    }
  }
}

/**
 * 4. UI 绑定与桌面端实时互通
 */
const $ = id => document.getElementById(id);
const canvas = $('pixelCanvas');
const statusBadge = $('fmStatusBadge');
const toastEl = $('catchToast');
let toastTimer = null;

function showToast(text) {
  toastEl.textContent = text;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
}

function syncHud() {
  $('fishCoins').textContent = engine.coins;
  $('keyCountText').textContent = engine.keyCount.toLocaleString();
  $('tankCount').textContent = engine.aquarium.length;
  $('bagCount').textContent = engine.inventory.length;
  $('dexCount').textContent = engine.discovered.size;
  $('rodLvlText').textContent = `Lv.${engine.rodLevel}`;
  $('baitCountText').textContent = engine.specialBait;
  $('upgradeRodBtn').textContent = `升竿 ${engine.rodLevel * 60}🐟`;
}

function renderInventory() {
  const drawer = $('inventoryDrawer');
  const tankSet = new Set(engine.aquarium.map(f => f.uid));
  if (!engine.inventory.length) {
    drawer.innerHTML = '<div class="fi-empty">鱼篓空空如也，稍等片刻就会咬钩哦～</div>';
    return;
  }
  drawer.innerHTML = engine.inventory.map(f => {
    const prefix = f.variant === 'chromatic' ? '✨' : f.variant === 'shiny' ? '🌟' : '🐟';
    const inTank = tankSet.has(f.uid);
    return `<button type="button" class="fish-chip ${f.variant}${inTank ? ' in-tank' : ''}" data-uid="${f.uid}" title="${inTank ? '点击撤出海洋馆' : '点击放入海洋馆展示'}">${prefix} ${f.name} · ${f.sellPrice}🐟${inTank ? ' <span class="tank-dot">缸中</span>' : ''}</button>`;
  }).join('');
}

function renderDex() {
  const dex = $('dexDrawer');
  dex.innerHTML = Object.entries(SpriteBaker.FISH_TEMPLATES).map(([id, tpl]) => {
    const gN = engine.discovered.has(`${id}:normal`);
    const gS = engine.discovered.has(`${id}:shiny`);
    const gC = engine.discovered.has(`${id}:chromatic`);
    return `<div class="dex-card">
      <div class="dex-title"><span>${tpl.name}</span><small style="color:#7A776E">${tpl.price}🐟</small></div>
      <div class="dex-badges">
        <span class="dex-b${gN ? ' got-normal' : ''}">普通</span>
        <span class="dex-b${gS ? ' got-shiny' : ''}">🌟异色</span>
        <span class="dex-b${gC ? ' got-chromatic' : ''}">✨炫彩</span>
      </div>
    </div>`;
  }).join('');
}

const engine = new FishingEngine((event) => {
  syncHud();
  if (event.type === 'KEY_BOOST') {
    renderer.addFloatText('-0.35s', 52, 22, '#FFF3B0');
  } else if (event.type === 'BITE_START') {
    statusBadge.textContent = '❗ 咬钩啦 (点水面)';
    statusBadge.classList.add('bite');
  } else if (event.type === 'CAUGHT') {
    statusBadge.classList.remove('bite');
    const tag = event.fish.variant === 'chromatic' ? '✨炫彩' : event.fish.variant === 'shiny' ? '🌟异色' : '';
    showToast(`钓到 ${tag}${event.fish.name} (${event.fish.sellPrice}🐟)`);
    renderInventory();
    renderDex();
  } else if (event.type === 'SOLD') {
    showToast(event.earned > 0 ? `出售普通鱼获得 +${event.earned} 🐟` : '暂无可出售的普通鱼');
    if (event.earned > 0) {
      $('walletBadge').classList.add('bump');
      setTimeout(() => $('walletBadge').classList.remove('bump'), 180);
    }
    renderInventory();
  } else if (event.type === 'TANK_CHANGED') {
    showToast(event.action === 'added' ? `已将 ${event.fish.name} 放入海洋馆` : '已从海洋馆收回鱼篓');
    renderInventory();
  } else if (event.type === 'TANK_FULL') {
    showToast('海洋馆已满（12/12），可先点鱼收回鱼篓');
  }
});

const renderer = new PixelTankRenderer(canvas, engine);
syncHud();
renderInventory();
renderDex();

function switchView(mode) {
  renderer.viewMode = mode;
  document.querySelectorAll('.hud-tab[data-view]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.view === mode);
  });
}

document.querySelectorAll('.hud-tab[data-view]').forEach(btn => {
  btn.addEventListener('click', () => switchView(btn.dataset.view));
});

document.querySelectorAll('.fi-subtab').forEach(btn => {
  btn.addEventListener('click', () => {
    const panel = btn.dataset.panel;
    document.querySelectorAll('.fi-subtab').forEach(b => b.classList.toggle('active', b === btn));
    $('inventoryDrawer').hidden = panel !== 'bag';
    $('dexDrawer').hidden = panel !== 'dex';
    $('lowerHint').textContent = panel === 'bag' ? '点击鱼卡片可入缸/撤出' : '集齐普通/异色/炫彩全图鉴';
  });
});

$('inventoryDrawer').addEventListener('click', (e) => {
  const chip = e.target.closest('.fish-chip[data-uid]');
  if (!chip) return;
  engine.toggleInTank(chip.dataset.uid);
});

canvas.addEventListener('click', (e) => {
  const rect = canvas.getBoundingClientRect();
  const px = ((e.clientX - rect.left) / rect.width) * 164;
  const py = ((e.clientY - rect.top) / rect.height) * 78;
  if (renderer.viewMode === 'fishing') engine.manualHook();
  else renderer.spawnFood(px, py);
});

$('feedBtn').addEventListener('click', () => {
  switchView('aquarium');
  renderer.spawnFood(82, 16);
});

$('themeBtn').addEventListener('click', () => {
  switchView('aquarium');
  renderer.themeIdx = (renderer.themeIdx + 1) % renderer.themes.length;
  engine.themeIdx = renderer.themeIdx;
  engine.save();
  showToast(`已切换：${renderer.themes[renderer.themeIdx].name}`);
});

$('sellCommonBtn').addEventListener('click', () => engine.sellCommonNormalFish());
$('upgradeRodBtn').addEventListener('click', () => {
  if (!engine.upgradeRod()) showToast('小鱼干不足，继续挂机钓鱼吧！');
});

window.addEventListener('keydown', () => engine.onKeyPress(false));

// 与桌面端真实小鱼干余额、今日敲键、全局按键事件同步
let lastFocusDone = null;
function applyDesktopState(st) {
  if (!st) return;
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
      showToast('完成专注！获得 +1 份特级鱼饵');
    }
    lastFocusDone = doneCount;
  }
  syncHud();
}

if (api?.getMenuState) {
  api.getMenuState().then(applyDesktopState).catch(() => {});
  api.onMenuState?.(applyDesktopState);
  api.onInput?.((ev) => {
    if (ev?.type === 'keydown') engine.onKeyPress(true);
  });
}

let lastTs = performance.now();
function loop(now) {
  const dt = Math.min(0.1, (now - lastTs) / 1000);
  lastTs = now;
  engine.tick(dt);
  if (engine.state === 'WAITING') {
    statusBadge.textContent = `自动垂钓 · ${Math.ceil(engine.waitRemaining)}s`;
  }
  renderer.update(dt);
  renderer.render();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
