const api = window.maotao;
const STORAGE_KEY = 'maotao_wok_save_v1';

const wardrobe = {
  coats: [
    { id: 'silvertabby', name: '银虎斑（毛桃）', cost: 0 },
    { id: 'solidblack', name: '黑猫', cost: 20 },
    { id: 'black', name: '奶牛猫', cost: 20 },
    { id: 'orange', name: '橘猫', cost: 25 },
    { id: 'bluegrey', name: '蓝灰猫', cost: 25 },
    { id: 'white', name: '白猫', cost: 25 },
    { id: 'calico', name: '三花猫', cost: 35 },
    { id: 'siamese', name: '暹罗猫', cost: 35 },
    { id: 'ragdoll', name: '布偶猫', cost: 40 },
    { id: 'lihua', name: '狸花猫', cost: 35 },
    { id: 'goldenshaded', name: '金渐层', cost: 45 },
    { id: 'silvershaded', name: '银渐层', cost: 45 }
  ],
  hats: [
    { id: 'none', name: '不戴', cost: 0 },
    { id: 'chef', name: '厨师帽', cost: 0 },
    { id: 'crown', name: '迷你皇冠', cost: 0 },
    { id: 'headphones', name: '经典头戴', cost: 0 },
    { id: 'xmas', name: '圣诞帽', cost: 0 },
    { id: 'birthday', name: '生日派对帽', cost: 0 },
    { id: 'sprout', name: '小嫩芽', cost: 10 },
    { id: 'flower', name: '小雏菊', cost: 10 },
    { id: 'beret', name: '画家贝雷帽', cost: 15 },
    { id: 'star', name: '伴星发卡', cost: 15 },
    { id: 'fish', name: '嘴叼鱼干', cost: 15 },
    { id: 'retro', name: '复古细梁', cost: 15 },
    { id: 'glasses', name: '金丝眼镜', cost: 15 },
    { id: 'shades', name: '酷盖墨镜', cost: 20 },
    { id: 'wizard', name: '巫师尖帽', cost: 20 },
    { id: 'dizzy', name: '眩晕星星', cost: 20 },
    { id: 'halo', name: '天使光环', cost: 25 },
    { id: 'shark', name: '小鲨鱼头套', cost: 20 },
    { id: 'bunny', name: '兔兔头套', cost: 20 },
    { id: 'bear', name: '小熊头套', cost: 20 },
    { id: 'egg', name: '荷包蛋头套', cost: 20 },
    { id: 'panda', name: '熊猫头套', cost: 20 },
    { id: 'chick', name: '小鸡头套', cost: 20 },
    { id: 'frog', name: '青蛙头套', cost: 20 },
    { id: 'puppy', name: '小狗头套', cost: 20 },
    { id: 'saltedfish', name: '咸鱼头套', cost: 20 },
    { id: 'crystalcrown', name: '雪花水晶冠', cost: 25 },
    { id: 'hollybow', name: '冬青蝴蝶结', cost: 15 },
    { id: 'heartarrow', name: '爱心箭穿头', cost: 20 },
    { id: 'rose', name: '嘴叼玫瑰', cost: 15 },
    { id: 'xmas_star', name: '圣诞星帽子', cost: 35 }
  ],
  necks: [
    { id: 'none', name: '不戴', cost: 0 },
    { id: 'apron', name: '厨师围裙', cost: 0 },
    { id: 'bell', name: '铃铛项圈', cost: 0 },
    { id: 'bowtie', name: '小领结', cost: 15 },
    { id: 'bib', name: '小鱼围兜', cost: 15 },
    { id: 'lace', name: '蕾丝领', cost: 15 },
    { id: 'pearl', name: '珍珠项链', cost: 15 },
    { id: 'scarf', name: '暖冬围巾', cost: 20 },
    { id: 'tie', name: '程序员领带', cost: 25 },
    { id: 'omamori', name: '招财御守', cost: 15 },
    { id: 'workbadge', name: '摸鱼工牌', cost: 15 },
    { id: 'camera', name: '复古相机', cost: 20 },
    { id: 'magiccape', name: '魔法披风', cost: 25 },
    { id: 'xmascape', name: '圣诞斗篷', cost: 0 },
    { id: 'butterflywings', name: '琉璃蝶翼', cost: 25 },
    { id: 'snowwings', name: '冰晶雪翼', cost: 25 },
    { id: 'angelwings', name: '天使羽翼', cost: 25 },
    { id: 'cone', name: '伊丽莎白圈', cost: 20 },
    { id: 'donut', name: '甜甜圈颈圈', cost: 25 },
    { id: 'xmas_tree', name: '圣诞树衣服', cost: 40 }
  ],
  woks: [
    { id: 'iron_wok', name: '铸铁炒锅', cost: 0 },
    { id: 'cream_wok', name: '奶油小锅', cost: 60 }
  ],
  spatulas: [
    { id: 'iron_spatula', name: '铁锅铲', cost: 0 },
    { id: 'wood_spatula', name: '榉木锅铲', cost: 40 }
  ]
};

const defaultSave = {
  coins: 50,
  catScale: 1,
  unlocked: {
    staples: ['rice', 'instant_noodle'],
    ingredients: ['egg', 'greens'],
    seasonings: ['scallion_garlic', 'dark_soy'],
    coats: ['silvertabby'],
    hats: ['none', 'chef', 'crown', 'headphones', 'xmas', 'birthday'],
    necks: ['none', 'apron', 'bell', 'xmascape'],
    woks: ['iron_wok'],
    spatulas: ['iron_spatula']
  },
  enabled: {
    staples: ['rice', 'instant_noodle'],
    ingredients: ['egg', 'greens'],
    seasonings: ['scallion_garlic', 'dark_soy']
  },
  equipped: { coat: 'silvertabby', hat: 'chef', neck: 'apron', wok: 'iron_wok', spatula: 'iron_spatula' },
  favoriteRecipeId: null,
  cookbook: {}
};

let recipes = null;
let save = null;
let currentTab = 'staples';

const els = {
  header: document.getElementById('drag-header'),
  closeBtn: document.getElementById('close-btn'),
  coinCount: document.getElementById('coin-count'),
  recipeCount: document.getElementById('recipe-count'),
  tabs: [...document.querySelectorAll('.tabs button[data-tab]')],
  panel: document.getElementById('panel-content'),
  note: document.getElementById('footer-note')
};

function copy(v) { return JSON.parse(JSON.stringify(v)); }

function loadSave() {
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch {}
  const result = copy(defaultSave);
  if (raw && typeof raw === 'object') {
    if (Number.isSafeInteger(raw.coins) && raw.coins >= 0) result.coins = raw.coins;
    if (Number.isFinite(raw.catScale)) result.catScale = Math.max(0.55, Math.min(1.45, raw.catScale));
    for (const group of ['staples', 'ingredients', 'seasonings', ...Object.keys(wardrobe)]) {
      const valid = group in wardrobe
        ? new Set(wardrobe[group].map(item => item.id))
        : new Set((recipes[group] || []).map(item => item.id));
      if (Array.isArray(raw.unlocked?.[group])) {
        result.unlocked[group] = [...new Set([...result.unlocked[group], ...raw.unlocked[group].filter(id => valid.has(id))])];
      }
      if (['staples', 'ingredients', 'seasonings'].includes(group) && Array.isArray(raw.enabled?.[group])) {
        result.enabled[group] = [...new Set(raw.enabled[group].filter(id => valid.has(id) && result.unlocked[group].includes(id)))];
        if (!result.enabled[group].length) {
          const fallback = result.unlocked[group][0] || defaultSave.enabled[group][0];
          result.enabled[group] = fallback ? [fallback] : [];
        }
      }
    }
    const equipMap = { coats: 'coat', hats: 'hat', necks: 'neck', woks: 'wok', spatulas: 'spatula' };
    for (const [key, choices] of Object.entries(wardrobe)) {
      const slotKey = equipMap[key];
      const equipped = raw.equipped?.[slotKey];
      if (choices.some(item => item.id === equipped) && result.unlocked[key].includes(equipped)) {
        result.equipped[slotKey] = equipped;
      }
    }
    if (recipes.recipes.some(r => r.id === raw.favoriteRecipeId)) result.favoriteRecipeId = raw.favoriteRecipeId;
    if (raw.cookbook && typeof raw.cookbook === 'object') {
      for (const r of recipes.recipes) {
        const count = raw.cookbook[r.id]?.count;
        if (Number.isSafeInteger(count) && count > 0) result.cookbook[r.id] = { count };
      }
    }
  }
  return result;
}

function persistAndSync() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(save)); } catch {}
  api?.syncSave?.(save);
}

function updateHeader() {
  els.coinCount.textContent = String(save.coins);
  els.recipeCount.textContent = `${Object.keys(save.cookbook).length}/${recipes.recipes.length}`;
}

function renderItems(group) {
  const grid = document.createElement('div');
  grid.className = 'item-grid';
  for (const item of recipes[group]) {
    const unlocked = save.unlocked[group].includes(item.id);
    const enabled = save.enabled[group].includes(item.id);
    const card = document.createElement('article');
    card.className = `item-card${enabled ? ' is-enabled' : ''}${unlocked ? '' : ' is-locked'}`;
    const sw = document.createElement('span');
    sw.className = 'item-swatch';
    sw.style.background = item.color || '#f1e9dc';
    const info = document.createElement('div');
    const name = document.createElement('div');
    name.className = 'item-name';
    name.textContent = item.name;
    const desc = document.createElement('div');
    desc.className = 'item-desc';
    desc.textContent = unlocked ? (enabled ? '已选入备菜盒' : '已拥有 · 未选') : `解锁 · ${item.unlockCost} 金币`;
    info.append(name, desc);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `item-btn${unlocked ? ' is-check' : ''}`;
    btn.dataset.action = 'item';
    btn.dataset.group = group;
    btn.dataset.id = item.id;
    btn.textContent = unlocked ? (enabled ? '✓' : '') : String(item.unlockCost);
    btn.disabled = !unlocked && save.coins < item.unlockCost;
    card.append(sw, info, btn);
    grid.appendChild(card);
  }
  els.panel.replaceChildren(grid);
  els.note.textContent = group === 'staples'
    ? '至少保留一种主食；勾选后实时同步到桌面小猫。'
    : '仅「已解锁且已勾选」的食材会出现在桌面两侧备菜盒。';
}

function renderWardrobe() {
  const wrap = document.createElement('div');
  wrap.className = 'wardrobe-sections';
  const keyMap = { coats: 'coat', hats: 'hat', necks: 'neck', woks: 'wok', spatulas: 'spatula' };
  const titles = { coats: '猫猫花色', hats: '头饰 / 头套', necks: '颈饰 / 衣服', woks: '炒锅', spatulas: '锅铲' };
  for (const [group, choices] of Object.entries(wardrobe)) {
    const sec = document.createElement('section');
    sec.className = 'section-card';
    const h2 = document.createElement('h2');
    h2.textContent = titles[group];
    const row = document.createElement('div');
    row.className = 'pill-row';
    for (const c of choices) {
      const unlocked = save.unlocked[group].includes(c.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pill-btn';
      btn.dataset.action = 'wardrobe';
      btn.dataset.group = group;
      btn.dataset.id = c.id;
      btn.textContent = unlocked ? c.name : `${c.name} · ${c.cost}`;
      btn.setAttribute('aria-pressed', String(save.equipped[keyMap[group]] === c.id));
      btn.disabled = !unlocked && save.coins < c.cost;
      row.appendChild(btn);
    }
    sec.append(h2, row);
    wrap.appendChild(sec);
  }
  const sizeSec = document.createElement('section');
  sizeSec.className = 'section-card';
  sizeSec.innerHTML = `<h2>小猫与灶台大小</h2><label class="size-row"><input id="cat-size-range" type="range" min="55" max="145" step="5" value="${Math.round((save.catScale || 1) * 100)}"><output id="cat-size-out">${Math.round((save.catScale || 1) * 100)}%</output></label>`;
  wrap.appendChild(sizeSec);
  els.panel.replaceChildren(wrap);
  els.note.textContent = '全系花色与装扮已同步；拖动顶部栏可在桌面任意位置移动后厨。';
}

function renderCookbook() {
  const grid = document.createElement('div');
  grid.className = 'recipe-grid';
  for (const r of recipes.recipes) {
    const known = Boolean(save.cookbook[r.id]);
    const card = document.createElement('article');
    card.className = `recipe-card${known ? ' is-known' : ''}`;
    const dot = document.createElement('span');
    dot.className = 'recipe-dot';
    dot.style.background = known ? (r.plateColor || '#f39c2b') : '#f1e9dc';
    const copyBox = document.createElement('div');
    const name = document.createElement('div');
    name.className = 'recipe-name';
    name.textContent = known ? r.name : '尚未发现的菜谱';
    const meta = document.createElement('div');
    meta.className = 'recipe-meta';
    meta.textContent = known ? `出锅 ${save.cookbook[r.id].count} 次 · ${r.rarity}` : `首次出锅解锁 · ${r.rarity}`;
    copyBox.append(name, meta);
    const fav = document.createElement('button');
    fav.type = 'button';
    fav.className = 'fav-btn';
    fav.dataset.action = 'favorite';
    fav.dataset.id = r.id;
    fav.textContent = save.favoriteRecipeId === r.id ? '偏爱中' : known ? '偏爱' : '未发现';
    fav.disabled = !known;
    fav.setAttribute('aria-pressed', String(save.favoriteRecipeId === r.id));
    card.append(dot, copyBox, fav);
    grid.appendChild(card);
  }
  els.panel.replaceChildren(grid);
  els.note.textContent = `已发现 ${Object.keys(save.cookbook).length}/${recipes.recipes.length} 道菜；偏爱菜谱在条件满足时更易出锅。`;
}

function render() {
  for (const b of els.tabs) b.setAttribute('aria-selected', String(b.dataset.tab === currentTab));
  if (['staples', 'ingredients', 'seasonings'].includes(currentTab)) renderItems(currentTab);
  else if (currentTab === 'wardrobe') renderWardrobe();
  else renderCookbook();
  updateHeader();
}

async function init() {
  recipes = await api.getRecipes();
  save = loadSave();
  render();

  els.header.addEventListener('pointerdown', e => {
    if (e.button === 0 && !e.target.closest('button')) api?.menuDragStart?.();
  });
  els.closeBtn.addEventListener('click', () => api?.closeMenu?.());
  els.tabs.forEach(b => b.addEventListener('click', () => { currentTab = b.dataset.tab; render(); }));
  els.panel.addEventListener('click', e => {
    const btn = e.target.closest('button[data-action]');
    if (!btn || btn.disabled) return;
    const { action, group, id } = btn.dataset;
    if (action === 'item') {
      const item = recipes[group].find(x => x.id === id);
      if (!item) return;
      if (!save.unlocked[group].includes(id)) {
        if (save.coins < item.unlockCost) return;
        save.coins -= item.unlockCost;
        save.unlocked[group].push(id);
        save.enabled[group].push(id);
      } else if (save.enabled[group].includes(id)) {
        if (save.enabled[group].length <= 1) return;
        save.enabled[group] = save.enabled[group].filter(x => x !== id);
      } else {
        save.enabled[group].push(id);
      }
      persistAndSync();
      render();
    } else if (action === 'wardrobe') {
      const item = wardrobe[group]?.find(x => x.id === id);
      const key = { coats: 'coat', hats: 'hat', necks: 'neck', woks: 'wok', spatulas: 'spatula' }[group];
      if (!item || !key) return;
      if (!save.unlocked[group].includes(id)) {
        if (save.coins < item.cost) return;
        save.coins -= item.cost;
        save.unlocked[group].push(id);
      }
      save.equipped[key] = id;
      persistAndSync();
      render();
    } else if (action === 'favorite') {
      save.favoriteRecipeId = save.favoriteRecipeId === id ? null : id;
      persistAndSync();
      render();
    }
  });
  els.panel.addEventListener('input', e => {
    if (e.target?.id !== 'cat-size-range') return;
    save.catScale = Math.max(0.55, Math.min(1.45, Number(e.target.value) / 100));
    const out = document.getElementById('cat-size-out');
    if (out) out.textContent = `${Math.round(save.catScale * 100)}%`;
    persistAndSync();
  });
  api.onMenuOpen?.(() => { save = loadSave(); render(); });
  api.onSaveSync?.(next => { if (next) { save = next; render(); } });
}

init();
