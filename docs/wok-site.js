import * as CANNON from './demo/vendor/cannon-es.js';
import { attachCatsWok3D } from './demo/wok-3d.js';

window.CANNON = CANNON;

const WOK_REPO = 'zkbrtdmvfp54-glitch/MaoTao-Portable';
const FALLBACK_WOK_TAG = 'wok-v2.0.11';
const FALLBACK_WOK_FILE = 'MAOTAO-Wok-Setup-2.0.11-x64.exe';
const FALLBACK_WOK_URL = `https://github.com/${WOK_REPO}/releases/download/${FALLBACK_WOK_TAG}/${FALLBACK_WOK_FILE}`;
const isChinaNet = (() => {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  return /^Asia\/(Shanghai|Chongqing|Harbin|Urumqi)$/i.test(tz) || (navigator.language || '').toLowerCase() === 'zh-cn';
})();
const directUrl = url => (isChinaNet ? `https://ghfast.top/${url}` : url);
const stage = document.getElementById('wok-preview');
const modelHost = document.getElementById('preview-model');
const fallback = document.getElementById('preview-fallback');
const toastEl = document.getElementById('wok-toast');
const progressBar = document.getElementById('wok-progress-bar');
const progressText = document.getElementById('wok-progress-text');
const dishBadge = document.getElementById('wok-dish-badge');
const servedCard = document.getElementById('served-card');
const servedDishName = document.getElementById('served-dish-name');
const downloadBtn = document.getElementById('wok-download');
const heroDlBtn = document.getElementById('wok-hero-dl');
const downloadStatus = document.getElementById('download-status');
const versionBadge = document.getElementById('wok-ver-badge');
const versionValue = document.getElementById('wok-source-val');
const sizeValue = document.getElementById('wok-size-val');

const REGIONS = [
  { name: '家常烟火', dishes: ['素炒本味', '葱香家常炒', '金丝蛋炒', '清炒时蔬', '肉香家常炒'] },
  { name: '川湘赣 · 嗜辣江湖', dishes: ['微辣开胃炒', '红油浓辣炒', '湘味辣炒蛋', '川湘爆炒肉', '魔鬼喷火重锅'] },
  { name: '粤港闽 · 镬气排档', dishes: ['豉油滑蛋炒', '蚝油鲜蔬炒', '粤式干炒粉面', '排档海鲜炒', '深夜排档重锅'] },
  { name: '江浙沪 · 本帮寻鲜', dishes: ['猪油蒜香炒', '油香嫩蛋炒', '江南清鲜蔬炒', '本帮糯香粉糕', '江南鲜肉蟹炒'] },
  { name: '京晋陕 · 酱醋胡同', dishes: ['酱醋咸香炒', '浓酱老醋炒', '胡同酱炒蛋', '铁板胡同饼面', '京味酱爆肉炒'] }
];

const LEFT_KEYS = new Set(['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5']);

let regionIdx = 0;
let cookProgress = 0;
let tossCount = 0;
let stirCount = 0;
let serving = false;
let servingTimer = null;
let lastShakePoint = null;
let shakeCooldownUntil = 0;
const REQUIRED_TOSSES = 4;
const MIN_STIRS = 3;   // 出锅前至少要翻炒几下
const DEMO_BATCH = {
  staple: { id: 'rice', name: '米饭', color: '#FAF8F5' },
  ingredients: [
    { id: 'egg', name: '鸡蛋', color: '#FFD15C' },
    { id: 'greens', name: '青菜段', color: '#6BBF59' },
    { id: 'sausage', name: '腊肠片', color: '#C84B31' }
  ],
  seasonings: [
    { id: 'scallion_garlic', name: '葱蒜', color: '#5CA454' },
    { id: 'dark_soy', name: '老抽', color: '#4A2C2A' }
  ]
};
const DEMO_ORDER = [DEMO_BATCH.staple, ...DEMO_BATCH.ingredients, ...DEMO_BATCH.seasonings];
// 演示用的菜名 → 实际配料：端出来的菜要和菜名对得上（川湘的菜得是红的，粤式的得是豉油色）
const I = (id, name, color) => ({ id, name, color });
const RICE = I('rice', '米饭', '#FAF8F5');
const DEMO_DISH = {
  // 家常烟火
  '素炒本味': { plateColor: '#8FCB6B', staple: RICE, ingredients: [I('greens', '青菜段', '#6BBF59')], seasonings: [I('scallion_garlic', '葱蒜', '#5CA454')] },
  '葱香家常炒': { plateColor: '#FFD15C', staple: RICE, ingredients: [I('egg', '鸡蛋', '#FFD15C')], seasonings: [I('scallion_garlic', '葱蒜', '#5CA454')] },
  '金丝蛋炒': { plateColor: '#FFC93C', staple: RICE, ingredients: [I('egg', '鸡蛋', '#FFD15C'), I('ham', '火腿肠', '#F08080')], seasonings: [I('scallion_garlic', '葱蒜', '#5CA454')] },
  '清炒时蔬': { plateColor: '#7CC46A', staple: RICE, ingredients: [I('greens', '青菜段', '#6BBF59'), I('sprout', '黄豆芽', '#F5E28C')], seasonings: [I('scallion_garlic', '葱蒜', '#5CA454')] },
  '肉香家常炒': { plateColor: '#E0A070', staple: RICE, ingredients: [I('pork', '五花肉片', '#D98276')], seasonings: [I('scallion_garlic', '葱蒜', '#5CA454')] },
  // 川湘赣 · 嗜辣江湖
  '微辣开胃炒': { plateColor: '#E8674A', staple: RICE, ingredients: [I('greens', '青菜段', '#6BBF59'), I('tomato', '番茄块', '#E85D4A')], seasonings: [I('chili_oil', '辣椒油', '#D63228')] },
  '红油浓辣炒': { plateColor: '#D63228', staple: RICE, ingredients: [I('pork', '五花肉片', '#D98276')], seasonings: [I('chili_oil', '辣椒油', '#D63228')] },
  '湘味辣炒蛋': { plateColor: '#E8853A', staple: RICE, ingredients: [I('egg', '鸡蛋', '#FFD15C')], seasonings: [I('chili_oil', '辣椒油', '#D63228')] },
  '川湘爆炒肉': { plateColor: '#C8281E', staple: RICE, ingredients: [I('pork', '五花肉片', '#D98276'), I('beef', '牛肉片', '#8C4A3B')], seasonings: [I('chili_oil', '辣椒油', '#D63228'), I('cumin', '孜然粉', '#C49A45')] },
  '魔鬼喷火重锅': { plateColor: '#B3261E', staple: I('instant_noodle', '泡面面饼', '#F3D37A'), ingredients: [I('beef', '牛肉片', '#8C4A3B')], seasonings: [I('chili_oil', '辣椒油', '#D63228'), I('cumin', '孜然粉', '#C49A45'), I('thirteen_spice', '十三香', '#A67C52')] },
  // 粤港闽 · 镬气排档
  '豉油滑蛋炒': { plateColor: '#8C4A3B', staple: RICE, ingredients: [I('egg', '鸡蛋', '#FFD15C')], seasonings: [I('dark_soy', '老抽', '#4A2C2A')] },
  '蚝油鲜蔬炒': { plateColor: '#7BC47F', staple: I('hefen', '宽河粉', '#EFECE4'), ingredients: [I('greens', '青菜段', '#6BBF59')], seasonings: [I('oyster_sauce', '蚝油', '#5E3A32')] },
  '粤式干炒粉面': { plateColor: '#8C4A3B', staple: I('hefen', '宽河粉', '#EFECE4'), ingredients: [I('beef', '牛肉片', '#8C4A3B'), I('sprout', '黄豆芽', '#F5E28C')], seasonings: [I('dark_soy', '老抽', '#4A2C2A')] },
  '排档海鲜炒': { plateColor: '#FF9A76', staple: RICE, ingredients: [I('shrimp', '虾仁', '#FF9A76')], seasonings: [I('scallion_garlic', '葱蒜', '#5CA454')] },
  '深夜排档重锅': { plateColor: '#C84B31', staple: I('instant_noodle', '泡面面饼', '#F3D37A'), ingredients: [I('shrimp', '虾仁', '#FF9A76'), I('ham', '火腿肠', '#F08080')], seasonings: [I('oyster_sauce', '蚝油', '#5E3A32'), I('thirteen_spice', '十三香', '#A67C52')] },
  // 江浙沪 · 本帮寻鲜
  '猪油蒜香炒': { plateColor: '#A8D672', staple: RICE, ingredients: [I('greens', '青菜段', '#6BBF59')], seasonings: [I('scallion_garlic', '葱蒜', '#5CA454')] },
  '油香嫩蛋炒': { plateColor: '#FFD15C', staple: RICE, ingredients: [I('egg', '鸡蛋', '#FFD15C')], seasonings: [I('scallion_garlic', '葱蒜', '#5CA454')] },
  '江南清鲜蔬炒': { plateColor: '#86C97A', staple: RICE, ingredients: [I('greens', '青菜段', '#6BBF59'), I('sprout', '黄豆芽', '#F5E28C'), I('tomato', '番茄块', '#E85D4A')], seasonings: [I('scallion_garlic', '葱蒜', '#5CA454')] },
  '本帮糯香粉糕': { plateColor: '#6B443E', staple: I('rice_cake', '年糕片', '#FFFFFF'), ingredients: [I('pork', '五花肉片', '#D98276')], seasonings: [I('dark_soy', '老抽', '#4A2C2A'), I('oyster_sauce', '蚝油', '#5E3A32')] },
  '江南鲜肉蟹炒': { plateColor: '#F59A6C', staple: RICE, ingredients: [I('pork', '五花肉片', '#D98276'), I('shrimp', '虾仁', '#FF9A76')], seasonings: [I('scallion_garlic', '葱蒜', '#5CA454')] },
  // 京晋陕 · 酱醋胡同
  '酱醋咸香炒': { plateColor: '#7A4B3A', staple: RICE, ingredients: [I('egg', '鸡蛋', '#FFD15C')], seasonings: [I('dark_soy', '老抽', '#4A2C2A'), I('thirteen_spice', '十三香', '#A67C52')] },
  '浓酱老醋炒': { plateColor: '#5E3A32', staple: I('hefen', '宽河粉', '#EFECE4'), ingredients: [I('pork', '五花肉片', '#D98276')], seasonings: [I('dark_soy', '老抽', '#4A2C2A'), I('oyster_sauce', '蚝油', '#5E3A32')] },
  '胡同酱炒蛋': { plateColor: '#C8553A', staple: RICE, ingredients: [I('egg', '鸡蛋', '#FFD15C'), I('tomato', '番茄块', '#E85D4A')], seasonings: [I('dark_soy', '老抽', '#4A2C2A')] },
  '铁板胡同饼面': { plateColor: '#8C4A3B', staple: I('huibing', '烩饼', '#E6C79C'), ingredients: [I('beef', '牛肉片', '#8C4A3B')], seasonings: [I('dark_soy', '老抽', '#4A2C2A'), I('cumin', '孜然粉', '#C49A45')] },
  '京味酱爆肉炒': { plateColor: '#7A4B3A', staple: RICE, ingredients: [I('pork', '五花肉片', '#D98276')], seasonings: [I('dark_soy', '老抽', '#4A2C2A'), I('scallion_garlic', '葱蒜', '#5CA454')] }
};
let toastTimer = null;
let catApi = null;
let wok3d = null;

function showWokToast(msg) {
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
}

function updateProgressUI() {
  const pct = Math.min(100, cookProgress);
  const doneToss = Math.min(REQUIRED_TOSSES, tossCount);
  stage?.classList.toggle('is-serving', serving);
  if (progressBar) progressBar.setAttribute('width', String(Math.round(24 + pct * 2.16)));
  if (progressText) {
    progressText.textContent = serving
      ? ''
      : pct >= 100
        ? '火候正好 · 颠锅 ' + doneToss + '/' + REQUIRED_TOSSES
        : '翻炒进度 ' + pct + '% · 已炒 ' + stirCount + ' 下' + (stirCount < MIN_STIRS ? '（至少 ' + MIN_STIRS + ' 下）' : '');
  }
}

function serveDemoDish() {
  if (serving) return;
  serving = true;
  const reg = REGIONS[regionIdx];
  const dish = reg.dishes[Math.floor(Math.random() * reg.dishes.length)];
  const spec = DEMO_DISH[dish];
  wok3d?.serve?.(
    { name: dish, plateColor: spec?.plateColor || '#e9c477' },
    spec ? { staple: spec.staple, ingredients: spec.ingredients, seasonings: spec.seasonings } : DEMO_BATCH
  );
  if (servedCard && servedDishName) {
    servedDishName.textContent = dish;
    const point = wok3d?.getServedLabelPosition?.();
    if (point && Number.isFinite(point.x) && Number.isFinite(point.y)) {
      servedCard.style.setProperty('--served-x', `${Math.max(0.12, Math.min(0.88, point.x)) * 100}%`);
      servedCard.style.setProperty('--served-y', `${Math.max(0.08, Math.min(0.94, point.y)) * 100}%`);
    }
    servedCard.classList.add('show');
  }
  clearTimeout(toastTimer);
  toastEl?.classList.remove('show');
  updateProgressUI();
  clearTimeout(servingTimer);
  servingTimer = setTimeout(() => {
    serving = false;
    cookProgress = 0;
    tossCount = 0;
    stirCount = 0;
    wok3d?.reset?.();
    servedCard?.classList.remove('show');
    servedCard?.style.removeProperty('--served-x');
    servedCard?.style.removeProperty('--served-y');
    updateProgressUI();
  }, 2000);
}

function demoToss(heavy = false) {
  if (!wok3d || serving) return false;
  if (cookProgress < 100 || stirCount < MIN_STIRS) {
    showWokToast(cookProgress >= 100 ? '再敲几下完成翻炒，再点击颠锅。' : '先敲键盘放菜，火候到了再点击颠锅。');
    return false;
  }
  return wok3d.triggerToss(heavy) !== false;
}

function cookDemoAction(heavy = false) {
  if (!wok3d || serving || cookProgress >= 100) return;
  // 至少翻炒 MIN_STIRS 下才能颠锅出锅
  if (cookProgress < 100 || stirCount < MIN_STIRS) {
    // 每样食材只下锅一次；之后的按键都是翻炒，两只爪子留在原位，铲子才能完整地划一遍
    const item = stirCount < DEMO_ORDER.length ? DEMO_ORDER[stirCount] : null;
    const left = stirCount % 2 === 0;
    stirCount += 1;
    wok3d.triggerKey(item, left, !item);
    cookProgress = Math.min(100, cookProgress + 7);
    wok3d.setCookLevel?.(cookProgress / 100);
    if (stirCount === DEMO_ORDER.length) showWokToast('食材都下锅了，接下来连按翻炒！');
    else if (cookProgress === 100) showWokToast('火候正好，点击或晃动鼠标颠锅 4 次！');
  }
  updateProgressUI();
}

function onDemoToss() {
  if (serving || cookProgress < 100 || stirCount < MIN_STIRS) return;
  tossCount = Math.min(REQUIRED_TOSSES, tossCount + 1);
  if (tossCount >= REQUIRED_TOSSES) serveDemoDish();
  else {
    showWokToast('颠锅 ' + tossCount + '/' + REQUIRED_TOSSES + ' · 再来几下！');
    updateProgressUI();
  }
}

try {
  if (typeof window.createCat !== 'function' || !window.THREE) {
    throw new Error('本地 3D 模型未载入');
  }
  catApi = window.createCat(modelHost, {
    coat: 'silvertabby',
    eyeColor: 'auto',
    accessory: 'chefhat',
    neckAccessory: 'apron',
    keyboardStyle: 'cream',
    sleepMinutes: 60,
    focusMode: false
  });
  if (!catApi) throw new Error('WebGL 暂不可用');
  // Match the desktop app's default cat size so the preview frames like the real window.
  catApi.getWokContext?.().cat?.scale.setScalar(1);
  catApi.setOptions({
    showKeyboard: false,
    showMouse: false,
    showMug: false,
    followKeys: false,
    showKeyLabels: false,
    accessory: 'chefhat',
    neckAccessory: 'apron',
    sleepMinutes: 60
  });
  wok3d = attachCatsWok3D(catApi, {
    onToss: onDemoToss
  });
  wok3d.setTrays?.({
    ingredients: [
      DEMO_BATCH.staple,
      { id: 'instant_noodle', name: '泡面面饼', color: '#F3D37A' },
      { id: 'rice_noodle', name: '米粉', color: '#F7F4EB' },
      { id: 'hefen', name: '宽河粉', color: '#EFECE4' },
      ...DEMO_BATCH.ingredients,
      { id: 'sprout', name: '黄豆芽', color: '#F5E28C' }
    ].map(item => ({ item, enabled: true })),
    seasonings: [
      ...DEMO_BATCH.seasonings,
      { id: 'chili_oil', name: '辣椒油', color: '#D63228' },
      { id: 'oyster_sauce', name: '蚝油', color: '#5E3A32' },
      { id: 'cumin', name: '孜然粉', color: '#C49A45' },
      { id: 'thirteen_spice', name: '十三香', color: '#A67C52' }
    ].map(item => ({ item, enabled: true }))
  });
  wok3d.setBatch?.(DEMO_BATCH);
} catch (error) {
  console.error('猫猫炒菜官网 3D 预览降级', error);
  modelHost.querySelectorAll('canvas').forEach(c => c.remove());
  fallback.hidden = false;
}

document.getElementById('btn-wok-toss')?.addEventListener('click', () => demoToss(false));
document.getElementById('btn-wok-heavy')?.addEventListener('click', () => demoToss(true));
document.getElementById('btn-wok-region')?.addEventListener('click', () => {
  regionIdx = (regionIdx + 1) % REGIONS.length;
  const reg = REGIONS[regionIdx];
  if (dishBadge) dishBadge.textContent = `当前菜系：${reg.name}`;
  wok3d?.setRegionTheme?.(regionIdx);
  showWokToast(`已切换至「${reg.name}」`);
});
// Pointer: the cat's own parts react to a press, the pan can be pushed out and
// flicked back to toss. Desktop typing adds food; touch taps remain usable on phones.
let wokDrag = null;
let catDrag = null;
const stageNdc = event => {
  const rect = stage.getBoundingClientRect();
  return { x: (event.clientX - rect.left) / rect.width * 2 - 1, y: 1 - (event.clientY - rect.top) / rect.height * 2 };
};
function hitCatBody(clientX, clientY) {
  const rect = stage.getBoundingClientRect();
  if (!rect.width || !rect.height) return false;
  const x = (clientX - rect.left) / rect.width;
  const y = (clientY - rect.top) / rect.height;
  const scale = catApi?.getWokContext?.().cat?.scale?.x || 1;
  return Math.abs(x - 0.5) <= 0.17 * scale && y >= 0.43 - 0.36 * scale && y <= 0.43 + 0.35 * scale;
}
stage?.addEventListener('pointerdown', event => {
  if (!wok3d || event.button !== 0) return;
  const part = wok3d.hitPart?.(event.clientX, event.clientY, modelHost);
  if (part || catApi?.headSideAt?.(event.clientX, event.clientY) || hitCatBody(event.clientX, event.clientY)) {
    catDrag = { x: event.clientX, y: event.clientY, lastX: event.clientX, lastY: event.clientY, moved: false, part, pointerType: event.pointerType || 'mouse' };
    try { stage.setPointerCapture(event.pointerId); } catch {}
    return;
  }
  if (wok3d.hitWok?.(event.clientX, event.clientY, modelHost)) {
    if (cookProgress >= 100 && stirCount >= MIN_STIRS) {
      const p = stageNdc(event);
      wokDrag = { x: event.clientX, y: event.clientY, moved: false, pointerType: event.pointerType || 'mouse' };
      wok3d.wokDragStart?.(p.x, p.y);
      try { stage.setPointerCapture(event.pointerId); } catch {}
    } else if (event.pointerType === 'touch' && !serving) {
      cookDemoAction();
    } else if (!serving) {
      showWokToast('敲键盘放菜（手机轻点）；火候到后点击或晃动鼠标颠锅。');
    }
    return;
  }
  if (cookProgress >= 100 && stirCount >= MIN_STIRS) demoToss(false);
  else if (event.pointerType === 'touch' && !serving) cookDemoAction();
  else if (!serving) showWokToast('敲键盘逐次放菜（手机可轻点屏幕）。');
});
function trackMouseShake(event) {
  if (event.pointerType === 'touch' || serving || cookProgress < 100 || stirCount < MIN_STIRS) {
    lastShakePoint = null;
    return;
  }
  const now = performance.now();
  if (lastShakePoint) {
    const dt = now - lastShakePoint.t;
    const dist = Math.hypot(event.clientX - lastShakePoint.x, event.clientY - lastShakePoint.y);
    if (dt > 0 && dt < 220 && dist >= 36 && now > shakeCooldownUntil) {
      shakeCooldownUntil = now + 260;
      demoToss(false);
    }
  }
  lastShakePoint = { x: event.clientX, y: event.clientY, t: now };
}
stage?.addEventListener('pointermove', event => {
  if (catDrag) {
    if (!catDrag.moved && Math.hypot(event.clientX - catDrag.x, event.clientY - catDrag.y) > 6) {
      catDrag.moved = true;
      catApi?.setDragging?.(true);
    }
    if (catDrag.moved) {
      const dx = event.clientX - catDrag.lastX;
      const dy = event.clientY - catDrag.lastY;
      catDrag.lastX = event.clientX;
      catDrag.lastY = event.clientY;
      catApi?.dragImpulse?.(dx, dy);
      const ox = Math.max(-140, Math.min(140, event.clientX - catDrag.x));
      const oy = Math.max(-84, Math.min(64, event.clientY - catDrag.y));
      if (modelHost) {
        modelHost.style.transition = 'none';
        modelHost.style.transform = `translate3d(${ox}px, ${oy}px, 0)`;
      }
    }
    return;
  }
  if (!wokDrag) {
    trackMouseShake(event);
    return;
  }
  if (Math.hypot(event.clientX - wokDrag.x, event.clientY - wokDrag.y) > 4) wokDrag.moved = true;
  const p = stageNdc(event);
  wok3d?.wokDragMove?.(p.x, p.y);
});
const endStageDrag = event => {
  if (catDrag) {
    const drag = catDrag;
    catDrag = null;
    if (drag.moved) {
      catApi?.setDragging?.(false);
      if (modelHost) {
        modelHost.style.transition = 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)';
        modelHost.style.transform = '';
      }
    } else if (drag.part) {
      if (cookProgress >= 100 && stirCount >= MIN_STIRS) demoToss(false);
      else if (drag.pointerType === 'touch' || drag.pointerType === 'pen') cookDemoAction();
      else wok3d.poke?.(drag.part);
    } else {
      if (cookProgress >= 100 && stirCount >= MIN_STIRS) demoToss(false);
      else if (drag.pointerType === 'touch' || drag.pointerType === 'pen') cookDemoAction();
    }
    try { stage.releasePointerCapture(event.pointerId); } catch {}
    return;
  }
  if (!wokDrag) return;
  const moved = wokDrag.moved;
  wokDrag = null;
  const tossed = wok3d?.wokDragEnd?.();
  if (cookProgress >= 100 && stirCount >= MIN_STIRS) {
    if (!tossed) demoToss(false);
  } else if (!moved && event.pointerType === 'touch') cookDemoAction();
  try { stage.releasePointerCapture(event.pointerId); } catch {}
};
stage?.addEventListener('pointerup', endStageDrag);
stage?.addEventListener('pointercancel', endStageDrag);

window.addEventListener('keydown', e => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
  if (e.code === 'Space') e.preventDefault();
  cookDemoAction();
});

const HEAD_ITEMS = [
  ['none', '不戴头饰'], ['chefhat', '👨‍🍳 厨师高帽'], ['sprout', '🌱 小嫩芽'], ['crown', '👑 迷你皇冠'], ['beret', '🍳 画家贝雷帽'],
  ['egg', '🍳 荷包蛋头套'], ['saltedfish', '🐟 咸鱼头套'], ['fish', '🐟 嘴叼鱼干'], ['dizzy', '⭐ 眩晕星星'],
  ['halo', '😇 天使光环'], ['star', '✨ 伴星发卡'], ['flower', '🌼 小雏菊'], ['shades', '🕶️ 酷盖墨镜'],
  ['glasses', '👓 金丝眼镜'], ['retro', '🎧 复古细梁'], ['headphones', '🎧 经典头戴'], ['wizard', '🧙 巫师尖帽'],
  ['xmas', '🎄 圣诞帽'], ['birthday', '🎂 生日派对帽'], ['bunny', '🐰 兔兔头套'], ['bear', '🐻 小熊头套'],
  ['panda', '🐼 熊猫头套'], ['chick', '🐥 小鸡头套'], ['frog', '🐸 青蛙头套'], ['puppy', '🐶 小狗头套'],
  ['shark', '🦈 小鲨鱼头套'], ['crystalcrown', '❄️ 雪花水晶冠'], ['hollybow', '🎀 冬青蝴蝶结'],
  ['heartarrow', '💘 爱心箭穿头'], ['rose', '🌹 嘴叼玫瑰']
];
// 新头套（demo/cat-hoods.js 注册的）自动并入头饰下拉
if (window.CatHoods) {
  for (const h of window.CatHoods.LIST) {
    if (!HEAD_ITEMS.some(([v]) => v === h.id)) HEAD_ITEMS.push([h.id, h.name]);
  }
}
const NECK_ITEMS = [
  ['none', '不戴颈饰'], ['apron', '🧑‍🍳 厨师围裙'], ['bell', '🔔 铃铛项圈'], ['bib', '🐟 小鱼围兜'], ['bowtie', '🎀 小领结'],
  ['scarf', '🧣 暖冬围巾'], ['lace', '🤍 蕾丝领'], ['pearl', '📿 珍珠项链'], ['tie', '👔 程序员领带'],
  ['omamori', '🧧 招财御守'], ['workbadge', '🪪 摸鱼工牌'], ['camera', '📷 复古相机'],
  ['magiccape', '🪄 魔法披风'], ['xmascape', '🎅 圣诞斗篷'], ['angelwings', '🪽 天使羽翼'],
  ['butterflywings', '🦋 琉璃蝶翼'], ['snowwings', '❄️ 冰晶雪翼']
];

// 新颈饰（demo/cat-hoods.js 注册的）自动并入颈饰下拉
if (window.CatHoods && window.CatHoods.NECK) {
  for (const n of window.CatHoods.NECK) {
    if (!NECK_ITEMS.some(([v]) => v === n.id)) NECK_ITEMS.push([n.id, n.name]);
  }
}

const selHead = document.getElementById('wok-sel-head');
const selNeck = document.getElementById('wok-sel-neck');
const labelOf = (sel) => (sel && sel.parentElement ? sel.parentElement.querySelector('span') : null);
if (labelOf(selHead)) labelOf(selHead).textContent = `头饰(${HEAD_ITEMS.length})`;
if (labelOf(selNeck)) labelOf(selNeck).textContent = `颈饰/翅膀(${NECK_ITEMS.length})`;
if (selHead) {
  selHead.innerHTML = HEAD_ITEMS.map(([v, l]) => `<option value="${v}"${v === 'chefhat' ? ' selected' : ''}>${l}</option>`).join('');
  selHead.addEventListener('change', () => catApi?.setOptions({ accessory: selHead.value }));
}
if (selNeck) {
  selNeck.innerHTML = NECK_ITEMS.map(([v, l]) => `<option value="${v}"${v === 'apron' ? ' selected' : ''}>${l}</option>`).join('');
  selNeck.addEventListener('change', () => catApi?.setOptions({ neckAccessory: selNeck.value }));
}

document.getElementById('wok-skin-pills')?.addEventListener('click', e => {
  const btn = e.target.closest('button');
  if (!btn || !catApi) return;
  if (btn.dataset.coat) {
    document.querySelectorAll('#wok-skin-pills [data-coat]').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    catApi.setOptions({ coat: btn.dataset.coat });
  }
});

stage?.addEventListener('pointermove', event => {
  if (!wok3d) return;
  const bounds = stage.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return;
  const x = Math.max(-1.2, Math.min(1.2, ((event.clientX - bounds.left) / bounds.width) * 2 - 1));
  const y = Math.max(-1.2, Math.min(1.2, 1 - ((event.clientY - bounds.top) / bounds.height) * 2));
  wok3d.setPointer(x, y, event.clientX, event.clientY);
}, { passive: true });
stage?.addEventListener('pointerleave', () => wok3d?.setPointer(0, 0, NaN, NaN), { passive: true });
window.addEventListener('beforeunload', () => {
  wok3d?.destroy();
  catApi?.destroy();
}, { once: true });

// Resolve newest direct Windows installer URL (always direct download, never links to GitHub repo UI).
(async function checkCatsWokRelease() {
  if (downloadBtn) downloadBtn.href = directUrl(FALLBACK_WOK_URL);
  if (heroDlBtn) heroDlBtn.href = directUrl(FALLBACK_WOK_URL);
  try {
    const parseVer = tag => (tag.match(/(\d+)\.(\d+)\.(\d+)/) || [0, 0, 0, 0]).slice(1, 4).map(Number);
    const cmpVer = (a, b) => {
      const va = parseVer(a.tag_name), vb = parseVer(b.tag_name);
      for (let i = 0; i < 3; i++) if (vb[i] !== va[i]) return vb[i] - va[i];
      return 0;
    };
    const res = await fetch(`https://api.github.com/repos/${WOK_REPO}/releases?per_page=50`, {
      headers: { Accept: 'application/vnd.github+json' }
    });
    if (!res.ok) return;
    const rels = (await res.json())
      .filter(r => !r.draft && !r.prerelease && /^wok-/i.test(r.tag_name))
      .sort(cmpVer);
    const latest = rels[0];
    const assets = latest?.assets || [];
    const winAsset = assets.find(a => /Setup.*x64\.exe$/i.test(a.name)) || assets.find(a => /\.exe$/i.test(a.name));
    if (!winAsset) return;
    const releaseLabel = latest.tag_name.replace(/^wok-/i, '');
    const href = directUrl(winAsset.browser_download_url);
    if (downloadBtn) {
      downloadBtn.href = href;
      downloadBtn.setAttribute('download', winAsset.name);
      downloadBtn.textContent = '立即下载 Windows 安装包';
    }
    if (heroDlBtn) heroDlBtn.href = href;
    const mb = winAsset.size ? `${(winAsset.size / 1048576).toFixed(1)} MB` : '~1.5 MB';
    if (versionBadge) versionBadge.textContent = `${releaseLabel} · ${mb}`;
    if (versionValue) versionValue.textContent = `MAOTAO Wok ${releaseLabel}`;
    if (sizeValue) sizeValue.textContent = mb;
    if (downloadStatus) downloadStatus.textContent = `直接下载安装：${winAsset.name} (${mb})`;
  } catch {}
})();
