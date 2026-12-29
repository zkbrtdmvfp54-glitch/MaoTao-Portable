import { sameConfig } from './cat-config.js';

const $ = id => (typeof id === 'string' ? document.getElementById(id.replace(/^#/, '')) : null);
const PAINT_SIZE = 512;
const PAINT_SLOTS = ['head', 'body', 'tail', 'armL', 'armR'];
const EMPTY_PAINT = Object.fromEntries(PAINT_SLOTS.map(slot => [slot, '']));

const DEFAULT_CUSTOM = {
  name: '我的小猫', pattern: 'custom', fur: '#ebb064', patternColor: '#c97b34', calicoColor: '#262426',
  chestColor: '#fff8ec', innerColor: '#efb09e', noseColor: '#df918d', eyeLeft: '#99b854', eyeRight: '#99b854',
  lineColor: 'auto', blushEnabled: true, blushColor: '#f38da1', blushStrength: 0.45,
  tabby: true, spots: false, vanCap: false, lightMuzzle: true, lightBib: true, tuxedo: false,
  whiteSocks: false, calicoPatches: false, points: false, showInnerEar: true, showNoseMouth: true,
  shaded: false, longHair: false, furScale: 0, furStyle: 'fluffy', earTufts: false,
  facePattern: 'auto', bodyPattern: 'auto', tailPattern: 'auto', faceSpread: 50, sockHeight: 45, patternIntensity: 88,
  headSize: 1, headW: 1, bodyW: 1, earSize: 1, earSpread: 1, eyeSize: 1, eyeSpread: 1,
  eyeTilt: 0.11, tailThick: 1, paintLayers: { ...EMPTY_PAINT }
};

const STUDIO_COLORS = [
  ['fur', '主毛色'], ['patternColor', '花纹 / 重点色'], ['calicoColor', '三花第三色'],
  ['chestColor', '浅色 / 围兜'], ['innerColor', '内耳颜色'], ['noseColor', '鼻子颜色'],
  ['eyeLeft', '左眼颜色'], ['eyeRight', '右眼颜色'], ['blushColor', '腮红颜色']
];

const PATTERN_FLAGS = [
  ['tabby', '虎斑条纹', '额头、脸颊与身侧的虎斑纹'], ['spots', '斑点', '身上与尾巴的圆点花纹'],
  ['vanCap', '头顶色块', '头顶、耳朵和尾巴带花纹色'], ['lightMuzzle', '浅色口鼻', '提亮口鼻与小肉垫'],
  ['lightBib', '浅色围兜', '胸前浅色毛兜'], ['tuxedo', '燕尾服', '脸部白线、深色背部与白胸口'],
  ['whiteSocks', '白袜', '前腿下半截浅色短袜'], ['calicoPatches', '三花色块', '橘色与深色的非对称拼色'],
  ['points', '重点色', '脸、耳朵、腿和尾巴渐深'], ['showInnerEar', '内耳颜色', '显示双耳内侧颜色'],
  ['showNoseMouth', '鼻子和嘴', '显示鼻尖与笑嘴'], ['blushEnabled', '淡淡的脸红', '显示柔和腮红'],
  ['shaded', '渐层', '头顶和背部毛尖渐变'], ['longHair', '长毛', '蓬松脸颊、胸口和尾巴'],
  ['earTufts', '耳尖簇毛', '耳朵尖上的簇毛']
];

const MORPHS = [
  ['headSize', '头的大小', 0.8, 1.3, 0.01, v => `${Math.round(v * 100)}%`],
  ['headW', '脸蛋宽窄', 0.82, 1.25, 0.01, v => `${Math.round(v * 100)}%`],
  ['bodyW', '胖瘦 / 体宽', 0.78, 1.25, 0.01, v => `${Math.round(v * 100)}%`],
  ['earSize', '耳朵大小', 0.75, 1.45, 0.01, v => `${Math.round(v * 100)}%`],
  ['earSpread', '耳朵间距', 0.8, 1.3, 0.01, v => `${Math.round(v * 100)}%`],
  ['eyeSize', '眼睛大小', 0.8, 1.35, 0.01, v => `${Math.round(v * 100)}%`],
  ['eyeSpread', '眼睛间距', 0.8, 1.25, 0.01, v => `${Math.round(v * 100)}%`],
  ['eyeTilt', '眼角倾斜', -0.35, 0.45, 0.01, v => `${v >= 0 ? '+' : ''}${Math.round(v * 100)}`],
  ['tailThick', '尾巴粗细', 0.65, 1.45, 0.01, v => `${Math.round(v * 100)}%`],
  ['blushStrength', '腮红浓淡', 0, 1, 0.05, v => `${Math.round(v * 100)}%`]
];

const PRESETS = {
  maotao: { name: '毛桃·改', fur: '#d2d7dd', patternColor: '#434952', chestColor: '#fafbfc', eyeLeft: '#d8b042', eyeRight: '#d8b042', tabby: true, whiteSocks: true },
  solidblack: { name: '黑猫·改', fur: '#151515', patternColor: '#3a3538', chestColor: '#262626', innerColor: '#2b2426', noseColor: '#151515', eyeLeft: '#eab838', eyeRight: '#eab838', tabby: false, lightMuzzle: false, lightBib: false, showInnerEar: false, showNoseMouth: false, blushEnabled: false },
  black: { name: '奶牛猫·改', fur: '#faf7f0', patternColor: '#1b1a1c', chestColor: '#faf7f0', eyeLeft: '#edae42', eyeRight: '#edae42', tabby: false, tuxedo: true, whiteSocks: true, lightMuzzle: false },
  orange: { name: '橘猫·改', fur: '#ebb064', patternColor: '#c97b34', eyeLeft: '#99b854', eyeRight: '#99b854', tabby: true },
  bluegrey: { name: '蓝灰猫·改', fur: '#8d98a6', patternColor: '#6f7987', chestColor: '#a2adb9', innerColor: '#cfa0a6', eyeLeft: '#e59c34', eyeRight: '#e59c34', tabby: false, lightMuzzle: false, lightBib: false },
  white: { name: '白猫·改', fur: '#faf8f2', patternColor: '#e0dbd0', chestColor: '#ffffff', innerColor: '#f2c5bc', eyeLeft: '#45a3dc', eyeRight: '#e6b839', tabby: false, lightMuzzle: false, lightBib: false },
  calico: { name: '三花猫·改', fur: '#faf7ef', patternColor: '#e48b3b', calicoColor: '#262426', chestColor: '#fffaf1', calicoPatches: true, tabby: false },
  siamese: { name: '暹罗猫·改', fur: '#f0dfc4', patternColor: '#49332d', chestColor: '#fff3df', innerColor: '#ba8279', eyeLeft: '#43a7e7', eyeRight: '#43a7e7', points: true, tabby: false },
  ragdoll: { name: '布偶猫·改', fur: '#fcfaf5', patternColor: '#5f4b41', chestColor: '#ffffff', eyeLeft: '#3b8ee6', eyeRight: '#3b8ee6', tuxedo: true, whiteSocks: true, points: true, longHair: true, furScale: 1 },
  lihua: { name: '狸花猫·改', fur: '#947b5c', patternColor: '#36291e', chestColor: '#f2e8d8', eyeLeft: '#9ac448', eyeRight: '#9ac448', tabby: true },
  goldenshaded: { name: '金渐层·改', fur: '#fdf2dc', patternColor: '#c98234', chestColor: '#fff9ed', eyeLeft: '#6fc044', eyeRight: '#6fc044', shaded: true, tabby: false },
  silvershaded: { name: '银渐层·改', fur: '#fafbfc', patternColor: '#7d8692', chestColor: '#ffffff', eyeLeft: '#7bc844', eyeRight: '#7bc844', shaded: true, tabby: false }
};

function normalizeCustom(raw) {
  const cfg = { ...DEFAULT_CUSTOM, ...(raw && typeof raw === 'object' ? raw : {}) };
  const layers = raw?.paintLayers && typeof raw.paintLayers === 'object' ? raw.paintLayers : {};
  cfg.paintLayers = { ...EMPTY_PAINT, ...layers };
  const sockHeight = Number(cfg.sockHeight);
  if (sockHeight > 0 && sockHeight <= 1) cfg.sockHeight = Math.round(sockHeight * 100);
  if (!['velvet','fluffy','cards'].includes(cfg.furStyle)) cfg.furStyle = 'fluffy';
  cfg.furScale = Number.isFinite(Number(cfg.furScale)) ? Math.max(0, Math.min(1.4, Number(cfg.furScale))) : (cfg.longHair ? 1 : 0);
  return cfg;
}

function copyCustom(cfg) {
  return { ...cfg, paintLayers: { ...EMPTY_PAINT, ...(cfg.paintLayers || {}) } };
}

export function createCatStudio({ api, getPrefs, setPref }) {
  window.CatHoodsConfig = { ...(window.CatHoodsConfig || {}), head: false };

  const previewEl = $('#studio-preview');
  const nameInput = $('#custom-cat-name');
  const templateSelect = $('#studio-template-select');
  const colorGrid = $('#studio-color-grid');
  const patternList = $('#studio-pattern-list');
  const morphGrid = $('#studio-morph-sliders');
  const paintCanvasEl = $('#studio-paint-canvas');
  const paintCtx = paintCanvasEl?.getContext('2d') || null;
  const studioToast = $('#studio-toast');
  const paintLayers = {};
  for (const slot of PAINT_SLOTS) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = PAINT_SIZE;
    paintLayers[slot] = { canvas, ctx: canvas.getContext('2d', { willReadFrequently: true }), dirty: false };
  }

  let prefs = getPrefs() || {};
  let lastIncoming = prefs.customCat;
  let draft = normalizeCustom(lastIncoming);
  let studioCatApi = null;
  let studioActive = false;
  let lastPayload = null;
  let nativePreviewOperation = Promise.resolve();
  let studioPreviewWindow = null;
  let browserPreviewReady = false;
  let saveTimer = 0;
  let paintPersistTimer = 0;
  let toastTimer = 0;
  let loadedPhotoImg = null;
  let activePhotoTarget = 'fur';
  let svgPhotoScale = 1;
  let history = { undo: [], redo: [] };
  const paintState = {
    slot: 'head', view: 'front', zoom: 1.55, panX: 0, panY: 0.02,
    tool: 'brush', stamp: 'beauty_mark', color: '#e85d75', size: 18, soft: 0.4,
    alpha: 0.92, mirror: true, showGuide: true, hideFur: false,
    drawing: false, panning: false, lastUV: null, lastPointer: null, strokeBefore: null, strokeSlots: []
  };

  const paintViewPresets = {
    head: { front: { uCenter: 0.25, flipX: false, zoom: 1.55, panY: 0.02 }, back: { uCenter: 0.75, flipX: false, zoom: 1.35, panY: 0 }, full: { uCenter: 0.25, flipX: false, zoom: 1, panY: 0 } },
    body: { front: { uCenter: 0.25, flipX: true, zoom: 1.45, panY: 0.04 }, back: { uCenter: 0.75, flipX: true, zoom: 1.45, panY: 0 }, full: { uCenter: 0.25, flipX: true, zoom: 1, panY: 0 } },
    tail: { front: { uCenter: 0.5, flipX: false, zoom: 1, panY: 0 }, back: { uCenter: 0.5, flipX: false, zoom: 1, panY: 0 }, full: { uCenter: 0.5, flipX: false, zoom: 1, panY: 0 } },
    armL: { front: { uCenter: 0.5, flipX: false, zoom: 1, panY: 0 }, back: { uCenter: 0.5, flipX: false, zoom: 1, panY: 0 }, full: { uCenter: 0.5, flipX: false, zoom: 1, panY: 0 } },
    armR: { front: { uCenter: 0.5, flipX: false, zoom: 1, panY: 0 }, back: { uCenter: 0.5, flipX: false, zoom: 1, panY: 0 }, full: { uCenter: 0.5, flipX: false, zoom: 1, panY: 0 } }
  };

  function showToast(message, good = false) {
    if (!studioToast) return;
    clearTimeout(toastTimer);
    studioToast.textContent = message;
    studioToast.classList.toggle('good', good);
    studioToast.classList.add('visible');
    toastTimer = setTimeout(() => studioToast.classList.remove('visible'), 2300);
  }

  function paintPreset() {
    return (paintViewPresets[paintState.slot] || paintViewPresets.head)[paintState.view] || paintViewPresets.head.front;
  }

  function setPaintZoom(value) {
    paintState.zoom = Math.max(0.65, Math.min(3, value));
    renderPaintViewport();
  }

  function viewToRawUV(nx, ny) {
    const preset = paintPreset(), z = paintState.zoom;
    const vx = (nx - 0.5) / z + 0.5 - paintState.panX;
    const vy = (ny - 0.5) / z + 0.5 - paintState.panY;
    const fx = preset.flipX ? 1 - vx : vx;
    return { u: ((fx - 0.5 + preset.uCenter) % 1 + 1) % 1, v: Math.max(0, Math.min(1, 1 - vy)) };
  }

  function rawUVToView(u, v) {
    const preset = paintPreset();
    let du = ((u - preset.uCenter + 0.5) % 1 + 1) % 1;
    if (preset.flipX) du = 1 - du;
    const z = paintState.zoom;
    return { x: ((du - 0.5 + paintState.panX) * z + 0.5), y: (((1 - v) - 0.5 + paintState.panY) * z + 0.5) };
  }

  function makeOptions(payload = makePayload()) {
    return {
      ...payload, coat: 'custom', eyeColor: 'auto',
      showKeyboard: false, showMouse: false, showMug: false
    };
  }

  function makePayload() {
    const p = prefs || {};
    return {
      customCat: copyCustom(draft), eyeHighlight: p.eyeHighlight || 'sparkle', eyeStyle: p.eyeStyle || 'auto',
      furLength: 'auto', pawGloves: p.pawGloves || 'auto', showWhiskers: p.showWhiskers !== false,
      accessory: p.accessory || 'none', accessoryColor: p.accessoryColor || 'auto',
      mouthAccessory: p.mouthAccessory || 'none',
      tailAccessory: p.tailAccessory || 'none',
      faceAccessory: p.faceAccessory || 'none',
      wingAccessory: p.wingAccessory || 'none',
      neckAccessory: p.neckAccessory || 'none', neckColor: p.neckColor || 'auto'
    };
  }

  function sendBrowserPreviewMessage(message) {
    if (!browserPreviewReady || !studioPreviewWindow || studioPreviewWindow.closed) return;
    try { studioPreviewWindow.postMessage({ source: 'maotao-studio', ...message }, location.origin); } catch {}
  }

  function syncBrowserPreview() {
    sendBrowserPreviewMessage({ type: 'update', payload: makePayload() });
    sendBrowserPreviewMessage({ type: 'hide-fur', hidden: paintState.hideFur });
  }

  function openStudioPreviewWindow() {
    if (typeof api?.openStudioPreview === 'function') {
      nativePreviewOperation = nativePreviewOperation.catch(() => {})
        .then(() => api.openStudioPreview(makePayload()));
      return nativePreviewOperation;
    }
    if (studioPreviewWindow?.closed) {
      studioPreviewWindow = null;
      browserPreviewReady = false;
    }
    if (!studioPreviewWindow) {
      const url = new URL('./studio-preview.html', location.href).href;
      studioPreviewWindow = window.open(url, 'maotao-studio-preview', 'popup,width=430,height=520,resizable=yes');
      browserPreviewReady = false;
    }
    if (!studioPreviewWindow) {
      showToast('浏览器拦截了独立窗口，请允许此页面打开弹窗后重试');
      return Promise.resolve(false);
    }
    if (browserPreviewReady) syncBrowserPreview();
    return Promise.resolve(true);
  }

  function closeStudioPreviewWindow() {
    if (typeof api?.closeStudioPreview === 'function') {
      nativePreviewOperation = nativePreviewOperation.catch(() => {})
        .then(() => api.closeStudioPreview());
      return nativePreviewOperation;
    }
    try { if (studioPreviewWindow && !studioPreviewWindow.closed) studioPreviewWindow.close(); } catch {}
    studioPreviewWindow = null;
    browserPreviewReady = false;
    return Promise.resolve();
  }

  window.addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== studioPreviewWindow) return;
    const message = event.data;
    if (message?.source !== 'maotao-studio-preview') return;
    if (message.type === 'ready') {
      browserPreviewReady = true;
      syncBrowserPreview();
    } else if (message.type === 'hide-fur') {
      paintState.hideFur = Boolean(message.hidden);
      $('#btn-paint-hidefur')?.classList.toggle('active', paintState.hideFur);
      studioCatApi?.setStudioFurHidden?.(paintState.hideFur);
    }
  });

  api?.onStudioPreviewHideFur?.(hidden => {
    paintState.hideFur = Boolean(hidden);
    $('#btn-paint-hidefur')?.classList.toggle('active', paintState.hideFur);
    studioCatApi?.setStudioFurHidden?.(paintState.hideFur);
  });

  function ensureStudioCat() {
    if (studioCatApi || !previewEl || typeof window.createCat !== 'function') return studioCatApi;
    previewEl.replaceChildren();
    studioCatApi = window.createCat(previewEl, { ...makeOptions(), previewOnly: true, previewPaused: !studioActive });
    hydratePaintLayers();
    studioCatApi?.setStudioFurHidden?.(paintState.hideFur);
    return studioCatApi;
  }

  function updateStudioPreview(force = false) {
    const payload = makePayload();
    if (!force && sameConfig(payload, lastPayload)) return;
    lastPayload = payload;
    if (studioActive) ensureStudioCat();
    studioCatApi?.setOptions?.(makeOptions(payload));
    if (studioCatApi?.setLivePaintCanvas) {
      for (const slot of PAINT_SLOTS) {
        studioCatApi.setLivePaintCanvas(slot, paintLayers[slot].dirty ? paintLayers[slot].canvas : null);
      }
    }
    if (api?.updateStudioPreview) Promise.resolve(api.updateStudioPreview(payload)).catch(() => {});
    else if (browserPreviewReady) sendBrowserPreviewMessage({ type: 'update', payload });
  }

  function saveCustomNow() {
    clearTimeout(saveTimer);
    const result = setPref('customCat', copyCustom(draft));
    updateStudioPreview();
    return Promise.resolve(result);
  }

  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => { saveCustomNow(); }, 120);
  }

  function setDraftValue(key, value, save = true) {
    draft[key] = value;
    updateStudioPreview(true);
    if (save) scheduleSave();
  }

  function syncControls() {
    if (nameInput && document.activeElement !== nameInput) nameInput.value = draft.name || '我的小猫';
    for (const input of document.querySelectorAll('[data-studio-color]')) {
      const value = draft[input.dataset.studioColor];
      if (value && document.activeElement !== input) input.value = value;
    }
    for (const input of document.querySelectorAll('[data-studio-flag]')) input.checked = Boolean(draft[input.dataset.studioFlag]);
    for (const select of [$('#studio-face-pattern'), $('#studio-body-pattern'), $('#studio-tail-pattern')]) {
      if (select) select.value = draft[select.dataset.setting] || 'auto';
    }
    for (const button of document.querySelectorAll('[data-studio-fur-style]')) {
      button.setAttribute('aria-pressed', String(draft.longHair && draft.furStyle === button.dataset.studioFurStyle));
    }
    const furScale = Math.round(Number(draft.furScale || 0) * 100);
    if ($('#studio-fur-scale')) $('#studio-fur-scale').value = String(furScale);
    if ($('#val-fur-scale')) $('#val-fur-scale').textContent = furScale <= 5 ? '短毛 (0%)' : `长毛 (${furScale}%)`;
    for (const [id, key] of [['studio-face-spread', 'faceSpread'], ['studio-sock-height', 'sockHeight'], ['studio-pattern-intensity', 'patternIntensity']]) {
      const input = $(id), value = Number(draft[key] ?? 50);
      if (input) input.value = String(value);
      const label = $(`val-${key.replace(/[A-Z]/g, m => `-${m.toLowerCase()}`)}`);
      if (label) label.textContent = `${value}%`;
    }
    for (const [key] of MORPHS) {
      const slider = document.querySelector(`[data-studio-morph="${key}"]`);
      if (!slider) continue;
      slider.value = String(draft[key] ?? DEFAULT_CUSTOM[key] ?? 1);
      const label = document.querySelector(`[data-morph-val="${key}"]`);
      const def = MORPHS.find(item => item[0] === key);
      if (label && def) label.textContent = def[5](Number(slider.value));
    }
    renderPaintViewport();
    updateStudioPreview();
  }

  function buildControls() {
    if (templateSelect && !templateSelect.options.length) {
      templateSelect.innerHTML = Object.entries(PRESETS).map(([id, cfg]) => `<option value="${id}">${cfg.name.replace('·改', '')}</option>`).join('');
      templateSelect.value = 'orange';
    }
    if (colorGrid) {
      colorGrid.innerHTML = STUDIO_COLORS.map(([key, label]) => `<label class="studio-color-item"><span>${label}</span><input type="color" data-studio-color="${key}" aria-label="${label}" value="${draft[key] || '#ffffff'}"></label>`).join('');
      colorGrid.querySelectorAll('[data-studio-color]').forEach(input => input.addEventListener('input', () => setDraftValue(input.dataset.studioColor, input.value)));
    }
    if (patternList) {
      patternList.innerHTML = PATTERN_FLAGS.map(([key, title, desc]) => `<label class="studio-pat-row"><span class="studio-pat-meta"><span class="studio-pat-title">${title}</span><span class="studio-pat-desc">${desc}</span></span><input type="checkbox" data-studio-flag="${key}"></label>`).join('');
      patternList.querySelectorAll('[data-studio-flag]').forEach(input => input.addEventListener('change', () => {
        if (input.dataset.studioFlag === 'longHair') {
          draft.longHair = input.checked;
          draft.furScale = input.checked ? (draft.furScale > .05 ? draft.furScale : 1) : 0;
          syncControls();
          scheduleSave();
        } else setDraftValue(input.dataset.studioFlag, input.checked);
      }));
    }
    if (morphGrid) {
      morphGrid.innerHTML = MORPHS.map(([key, label, min, max, step, fmt]) => `<label class="morph-slider-item"><span class="morph-slider-head"><span>${label}</span><span class="tabular" data-morph-val="${key}">${fmt(Number(draft[key] ?? 1))}</span></span><input type="range" class="slider" data-studio-morph="${key}" min="${min}" max="${max}" step="${step}" value="${draft[key] ?? 1}"></label>`).join('');
      morphGrid.querySelectorAll('[data-studio-morph]').forEach(slider => slider.addEventListener('input', () => {
        const def = MORPHS.find(item => item[0] === slider.dataset.studioMorph);
        const value = Number(slider.value);
        const label = morphGrid.querySelector(`[data-morph-val="${slider.dataset.studioMorph}"]`);
        if (label && def) label.textContent = def[5](value);
        setDraftValue(slider.dataset.studioMorph, value);
      }));
    }
    for (const [id, key] of [['studio-face-pattern', 'facePattern'], ['studio-body-pattern', 'bodyPattern'], ['studio-tail-pattern', 'tailPattern']]) {
      const select = $(id);
      if (!select) continue;
      select.dataset.setting = key;
      select.addEventListener('change', () => setDraftValue(key, select.value));
    }
    for (const [id, key, labelId] of [
      ['studio-face-spread', 'faceSpread', 'val-face-spread'], ['studio-sock-height', 'sockHeight', 'val-sock-height'],
      ['studio-pattern-intensity', 'patternIntensity', 'val-pattern-intensity']
    ]) {
      $(id)?.addEventListener('input', e => {
        const value = Number(e.target.value);
        if ($(labelId)) $(labelId).textContent = `${value}%`;
        setDraftValue(key, value);
      });
    }
    for (const button of document.querySelectorAll('[data-studio-fur-style]')) {
      button.addEventListener('click', () => {
        draft.longHair = true;
        if (draft.furScale <= .05) draft.furScale = 1;
        draft.furStyle = button.dataset.studioFurStyle;
        syncControls();
        if (prefs.coat === 'custom' && prefs.furLength === 'short') {
          saveCustomNow().then(() => setPref('furLength', 'auto'));
        } else scheduleSave();
      });
    }
    $('#studio-fur-scale')?.addEventListener('input', e => {
      const value = Math.max(0, Math.min(1.4, Number(e.target.value) / 100));
      draft.furScale = value;
      draft.longHair = value > 0.05;
      if ($('#val-fur-scale')) $('#val-fur-scale').textContent = value <= 0.05 ? '短毛 (0%)' : `长毛 (${Math.round(value * 100)}%)`;
      syncControls();
      scheduleSave();
    });
  }

  function syncPaintUndoButtons() {
    if ($('#btn-paint-undo')) $('#btn-paint-undo').disabled = history.undo.length === 0;
    if ($('#btn-paint-redo')) $('#btn-paint-redo').disabled = history.redo.length === 0;
  }

  function hydratePaintLayers() {
    const source = draft.paintLayers || {};
    for (const slot of PAINT_SLOTS) {
      const layer = paintLayers[slot];
      layer.ctx.clearRect(0, 0, PAINT_SIZE, PAINT_SIZE);
      const url = source[slot];
      layer.dirty = Boolean(url);
      if (typeof url === 'string' && url.startsWith('data:image/')) {
        const img = new Image();
        img.onload = () => {
          layer.ctx.clearRect(0, 0, PAINT_SIZE, PAINT_SIZE);
          layer.ctx.drawImage(img, 0, 0, PAINT_SIZE, PAINT_SIZE);
          if (studioCatApi?.setLivePaintCanvas) studioCatApi.setLivePaintCanvas(slot, layer.canvas);
          if (paintState.slot === slot) renderPaintViewport();
        };
        img.src = url;
      } else {
        studioCatApi?.setLivePaintCanvas?.(slot, null);
      }
    }
    renderPaintViewport();
  }

  function persistPaint(slot) {
    const layer = paintLayers[slot];
    if (!draft.paintLayers || typeof draft.paintLayers !== 'object') draft.paintLayers = { ...EMPTY_PAINT };
    for (const part of PAINT_SLOTS) {
      if (paintLayers[part].dirty) draft.paintLayers[part] = paintLayers[part].canvas.toDataURL('image/png');
    }
    const dataUrl = draft.paintLayers[slot] || '';
    if (api?.updateStudioPaint) Promise.resolve(api.updateStudioPaint(slot, dataUrl)).catch(() => {});
    else sendBrowserPreviewMessage({ type: 'paint', slot, dataUrl });
    updateStudioPreview(true);
    saveCustomNow();
    if (layer) layer.dirty = Boolean(draft.paintLayers[slot]);
  }

  function pushPaintLive(slot) {
    const layer = paintLayers[slot];
    if (!layer) return;
    studioCatApi?.setLivePaintCanvas?.(slot, layer.canvas);
    clearTimeout(paintPersistTimer);
    paintPersistTimer = setTimeout(() => persistPaint(slot), 180);
  }

  function paintDot(ctx, u, v, radius, color, soft, alpha, eraser) {
    for (const offset of [-1, 0, 1]) {
      const x = (u + offset) * PAINT_SIZE, y = (1 - v) * PAINT_SIZE;
      if (x < -radius * 2 || x > PAINT_SIZE + radius * 2) continue;
      ctx.save();
      if (paintState.slot === 'body') {
        ctx.translate(x,y);ctx.scale(studioCatApi?.bodyBrushAspect?.(u,1-v) ?? 1,1);ctx.translate(-x,-y);
      }
      ctx.globalCompositeOperation = eraser ? 'destination-out' : 'source-over';
      ctx.globalAlpha = alpha;
      if (soft <= 0.05) {
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill();
      } else {
        const inner = radius * (1 - Math.min(0.95, Math.max(0.05, soft)));
        const grad = ctx.createRadialGradient(x, y, inner, x, y, radius);
        const rgb = eraser ? '0,0,0' : `${parseInt(color.slice(1, 3), 16)},${parseInt(color.slice(3, 5), 16)},${parseInt(color.slice(5, 7), 16)}`;
        grad.addColorStop(0, `rgba(${rgb},1)`); grad.addColorStop(1, `rgba(${rgb},0)`);
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
  }

  function paintStampAt(ctx, u, v, radius, color, alpha, stamp) {
    for (const offset of [-1, 0, 1]) {
      const x = (u + offset) * PAINT_SIZE, y = (1 - v) * PAINT_SIZE;
      if (x < -radius * 3 || x > PAINT_SIZE + radius * 3) continue;
      ctx.save(); ctx.translate(x, y); ctx.globalAlpha = alpha; ctx.fillStyle = color;
      if(paintState.slot==='body')ctx.scale(studioCatApi?.bodyBrushAspect?.(u,1-v) ?? 1,1);
      if (stamp === 'beauty_mark') {
        const grad = ctx.createRadialGradient(0, 0, radius * 0.25, 0, 0, radius * 0.72);
        grad.addColorStop(0, color); grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(0, 0, radius * 0.72, 0, Math.PI * 2); ctx.fill();
      } else if (stamp === 'heart') {
        const s = radius * 0.9;
        ctx.beginPath(); ctx.moveTo(0, s * 0.75); ctx.bezierCurveTo(-s * 1.15, s * 0.1, -s * 0.95, -s * 0.95, 0, -s * 0.35); ctx.bezierCurveTo(s * 0.95, -s * 0.95, s * 1.15, s * 0.1, 0, s * 0.75); ctx.fill();
      } else if (stamp === 'star') {
        ctx.beginPath();
        for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? radius * 0.28 : radius; if (!i) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
        ctx.closePath(); ctx.fill();
      } else if (stamp === 'freckles') {
        for (const [ox, oy, r] of [[-0.55, -0.25, 0.22], [0.15, 0.2, 0.26], [0.65, -0.15, 0.2]]) { ctx.beginPath(); ctx.arc(ox * radius, oy * radius, r * radius, 0, Math.PI * 2); ctx.fill(); }
      } else if (stamp === 'cow_spot') {
        for (const [ox, oy, rx, ry, rot] of [[0, 0, 1, 0.72, 0.3], [0.55, -0.35, 0.65, 0.52, -0.4], [-0.48, 0.32, 0.62, 0.48, 0.6]]) { ctx.save(); ctx.translate(ox * radius, oy * radius); ctx.rotate(rot); ctx.beginPath(); ctx.ellipse(0, 0, rx * radius, ry * radius, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
      }
      ctx.restore();
    }
  }

  function applyStrokeBetween(from, to) {
    const targets = [paintState.slot];
    if (paintState.mirror && ['armL', 'armR'].includes(paintState.slot)) targets.push(paintState.slot === 'armL' ? 'armR' : 'armL');
    let du = to.u - from.u;
    if (du > 0.5) du -= 1; else if (du < -0.5) du += 1;
    const dv = to.v - from.v;
    const aspect=paintState.slot==='body'?(studioCatApi?.bodyBrushAspect?.(to.u,1-to.v) ?? 1):1;
    const distance = Math.hypot(du * PAINT_SIZE / aspect, dv * PAINT_SIZE);
    const steps = Math.min(64, Math.max(1, Math.ceil(distance / Math.max(2, paintState.size * 0.25))));
    for (let i = 0; i <= steps; i++) {
      const f = i / steps, u = ((from.u + du * f) % 1 + 1) % 1, v = Math.max(0, Math.min(1, from.v + dv * f));
      for (const slot of targets) {
        const layer = paintLayers[slot]; layer.dirty = true;
        if (paintState.tool === 'stamp') paintStampAt(layer.ctx, u, v, paintState.size, paintState.color, paintState.alpha, paintState.stamp);
        else paintDot(layer.ctx, u, v, paintState.size, paintState.color, paintState.soft, paintState.alpha, paintState.tool === 'eraser');
        if (paintState.mirror && ['head', 'body'].includes(slot)) {
          const mirrored = (0.5 - u + 1) % 1;
          if (paintState.tool === 'stamp') paintStampAt(layer.ctx, mirrored, v, paintState.size, paintState.color, paintState.alpha, paintState.stamp);
          else paintDot(layer.ctx, mirrored, v, paintState.size, paintState.color, paintState.soft, paintState.alpha, paintState.tool === 'eraser');
        }
      }
    }
    // Update each texture once per pointer event; applying it for every interpolated dot is costly on tail/limb meshes.
    for (const slot of targets) studioCatApi?.setLivePaintCanvas?.(slot, paintLayers[slot].canvas);
    renderPaintViewport();
  }

  function drawPaintGuides(ctx, width, height) {
    if (!paintState.showGuide) return;
    ctx.save(); ctx.lineWidth = 1.25; ctx.font = '600 10px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const tag = (x, y, text, bg = 'rgba(255,252,246,.9)', fg = '#5c4d3e') => {
      const w = ctx.measureText(text).width + 10;
      ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - 8, w, 16, 8); ctx.fill(); ctx.fillStyle = fg; ctx.fillText(text, x, y + 0.5);
    };
    if (paintState.slot === 'head') {
      const mid = rawUVToView(0.25, 0.5);
      ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(130,110,90,.45)'; ctx.beginPath(); ctx.moveTo(mid.x * width, 0); ctx.lineTo(mid.x * width, height); ctx.stroke(); ctx.setLineDash([]); tag(mid.x * width, 12, '正脸中线');
      for (const [u, text] of [[0.195, '左眼'], [0.305, '右眼']]) { const p = rawUVToView(u, 0.555); ctx.strokeStyle = 'rgba(218,126,46,.78)'; ctx.beginPath(); ctx.ellipse(p.x * width, p.y * height, 0.042 * width * paintState.zoom, 0.078 * height * paintState.zoom, 0, 0, Math.PI * 2); ctx.stroke(); tag(p.x * width, p.y * height, text); }
      const nose = rawUVToView(0.25, 0.48); ctx.strokeStyle = 'rgba(218,86,120,.85)'; ctx.beginPath(); ctx.ellipse(nose.x * width, nose.y * height, 4 * paintState.zoom, 6 * paintState.zoom, 0, 0, Math.PI * 2); ctx.stroke();
    } else if (paintState.slot === 'body') {
      const mid = rawUVToView(0.25, 0.44); ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(130,110,90,.45)'; ctx.beginPath(); ctx.moveTo(mid.x * width, 0); ctx.lineTo(mid.x * width, height); ctx.stroke(); ctx.setLineDash([]); ctx.strokeStyle = 'rgba(218,126,46,.65)'; ctx.beginPath(); ctx.ellipse(mid.x * width, mid.y * height, 0.14 * width * paintState.zoom, 0.24 * height * paintState.zoom, 0, 0, Math.PI * 2); ctx.stroke(); tag(mid.x * width, mid.y * height, '胸兜 / 肚皮区');
    } else if (paintState.slot === 'tail') { tag(width / 2, 16, '▲ 尾尖'); tag(width / 2, height - 16, '▼ 尾根'); }
    else { tag(width / 2, 16, '▲ 手腕 / 袜口'); tag(width / 2, height - 16, '▼ 肩膀'); }
    ctx.restore();
  }

  function renderPaintViewport() {
    if (!paintCtx || !paintCanvasEl) return;
    const width = paintCanvasEl.width, height = paintCanvasEl.height;
    paintCtx.clearRect(0, 0, width, height);
    const preset = paintPreset(), z = paintState.zoom;
    const baseCanvas = studioCatApi?.getBaseTextureCanvas?.(paintState.slot);
    const userCanvas = paintLayers[paintState.slot].canvas;
    const drawTiled = src => {
      if (!src) return;
      paintCtx.save(); paintCtx.translate(width * (0.5 + paintState.panX * z), height * (0.5 + paintState.panY * z)); paintCtx.scale(preset.flipX ? -z : z, z);
      const shiftX = (0.5 - preset.uCenter) * width;
      for (const offset of [-1, 0, 1]) paintCtx.drawImage(src, -width * 0.5 + shiftX + offset * width, -height * 0.5, width, height);
      paintCtx.restore();
    };
    if (baseCanvas) drawTiled(baseCanvas);
    else { paintCtx.fillStyle = draft.fur || '#ebb064'; paintCtx.fillRect(0, 0, width, height); }
    drawTiled(userCanvas); drawPaintGuides(paintCtx, width, height);
    if ($('#paint-zoom-label')) $('#paint-zoom-label').textContent = `${Math.round(z * 100)}%`;
  }

  function recordPaintHistory(slots, before) {
    const after = slots.map(slot => ({ slot, image: paintLayers[slot].ctx.getImageData(0, 0, PAINT_SIZE, PAINT_SIZE) }));
    history.undo.push({ before, after });
    if (history.undo.length > 30) history.undo.shift();
    history.redo.length = 0; syncPaintUndoButtons();
  }

  function setPaintTool(tool) {
    paintState.tool = tool;
    document.querySelectorAll('[data-ptool]').forEach(button => button.classList.toggle('active', button.dataset.ptool === tool));
    const stamps = $('#paint-stamp-row'); if (stamps) stamps.hidden = tool !== 'stamp';
  }

  function bindPaintCanvas() {
    if (!paintCanvasEl) return;
    const getPos = event => { const rect = paintCanvasEl.getBoundingClientRect(); return { nx: (event.clientX - rect.left) / rect.width, ny: (event.clientY - rect.top) / rect.height }; };
    paintCanvasEl.addEventListener('contextmenu', event => event.preventDefault());
    paintCanvasEl.addEventListener('pointerdown', event => {
      if (event.button !== 0 && event.button !== 1 && event.button !== 2) return;
      paintCanvasEl.setPointerCapture(event.pointerId);
      const { nx, ny } = getPos(event);
      if (event.button === 1 || event.button === 2) { paintState.panning = true; paintState.lastPointer = { x: event.clientX, y: event.clientY }; return; }
      const uv = viewToRawUV(nx, ny);
      if (paintState.tool === 'eyedropper') {
        const px = Math.max(0, Math.min(paintCanvasEl.width - 1, Math.floor(nx * paintCanvasEl.width)));
        const py = Math.max(0, Math.min(paintCanvasEl.height - 1, Math.floor(ny * paintCanvasEl.height)));
        const color = paintCtx.getImageData(px, py, 1, 1).data;
        paintState.color = `#${[color[0], color[1], color[2]].map(v => v.toString(16).padStart(2, '0')).join('')}`;
        if ($('#paint-color-input')) $('#paint-color-input').value = paintState.color;
        setPaintTool('brush'); return;
      }
      const slots = [paintState.slot];
      if (paintState.mirror && ['armL', 'armR'].includes(paintState.slot)) slots.push(paintState.slot === 'armL' ? 'armR' : 'armL');
      paintState.strokeSlots = slots;
      paintState.strokeBefore = slots.map(slot => ({ slot, image: paintLayers[slot].ctx.getImageData(0, 0, PAINT_SIZE, PAINT_SIZE) }));
      paintState.drawing = true; paintState.lastUV = uv;
      applyStrokeBetween(uv, uv);
    });
    paintCanvasEl.addEventListener('pointermove', event => {
      if (paintState.panning && paintState.lastPointer) {
        const dx = (event.clientX - paintState.lastPointer.x) / Math.max(1, paintCanvasEl.clientWidth);
        const dy = (event.clientY - paintState.lastPointer.y) / Math.max(1, paintCanvasEl.clientHeight);
        paintState.panX += dx / paintState.zoom; paintState.panY += dy / paintState.zoom;
        paintState.lastPointer = { x: event.clientX, y: event.clientY }; renderPaintViewport(); return;
      }
      if (!paintState.drawing || !paintState.lastUV) return;
      const { nx, ny } = getPos(event), uv = viewToRawUV(nx, ny);
      applyStrokeBetween(paintState.lastUV, uv); paintState.lastUV = uv;
    });
    const end = () => {
      paintState.panning = false; paintState.lastPointer = null;
      if (!paintState.drawing) return;
      paintState.drawing = false;
      if (paintState.strokeBefore) recordPaintHistory(paintState.strokeSlots, paintState.strokeBefore);
      paintState.strokeBefore = null; paintState.lastUV = null;
      for (const slot of paintState.strokeSlots) pushPaintLive(slot);
      syncPaintUndoButtons();
    };
    paintCanvasEl.addEventListener('pointerup', end); paintCanvasEl.addEventListener('pointercancel', end);
    paintCanvasEl.addEventListener('wheel', event => { event.preventDefault(); setPaintZoom(paintState.zoom * (event.deltaY < 0 ? 1.1 : 0.91)); }, { passive: false });
  }

  function loadPngToCurrentSlot(file) {
    if (!file || file.size > 1536 * 1024) { if (file) showToast('PNG 请小于 1.5 MB'); return; }
    const reader = new FileReader();
    reader.onload = () => {
      const image = new Image();
      image.onload = () => {
        const slot = paintState.slot, layer = paintLayers[slot];
        const before = [{ slot, image: layer.ctx.getImageData(0, 0, PAINT_SIZE, PAINT_SIZE) }];
        layer.ctx.clearRect(0, 0, PAINT_SIZE, PAINT_SIZE); layer.ctx.drawImage(image, 0, 0, PAINT_SIZE, PAINT_SIZE); layer.dirty = true;
        recordPaintHistory([slot], before); pushPaintLive(slot); renderPaintViewport();
      };
      image.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  }

  function bindPaintControls() {
    bindPaintCanvas();
    document.querySelectorAll('#paint-part-tabs [data-slot]').forEach(button => button.addEventListener('click', () => {
      paintState.slot = button.dataset.slot;
      document.querySelectorAll('#paint-part-tabs [data-slot]').forEach(item => item.classList.toggle('active', item === button));
      paintState.view = 'front'; paintState.zoom = paintPreset().zoom; paintState.panX = 0; paintState.panY = paintPreset().panY;
      document.querySelectorAll('#paint-view-pills [data-pview]').forEach(item => item.classList.toggle('active', item.dataset.pview === 'front'));
      renderPaintViewport();
    }));
    document.querySelectorAll('#paint-view-pills [data-pview]').forEach(button => button.addEventListener('click', () => {
      paintState.view = button.dataset.pview; const preset = paintPreset(); paintState.zoom = preset.zoom; paintState.panY = preset.panY; paintState.panX = 0;
      document.querySelectorAll('#paint-view-pills [data-pview]').forEach(item => item.classList.toggle('active', item === button)); renderPaintViewport();
    }));
    $('#btn-paint-zoom-in')?.addEventListener('click', () => setPaintZoom(paintState.zoom * 1.15));
    $('#btn-paint-zoom-out')?.addEventListener('click', () => setPaintZoom(paintState.zoom / 1.15));
    $('#btn-paint-zoom-reset')?.addEventListener('click', () => { paintState.zoom = paintPreset().zoom; paintState.panX = 0; paintState.panY = paintPreset().panY; renderPaintViewport(); });
    document.querySelectorAll('[data-ptool]').forEach(button => button.addEventListener('click', () => setPaintTool(button.dataset.ptool)));
    document.querySelectorAll('#paint-stamp-row [data-stamp]').forEach(button => button.addEventListener('click', () => {
      paintState.stamp = button.dataset.stamp;
      document.querySelectorAll('#paint-stamp-row [data-stamp]').forEach(item => item.classList.toggle('active', item === button));
    }));
    $('#paint-color-input')?.addEventListener('input', event => { paintState.color = event.target.value; });
    document.querySelectorAll('#paint-swatches [data-color]').forEach(button => button.addEventListener('click', () => {
      paintState.color = button.dataset.color; if ($('#paint-color-input')) $('#paint-color-input').value = paintState.color;
      document.querySelectorAll('#paint-swatches [data-color]').forEach(item => item.classList.toggle('active', item === button));
    }));
    $('#paint-size')?.addEventListener('input', event => { paintState.size = Number(event.target.value); if ($('#paint-size-val')) $('#paint-size-val').textContent = event.target.value; });
    $('#paint-soft')?.addEventListener('input', event => { paintState.soft = Number(event.target.value) / 100; if ($('#paint-soft-val')) $('#paint-soft-val').textContent = `${event.target.value}%`; });
    $('#paint-alpha')?.addEventListener('input', event => { paintState.alpha = Number(event.target.value) / 100; if ($('#paint-alpha-val')) $('#paint-alpha-val').textContent = `${event.target.value}%`; });
    $('#btn-paint-guide')?.addEventListener('click', event => { paintState.showGuide = !paintState.showGuide; event.currentTarget.classList.toggle('active', paintState.showGuide); event.currentTarget.textContent = paintState.showGuide ? '隐藏参考线' : '显示参考线'; renderPaintViewport(); });
    $('#btn-paint-mirror')?.addEventListener('click', event => { paintState.mirror = !paintState.mirror; event.currentTarget.classList.toggle('active', paintState.mirror); });
    $('#btn-paint-hidefur')?.addEventListener('click', event => {
      paintState.hideFur = !paintState.hideFur; event.currentTarget.classList.toggle('active', paintState.hideFur);
      studioCatApi?.setStudioFurHidden?.(paintState.hideFur);
      if (api?.setStudioPreviewHideFur) Promise.resolve(api.setStudioPreviewHideFur(paintState.hideFur)).catch(() => {});
      else sendBrowserPreviewMessage({ type: 'hide-fur', hidden: paintState.hideFur });
    });
    $('#btn-open-studio-win')?.addEventListener('click', () => {
      updateStudioPreview(true); openStudioPreviewWindow().catch(() => showToast('独立 3D 观察窗暂时无法打开'));
    });
    $('#btn-paint-undo')?.addEventListener('click', () => {
      const record = history.undo.pop(); if (!record) return;
      for (const part of record.before) { paintLayers[part.slot].ctx.putImageData(part.image, 0, 0); paintLayers[part.slot].dirty = true; pushPaintLive(part.slot); }
      history.redo.push(record); syncPaintUndoButtons(); renderPaintViewport();
    });
    $('#btn-paint-redo')?.addEventListener('click', () => {
      const record = history.redo.pop(); if (!record) return;
      for (const part of record.after) { paintLayers[part.slot].ctx.putImageData(part.image, 0, 0); paintLayers[part.slot].dirty = true; pushPaintLive(part.slot); }
      history.undo.push(record); syncPaintUndoButtons(); renderPaintViewport();
    });
    $('#btn-paint-clear')?.addEventListener('click', () => {
      const slot = paintState.slot, layer = paintLayers[slot], before = [{ slot, image: layer.ctx.getImageData(0, 0, PAINT_SIZE, PAINT_SIZE) }];
      layer.ctx.clearRect(0, 0, PAINT_SIZE, PAINT_SIZE); layer.dirty = false; draft.paintLayers[slot] = '';
      recordPaintHistory([slot], before); studioCatApi?.setLivePaintCanvas?.(slot, null);
      if (api?.updateStudioPaint) Promise.resolve(api.updateStudioPaint(slot, '')).catch(() => {});
      else sendBrowserPreviewMessage({ type: 'paint', slot, dataUrl: '' });
      saveCustomNow(); renderPaintViewport();
    });
    $('#btn-paint-export')?.addEventListener('click', () => {
      const anchor = document.createElement('a'); anchor.href = paintLayers[paintState.slot].canvas.toDataURL('image/png'); anchor.download = `${draft.name || 'maotao'}_${paintState.slot}.png`; anchor.click();
    });
    $('#paint-upload-input')?.addEventListener('change', event => { loadPngToCurrentSlot(event.target.files?.[0]); event.target.value = ''; });
    const wrap = $('#paint-canvas-wrap');
    wrap?.addEventListener('dragover', event => { event.preventDefault(); wrap.classList.add('drag-over'); });
    wrap?.addEventListener('dragleave', () => wrap.classList.remove('drag-over'));
    wrap?.addEventListener('drop', event => { event.preventDefault(); wrap.classList.remove('drag-over'); loadPngToCurrentSlot(event.dataTransfer?.files?.[0]); });
  }

  function bindStudioActions() {
    nameInput?.addEventListener('input', () => { draft.name = nameInput.value.slice(0, 20); updateStudioPreview(true); scheduleSave(); });
    $('#btn-apply-template')?.addEventListener('click', () => {
      const cfg = PRESETS[templateSelect?.value] || PRESETS.orange;
      draft = normalizeCustom({ ...DEFAULT_CUSTOM, ...cfg, name: cfg.name || '定制小猫·改', paintLayers: { ...EMPTY_PAINT } });
      for (const slot of PAINT_SLOTS) { paintLayers[slot].ctx.clearRect(0, 0, PAINT_SIZE, PAINT_SIZE); paintLayers[slot].dirty = false; }
      syncControls(); saveCustomNow(); showToast(`已载入「${cfg.name?.replace('·改', '') || '猫咪'}」作为起点`, true);
    });
    $('#btn-use-custom')?.addEventListener('click', async () => { await saveCustomNow(); await setPref('furLength', 'auto'); await setPref('coat', 'custom'); showToast('定制小猫已登场！', true); });
    $('#btn-random-custom')?.addEventListener('click', () => {
      const pick = list => list[Math.floor(Math.random() * list.length)];
      draft = normalizeCustom({ ...DEFAULT_CUSTOM, name: '随机灵感猫', fur: pick(['#ebb064', '#cfd5dc', '#faf7ef', '#8d98a6', '#9d7452', '#ebe4e8', '#1c1b1d']), patternColor: pick(['#c97b34', '#4f5660', '#262426', '#49332d', '#7d8692', '#6e4c36']), eyeLeft: pick(['#87c948', '#45a3e5', '#e8b838', '#9a7ee0', '#e688a8']), eyeRight: pick(['#87c948', '#45a3e5', '#e8b838', '#9a7ee0', '#e688a8']), tabby: Math.random() < 0.45, spots: Math.random() < 0.25, vanCap: Math.random() < 0.2, tuxedo: Math.random() < 0.25, calicoPatches: Math.random() < 0.25, points: Math.random() < 0.2, shaded: Math.random() < 0.25, longHair: Math.random() < 0.4, earTufts: Math.random() < 0.35 });
      if (Math.random() > 0.25) draft.eyeRight = draft.eyeLeft;
      syncControls(); scheduleSave();
    });
    $('#btn-reset-morph')?.addEventListener('click', () => { for (const [key] of MORPHS) draft[key] = DEFAULT_CUSTOM[key]; syncControls(); saveCustomNow(); });
    $('#btn-export-custom')?.addEventListener('click', () => {
      const blob = new Blob([JSON.stringify({ format: 'maotao-custom-cat', version: 1, customCat: copyCustom(draft) }, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob), anchor = document.createElement('a'); anchor.href = url; anchor.download = `${draft.name || 'maotao-custom-cat'}.json`; anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); showToast('已导出小猫配置文件', true);
    });
    const importInput = $('#studio-import-fallback');
    $('#btn-import-custom')?.addEventListener('click', () => importInput?.click());
    importInput?.addEventListener('change', () => {
      const file = importInput.files?.[0]; if (!file || file.size > 12 * 1024 * 1024) { if (file) showToast('配置文件超过 12 MB'); return; }
      const reader = new FileReader(); reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || '{}')), raw = parsed.customCat || parsed;
          if (!raw || typeof raw !== 'object' || !raw.fur) throw new Error('invalid');
          draft = normalizeCustom(raw); syncControls(); saveCustomNow(); setPref('coat', 'custom'); showToast(`已导入「${draft.name || '小猫'}」`, true);
        } catch { showToast('配置 JSON 无效'); }
      };
      reader.readAsText(file); importInput.value = '';
    });
    for (const button of document.querySelectorAll('.studio-subtab')) button.addEventListener('click', () => {
      const target = button.dataset.stab;
      document.querySelectorAll('.studio-subtab').forEach(item => item.classList.toggle('active', item === button));
      document.querySelectorAll('.studio-pane').forEach(pane => pane.classList.toggle('active', pane.id === `studio-pane-${target}`));
      if (target === 'paint') { ensureStudioCat(); renderPaintViewport(); }
    });
  }

  function bindPhotoTools() {
    const input = $('#studio-photo-input'), canvas = $('#studio-photo-canvas'), hint = $('#studio-photo-hint'), autoButton = $('#btn-auto-palette');
    input?.addEventListener('change', () => {
      const file = input.files?.[0]; if (!file) return;
      if (file.size > 12 * 1024 * 1024) { showToast('照片文件请小于 12 MB'); input.value = ''; return; }
      const reader = new FileReader(); reader.onload = () => {
        const image = new Image(); image.onload = () => {
          loadedPhotoImg = image;
          const ctx = canvas.getContext('2d'); ctx.clearRect(0, 0, canvas.width, canvas.height);
          const scale = Math.min(canvas.width / image.width, canvas.height / image.height), width = image.width * scale, height = image.height * scale;
          svgPhotoScale = scale; ctx.drawImage(image, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
          if (autoButton) autoButton.disabled = false; if (hint) hint.textContent = '点击照片取色，也可自动提取毛色';
        }; image.src = String(reader.result || '');
      }; reader.readAsDataURL(file);
    });
    document.querySelectorAll('[data-pick-target]').forEach(button => button.addEventListener('click', () => {
      activePhotoTarget = button.dataset.pickTarget;
      document.querySelectorAll('[data-pick-target]').forEach(item => item.classList.toggle('active', item === button));
    }));
    canvas?.addEventListener('click', event => {
      if (!loadedPhotoImg) return;
      const rect = canvas.getBoundingClientRect(), x = Math.max(0, Math.min(canvas.width - 1, Math.floor((event.clientX - rect.left) * canvas.width / rect.width))), y = Math.max(0, Math.min(canvas.height - 1, Math.floor((event.clientY - rect.top) * canvas.height / rect.height)));
      const [r, g, b, a] = canvas.getContext('2d').getImageData(x, y, 1, 1).data; if (a < 10) return;
      const hex = `#${[r, g, b].map(v => v.toString(16).padStart(2, '0')).join('')}`;
      draft[activePhotoTarget] = hex; if (activePhotoTarget === 'eyeLeft') draft.eyeRight = hex;
      syncControls(); saveCustomNow(); if (hint) hint.textContent = `已取色 ${hex}`;
    });
    autoButton?.addEventListener('click', () => {
      if (!loadedPhotoImg) return;
      const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height), buckets = new Map();
      for (let i = 0; i < data.length; i += 16) {
        if (data[i + 3] < 128) continue;
        const r = Math.round(data[i] / 24) * 24, g = Math.round(data[i + 1] / 24) * 24, b = Math.round(data[i + 2] / 24) * 24, key = `${r},${g},${b}`;
        const entry = buckets.get(key) || { count: 0, r: 0, g: 0, b: 0 }; entry.count++; entry.r += data[i]; entry.g += data[i + 1]; entry.b += data[i + 2]; buckets.set(key, entry);
      }
      const top = [...buckets.values()].sort((a, b) => b.count - a.count).slice(0, 8).map(x => ({ r: x.r / x.count, g: x.g / x.count, b: x.b / x.count, l: (0.299 * x.r + 0.587 * x.g + 0.114 * x.b) / x.count }));
      if (top.length < 2) return;
      const sorted = top.sort((a, b) => b.l - a.l), light = sorted[0], dark = sorted[sorted.length - 1], mid = sorted[Math.floor(sorted.length / 2)];
      const hex = x => `#${[x.r, x.g, x.b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;
      draft.fur = hex(mid); draft.patternColor = hex(dark); draft.chestColor = hex(light); syncControls(); saveCustomNow(); showToast('已从照片提取主毛色、花纹色和浅色', true);
    });
  }

  function hydratePaintFromExternal() {
    for (const slot of PAINT_SLOTS) { paintLayers[slot].dirty = false; }
    hydratePaintLayers();
  }

  function bindEvents() {
    buildControls(); bindPaintControls(); bindStudioActions(); bindPhotoTools();
    syncControls(); syncPaintUndoButtons();
  }

  function render(state) {
    if (!state?.prefs) return;
    prefs = state.prefs;
    if (!sameConfig(prefs.customCat, lastIncoming)) {
      lastIncoming = prefs.customCat;
      const incoming = normalizeCustom(lastIncoming);
      if (!sameConfig(incoming, draft)) {
        draft = incoming;
        history.undo.length = 0; history.redo.length = 0; syncPaintUndoButtons();
        syncControls(); hydratePaintFromExternal();
      }
    }
    updateStudioPreview();
  }

  function setActive(active) {
    if (studioActive === Boolean(active)) return;
    studioActive = Boolean(active);
    if (studioActive) {
      ensureStudioCat(); studioCatApi?.setPreviewPaused?.(false);
      requestAnimationFrame(() => {
        if (!studioActive) return;
        renderPaintViewport(); updateStudioPreview(true);
        if (api?.openStudioPreview) openStudioPreviewWindow().catch(() => showToast('独立 3D 观察窗暂时无法打开'));
      });
    } else {
      studioCatApi?.setPreviewPaused?.(true);
      closeStudioPreviewWindow().catch(() => {});
    }
  }

  document.addEventListener('visibilitychange', () => {
    studioCatApi?.setPreviewPaused?.(document.hidden || !studioActive);
  });

  buildControls();
  bindPaintControls();
  bindStudioActions();
  bindPhotoTools();
  syncControls();
  syncPaintUndoButtons();

  function workForPlaza() {
    const design = window.MaoDesign.fromStudio(copyCustom(draft), prefs);
    return { kind:'pet', name:draft.name || '我的小猫', data:window.MaoPlaza.part(design,'pet'),
      notice:'将公开小猫造型、手绘和创作台支持的头饰。衣柜限定装扮及颈饰不会上传。' };
  }
  return { render, setActive, workForPlaza, bindEvents: () => {} };
}
