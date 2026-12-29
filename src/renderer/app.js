import { createNoteEnvelope } from './note-envelope.js';
import { sceneViewportStyle } from './geometry.js';
import { petSnow } from './snow-profile.js';
import { loadAssets } from './pet/AssetLoader.js';
import { preparePaper } from './pet/PaperAssets.js';
import { PetRenderer } from './pet/PetRenderer.js';
import { PetStateMachine } from './pet/PetStateMachine.js';
import { Effects } from './pet/Effects.js';
import { KeyboardRenderer } from './interaction/KeyboardRenderer.js';
import { InteractionController } from './interaction/InteractionController.js';
import { SoundManager } from './audio/SoundManager.js';
import { surface, recoveryNeeded, graphicsStarting, graphicsResult, hasCatFrame } from './pet/RenderHealth.js';
import { SevenPawsRenderer } from './pet/SevenPawsRenderer.js';
import { PetEventBus } from './pet/PetEventBus.js';
import { createPlaytime } from './pet/playtime.js';
import { receiveReminder } from './skills/reminders.js';
import { icon as reminderIcon } from './desk-ui.js';
import { mountRank } from './receipt/title.js';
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
  api.getMenuState().then(async state => {
    if (!state?.version) return;
    if(api.desktopUpdate&&(await api.desktopUpdate('status'))?.demo)return;
    const checker = createUpdateChecker({
      localVersion: state.version,
      initialState: state.updateNotice,
      probe:api.desktopUpdate?()=>api.desktopUpdate('probe'):null,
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
  let lightRequested = !!prefs.lightRenderer;
  let lastVisible = performance.now();
  let recovering = false;
  // The original hit box is mutated by the 3D projection in setBox().
  const flatKeyboard = [...assets.layers.keyboard.box];
  function changeSurface(reason) {
    scene.dataset.graphics = reason === '3d' ? '3d' : 'light';
    graphicsResult(reason);
  }
  function startRig(options) {
    if (options.lightRenderer) { changeSurface('manual'); return; }
    if (recoveryNeeded()) { changeSurface('recovered'); return; }
    graphicsStarting();
    try {
      const rig = new SevenPawsRenderer(scene, options, error => {
        queueMicrotask(() => { if (model === rig) recover('device', error); });
      });
      model = rig;
      rig.canvas.addEventListener('webglcontextlost', () => {
        if (model === rig) recover('lost');
      }, {once:true});
    } catch (error) {
      console.warn('3D 未启动，使用轻量小猫', error);
      changeSurface('unsupported');
    }
  }
  function discardRig() {
    const old = model;
    model = null;
    try { old?.destroy(); } catch (error) { console.warn('释放图形资源',error); }
  }
  function recover(reason, error) {
    if (!model || recovering) return;
    if (!renderer) { discardRig(); changeSurface(reason); return; }
    recovering = true;
    try {
      try { state.playtime?.destroy(); } catch {}
      state.playtime = null;
      discardRig();
      keyboard.setBox(flatKeyboard);
      state.setModel(null);
      renderer.model = null;
      renderer.mask = null;
      void preparePaper(state.prefs).then(() => { if (!model) refreshMask(); });
      changeSurface(reason);
      if (error) console.warn('已恢复轻量小猫',error);
      boundsEpochKey = '';
      petBounds = contentBounds = null;
      renderer.scale();
      renderer.draw(performance.now());
      refreshMask();
      scheduleBounds();
    } finally { recovering = false; }
  }
  startRig(prefs);
  if (model) {
    // Do not block a hidden webview's ready signal on an unbounded rAF.
    await Promise.race([new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      new Promise(resolve => setTimeout(resolve, 750))]);
  }
  if (!model) await Promise.race([preparePaper(prefs), new Promise(done=>setTimeout(done,450))]);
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
      if (revision !== maskRevision) return;
      try {
        const regions = model?.regions();
        if (regions?.[3]) keyboard.setBox(regions[3]);
        snow.setMask(renderer.silhouette());
      } catch (error) {
        if (model) recover('device',error);
        else console.warn('无法更新宠物轮廓',error);
      }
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
  // Only the pet window applies the system pack. It stays active when the
  // settings panel closes. The native side reports the actual result.
  let cursorState='',cursorQueue=Promise.resolve();
  function syncCursor(prefs) {
    if(!api.applyCursorPack)return;
    const follow=prefs?.cursorPack==='follow';
    const enabled=!!prefs?.cursorEnabled&&!prefs.privacyMode&&!prefs.standbyMode;
    const id=!enabled?'off':JSON.stringify([
      follow?'dot':'classic',prefs.cursorColor,prefs.cursorSize,
      !follow&&prefs.cursorLinkCoat!==false?prefs.coat:'',!follow&&prefs.cursorStyle,!follow&&prefs.cursorLinkCoat]);
    const last=cursorState;
    if(id===last)return;
    cursorState=id;
    cursorQueue=cursorQueue.then(async()=>{
      if(cursorState!==id)return;
      if(id==='off'){
        if(last)await api.restoreCursorPack?.();
        return;
      }
      const {encodeCursorPack,cursorOptions}=await import('./cursor-pack.js');
      if(id!==cursorState)return;
      const frames=encodeCursorPack(cursorOptions(prefs));
      try{
        await api.applyCursorPack(frames);
      }catch(error){
        if(!follow)throw error;
        // A transient Windows cursor reload may overlap the first apply.
        await new Promise(done=>setTimeout(done,240));
        if(cursorState===id)await api.applyCursorPack(frames);
      }
    }).catch(error=>{if(cursorState===id)cursorState='';console.warn('指针未能自动应用',error)});
  }
  const configure = source => {
    if (!!source.lightRenderer !== lightRequested) {
      // Recreate only the pet webview. Other windows, auth and data are untouched.
      lightRequested = !!source.lightRenderer;
      if (!lightRequested) graphicsResult('manual');
      location.reload();
      return;
    }
    syncCursor(source);
    const next = wardrobe.update(source);
    const companionChanged = next.companionEnabled !== state.prefs.companionEnabled ||
      (next.companionEnabled && next.companionCoat !== state.prefs.companionCoat);
    const updateMask = !renderer.mask || companionChanged || ['keyboard','keyboardStyle','keyboardNeon','mouseStyle','gamepadMode','gamepadStyle','view','leftMouse','numpad','coat','furLength','accessory','neckAccessory','mouthAccessory','tailAccessory','faceAccessory','wingAccessory','showWhiskers','showMug','mugStyle'].some(key => next[key] !== state.prefs[key]);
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
    try { model?.setPreferences(next); }
    catch (error) { recover('device',error); }
    state.configure(next);
    renderer.scale();
    scheduleBounds();
    if (updateMask) {
      if (model) refreshMask();
      else void preparePaper(next).then(() => { if (activePreferences===next) refreshMask(); });
    }
  };
  const measureCanvasBounds = () => {
    const source = model?.canvas || canvas;
    if (!source) return null;
    try {
      const sample = surface(SCENE_WIDTH, SCENE_HEIGHT);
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
  const title=mountRank(scene,()=>requestAnimationFrame(()=>refreshBounds(true)));
  const measureOverlayBounds = () => {
    const sceneRect = scene.getBoundingClientRect();
    if (sceneRect.width <= 0 || sceneRect.height <= 0) return null;
    let rect = null;
    for (const element of scene.querySelectorAll('.anger-mark.visible, .tail-impact.hit, .zzz.visible, .pet-note-cloud.visible .pet-note-tag, .pet-note-envelope.visible, .pet-note-actions:not([hidden]), #knit-bubble:not([hidden]), #skill-bubble:not([hidden]), #desk-rank:not([hidden])')) {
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
    const epochKey = `${compositionKey(prefs)}|${prefs.companionEnabled ? prefs.companionCoat : ''}|${prefs.coat}|${prefs.furLength}|${prefs.accessory}|${prefs.neckAccessory}|${prefs.mouthAccessory}|${prefs.tailAccessory}|${prefs.faceAccessory}|${prefs.wingAccessory}|${prefs.ambientEffect}|${prefs.showWhiskers}|${prefs.showMug}|${prefs.leftMouse}|${prefs.mugStyle}|${prefs.keyboardStyle}|${prefs.keyboardNeon}|${prefs.gamepadMode}|${prefs.view}|${JSON.stringify(prefs.customCat || null)}`;
    if (epochKey !== boundsEpochKey) {
      boundsEpochKey = epochKey;
      petBounds = null;
    }
    const silhouette = model ? measureCanvasBounds() : null;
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
    // Both rendering paths share the desktop camera. Keep enough space for
    // the handover from WebGL, tall hats, pickup, and the moving mouse.
    const liteBounds = {left:96,top:66,right:324,bottom:prefs.keyboard?284:280};
    title(model?petBounds:liteBounds,Boolean(playBounds||state.standbyMode||state.focusMode||prefs.privacyMode||!message.hidden));
    const parts = [model ? (petBounds && pickupBounds(petBounds)) : liteBounds, measureOverlayBounds(),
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
    if(state.dragging||state.edgePeek)title(null,true);
    if(!notice.hidden && (state.edgePeek||state.standbyMode||state.playtime?.active&&!state.playtime.drinking||!knitBubble.hidden))clearNotice();
    lastUpdateAt = now;
    const padShown = !model && renderer.paperPad.masking();
    renderer.draw(now);
    if (!model && padShown !== renderer.paperPad.masking()) refreshMask();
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
    lastVisible = now;
    previous = now;
    lastUpdateAt = now;
    refreshMask();
  });
  let misses = 0, verified = false;
  function verifyGraphics() {
    if (!model || document.hidden || !scene.clientWidth || !scene.clientHeight) return;
    const now = performance.now();
    if (!verified) {
      try {
        if (hasCatFrame(model)) {
          verified = true;
          changeSurface('3d');
        } else if (++misses >= 3) recover('empty');
      } catch (error) { recover('device',error); }
    } else if (now - Math.max(model.lastPaint, lastVisible) > 5400) {
      recover('stalled');
    }
  }
  verifyGraphics();
  if (model) {
    const check = setInterval(() => {
      verifyGraphics();
      if (verified || !model) clearInterval(check);
    }, 430);
    const watchdog = setInterval(() => {
      if (!model) clearInterval(watchdog);
      else if (verified) verifyGraphics();
    }, 3000);
  }
  renderer.draw(previous);
  requestAnimationFrame(() => api.notifyReady?.());
  requestAnimationFrame(tick);
}
start().catch(error => {
  console.error('宠物素材或界面启动失败', error);
  document.body.classList.add('pet-repair');
  // A broken manifest or UI is distinct from WebGL recovery. Never leave an
  // invisible rectangular window over the desktop if even the canvas fails.
  scene.dataset.graphics='repair';
  const cat = new Image();
  cat.alt='毛桃';
  cat.draggable=false;
  const retry=document.createElement('button');
  retry.type='button';
  retry.textContent='加载失败 · 重试';
  retry.onclick=()=>location.reload();
  cat.ondblclick=retry.onclick;
  status.replaceChildren(cat,retry);
  function repairMask(){
    const grid=new Uint8Array(105*85);
    const view=nativeLayout||{x:0,y:0,width:SCENE_WIDTH,height:SCENE_HEIGHT};
    const box=element=>{
      const r=element.getBoundingClientRect();
      return [(view.x+view.width*r.x/innerWidth)/4,(view.y+view.height*r.y/innerHeight)/4,
        view.width*r.width/(4*innerWidth),view.height*r.height/(4*innerHeight)];
    };
    const fill=([x,y,w,h])=>{
      for(let row=Math.max(0,Math.floor(y));row<Math.min(85,y+h);row++)
        grid.fill(1,row*105+Math.max(0,Math.floor(x)),row*105+Math.min(105,Math.ceil(x+w)));
    };
    if(cat.naturalWidth){
      const bounds=box(cat);
      try{
        const ctx=surface(105,85).getContext('2d',{willReadFrequently:true});
        ctx.drawImage(cat,...bounds);
        const rgba=ctx.getImageData(0,0,105,85).data;
        for(let i=0;i<grid.length;i++)grid[i]=Number(rgba[i*4+3]>75);
      }catch{fill(bounds)}
    }
    fill(box(retry));
    api?.setHitMask?.(grid);
  }
  cat.onload=repairMask;
  cat.onerror=()=>{cat.hidden=true;repairMask()};
  cat.src=new URL('./pet/paper/repair.webp',import.meta.url).href;
  api?.notifyReady?.();
  requestAnimationFrame(repairMask);
  window.addEventListener('resize',repairMask);
  document.addEventListener('contextmenu',e=>{e.preventDefault();api?.openMenu?.()});
});
