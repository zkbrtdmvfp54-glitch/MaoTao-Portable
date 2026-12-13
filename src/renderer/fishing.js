const api = window.maotao || null;
const STORAGE_KEY = 'maotao.fishing.v2';

/**
 * 1. 高精 16-bit 描边像素生物精灵烘焙器（8 种海洋生物 × 普通/异色/炫彩 × 2 帧动画 + 皇冠）
 */
const SpriteBaker = (() => {
  // O = 深色描边, H = 高光, B = 主色, S = 阴影/肚皮, A = 强调色/条纹, E = 眼睛, C = 腮红, W = 纯白
  const FISH_TEMPLATES = {
    clownfish: {
      name: '橙白小丑鱼', rarity: 'common', price: 10, baseKg: 0.18, layer: 'top',
      grid1: [
        '.....OOOOOO.....',
        '...OOHHBBWBOO...',
        '..OHHBBBWWBBBO..',
        '.OOBBWWBBBBBBBOO',
        'OOBBBWWBBBEWBBBO',
        'OOBBBWWBBBCBBBBO',
        '.OOBBWWBBBBBBBOO',
        '..OOBBBBWWBBBO..',
        '...OOBBBWWBOO...',
        '.....OOOOOO.....',
      ],
      grid2: [
        '.....OOOOOO.....',
        '...OOHHBBWBOO...',
        '..OHHBBBWWBBBO..',
        '.OOBBWWBBBBBBBO.',
        'OOBBBWWBBBEWBBBO',
        'OOBBBWWBBBCBBBBO',
        '.OOBBWWBBBBBBBO.',
        '..OOBBBBWWBBBO..',
        '...OOBBBWWBOO...',
        '.....OOOOOO.....',
      ],
      normal:    { O: '#3B2320', H: '#FFB36B', B: '#FF7833', W: '#FFFDF7', E: '#1B1924', C: '#FF9EAA' },
      shiny:     { O: '#4A2338', H: '#FFC2E2', B: '#FF6FA8', W: '#FFF8FC', E: '#1B1924', C: '#FFE08A' },
      chromatic: { O: '#342556', H: '#A5F3FC', B: '#C084FC', W: '#FEF9C3', E: '#1E1B4B', C: '#F472B6' }
    },
    blue_tang: {
      name: '蓝雀鲷', rarity: 'rare', price: 26, baseKg: 0.36, layer: 'mid',
      grid1: [
        '....OOOOOOOO....',
        '..OOHHBBBBBBBO..',
        '.OHHBBBBBBBBAAO.',
        'OOBBBBBBBBEWAAAO',
        'OOBBBBBBBBCBAAAO',
        'OOBBBBBBBBBAAAO.',
        '.OOBBBBBBBBAAO..',
        '..OOSSSSSSAAO...',
        '....OOOOOOOO....',
      ],
      grid2: [
        '....OOOOOOOO....',
        '..OOHHBBBBBBBO..',
        '.OHHBBBBBBBBAAO.',
        'OOBBBBBBBBEWAAO.',
        'OOBBBBBBBBCBAAAO',
        'OOBBBBBBBBBAAO..',
        '.OOBBBBBBBBAAO..',
        '..OOSSSSSSAAO...',
        '....OOOOOOOO....',
      ],
      normal:    { O: '#1E2542', H: '#74B9FF', B: '#3478F6', S: '#2352B8', A: '#FFD447', W: '#FFFFFF', E: '#141726', C: '#FF9EBB' },
      shiny:     { O: '#1B3B36', H: '#86EFAC', B: '#22C58B', S: '#158C63', A: '#FEF08A', W: '#FFFFFF', E: '#141726', C: '#FDA4AF' },
      chromatic: { O: '#332258', H: '#F9A8D4', B: '#818CF8', S: '#6366F1', A: '#67E8F9', W: '#FFFFFF', E: '#1E1B4B', C: '#FDE047' }
    },
    gold_koi: {
      name: '皇冠锦鲤', rarity: 'epic', price: 78, baseKg: 1.45, layer: 'mid',
      grid1: [
        '......OOOOOO......',
        '...OOOHHWWWWOOO...',
        '..OHHWWAAWWWWBBO..',
        '.OOWWWAAAWWWBBBOO.',
        'OOWWWWWWWWEWBBBBOO',
        'OOWWAAWWWCWBBBBBO.',
        '.OOWWAAWWWWBBBBOO.',
        '..OOWWWWWWWBBBO...',
        '...OOSSSSSSOOO....',
        '......OOOOOO......',
      ],
      grid2: [
        '......OOOOOO......',
        '...OOOHHWWWWOOO...',
        '..OHHWWAAWWWWBBO..',
        '.OOWWWAAAWWWBBBO..',
        'OOWWWWWWWWEWBBBBOO',
        'OOWWAAWWWCWBBBBBOO',
        '.OOWWAAWWWWBBBO...',
        '..OOWWWWWWWBBBO...',
        '...OOSSSSSSOOO....',
        '......OOOOOO......',
      ],
      normal:    { O: '#4A2C20', H: '#FFFFFF', W: '#FFFDF5', S: '#EADCC4', A: '#F4434A', B: '#FFBA49', E: '#1E1B18', C: '#FFA6B8' },
      shiny:     { O: '#18181B', H: '#52525B', W: '#2E2E36', S: '#1F1F25', A: '#FBBF24', B: '#F59E0B', E: '#FFFDF5', C: '#F87171' },
      chromatic: { O: '#352256', H: '#FFFFFF', W: '#E0F2FE', S: '#C7D2FE', A: '#F472B6', B: '#A78BFA', E: '#1E1B4B', C: '#FDE047' }
    },
    jellyfish: {
      name: '玻璃水母', rarity: 'legendary', price: 210, baseKg: 1.24, layer: 'top',
      grid1: [
        '....OOOOOO....',
        '..OOHHBBBBOO..',
        '.OHHBBBBBBBBO.',
        'OOBBBBBBBBBBBO',
        'OOBBEWBBBEWBBO',
        'OOBBCBBBBBCBB0',
        '.OSSSSSSSSSSO.',
        '..O.OO..OO.O..',
        '..O..O..O..O..',
        '.O...O..O...O.',
        '..O..O..O..O..',
        '.....O..O.....',
      ],
      grid2: [
        '....OOOOOO....',
        '..OOHHBBBBOO..',
        '.OHHBBBBBBBBO.',
        'OOBBBBBBBBBBBO',
        'OOBBEWBBBEWBBO',
        'OOBBCBBBBBCBBO',
        '.OSSSSSSSSSSO.',
        '..O..O..O..O..',
        '...O.O..O.O...',
        '..O..O..O..O..',
        '...O....O.....',
        '..............',
      ],
      normal:    { O: '#483D78', H: '#F3EEFF', B: '#B8A9F8', S: '#E2D9FF', W: '#FFFFFF', E: '#241E42', C: '#FFA8C8', '0': '#483D78' },
      shiny:     { O: '#1E4E6E', H: '#F0FDFF', B: '#7DD3FC', S: '#BAE6FD', W: '#FFFFFF', E: '#0F2940', C: '#FDE047', '0': '#1E4E6E' },
      chromatic: { O: '#4C2864', H: '#FFF0FA', B: '#F472B6', S: '#A5F3FC', W: '#FFFFFF', E: '#2A1642', C: '#FEF08A', '0': '#4C2864' }
    },
    puffer: {
      name: '粉红小河豚', rarity: 'rare', price: 34, baseKg: 0.52, layer: 'top',
      grid1: [
        '...OOOOOOOO...',
        '..OHHBBBBBBO..',
        '.OHBBBBBBBBBO.',
        'OOBBBBBBEWBBBO',
        'OOBBBBBBCCBBBO',
        'OOBBBBBBBBBBBO',
        'OOBSSSSSSSSBBO',
        '.OSSSSSSSSSSO.',
        '..OOSSSSSSOO..',
        '....OOOOOO....',
      ],
      grid2: [
        '...OOOOOOOO...',
        '..OHHBBBBBBO..',
        '.OHBBBBBBBBBO.',
        'OOBBBBBBEWBBBO',
        'OOBBBBBBCCBBBO',
        'OOBBBBBBBBBBBO',
        '.OSSSSSSSSSSO.',
        '.OSSSSSSSSSSO.',
        '..OOSSSSSSOO..',
        '....OOOOOO....',
      ],
      normal:    { O: '#58293A', H: '#FFD4E2', B: '#F47EA0', S: '#FFF3E6', W: '#FFFFFF', E: '#241820', C: '#FF5C8A' },
      shiny:     { O: '#4C3D18', H: '#FEF9C3', B: '#FACC15', S: '#FFFBEB', W: '#FFFFFF', E: '#241820', C: '#FB7185' },
      chromatic: { O: '#3B2558', H: '#E0F2FE', B: '#C084FC', S: '#F5F3FF', W: '#FFFFFF', E: '#1E1B4B', C: '#67E8F9' }
    },
    seahorse: {
      name: '黄金小海马', rarity: 'epic', price: 88, baseKg: 0.28, layer: 'mid',
      grid1: [
        '....OOOO....',
        '...OHHBBO...',
        '..OHBBEWBO..',
        '..OBBCCCBOO.',
        '...OOBBBOO..',
        '..OOHBBBO...',
        '..OOBBBBO...',
        '...OOBBBO...',
        '....OBBBO...',
        '...OOBBO....',
        '...OOBO.....',
        '....OO......',
      ],
      grid2: [
        '....OOOO....',
        '...OHHBBO...',
        '..OHBBEWBO..',
        '..OBBCCCBOO.',
        '...OOBBBOO..',
        '..OOHBBBO...',
        '..OOBBBBO...',
        '...OOBBBO...',
        '....OBBBO...',
        '....OBBO....',
        '...OOBO.....',
        '....OO......',
      ],
      normal:    { O: '#5A3818', H: '#FFF0B8', B: '#F7BE56', C: '#FF9E9E', W: '#FFFFFF', E: '#241810' },
      shiny:     { O: '#20485A', H: '#E0F7FF', B: '#67D4F5', C: '#FBCFE8', W: '#FFFFFF', E: '#142430' },
      chromatic: { O: '#46245A', H: '#FFF0FA', B: '#F472B6', C: '#A5F3FC', W: '#FFFFFF', E: '#1E1B4B' }
    },
    octopus: {
      name: '紫斑小章鱼', rarity: 'epic', price: 96, baseKg: 0.85, layer: 'mid',
      grid1: [
        '...OOOOOO...',
        '..OHHBBBBO..',
        '.OHBBBBBBBO.',
        'OOBBBBBBBBBO',
        'OOBBEWBBEWBO',
        'OOBBCBBBBCBO',
        '.OOBBBBBBOO.',
        '.OOB.OO.BOO.',
        'OOB..OO..BOO',
        '.OO..OO..OO.',
      ],
      grid2: [
        '...OOOOOO...',
        '..OHHBBBBO..',
        '.OHBBBBBBBO.',
        'OOBBBBBBBBBO',
        'OOBBEWBBEWBO',
        'OOBBCBBBBCBO',
        '.OOBBBBBBOO.',
        '..OB.OO.BO..',
        '.OOB.OO.BOO.',
        '..OO.OO.OO..',
      ],
      normal:    { O: '#462858', H: '#EBD6FF', B: '#B583E6', W: '#FFFFFF', E: '#20142E', C: '#FF98B8' },
      shiny:     { O: '#582424', H: '#FFD8C8', B: '#FF7E67', W: '#FFFFFF', E: '#20142E', C: '#FFE082' },
      chromatic: { O: '#263864', H: '#E0F2FE', B: '#60A5FA', W: '#FFFFFF', E: '#1E1B4B', C: '#F472B6' }
    },
    crab: {
      name: '珊瑚小蟹', rarity: 'rare', price: 32, baseKg: 0.44, layer: 'bottom',
      grid1: [
        '.OO..........OO.',
        'OHBO..OOOO..OBHO',
        '.OOBOHHBBHHOBOO.',
        '..OOBBBBBBBBOO..',
        '..OBBEWBBBEWBO..',
        '..OBBCBBBBCBBO..',
        '...OSSSSSSSSO...',
        '..OO.O....O.OO..',
        '.OO..O....O..OO.',
      ],
      grid2: [
        '.OO..........OO.',
        'OHBO..OOOO..OBHO',
        '.OOBOHHBBHHOBOO.',
        '..OOBBBBBBBBOO..',
        '..OBBEWBBBEWBO..',
        '..OBBCBBBBCBBO..',
        '...OSSSSSSSSO...',
        '...O.OO..OO.O...',
        '..O..OO..OO..O..',
      ],
      normal:    { O: '#54201C', H: '#FFB085', B: '#EE6844', S: '#FFD7B8', W: '#FFFFFF', E: '#1E1414', C: '#FF9BB0' },
      shiny:     { O: '#543A10', H: '#FEF08A', B: '#F59E0B', S: '#FEF3C7', W: '#FFFFFF', E: '#1E1414', C: '#FDA4AF' },
      chromatic: { O: '#3B2258', H: '#F9A8D4', B: '#A78BFA', S: '#E0F2FE', W: '#FFFFFF', E: '#1E1B4B', C: '#67E8F9' }
    }
  };

  const CROWN_GRID = [
    'O..O..O',
    'OYOYOYO',
    'OYYYYYO',
    'OYYYYYO',
    '.OOOOO.',
  ];

  const cache = {};
  function bakeGrid(grid, palette) {
    const h = grid.length, w = grid[0].length;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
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

  const crownSprite = bakeGrid(CROWN_GRID, { O: '#6B4212', Y: '#FFD84D' });

  function getSprites(speciesId, variant) {
    const key = `${speciesId}_${variant}`;
    if (cache[key]) return cache[key];
    const tpl = FISH_TEMPLATES[speciesId] || FISH_TEMPLATES.clownfish;
    const pal = variant === 'chromatic' ? tpl.chromatic : variant === 'shiny' ? tpl.shiny : tpl.normal;
    cache[key] = [bakeGrid(tpl.grid1, pal), bakeGrid(tpl.grid2, pal)];
    return cache[key];
  }

  return { FISH_TEMPLATES, getSprites, crownSprite };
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
    this.timeModeIdx = 0; // 0: night, 1: dusk, 2: day
    this.autoMode = true;

    this.state = 'WAITING'; // WAITING | BITE | CAUGHT_SHOW
    this.waitMax = 11.0;
    this.waitRemaining = 8.0;
    this.biteTimer = 0;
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
      { speciesId: 'crab', variant: 'shiny', jumbo: false }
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
    const tpl = SpriteBaker.FISH_TEMPLATES[speciesId] || SpriteBaker.FISH_TEMPLATES.clownfish;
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
        this.biteTimer = this.autoMode ? 2.2 : 4.2;
        this.onUpdate({ type: 'BITE_START' });
      }
    } else if (this.state === 'BITE') {
      this.biteTimer -= dt;
      if (this.biteTimer <= 0) {
        if (this.autoMode) this.resolveCatch(false);
        else {
          this.state = 'WAITING';
          this.waitRemaining = this.waitMax * 0.7;
          this.onUpdate({ type: 'BITE_MISSED' });
        }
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
    const pool = ['clownfish', 'clownfish', 'blue_tang', 'crab', 'puffer', 'seahorse', 'gold_koi', 'octopus', 'jellyfish'];
    let idx = Math.floor(Math.random() * pool.length);
    const usedBait = this.specialBait > 0;
    if (usedBait) this.specialBait = Math.max(0, this.specialBait - 1);
    if (usedBait || isManual) idx = Math.min(pool.length - 1, idx + 1);

    const fish = this.createFishInstance(pool[idx]);
    const isNewDex = !this.discovered.has(`${fish.speciesId}:${fish.variant}`);
    this.inventory.unshift(fish);
    if (this.inventory.length > 80) this.inventory.pop();
    this.discovered.add(`${fish.speciesId}:${fish.variant}`);
    this.totalCaught++;
    if (fish.jumbo) this.jumboCount++;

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
 * 3. 高精 16-bit 宫崎骏/星露谷风像素场景渲染器（240×148 整数像素清晰度）
 */
class CozyPixelRenderer {
  constructor(canvas, engine) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.engine = engine;
    this.W = canvas.width;
    this.H = canvas.height;
    this.viewMode = 'fishing'; // 'fishing' | 'aquarium'
    this.time = 0;

    this.palettes = [
      {
        id: 'night', icon: '🌙', label: '夜色微光',
        skyTop: '#4A5589', skyMid: '#6C75B0', skyLow: '#939BCE',
        cloud: '#A7AEE0', cloudHi: '#C8CEF2', mtnFar: '#5D6C9A', mtnNear: '#47597A',
        waterTop: '#568AA8', waterBot: '#3E7291', reflect: '#FFF3C4',
        grass: '#5F7F74', grassDark: '#47655C', tree: '#56807D', treeHi: '#78A39B', treeDark: '#365459',
        aqTop: '#8DA4E4', aqMid: '#768AD1', aqBot: '#6C69B3', sand: '#D7C4EC', sandHi: '#EADDF7',
        kelp: '#5FA6A4', kelpHi: '#8CD4CE', crystal: '#FFF2B8'
      },
      {
        id: 'dusk', icon: '🌇', label: '晚霞琥珀',
        skyTop: '#6B5288', skyMid: '#C07B8B', skyLow: '#F3B486',
        cloud: '#F6C79E', cloudHi: '#FFE5C2', mtnFar: '#7C5D82', mtnNear: '#5B4566',
        waterTop: '#6C84A6', waterBot: '#4A5F84', reflect: '#FFE0A3',
        grass: '#697B64', grassDark: '#4E5E4B', tree: '#587868', treeHi: '#7C9E84', treeDark: '#3A5248',
        aqTop: '#9AA8DC', aqMid: '#7E8BC4', aqBot: '#6263A3', sand: '#E8CFAF', sandHi: '#F7E5CA',
        kelp: '#589C8A', kelpHi: '#85C7B2', crystal: '#FFE7A3'
      },
      {
        id: 'day', icon: '☀️', label: '晴日浅海',
        skyTop: '#6CB8E6', skyMid: '#98D4F5', skyLow: '#CDEEFF',
        cloud: '#FFFFFF', cloudHi: '#FFFFFF', mtnFar: '#7BA8C4', mtnNear: '#5E8FA6',
        waterTop: '#5EAED1', waterBot: '#408FB5', reflect: '#FFFFFF',
        grass: '#7BB074', grassDark: '#5B8F58', tree: '#5B9A74', treeHi: '#85C28E', treeDark: '#3F7256',
        aqTop: '#7CC6EB', aqMid: '#58A6D6', aqBot: '#4684B8', sand: '#EAD7B7', sandHi: '#F7EAD2',
        kelp: '#4CA384', kelpHi: '#7ED1AD', crystal: '#FFF4C2'
      }
    ];

    this.swimEntities = new Map();
    this.pellets = [];
    this.bubbles = [];
    this.sparkles = [];
    this.fireflies = Array.from({ length: 8 }, (_, i) => ({
      x: 24 + i * 24, y: 74 + (i % 3) * 14, phase: i * 1.15
    }));
    this.shadows = Array.from({ length: 4 }, (_, i) => ({
      x: 135 + i * 26, y: 82 + (i % 3) * 12, vx: (i % 2 === 0 ? -1 : 1) * (6 + i * 1.5)
    }));
    this.floatTexts = [];
    this.pierBgCache = {};
  }

  get pal() {
    return this.palettes[this.engine.timeModeIdx % this.palettes.length];
  }

  syncAquariumEntities() {
    const activeIds = new Set(this.engine.aquarium.map(f => f.uid));
    for (const uid of this.swimEntities.keys()) {
      if (!activeIds.has(uid)) this.swimEntities.delete(uid);
    }
    for (const fish of this.engine.aquarium) {
      if (!this.swimEntities.has(fish.uid)) {
        const yRange = fish.layer === 'top' ? [26, 56] : fish.layer === 'bottom' ? [116, 122] : [54, 102];
        const baseY = yRange[0] + Math.random() * (yRange[1] - yRange[0]);
        this.swimEntities.set(fish.uid, {
          fish,
          x: 28 + Math.random() * 176,
          y: baseY,
          baseY,
          vx: (Math.random() > 0.5 ? 1 : -1) * (fish.layer === 'bottom' ? 7 : 11 + Math.random() * 9),
          phase: Math.random() * Math.PI * 2,
          animTimer: 0,
          frame: 0
        });
      }
    }
  }

  spawnFood(px, py) {
    for (let i = 0; i < 5; i++) {
      this.pellets.push({
        x: Math.max(16, Math.min(this.W - 16, px + (Math.random() - 0.5) * 20)),
        y: Math.max(18, py),
        vy: 10 + Math.random() * 5
      });
    }
  }

  addFloatText(text, x, y, color = '#FFF') {
    this.floatTexts.push({ text, x, y, life: 1.0, color });
  }

  pickAquariumFish(px, py) {
    for (const ent of [...this.swimEntities.values()].reverse()) {
      const sp = SpriteBaker.getSprites(ent.fish.speciesId, ent.fish.variant)[0];
      const sc = ent.fish.jumbo ? 1.25 : 1.0;
      const w = sp.width * sc, h = sp.height * sc;
      if (px >= ent.x - 4 && px <= ent.x + w + 4 && py >= ent.y - 4 && py <= ent.y + h + 4) {
        return ent;
      }
    }
    return null;
  }

  update(dt) {
    this.time += dt;
    this.syncAquariumEntities();

    // Update lake shadow fish
    for (const sh of this.shadows) {
      sh.x += sh.vx * dt;
      if (sh.x < 118) { sh.x = 118; sh.vx = Math.abs(sh.vx); }
      if (sh.x > 224) { sh.x = 224; sh.vx = -Math.abs(sh.vx); }
    }

    // Update aquarium bubbles
    if (this.viewMode === 'aquarium' && Math.random() < dt * 3.5) {
      this.bubbles.push({ x: 24 + Math.random() * (this.W - 48), y: 126, vy: 12 + Math.random() * 8, r: Math.random() < 0.35 ? 2 : 1 });
    }
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.y -= b.vy * dt;
      b.x += Math.sin(this.time * 4 + i) * 3 * dt;
      if (b.y < 16) this.bubbles.splice(i, 1);
    }

    // Update pellets
    for (let i = this.pellets.length - 1; i >= 0; i--) {
      const p = this.pellets[i];
      p.y += p.vy * dt;
      if (p.y > 128) this.pellets.splice(i, 1);
    }

    // Update aquarium fish AI
    for (const ent of this.swimEntities.values()) {
      ent.animTimer += dt;
      if (ent.animTimer > 0.28) { ent.animTimer = 0; ent.frame = 1 - ent.frame; }

      const target = (this.pellets.length > 0 && ent.fish.layer !== 'bottom') ? this.pellets[0] : null;
      if (target) {
        const dx = target.x - (ent.x + 8), dy = target.y - (ent.y + 5);
        if (Math.hypot(dx, dy) < 6) {
          this.pellets.shift();
          this.addFloatText('♥', ent.x + 6, ent.y - 4, '#FF8FA3');
        } else {
          ent.vx = Math.sign(dx) * 26;
          ent.x += ent.vx * dt;
          ent.y += Math.sign(dy) * 16 * dt;
        }
      } else {
        ent.x += ent.vx * dt;
        if (ent.x < 16) { ent.x = 16; ent.vx = Math.abs(ent.vx); }
        if (ent.x > this.W - 34) { ent.x = this.W - 34; ent.vx = -Math.abs(ent.vx); }
        if (ent.fish.layer !== 'bottom') {
          ent.y = ent.baseY + Math.sin(this.time * 2.1 + ent.phase) * 3.0;
        }
      }

      if ((ent.fish.variant === 'chromatic' || ent.fish.variant === 'shiny') && Math.random() < 0.22) {
        this.sparkles.push({
          x: ent.x + 8, y: ent.y + 5, life: 0.75,
          color: ent.fish.variant === 'chromatic' ? `hsl(${(this.time * 180 + ent.x) % 360},95%,78%)` : '#FFF3B0'
        });
      }
    }

    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      this.sparkles[i].y -= 6 * dt;
      this.sparkles[i].life -= dt;
      if (this.sparkles[i].life <= 0) this.sparkles.splice(i, 1);
    }
    for (let i = this.floatTexts.length - 1; i >= 0; i--) {
      this.floatTexts[i].y -= 11 * dt;
      this.floatTexts[i].life -= dt;
      if (this.floatTexts[i].life <= 0) this.floatTexts.splice(i, 1);
    }
  }

  getPierBackdrop(pal) {
    if (this.pierBgCache[pal.id]) return this.pierBgCache[pal.id];
    const c = document.createElement('canvas');
    c.width = this.W; c.height = this.H;
    const g = c.getContext('2d');
    const W = this.W, H = this.H;

    // 1. Dithered multi-band twilight/dusk/day sky
    const bands = [
      [0, 18, pal.skyTop],
      [18, 38, pal.skyMid],
      [38, 60, pal.skyLow]
    ];
    for (const [y0, y1, col] of bands) {
      g.fillStyle = col; g.fillRect(0, y0, W, y1 - y0);
    }
    // Pixel dithering seam between sky bands
    g.fillStyle = pal.skyMid;
    for (let x = 0; x < W; x += 2) g.fillRect(x, 17, 1, 1);
    g.fillStyle = pal.skyLow;
    for (let x = 1; x < W; x += 2) g.fillRect(x, 37, 1, 1);

    // 2. Fluffy pixel clouds
    const drawCloud = (cx, cy, w) => {
      g.fillStyle = pal.cloud;
      g.fillRect(cx, cy + 4, w, 7);
      g.fillRect(cx + 4, cy + 1, w - 8, 5);
      g.fillStyle = pal.cloudHi;
      g.fillRect(cx + 6, cy, Math.floor(w * 0.45), 3);
    };
    drawCloud(52, 16, 48);
    drawCloud(150, 22, 54);
    drawCloud(196, 12, 40);

    // 3. Moon or Sun
    if (pal.id === 'night') {
      g.fillStyle = '#FFF3B0';
      g.fillRect(184, 14, 14, 14);
      g.fillRect(186, 12, 10, 18);
      g.fillRect(182, 16, 18, 10);
      // Carve crescent shadow
      g.fillStyle = pal.skyTop;
      g.fillRect(181, 12, 10, 12);
      g.fillRect(183, 14, 9, 10);
    } else {
      g.fillStyle = pal.id === 'dusk' ? '#FFD28A' : '#FFF7C2';
      g.fillRect(184, 16, 14, 14);
      g.fillRect(186, 14, 10, 18);
      g.fillRect(182, 18, 18, 10);
    }

    // 4. Distant misty mountains
    g.fillStyle = pal.mtnFar;
    for (let x = 0; x < W; x++) {
      const h = 14 + Math.round(Math.sin(x * 0.032) * 8 + Math.cos(x * 0.017) * 5);
      g.fillRect(x, 60 - h, 1, h);
    }
    g.fillStyle = pal.mtnNear;
    for (let x = 0; x < W; x++) {
      const h = 8 + Math.round(Math.sin(x * 0.048 + 1.2) * 5);
      g.fillRect(x, 62 - h, 1, h);
    }

    // 5. Lake water body
    const wg = g.createLinearGradient(0, 60, 0, H);
    wg.addColorStop(0, pal.waterTop);
    wg.addColorStop(1, pal.waterBot);
    g.fillStyle = wg;
    g.fillRect(0, 60, W, H - 60);

    // 6. Left curved grassy lakeside bank
    for (let y = 58; y < H; y++) {
      const edge = y < 92 ? (116 - (y - 58) * 1.45) : (66 + (y - 92) * 1.05);
      const ex = Math.max(0, Math.round(edge));
      g.fillStyle = pal.grassDark;
      g.fillRect(0, y, ex + 2, 1);
      g.fillStyle = pal.grass;
      g.fillRect(0, y, ex, 1);
    }
    // Bank flowers & tiny mushrooms
    for (const [fx, fy, col] of [[18, 118, '#FFF8E8'], [34, 126, '#FFF8E8'], [56, 134, '#FFD6E0'], [78, 130, '#E0535A'], [86, 134, '#E0535A']]) {
      g.fillStyle = col; g.fillRect(fx, fy, 3, 2);
      g.fillStyle = '#FFFDF5'; g.fillRect(fx + 1, fy + 2, 1, 2);
    }

    // 7. Layered cozy pixel trees on left bank
    const drawTree = (tx, ty, r) => {
      // Trunk
      g.fillStyle = '#4A3434'; g.fillRect(tx - 3, ty, 6, 22);
      g.fillStyle = '#7C5A52'; g.fillRect(tx - 2, ty, 3, 21);
      // Canopy shadow + mid + highlight
      const fillBlob = (cx, cy, rad, col) => {
        g.fillStyle = col;
        for (let dy = -rad; dy <= rad; dy++) {
          const span = Math.round(Math.sqrt(Math.max(0, rad * rad - dy * dy)));
          g.fillRect(cx - span, cy + dy, span * 2, 1);
        }
      };
      fillBlob(tx, ty - 4, r + 1, '#2C3D44');
      fillBlob(tx, ty - 4, r, pal.treeDark);
      fillBlob(tx - 2, ty - 6, r - 2, pal.tree);
      fillBlob(tx - 4, ty - 9, Math.max(4, r - 6), pal.treeHi);
    };
    drawTree(22, 48, 18);
    drawTree(64, 52, 15);
    drawTree(96, 58, 10);

    // 8. Continuous perspective wooden pier deck + plank seams + pilings
    for (let i = 0; i < 126; i++) {
      const f = i / 125;
      const px = 26 + i;
      const py = Math.round(112 - f * 26);
      const deckH = Math.round(18 - f * 5);
      // Warm lantern-lit plank gradient near left post -> cooler twilight wood toward lake
      const warm = f < 0.42;
      g.fillStyle = '#4B3430'; g.fillRect(px, py - 1, 1, deckH + 3);
      g.fillStyle = warm ? '#C99B74' : '#9E7D6C'; g.fillRect(px, py, 1, deckH);
      g.fillStyle = warm ? '#E4B88A' : '#B79784'; g.fillRect(px, py, 1, 2);
      if (i % 9 === 0) {
        g.fillStyle = '#5D4037'; g.fillRect(px, py, 1, deckH);
      }
    }
    // Wooden support pilings standing in the water
    for (const [px, py, ph] of [[56, 114, 16], [94, 106, 22], [126, 98, 25], [148, 92, 24]]) {
      g.fillStyle = '#4A3330'; g.fillRect(px, py, 5, ph);
      g.fillStyle = '#856458'; g.fillRect(px + 1, py, 2, ph - 1);
      g.fillStyle = 'rgba(255,255,255,0.40)'; g.fillRect(px - 2, py + ph - 2, 9, 1);
    }
    // Wooden bait bucket next to lantern
    g.fillStyle = '#4A3330'; g.fillRect(10, 104, 10, 10);
    g.fillStyle = '#96705A'; g.fillRect(11, 105, 8, 8);
    g.fillStyle = '#C9A48A'; g.fillRect(11, 105, 8, 2);

    // 9. Lantern post on left of pier
    g.fillStyle = '#4A3330'; g.fillRect(20, 72, 5, 42);
    g.fillStyle = '#A88268'; g.fillRect(21, 73, 2, 40);
    g.fillStyle = '#4A3330'; g.fillRect(24, 74, 12, 3);
    g.fillStyle = '#A88268'; g.fillRect(24, 75, 11, 1);
    // Hanging lantern housing
    g.fillStyle = '#4A3330'; g.fillRect(30, 79, 9, 12);
    g.fillStyle = '#FFE48A'; g.fillRect(31, 81, 7, 8);
    g.fillStyle = '#FFFCE0'; g.fillRect(33, 83, 3, 4);

    // 10. Foreground right lily pads
    const drawPad = (lx, ly, r) => {
      g.fillStyle = '#2B4A4A'; g.fillRect(lx - r, ly - 2, r * 2, 5);
      g.fillStyle = '#5F8C78'; g.fillRect(lx - r + 1, ly - 1, r * 2 - 2, 3);
      g.fillStyle = pal.waterBot; g.fillRect(lx + 2, ly, r - 1, 1); // notch
    };
    drawPad(196, 126, 8);
    drawPad(212, 118, 7);
    drawPad(214, 134, 7);

    this.pierBgCache[pal.id] = c;
    return c;
  }

  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.W, this.H);
    if (this.viewMode === 'fishing') this.renderFishingScene(ctx);
    else this.renderAquariumScene(ctx);

    // Floating feedback text
    ctx.font = 'bold 8px monospace';
    for (const ft of this.floatTexts) {
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
    }
  }

  renderFishingScene(ctx) {
    const pal = this.pal;
    ctx.drawImage(this.getPierBackdrop(pal), 0, 0);

    // Twinkling pixel stars at night
    if (pal.id === 'night') {
      const stars = [[104, 10], [122, 18], [142, 8], [164, 14], [218, 10], [228, 26], [92, 24]];
      stars.forEach(([sx, sy], i) => {
        const tw = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(this.time * 3.5 + i * 1.4));
        ctx.fillStyle = `rgba(255, 250, 220, ${tw.toFixed(2)})`;
        ctx.fillRect(sx, sy, 1, 1);
        if (tw > 0.85) { ctx.fillRect(sx - 1, sy, 3, 1); ctx.fillRect(sx, sy - 1, 1, 3); }
      });
    }

    // Warm golden radial lantern glow over the pier
    const lg = ctx.createRadialGradient(34, 86, 3, 34, 86, 36);
    lg.addColorStop(0, 'rgba(255, 224, 130, 0.46)');
    lg.addColorStop(0.55, 'rgba(255, 196, 100, 0.16)');
    lg.addColorStop(1, 'rgba(255, 196, 100, 0)');
    ctx.fillStyle = lg;
    ctx.fillRect(0, 50, 74, 74);

    // Shimmering moonlight/sunlight reflection ripples on water
    for (let i = 0; i < 8; i++) {
      const ry = 66 + i * 5;
      const rw = Math.max(8, 34 - i * 3) + Math.round(Math.sin(this.time * 2.8 + i) * 4);
      const rx = 188 - Math.floor(rw / 2) + Math.round(Math.sin(this.time * 1.7 + i * 1.3) * 3);
      ctx.fillStyle = pal.reflect;
      ctx.globalAlpha = 0.55 - i * 0.05;
      ctx.fillRect(rx, ry, rw, 2);
    }
    ctx.globalAlpha = 1;

    // Underwater swimming shadow fish
    ctx.fillStyle = 'rgba(24, 48, 68, 0.38)';
    for (const sh of this.shadows) {
      const sx = Math.round(sh.x), sy = Math.round(sh.y);
      ctx.fillRect(sx, sy, 8, 3);
      ctx.fillRect(sx + (sh.vx > 0 ? -2 : 8), sy, 2, 3);
    }

    // Swaying right foreground cattail reeds
    const reedSway = Math.round(Math.sin(this.time * 2.2));
    for (const [rx, rh] of [[226, 26], [231, 32], [236, 22]]) {
      ctx.fillStyle = '#365854';
      ctx.fillRect(rx + reedSway, this.H - rh, 2, rh);
      ctx.fillStyle = '#6E453E';
      ctx.fillRect(rx + reedSway - 1, this.H - rh + 2, 4, 7);
    }

    // Cute detailed pixel cat angler sitting on the pier
    const cx = 116, cy = 76 + (Math.floor(this.time * 2.2) % 2);
    // Tail wag
    const tailWag = Math.round(Math.sin(this.time * 3.2));
    ctx.fillStyle = '#2B2732';
    ctx.fillRect(cx + 14, cy + 12 + tailWag, 5, 3);
    ctx.fillRect(cx + 17, cy + 8 + tailWag, 3, 5);
    // Cat body (cute dark silver-charcoal tabby / black cat with green headphones like competitor!)
    ctx.fillStyle = '#24222C';
    ctx.fillRect(cx + 1, cy + 9, 14, 13);
    ctx.fillRect(cx + 3, cy + 21, 10, 2);
    // Head + ears
    ctx.fillRect(cx + 1, cy + 1, 14, 10);
    ctx.fillRect(cx + 2, cy - 2, 3, 3);
    ctx.fillRect(cx + 11, cy - 2, 3, 3);
    // Cute sage-green headphones
    ctx.fillStyle = '#7DB885';
    ctx.fillRect(cx + 4, cy - 2, 8, 2);
    ctx.fillRect(cx - 1, cy + 2, 2, 6);
    ctx.fillRect(cx + 15, cy + 2, 2, 6);
    // Bright golden cat eyes
    ctx.fillStyle = '#F7C948';
    ctx.fillRect(cx + 4, cy + 5, 3, 3);
    ctx.fillRect(cx + 10, cy + 5, 3, 3);
    ctx.fillStyle = '#18161E';
    ctx.fillRect(cx + 5, cy + 6, 1, 2);
    ctx.fillRect(cx + 11, cy + 6, 1, 2);

    // Diagonal bamboo fishing rod
    const rodTipX = cx + 62;
    const rodTipY = cy - 12 + (this.engine.state === 'BITE' ? Math.round(Math.sin(this.time * 24) * 2) : 0);
    for (let i = 0; i < 24; i++) {
      const f = i / 23;
      const rx = Math.round(cx + 15 + f * (rodTipX - (cx + 15)));
      const ry = Math.round(cy + 15 + f * (rodTipY - (cy + 15)));
      ctx.fillStyle = i % 4 === 0 ? '#5C3B22' : '#E3B45A';
      ctx.fillRect(rx, ry, 2, 2);
    }

    // Bobber & fishing line (or caught fish popping up!)
    const bobX = rodTipX + 16;
    const bobY = this.engine.state === 'BITE'
      ? 96 + (Math.floor(this.time * 18) % 2) * 3
      : 94 + Math.round(Math.sin(this.time * 3.2));

    if (this.engine.state === 'CAUGHT_SHOW' && this.engine.lastCaught) {
      // Radiant halo + popped-up caught pixel fish right above rod tip!
      const fx = rodTipX - 18, fy = rodTipY - 4 + Math.round(Math.sin(this.time * 6) * 2);
      const hg = ctx.createRadialGradient(fx + 14, fy + 8, 2, fx + 14, fy + 8, 22);
      hg.addColorStop(0, 'rgba(255, 245, 195, 0.85)');
      hg.addColorStop(0.6, 'rgba(180, 228, 255, 0.35)');
      hg.addColorStop(1, 'rgba(180, 228, 255, 0)');
      ctx.fillStyle = hg;
      ctx.fillRect(fx - 10, fy - 14, 48, 44);
      const sp = SpriteBaker.getSprites(this.engine.lastCaught.speciesId, this.engine.lastCaught.variant)[Math.floor(this.time * 4) % 2];
      ctx.drawImage(sp, fx, fy, Math.round(sp.width * 1.4), Math.round(sp.height * 1.4));
    } else {
      // Curved pixel fishing line
      ctx.fillStyle = 'rgba(34, 42, 56, 0.72)';
      for (let i = 0; i <= 18; i++) {
        const f = i / 18;
        const lx = Math.round(rodTipX + f * (bobX - rodTipX));
        const ly = Math.round(rodTipY + f * (bobY - rodTipY) + Math.sin(f * Math.PI) * 3);
        ctx.fillRect(lx, ly, 1, 1);
      }
      // Animated concentric water ripples around bobber
      const rip = Math.floor((this.time * 8) % 10);
      ctx.strokeStyle = `rgba(255, 255, 255, ${(0.75 - rip * 0.065).toFixed(2)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(bobX + 1, bobY + 4, 4 + rip, 1.8 + rip * 0.32, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Outlined red-white bobber
      ctx.fillStyle = '#332222'; ctx.fillRect(bobX - 1, bobY - 1, 6, 7);
      ctx.fillStyle = '#E84A4A'; ctx.fillRect(bobX, bobY, 4, 3);
      ctx.fillStyle = '#FFFDF5'; ctx.fillRect(bobX, bobY + 3, 4, 2);
    }

    // Drifting golden fireflies
    for (const ff of this.fireflies) {
      const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(this.time * 3.2 + ff.phase));
      const fx = Math.round(ff.x + Math.sin(this.time * 0.9 + ff.phase) * 8);
      const fy = Math.round(ff.y + Math.cos(this.time * 1.1 + ff.phase) * 5);
      ctx.fillStyle = `rgba(255, 242, 165, ${tw.toFixed(2)})`;
      ctx.fillRect(fx, fy, 2, 2);
    }
  }

  renderAquariumScene(ctx) {
    const pal = this.pal;
    const W = this.W, H = this.H;

    // 1. Dreamy pastel water gradient
    const wg = ctx.createLinearGradient(0, 0, 0, H);
    wg.addColorStop(0, pal.aqTop);
    wg.addColorStop(0.55, pal.aqMid);
    wg.addColorStop(1, pal.aqBot);
    ctx.fillStyle = wg;
    ctx.fillRect(0, 0, W, H);

    // 2. Shimmering pastel water surface wave band
    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.fillRect(0, 0, W, 14);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
    for (let x = 0; x < W; x += 16) {
      const wx = (x + Math.floor(this.time * 6)) % W;
      ctx.fillRect(wx, 11 + (x % 3), 10, 2);
    }

    // 3. Diagonal sunlit/moonlit god-rays streaming down
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    for (const rx of [34, 92, 156]) {
      ctx.beginPath();
      ctx.moveTo(rx, 14);
      ctx.lineTo(rx + 24, 14);
      ctx.lineTo(rx - 14, H - 18);
      ctx.lineTo(rx - 38, H - 18);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 4. Curved pastel sand seafloor + pebbles
    for (let x = 0; x < W; x++) {
      const sy = Math.round(126 + Math.sin(x * 0.025) * 4);
      ctx.fillStyle = '#4B3E68'; ctx.fillRect(x, sy - 1, 1, 1);
      ctx.fillStyle = pal.sandHi; ctx.fillRect(x, sy, 1, 4);
      ctx.fillStyle = pal.sand; ctx.fillRect(x, sy + 4, 1, H - sy);
    }
    // Outlined smooth rounded pebbles
    const drawPebble = (rx, ry, rw, rh) => {
      ctx.fillStyle = '#3B3256';
      ctx.fillRect(rx + 2, ry, rw - 4, rh);
      ctx.fillRect(rx, ry + 2, rw, rh - 4);
      ctx.fillRect(rx + 1, ry + 1, rw - 2, rh - 2);
      ctx.fillStyle = '#9EA4CE';
      ctx.fillRect(rx + 2, ry + 1, rw - 4, rh - 2);
      ctx.fillRect(rx + 1, ry + 2, rw - 2, rh - 4);
      ctx.fillStyle = '#C9CFF0';
      ctx.fillRect(rx + 3, ry + 1, Math.max(4, rw - 8), 2);
    };
    for (const [rx, ry, rw, rh] of [[34, 120, 24, 11], [134, 126, 18, 9], [186, 121, 22, 10], [82, 134, 14, 7]]) {
      drawPebble(rx, ry, rw, rh);
    }

    // 5. Two glowing warm crystal clusters on seafloor
    for (const [cx, cy] of [[68, 122], [174, 124]]) {
      const cg = ctx.createRadialGradient(cx + 4, cy, 2, cx + 4, cy, 24);
      cg.addColorStop(0, 'rgba(255, 242, 175, 0.52)');
      cg.addColorStop(1, 'rgba(255, 242, 175, 0)');
      ctx.fillStyle = cg; ctx.fillRect(cx - 20, cy - 24, 48, 48);
      ctx.fillStyle = '#5D4B3A'; ctx.fillRect(cx + 1, cy - 9, 6, 12); ctx.fillRect(cx - 3, cy - 4, 4, 7); ctx.fillRect(cx + 7, cy - 5, 4, 8);
      ctx.fillStyle = pal.crystal; ctx.fillRect(cx + 2, cy - 8, 4, 10); ctx.fillRect(cx - 2, cy - 3, 3, 5); ctx.fillRect(cx + 7, cy - 4, 3, 6);
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(cx + 3, cy - 7, 1, 6);
    }

    // 6. Swaying outlined kelp & coral fronds on left and right
    const sway = Math.round(Math.sin(this.time * 2.1) * 2);
    const drawKelp = (kx, kh) => {
      for (let y = 0; y < kh; y += 3) {
        const off = Math.round(sway * (y / kh));
        ctx.fillStyle = '#2B4058'; ctx.fillRect(kx + off - 1, 134 - y, 6, 4);
        ctx.fillStyle = pal.kelp; ctx.fillRect(kx + off, 134 - y, 4, 3);
        ctx.fillStyle = pal.kelpHi; ctx.fillRect(kx + off, 134 - y, 2, 2);
      }
    };
    drawKelp(10, 48); drawKelp(22, 34);
    drawKelp(214, 40); drawKelp(226, 52);

    // 7. Rising translucent pixel air bubbles
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    for (const b of this.bubbles) ctx.fillRect(Math.round(b.x), Math.round(b.y), b.r, b.r);

    // 8. Golden pixel food pellets
    for (const p of this.pellets) {
      ctx.fillStyle = '#784410'; ctx.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, 4, 4);
      ctx.fillStyle = '#FCD34D'; ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2);
    }

    // 9. Swimming outlined 16-bit sea creatures + radiant glow + pixel crown!
    for (const ent of this.swimEntities.values()) {
      const sprites = SpriteBaker.getSprites(ent.fish.speciesId, ent.fish.variant);
      const sp = sprites[ent.frame];
      const sc = ent.fish.jumbo ? 1.2 : 1.0;
      const dw = Math.round(sp.width * sc), dh = Math.round(sp.height * sc);
      const dx = Math.round(ent.x), dy = Math.round(ent.y);

      if (ent.fish.jumbo || ent.fish.variant !== 'normal') {
        const ag = ctx.createRadialGradient(dx + dw / 2, dy + dh / 2, 2, dx + dw / 2, dy + dh / 2, Math.max(dw, dh) * 0.9);
        ag.addColorStop(0, ent.fish.variant === 'chromatic' ? 'rgba(244, 180, 255, 0.45)' : 'rgba(255, 232, 150, 0.42)');
        ag.addColorStop(1, 'rgba(255, 232, 150, 0)');
        ctx.fillStyle = ag;
        ctx.fillRect(dx - dw, dy - dh, dw * 3, dh * 3);
      }

      ctx.save();
      ctx.translate(dx, dy);
      if (ent.vx < 0) {
        ctx.scale(-1, 1);
        ctx.drawImage(sp, -dw, 0, dw, dh);
      } else {
        ctx.drawImage(sp, 0, 0, dw, dh);
      }
      ctx.restore();

      if (ent.fish.jumbo) {
        ctx.drawImage(SpriteBaker.crownSprite, dx + Math.floor((dw - 7) / 2), dy - 6);
      }
    }

    // 10. Twinkling sparkles
    for (const sp of this.sparkles) {
      ctx.fillStyle = sp.color;
      ctx.fillRect(Math.round(sp.x), Math.round(sp.y), 2, 2);
    }
  }
}

/**
 * 4. UI 交互绑定与桌面端实时互通
 */
const $ = id => document.getElementById(id);
const canvas = $('pixelCanvas');
const RARITY_LABELS = { common: '普通', rare: '稀有', epic: '史诗', legendary: '传说' };

function syncHud() {
  const totalDex = Object.keys(SpriteBaker.FISH_TEMPLATES).length * 3;
  const shinyCount = engine.inventory.filter(f => f.variant !== 'normal').length;
  $('fishCoins').textContent = engine.coins;
  $('dexCount').textContent = `${engine.discovered.size}/${totalDex}`;
  $('footDex').textContent = `${engine.discovered.size}/${totalDex}`;
  $('footShiny').textContent = shinyCount;
  $('footJumbo').textContent = engine.jumboCount;
  $('footTotal').textContent = engine.totalCaught;
  $('tankCount').textContent = `${engine.aquarium.length}/${engine.maxTankCapacity}`;
  $('bagCount').textContent = engine.inventory.length;
  $('rodLvlText').textContent = `竹竿 Lv.${engine.rodLevel}`;
  $('upgradeRodBtn').title = `点击升级鱼竿（需 ${engine.rodLevel * 60} 🐟）`;
  $('btnTimeMode').textContent = renderer.pal.icon;
  $('btnAutoMode').classList.toggle('active', engine.autoMode);
  $('autoModeText').textContent = engine.autoMode ? '挂机中' : '手动钓';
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
  $('dexDrawer').innerHTML = Object.entries(SpriteBaker.FISH_TEMPLATES).map(([id, tpl]) => {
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
  $('drawerBackdrop').hidden = false;
  document.querySelectorAll('.drawer-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  $('inventoryDrawer').hidden = tab !== 'bag';
  $('dexDrawer').hidden = tab !== 'dex';
}

let tipTimer = null;
function showFishTooltip(ent, clientX, clientY) {
  const tt = $('fishTooltip');
  const rect = canvas.getBoundingClientRect();
  const tag = ent.fish.variant === 'chromatic' ? ' · ✨炫彩' : ent.fish.variant === 'shiny' ? ' · 🌟异色' : '';
  const crown = ent.fish.jumbo ? ' · 巨无霸 👑' : '';
  tt.textContent = `${ent.fish.name} · ${ent.fish.weightKg} kg${tag}${crown}`;
  tt.style.left = `${Math.max(70, Math.min(rect.width - 70, clientX - rect.left))}px`;
  tt.style.top = `${Math.max(44, clientY - rect.top)}px`;
  tt.hidden = false;
  clearTimeout(tipTimer);
  tipTimer = setTimeout(() => { tt.hidden = true; }, 2600);
}

const engine = new FishingEngine((ev) => {
  syncHud();
  if (ev.type === 'KEY_BOOST') {
    renderer.addFloatText('-0.4s', 124, 62, '#FFF3B0');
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
      renderer.addFloatText(`+${ev.earned}🐟`, 108, 54, '#FFE58A');
    }
    renderInventory();
  } else if (ev.type === 'TANK_CHANGED') {
    renderInventory();
  }
});

const renderer = new CozyPixelRenderer(canvas, engine);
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
$('drawerBackdrop').addEventListener('click', e => { if (e.target === $('drawerBackdrop')) $('drawerBackdrop').hidden = true; });

document.querySelectorAll('.drawer-tab').forEach(btn => {
  btn.addEventListener('click', () => openDrawer(btn.dataset.tab));
});
$('inventoryDrawer').addEventListener('click', e => {
  const chip = e.target.closest('.fish-chip[data-uid]');
  if (chip) engine.toggleInTank(chip.dataset.uid);
});

$('btnTimeMode').addEventListener('click', () => {
  engine.timeModeIdx = (engine.timeModeIdx + 1) % renderer.palettes.length;
  engine.save();
  syncHud();
});
$('btnAutoMode').addEventListener('click', () => {
  engine.autoMode = !engine.autoMode;
  engine.save();
  syncHud();
});
$('feedBtn').addEventListener('click', () => renderer.spawnFood(120, 20));
$('sellCommonBtn').addEventListener('click', () => engine.sellCommonNormalFish());
$('upgradeRodBtn').addEventListener('click', () => {
  if (!engine.upgradeRod()) {
    renderer.addFloatText(`需${engine.rodLevel * 60}🐟`, 92, 46, '#FFD2D2');
  } else {
    renderer.addFloatText(`竹竿 Lv.${engine.rodLevel}!`, 92, 46, '#FFE58A');
  }
});

canvas.addEventListener('click', e => {
  const rect = canvas.getBoundingClientRect();
  const px = ((e.clientX - rect.left) / rect.width) * canvas.width;
  const py = ((e.clientY - rect.top) / rect.height) * canvas.height;
  if (renderer.viewMode === 'fishing') {
    engine.manualHook();
  } else {
    const hit = renderer.pickAquariumFish(px, py);
    if (hit) showFishTooltip(hit, e.clientX, e.clientY);
    else renderer.spawnFood(px, py);
  }
});

window.addEventListener('keydown', e => {
  if (e.code === 'Space' && engine.state === 'BITE') {
    e.preventDefault();
    engine.manualHook();
  } else {
    engine.onKeyPress(false);
  }
});

// 真实桌面端同步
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
      const pos = 50 + Math.sin(now * 0.008) * 34;
      $('biteCursor').style.left = `${pos.toFixed(1)}%`;
    }
  }
  renderer.update(dt);
  renderer.render();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
