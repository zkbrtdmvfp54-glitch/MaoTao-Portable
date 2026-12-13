import { createUpdateChecker } from './update-checker.js';

const api = window.maotao;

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

let currentState = null;
let draggingScale = false;
let updateChecker = null;
let updateModalOpen = false;

const $ = id => document.getElementById(id);

function setPref(key, value) {
  api?.menuCommand?.({ type: 'set', key, value });
}

function renderScale(percent) {
  $('quick-scale').value = percent;
  $('quick-scale-value').value = `${percent}%`;
  document.querySelectorAll('#seg-scale button').forEach(btn => {
    btn.classList.toggle('active', Math.round(Number(btn.dataset.scale) * 100) === percent);
  });
}

function fmtTime(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function renderCoatDropdown(activeCoat) {
  const dd = $('pet-dropdown');
  if (!dd) return;
  dd.innerHTML = COATS.map(c =>
    `<button type="button" class="qc-pet-opt${c.id === activeCoat ? ' active' : ''}" data-coat="${c.id}">` +
    `<i style="background:${c.color}"></i><span>${c.name}</span></button>`
  ).join('');
  dd.querySelectorAll('.qc-pet-opt').forEach(btn => {
    btn.addEventListener('click', () => {
      setPref('coat', btn.dataset.coat);
      dd.hidden = true;
    });
  });
}

function render(state) {
  if (!state || !state.prefs) return;
  currentState = state;
  const p = state.prefs;
  const stats = state.stats || { keys: 0, clicks: 0 };
  const w = state.wardrobe || { fish: 0, keyProgress: 0 };
  const pomo = state.pomodoro || { phase: 'idle', paused: false, remainingSec: (p.focusMinutes || 25) * 60 };
  if (!updateChecker && typeof state.version === 'string') {
    updateChecker = createUpdateChecker({
      localVersion: state.version,
      initialState: state.updateNotice,
      persist: value => api?.setUpdateNotice?.(value),
      openExternal: url => api?.openExternalUrl?.(url),
      onChange: renderUpdateNotice
    });
    renderUpdateNotice();
  } else if (updateChecker && state.updateNotice) {
    updateChecker.updateStoredState(state.updateNotice);
  }

  const coatInfo = COATS.find(c => c.id === p.coat) || COATS[0];
  $('pet-name').textContent = coatInfo.name;
  $('pet-dot').style.background = coatInfo.color;
  $('fish-balance').textContent = String(w.fish ?? 0);
  $('sel-eye-style').value = p.eyeStyle || 'auto';
  $('sel-eye-color').value = p.eyeColor || 'auto';
  $('sel-fur-length').value = p.furLength || 'auto';
  renderCoatDropdown(p.coat);

  // Focus CTA
  const focusBtn = $('btn-focus-cta');
  const running = pomo.phase !== 'idle' && !pomo.paused;
  focusBtn.classList.toggle('running', running);
  $('focus-icon').textContent = running ? '⏸' : '▶';
  $('focus-label').textContent = pomo.phase === 'break'
    ? (pomo.paused ? '继续休息' : '休息中')
    : (pomo.phase === 'focus' ? (pomo.paused ? '继续专注' : '专注中') : '开始专注');
  $('focus-timer').textContent = fmtTime(pomo.remainingSec);

  // 5-icon grid
  $('tile-rest').classList.toggle('active', Boolean(p.standbyMode));
  $('tile-snow').classList.toggle('active', Boolean(p.snowEnabled));

  // Cards
  $('chk-companion').checked = Boolean(p.companionEnabled);
  $('today-keys').textContent = `${Number(stats.keys || 0).toLocaleString()} 键`;
  $('today-clicks').textContent = `${Number(stats.clicks || 0).toLocaleString()} 点`;
  const pct = Math.min(100, Math.round(((w.keyProgress || 0) % 100)));
  $('fish-progress-bar').style.width = `${Math.max(8, pct)}%`;

  if (!draggingScale) renderScale(Math.round((p.scale ?? 1) * 100));

  // Peripheral mode segment
  const mode = !p.keyboard ? 'cat' : p.gamepadMode === 'gamepad' ? 'gamepad' : 'kb65';
  document.querySelectorAll('#seg-mode button').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.mode === mode);
  });

  // Audio pills
  $('pill-keysound').classList.toggle('active', Boolean(p.sound && p.keySound));
  $('pill-mousesound').classList.toggle('active', Boolean(p.sound && p.mouseSound && p.mouseSound !== 'off'));
  $('pill-purr').classList.toggle('active', Boolean(p.sound && p.purrSound));
  const muteBtn = $('btn-mute');
  muteBtn.classList.toggle('muted', !p.sound);
  muteBtn.textContent = p.sound ? '🔊' : '🔇';

  // Status pills
  $('pill-top').classList.toggle('active', Boolean(p.top));
  $('pill-through').classList.toggle('active', Boolean(p.clickThrough));
  $('pill-privacy').classList.toggle('active', Boolean(p.privacyMode));
  $('pill-auto-edge-snap').classList.toggle('active', p.autoEdgeSnap !== false);
}

function setText(id, value) {
  const element = $(id);
  if (element) element.textContent = value || '';
}

function formatCheckedAt(value) {
  const date = new Date(value || '');
  return Number.isNaN(date.getTime()) ? '' : `上次检查：${date.toLocaleString('zh-CN', { hour12: false })}`;
}

function renderUpdateNotice(snapshot = updateChecker?.snapshot()) {
  if (!snapshot) return;
  const button = $('btn-update');
  button.disabled = Boolean(snapshot.checking);
  button.classList.toggle('is-checking', Boolean(snapshot.checking));
  button.classList.toggle('has-update', Boolean(snapshot.showDot));
  button.title = snapshot.checking
    ? `正在检查更新 · 当前版本 v${snapshot.localVersion}`
    : `当前版本 v${snapshot.localVersion} · 点击检查更新`;
  button.setAttribute('aria-label', button.title);

  if (!updateModalOpen) return;
  const release = snapshot.latest;
  const hasNewer = Boolean(snapshot.updateAvailable && release);
  const releaseCard = $('update-release');
  releaseCard.hidden = !hasNewer || snapshot.status === 'checking';
  if (hasNewer) {
    setText('update-current-version', `v${snapshot.localVersion}`);
    setText('update-latest-version', `v${release.version}`);
    setText('update-release-date', release.releaseDate ? `发布日期 ${release.releaseDate}` : '');
    setText('update-release-title', release.title);
    const list = $('update-highlights');
    list.replaceChildren(...release.highlights.map(item => {
      const li = document.createElement('li');
      li.textContent = item;
      return li;
    }));
    if (!release.highlights.length) {
      const li = document.createElement('li');
      li.textContent = '查看官网了解本次更新内容。';
      list.append(li);
    }
  }

  const checkedText = formatCheckedAt(snapshot.lastCheckedAt);
  $('update-last-checked').hidden = !checkedText;
  setText('update-last-checked', checkedText);
  const actions = $('update-actions');
  actions.replaceChildren();
  const addAction = (label, className, handler, disabled = false) => {
    const action = document.createElement('button');
    action.type = 'button';
    action.className = className;
    action.textContent = label;
    action.disabled = disabled;
    action.addEventListener('click', handler);
    actions.append(action);
  };
  const checkAgain = () => { void updateChecker.check({ manual: true }); };
  const visitOfficial = async () => {
    if (!await updateChecker.openOfficial()) setText('update-message', '无法打开系统浏览器，请稍后再试。');
  };
  const openDownload = async () => {
    if (!await updateChecker.openDownload()) setText('update-message', '无法打开系统浏览器，请稍后再试。');
  };
  const ignored = hasNewer && snapshot.ignoredVersion === release.version && !release.forceNotice;

  if (snapshot.status === 'checking') {
    setText('update-title', '正在检查更新');
    setText('update-message', '正在连接官网，通常只需几秒。');
  } else if (snapshot.status === 'offline') {
    setText('update-title', '暂时无法连接官网');
    setText('update-message', '网络暂时不可用，可以稍后重试或直接访问官网。');
    addAction('直接打开官网', 'primary', visitOfficial);
    addAction('重新检查', 'secondary', checkAgain);
  } else if (hasNewer) {
    setText('update-title', '发现新版本');
    setText('update-message', `当前版本 v${snapshot.localVersion} → 最新版本 v${release.version}`);
    addAction('前往官网查看/下载', 'primary', openDownload);
    if (release.forceNotice) return;
    addAction(ignored ? '已忽略此版本' : '忽略此版本', 'secondary', () => {
      if (ignored) return;
      void updateChecker.ignoreLatest();
    }, ignored);
  } else if (snapshot.status === 'current') {
    setText('update-title', '已是最新版本');
    setText('update-message', `当前版本 v${snapshot.localVersion} 已是最新版。`);
    addAction('重新检查', 'primary', checkAgain);
    addAction('访问官网', 'secondary', visitOfficial);
  } else {
    setText('update-title', '检查更新');
    setText('update-message', `当前版本 v${snapshot.localVersion}。你可以检查新版本，或访问官网。`);
    addAction('检查更新', 'primary', checkAgain);
    addAction('访问官网', 'secondary', visitOfficial);
  }
}

function openUpdateModal() {
  if (!updateChecker) return;
  updateModalOpen = true;
  $('update-modal').hidden = false;
  renderUpdateNotice();
  $('btn-close-update').focus();
  void updateChecker.check({ manual: true });
}

function closeUpdateModal() {
  updateModalOpen = false;
  $('update-modal').hidden = true;
}

function bindEvents() {
  // Dragging from top grabber or any non-interactive area of the Quick Card
  const shell = $('qc-shell');
  shell.addEventListener('mousedown', e => {
    if (e.button !== 0) return;
    if (e.target.closest('button, input, select, label, a, .qc-note-row, .qc-card-head, .qc-pet-dropdown')) return;
    api?.menuDragStart?.();
  });
  window.addEventListener('mouseup', () => api?.menuDragEnd?.());
  window.addEventListener('blur', () => api?.menuDragEnd?.());

  // Coat dropdown
  $('btn-pet-picker').addEventListener('click', e => {
    e.stopPropagation();
    $('pet-dropdown').hidden = !$('pet-dropdown').hidden;
  });
  document.addEventListener('click', e => {
    if (!e.target.closest('.qc-pet-wrap')) $('pet-dropdown').hidden = true;
  });

  // Open independent windows
  $('btn-open-wardrobe').addEventListener('click', () => api?.openWardrobe?.());
  $('btn-open-console').addEventListener('click', () => api?.openConsole?.('appearance'));
  $('btn-open-studio').addEventListener('click', () => api?.openConsole?.('studio'));
  $('btn-open-notes').addEventListener('click', () => api?.openNotes?.());
  $('btn-open-fishing')?.addEventListener('click', e => {
    if (e.target.closest('#lbl-fishing-auto')) return;
    api?.openFishing?.();
  });
  const chkFishAuto = $('chk-fishing-auto');
  const txtFishAuto = $('txt-fishing-auto');
  const lblFishAuto = $('lbl-fishing-auto');
  if (chkFishAuto) {
    const syncFishAutoUi = () => {
      let enabled = true;
      try {
        const raw = localStorage.getItem('maotao.fishing.v2');
        if (raw) { const d = JSON.parse(raw); if (typeof d.autoMode === 'boolean') enabled = d.autoMode; }
      } catch {}
      chkFishAuto.checked = enabled;
      if (txtFishAuto) txtFishAuto.textContent = enabled ? '挂机中' : '已暂停';
      lblFishAuto?.classList.toggle('is-on', enabled);
    };
    syncFishAutoUi();
    chkFishAuto.addEventListener('change', () => {
      const enabled = chkFishAuto.checked;
      if (txtFishAuto) txtFishAuto.textContent = enabled ? '挂机中' : '已暂停';
      lblFishAuto?.classList.toggle('is-on', enabled);
      try {
        const raw = localStorage.getItem('maotao.fishing.v2');
        const d = raw ? JSON.parse(raw) : {};
        d.autoMode = enabled;
        localStorage.setItem('maotao.fishing.v2', JSON.stringify(d));
      } catch {}
    });
  }
  $('btn-open-typing').addEventListener('click', () => {
    api?.menuCommand?.({ type: 'typing' });
    api?.closeMenu?.();
  });

  // Focus CTA
  $('btn-focus-cta').addEventListener('click', () => {
    const phase = currentState?.pomodoro?.phase || 'idle';
    api?.menuCommand?.({ type: phase === 'idle' ? 'focusStart' : 'focusPause' });
  });
  $('btn-focus-cta').addEventListener('contextmenu', e => {
    e.preventDefault();
    api?.menuCommand?.({ type: 'focusReset' });
  });

  // 5-icon grid
  $('tile-rest').addEventListener('click', () => setPref('standbyMode', !currentState?.prefs?.standbyMode));
  $('tile-peek').addEventListener('click', () => {
    api?.menuCommand?.({ type: 'edgePeekToggle' });
    api?.closeMenu?.();
  });
  $('tile-nap').addEventListener('click', () => api?.menuCommand?.({ type: 'perform', value: 'sleep' }));
  $('tile-show').addEventListener('click', () => api?.menuCommand?.({ type: 'perform', value: 'spin' }));
  $('tile-snow').addEventListener('click', () => setPref('snowEnabled', !currentState?.prefs?.snowEnabled));

  // Companion toggle
  $('chk-companion').addEventListener('change', e => setPref('companionEnabled', e.target.checked));

  const scaleSlider = $('quick-scale');
  scaleSlider.addEventListener('input', () => {
    draggingScale = true;
    renderScale(scaleSlider.valueAsNumber);
  });
  scaleSlider.addEventListener('change', () => {
    draggingScale = false;
    setPref('scale', scaleSlider.valueAsNumber / 100);
  });
  scaleSlider.addEventListener('blur', () => {
    if (!draggingScale) return;
    draggingScale = false;
    renderScale(Math.round((currentState?.prefs?.scale ?? 1) * 100));
  });
  document.querySelectorAll('#seg-scale button').forEach(btn => {
    btn.addEventListener('click', () => {
      const scale = Number(btn.dataset.scale);
      renderScale(Math.round(scale * 100));
      setPref('scale', scale);
    });
  });

  // Mode segmented
  document.querySelectorAll('#seg-mode button').forEach(btn => {
    btn.addEventListener('click', () => {
      const m = btn.dataset.mode;
      if (m === 'cat') {
        setPref('keyboard', false);
      } else if (m === 'gamepad') {
        setPref('keyboard', true);
        setPref('gamepadMode', 'gamepad');
      } else {
        setPref('keyboard', true);
        setPref('gamepadMode', 'auto');
      }
    });
  });

  // Audio pills
  $('pill-keysound').addEventListener('click', () => {
    if (!currentState?.prefs?.sound) setPref('sound', true);
    setPref('keySound', !currentState?.prefs?.keySound);
  });
  $('pill-mousesound').addEventListener('click', () => {
    if (!currentState?.prefs?.sound) setPref('sound', true);
    const cur = currentState?.prefs?.mouseSound || 'off';
    setPref('mouseSound', cur === 'off' ? 'crisp' : 'off');
  });
  $('pill-purr').addEventListener('click', () => {
    if (!currentState?.prefs?.sound) setPref('sound', true);
    setPref('purrSound', !currentState?.prefs?.purrSound);
  });
  $('btn-mute').addEventListener('click', () => setPref('sound', !currentState?.prefs?.sound));

  // Status pills
  $('pill-top').addEventListener('click', () => setPref('top', !currentState?.prefs?.top));
  $('pill-through').addEventListener('click', () => setPref('clickThrough', !currentState?.prefs?.clickThrough));
  $('pill-privacy').addEventListener('click', () => setPref('privacyMode', !currentState?.prefs?.privacyMode));
  $('pill-auto-edge-snap').addEventListener('click', () => setPref('autoEdgeSnap', currentState?.prefs?.autoEdgeSnap === false));

  $('sel-eye-style').addEventListener('change', e => setPref('eyeStyle', e.target.value));
  $('sel-eye-color').addEventListener('change', e => setPref('eyeColor', e.target.value));
  $('sel-fur-length').addEventListener('change', e => setPref('furLength', e.target.value));

  const donateModal = $('donate-modal');
  $('btn-donate').addEventListener('click', () => { donateModal.hidden = false; });
  $('btn-close-donate').addEventListener('click', () => { donateModal.hidden = true; });
  donateModal.addEventListener('click', e => {
    if (e.target === donateModal) donateModal.hidden = true;
  });

  const updateModal = $('update-modal');
  $('btn-update').addEventListener('click', openUpdateModal);
  $('btn-close-update').addEventListener('click', closeUpdateModal);
  updateModal.addEventListener('click', e => {
    if (e.target === updateModal) closeUpdateModal();
  });

  // Quit
  $('btn-quit').addEventListener('click', () => api?.closeMenu?.());

  // Escape closes popover
  window.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (!$('update-modal').hidden) {
      closeUpdateModal();
      return;
    }
    if (!$('donate-modal').hidden) {
      $('donate-modal').hidden = true;
      return;
    }
    api?.closeMenu?.();
  });
}

bindEvents();
api?.getMenuState?.().then(render).catch(() => {});
api?.onMenuState?.(render);
