import { FULL_GAME_VIEWPORT, GAME_WINDOW_HEIGHT, GAME_WINDOW_WIDTH, pizzaCatViewport, pizzaEdgePeekViewport, pizzaSceneViewport } from '../game-window-viewport.mjs';
import { appendDesktopHeadwear, configureDesktopCatHoods } from '../desktop-wardrobe.js';
import { attachTransientTrial, confirmWardrobeTrial, createTrialBannerElement, extractTransientTrial, selectWardrobeItem, stripTransientTrial } from '../shared-wardrobe-trial.mjs';

configureDesktopCatHoods();
const api = window.maotao;
const WIDTH = 800;
const HEIGHT = 520;
const WINDOW_WIDTH = GAME_WINDOW_WIDTH;
const WINDOW_HEIGHT = GAME_WINDOW_HEIGHT;
const PET_WINDOW_WIDTH = WINDOW_WIDTH;
const PET_WINDOW_HEIGHT = WINDOW_HEIGHT;
const MASK_WIDTH = 80;
const MASK_HEIGHT = 52;
const SAVE_KEY = 'maotao_pizza_save_v1';
const TARGET_TOPPINGS = 24;
const coats = [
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
];
const hats = [
  { id: 'none', name: '不戴', cost: 0 },
  { id: 'headphones', name: '经典头戴', cost: 0 },
  { id: 'chefhat', name: '厨师帽', cost: 0 },
  { id: 'crown', name: '迷你皇冠', cost: 0 },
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
];
const necks = [
  { id: 'none', name: '不戴', cost: 0 },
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
];
appendDesktopHeadwear(hats);
const defaultSave = {
  coins: 0, pies: 0, coat: 'solidblack', hat: 'headphones', neck: 'none', scale: 1,
  eyeColor: 'auto', eyeHighlight: 'sparkle', eyeStyle: 'auto',
  favoritePizzaId: null, cookbook: {},
  unlockedToppings: ['tomato', 'cheese', 'basil', 'mushroom', 'olive', 'pepperoni'],
  enabledToppings: ['tomato', 'cheese', 'basil', 'mushroom', 'olive', 'pepperoni'],
  unlockedCoats: ['silvertabby', 'solidblack'],
  unlockedHats: ['none', 'headphones', 'chefhat', 'crown', 'xmas', 'birthday'],
  unlockedNecks: ['none', 'bell', 'xmascape']
};
const els = {
  stage: document.getElementById('pizza-scene'),
  host: document.getElementById('cat-host'),
  fallback: document.getElementById('cat-fallback'),
  progress: document.getElementById('progress-label'),
  fill: document.getElementById('progress-fill'),
  pill: document.getElementById('progress-pill'),
  coin: document.getElementById('coin-count'),
  panelCoin: document.getElementById('panel-coins'),
  toggle: document.getElementById('wardrobe-toggle'),
  panel: document.getElementById('wardrobe-panel'),
  close: document.getElementById('wardrobe-close'),
  coats: document.getElementById('coat-options'),
  hats: document.getElementById('hat-options'),
  size: document.getElementById('cat-size'),
  sizeValue: document.getElementById('cat-size-value'),
  toast: document.getElementById('pet-toast'),
  coinFloat: document.getElementById('coin-float'),
  stowToggle: document.getElementById('stow-toggle')
};

let save = null;
let catApi = null;
let pizza3d = null;
let toppings = 0;
let gameState = 'ADDING';
let resetTimer = null;
let toastTimer = null;
let maskFrame = 0;
let actionSide = false;
let coinAnimationTimer = null;
let isStowed = false;
let manuallyStowed = false;
let windowDragActive = false;
let dragStart = null;
let edgePeekSide = null;
let peekPressTimer = null;
let activeTrial = null;

function copy(value) { return JSON.parse(JSON.stringify(value)); }
function loadSave() {
  const result = copy(defaultSave);
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (raw && Number.isSafeInteger(raw.coins) && raw.coins >= 0) result.coins = raw.coins;
    if (raw && Number.isSafeInteger(raw.pies) && raw.pies >= 0) result.pies = raw.pies;
    if (raw && coats.some(item => item.id === raw.coat) && (result.unlockedCoats.includes(raw.coat) || raw.unlockedCoats?.includes(raw.coat))) {
      result.coat = raw.coat;
    }
    if (raw && hats.some(item => item.id === raw.hat) && (result.unlockedHats.includes(raw.hat) || raw.unlockedHats?.includes(raw.hat))) {
      result.hat = raw.hat;
    }
    if (Array.isArray(raw?.unlockedToppings)) result.unlockedToppings = [...new Set([...result.unlockedToppings, ...raw.unlockedToppings.filter(id => typeof id === 'string')])];
    if (Array.isArray(raw?.enabledToppings)) {
      const filtered = [...new Set(raw.enabledToppings.filter(id => result.unlockedToppings.includes(id)))];
      if (filtered.length >= 1) result.enabledToppings = filtered;
    }
    if (Array.isArray(raw?.unlockedCoats)) result.unlockedCoats = [...new Set([...result.unlockedCoats, ...raw.unlockedCoats.filter(id => coats.some(item => item.id === id))])];
    if (Array.isArray(raw?.unlockedHats)) result.unlockedHats = [...new Set([...result.unlockedHats, ...raw.unlockedHats.filter(id => hats.some(item => item.id === id))])];
    if (Array.isArray(raw?.unlockedNecks)) result.unlockedNecks = [...new Set([...result.unlockedNecks, ...raw.unlockedNecks.filter(id => necks.some(item => item.id === id))])];
    if (raw && necks.some(item => item.id === raw.neck) && result.unlockedNecks.includes(raw.neck)) {
      result.neck = raw.neck;
    }
    if (Number.isFinite(raw?.scale)) result.scale = Math.max(0.55, Math.min(1.45, raw.scale));
    if (typeof raw?.eyeColor === 'string') result.eyeColor = raw.eyeColor;
    if (typeof raw?.eyeHighlight === 'string') result.eyeHighlight = raw.eyeHighlight;
    if (typeof raw?.eyeStyle === 'string') result.eyeStyle = raw.eyeStyle;
    if (typeof raw?.favoritePizzaId === 'string') result.favoritePizzaId = raw.favoritePizzaId;
    if (raw?.cookbook && typeof raw.cookbook === 'object') {
      for (const [k, v] of Object.entries(raw.cookbook)) {
        if (Number.isSafeInteger(v?.count) && v.count > 0) result.cookbook[k] = { count: v.count };
      }
    }
  } catch {}
  return result;
}
function persist() {
  const cleanSave = stripTransientTrial(save);
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(cleanSave)); }
  catch (error) { console.warn('猫猫披萨存档写入失败', error); }
  api?.syncSave?.(attachTransientTrial(cleanSave, activeTrial));
}
function showToast(message, duration = 1500) {
  els.toast.textContent = message;
  els.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { els.toast.hidden = true; }, duration);
}
function updateCoins() {
  els.coin.textContent = String(save.coins);
  els.panelCoin.textContent = String(save.coins);
}
function updateProgress() {
  const pct = Math.round(toppings / TARGET_TOPPINGS * 100);
  const recipeName = pizza3d?.recipeName || '玛格丽特';
  els.fill.style.width = pct + '%';
  els.pill.classList.toggle('is-baking', gameState === 'BAKING');
  els.pill.classList.toggle('is-served', gameState === 'SERVED');
  if (gameState === 'ADDING') els.progress.textContent = recipeName + ' · 铺料 ' + toppings + '/' + TARGET_TOPPINGS + ' · 按键或轻点桌面';
  else if (gameState === 'BAKING') els.progress.textContent = recipeName + ' · 正在窑炉里烘烤…';
  else els.progress.textContent = recipeName + '披萨出炉 · 小鱼干 +' + (save.pies % 3 === 0 ? 18 : 12);
}
function showCoinFloat(reward) {
  els.coinFloat.textContent = '+' + reward + ' ✦';
  els.coinFloat.classList.remove('show');
  void els.coinFloat.offsetWidth;
  els.coinFloat.classList.add('show');
  clearTimeout(coinAnimationTimer);
  coinAnimationTimer = setTimeout(() => els.coinFloat.classList.remove('show'), 1200);
}
function finishPizza() {
  if (gameState !== 'BAKING') return;
  const recipeId = pizza3d?.recipeId || 'margherita';
  const recipeName = pizza3d?.recipeName || '披萨';
  gameState = 'SERVED';
  save.pies += 1;
  save.cookbook = save.cookbook || {};
  save.cookbook[recipeId] = { count: (save.cookbook[recipeId]?.count || 0) + 1 };
  const reward = save.pies % 3 === 0 ? 18 : 12;
  save.coins += reward;
  persist();
  pizza3d?.serve();
  updateCoins();
  updateProgress();
  showCoinFloat(reward);
  showToast(recipeName + '披萨出炉！金币 +' + reward, 1400);
  clearTimeout(resetTimer);
  resetTimer = setTimeout(() => {
    toppings = 0;
    gameState = 'ADDING';
    pizza3d?.reset();
    const nextTarget = save.favoritePizzaId && save.cookbook?.[save.favoritePizzaId] ? save.favoritePizzaId : save.pies;
    pizza3d?.setRecipe(nextTarget);
    updateProgress();
  }, 1500);
}
function gameAction() {
  if (isStowed) return;
  if (!save || gameState !== 'ADDING' || !els.panel.hidden) return;
  api.claimInputOwner?.();
  actionSide = !actionSide;
  pizza3d?.queueTopping(toppings, actionSide ? 'left' : 'right');
  toppings = Math.min(TARGET_TOPPINGS, toppings + 1);
  updateProgress();
  if (toppings === TARGET_TOPPINGS) {
    gameState = 'BAKING';
    updateProgress();
    pizza3d?.bake();
    showToast('料铺好了，毛桃送进窑炉啦！', 1500);
  }
}
function effectivePizzaSlot(slot) {
  return activeTrial?.slot === slot ? activeTrial.id : save[slot];
}

function applyPizzaVisuals() {
  if (!catApi) return;
  catApi.setOptions({
    coat: effectivePizzaSlot('coat'),
    accessory: effectivePizzaSlot('hat'),
    neckAccessory: effectivePizzaSlot('neck') || 'none',
    eyeColor: save.eyeColor || 'auto',
    eyeHighlight: save.eyeHighlight || 'sparkle',
    eyeStyle: save.eyeStyle || 'auto'
  });
}

function clearPizzaTrial({ restore = true } = {}) {
  if (!activeTrial) return;
  activeTrial = null;
  if (restore) {
    applyPizzaVisuals();
    api?.syncSave?.(attachTransientTrial(save, null));
  }
}

function confirmPizzaTrialPurchase() {
  if (!activeTrial) return;
  const unlockMap = { coats: 'unlockedCoats', hats: 'unlockedHats', necks: 'unlockedNecks' };
  const unlockKey = unlockMap[activeTrial.group];
  const { slot, id, name } = activeTrial;
  const res = confirmWardrobeTrial({
    trial: activeTrial,
    coins: save.coins,
    unlockedList: save[unlockKey]
  });
  if (!res.ok) {
    showToast('金币不足，再烤几张披萨就能解锁。');
    renderOptions();
    return;
  }
  save.coins = res.coins;
  save[unlockKey] = res.unlocked;
  save[slot] = id;
  activeTrial = null;
  persist();
  applyPizzaVisuals();
  updateCoins();
  renderOptions();
  showToast(`已购买并穿戴${name}！`);
}

function setPanel(open) {
  if (open && isStowed) {
    manuallyStowed = false;
    setStowed(false, { resize: false });
  }
  if (!open && activeTrial) {
    clearPizzaTrial({ restore: true });
  }
  els.panel.hidden = !open;
  els.toggle.setAttribute('aria-expanded', String(open));
  if (open) renderOptions();
  syncWindowViewport().catch(() => {});
  scheduleMask();
}
function renderOptions() {
  const existingBanner = els.panel.querySelector('.trial-banner');
  if (existingBanner) existingBanner.remove();
  if (activeTrial) {
    const banner = createTrialBannerElement({
      trial: activeTrial,
      coins: save.coins,
      onConfirm: confirmPizzaTrialPurchase,
      onCancel: () => {
        clearPizzaTrial({ restore: true });
        renderOptions();
        showToast('已取消试穿，恢复原装扮。');
      }
    });
    if (banner) els.panel.prepend(banner);
  }
  const make = (list, unlocked, selected, root, kind) => {
    root.replaceChildren();
    for (const item of list) {
      const button = document.createElement('button');
      const owns = unlocked.includes(item.id);
      const isTrial = activeTrial?.slot === kind && activeTrial?.id === item.id;
      button.type = 'button';
      button.textContent = owns ? item.name : isTrial ? `${item.name} · 试穿中` : `${item.name} · 试穿 (${item.cost})`;
      button.dataset.kind = kind;
      button.dataset.id = item.id;
      button.setAttribute('aria-pressed', String(selected === item.id));
      root.append(button);
    }
  };
  make(coats, save.unlockedCoats, effectivePizzaSlot('coat'), els.coats, 'coat');
  make(hats, save.unlockedHats, effectivePizzaSlot('hat'), els.hats, 'hat');
  els.size.value = String(Math.round(save.scale * 100));
  els.sizeValue.textContent = Math.round(save.scale * 100) + '%';
}
function changeStyle(event) {
  const button = event.target.closest('button[data-kind]');
  if (!button) return;
  const kind = button.dataset.kind;
  const groupName = kind === 'coat' ? 'coats' : 'hats';
  const unlockKey = kind === 'coat' ? 'unlockedCoats' : 'unlockedHats';
  const item = [...coats, ...hats].find(option => option.id === button.dataset.id);
  if (!item) return;
  const owned = save[unlockKey].includes(item.id);
  const sel = selectWardrobeItem({ item, group: groupName, slot: kind, owned });
  if (sel.mode === 'equip') {
    if (activeTrial?.slot === kind) activeTrial = null;
    save[kind] = item.id;
    persist();
    applyPizzaVisuals();
    updateCoins();
    renderOptions();
  } else if (sel.mode === 'trial') {
    activeTrial = sel.trial;
    applyPizzaVisuals();
    api?.syncSave?.(attachTransientTrial(save, activeTrial));
    renderOptions();
    showToast(`正在试穿${item.name}（确认购买需 ${item.cost} 金币）。`);
  }
}
function applyPizzaScale() {
  const sc = save?.scale || 1;
  const context = catApi?.getWokContext?.();
  if (context?.camera) {
    context.camera.zoom = sc;
    context.camera.updateProjectionMatrix();
  } else {
    context?.cat?.scale.setScalar(sc);
  }
}

function scheduleMask() {
  const current = ++maskFrame;
  requestAnimationFrame(() => {
    if (current !== maskFrame) return;
    const sc = save?.scale || 1;
    const scaleZone = ([left, top, width, height]) => {
      const cx = 400, cy = 260;
      return [cx + (left - cx) * sc, cy + (top - cy) * sc, width * sc, height * sc];
    };
    const zones = isStowed
      ? [scaleZone([252, 35, 300, 235])]
      : [
        scaleZone([252, 35, 300, 235]),
        scaleZone([30, 160, 740, 206])
      ];
    const mask = new Uint8Array(MASK_WIDTH * MASK_HEIGHT);
    for (let y = 0; y < MASK_HEIGHT; y++) {
      for (let x = 0; x < MASK_WIDTH; x++) {
        const px = (x + 0.5) * WIDTH / MASK_WIDTH;
        const py = (y + 0.5) * HEIGHT / MASK_HEIGHT;
        if (zones.some(([left, top, width, height]) => px >= left && px <= left + width && py >= top && py <= top + height)) {
          mask[y * MASK_WIDTH + x] = 1;
        }
      }
    }
    api?.setHitMask(mask);
  });
}
function trackCursor(point) {
  if (!catApi || !point || point.inside === false) return;
  catApi.setPointerNdc(Math.max(-1.3, Math.min(1.3, point.x / WIDTH * 2 - 1)), Math.max(-1.3, Math.min(1.3, 1 - point.y / HEIGHT * 2)));
}
function eventPoint(event) {
  const rect = els.stage.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * WIDTH / rect.width,
    y: (event.clientY - rect.top) * HEIGHT / rect.height
  };
}
function catWindowViewport() {
  return pizzaCatViewport(save?.scale || 1);
}
function applyWindowViewport(viewport) {
  if (viewport === FULL_GAME_VIEWPORT) {
    els.stage.style.width = '';
    els.stage.style.height = '';
    els.stage.style.left = '';
    els.stage.style.top = '';
    els.stage.style.position = '';
  } else {
    els.stage.style.width = `${WINDOW_WIDTH}px`;
    els.stage.style.height = `${WINDOW_HEIGHT}px`;
    els.stage.style.left = `${-viewport.x}px`;
    els.stage.style.top = `${-viewport.y}px`;
    els.stage.style.position = 'absolute';
  }
}
function currentViewport() {
  if (edgePeekSide === 'left' || edgePeekSide === 'right') {
    return pizzaEdgePeekViewport(edgePeekSide, 1);
  }
  const scale = save?.scale || 1;
  if (isStowed || windowDragActive) return catWindowViewport();
  if (!els.panel.hidden) return FULL_GAME_VIEWPORT;
  return pizzaSceneViewport(scale);
}
function syncWindowViewport() {
  const viewport = currentViewport();
  applyWindowViewport(viewport);
  return api.setWindowViewport(viewport);
}
function setStowed(value, options = {}) {
  isStowed = Boolean(value);
  if (isStowed && !els.panel.hidden) setPanel(false);
  pizza3d?.setStowed(isStowed);
  els.stage.classList.toggle('is-stowed', isStowed);
  document.body.classList.toggle('is-stowed', isStowed);
  els.stowToggle.setAttribute('aria-pressed', String(isStowed));
  els.stowToggle.textContent = isStowed ? '展开' : '收纳';
  els.stowToggle.setAttribute('aria-label', isStowed ? '展开披萨工作台' : '收纳厨具，只显示小猫');
  if (options.resize !== false && !edgePeekSide && !windowDragActive) syncWindowViewport().catch(error => {
    console.warn('调整披萨小猫透明窗口失败', error);
    isStowed = false;
    pizza3d?.setStowed(false);
    els.stage.classList.remove('is-stowed');
    document.body.classList.remove('is-stowed');
    els.stowToggle.setAttribute('aria-pressed', 'false');
    els.stowToggle.textContent = '收纳';
    applyWindowViewport(FULL_GAME_VIEWPORT);
  });
  else if (edgePeekSide && !windowDragActive) {
    applyWindowViewport(currentViewport());
  }
  scheduleMask();
}
function syncStowed() {
  setStowed(manuallyStowed || Boolean(edgePeekSide), { resize: !windowDragActive && !edgePeekSide });
}
function toggleManualStow() {
  manuallyStowed = !isStowed;
  syncStowed();
}
function dragScenePoint(event) {
  const vp = currentViewport();
  const w = window.innerWidth || vp.width || PET_WINDOW_WIDTH;
  const h = window.innerHeight || vp.height || PET_WINDOW_HEIGHT;
  return {
    // The native drag command expects coordinates inside the active viewport (0..vp.width, 0..vp.height).
    x: Math.max(0, Math.min(vp.width, event.clientX * vp.width / w)),
    y: Math.max(0, Math.min(vp.height, event.clientY * vp.height / h))
  };
}
function beginCatDrag() {
  if (!dragStart || dragStart.moved) return;
  const activeDrag = dragStart;
  clearTimeout(peekPressTimer);
  peekPressTimer = null;
  activeDrag.moved = true;
  windowDragActive = true;
  catApi?.setDragging?.(true);
  pizza3d?.setStowed?.(true);
  pizza3d?.setDragging?.(true);
  if (activeDrag.tucked) {
    applyWindowViewport(catWindowViewport());
    activeDrag.startPromise = Promise.resolve(api.dragStartFromEdgePeek?.()).then(() => {
      manuallyStowed = false;
      edgePeekSide = null;
      setStowed(false, { resize: false });
    }).catch(error => {
      console.warn('从屏幕边缘拖出披萨小猫失败', error);
      windowDragActive = false;
      catApi?.setDragging?.(false);
      pizza3d?.setDragging?.(false);
      syncStowed();
    });
  } else {
    const catVp = catWindowViewport();
    applyWindowViewport(catVp);
    activeDrag.startPromise = Promise.resolve(api.setWindowViewport(catVp)).then(() => {
      if (isStowed) {
        manuallyStowed = false;
        setStowed(false, { resize: false });
      }
      return api.dragStart?.(activeDrag.point);
    }).catch(error => {
      console.warn('展开披萨小猫窗口失败', error);
      windowDragActive = false;
      catApi?.setDragging?.(false);
      pizza3d?.setDragging?.(false);
      syncStowed();
    });
  }
}
function pointerDown(event) {
  if (!els.panel.hidden || event.button !== 0 || event.target.closest('button, .wardrobe-panel')) return;
  if (edgePeekSide) {
    dragStart = { x: event.clientX, y: event.clientY, point: dragScenePoint(event), moved: false, tucked: true, stowedBefore: isStowed };
    api.edgePeekPress?.(true);
    peekPressTimer = setTimeout(() => {
      if (dragStart?.tucked && !dragStart.moved) beginCatDrag();
    }, 380);
    try { els.stage.setPointerCapture(event.pointerId); } catch {}
    return;
  }
  // The cat's own parts answer a stationary click, while dragging (> 5px) moves the cat window.
  const part = pizza3d?.hitPart?.(event.clientX, event.clientY, els.host);
  const point = eventPoint(event);
  const sc = save?.scale || 1;
  const inCatBody = Math.abs(point.x - 400) <= 150 * sc && point.y >= 260 - 240 * sc && point.y <= 260 + 55 * sc;
  if (part || inCatBody) {
    dragStart = { x: event.clientX, y: event.clientY, point: dragScenePoint(event), moved: false, tucked: false, stowedBefore: isStowed, part };
    try { els.stage.setPointerCapture(event.pointerId); } catch {}
  } else if (!isStowed && point.y >= 220) {
    gameAction();
  }
}
function pointerMove(event) {
  if (!dragStart || dragStart.moved) return;
  if (Math.hypot(event.clientX - dragStart.x, event.clientY - dragStart.y) > 5) beginCatDrag();
}
async function pointerUp(event) {
  if (!dragStart) return;
  const activeDrag = dragStart;
  clearTimeout(peekPressTimer);
  peekPressTimer = null;
  const { moved, tucked, part } = activeDrag;
  dragStart = null;
  if (tucked) api.edgePeekPress?.(false);
  if (moved) {
    await activeDrag.startPromise;
    catApi?.setDragging?.(false);
    pizza3d?.setDragging?.(false);
    const nextSide = await api.dragEnd?.();
    edgePeekSide = nextSide === 'left' || nextSide === 'right' ? nextSide : null;
    catApi?.setEdgePeek?.(edgePeekSide);
    windowDragActive = false;
    pizza3d?.setStowed?.(manuallyStowed || Boolean(edgePeekSide));
    syncStowed();
  } else if (tucked) {
    pizza3d?.poke?.('head');
  } else if (part) {
    pizza3d?.poke?.(part);
  } else {
    gameAction();
  }
  try { els.stage.releasePointerCapture(event.pointerId); } catch {}
}
async function start() {
  if (!api) throw new Error('桌宠桥接未载入');
  save = loadSave();
  updateCoins();
  updateProgress();
  const preferences = await api.getPreferences();
  catApi = window.createCat(els.host, {
    coat: save.coat || preferences?.coat || 'silvertabby',
    eyeColor: save.eyeColor || preferences?.eyeColor || 'auto',
    eyeHighlight: save.eyeHighlight || preferences?.eyeHighlight || 'sparkle',
    eyeStyle: save.eyeStyle || preferences?.eyeStyle || 'auto',
    accessory: save.hat,
    neckAccessory: save.neck || 'none',
    keyboardStyle: 'cream',
    sleepMinutes: 0,
    focusMode: false
  });
  if (!catApi) throw new Error('WebGL 初始化失败');
  const handoverAudio = typeof Audio !== 'undefined' ? new Audio('../../assets/pet/audio/handover-laowu.mp3') : null;
  if (handoverAudio) handoverAudio.preload = 'auto';
  catApi.setOnHandoverStage?.(stage => {
    if (stage !== 'argue-in' || !handoverAudio) return;
    try {
      handoverAudio.pause();
      handoverAudio.currentTime = 0;
      handoverAudio.volume = 0.7;
      handoverAudio.play().catch(() => {});
    } catch {}
  });
  catApi.setOptions({
    showKeyboard: false, showMouse: false, showMug: false, followKeys: false,
    showKeyLabels: false, coat: save.coat, accessory: save.hat, neckAccessory: save.neck || 'none', sleepMinutes: 0
  });
  applyPizzaScale();
  pizza3d = window.attachMaoTaoPizza3D(catApi, { onBaked: finishPizza });
  pizza3d?.setEnabledToppings?.(save.enabledToppings);
  pizza3d?.setRecipe(save.favoritePizzaId && save.cookbook?.[save.favoritePizzaId] ? save.favoritePizzaId : save.pies);
  updateProgress();
  els.toggle.addEventListener('click', () => setPanel(els.panel.hidden));
  els.close.addEventListener('click', () => setPanel(false));
  els.panel.addEventListener('click', changeStyle);
  els.size.addEventListener('input', () => {
    save.scale = Number(els.size.value) / 100;
    applyPizzaScale();
    els.sizeValue.textContent = els.size.value + '%';
    syncWindowViewport().catch(() => {});
    persist();
  });
  els.stage.addEventListener('pointerdown', pointerDown);
  els.stage.addEventListener('pointermove', pointerMove);
  els.stage.addEventListener('pointerup', pointerUp);
  els.stage.addEventListener('pointercancel', pointerUp);
  els.stowToggle.addEventListener('click', toggleManualStow);
  els.stage.addEventListener('pointerdown', () => api.claimInputOwner?.(), true);
  els.stage.addEventListener('contextmenu', event => { event.preventDefault(); api.openMenu(); });
  window.addEventListener('keydown', event => {
    if (event.repeat || event.metaKey || event.ctrlKey || event.altKey || event.isComposing) return;
    if (event.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)) return;
    if (event.key === 'Escape') { setPanel(false); return; }
    gameAction();
  });
  window.addEventListener('resize', scheduleMask, { passive: true });
  api.onCursor(trackCursor);
  api.onDragMove?.(delta => {
    if (delta && Number.isFinite(delta.dx)) catApi?.dragImpulse?.(delta.dx, delta.dy || 0);
  });
  api.onEdgePeek?.(side => {
    edgePeekSide = side === 'left' || side === 'right' ? side : null;
    catApi?.setEdgePeek?.(edgePeekSide);
    if (!windowDragActive) syncStowed();
  });
  api.onInput(payload => { if (payload?.type === 'key') gameAction(); });
  api.onPanelOpen(() => setPanel(true));
  api.onPanelToggle(() => setPanel(els.panel.hidden));
  api.onStowToggle?.(toggleManualStow);
  api.onSaveSync?.(next => {
    if (!next || typeof next !== 'object') return;
    const prevCoat = effectivePizzaSlot('coat');
    activeTrial = extractTransientTrial(next);
    save = stripTransientTrial(next);
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {}
    if (catApi) {
      const nextCoat = effectivePizzaSlot('coat');
      const coatChanged = nextCoat !== prevCoat;
      if (coatChanged && catApi.switchCoatWithHandover) catApi.switchCoatWithHandover(nextCoat);
      catApi.setOptions({
        ...(coatChanged && catApi.switchCoatWithHandover ? {} : { coat: nextCoat }),
        accessory: effectivePizzaSlot('hat'), neckAccessory: effectivePizzaSlot('neck') || 'none',
        eyeColor: save.eyeColor || 'auto', eyeHighlight: save.eyeHighlight || 'sparkle', eyeStyle: save.eyeStyle || 'auto'
      });
    }
    applyPizzaScale();
    syncWindowViewport().catch(() => {});
    pizza3d?.setEnabledToppings?.(save.enabledToppings);
    if (gameState === 'ADDING' && toppings === 0 && pizza3d) {
      pizza3d.setRecipe(save.favoritePizzaId && save.cookbook?.[save.favoritePizzaId] ? save.favoritePizzaId : save.pies);
      updateProgress();
    }
    updateCoins();
    if (!els.panel.hidden) renderOptions();
    scheduleMask();
  });
  syncWindowViewport().catch(() => {});
  scheduleMask();
  window.addEventListener('beforeunload', () => {
    clearTimeout(resetTimer);
    clearTimeout(toastTimer);
    clearTimeout(coinAnimationTimer);
    pizza3d?.destroy();
    catApi?.destroy();
  }, { once: true });
}
start().catch(error => {
  console.error('猫猫披萨启动失败', error);
  els.fallback.hidden = false;
  showToast('披萨舞台没有加载成功，请检查本地安装文件。', 3500);
});
