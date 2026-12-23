import { createNoteEnvelope } from './note-envelope.js';
import { sceneViewportStyle } from './geometry.js';
import { petSnow } from './snow-profile.js';
import { loadAssets } from './pet/AssetLoader.js';
import { PetRenderer } from './pet/PetRenderer.js';
import { PetStateMachine } from './pet/PetStateMachine.js';
import { Effects } from './pet/Effects.js';
import { KeyboardRenderer } from './interaction/KeyboardRenderer.js';
import { InteractionController } from './interaction/InteractionController.js';
import { SoundManager } from './audio/SoundManager.js';
import { SevenPawsRenderer } from './pet/SevenPawsRenderer.js';
import { PetEventBus } from './pet/PetEventBus.js';
import { createPlaytime } from './pet/playtime.js';
import { receiveReminder } from './skills/reminders.js';
import { icon as reminderIcon } from './desk-ui.js';
import { KnitWardrobe } from './pet/KnitWardrobe.js';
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
let petBounds = null;
// The native window cannot resize during a drag. Reserve the upward travel of
// the scruff pose, the tilted headwear and the swinging feet before pickup.
function pickupBounds(rect) {
  return {
    left: Math.min(rect.left, 96), top: Math.min(rect.top - 34, 66),
    right: Math.max(rect.right, 324), bottom: Math.max(rect.bottom, 280)
  };
}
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
  const viewport = nativeLayout || legacyViewportFor(prefs);
  Object.assign(scene.style, sceneViewportStyle(viewport, SCENE_WIDTH, SCENE_HEIGHT));
}
function setNativeLayout(layout) {
  if (!Array.isArray(layout?.viewport)) return;
  const [x, y, width, height] = layout.viewport;
  if (![x, y, width, height].every(Number.isFinite) || width <= 0 || height <= 0) return;
  nativeLayout = { x, y, width, height };
  if (activePreferences) {
    applyViewport(activePreferences);
    renderer?.scale();
  }
}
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
  const snow = petSnow(api, renderer, scene);
  let maskRevision = 0;
  const refreshMask = () => {
    const revision = ++maskRevision;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (revision !== maskRevision || !model) return;
      const regions = model.regions();
      if (regions[3]) keyboard.setBox(regions[3]);
      snow.setMask(renderer.silhouette());
    }));
  };
  const notes = createNoteEnvelope({
    openEditor: () => api.openNotes(),
    onComplete: () => model?.petHappy?.(1400),
    onLayoutChange() {
      if (model) refreshMask();
      else snow.setMask(renderer.silhouette());
      scheduleBounds();
    }
  });
  const wardrobe = new KnitWardrobe();
  // The settings panel applies live edits. Reapply the saved pack on startup
  // and follow a coat change even when the control panel is closed.
  let cursorState;
  function syncCursor(prefs) {
    if(!api.applyCursorPack)return;
    const last=cursorState;
    cursorState=prefs;
    if(!prefs.cursorEnabled)return;
    const linked=prefs.cursorPack==='blueberry'?prefs.cursorBerryLink:prefs.cursorLinkCoat!==false;
    if(last && (!linked || last.coat===prefs.coat))return;
    import('./cursor-pack.js').then(({encodeCursorPack,cursorOptions})=>{
      if(!cursorState.cursorEnabled)return;
      return api.applyCursorPack(encodeCursorPack(cursorOptions(cursorState)));
    }).catch(()=>console.warn('指针未能自动应用'));
  }
  const configure = source => {
    syncCursor(source);
    const next = wardrobe.update(source);
    const companionChanged = next.companionEnabled !== state.prefs.companionEnabled ||
      (next.companionEnabled && next.companionCoat !== state.prefs.companionCoat);
    const updateMask = !renderer.mask || companionChanged || ['keyboard','keyboardStyle','keyboardNeon','view','leftMouse','numpad','coat','furLength','accessory','neckAccessory','mouthAccessory','showWhiskers','showMug','mugStyle'].some(key => next[key] !== state.prefs[key]);
    activePreferences = next;
    status.dataset.theme = next.theme;
    const baseOp = Math.max(0.2, Math.min(1, Number(next.petOpacity ?? 1)));
    document.body.style.transition = 'opacity 0.14s ease';
    document.body.style.opacity = String(baseOp);
    scene.dataset.stickerOutline = next.stickerOutline === false ? 'off' : 'on';
    document.documentElement.style.setProperty('--sticker-color', next.stickerOutlineColor || '#EFE9DC');
    snow.configure(next,petBounds);
    notes.configure(next);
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
      else snow.setMask(renderer.silhouette());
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
    for (const element of scene.querySelectorAll('.anger-mark.visible, .tail-impact.hit, .zzz.visible, .pet-note-cloud.visible .pet-note-tag, .pet-note-envelope.visible, .pet-note-actions:not([hidden]), #knit-bubble:not([hidden]), #skill-bubble:not([hidden])')) {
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
  const knitBubble = document.getElementById('knit-bubble');
  const notice = document.getElementById('skill-bubble');
  let lastReportAt = 0;
  let lastReported = '';
  let reporting = false, wideStage = false, lastDuo = false;
  const refreshBounds = (force = false) => {
    if (document.hidden) return;
    const prefs = activePreferences;
    if (!prefs || !renderer || reporting) return;
    const duo = Boolean(model?.isHandoverActive?.());
    if (!api.reportViewport) {
      const wide = Boolean(duo || state.playtime?.tool);
      if (api.wideStage && (wide !== wideStage || wide && force)) {
        reporting = true;
        api.wideStage(wide).then(layout => {
          if (!layout) return;
          wideStage = wide;
          if (wide) setNativeLayout(layout);
          else {
            nativeLayout = null;
            const [x,y,width,height] = layout.viewport;
            activePreferences.petViewport = {x,y,width,height};
            applyViewport(activePreferences);
            renderer.scale();
          }
        }).catch(() => {}).finally(() => { reporting = false; });
      }
      return;
    }
    if (state.dragging || state.edgePeek || renderer.edgePeekAmount() > 0.01) return;
    const epochKey = `${compositionKey(prefs)}|${prefs.companionEnabled ? prefs.companionCoat : ''}|${prefs.coat}|${prefs.furLength}|${prefs.accessory}|${prefs.neckAccessory}|${prefs.mouthAccessory}|${prefs.ambientEffect}|${prefs.showWhiskers}|${prefs.showMug}|${prefs.leftMouse}|${prefs.mugStyle}|${prefs.keyboardStyle}|${prefs.keyboardNeon}|${prefs.gamepadMode}|${prefs.view}|${JSON.stringify(prefs.customCat || null)}`;
    if (epochKey !== boundsEpochKey) {
      boundsEpochKey = epochKey;
      petBounds = null;
    }
    const silhouette = measureCanvasBounds();
    const message = !knitBubble.hidden ? knitBubble : notice;
    if (!message.hidden && silhouette) {
      // Anchor above the actual ears/hat. Ignore breathing and small head tilts.
      const top = Math.max(7, silhouette.top - 52);
      if (Math.abs(parseFloat(message.style.top || '0') * SCENE_HEIGHT / 100 - top) > 5) {
        message.style.top = (100 * top / SCENE_HEIGHT) + '%';
      }
    }
    const playBounds = state.playtime?.bounds || (duo ? {left:0,top:0,right:420,bottom:340} : null);
    if (silhouette && !playBounds) petBounds = petBounds ? unionRect(petBounds, silhouette) : silhouette;
    // Transient notes must not enlarge the pet window after they are closed.
    const parts = [model && petBounds ? pickupBounds(petBounds) : petBounds, measureOverlayBounds(),
      snow.configure(prefs,petBounds), playBounds, playBounds && silhouette,
      prefs.ambientEffect && prefs.ambientEffect !== 'none' && {left:77,top:30,right:343,bottom:260}];
    if (state.focusMode) {
      parts.push({ left: 170, top: 288, right: 250, bottom: 316 });
    }
    const validParts = parts.filter(Boolean);
    if (!validParts.length) return;
    contentBounds = validParts.reduce(unionRect);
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
  const boundsTimers = [];
  function scheduleBounds() {
    for (const timer of boundsTimers) clearTimeout(timer);
    boundsTimers.length = 0;
    for (const delay of [0, 350, 1200, 2600]) {
      boundsTimers.push(setTimeout(() => refreshBounds(delay === 0), delay));
    }
  }
  // The gallery and the keyboard workshop apply designs through a shared
  // storage entry. Those changes can move the silhouette without a prefs event.
  window.addEventListener('storage', event => {
    if (!model || (event.key !== null && event.key !== window.MaoDesign?.key)) return;
    boundsEpochKey = '';
    refreshMask();
    scheduleBounds();
  });
  setInterval(() => refreshBounds(), 2000);
  state.playtime = createPlaytime(state, canvas, () => {
    refreshMask();
    scheduleBounds();
  }, refreshMask, wardrobe, () => configure(wardrobe.source), snow);
  let noticeTimeout;
  const clearNotice = () => {
    clearTimeout(noticeTimeout);
    if (!notice.hidden) { notice.hidden=true; scheduleBounds(); }
  };
  const offReminder=receiveReminder(def=>{
    if (state.dragging || state.edgePeek || state.standbyMode || state.playtime?.bounds ||
        state.focusMode || state.sleeping || model?.isHandoverActive?.() || !knitBubble.hidden || activePreferences?.privacyMode) return;
    if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
      if(def.id==='water')state.playtime?.start('drink',true);
      else if(def.id==='eyes')model?.playSlowBlink?.();
      else if(def.id==='stretch')model?.playYawn?.();
    }
    notice.innerHTML=reminderIcon(def.icon);
    notice.append(document.createTextNode(def.text));
    notice.hidden=false;
    scheduleBounds();
    clearTimeout(noticeTimeout);
    noticeTimeout=setTimeout(clearNotice,5800);
  });
  configure(prefs);
  startBackgroundUpdateCheck();
  api.onPreferences(configure);
  api.onOpacity?.(op => {
    if (Number.isFinite(op)) {
      document.body.style.transition = 'opacity 0.14s ease';
      document.body.style.opacity = String(Math.max(0, Math.min(1, op)));
    }
  });
  new InteractionController(canvas, renderer, state, api, snow.typing);
  api.onEdgePeek?.(side => {
    notes.tuck(side);
    refreshMask();
    setTimeout(() => {
      if (model) {
        const regions = model.regions();
        if (regions[3]) keyboard.setBox(regions[3]);
      }
      snow.setMask(renderer.silhouette());
    }, 260);
  });
  window.addEventListener('beforeunload', () => {
    window.removeEventListener('maotao:gamepad-input', onGamepadInput);
    offReminder();clearTimeout(noticeTimeout);
    state.playtime?.destroy();
    snow.configure({snowEnabled:false});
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
    state.playtime?.tick(now);
    const duo = Boolean(model?.isHandoverActive?.());
    if (duo !== lastDuo) { lastDuo = duo; scheduleBounds(); }
    if(!notice.hidden && (state.edgePeek||state.standbyMode||state.playtime?.active&&!state.playtime.drinking||!knitBubble.hidden))clearNotice();
    lastUpdateAt = now;
    renderer.draw(now);
    snow.tick(now);
    const inEdgeTrans = Boolean(state.edgePeekTransition);
    if (previousEdgeTransition && !inEdgeTrans) {
      snow.setMask(renderer.silhouette());
    }
    previousEdgeTransition = inEdgeTrans;
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { state.playtime?.stop(); return; }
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
