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
let activePreferences = null;
let renderer = null;
function viewportFor(prefs) {
  if (!prefs.keyboard) return prefs.companionEnabled ? DUAL_CAT_VIEWPORT : CAT_VIEWPORT;
  return prefs.numpad ? NUMPAD_VIEWPORT : FULL_VIEWPORT;
}
function applyViewport(prefs) {
  const viewport = viewportFor(prefs);
  const measuredScale = window.innerWidth / viewport.width;
  const scale = measuredScale >= 0.5 && measuredScale <= 2.5
    ? measuredScale
    : Number.isFinite(prefs.scale) ? prefs.scale : 1;
  scene.style.width = `${SCENE_WIDTH * scale}px`;
  scene.style.height = `${SCENE_HEIGHT * scale}px`;
  scene.style.left = `${-viewport.x * scale}px`;
  scene.style.top = `${-viewport.y * scale}px`;
}
window.addEventListener('resize', () => {
  if (!activePreferences) return;
  applyViewport(activePreferences);
  renderer?.scale();
});
let statusTimeout;
function notify(message) {
  status.textContent = message;
  status.classList.add('visible');
  clearTimeout(statusTimeout);
  statusTimeout = setTimeout(() => status.classList.remove('visible'), 1500);
}

async function start() {
  const [assets, prefs] = await Promise.all([loadAssets(), api.getPreferences()]);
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
          const sz = 3 + (i % 4);
          flake.style.cssText = `left:${4 + ((i * 17.3) % 92)}%;width:${sz}px;height:${sz}px;animation-duration:${3.4 + (i % 5) * 0.85}s;animation-delay:${-(i * 0.38)}s;`;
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
    if (updateMask) {
      if (model) refreshMask();
      else api.setHitMask(renderer.silhouette());
    }
  };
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
