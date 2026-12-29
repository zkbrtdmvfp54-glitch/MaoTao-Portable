import {watchGraphicsNotice} from './pet/RenderHealth.js';
import { balance, decorate, COATS, coatPortrait, companionCoatInfo } from './desk-ui.js';
import { bindDesk } from './console-desk.js';
import { canUseMug } from './wardrobe-catalog.js';
import { bindSnowOptions } from './console-snow.js';
import { KEY_SWITCH_PROFILES, SoundManager } from './audio/SoundManager.js';
import { CURSOR_STATES, drawCursorFrame, cursorOptions, applyLiveWebCursor, encodeCursorPack } from './cursor-pack.js';
import { MaoAuth } from './auth.js';
import { createCatStudio } from './cat-studio.js';
import { createKittenStudio } from './kitten/studio.js';
import { bindDownloads } from './download-library.js';

import { bindCursorSite } from './cursor-site.js';

const api = window.maotao;
let kittenStudio;
const $ = id => document.getElementById(id);
let downloads;
function bindCreator() {
  const dialog = $('creator-window');
  const frame = dialog.querySelector('iframe');
  let pendingWork;
  const key = 'maotao.applied.v1';
  const reset = $('creator-reset');
  const sync = () => {
    reset.hidden = !localStorage.getItem(key);
    desk.readApplied();
  };
  function sendToCreator(work) {
    if (!dialog.open || !frame.hasAttribute('src')) return;
    const {numpad,leftMouse,mugStyle,mugColor}=stateCache?.prefs||{};
    frame.contentWindow.postMessage({type:'maotao:desk',work,numpad:!!numpad,leftMouse:!!leftMouse,
      mugStyle:mugStyle||'auto',mugColor:mugColor||'auto'},location.origin==='null'?'*':location.origin);
  }
  frame.addEventListener('load',()=>sendToCreator(pendingWork));
  function openCreator(kind,work) {
    pendingWork=work;
    frame.src = '../../assets/pet/third-party/7paws/creator.html#' + kind;
    if (!dialog.open)dialog.showModal();
  }
  async function applyBoard({layout,leftMouse,mugColor,mugStyle}) {
    if (!['104','65'].includes(layout) || typeof leftMouse!=='boolean' ||
        !Object.hasOwn(window.MaoMugs,mugStyle) || !/^(auto|#[a-f0-9]{6})$/i.test(mugColor)) return;
    const fields={numpad:layout==='104',leftMouse,mugColor,mugStyle,showMug:true,keyboard:true};
    if(!canUseMug(stateCache,mugStyle)){
      delete fields.mugStyle;delete fields.mugColor;delete fields.showMug;
      api?.openWardrobe?.('mug:'+mugStyle);
    }
    if (stateCache?.prefs.keyboardNeon) fields.keyboardNeon=false;
    if (stateCache?.prefs.gamepadMode==='gamepad') fields.gamepadMode='keyboard';
    for (const [key,value] of Object.entries(fields)) {
      if (stateCache?.prefs[key]!==value) await setPref(key,value);
    }
    sync();
  }
  downloads=bindDownloads({
    auth:MaoAuth,
    edit(work) {
      if (dialog.open) sendToCreator(work);
      else openCreator(work.kind,work);
    },
    async apply(work) {
      const D=window.MaoDesign, coats=COATS.map(coat=>coat.id);
      const saved=JSON.parse(localStorage.getItem(key));
      const board=work.kind==='keyboard';
      const next=board ? D.withKeyboard(saved,work.data,coats) : window.MaoPlaza.merge(
        saved ? D.decode(saved,coats) : {...D.defaults(),nativeBoard:true}, work.data,'pet',coats);
      localStorage.setItem(key,JSON.stringify(D.encode(next)));
      if(board) await applyBoard(next);
      else sync();
    }
  });
  for (const b of document.querySelectorAll('[data-creator]')) {
    b.addEventListener('click', () => openCreator(b.dataset.creator));
  }
  MaoAuth.configure({
    create:kind=>openCreator(kind),load:work=>openCreator(work.kind,work),
    currentKind:()=>document.querySelector('.con-panel.active')?.dataset.panel==='keyboard'?'keyboard':'pet'
  });
  $('studio-publish').onclick=()=>MaoAuth.openPublish(catStudio.workForPlaza());
  $('desk-publish').onclick=()=>{
    const work=desk.workForPlaza();
    if(work)MaoAuth.openPublish(work);
    else openCreator('keyboard');
  };
  $('creator-close').onclick = () => dialog.close();
  reset.onclick = () => { localStorage.removeItem(key); sync(); };
  dialog.addEventListener('close', () => { pendingWork=null;frame.removeAttribute('src'); sync(); });
  window.addEventListener('message', async e => {
    if (e.source !== frame.contentWindow || e.origin !== location.origin || !dialog.open) return;
    if (e.data === 'maotao:close') { dialog.close(); return; }
    if (e.data?.type==='maotao:downloads') { downloads.open(e.data.kind); return; }
    if (e.data?.type!=='maotao:keyboardApplied') return;
    await applyBoard(e.data);
  });
  window.addEventListener('storage', e => { if (e.key === key) sync(); });
  sync();
}

const BROWSER_PREVIEW_PREFS = 'maotao-console-preview-prefs-v1';

function createBrowserPreviewState() {
  let prefs = {};
  try { prefs = JSON.parse(localStorage.getItem(BROWSER_PREVIEW_PREFS) || '{}') || {}; } catch {}
  const defaults = {
    coat: 'maotao', scale: 1, stickerOutline: true, keyboardMaterial: 'matte', furLength: 'auto',
    eyeColor: 'auto', eyeStyle: 'auto', eyeHighlight: 'sparkle', pawGloves: 'auto',
    showWhiskers: true, showMug: true, keyboardRgbMode: 'wave', personality: 'balanced',
    sleepMinutes: 5, sound: true, keySound: true, volume: 0.7, keySwitch: 'brown', mouseSound: 'crisp',
    keyBubbleStyle: 'classic', showNoteFab: true, easterEggsEnabled: true,
    gamepadMode: 'auto', gamepadStyle: 'cream', gamepadDeadzone: 0.15,
    idleFpsThrottle: true, autoEdgeSnap: true
  };
  return {
    prefs: { ...defaults, ...prefs },
    stats: { keys: 0, clicks: 0 },
    wardrobe: { fish: 0, keyProgress: 0 },
    pomodoro: { phase: 'idle', paused: false, remainingSec: 25 * 60, rounds: 0 }
  };
}


const pendingSliders = new Set();
const percentLabel = value => `${value}%`;
const pitchLabel = value => value === 0 ? '标准' : `${value > 0 ? '+' : ''}${value}%`;

let stateCache = api ? null : createBrowserPreviewState();
const desk = bindDesk({api,getState:()=>stateCache,setPref});
const renderSnowOptions = bindSnowOptions(setPref);
const audition = new SoundManager({ preloadHandover: false });
window.addEventListener('pagehide', () => {
  audition.stopKeys();
  audition.ctx?.close();
  audition.ctx = null;
  audition.output = null;
});

function listenToKey() {
  if (!audition.enabled || !audition.keyEnabled || !audition.volume) return;
  const selected = audition.keySwitch;
  Promise.resolve(audition.playKeyClick(0, 2, false, true)).then(ok => {
    if (!ok && selected === audition.keySwitch && audition.enabled && audition.keyEnabled && audition.volume) {
      $('key-listen').textContent = '本地音效暂时无法播放，请再点一次试听';
    }
  });
}
const catStudio = createCatStudio({
  api,
  getPrefs: () => stateCache?.prefs || {},
  setPref
});

function setPref(key, value) {
  stateCache ??= createBrowserPreviewState();
  stateCache.prefs[key] = value;
  render(stateCache);
  if (!api) {
    try { localStorage.setItem(BROWSER_PREVIEW_PREFS, JSON.stringify(stateCache.prefs)); } catch {}
    return Promise.resolve();
  }
  return Promise.resolve(api?.menuCommand?.({ type: 'set', key, value }))
    .then(() => api?.getMenuState?.())
    .then(s => { if (s) render(s); })
    .catch(() => {});
}

function renderSlider(id, value, format = percentLabel) {
  if (pendingSliders.has(id)) return;
  $(`${id}-slider`).value = String(value);
  $(`${id}-val`).textContent = format(value);
}

function bindSlider(id, pref, format = percentLabel) {
  const slider = $(`${id}-slider`);
  slider.addEventListener('input', () => {
    pendingSliders.add(id);
    $(`${id}-val`).textContent = format(slider.valueAsNumber);
  });
  slider.addEventListener('change', () => {
    pendingSliders.delete(id);
    setPref(pref, slider.valueAsNumber / 100);
  });
  slider.addEventListener('blur', () => {
    if (pendingSliders.delete(id)) render(stateCache);
  });
}

function fmtTime(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function switchTab(tab) {
  if (tab==='downloads-pet'||tab==='downloads-keyboard') {
    const kind=tab.slice(10);
    switchTab(kind==='pet'?'studio':'keyboard');
    downloads.open(kind);
    return;
  }
  if(tab==='creator-pet'||tab==='creator-keyboard'){
    document.querySelector('[data-creator="'+tab.slice(8)+'"]').click();
    return;
  }
  if(!Array.from(document.querySelectorAll('.con-panel')).some(el=>el.dataset.panel===tab))return;
  document.querySelectorAll('.con-nav-item').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });
  document.querySelectorAll('.con-panel').forEach(panel => {
    panel.classList.toggle('active', panel.dataset.panel === tab);
  });
  catStudio.setActive(tab === 'studio');
  desk.render();
  downloads?.wake();
  $('con-scroll').scrollTop = 0;
}

function buildCoatGrid() {
  const companion = $('sel-companion-coat');
  for (const coat of COATS) companion.add(new Option(coat.name, coat.id));
  companion.addEventListener('change', () => setPref('companionCoat', companion.value));
  const grid = $('coat-grid');
  grid.innerHTML = COATS.map(c =>
    `<button type="button" class="coat-pill" data-coat="${c.id}">` +
    `${coatPortrait(c)}<span>${c.name}</span></button>`
  ).join('');
  grid.querySelectorAll('.coat-pill').forEach(btn => {
    btn.addEventListener('click', () => setPref('coat', btn.dataset.coat));
  });
}

function render(state) {
  if (!state || !state.prefs) return;
  stateCache = state;
  const p = state.prefs;
  const stats = state.stats || { keys: 0, clicks: 0 };
  const w = state.wardrobe || { fish: 0, keyProgress: 0 };
  const pomo = state.pomodoro || { phase: 'idle', paused: false, remainingSec: (p.focusMinutes || 25) * 60, rounds: 0 };

  if (state.version) $('con-version').textContent = `v${state.version}`;
  $('stat-keys').textContent = Number(stats.keys || 0).toLocaleString();
  $('stat-clicks').textContent = Number(stats.clicks || 0).toLocaleString();
  const prog = (w.keyProgress || 0) % 100;
  $('stat-progress-text').textContent = `${prog}/100`;
  $('stat-progress-fill').style.width = `${Math.max(4, prog)}%`;
  balance($('stat-fish'),w.fish);

  // Coats
  document.querySelectorAll('#coat-grid .coat-pill').forEach(b => {
    b.classList.toggle('active', b.dataset.coat === p.coat);
  });

  // Scale
  const pct = Math.round(Number(p.scale || 1) * 100);
  renderSlider('scale', pct);
  document.querySelectorAll('#scale-ticks button').forEach(b => {
    b.classList.toggle('active', Math.abs(Number(b.dataset.scale) - Number(p.scale || 1)) < 0.04);
  });

  // Sticker outline & swatches & kb material
  $('chk-sticker-outline').checked = p.stickerOutline !== false;
  const oc = (p.stickerOutlineColor || '#EFE9DC').toUpperCase();
  document.querySelectorAll('#outline-swatches .swatch').forEach(b => {
    b.classList.toggle('active', b.dataset.color.toUpperCase() === oc);
  });
  document.querySelectorAll('#seg-kb-mat button').forEach(b => {
    b.classList.toggle('active', b.dataset.mat === (p.keyboardMaterial || 'matte'));
  });
  desk.render();

  // Face / fur
  document.querySelectorAll('#seg-fur button').forEach(b => b.classList.toggle('active', b.dataset.fur === (p.furLength || 'auto')));
  document.querySelectorAll('#seg-eye-color button').forEach(b => b.classList.toggle('active', b.dataset.eye === (p.eyeColor || 'auto')));
  document.querySelectorAll('#seg-eye-style button').forEach(b => b.classList.toggle('active', b.dataset.eyeStyle === (p.eyeStyle || 'auto')));
  document.querySelectorAll('#seg-eye-hi button').forEach(b => b.classList.toggle('active', b.dataset.hi === (p.eyeHighlight || 'sparkle')));
  document.querySelectorAll('#seg-gloves button').forEach(b => b.classList.toggle('active', b.dataset.glove === (p.pawGloves || 'auto')));
  $('chk-whiskers').checked = p.showWhiskers !== false;
  $('chk-mug').checked = p.showMug !== false;
  document.querySelectorAll('#seg-rgb-mode button').forEach(b => b.classList.toggle('active', b.dataset.rgb === (p.keyboardRgbMode || 'wave')));
  $('chk-companion-2').checked = Boolean(p.companionEnabled);
  const companion = companionCoatInfo(p.companionCoat);
  $('sel-companion-coat').value = companion.id;
  const portrait = 'wardrobe-assets/coat-' + companion.id + '.webp';
  if ($('companion-dot').getAttribute('src') !== portrait) $('companion-dot').src = portrait;

  catStudio.render(state);

  // Habit
  document.querySelectorAll('#seg-personality button').forEach(b => b.classList.toggle('active', b.dataset.p === (p.personality || 'balanced')));
  document.querySelectorAll('#seg-sleep button').forEach(b => b.classList.toggle('active', Number(b.dataset.sleep) === Number(p.sleepMinutes ?? 5)));

  // Focus
  $('con-pomo-phase').textContent = pomo.phase === 'focus' ? '专注中' : pomo.phase === 'break' ? '休息中' : '待机';
  $('con-pomo-clock').textContent = fmtTime(pomo.remainingSec);
  $('con-pomo-rounds').textContent = `今日完成 ${pomo.rounds || 0} 轮专注`;
  $('con-pomo-toggle').textContent = pomo.phase === 'idle' ? '开始专注' : pomo.paused ? '继续' : '暂停';
  $('focus-min-slider').value = String(p.focusMinutes || 25);
  $('focus-min-val').textContent = `${p.focusMinutes || 25} 分`;
  $('break-min-slider').value = String(p.breakMinutes || 5);
  $('break-min-val').textContent = `${p.breakMinutes || 5} 分`;

  // Affinity
  const totalActions = (stats.keys || 0) + (stats.clicks || 0);
  const lv = totalActions >= 10000 ? 'Lv.5 灵魂伴侣' : totalActions >= 3000 ? 'Lv.4 默契搭子' : totalActions >= 1000 ? 'Lv.3 贴心小猫' : totalActions >= 200 ? 'Lv.2 熟络伙伴' : 'Lv.1 初遇';
  $('affinity-badge').textContent = lv;

  // Sound
  $('chk-sound').checked = Boolean(p.sound);
  $('chk-keysound').checked = Boolean(p.keySound);
  const vol = Math.round(Number(p.volume ?? 0.7) * 100);
  renderSlider('vol', vol);
  audition.configure(p);
  const tone = KEY_SWITCH_PROFILES[audition.keySwitch];
  const tip = !p.sound ? '开启全局音效后试听' : !p.keySound ? '开启键盘音效后试听' : !vol ? '调高音量后试听' : '点击音色试听';
  $('key-listen').textContent = `${tone.name} · ${tone.description}`;
  $('key-tip').textContent = tip;
  document.querySelectorAll('[data-key-switch]').forEach(b => {
    const selected = b.dataset.keySwitch === audition.keySwitch;
    b.classList.toggle('active', selected);
    b.setAttribute('aria-pressed', String(selected));
    b.title = KEY_SWITCH_PROFILES[b.dataset.keySwitch].description + ' · ' + tip;
  });
  const pitchPct = Math.round(Number(p.keyPitch || 0) * 100);
  renderSlider('key-pitch', pitchPct, pitchLabel);
  document.querySelectorAll('[data-mouse-sound]').forEach(b => b.classList.toggle('active', b.dataset.mouseSound === (p.mouseSound || 'crisp')));
  $('chk-purr').checked = Boolean(p.purrSound);

  // Display
  $('chk-key-chips').checked = Boolean(p.showKeyChips);
  document.querySelectorAll('#seg-bubble button').forEach(b => b.classList.toggle('active', b.dataset.bubble === (p.keyBubbleStyle || 'classic')));
  $('chk-privacy').checked = Boolean(p.privacyMode);
  $('chk-note-fab').checked = p.showNoteFab !== false;
  $('chk-snow').checked = Boolean(p.snowEnabled);
  renderSnowOptions(p);
  for (const b of document.querySelectorAll('[data-snow-mode]')) {
    const active=b.dataset.snowMode===(p.snowMode||'screen');
    b.classList.toggle('active',active);
    b.setAttribute('aria-pressed',String(active));
  }
  $('snow-hint').textContent=p.snowMode==='local'?'跟随小猫移动，不覆盖其他区域':'覆盖小猫所在屏幕，可在积雪上滚雪球';
  $('chk-easter').checked = p.easterEggsEnabled !== false;
  $('chk-mirror-mouse').checked = Boolean(p.mirrorMouse);
  document.querySelectorAll('#seg-gp-mode button').forEach(b => b.classList.toggle('active', b.dataset.gpmode === (p.gamepadMode || 'auto')));
  document.querySelectorAll('#seg-gp-style button').forEach(b => b.classList.toggle('active', b.dataset.gpstyle === (p.gamepadStyle || 'cream')));
  const dzPct = Math.round(Number(p.gamepadDeadzone ?? 0.15) * 100);
  renderSlider('gp-dz', dzPct);

  // Window & Backup
  $('chk-top').checked = Boolean(p.top);
  $('chk-through').checked = Boolean(p.clickThrough);
  $('chk-fs-hide').checked = Boolean(p.fullscreenHide);
  $('chk-autostart').checked = Boolean(p.launchAtStartup);
  $('chk-render').checked = Boolean(p.lightRenderer);
  $('chk-knit').checked = p.knitAutoWear!==false;
  $('chk-powersave').checked = Boolean(p.powerSave);
  $('chk-idle-fps').checked = p.idleFpsThrottle !== false;
  $('chk-auto-edge-snap').checked = p.autoEdgeSnap !== false;

  // Cursor Studio state
  if ($('chk-cursor-enabled')) {
    $('chk-cursor-enabled').checked = Boolean(p.cursorEnabled);
    const {pack,linked}=cursorOptions(p);
    document.querySelectorAll('#seg-cur-pack button').forEach(b => {
      b.classList.toggle('active', b.dataset.curpack === pack);
      b.setAttribute('aria-pressed', String(b.dataset.curpack === pack));
    });
    kittenStudio?.configure(p);
    if(window.__TAURI__)showCursorStatus(state.cursorStatus);
    document.querySelectorAll('#seg-cur-link button').forEach(b => b.classList.toggle('active', String(linked) === b.dataset.curlink));
    document.querySelectorAll('#seg-cur-style button').forEach(b => b.classList.toggle('active', b.dataset.curstyle === (p.cursorStyle || 'mochi')));
    document.querySelectorAll('#seg-cur-size button').forEach(b => b.classList.toggle('active', Number(b.dataset.cursize) === Number(p.cursorSize || 48)));
    refreshCursorThumbs();
  }
}

function bindEvents() {
  // Nav tabs
  document.querySelectorAll('.con-nav-item').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // Eco shortcuts
  $('btn-top-fish').addEventListener('click', () => api?.openWardrobe?.());
  $('eco-wardrobe').addEventListener('click', () => api?.openWardrobe?.());
  $('eco-notes').addEventListener('click', () => api?.openNotes?.());
  $('btn-open-presets').addEventListener('click', () => api?.openWardrobe?.('presets'));

  // Admin banner
  $('btn-relaunch-admin').addEventListener('click', () => api?.relaunchAsAdmin?.());
  $('btn-dismiss-admin').addEventListener('click', () => { $('admin-banner').hidden = true; });
  api?.isElevated?.().then(elev => {
    if (elev === false) $('admin-banner').hidden = false;
  }).catch(() => {});

  // Action strip
  $('act-showcase').addEventListener('click', () => api?.menuCommand?.({ type: 'perform', value: 'spin' }));
  $('act-peek').addEventListener('click', () => api?.menuCommand?.({ type: 'edgePeekToggle' }));
  $('act-nap').addEventListener('click', () => api?.menuCommand?.({ type: 'perform', value: 'sleep' }));
  $('act-reset-pos').addEventListener('click', () => api?.menuCommand?.({ type: 'reset' }));

  // Scale
  bindSlider('scale', 'scale');
  document.querySelectorAll('#scale-ticks button').forEach(b => {
    b.addEventListener('click', () => setPref('scale', Number(b.dataset.scale)));
  });

  // Outline & kb material
  $('chk-sticker-outline').addEventListener('change', e => setPref('stickerOutline', e.target.checked));
  document.querySelectorAll('#outline-swatches .swatch').forEach(b => {
    b.addEventListener('click', () => {
      setPref('stickerOutline', true);
      setPref('stickerOutlineColor', b.dataset.color);
    });
  });
  document.querySelectorAll('#seg-kb-mat button').forEach(b => {
    b.addEventListener('click', () => setPref('keyboardMaterial', b.dataset.mat));
  });
  // Face / fur
  document.querySelectorAll('#seg-fur button').forEach(b => b.addEventListener('click', () => setPref('furLength', b.dataset.fur)));
  document.querySelectorAll('#seg-eye-color button').forEach(b => b.addEventListener('click', () => setPref('eyeColor', b.dataset.eye)));
  document.querySelectorAll('#seg-eye-style button').forEach(b => b.addEventListener('click', () => setPref('eyeStyle', b.dataset.eyeStyle)));
  document.querySelectorAll('#seg-eye-hi button').forEach(b => b.addEventListener('click', () => setPref('eyeHighlight', b.dataset.hi)));
  document.querySelectorAll('#seg-gloves button').forEach(b => b.addEventListener('click', () => setPref('pawGloves', b.dataset.glove)));
  $('chk-whiskers').addEventListener('change', e => setPref('showWhiskers', e.target.checked));
  $('chk-mug').addEventListener('change', e => setPref('showMug', e.target.checked));
  $('chk-companion-2').addEventListener('change', e => setPref('companionEnabled', e.target.checked));

  catStudio.bindEvents();

  // Habit & demos
  document.querySelectorAll('#seg-personality button').forEach(b => b.addEventListener('click', () => setPref('personality', b.dataset.p)));
  document.querySelectorAll('#seg-sleep button').forEach(b => b.addEventListener('click', () => setPref('sleepMinutes', Number(b.dataset.sleep))));
  document.querySelectorAll('[data-demo]').forEach(b => {
    b.addEventListener('click', () => api?.menuCommand?.({ type: 'perform', value: b.dataset.demo }));
  });

  // Focus
  $('con-pomo-toggle').addEventListener('click', () => {
    const phase = stateCache?.pomodoro?.phase || 'idle';
    api?.menuCommand?.({ type: phase === 'idle' ? 'focusStart' : 'focusPause' });
  });
  $('con-pomo-skip').addEventListener('click', () => api?.menuCommand?.({ type: 'focusSkip' }));
  $('con-pomo-reset').addEventListener('click', () => api?.menuCommand?.({ type: 'focusReset' }));
  $('focus-min-slider').addEventListener('change', e => setPref('focusMinutes', Number(e.target.value)));
  $('break-min-slider').addEventListener('change', e => setPref('breakMinutes', Number(e.target.value)));

  // Sound
  $('chk-sound').addEventListener('change', e => setPref('sound', e.target.checked));
  $('chk-keysound').addEventListener('change', e => setPref('keySound', e.target.checked));
  bindSlider('vol', 'volume');
  document.querySelectorAll('[data-key-switch]').forEach(b => b.addEventListener('click', () => {
    if (stateCache?.prefs.keySwitch !== b.dataset.keySwitch) setPref('keySwitch', b.dataset.keySwitch);
    listenToKey();
  }));
  bindSlider('key-pitch', 'keyPitch', pitchLabel);
  $('key-pitch-slider').addEventListener('change', listenToKey);
  document.querySelectorAll('[data-mouse-sound]').forEach(b => b.addEventListener('click', () => setPref('mouseSound', b.dataset.mouseSound)));
  $('chk-purr').addEventListener('change', e => setPref('purrSound', e.target.checked));

  // Display
  $('chk-key-chips').addEventListener('change', e => setPref('showKeyChips', e.target.checked));
  const XMAS_BUBBLE_DEADLINE = new Date('2026-12-31T23:59:59').getTime();
  document.querySelectorAll('#seg-bubble button').forEach(b => b.addEventListener('click', () => {
    const style = b.dataset.bubble;
    if (style === 'xmas') {
      let redeemed = false;
      try { redeemed = localStorage.getItem('maotao.xmasBubbleRedeemed') === '1'; } catch {}
      if (!redeemed && stateCache?.prefs?.keyBubbleStyle !== 'xmas' && Date.now() > XMAS_BUBBLE_DEADLINE) {
        alert('🎄 「圣诞暖铃气泡」限时兑换已于 2026.12.31 截止（已兑换用户永久保留）');
        return;
      }
      try { localStorage.setItem('maotao.xmasBubbleRedeemed', '1'); } catch {}
    }
    setPref('keyBubbleStyle', style);
  }));
  $('chk-privacy').addEventListener('change', e => setPref('privacyMode', e.target.checked));
  $('chk-note-fab').addEventListener('change', e => setPref('showNoteFab', e.target.checked));
  $('chk-snow').addEventListener('change', e => setPref('snowEnabled', e.target.checked));
  for(const b of document.querySelectorAll('[data-snow-mode]')){
    b.onclick=()=>setPref('snowMode',b.dataset.snowMode);
  }
  $('chk-easter').addEventListener('change', e => setPref('easterEggsEnabled', e.target.checked));
  $('chk-mirror-mouse').addEventListener('change', e => setPref('mirrorMouse', e.target.checked));
  document.querySelectorAll('#seg-gp-mode button').forEach(b => b.addEventListener('click', () => setPref('gamepadMode', b.dataset.gpmode)));
  document.querySelectorAll('#seg-gp-style button').forEach(b => b.addEventListener('click', () => setPref('gamepadStyle', b.dataset.gpstyle)));
  bindSlider('gp-dz', 'gamepadDeadzone');

  // Interactive Hotkey Recorder
  const HK_KEY = 'maotao_hotkeys_ui_v1';
  const HK_DEFAULTS = { top: 'Alt+Shift+T', through: 'Alt+Shift+L', privacy: 'Alt+Shift+P', mute: 'Alt+Shift+M', toggle: 'Alt+Shift+K', peek: 'Alt+Shift+D' };
  const loadHk = () => { try { return { ...HK_DEFAULTS, ...JSON.parse(localStorage.getItem(HK_KEY) || '{}') }; } catch { return { ...HK_DEFAULTS }; } };
  const renderHk = () => {
    const map = loadHk();
    document.querySelectorAll('[data-hk-rec]').forEach(btn => {
      const k = btn.dataset.hkRec;
      btn.textContent = map[k] || '未设置';
      btn.classList.remove('recording');
    });
  };
  let recordingKey = null;
  document.querySelectorAll('[data-hk-rec]').forEach(btn => {
    btn.addEventListener('click', () => {
      renderHk();
      recordingKey = btn.dataset.hkRec;
      btn.classList.add('recording');
      btn.textContent = '请按组合键…';
    });
  });
  document.querySelectorAll('[data-hk-clr]').forEach(btn => {
    btn.addEventListener('click', () => {
      const map = loadHk();
      map[btn.dataset.hkClr] = '';
      localStorage.setItem(HK_KEY, JSON.stringify(map));
      renderHk();
    });
  });
  $('btn-hk-reset').addEventListener('click', () => {
    localStorage.setItem(HK_KEY, JSON.stringify(HK_DEFAULTS));
    renderHk();
  });
  window.addEventListener('keydown', e => {
    if (!recordingKey || document.querySelector('dialog[open]') || e.target.closest?.('input,textarea,select')) return;
    if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) return;
    e.preventDefault();
    const parts = [];
    if (e.ctrlKey) parts.push('Ctrl');
    if (e.altKey) parts.push('Alt');
    if (e.shiftKey) parts.push('Shift');
    parts.push(e.key.length === 1 ? e.key.toUpperCase() : e.key);
    const map = loadHk();
    map[recordingKey] = parts.join('+');
    localStorage.setItem(HK_KEY, JSON.stringify(map));
    recordingKey = null;
    renderHk();
  });
  renderHk();

  // Custom Dialogue Pack Editor
  const DLG_KEY = 'maotao_custom_dialogues_v1';
  const loadDlg = () => { try { return JSON.parse(localStorage.getItem(DLG_KEY) || '{}'); } catch { return {}; } };
  const renderDlg = () => {
    const scene = $('dlg-scene').value;
    const list = loadDlg()[scene] || [];
    const box = $('dlg-list');
    if (!list.length) {
      box.innerHTML = '<span class="muted">当前场景使用默认台词，可添加最多 5 句自定义台词。</span>';
      return;
    }
    box.innerHTML = list.map((txt, idx) =>
      `<span class="dlg-chip">${txt.replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]))}<button type="button" data-dlg-del="${idx}">×</button></span>`
    ).join('');
    box.querySelectorAll('[data-dlg-del]').forEach(b => b.addEventListener('click', () => {
      const all = loadDlg();
      all[scene] = (all[scene] || []).filter((_, i) => i !== Number(b.dataset.dlgDel));
      localStorage.setItem(DLG_KEY, JSON.stringify(all));
      renderDlg();
    }));
  };
  $('dlg-scene').addEventListener('change', renderDlg);
  $('btn-dlg-add').addEventListener('click', () => {
    const txt = ($('dlg-input').value || '').trim().slice(0, 20);
    if (!txt) return;
    const scene = $('dlg-scene').value;
    const all = loadDlg();
    const arr = Array.isArray(all[scene]) ? all[scene] : [];
    if (arr.length < 5) arr.push(txt);
    all[scene] = arr;
    localStorage.setItem(DLG_KEY, JSON.stringify(all));
    $('dlg-input').value = '';
    renderDlg();
  });
  renderDlg();

  // Window & Backup
  $('chk-top').addEventListener('change', e => setPref('top', e.target.checked));
  $('chk-through').addEventListener('change', e => setPref('clickThrough', e.target.checked));
  $('chk-fs-hide').addEventListener('change', e => setPref('fullscreenHide', e.target.checked));
  $('chk-autostart').addEventListener('change', e => api?.setAutostart?.(e.target.checked));
  watchGraphicsNotice($('render-note'));
  $('chk-render').addEventListener('change', e => setPref('lightRenderer', e.target.checked));
  $('chk-knit').addEventListener('change', e => setPref('knitAutoWear',e.target.checked));
  $('chk-powersave').addEventListener('change', e => setPref('powerSave', e.target.checked));
  $('chk-idle-fps').addEventListener('change', e => setPref('idleFpsThrottle', e.target.checked));
  $('chk-auto-edge-snap').addEventListener('change', e => setPref('autoEdgeSnap', e.target.checked));
  initCursorStudio();

  const setStatus = msg => { $('backup-status').textContent = msg; };
  $('btn-undo-prefs').addEventListener('click', async () => {
    const ok = await api?.undoPreferences?.();
    setStatus(ok ? '已撤销上一步修改' : '没有可撤销的历史记录');
  });
  $('btn-reset-all-prefs').addEventListener('click', async () => {
    await api?.resetAllPreferences?.();
    setStatus('已恢复全部默认设置');
  });
  $('btn-export-backup').addEventListener('click', async () => {
    try {
      const json = await api?.exportBackup?.();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `maotao-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setStatus('已导出本地 JSON 备份文件');
    } catch (err) {
      setStatus(`导出失败: ${err}`);
    }
  });
  $('btn-import-backup').addEventListener('click', () => $('import-backup-file').click());
  $('import-backup-file').addEventListener('change', async e => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const raw = await file.text();
      await api?.importBackup?.(raw);
      setStatus('备份导入成功，设置已恢复');
    } catch (err) {
      setStatus(`导入失败: ${err}`);
    }
    e.target.value = '';
  });
}

let activeCursorId = 'pointer';
let showHotspot = false;
let cursorFrameIdx = 0;

const getCursorOpts = () => cursorOptions(stateCache?.prefs);
let thumbKey,previewCursorOptions;

function refreshCursorThumbs(opts=getCursorOpts()) {
  const key = JSON.stringify(opts);
  if(thumbKey === key)return;
  thumbKey = key;
  previewCursorOptions=opts;
  const preview=$('cur-preview-canvas')?.getContext('2d');
  if(preview)drawCursorFrame(preview,activeCursorId,cursorFrameIdx,8,opts);
  document.querySelectorAll('#cur-grid15 .cur-cell canvas').forEach(cv => {
    const ctx = cv.getContext('2d');
    if (ctx) drawCursorFrame(ctx, cv.dataset.state, 0, 8, opts);
  });
}

function showCursorStatus(status){
  const p=stateCache?.prefs;
  if(!p)return;
  const pack=cursorOptions(p).pack,follow=pack==='follow';
  const hint=$('cursor-summary'),msg=$('cursor-status');
  const isolated=status==='isolated',failed=status==='failed';
  const pending=status!==pack;
  const text=isolated?'隔离测试 · 仅预览，未替换 Windows 指针':
    status==='unsupported'?'当前系统仅支持窗口内预览':
    !p.cursorEnabled?'下方可预览，打开开关后在桌面生效':
    p.privacyMode||p.standbyMode?'隐私或待机期间暂停，回到桌面后恢复':
    failed?'系统指针切换失败，请关闭开关再试一次':
    pending?'正在应用系统指针…':
    follow?'桌面箭头已变为圆点，文字区保留 I 形光标':'经典小猫已应用，退出时自动还原';
  if(hint)hint.textContent=text;
  if(msg){
    msg.setAttribute('role','status');
    msg.style.color=isolated||failed?'#a54d2d':'';
    msg.textContent=isolated?'请打开「Windows本地体验」里的毛桃桌宠，体验桌面圆点。':
      failed?'Windows 没有确认指针切换。':
      p.cursorEnabled&&follow&&status==='follow'?'移动鼠标画一圈，试试让小猫转晕。':'';
  }
}

async function applySystemOrWebCursor(enabled) {
  const opts = getCursorOpts();
  const follow=opts.pack==='follow';
  applyLiveWebCursor(enabled&&!follow, opts);
  const stEl = $('cursor-status');
  // The main window owns system changes, even with the settings panel closed.
  if(window.__TAURI__){
    showCursorStatus(stateCache?.cursorStatus);
    return;
  }
  if (follow || !enabled) {
    try { await api?.restoreCursorPack?.(); } catch {}
    if(enabled&&follow){
      if(stEl)stEl.textContent=window.__TAURI__?'已开启随行小猫，点击位置以系统指针为准':'当前窗口可以预览，桌面跟随需在毛桃桌面客户端开启';
      return;
    }
    if (stEl) stEl.textContent = '已恢复系统默认指针';
    return;
  }
  if (api?.applyCursorPack) {
    try {
      const pack = encodeCursorPack(opts);
      const count = await api.applyCursorPack(pack);
      if (stEl) stEl.textContent = count ? `已应用 ${count} 态 Windows 全局动态指针（退出自动还原）` : '已在当前窗口启用动态小猫指针预览';
    } catch (err) {
      if (stEl) stEl.textContent = `预览已生效（系统指针需桌面客户端：${err}）`;
    }
  } else if (stEl) {
    stEl.textContent = '已开启软萌动态小猫指针（桌面安装包内自动生效全局系统指针）';
  }
}

function initCursorStudio() {
  const grid = $('cur-grid15');
  if (!grid) return;
  kittenStudio=createKittenStudio({
    setPref,switchTab,
    setColor:code=>changeCursor('cursorColor',code),
    previewClassic:code=>refreshCursorThumbs({...getCursorOpts(),color:code})
  });
  grid.innerHTML = CURSOR_STATES.map(s =>
    `<button type="button" class="cur-cell${s.id === activeCursorId ? ' active' : ''}" data-state="${s.id}">` +
    `<canvas width="64" height="64" data-state="${s.id}"></canvas><span>${s.name}</span></button>`
  ).join('');
  grid.querySelectorAll('.cur-cell').forEach(btn => {
    btn.addEventListener('click', () => {
      activeCursorId = btn.dataset.state;
      grid.querySelectorAll('.cur-cell').forEach(b => b.classList.toggle('active', b === btn));
      const def = CURSOR_STATES.find(x => x.id === activeCursorId);
      if (def) $('cur-preview-sub').textContent = def.sub;
    });
  });

  document.querySelectorAll('#cur-bg-bar [data-bg]').forEach(btn => {
    btn.addEventListener('click', () => {
      const box = $('cur-preview-box');
      box.className = `cur-preview-box ${btn.dataset.bg}`;
      document.querySelectorAll('#cur-bg-bar [data-bg]').forEach(b => b.classList.toggle('active', b === btn));
    });
  });
  $('btn-cur-hotspot')?.addEventListener('click', () => {
    showHotspot = !showHotspot;
    $('btn-cur-hotspot').classList.toggle('active', showHotspot);
    $('cur-hotspot').hidden = !showHotspot;
  });

  $('chk-cursor-enabled')?.addEventListener('change', e => {
    if (stateCache?.prefs) stateCache.prefs.cursorEnabled = e.target.checked;
    setPref('cursorEnabled', e.target.checked);
    applySystemOrWebCursor(e.target.checked);
  });
  function changeCursor(key, val) {
    $('cursor-status').textContent='';
    setPref(key, val);
    if (stateCache?.prefs?.cursorEnabled) applySystemOrWebCursor(true);
  }
  for (const b of document.querySelectorAll('#seg-cur-pack button'))
    b.onclick = () => changeCursor('cursorPack', b.dataset.curpack);
  for (const b of document.querySelectorAll('#seg-cur-link button'))
    b.onclick = () => changeCursor('cursorLinkCoat', b.dataset.curlink==='true');
  for (const b of document.querySelectorAll('#seg-cur-style button'))
    b.onclick = () => changeCursor('cursorStyle', b.dataset.curstyle);
  for (const b of document.querySelectorAll('#seg-cur-size button'))
    b.onclick = () => changeCursor('cursorSize', Number(b.dataset.cursize));

  refreshCursorThumbs();
  const prevCv = $('cur-preview-canvas');
  const prevCtx = prevCv?.getContext('2d');
  setInterval(() => {
    if (document.hidden || !prevCv?.getClientRects().length) return;
    cursorFrameIdx = (cursorFrameIdx + 1) % 8;
    const def = CURSOR_STATES.find(x => x.id === activeCursorId) || CURSOR_STATES[0];
    if (prevCtx) drawCursorFrame(prevCtx, def.id, cursorFrameIdx, 8, previewCursorOptions||getCursorOpts());
    const hs = $('cur-hotspot');
    if (hs && showHotspot) {
      hs.style.left = `${12 + def.hx * 112}px`;
      hs.style.top = `${12 + def.hy * 112}px`;
    }
  }, 130);
}

decorate();
bindCursorSite($('btn-cursor-site'),api);
bindCreator();
buildCoatGrid();
for (const input of document.querySelectorAll('.switch input:not([aria-label])')) {
  const label=input.closest('.row-toggle')?.querySelector('strong')?.textContent;
  if(label)input.setAttribute('aria-label',label);
}
bindEvents();
const initialTab = new URLSearchParams(location.search).get('tab');
if (initialTab) switchTab(initialTab);
api?.onConsoleTab?.(tab => { if (tab) switchTab(tab); });
if (api) api.getMenuState?.().then(render).catch(() => {});
else render(stateCache);
api?.onMenuState?.(render);
api?.onCursorStatus?.(status=>{
  if(stateCache)stateCache.cursorStatus=status;
  showCursorStatus(status);
});
