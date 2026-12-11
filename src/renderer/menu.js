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

  // Quit
  $('btn-quit').addEventListener('click', () => api?.closeMenu?.());

  // Escape closes popover
  window.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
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
