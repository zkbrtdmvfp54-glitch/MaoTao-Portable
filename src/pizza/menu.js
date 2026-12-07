import { catPreviewSvg, pizzaIconSvg, toppingIconSvg } from './cat-preview.js';
import { appendDesktopHeadwear } from '../desktop-wardrobe.js';
import { attachTransientTrial, confirmWardrobeTrial, createTrialBannerElement, extractTransientTrial, selectWardrobeItem, stripTransientTrial } from '../shared-wardrobe-trial.mjs';

const api = window.maotao;
const SAVE_KEY = 'maotao_pizza_save_v1';

const PIZZA_TOPPINGS = [
  { id: 'tomato', name: '番茄片', group: 'base', cost: 0 },
  { id: 'cheese', name: '芝士粒', group: 'base', cost: 0 },
  { id: 'basil', name: '罗勒叶', group: 'base', cost: 0 },
  { id: 'mushroom', name: '蘑菇', group: 'base', cost: 0 },
  { id: 'olive', name: '黑橄榄', group: 'base', cost: 0 },
  { id: 'pepperoni', name: '意式腊肠', group: 'base', cost: 0 },
  { id: 'onion', name: '紫洋葱', group: 'extra', cost: 15 },
  { id: 'pepper', name: '彩椒', group: 'extra', cost: 15 },
  { id: 'corn', name: '甜玉米', group: 'extra', cost: 20 },
  { id: 'ham', name: '火腿片', group: 'extra', cost: 25 },
  { id: 'pineapple', name: '菠萝块', group: 'extra', cost: 25 },
  { id: 'chicken', name: '烤鸡丁', group: 'extra', cost: 30 },
  { id: 'shrimp', name: '鲜虾仁', group: 'extra', cost: 35 }
];

const PIZZA_RECIPES = [
  { id: 'margherita', name: '玛格丽特披萨', desc: '经典意式红酱打底，番茄片、芝士粒与罗勒叶交织浓郁香气' },
  { id: 'pepperoni', name: '意式腊肠披萨', desc: '满满萨拉米腊肠片配橄榄与拉丝芝士，窑炉现烤焦香扑鼻' },
  { id: 'olive-mushroom', name: '黑橄榄蘑菇披萨', desc: '鲜嫩白蘑菇搭配醇厚黑橄榄与芝士，素食党的心头好' },
  { id: 'rome-tomato', name: '罗马番茄罗勒披萨', desc: '双份阳光番茄配新鲜罗勒叶，清爽果香还原街头窑炉味' },
  { id: 'double-cheese', name: '双倍芝士腊肠披萨', desc: '厚铺拉丝芝士包裹咸香腊肠，每一口都是满满奶香' },
  { id: 'hawaiian', name: '夏威夷风情披萨', desc: '香甜菠萝块遇上嫩火腿片与玉米粒，酸甜爽口' },
  { id: 'garden', name: '田园蔬菜披萨', desc: '彩椒圈、褐蘑菇、紫洋葱与罗勒叶，清新满分的蔬菜盛宴' },
  { id: 'seafood', name: '海鲜玉米披萨', desc: '鲜嫩大虾仁搭配甜玉米粒与浓香芝士，大海的味道' },
  { id: 'chicken', name: '烤鸡蘑菇披萨', desc: '炙烤鸡丁与切片褐蘑菇佐以罗勒，肉香与菌香完美融合' },
  { id: 'mexican', name: '墨西哥辣味披萨', desc: '彩椒圈、意式腊肠与玉米粒的热情碰撞，微辣开胃' },
  { id: 'ham-corn', name: '火腿玉米披萨', desc: '火腿片、金黄甜玉米与菠萝块，大人小孩都爱的经典口味' },
  { id: 'onion-pepperoni', name: '洋葱腊肠披萨', desc: '焦糖紫洋葱甜香解腻，衬托意式腊肠的醇厚风味' },
  { id: 'bell-pepper', name: '彩椒烤鸡披萨', desc: '爽脆彩椒遇上多汁烤鸡丁，色彩缤纷香气四溢' },
  { id: 'shrimp-pineapple', name: '鲜虾菠萝披萨', desc: 'Q 弹鲜虾仁搭配清甜菠萝块，酸甜海鲜二重奏' },
  { id: 'supreme', name: '超级至尊披萨', desc: '腊肠、火腿、蘑菇、彩椒与黑橄榄齐上阵，满足感爆棚' },
  { id: 'creamy-chicken', name: '玉米烤鸡披萨', desc: '奶香玉米粒搭配烤鸡丁与火腿片，香浓饱腹首选' },
  { id: 'garlic-shrimp', name: '罗勒鲜虾披萨', desc: '清香罗勒叶与番茄片衬托弹牙鲜虾仁，鲜美不腻' },
  { id: 'tropical-feast', name: '海陆盛宴披萨', desc: '鲜虾仁、火腿片、菠萝块与甜玉米豪华混搭，派对王者' }
];

const wardrobe = {
  coats: [
    { id: 'silvertabby', name: '银虎斑', cost: 0 },
    { id: 'solidblack', name: '黑猫', cost: 0 },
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
    { id: 'headphones', name: '经典头戴', cost: 0, defaultHex: '#83b29a' },
    { id: 'chefhat', name: '厨师帽', cost: 0 },
    { id: 'crown', name: '迷你皇冠', cost: 0, defaultHex: '#f5c547' },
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
  coins: 0, pies: 0, coat: 'solidblack', hat: 'headphones', neck: 'none', eyeColor: 'auto', eyeHighlight: 'sparkle', eyeStyle: 'auto', scale: 1,
  favoritePizzaId: null, cookbook: {},
  unlockedToppings: ['tomato', 'cheese', 'basil', 'mushroom', 'olive', 'pepperoni'],
  enabledToppings: ['tomato', 'cheese', 'basil', 'mushroom', 'olive', 'pepperoni'],
  unlockedCoats: ['silvertabby', 'solidblack'],
  unlockedHats: ['none', 'headphones', 'chefhat', 'crown', 'xmas', 'birthday'],
  unlockedNecks: ['none', 'bell', 'xmascape']
};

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

function loadSave() {
  const result = copy(defaultSave);
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (raw && typeof raw === 'object') {
      if (Number.isSafeInteger(raw.coins) && raw.coins >= 0) result.coins = raw.coins;
      if (Number.isSafeInteger(raw.pies) && raw.pies >= 0) result.pies = raw.pies;
      if (Array.isArray(raw.unlockedToppings)) result.unlockedToppings = [...new Set([...result.unlockedToppings, ...raw.unlockedToppings.filter(id => PIZZA_TOPPINGS.some(x => x.id === id))])];
      if (Array.isArray(raw.enabledToppings)) {
        const filtered = [...new Set(raw.enabledToppings.filter(id => result.unlockedToppings.includes(id)))];
        if (filtered.length >= 1) result.enabledToppings = filtered;
      }
      if (Array.isArray(raw.unlockedCoats)) result.unlockedCoats = [...new Set([...result.unlockedCoats, ...raw.unlockedCoats.filter(id => wardrobe.coats.some(x => x.id === id))])];
      if (Array.isArray(raw.unlockedHats)) result.unlockedHats = [...new Set([...result.unlockedHats, ...raw.unlockedHats.filter(id => wardrobe.hats.some(x => x.id === id))])];
      if (Array.isArray(raw.unlockedNecks)) result.unlockedNecks = [...new Set([...result.unlockedNecks, ...raw.unlockedNecks.filter(id => wardrobe.necks.some(x => x.id === id))])];
      if (wardrobe.coats.some(x => x.id === raw.coat) && result.unlockedCoats.includes(raw.coat)) result.coat = raw.coat;
      if (wardrobe.hats.some(x => x.id === raw.hat) && result.unlockedHats.includes(raw.hat)) result.hat = raw.hat;
      if (wardrobe.necks.some(x => x.id === raw.neck) && result.unlockedNecks.includes(raw.neck)) result.neck = raw.neck;
      if (typeof raw.eyeColor === 'string' && EYES.some(e => e.id === raw.eyeColor)) result.eyeColor = raw.eyeColor;
      if (typeof raw.eyeHighlight === 'string' && EYE_HIGHLIGHTS.some(e => e.id === raw.eyeHighlight)) result.eyeHighlight = raw.eyeHighlight;
      if (typeof raw.eyeStyle === 'string' && EYE_STYLES.some(e => e.id === raw.eyeStyle)) result.eyeStyle = raw.eyeStyle;
      if (Number.isFinite(raw.scale)) result.scale = Math.max(0.55, Math.min(1.45, raw.scale));
      if (typeof raw.favoritePizzaId === 'string' && PIZZA_RECIPES.some(r => r.id === raw.favoritePizzaId)) result.favoritePizzaId = raw.favoritePizzaId;
      if (raw.cookbook && typeof raw.cookbook === 'object') {
        for (const r of PIZZA_RECIPES) {
          const count = raw.cookbook[r.id]?.count;
          if (Number.isSafeInteger(count) && count > 0) result.cookbook[r.id] = { count };
        }
      }
    }
  } catch {}
  return result;
}

function persistAndSync() {
  const cleanSave = stripTransientTrial(save);
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(cleanSave)); } catch {}
  api?.syncSave?.(attachTransientTrial(cleanSave, activeTrial));
}

function effectiveSlot(slot) {
  return activeTrial?.slot === slot ? activeTrial.id : save[slot];
}

function confirmMenuTrialPurchase() {
  if (!activeTrial) return;
  const unlockMap = { coats: 'unlockedCoats', hats: 'unlockedHats', necks: 'unlockedNecks' };
  const unlockKey = unlockMap[activeTrial.group];
  const { slot, id } = activeTrial;
  const res = confirmWardrobeTrial({
    trial: activeTrial,
    coins: save.coins,
    unlockedList: save[unlockKey]
  });
  if (!res.ok) { render(); return; }
  save.coins = res.coins;
  save[unlockKey] = res.unlocked;
  save[slot] = id;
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

function renderAppearance() {
  const frag = document.createDocumentFragment();
  appendTrialBannerIfActive(frag);
  const h = document.createElement('div');
  h.className = 'section-head';
  h.innerHTML = '<span>选择花色</span><span>全系 12 款</span>';
  const grid = document.createElement('div');
  grid.className = 'coat-grid';
  const curCoat = effectiveSlot('coat');
  for (const c of wardrobe.coats) {
    const owned = save.unlockedCoats.includes(c.id);
    const active = curCoat === c.id;
    const isTrial = activeTrial?.group === 'coats' && activeTrial?.id === c.id;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `coat-swatch-item${active ? ' active' : ''}`;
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
  const unlockKey = wardrobeSub === 'head' ? 'unlockedHats' : 'unlockedNecks';
  const slot = wardrobeSub === 'head' ? 'hat' : 'neck';
  const coatId = effectiveSlot('coat') || 'silvertabby';
  const curSlotVal = effectiveSlot(slot);
  for (const item of wardrobe[group]) {
    const owned = save[unlockKey].includes(item.id);
    const active = curSlotVal === item.id;
    const isTrial = activeTrial?.group === group && activeTrial?.id === item.id;
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `w-card${active ? ' active' : ''}`;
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

function renderPrep() {
  const frag = document.createDocumentFragment();
  for (const [group, label] of [['base', '经典基础（默认解锁）'], ['extra', '风味加料（金币解锁）']]) {
    const head = document.createElement('div');
    head.className = 'prep-group-title';
    head.textContent = label;
    const grid = document.createElement('div');
    grid.className = 'prep-grid';
    for (const item of PIZZA_TOPPINGS.filter(t => t.group === group)) {
      const unlocked = save.unlockedToppings.includes(item.id);
      const enabled = save.enabledToppings.includes(item.id);
      const card = document.createElement('article');
      card.className = `prep-card${enabled ? ' is-enabled' : ''}${unlocked ? '' : ' is-locked'}`;
      card.innerHTML = `<span class="icon-box">${toppingIconSvg(item.id)}</span><div><div class="prep-name">${item.name}</div><div class="prep-desc">${unlocked ? (enabled ? '已摆上台面' : '已拥有') : `🪙 ${item.cost}`}</div></div>`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `prep-btn${unlocked ? (enabled ? ' is-check is-active' : ' is-check') : ''}`;
      btn.dataset.action = 'topping';
      btn.dataset.id = item.id;
      btn.textContent = unlocked ? (enabled ? '✓' : '') : `🪙 ${item.cost}`;
      btn.disabled = !unlocked && save.coins < item.cost;
      card.appendChild(btn);
      grid.appendChild(card);
    }
    frag.append(head, grid);
  }
  els.panel.replaceChildren(frag);
}

function renderCookbook() {
  const list = document.createElement('div');
  list.className = 'recipe-list';
  for (const r of PIZZA_RECIPES) {
    const known = Boolean(save.cookbook?.[r.id]);
    const row = document.createElement('article');
    row.className = `recipe-row${known ? ' is-known' : ''}`;
    row.innerHTML = `<span class="recipe-icon-box">${pizzaIconSvg(r, known)}</span><div><div class="recipe-title">${known ? r.name : '尚未发现的披萨'}</div><div class="recipe-sub">${known ? `出炉 ${save.cookbook[r.id].count} 次 · ${r.desc}` : '首次烘烤出炉解锁 · 轮换配方'}</div></div>`;
    const fav = document.createElement('button');
    fav.type = 'button';
    fav.className = 'fav-btn';
    fav.dataset.action = 'favorite';
    fav.dataset.id = r.id;
    fav.disabled = !known;
    fav.setAttribute('aria-pressed', String(save.favoritePizzaId === r.id));
    fav.textContent = save.favoritePizzaId === r.id ? '偏爱中' : known ? '偏爱' : '未解锁';
    row.appendChild(fav);
    list.appendChild(row);
  }
  els.panel.replaceChildren(list);
}

function renderSettings() {
  const pct = Math.round((save.scale || 1) * 100);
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
  `;
  els.panel.replaceChildren(wrap);
}

function render() {
  els.coinCount.textContent = String(save.coins);
  const unlockedCount = Object.keys(save.cookbook || {}).length;
  els.statusText.textContent = `联动中 · 图鉴 ${unlockedCount}/${PIZZA_RECIPES.length} · 已烤 ${save.pies} 张`;
  for (const b of els.tabs) b.classList.toggle('active', b.dataset.tab === currentTab);
  if (currentTab === 'appearance') renderAppearance();
  else if (currentTab === 'prep') renderPrep();
  else if (currentTab === 'wardrobe') renderWardrobe();
  else if (currentTab === 'cookbook') renderCookbook();
  else renderSettings();
}

save = loadSave();
render();

els.header.addEventListener('pointerdown', e => {
  if (e.button === 0 && !e.target.closest('button')) api?.menuDragStart?.();
});
els.closeBtn.addEventListener('click', () => {
  if (activeTrial) { activeTrial = null; api?.syncSave?.(attachTransientTrial(save, null)); }
  api?.closeMenu?.();
});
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
    save.scale = Number(sizeBtn.dataset.size) / 100;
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
  const topBtn = e.target.closest('button[data-action="topping"]');
  if (topBtn && !topBtn.disabled) {
    const id = topBtn.dataset.id;
    const item = PIZZA_TOPPINGS.find(t => t.id === id);
    if (!item) return;
    if (!save.unlockedToppings.includes(id)) {
      if (save.coins < item.cost) return;
      save.coins -= item.cost;
      save.unlockedToppings.push(id);
      save.enabledToppings.push(id);
    } else if (save.enabledToppings.includes(id)) {
      if (save.enabledToppings.length <= 3) return;
      save.enabledToppings = save.enabledToppings.filter(x => x !== id);
    } else {
      save.enabledToppings.push(id);
    }
    persistAndSync();
    render();
    return;
  }
  const favBtn = e.target.closest('button[data-action="favorite"]');
  if (favBtn && !favBtn.disabled) {
    const id = favBtn.dataset.id;
    save.favoritePizzaId = save.favoritePizzaId === id ? null : id;
    persistAndSync();
    render();
    return;
  }
  const btn = e.target.closest('button[data-group]');
  if (!btn || btn.disabled) return;
  const { group, id } = btn.dataset;
  const meta = {
    coats: { unlockKey: 'unlockedCoats', slot: 'coat' },
    hats: { unlockKey: 'unlockedHats', slot: 'hat' },
    necks: { unlockKey: 'unlockedNecks', slot: 'neck' }
  }[group];
  const item = wardrobe[group]?.find(x => x.id === id);
  if (!meta || !item) return;
  const owned = save[meta.unlockKey].includes(id);
  const sel = selectWardrobeItem({ item, group, slot: meta.slot, owned });
  if (sel.mode === 'equip') {
    if (activeTrial?.slot === meta.slot) activeTrial = null;
    save[meta.slot] = id;
    persistAndSync();
  } else if (sel.mode === 'trial') {
    activeTrial = sel.trial;
    api?.syncSave?.(attachTransientTrial(save, activeTrial));
  }
  render();
});

els.panel.addEventListener('input', e => {
  if (e.target?.id !== 'cat-size-range') return;
  save.scale = Math.max(0.55, Math.min(1.45, Number(e.target.value) / 100));
  const pctEl = document.getElementById('size-pct');
  if (pctEl) pctEl.textContent = `${Math.round(save.scale * 100)}%`;
  persistAndSync();
});

api?.onMenuOpen?.(() => { save = loadSave(); render(); });
api?.onSaveSync?.(next => {
  if (next) {
    activeTrial = extractTransientTrial(next);
    save = stripTransientTrial(next);
    render();
  }
});
