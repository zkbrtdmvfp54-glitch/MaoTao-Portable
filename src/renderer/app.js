import { loadAssets } from './pet/AssetLoader.js';
import { PetRenderer } from './pet/PetRenderer.js';
import { PetStateMachine } from './pet/PetStateMachine.js';
import { Effects } from './pet/Effects.js';
import { KeyboardRenderer } from './interaction/KeyboardRenderer.js';
import { InteractionController } from './interaction/InteractionController.js';
import { SoundManager } from './audio/SoundManager.js';
import { SevenPawsRenderer } from './pet/SevenPawsRenderer.js';
import { PetEventBus } from './pet/PetEventBus.js';

// 启用 cat-hoods.js 中的全部最新重制 3D 头套模型（鲨鱼/熊猫/小黄鸡/咸鱼/兔/熊/蛙/狗/圣诞星 + 全部 13 款果蔬美食恐龙头套 + 颈饰）
window.CatHoodsConfig = { head: true };

const api = window.maotao;
const status = document.querySelector('#status');
const scene = document.querySelector('#pet-scene');
const SCENE_WIDTH = 420;
const SCENE_HEIGHT = 340;
const FULL_VIEWPORT = { x: 40, y: 18, width: 340, height: 294 };
const NUMPAD_VIEWPORT = { x: 20, y: 18, width: 380, height: 294 };
const CAT_VIEWPORT = { x: 150, y: 20, width: 124, height: 262 };
const DUAL_CAT_VIEWPORT = { x: 144, y: 20, width: 208, height: 262 };
const STROKE_PAD = 6;
let activePreferences = null;
let renderer = null;
let contentBounds = null;
let nativeLayout = null;
function legacyViewportFor(prefs) {
  if (!prefs.keyboard) return prefs.companionEnabled ? DUAL_CAT_VIEWPORT : CAT_VIEWPORT;
  return prefs.numpad ? NUMPAD_VIEWPORT : FULL_VIEWPORT;
}
function compositionKey(prefs) {
  return `${prefs.keyboard ? 'k' : '-'}${prefs.numpad ? 'n' : '-'}${prefs.companionEnabled ? 'c' : '-'}`;
}
function unionRect(a, b) {
  return {
    left: Math.min(a.left, b.left),
    top: Math.min(a.top, b.top),
    right: Math.max(a.right, b.right),
    bottom: Math.max(a.bottom, b.bottom)
  };
}
// 雪花层保持原有面积：尺寸沿用旧视口，只在场景里跟随物体居中。
function snowRectFor(prefs, content) {
  const legacy = legacyViewportFor(prefs);
  const cx = content ? (content.left + content.right) / 2 : legacy.x + legacy.width / 2;
  const cy = content ? (content.top + content.bottom) / 2 : legacy.y + legacy.height / 2;
  const x = Math.min(Math.max(0, Math.round(cx - legacy.width / 2)), SCENE_WIDTH - legacy.width);
  const y = Math.min(Math.max(0, Math.round(cy - legacy.height / 2)), SCENE_HEIGHT - legacy.height);
  return { left: x, top: y, right: x + legacy.width, bottom: y + legacy.height };
}
function layoutSnow(prefs, viewport, scale) {
  const snowLayer = document.querySelector('#pet-snow-layer');
  if (!snowLayer) return;
  const rect = snowRectFor(prefs, contentBounds);
  snowLayer.style.right = 'auto';
  snowLayer.style.bottom = 'auto';
  snowLayer.style.left = `${(rect.left - viewport.x) * scale}px`;
  snowLayer.style.top = `${(rect.top - viewport.y) * scale}px`;
  snowLayer.style.width = `${(rect.right - rect.left) * scale}px`;
  snowLayer.style.height = `${(rect.bottom - rect.top) * scale}px`;
  snowLayer.style.setProperty('--snow-fall-distance', `${(rect.bottom - rect.top) * scale + 10}px`);
}
function desiredViewport(prefs) {
  if (!contentBounds) return legacyViewportFor(prefs);
  const padded = {
    left: Math.max(0, Math.floor(contentBounds.left - STROKE_PAD)),
    top: Math.max(0, Math.floor(contentBounds.top - STROKE_PAD)),
    right: Math.min(SCENE_WIDTH, Math.ceil(contentBounds.right + STROKE_PAD)),
    bottom: Math.min(SCENE_HEIGHT, Math.ceil(contentBounds.bottom + STROKE_PAD))
  };
  const merged = prefs.snowEnabled ? unionRect(padded, snowRectFor(prefs, contentBounds)) : padded;
  return { x: merged.left, y: merged.top, width: merged.right - merged.left, height: merged.bottom - merged.top };
}
function applyViewport(prefs) {
  const viewport = nativeLayout?.viewport || legacyViewportFor(prefs);
  const measuredScale = window.innerWidth / viewport.width;
  const preferenceScale = Number.isFinite(prefs.scale) ? prefs.scale : 1;
  const scale = api.getPetLayout
    ? nativeLayout?.scale ?? preferenceScale * (prefs.keyboard ? 1.28 : 1)
    : measuredScale >= 0.5 && measuredScale <= 2.5 ? measuredScale : preferenceScale;
  scene.style.width = `${SCENE_WIDTH * scale}px`;
  scene.style.height = `${SCENE_HEIGHT * scale}px`;
  scene.style.left = `${-viewport.x * scale}px`;
  scene.style.top = `${-viewport.y * scale}px`;
  layoutSnow(prefs, viewport, scale);
}
function redrawLayout() {
  if (!activePreferences) return;
  applyViewport(activePreferences);
  renderer?.scale();
}
function setNativeLayout(layout) {
  if (!layout || !Array.isArray(layout.viewport) || !Number.isFinite(layout.scale)) return;
  const [x, y, width, height] = layout.viewport;
  nativeLayout = { viewport: { x, y, width, height }, scale: layout.scale };
  redrawLayout();
}
window.addEventListener('resize', () => {
  if (!api.getPetLayout) redrawLayout();
});
let statusTimeout;
function notify(message) {
  status.textContent = message;
  status.classList.add('visible');
  clearTimeout(statusTimeout);
  statusTimeout = setTimeout(() => status.classList.remove('visible'), 1500);
}

async function start() {
  const nativeLayoutReady = api.onPetLayout?.(setNativeLayout).then(async () => {
    const prior = nativeLayout;
    const layout = await api.getPetLayout();
    if (nativeLayout === prior) setNativeLayout(layout);
  }).catch(() => {});
  const [assets, prefs] = await Promise.all([loadAssets(), api.getPreferences(), nativeLayoutReady]);
  activePreferences = prefs;
  applyViewport(prefs);
  const canvas = document.querySelector('#pet');
  let model = null;
  try {
    model = new SevenPawsRenderer(document.querySelector('#pet-scene'), prefs);
  } catch (error) {
    console.error('7paws 3D 模型启动失败，切换到图片模式', error);
  }
  if (model) {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }
  const keyboard = new KeyboardRenderer(assets.layers.keyboard);
  const eventBus = new PetEventBus();
  window.maotaoEvents = eventBus;
  const state = new PetStateMachine(assets, keyboard, new SoundManager(), new Effects(), notify);
  state.setEventBus(eventBus);
  state.setModel(model);
  const onGamepadInput = event => state.onGamepadInput(event.detail?.label);
  window.addEventListener('maotao:gamepad-input', onGamepadInput);
  state.onFocusComplete = () => api.finishFocus();
  renderer = new PetRenderer(canvas, assets, state, model);
  let maskRevision = 0;
  const refreshMask = () => {
    const revision = ++maskRevision;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (revision !== maskRevision || !model) return;
      const regions = model.regions();
      if (regions[3]) keyboard.setBox(regions[3]);
      api.setHitMask(renderer.silhouette());
    }));
  };
  const configure = next => {
    const updateMask = !renderer.mask || next.keyboard !== state.prefs.keyboard || next.view !== state.prefs.view || next.leftMouse !== state.prefs.leftMouse || next.numpad !== state.prefs.numpad || next.coat !== state.prefs.coat || next.furLength !== state.prefs.furLength || next.companionEnabled !== state.prefs.companionEnabled || next.accessory !== state.prefs.accessory || next.neckAccessory !== state.prefs.neckAccessory || next.showMug !== state.prefs.showMug;
    activePreferences = next;
    status.dataset.theme = next.theme;
    const baseOp = Math.max(0.2, Math.min(1, Number(next.petOpacity ?? 1)));
    document.body.style.transition = 'opacity 0.14s ease';
    document.body.style.opacity = String(baseOp);
    scene.dataset.stickerOutline = next.stickerOutline === false ? 'off' : 'on';
    document.documentElement.style.setProperty('--sticker-color', next.stickerOutlineColor || '#EFE9DC');
    const snowLayer = document.querySelector('#pet-snow-layer');
    if (snowLayer) {
      const snowOn = Boolean(next.snowEnabled);
      snowLayer.classList.toggle('visible', snowOn);
      if (snowOn && !snowLayer.childElementCount) {
        for (let i = 0; i < 24; i += 1) {
          const flake = document.createElement('span');
          flake.className = 'pet-snowflake';
          const pair = Math.floor(i / 2);
          const sz = 3 + (pair % 4);
          const offset = 6 + pair * 3.5;
          const rightSide = i % 2 === 1;
          const left = rightSide ? 50 + offset : 50 - offset;
          flake.style.cssText = `left:${left}%;width:${sz}px;height:${sz}px;animation-duration:${3.4 + (i % 5) * 0.85}s;animation-delay:${-(i * 0.38)}s;--snow-drift:${rightSide ? -12 : 12}px;`;
          snowLayer.appendChild(flake);
        }
      }
    }
    const syncNoteCloud = (overridePending) => {
      const cloud = document.querySelector('#pet-note-cloud');
      const cntEl = document.querySelector('#pet-note-cnt');
      if (!cloud) return;
      let pending = typeof overridePending === 'number' ? overridePending : 0;
      if (typeof overridePending !== 'number') {
        try {
          const items = JSON.parse(localStorage.getItem('maotao_quick_notes_v1') || '[]');
          pending = Array.isArray(items) ? items.filter(it => it && !it.done).length : 0;
        } catch {}
      }
      const curPrefs = activePreferences || next;
      const shouldShow = pending > 0 && curPrefs.showNoteFab !== false && !curPrefs.clickThrough;
      const wasVisible = cloud.classList.contains('visible');
      cloud.classList.toggle('visible', shouldShow);
      if (cntEl) cntEl.textContent = String(pending);
      if (wasVisible !== shouldShow) {
        if (model) refreshMask();
        else api.setHitMask(renderer.silhouette());
      }
      if (!cloud.dataset.bound) {
        cloud.dataset.bound = '1';
        cloud.addEventListener('click', (ev) => {
          ev.stopPropagation();
          api.openNotes?.();
        });
        window.addEventListener('storage', (ev) => {
          if (!ev.key || ev.key === 'maotao_quick_notes_v1') syncNoteCloud();
        });
        if (typeof BroadcastChannel !== 'undefined') {
          try {
            const ch = new BroadcastChannel('maotao_notes_sync');
            ch.addEventListener('message', (ev) => {
              syncNoteCloud(typeof ev.data?.pending === 'number' ? ev.data.pending : undefined);
            });
          } catch {}
        }
        try {
          window.__TAURI__?.event?.listen?.('maotao:notes-updated', (ev) => {
            syncNoteCloud(typeof ev.payload?.pending === 'number' ? ev.payload.pending : undefined);
          });
        } catch {}
        setInterval(() => syncNoteCloud(), 1200);
      }
    };
    syncNoteCloud();
    const daydream = document.querySelector('#pet-daydream');
    if (daydream && !daydream.dataset.bound) {
      daydream.dataset.bound = '1';
      daydream.addEventListener('click', (ev) => {
        ev.stopPropagation();
        daydream.classList.remove('visible');
        model?.slowBlink?.();
        state.petHead?.();
        notify('啵~ 戳破发呆气泡 ✨');
      });
    }
    applyViewport(next);
    model?.setPreferences(next);
    state.configure(next);
    renderer.scale();
    scheduleBounds();
    if (updateMask) {
      if (model) refreshMask();
      else api.setHitMask(renderer.silhouette());
    }
  };
  const measureCanvasBounds = () => {
    const source = model?.canvas || canvas;
    if (!source) return null;
    try {
      const sample = new OffscreenCanvas(SCENE_WIDTH, SCENE_HEIGHT);
      const context = sample.getContext('2d', { willReadFrequently: true });
      model?.renderNow?.();
      context.clearRect(0, 0, SCENE_WIDTH, SCENE_HEIGHT);
      context.drawImage(source, 0, 0, SCENE_WIDTH, SCENE_HEIGHT);
      const data = context.getImageData(0, 0, SCENE_WIDTH, SCENE_HEIGHT).data;
      let left = SCENE_WIDTH;
      let top = SCENE_HEIGHT;
      let right = -1;
      let bottom = -1;
      for (let y = 0; y < SCENE_HEIGHT; y += 1) {
        const row = y * SCENE_WIDTH * 4 + 3;
        for (let x = 0; x < SCENE_WIDTH; x += 1) {
          if (data[row + x * 4] < 12) continue;
          if (x < left) left = x;
          if (x > right) right = x;
          if (y < top) top = y;
          if (y > bottom) bottom = y;
        }
      }
      return right < 0 ? null : { left, top, right: right + 1, bottom: bottom + 1 };
    } catch {
      return null;
    }
  };
  const measureOverlayBounds = () => {
    const sceneRect = scene.getBoundingClientRect();
    if (sceneRect.width <= 0 || sceneRect.height <= 0) return null;
    let rect = null;
    for (const element of scene.querySelectorAll('.anger-mark.visible, .tail-impact.hit, .zzz.visible')) {
      const box = element.getBoundingClientRect();
      if (box.width <= 0 || box.height <= 0) continue;
      const next = {
        left: ((box.left - sceneRect.left) / sceneRect.width) * SCENE_WIDTH,
        top: ((box.top - sceneRect.top) / sceneRect.height) * SCENE_HEIGHT,
        right: ((box.right - sceneRect.left) / sceneRect.width) * SCENE_WIDTH,
        bottom: ((box.bottom - sceneRect.top) / sceneRect.height) * SCENE_HEIGHT
      };
      rect = rect ? unionRect(rect, next) : next;
    }
    return rect;
  };
  let boundsEpochKey = '';
  let lastReportAt = 0;
  let lastReported = '';
  let reporting = false;
  const refreshBounds = (force = false) => {
    if (document.hidden) return;
    const prefs = activePreferences;
    if (!prefs || !renderer || !api.reportViewport || reporting) return;
    if (state.edgePeek || renderer.edgePeekAmount() > 0.01) return;
    const epochKey = `${compositionKey(prefs)}|${prefs.coat}|${prefs.furLength}|${prefs.accessory}|${prefs.neckAccessory}|${prefs.showMug}|${prefs.view}|${JSON.stringify(prefs.customCat || null)}`;
    if (epochKey !== boundsEpochKey) {
      boundsEpochKey = epochKey;
      contentBounds = null;
    }
    const parts = [measureCanvasBounds(), measureOverlayBounds()].filter(Boolean);
    if (!parts.length) return;
    const measured = parts.reduce(unionRect);
    contentBounds = contentBounds ? unionRect(contentBounds, measured) : measured;
    applyViewport(prefs);
    const next = desiredViewport(prefs);
    const key = compositionKey(prefs);
    const snowEnabled = Boolean(prefs.snowEnabled);
    const signature = `${key}|${snowEnabled}|${next.x},${next.y},${next.width},${next.height}`;
    if (!force && signature === lastReported) return;
    const now = performance.now();
    if (!force && now - lastReportAt < 180) return;
    lastReportAt = now;
    lastReported = signature;
    reporting = true;
    api.reportViewport(key, snowEnabled, next).then(applied => {
      if (!applied) lastReported = '';
    }).finally(() => { reporting = false; });
  };
  function scheduleBounds() {
    for (const delay of [0, 350, 1200, 2600]) {
      setTimeout(() => refreshBounds(delay === 0), delay);
    }
  }
  setInterval(() => refreshBounds(), 2000);
  configure(prefs);
  api.onPreferences(configure);
  api.onOpacity?.(op => {
    if (Number.isFinite(op)) {
      document.body.style.transition = 'opacity 0.14s ease';
      document.body.style.opacity = String(Math.max(0, Math.min(1, op)));
    }
  });
  new InteractionController(canvas, renderer, state, api);
  api.onEdgePeek?.(() => {
    refreshMask();
    setTimeout(() => {
      if (model) {
        const regions = model.regions();
        if (regions[3]) keyboard.setBox(regions[3]);
      }
      api.setHitMask(renderer.silhouette());
    }, 260);
  });
  window.addEventListener('beforeunload', () => {
    window.removeEventListener('maotao:gamepad-input', onGamepadInput);
    model?.destroy();
  }, { once: true });
  let previous = performance.now();
  let previousToyVisible = model?.toyVisible?.() ?? false;
  let previousEdgeTransition = false;
  let lastToyMaskAt = 0;
  function tick(now) {
    requestAnimationFrame(tick);
    if (document.hidden) return;
    const toyVisible = model?.toyVisible?.() ?? false;
    if (toyVisible !== previousToyVisible || (toyVisible && now - lastToyMaskAt > 200)) {
      previousToyVisible = toyVisible;
      lastToyMaskAt = now;
      refreshMask();
    }
    const elapsed = now - previous;
    if (elapsed > 30000) {
      // OS sleep/wake recovery: reset timers and refresh hit mask cleanly
      previous = now;
      state.onSystemResume(now);
      refreshMask();
      return;
    }
    if (elapsed < state.frameInterval(now)) return;
    previous = now;
    state.update(Math.min(0.085, elapsed / 1000), now);
    renderer.draw(now);
    const inEdgeTrans = Boolean(state.edgePeekTransition);
    if (previousEdgeTransition && !inEdgeTrans) {
      api.setHitMask(renderer.silhouette());
    }
    previousEdgeTransition = inEdgeTrans;
  }
  renderer.draw(previous);
  requestAnimationFrame(tick);
}
start().catch(error => {
  console.error('宠物素材或界面启动失败', error);
  notify('宠物素材载入失败');
});
