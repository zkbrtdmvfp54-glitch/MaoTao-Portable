import { catPreviewSvg, foodIconSvg, dishIconSvg } from './cat-preview.js';
import { appendDesktopHeadwear } from '../desktop-wardrobe.js';
import { attachTransientTrial, confirmWardrobeTrial, createTrialBannerElement, extractTransientTrial, selectWardrobeItem, stripTransientTrial } from '../shared-wardrobe-trial.mjs';

const api = window.maotao;
const STORAGE_KEY = 'maotao_wok_save_v1';

const wardrobe = {
  coats: [
    { id: 'silvertabby', name: '银虎斑', cost: 0 },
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
    { id: 'crown', name: '迷你皇冠', cost: 0, defaultHex: '#f5c547' },
    { id: 'headphones', name: '经典头戴', cost: 0, defaultHex: '#83b29a' },
    { id: 'xmas', name: '圣诞帽', cost: 0, badge: '节日', defaultHex: '#d9483b' },
    { id: 'birthday', name: '生日派对帽', cost: 0, badge: '节日', defaultHex: '#6eb2e6' },
    { id: 'sprout', name: '小嫩芽', cost: 10, defaultHex: '#78c668' },
    { id: 'flower', name: '小雏菊', cost: 10, defaultHex: '#fff9eb' },
    { id: 'beret', name: '画家贝雷帽', cost: 15, defaultHex: '#c4453d' },
    { id: 'star', name: '伴星发卡', cost: 15, defaultHex: '#f4c443' },
    { id: 'fish', name: '嘴叼鱼干', cost: 15, defaultHex: '#e39a4c' },
    { id: 'retro', name: '复古细梁', cost: 15, defaultHex: '#77a687' },
    { id: 'glasses', name: '金丝眼镜', cost: 15, defaultHex: '#d9a441' },
    { id: 'shades', name: '酷盖墨镜', cost: 20, defaultHex: '#262628' },
    { id: 'wizard', name: '巫师尖帽', cost: 20, defaultHex: '#2d3561' },
    { id: 'dizzy', name: '眩晕星星', cost: 20, badge: '特效', defaultHex: '#ffea45' },
    { id: 'halo', name: '天使光环', cost: 25, badge: '特效', defaultHex: '#ffe270' },
    { id: 'shark', name: '小鲨鱼头套', cost: 20, badge: '头套', defaultHex: '#6d92ad' },
    { id: 'bunny', name: '兔兔头套', cost: 20, badge: '头套', defaultHex: '#fcfaf6' },
    { id: 'bear', name: '小熊头套', cost: 20, badge: '头套', defaultHex: '#cc8846' },
    { id: 'egg', name: '荷包蛋头套', cost: 20, badge: '头套', defaultHex: '#f7b529' },
    { id: 'panda', name: '熊猫头套', cost: 20, badge: '头套', defaultHex: '#222428' },
    { id: 'chick', name: '小鸡头套', cost: 20, badge: '头套', defaultHex: '#f9d85c' },
    { id: 'frog', name: '青蛙头套', cost: 20, badge: '头套', defaultHex: '#7ec868' },
    { id: 'puppy', name: '小狗头套', cost: 20, badge: '头套', defaultHex: '#f4e2c6' },
    { id: 'saltedfish', name: '咸鱼头套', cost: 20, badge: '头套', defaultHex: '#7b9fb8' },
    { id: 'crystalcrown', name: '雪花水晶冠', cost: 25, badge: '圣诞', defaultHex: '#9ee0ff' },
    { id: 'hollybow', name: '冬青蝴蝶结', cost: 15, badge: '圣诞', defaultHex: '#c93438' },
    { id: 'heartarrow', name: '爱心箭穿头', cost: 20, defaultHex: '#e84364' },
    { id: 'rose', name: '嘴叼玫瑰', cost: 15, defaultHex: '#d92b45' },
    { id: 'xmas_star', name: '圣诞星帽子', cost: 35, badge: '圣诞', defaultHex: '#f4c443' }
  ],
  necks: [
    { id: 'none', name: '不戴', cost: 0 },
    { id: 'apron', name: '厨师围裙', cost: 0 },
    { id: 'bell', name: '铃铛项圈', cost: 0, defaultHex: '#e04a42' },
    { id: 'bowtie', name: '小领结', cost: 15, defaultHex: '#d9483b' },
    { id: 'bib', name: '小鱼围兜', cost: 15, defaultHex: '#f3a8b8' },
    { id: 'lace', name: '蕾丝领', cost: 15, defaultHex: '#fffaf2' },
    { id: 'pearl', name: '珍珠项链', cost: 15, defaultHex: '#fff8eb' },
    { id: 'scarf', name: '暖冬围巾', cost: 20, defaultHex: '#d6453d' },
    { id: 'tie', name: '程序员领带', cost: 25, defaultHex: '#2e4a76' },
    { id: 'omamori', name: '招财御守', cost: 15, defaultHex: '#d63d42' },
    { id: 'workbadge', name: '摸鱼工牌', cost: 15, defaultHex: '#4b89c8' },
    { id: 'camera', name: '复古相机', cost: 20, defaultHex: '#7b4c30' },
    { id: 'magiccape', name: '魔法披风', cost: 25, defaultHex: '#2e3c78' },
    { id: 'xmascape', name: '圣诞斗篷', cost: 0, badge: '节日', defaultHex: '#cf383c' },
    { id: 'butterflywings', name: '琉璃蝶翼', cost: 25, defaultHex: '#8be4f5' },
    { id: 'snowwings', name: '冰晶雪翼', cost: 25, badge: '圣诞', defaultHex: '#aee6ff' },
    { id: 'angelwings', name: '天使羽翼', cost: 25, defaultHex: '#fffdf8' },
    { id: 'cone', name: '伊丽莎白圈', cost: 20, defaultHex: '#ffffff' },
    { id: 'donut', name: '甜甜圈颈圈', cost: 25, defaultHex: '#c89a6a' },
    { id: 'xmas_tree', name: '圣诞树衣服', cost: 40, badge: '圣诞', defaultHex: '#1e5a34' }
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
appendDesktopHeadwear(wardrobe.hats);

const EYES = [
  { id: 'auto', title: '跟随毛色', bg: 'conic-gradient(#45a3e5, #e8b838, #5ec27e, #e688a8, #45a3e5)' },
  { id: 'gold', title: '金色', bg: '#f2c240' },
  { id: 'emerald', title: '翠绿色', bg: '#5ec27e' },
  { id: 'blue', title: '蓝宝石', bg: '#45a3e5' },
  { id: 'amber', title: '琥珀色', bg: '#e89c32' },
  { id: 'odd', title: '鸳鸯眼', bg: 'linear-gradient(90deg, #45a3e5 50%, #e8b838 50%)' },
  { id: 'violet', title: '紫罗兰', bg: '#9a7ee0' },
  { id: 'rose', title: '樱花粉', bg: '#e688a8' }
];

const EYE_HIGHLIGHTS = [
  { id: 'none', name: '无高光' },
  { id: 'classic', name: '经典高光' },
  { id: 'sparkle', name: '闪亮' }
];
const EYE_STYLES = [
  { id: 'auto', name: '跟随皮肤' },
  { id: 'cat', name: '灵动猫瞳' },
  { id: 'ring', name: '空心环' },
  { id: 'round', name: '圆溜大眼' },
  { id: 'slit', name: '高冷竖瞳' },
  { id: 'sleepy', name: '慵懒半眯' },
  { id: 'star', name: '星星眼' }
];

const defaultSave = {
  coins: 50,
  catScale: 1,
  eyeColor: 'auto',
  eyeHighlight: 'sparkle',
  eyeStyle: 'auto',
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
let currentTab = 'appearance';
let wardrobeSub = 'head';
let activeTrial = null;

const els = {
  header: document.getElementById('drag-header'),
  closeBtn: document.getElementById('close-btn'),
  statusText: document.getElementById('status-text'),
  coinCount: document.getElementById('coin-count'),
  tabs: [...document.querySelectorAll('.tabs .tab')],
  panel: document.getElementById('panel-content'),
  btnHide: document.getElementById('btn-hide'),
  btnStow: document.getElementById('btn-stow'),
  btnQuit: document.getElementById('btn-quit')
};

function copy(v) { return JSON.parse(JSON.stringify(v)); }

function normalizeCreativeRecipe(id, value) {
  if (!id.startsWith('mix_') || !value || value.id !== id || typeof value.name !== 'string') return null;
  const stapleIds = new Set((recipes.staples || []).map(item => item.id));
  const ingredientIds = new Set((recipes.ingredients || []).map(item => item.id));
  const seasoningIds = new Set((recipes.seasonings || []).map(item => item.id));
  if (!stapleIds.has(value.staple)) return null;
  const validIds = (values, allowed) => [...new Set((Array.isArray(values) ? values : []).filter(item => allowed.has(item)))];
  return {
    id,
    name: value.name.slice(0, 48),
    rarity: ['common', 'rare', 'epic'].includes(value.rarity) ? value.rarity : 'common',
    staple: value.staple,
    requiredIngredients: validIds(value.requiredIngredients, ingredientIds),
    requiredSeasonings: validIds(value.requiredSeasonings, seasoningIds),
    baseReward: Number.isSafeInteger(value.baseReward) ? Math.max(1, Math.min(99, value.baseReward)) : 16,
    plateColor: typeof value.plateColor === 'string' && /^#[0-9a-f]{6}$/i.test(value.plateColor) ? value.plateColor : '#e6c79c',
    description: typeof value.description === 'string' ? value.description.slice(0, 120) : '毛桃大厨的随机创作。'
  };
}

function loadSave() {
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch {}
  const result = copy(defaultSave);
  if (raw && typeof raw === 'object') {
    if (Number.isSafeInteger(raw.coins) && raw.coins >= 0) result.coins = raw.coins;
    if (Number.isFinite(raw.catScale)) result.catScale = Math.max(0.55, Math.min(1.45, raw.catScale));
    if (typeof raw.eyeColor === 'string' && EYES.some(e => e.id === raw.eyeColor)) result.eyeColor = raw.eyeColor;
    if (typeof raw.eyeHighlight === 'string' && EYE_HIGHLIGHTS.some(e => e.id === raw.eyeHighlight)) result.eyeHighlight = raw.eyeHighlight;
    if (typeof raw.eyeStyle === 'string' && EYE_STYLES.some(e => e.id === raw.eyeStyle)) result.eyeStyle = raw.eyeStyle;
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
    if (raw.cookbook && typeof raw.cookbook === 'object') {
      for (const r of recipes.recipes) {
        const count = raw.cookbook[r.id]?.count;
        if (Number.isSafeInteger(count) && count > 0) result.cookbook[r.id] = { count };
      }
      for (const [id, entry] of Object.entries(raw.cookbook)) {
        if (recipes.recipes.some(recipe => recipe.id === id)) continue;
        const count = entry?.count;
        const recipe = normalizeCreativeRecipe(id, entry?.recipe);
        if (recipe && Number.isSafeInteger(count) && count > 0) result.cookbook[id] = { count, recipe };
      }
    }
    if (recipes.recipes.some(r => r.id === raw.favoriteRecipeId)) result.favoriteRecipeId = raw.favoriteRecipeId;
  }
  return result;
}

function persistAndSync() {
  const cleanSave = stripTransientTrial(save);
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(cleanSave)); } catch {}
  api?.syncSave?.(attachTransientTrial(cleanSave, activeTrial));
}

function effectiveEquipped() {
  const eq = { ...save.equipped };
  if (activeTrial?.slot) eq[activeTrial.slot] = activeTrial.id;
  return eq;
}

function confirmMenuTrialPurchase() {
  if (!activeTrial) return;
  const { group, slot, id } = activeTrial;
  const res = confirmWardrobeTrial({
    trial: activeTrial,
    coins: save.coins,
    unlockedList: save.unlocked[group]
  });
  if (!res.ok) { render(); return; }
  save.coins = res.coins;
  save.unlocked[group] = res.unlocked;
  save.equipped[slot] = id;
  activeTrial = null;
  persistAndSync();
  render();
}

function appendTrialBannerIfActive(frag) {
  if (!activeTrial) return;
  const banner = createTrialBannerElement({
    trial: activeTrial,
    coins: save.coins,
    onConfirm: confirmMenuTrialPurchase,
    onCancel: () => {
      activeTrial = null;
      api?.syncSave?.(attachTransientTrial(save, null));
      render();
    }
  });
  if (banner) frag.appendChild(banner);
}

function updateHeader() {
  els.coinCount.textContent = String(save.coins);
  const known = recipes.recipes.filter(recipe => save.cookbook[recipe.id]).length;
  const creativeCount = Object.values(save.cookbook).filter(entry => entry?.recipe).length;
  els.statusText.textContent = `联动中 · 图鉴 ${known}/${recipes.recipes.length}${creativeCount ? ` · 随机创作 ${creativeCount}` : ''}`;
}

function renderAppearance() {
  const frag = document.createDocumentFragment();
  appendTrialBannerIfActive(frag);
  const eq = effectiveEquipped();
  const h = document.createElement('div');
  h.className = 'section-head';
  h.innerHTML = '<span>选择花色</span><span>全系 12 款</span>';
  const grid = document.createElement('div');
  grid.className = 'coat-grid';
  for (const c of wardrobe.coats) {
    const owned = save.unlocked.coats.includes(c.id);
    const active = eq.coat === c.id;
    const isTrial = activeTrial?.group === 'coats' && activeTrial?.id === c.id;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `coat-swatch-item${active ? ' active' : ''}`;
    btn.dataset.action = 'wardrobe';
    btn.dataset.group = 'coats';
    btn.dataset.id = c.id;
    btn.innerHTML = `<span class="coat-swatch-circle">${catPreviewSvg(c.id, 'coat')}</span><span class="coat-swatch-name">${c.name}</span>${owned ? '' : `<span class="coat-swatch-cost">${isTrial ? '试穿中' : `🪙 ${c.cost}`}</span>`}`;
    grid.appendChild(btn);
  }
  frag.append(h, grid);

  const eh = document.createElement('div');
  eh.className = 'section-head';
  const curEye = EYES.find(e => e.id === (save.eyeColor || 'auto')) || EYES[0];
  eh.innerHTML = `<span>眼睛颜色</span><span>${curEye.title}</span>`;
  const eyeRow = document.createElement('div');
  eyeRow.className = 'eye-row';
  for (const e of EYES) {
    const eb = document.createElement('button');
    eb.type = 'button';
    eb.className = `eye-swatch${(save.eyeColor || 'auto') === e.id ? ' active' : ''}`;
    eb.dataset.eye = e.id;
    eb.title = e.title;
    eb.style.background = e.bg;
    eyeRow.appendChild(eb);
  }
  frag.append(eh, eyeRow);

  const hlRow = document.createElement('div');
  hlRow.className = 'pill-row';
  hlRow.style.marginBottom = '10px';
  for (const hItem of EYE_HIGHLIGHTS) {
    const hb = document.createElement('button');
    hb.type = 'button';
    hb.className = 'pill-btn';
    hb.dataset.eyehl = hItem.id;
    hb.textContent = hItem.name;
    hb.setAttribute('aria-pressed', String((save.eyeHighlight || 'sparkle') === hItem.id));
    hlRow.appendChild(hb);
  }
  const shEye = document.createElement('div');
  shEye.className = 'section-head';
  const curStyle = EYE_STYLES.find(s => s.id === (save.eyeStyle || 'auto')) || EYE_STYLES[0];
  shEye.innerHTML = `<span>眼睛神态</span><span>${curStyle.name}</span>`;
  const styleRow = document.createElement('div');
  styleRow.className = 'pill-row';
  styleRow.style.marginBottom = '12px';
  for (const stItem of EYE_STYLES) {
    const sb = document.createElement('button');
    sb.type = 'button';
    sb.className = 'pill-btn';
    sb.dataset.eyestyle = stItem.id;
    sb.textContent = stItem.name;
    sb.setAttribute('aria-pressed', String((save.eyeStyle || 'auto') === stItem.id));
    styleRow.appendChild(sb);
  }
  frag.append(hlRow, shEye, styleRow);

  for (const [group, title, slot] of [['woks', '炒锅款式', 'wok'], ['spatulas', '锅铲款式', 'spatula']]) {
    const sh = document.createElement('div');
    sh.className = 'section-head';
    sh.textContent = title;
    const row = document.createElement('div');
    row.className = 'preset-row';
    row.style.gridTemplateColumns = 'repeat(2, 1fr)';
    row.style.marginBottom = '10px';
    for (const c of wardrobe[group]) {
      const owned = save.unlocked[group].includes(c.id);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `preset-btn${save.equipped[slot] === c.id ? ' active' : ''}`;
      b.dataset.action = 'wardrobe';
      b.dataset.group = group;
      b.dataset.id = c.id;
      b.disabled = !owned && save.coins < c.cost;
      b.textContent = owned ? c.name : `${c.name} · 🪙${c.cost}`;
      row.appendChild(b);
    }
    frag.append(sh, row);
  }
  els.panel.replaceChildren(frag);
}

function renderPrep() {
  const frag = document.createDocumentFragment();
  for (const [group, label] of [['staples', '主食（桌面左侧）'], ['ingredients', '配菜（桌面左侧）'], ['seasonings', '调味（桌面右侧）']]) {
    const head = document.createElement('div');
    head.className = 'prep-group-title';
    head.textContent = label;
    const grid = document.createElement('div');
    grid.className = 'prep-grid';
    for (const item of recipes[group]) {
      const unlocked = save.unlocked[group].includes(item.id);
      const enabled = save.enabled[group].includes(item.id);
      const card = document.createElement('article');
      card.className = `prep-card${enabled ? ' is-enabled' : ''}${unlocked ? '' : ' is-locked'}`;
      card.innerHTML = `<span class="icon-box">${foodIconSvg(item.id)}</span><div><div class="prep-name">${item.name}</div><div class="prep-desc">${unlocked ? (enabled ? '已摆上桌面' : '已拥有') : `🪙 ${item.unlockCost}`}</div></div>`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `prep-btn${unlocked ? (enabled ? ' is-check is-active' : ' is-check') : ''}`;
      btn.dataset.action = 'item';
      btn.dataset.group = group;
      btn.dataset.id = item.id;
      btn.textContent = unlocked ? (enabled ? '✓' : '') : `🪙 ${item.unlockCost}`;
      btn.disabled = !unlocked && save.coins < item.unlockCost;
      card.appendChild(btn);
      grid.appendChild(card);
    }
    frag.append(head, grid);
  }
  els.panel.replaceChildren(frag);
}

function renderWardrobe() {
  const frag = document.createDocumentFragment();
  appendTrialBannerIfActive(frag);
  const sub = document.createElement('div');
  sub.className = 'wardrobe-subtabs';
  sub.innerHTML = `
    <button type="button" class="wardrobe-tab${wardrobeSub === 'head' ? ' active' : ''}" data-sub="head"><span>🎩</span><span>头饰</span></button>
    <button type="button" class="wardrobe-tab${wardrobeSub === 'neck' ? ' active' : ''}" data-sub="neck"><span>🎀</span><span>颈部</span></button>
  `;
  const grid = document.createElement('div');
  grid.className = 'wardrobe-grid';
  const group = wardrobeSub === 'head' ? 'hats' : 'necks';
  const slot = wardrobeSub === 'head' ? 'hat' : 'neck';
  const eq = effectiveEquipped();
  const coatId = eq.coat || 'silvertabby';
  for (const item of wardrobe[group]) {
    const owned = save.unlocked[group].includes(item.id);
    const active = eq[slot] === item.id;
    const isTrial = activeTrial?.group === group && activeTrial?.id === item.id;
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `w-card${active ? ' active' : ''}`;
    card.dataset.action = 'wardrobe';
    card.dataset.group = group;
    card.dataset.id = item.id;
    const badgeHtml = item.badge ? `<span class="w-badge">${item.badge}</span>` : '';
    const meta = active && owned ? '佩戴中' : isTrial ? '试穿中' : owned ? (item.id === 'none' ? '未佩戴' : '已拥有') : `试穿 · 🪙 ${item.cost}`;
    card.innerHTML = `${badgeHtml}<span class="w-thumb">${catPreviewSvg(coatId, wardrobeSub, item)}</span><span class="w-name">${item.name}</span><span class="w-meta">${meta}</span>`;
    grid.appendChild(card);
  }
  frag.append(sub, grid);
  els.panel.replaceChildren(frag);
}

function renderCookbook() {
  const list = document.createElement('div');
  list.className = 'recipe-list';
  const appendRecipe = (recipe, creative = false) => {
    const entry = save.cookbook[recipe.id];
    const known = Boolean(entry);
    const row = document.createElement('article');
    row.className = `recipe-row${known ? ' is-known' : ''}${creative ? ' is-creative' : ''}`;
    const icon = document.createElement('span');
    icon.className = 'recipe-icon-box';
    icon.innerHTML = dishIconSvg(recipe, known);
    const details = document.createElement('div');
    const title = document.createElement('div');
    title.className = 'recipe-title';
    title.textContent = known ? recipe.name : '尚未发现的菜谱';
    const subtitle = document.createElement('div');
    subtitle.className = 'recipe-sub';
    subtitle.textContent = creative
      ? `随机创作 · 出锅 ${entry.count} 次 · ${recipe.description}`
      : known ? `出锅 ${entry.count} 次 · ${recipe.description}` : `首次出锅解锁 · ${recipe.rarity}`;
    details.append(title, subtitle);
    row.append(icon, details);
    if (creative) {
      const badge = document.createElement('span');
      badge.className = 'creative-badge';
      badge.textContent = '创意菜';
      row.appendChild(badge);
    } else {
      const fav = document.createElement('button');
      fav.type = 'button';
      fav.className = 'fav-btn';
      fav.dataset.action = 'favorite';
      fav.dataset.id = recipe.id;
      fav.disabled = !known;
      fav.setAttribute('aria-pressed', String(save.favoriteRecipeId === recipe.id));
      fav.textContent = save.favoriteRecipeId === recipe.id ? '偏爱中' : known ? '偏爱' : '未解锁';
      row.appendChild(fav);
    }
    list.appendChild(row);
  };
  for (const recipe of recipes.recipes) appendRecipe(recipe);
  const creativeRecipes = Object.values(save.cookbook).map(entry => entry?.recipe).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
  if (creativeRecipes.length) {
    const heading = document.createElement('h2');
    heading.className = 'recipe-section-heading';
    heading.textContent = `随机创作 · ${creativeRecipes.length} 道`;
    list.appendChild(heading);
    for (const recipe of creativeRecipes) appendRecipe(recipe, true);
  }
  els.panel.replaceChildren(list);
}

function renderSettings() {
  const pct = Math.round((save.catScale || 1) * 100);
  const wrap = document.createElement('div');
  wrap.innerHTML = `
    <div class="setting-card">
      <div class="setting-top"><span>整体大小</span><span id="size-pct">${pct}%</span></div>
      <input id="cat-size-range" type="range" min="55" max="145" step="5" value="${pct}">
      <div class="preset-row">
        ${[75, 100, 125, 145].map(v => `<button type="button" class="preset-btn${pct === v ? ' active' : ''}" data-size="${v}">${v}%</button>`).join('')}
      </div>
    </div>
    <div class="setting-card">
      <div class="setting-top"><span>桌面窗口</span><span>快捷键 · 右键</span></div>
      <div class="preset-row" style="grid-template-columns: repeat(2, 1fr);">
        <button type="button" class="preset-btn" data-win="center">移动到屏幕中央</button>
        <button type="button" class="preset-btn" data-win="stow">收纳 / 恢复厨具</button>
      </div>
    </div>
    <div class="donate-group">
      <div class="donate-summary">
        <span>🥫 给毛桃投喂罐罐</span>
        <span class="donate-meta">感谢支持</span>
      </div>
      <div class="donate-body">
        <img class="donate-qr-img" src="donate-qr.jpg" alt="给毛桃投喂罐罐赞赏码">
        <p class="donate-thanks">您的赞赏是我持续创作的动力 🐾<br>感谢给毛桃投喂小罐罐！</p>
      </div>
    </div>
  `;
  els.panel.replaceChildren(wrap);
}

function render() {
  for (const b of els.tabs) b.classList.toggle('active', b.dataset.tab === currentTab);
  if (currentTab === 'appearance') renderAppearance();
  else if (currentTab === 'prep') renderPrep();
  else if (currentTab === 'wardrobe') renderWardrobe();
  else if (currentTab === 'cookbook') renderCookbook();
  else renderSettings();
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
  els.btnHide.addEventListener('click', () => api?.toggleVisible?.());
  els.btnStow.addEventListener('click', () => api?.toggleStow?.());
  els.btnQuit.addEventListener('click', () => api?.quitApp?.());
  els.tabs.forEach(b => b.addEventListener('click', () => { currentTab = b.dataset.tab; render(); }));

  els.panel.addEventListener('click', e => {
    const subBtn = e.target.closest('[data-sub]');
    if (subBtn) { wardrobeSub = subBtn.dataset.sub; render(); return; }
    const eyeBtn = e.target.closest('[data-eye]');
    if (eyeBtn) { save.eyeColor = eyeBtn.dataset.eye; persistAndSync(); render(); return; }
    const hlBtn = e.target.closest('[data-eyehl]');
    if (hlBtn) { save.eyeHighlight = hlBtn.dataset.eyehl; persistAndSync(); render(); return; }
    const stBtn = e.target.closest('[data-eyestyle]');
    if (stBtn) { save.eyeStyle = stBtn.dataset.eyestyle; persistAndSync(); render(); return; }
    const sizeBtn = e.target.closest('[data-size]');
    if (sizeBtn) {
      save.catScale = Number(sizeBtn.dataset.size) / 100;
      persistAndSync();
      render();
      return;
    }
    const winBtn = e.target.closest('[data-win]');
    if (winBtn) {
      if (winBtn.dataset.win === 'center') api?.centerPet?.();
      else api?.toggleStow?.();
      return;
    }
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
      const owned = save.unlocked[group].includes(id);
      const sel = selectWardrobeItem({ item, group, slot: key, owned });
      if (sel.mode === 'equip') {
        if (activeTrial && activeTrial.slot === key) activeTrial = null;
        save.equipped[key] = id;
        persistAndSync();
      } else if (sel.mode === 'trial') {
        activeTrial = sel.trial;
        api?.syncSave?.(attachTransientTrial(save, activeTrial));
      }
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
    const pctEl = document.getElementById('size-pct');
    if (pctEl) pctEl.textContent = `${Math.round(save.catScale * 100)}%`;
    persistAndSync();
  });

  api.onMenuOpen?.(() => { save = loadSave(); render(); });
  api.onSaveSync?.(next => {
    if (next) {
      activeTrial = extractTransientTrial(next);
      save = stripTransientTrial(next);
      render();
    }
  });
}

init();
