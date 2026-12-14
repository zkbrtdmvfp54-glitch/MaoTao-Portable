import { desktopSnow } from './snow-profile.js';
import { loadAssets } from './pet/AssetLoader.js';
import { PetRenderer } from './pet/PetRenderer.js';
import { PetStateMachine } from './pet/PetStateMachine.js';
import { Effects } from './pet/Effects.js';
import { KeyboardRenderer } from './interaction/KeyboardRenderer.js';
import { InteractionController } from './interaction/InteractionController.js';
import { SoundManager } from './audio/SoundManager.js';
import { SevenPawsRenderer } from './pet/SevenPawsRenderer.js';
import { PetEventBus } from './pet/PetEventBus.js';
import { createUpdateChecker } from './update-checker.js';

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
  if (prefs.petViewport) return prefs.petViewport;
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
function desiredViewport(prefs) {
  if (!contentBounds) return legacyViewportFor(prefs);
  const left = Math.max(0, Math.floor(contentBounds.left - STROKE_PAD));
  const top = Math.max(0, Math.floor(contentBounds.top - STROKE_PAD));
  const right = Math.min(SCENE_WIDTH, Math.ceil(contentBounds.right + STROKE_PAD));
  const bottom = Math.min(SCENE_HEIGHT, Math.ceil(contentBounds.bottom + STROKE_PAD));
  return { x: left, y: top, width: right - left, height: bottom - top };
}
function applyViewport(prefs) {
  const viewport = nativeLayout?.viewport || legacyViewportFor(prefs);
  const measuredScale = window.innerWidth / viewport.width;
  const preferenceScale = Number.isFinite(prefs.scale) ? prefs.scale : 1;
  const scale = api.getPetLayout
    ? nativeLayout?.scale ?? preferenceScale * (prefs.keyboard ? 1.28 : 1)
    : Number.isFinite(measuredScale) && measuredScale > 0 ? measuredScale : preferenceScale;
  scene.style.width = `${SCENE_WIDTH * scale}px`;
  scene.style.height = `${SCENE_HEIGHT * scale}px`;
  scene.style.left = `${-viewport.x * scale}px`;
  scene.style.top = `${-viewport.y * scale}px`;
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

function startBackgroundUpdateCheck() {
  if (typeof api?.getMenuState !== 'function') return;
  api.getMenuState().then(state => {
    if (!state?.version) return;
    const checker = createUpdateChecker({
      localVersion: state.version,
      initialState: state.updateNotice,
      persist: value => api.setUpdateNotice?.(value),
      openExternal: url => api.openExternalUrl?.(url)
    });
    checker.scheduleAutoCheck();
  }).catch(() => {});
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
  const snow = desktopSnow(api, renderer);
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
  let notesExpanded = false;
  const configure = next => {
    const updateMask = !renderer.mask || next.keyboard !== state.prefs.keyboard || next.view !== state.prefs.view || next.leftMouse !== state.prefs.leftMouse || next.numpad !== state.prefs.numpad || next.coat !== state.prefs.coat || next.furLength !== state.prefs.furLength || next.companionEnabled !== state.prefs.companionEnabled || next.accessory !== state.prefs.accessory || next.neckAccessory !== state.prefs.neckAccessory || next.showMug !== state.prefs.showMug;
    activePreferences = next;
    status.dataset.theme = next.theme;
    const baseOp = Math.max(0.2, Math.min(1, Number(next.petOpacity ?? 1)));
    document.body.style.transition = 'opacity 0.14s ease';
    document.body.style.opacity = String(baseOp);
    scene.dataset.stickerOutline = next.stickerOutline === false ? 'off' : 'on';
    document.documentElement.style.setProperty('--sticker-color', next.stickerOutlineColor || '#EFE9DC');
    snow.configure(Boolean(next.snowEnabled));
    const syncNoteCloud = (overridePending, overrideTitle) => {
      const cloud = document.querySelector('#pet-note-cloud');
      if (!cloud) return;
      let active = [];
      try {
        const items = JSON.parse(localStorage.getItem('maotao_quick_notes_v1') || '[]');
        active = Array.isArray(items) ? items.filter(it => it && !it.done && String(it.text || '').trim()) : [];
      } catch {}
      const pending = active.length || (typeof overridePending === 'number' ? overridePending : 0);
      const curPrefs = activePreferences || next;
      const showEnv = curPrefs.showNoteFab !== false && !curPrefs.clickThrough;
      const shouldShow = notesExpanded && pending > 0 && showEnv;
      const wasVisible = cloud.classList.contains('visible');
      cloud.classList.toggle('visible', shouldShow);
      const topThree = active.slice(0, 3);
      if (!topThree.length && pending > 0) {
        topThree.push({ id: 'fallback', text: overrideTitle || '待办提醒' });
      }
      const sig = `${shouldShow}|${pending}|${topThree.map(t => `${t.id}:${t.text}`).join('|')}`;
      if (cloud.dataset.sig !== sig) {
        cloud.dataset.sig = sig;
        cloud.innerHTML = '';
        topThree.forEach((item, idx) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'pet-note-tag';
          const text = String(item.text || '').trim() || '待办提醒';
          // Deterministic playful horizontal/tilt scatter while stacked vertically above head
          let h = 0;
          const seed = `${item.id || ''}:${text}:${idx}`;
          for (let i = 0; i < seed.length; i += 1) h = (h * 31 + seed.charCodeAt(i)) | 0;
          const dx = ((Math.abs(h) % 21) - 10); // -10px .. +10px
          const rot = (((Math.abs(h >> 4) % 7) - 3) * 0.8).toFixed(1); // -2.4deg .. +2.4deg
          btn.style.transform = `translateX(${dx}px) rotate(${rot}deg)`;
          btn.style.animationDelay = `${(idx * 0.45).toFixed(2)}s`;
          btn.title = `${text}（点击查看毛桃便签）`;
          const ico = document.createElement('span');
          ico.className = 'cloud-ico';
          ico.textContent = '📝';
          const ttl = document.createElement('span');
          ttl.className = 'cloud-title';
          ttl.textContent = text;
          btn.append(ico, ttl);
          if (idx === topThree.length - 1 && pending > 3) {
            const extra = document.createElement('span');
            extra.className = 'cloud-cnt';
            extra.textContent = `+${pending - 3}`;
            btn.appendChild(extra);
          }
          let holdTimer = 0;
          let longPressed = false;
          const clearHold = () => {
            if (holdTimer) { clearTimeout(holdTimer); holdTimer = 0; }
            btn.classList.remove('is-holding');
          };
          btn.addEventListener('pointerdown', (ev) => {
            if (ev.button !== 0) return;
            ev.stopPropagation();
            longPressed = false;
            clearHold();
            btn.classList.add('is-holding');
            holdTimer = setTimeout(() => {
              holdTimer = 0;
              longPressed = true;
              btn.classList.remove('is-holding');
              btn.classList.add('is-done-pop');
              try {
                const items = JSON.parse(localStorage.getItem('maotao_quick_notes_v1') || '[]');
                if (Array.isArray(items)) {
                  const nextItems = items.map(it => (it && String(it.id) === String(item.id) ? { ...it, done: true } : it));
                  localStorage.setItem('maotao_quick_notes_v1', JSON.stringify(nextItems));
                  const rem = nextItems.filter(it => it && !it.done);
                  const nextTitle = String(rem[0]?.text || '').trim();
                  try { new BroadcastChannel('maotao_notes_sync').postMessage({ type: 'notes-updated', pending: rem.length, title: nextTitle }); } catch {}
                  try { window.__TAURI__?.event?.emit?.('maotao:notes-updated', { pending: rem.length, title: nextTitle }); } catch {}
                }
              } catch {}
              model?.petHappy?.(1400);
              setTimeout(() => syncNoteCloud(), 220);
            }, 480);
          });
          btn.addEventListener('pointerup', clearHold);
          btn.addEventListener('pointerleave', clearHold);
          btn.addEventListener('pointercancel', clearHold);
          btn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            if (longPressed) { longPressed = false; return; }
            api.openNotes?.();
          });
          cloud.appendChild(btn);
        });
      }
      const envBtn = document.querySelector('#pet-note-envelope');
      const envBadge = document.querySelector('#pet-env-badge');
      const wasEnvVisible = envBtn ? envBtn.classList.contains('visible') : false;
      if (envBtn) {
        envBtn.classList.toggle('visible', showEnv);
        envBtn.classList.toggle('is-open', notesExpanded);
        if (envBadge) {
          envBadge.hidden = pending <= 0;
          envBadge.textContent = pending > 9 ? '9+' : String(pending);
        }
        if (!envBtn.dataset.bound) {
          envBtn.dataset.bound = '1';
          envBtn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            notesExpanded = !notesExpanded;
            syncNoteCloud();
            scheduleBounds?.();
            if (typeof api.toggleNotes === 'function') api.toggleNotes();
            else api.openNotes?.();
          });
          try {
            window.__TAURI__?.event?.listen?.('maotao:notes-open-state', (ev) => {
              const open = Boolean(ev.payload);
              if (notesExpanded !== open) {
                notesExpanded = open;
                syncNoteCloud();
                scheduleBounds?.();
              } else {
                envBtn.classList.toggle('is-open', open);
              }
            });
          } catch {}
        }
      }
      if (wasVisible !== shouldShow || wasEnvVisible !== showEnv) {
        if (model) refreshMask();
        else api.setHitMask(renderer.silhouette());
      }
      if (!cloud.dataset.bound) {
        cloud.dataset.bound = '1';
        window.addEventListener('storage', (ev) => {
          if (!ev.key || ev.key === 'maotao_quick_notes_v1') syncNoteCloud();
        });
        if (typeof BroadcastChannel !== 'undefined') {
          try {
            const ch = new BroadcastChannel('maotao_notes_sync');
            ch.addEventListener('message', (ev) => {
              syncNoteCloud(
                typeof ev.data?.pending === 'number' ? ev.data.pending : undefined,
                typeof ev.data?.title === 'string' ? ev.data.title : undefined
              );
            });
          } catch {}
        }
        try {
          window.__TAURI__?.event?.listen?.('maotao:notes-updated', (ev) => {
            syncNoteCloud(
              typeof ev.payload?.pending === 'number' ? ev.payload.pending : undefined,
              typeof ev.payload?.title === 'string' ? ev.payload.title : undefined
            );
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
    for (const element of scene.querySelectorAll('.anger-mark.visible, .tail-impact.hit, .zzz.visible, .pet-note-cloud.visible, .pet-note-envelope.visible')) {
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
    const parts = [measureCanvasBounds(), measureOverlayBounds()];
    if (state.focusMode) {
      parts.push({ left: 170, top: 288, right: 250, bottom: 316 });
    }
    const validParts = parts.filter(Boolean);
    if (!validParts.length) return;
    const measured = validParts.reduce(unionRect);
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
  startBackgroundUpdateCheck();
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
    snow.configure(false);
    model?.destroy();
  }, { once: true });
  let previous = performance.now();
  let lastUpdateAt = previous;
  let previousToyVisible = model?.toyVisible?.() ?? false;
  let previousEdgeTransition = false;
  let lastToyMaskAt = 0;
  function tick(now) {
    requestAnimationFrame(tick);
    if (document.hidden) {
      previous = now;
      lastUpdateAt = now;
      return;
    }
    const toyVisible = model?.toyVisible?.() ?? false;
    if (toyVisible !== previousToyVisible || (toyVisible && now - lastToyMaskAt > 200)) {
      previousToyVisible = toyVisible;
      lastToyMaskAt = now;
      refreshMask();
    }
    const elapsed = now - lastUpdateAt;
    if (elapsed > 30000) {
      // OS sleep/wake recovery: reset timers and refresh hit mask cleanly
      previous = now;
      lastUpdateAt = now;
      state.onSystemResume(now);
      refreshMask();
      return;
    }
    const interval = state.frameInterval(now);
    const scheduleElapsed = now - previous;
    if (scheduleElapsed < interval) return;
    // Preserve the target cadence across high-refresh displays instead of
    // restarting the interval at every slightly-late animation frame.
    previous = scheduleElapsed > interval * 2 ? now : previous + interval;
    state.update(Math.min(0.085, elapsed / 1000), now);
    lastUpdateAt = now;
    renderer.draw(now);
    snow.tick(now);
    const inEdgeTrans = Boolean(state.edgePeekTransition);
    if (previousEdgeTransition && !inEdgeTrans) {
      api.setHitMask(renderer.silhouette());
    }
    previousEdgeTransition = inEdgeTrans;
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    const now = performance.now();
    previous = now;
    lastUpdateAt = now;
    refreshMask();
  });
  renderer.draw(previous);
  requestAnimationFrame(() => api.notifyReady?.());
  requestAnimationFrame(tick);
}
start().catch(error => {
  console.error('宠物素材或界面启动失败', error);
  notify('宠物素材载入失败');
});
