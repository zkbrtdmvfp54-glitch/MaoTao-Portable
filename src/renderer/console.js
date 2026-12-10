import { CURSOR_STATES, drawCursorFrame, buildAniBytes, applyLiveWebCursor } from './cursor-pack.js';

const api = window.maotao;
const $ = id => document.getElementById(id);

const COATS = [
  { id: 'maotao', name: '毛桃', color: '#f3b778' },
  { id: 'silvertabby', name: '银虎斑', color: '#a8b0b8' },
  { id: 'solidblack', name: '液态黑猫', color: '#1f1f23' },
  { id: 'black', name: '奶牛猫', color: '#33363c' },
  { id: 'orange', name: '橘猫', color: '#e89d4c' },
  { id: 'bluegrey', name: '英短蓝猫', color: '#7a8796' },
  { id: 'white', name: '小白猫', color: '#f8f6f0' },
  { id: 'calico', name: '三花猫', color: '#e69b5c' },
  { id: 'siamese', name: '暹罗猫', color: '#d8c5ae' },
  { id: 'ragdoll', name: '布偶猫', color: '#ede7dc' },
  { id: 'devon', name: '德文卷毛', color: '#c4b8a6' },
  { id: 'lihua', name: '狸花猫', color: '#8f7d65' },
  { id: 'goldenshaded', name: '金渐层', color: '#deb068' },
  { id: 'silvershaded', name: '银渐层', color: '#cfd4d9' },
  { id: 'mainecoon', name: '缅因猫', color: '#9c7e63' },
  { id: 'custom', name: '我的捏猫', color: '#f2a7b8' }
];

let stateCache = null;

function setPref(key, value) {
  if (stateCache?.prefs) {
    stateCache.prefs[key] = value;
    render(stateCache);
  }
  Promise.resolve(api?.menuCommand?.({ type: 'set', key, value }))
    .then(() => api?.getMenuState?.())
    .then(s => { if (s) render(s); })
    .catch(() => {});
}

function fmtTime(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function switchTab(tab) {
  document.querySelectorAll('.con-nav-item').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });
  document.querySelectorAll('.con-panel').forEach(panel => {
    panel.classList.toggle('active', panel.dataset.panel === tab);
  });
  $('con-scroll').scrollTop = 0;
}

function buildCoatGrid() {
  const grid = $('coat-grid');
  grid.innerHTML = COATS.map(c =>
    `<button type="button" class="coat-pill" data-coat="${c.id}">` +
    `<i style="background:${c.color}"></i><span>${c.name}</span></button>`
  ).join('');
  grid.querySelectorAll('.coat-pill').forEach(btn => {
    btn.addEventListener('click', () => setPref('coat', btn.dataset.coat));
  });
}

function syncCustomCatFromUI() {
  const cur = stateCache?.prefs?.customCat || {};
  const next = {
    ...cur,
    fur: $('cc-fur').value,
    patternColor: $('cc-pat').value,
    chestColor: $('cc-chest').value,
    eyeLeft: $('cc-eyeL').value,
    eyeRight: $('cc-eyeR').value,
    blushColor: $('cc-blush').value,
    tabby: $('cc-tabby').checked,
    calicoPatches: $('cc-calico').checked,
    whiteSocks: $('cc-socks').checked,
    tuxedo: $('cc-tuxedo').checked,
    longHair: $('cc-longhair').checked,
    earTufts: $('cc-eartufts').checked,
    blushEnabled: $('cc-blush-on').checked
  };
  setPref('customCat', next);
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
  $('stat-fish').textContent = String(w.fish ?? 0);

  // Coats
  document.querySelectorAll('#coat-grid .coat-pill').forEach(b => {
    b.classList.toggle('active', b.dataset.coat === p.coat);
  });

  // Scale
  const pct = Math.round(Number(p.scale || 1) * 100);
  $('scale-slider').value = String(pct);
  $('scale-val').textContent = `${pct}%`;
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

  // Face / fur
  document.querySelectorAll('#seg-fur button').forEach(b => b.classList.toggle('active', b.dataset.fur === (p.furLength || 'auto')));
  document.querySelectorAll('#seg-eye-color button').forEach(b => b.classList.toggle('active', b.dataset.eye === (p.eyeColor || 'auto')));
  document.querySelectorAll('#seg-eye-style button').forEach(b => b.classList.toggle('active', b.dataset.eyeStyle === (p.eyeStyle || 'auto')));
  document.querySelectorAll('#seg-eye-hi button').forEach(b => b.classList.toggle('active', b.dataset.hi === (p.eyeHighlight || 'sparkle')));
  document.querySelectorAll('#seg-gloves button').forEach(b => b.classList.toggle('active', b.dataset.glove === (p.pawGloves || 'auto')));
  $('chk-whiskers').checked = p.showWhiskers !== false;
  $('chk-mug').checked = p.showMug !== false;
  $('chk-neon').checked = Boolean(p.keyboardNeon);
  document.querySelectorAll('#seg-rgb-mode button').forEach(b => b.classList.toggle('active', b.dataset.rgb === (p.keyboardRgbMode || 'wave')));
  $('chk-companion-2').checked = Boolean(p.companionEnabled);

  // Studio custom cat
  const cc = p.customCat || {};
  if (cc.fur) $('cc-fur').value = cc.fur;
  if (cc.patternColor) $('cc-pat').value = cc.patternColor;
  if (cc.chestColor) $('cc-chest').value = cc.chestColor;
  if (cc.eyeLeft) $('cc-eyeL').value = cc.eyeLeft;
  if (cc.eyeRight) $('cc-eyeR').value = cc.eyeRight;
  if (cc.blushColor) $('cc-blush').value = cc.blushColor;
  $('cc-tabby').checked = Boolean(cc.tabby);
  $('cc-calico').checked = Boolean(cc.calicoPatches);
  $('cc-socks').checked = Boolean(cc.whiteSocks);
  $('cc-tuxedo').checked = Boolean(cc.tuxedo);
  $('cc-longhair').checked = Boolean(cc.longHair);
  $('cc-eartufts').checked = Boolean(cc.earTufts);
  $('cc-blush-on').checked = cc.blushEnabled !== false;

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
  $('vol-slider').value = String(vol);
  $('vol-val').textContent = `${vol}%`;
  document.querySelectorAll('[data-key-switch]').forEach(b => b.classList.toggle('active', b.dataset.keySwitch === (p.keySwitch || 'brown')));
  const pitchPct = Math.round(Number(p.keyPitch || 0) * 100);
  $('key-pitch-slider').value = String(pitchPct);
  $('key-pitch-val').textContent = pitchPct === 0 ? '标准' : (pitchPct > 0 ? `+${pitchPct}%` : `${pitchPct}%`);
  document.querySelectorAll('[data-mouse-sound]').forEach(b => b.classList.toggle('active', b.dataset.mouseSound === (p.mouseSound || 'crisp')));
  $('chk-purr').checked = Boolean(p.purrSound);

  // Display
  $('chk-key-chips').checked = Boolean(p.showKeyChips);
  document.querySelectorAll('#seg-bubble button').forEach(b => b.classList.toggle('active', b.dataset.bubble === (p.keyBubbleStyle || 'classic')));
  $('chk-privacy').checked = Boolean(p.privacyMode);
  $('chk-note-fab').checked = p.showNoteFab !== false;
  $('chk-snow').checked = Boolean(p.snowEnabled);
  $('chk-easter').checked = p.easterEggsEnabled !== false;
  $('chk-mirror-mouse').checked = Boolean(p.mirrorMouse);
  document.querySelectorAll('#seg-gp-mode button').forEach(b => b.classList.toggle('active', b.dataset.gpmode === (p.gamepadMode || 'auto')));
  document.querySelectorAll('#seg-gp-style button').forEach(b => b.classList.toggle('active', b.dataset.gpstyle === (p.gamepadStyle || 'cream')));
  const dzPct = Math.round(Number(p.gamepadDeadzone ?? 0.15) * 100);
  $('gp-dz-slider').value = String(dzPct);
  $('gp-dz-val').textContent = `${dzPct}%`;

  // Window & Backup
  $('chk-top').checked = Boolean(p.top);
  $('chk-through').checked = Boolean(p.clickThrough);
  $('chk-fs-hide').checked = Boolean(p.fullscreenHide);
  $('chk-autostart').checked = Boolean(p.launchAtStartup);
  $('chk-powersave').checked = Boolean(p.powerSave);
  $('chk-idle-fps').checked = p.idleFpsThrottle !== false;
  $('chk-auto-edge-snap').checked = p.autoEdgeSnap !== false;

  // Cursor Studio state
  if ($('chk-cursor-enabled')) {
    $('chk-cursor-enabled').checked = Boolean(p.cursorEnabled);
    document.querySelectorAll('#seg-cur-link button').forEach(b => b.classList.toggle('active', String(p.cursorLinkCoat !== false) === b.dataset.curlink));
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
  $('eco-studio').addEventListener('click', () => switchTab('studio'));
  $('eco-notes').addEventListener('click', () => api?.openNotes?.());
  $('btn-open-presets').addEventListener('click', () => api?.openWardrobe?.());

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
  $('scale-slider').addEventListener('input', e => {
    const v = Number(e.target.value) / 100;
    $('scale-val').textContent = `${e.target.value}%`;
    setPref('scale', v);
  });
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
  $('chk-neon').addEventListener('change', e => setPref('keyboardNeon', e.target.checked));
  document.querySelectorAll('#seg-rgb-mode button').forEach(b => b.addEventListener('click', () => {
    setPref('keyboardNeon', true);
    setPref('keyboardRgbMode', b.dataset.rgb);
  }));
  $('chk-companion-2').addEventListener('change', e => setPref('companionEnabled', e.target.checked));

  // Studio
  ['cc-fur', 'cc-pat', 'cc-chest', 'cc-eyeL', 'cc-eyeR', 'cc-blush', 'cc-tabby', 'cc-calico', 'cc-socks', 'cc-tuxedo', 'cc-longhair', 'cc-eartufts', 'cc-blush-on'].forEach(id => {
    $(id).addEventListener('change', syncCustomCatFromUI);
  });
  $('btn-use-custom').addEventListener('click', () => {
    syncCustomCatFromUI();
    setPref('coat', 'custom');
  });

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
  $('vol-slider').addEventListener('input', e => {
    $('vol-val').textContent = `${e.target.value}%`;
    setPref('volume', Number(e.target.value) / 100);
  });
  document.querySelectorAll('[data-key-switch]').forEach(b => b.addEventListener('click', () => setPref('keySwitch', b.dataset.keySwitch)));
  $('key-pitch-slider').addEventListener('input', e => {
    const v = Number(e.target.value);
    $('key-pitch-val').textContent = v === 0 ? '标准' : (v > 0 ? `+${v}%` : `${v}%`);
    setPref('keyPitch', v / 100);
  });
  document.querySelectorAll('[data-mouse-sound]').forEach(b => b.addEventListener('click', () => setPref('mouseSound', b.dataset.mouseSound)));
  $('chk-purr').addEventListener('change', e => setPref('purrSound', e.target.checked));

  // Display
  $('chk-key-chips').addEventListener('change', e => setPref('showKeyChips', e.target.checked));
  document.querySelectorAll('#seg-bubble button').forEach(b => b.addEventListener('click', () => setPref('keyBubbleStyle', b.dataset.bubble)));
  $('chk-privacy').addEventListener('change', e => setPref('privacyMode', e.target.checked));
  $('chk-note-fab').addEventListener('change', e => setPref('showNoteFab', e.target.checked));
  $('chk-snow').addEventListener('change', e => setPref('snowEnabled', e.target.checked));
  $('chk-easter').addEventListener('change', e => setPref('easterEggsEnabled', e.target.checked));
  $('chk-mirror-mouse').addEventListener('change', e => setPref('mirrorMouse', e.target.checked));
  document.querySelectorAll('#seg-gp-mode button').forEach(b => b.addEventListener('click', () => setPref('gamepadMode', b.dataset.gpmode)));
  document.querySelectorAll('#seg-gp-style button').forEach(b => b.addEventListener('click', () => setPref('gamepadStyle', b.dataset.gpstyle)));
  $('gp-dz-slider').addEventListener('input', e => {
    $('gp-dz-val').textContent = `${e.target.value}%`;
    setPref('gamepadDeadzone', Number(e.target.value) / 100);
  });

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
    if (!recordingKey) return;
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

function getCursorOpts() {
  const p = stateCache?.prefs || {};
  return {
    coat: p.cursorLinkCoat === false ? 'solidblack' : (p.coat || 'solidblack'),
    style: p.cursorStyle || 'mochi',
    size: Number(p.cursorSize || 48)
  };
}

function refreshCursorThumbs() {
  const opts = getCursorOpts();
  document.querySelectorAll('#cur-grid15 .cur-cell canvas').forEach(cv => {
    const ctx = cv.getContext('2d');
    if (ctx) drawCursorFrame(ctx, cv.dataset.state, 0, 8, opts);
  });
}

async function applySystemOrWebCursor(enabled) {
  const opts = getCursorOpts();
  applyLiveWebCursor(enabled, opts);
  const stEl = $('cursor-status');
  if (!enabled) {
    try { await api?.restoreCursorPack?.(); } catch {}
    if (stEl) stEl.textContent = '已恢复系统默认指针';
    return;
  }
  if (api?.applyCursorPack) {
    try {
      const pack = {};
      for (const def of CURSOR_STATES) {
        pack[def.ocr] = Array.from(buildAniBytes(def, opts));
      }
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
  document.querySelectorAll('#seg-cur-link button').forEach(b => b.addEventListener('click', () => {
    const val = b.dataset.curlink === 'true';
    if (stateCache?.prefs) stateCache.prefs.cursorLinkCoat = val;
    document.querySelectorAll('#seg-cur-link button').forEach(x => x.classList.toggle('active', x === b));
    setPref('cursorLinkCoat', val);
    refreshCursorThumbs();
    if (stateCache?.prefs?.cursorEnabled) applySystemOrWebCursor(true);
  }));
  document.querySelectorAll('#seg-cur-style button').forEach(b => b.addEventListener('click', () => {
    const val = b.dataset.curstyle;
    if (stateCache?.prefs) stateCache.prefs.cursorStyle = val;
    document.querySelectorAll('#seg-cur-style button').forEach(x => x.classList.toggle('active', x === b));
    setPref('cursorStyle', val);
    refreshCursorThumbs();
    if (stateCache?.prefs?.cursorEnabled) applySystemOrWebCursor(true);
  }));
  document.querySelectorAll('#seg-cur-size button').forEach(b => b.addEventListener('click', () => {
    const val = Number(b.dataset.cursize);
    if (stateCache?.prefs) stateCache.prefs.cursorSize = val;
    document.querySelectorAll('#seg-cur-size button').forEach(x => x.classList.toggle('active', x === b));
    setPref('cursorSize', val);
    refreshCursorThumbs();
    if (stateCache?.prefs?.cursorEnabled) applySystemOrWebCursor(true);
  }));

  refreshCursorThumbs();
  const prevCv = $('cur-preview-canvas');
  const prevCtx = prevCv?.getContext('2d');
  setInterval(() => {
    cursorFrameIdx = (cursorFrameIdx + 1) % 8;
    const def = CURSOR_STATES.find(x => x.id === activeCursorId) || CURSOR_STATES[0];
    if (prevCtx) drawCursorFrame(prevCtx, def.id, cursorFrameIdx, 8, getCursorOpts());
    const hs = $('cur-hotspot');
    if (hs && showHotspot) {
      hs.style.left = `${12 + def.hx * 112}px`;
      hs.style.top = `${12 + def.hy * 112}px`;
    }
  }, 130);
}

buildCoatGrid();
bindEvents();
const initialTab = new URLSearchParams(location.search).get('tab');
if (initialTab) switchTab(initialTab);
api?.onConsoleTab?.(tab => { if (tab) switchTab(tab); });
api?.getMenuState?.().then(render).catch(() => {});
api?.onMenuState?.(render);
