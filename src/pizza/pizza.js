const api = window.maotao;
const WIDTH = 800;
const HEIGHT = 520;
const MASK_WIDTH = 80;
const MASK_HEIGHT = 52;
const SAVE_KEY = 'maotao_pizza_save_v1';
const TARGET_TOPPINGS = 24;
const coats = [
  { id: 'silvertabby', name: '银虎斑', cost: 0 },
  { id: 'solidblack', name: '黑猫', cost: 0 },
  { id: 'orange', name: '橘猫', cost: 30 },
  { id: 'calico', name: '三花', cost: 40 },
  { id: 'siamese', name: '暹罗', cost: 35 },
  { id: 'white', name: '异瞳白', cost: 50 }
];
const hats = [
  { id: 'headphones', name: '蓝绿耳机', cost: 0 },
  { id: 'chefhat', name: '厨师帽', cost: 0 },
  { id: 'beret', name: '披萨贝雷帽', cost: 20 },
  { id: 'sprout', name: '小嫩芽', cost: 20 },
  { id: 'fish', name: '咸鱼发箍', cost: 30 }
];
const defaultSave = {
  coins: 0, pies: 0, coat: 'solidblack', hat: 'headphones', scale: 1,
  unlockedCoats: ['silvertabby', 'solidblack'],
  unlockedHats: ['headphones', 'chefhat']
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
let dragStart = null;
let edgePeekSide = null;
let peekPressTimer = null;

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
    if (Array.isArray(raw?.unlockedCoats)) result.unlockedCoats = [...new Set([...result.unlockedCoats, ...raw.unlockedCoats.filter(id => coats.some(item => item.id === id))])];
    if (Array.isArray(raw?.unlockedHats)) result.unlockedHats = [...new Set([...result.unlockedHats, ...raw.unlockedHats.filter(id => hats.some(item => item.id === id))])];
    if (Number.isFinite(raw?.scale)) result.scale = Math.max(0.8, Math.min(1.25, raw.scale));
  } catch {}
  return result;
}
function persist() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); }
  catch (error) { console.warn('猫猫披萨存档写入失败', error); }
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
  const recipeName = pizza3d?.recipeName || '披萨';
  gameState = 'SERVED';
  save.pies += 1;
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
    pizza3d?.setRecipe(save.pies);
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
function setPanel(open) {
  els.panel.hidden = !open;
  els.toggle.setAttribute('aria-expanded', String(open));
  if (open) renderOptions();
  scheduleMask();
}
function renderOptions() {
  const make = (list, unlocked, selected, root, kind) => {
    root.replaceChildren();
    for (const item of list) {
      const button = document.createElement('button');
      const owns = unlocked.includes(item.id);
      button.type = 'button';
      button.textContent = owns ? item.name : item.name + ' · ' + item.cost;
      button.dataset.kind = kind;
      button.dataset.id = item.id;
      button.setAttribute('aria-pressed', String(selected === item.id));
      button.disabled = !owns && save.coins < item.cost;
      root.append(button);
    }
  };
  make(coats, save.unlockedCoats, save.coat, els.coats, 'coat');
  make(hats, save.unlockedHats, save.hat, els.hats, 'hat');
  els.size.value = String(Math.round(save.scale * 100));
  els.sizeValue.textContent = Math.round(save.scale * 100) + '%';
}
function changeStyle(event) {
  const button = event.target.closest('button[data-kind]');
  if (!button) return;
  const group = button.dataset.kind === 'coat' ? 'unlockedCoats' : 'unlockedHats';
  const item = [...coats, ...hats].find(option => option.id === button.dataset.id);
  if (!item) return;
  if (!save[group].includes(item.id)) {
    if (save.coins < item.cost) return showToast('金币不足，再烤几张披萨就能解锁。');
    save.coins -= item.cost;
    save[group].push(item.id);
  }
  if (group === 'unlockedCoats') {
    save.coat = item.id;
    catApi?.setOptions({ coat: item.id });
  } else {
    save.hat = item.id;
    catApi?.setOptions({ accessory: item.id });
  }
  persist();
  updateCoins();
  renderOptions();
}
function scheduleMask() {
  const current = ++maskFrame;
  requestAnimationFrame(() => {
    if (current !== maskFrame) return;
    const zones = isStowed
      ? [[252, 35, 300, 235], [596, 0, 204, 56]]
      : [
        [252, 35, 300, 235],
        [30, 160, 740, 206],
        [0, 0, 176, 54],
        [596, 0, 204, 56],
        [245, 458, 310, 62]
      ];
    if (!els.panel.hidden) zones.push([5, 5, WIDTH - 10, HEIGHT - 10]);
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
function setStowed(value) {
  isStowed = Boolean(value);
  pizza3d?.setStowed(isStowed);
  els.stage.classList.toggle('is-stowed', isStowed);
  els.stowToggle.setAttribute('aria-pressed', String(isStowed));
  els.stowToggle.textContent = isStowed ? '展开' : '收纳';
  els.stowToggle.setAttribute('aria-label', isStowed ? '展开披萨工作台' : '收纳厨具，只显示小猫');
  scheduleMask();
}
function dragScenePoint(event) {
  const rect = els.stage.getBoundingClientRect();
  const w = rect.width || WIDTH;
  const h = rect.height || HEIGHT;
  return {
    x: Math.max(0, Math.min(420, (event.clientX - rect.left) * 420 / w)),
    y: Math.max(0, Math.min(340, (event.clientY - rect.top) * 340 / h))
  };
}
function beginCatDrag() {
  if (!dragStart || dragStart.moved) return;
  clearTimeout(peekPressTimer);
  peekPressTimer = null;
  dragStart.moved = true;
  catApi?.setDragging?.(true);
  if (!isStowed) setStowed(true);
  if (dragStart.tucked) api.dragStartFromEdgePeek?.();
  else api.dragStart?.(dragStart.point);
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
  // The cat's own parts answer a press: the tail and the nose, and the head pets itself.
  const part = pizza3d?.hitPart?.(event.clientX, event.clientY, els.host);
  if (part) { pizza3d?.poke?.(part); return; }
  const point = eventPoint(event);
  if (point.x >= 262 && point.x <= 542 && point.y >= 40 && point.y <= 262) {
    dragStart = { x: event.clientX, y: event.clientY, point: dragScenePoint(event), moved: false, tucked: false, stowedBefore: isStowed };
    try { els.stage.setPointerCapture(event.pointerId); } catch {}
  } else {
    if (!isStowed) gameAction();
  }
}
function pointerMove(event) {
  if (!dragStart || dragStart.moved) return;
  if (Math.hypot(event.clientX - dragStart.x, event.clientY - dragStart.y) > 5) beginCatDrag();
}
function pointerUp(event) {
  if (!dragStart) return;
  clearTimeout(peekPressTimer);
  peekPressTimer = null;
  const { moved, stowedBefore, tucked } = dragStart;
  dragStart = null;
  if (tucked) api.edgePeekPress?.(false);
  if (moved) {
    api.dragEnd?.();
    catApi?.setDragging?.(false);
    if (!edgePeekSide && !stowedBefore) setStowed(false);
  } else if (tucked) {
    pizza3d?.poke?.('head');
  } else {
    if (!stowedBefore) setStowed(false);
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
    eyeColor: preferences?.eyeColor || 'auto',
    accessory: save.hat,
    neckAccessory: 'apron',
    keyboardStyle: 'cream',
    sleepMinutes: 0,
    focusMode: false
  });
  if (!catApi) throw new Error('WebGL 初始化失败');
  catApi.setOptions({
    showKeyboard: false, showMouse: false, showMug: false, followKeys: false,
    showKeyLabels: false, coat: save.coat, accessory: save.hat, neckAccessory: 'apron', sleepMinutes: 0
  });
  const context = catApi.getWokContext();
  context.cat.scale.setScalar(save.scale);
  pizza3d = window.attachMaoTaoPizza3D(catApi, { onBaked: finishPizza });
  pizza3d?.setRecipe(save.pies);
  updateProgress();
  els.toggle.addEventListener('click', () => setPanel(els.panel.hidden));
  els.close.addEventListener('click', () => setPanel(false));
  els.panel.addEventListener('click', changeStyle);
  els.size.addEventListener('input', () => {
    save.scale = Number(els.size.value) / 100;
    context.cat.scale.setScalar(save.scale);
    els.sizeValue.textContent = els.size.value + '%';
    persist();
  });
  els.stage.addEventListener('pointerdown', pointerDown);
  els.stage.addEventListener('pointermove', pointerMove);
  els.stage.addEventListener('pointerup', pointerUp);
  els.stage.addEventListener('pointercancel', pointerUp);
  els.stowToggle.addEventListener('click', () => setStowed(!isStowed));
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
    setStowed(Boolean(edgePeekSide));
  });
  api.onInput(payload => { if (payload?.type === 'key') gameAction(); });
  api.onPanelOpen(() => setPanel(true));
  api.onPanelToggle(() => setPanel(els.panel.hidden));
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
