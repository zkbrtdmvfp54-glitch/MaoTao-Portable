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

function getLocalTodayKey(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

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

  // Quick notes row + envelope visibility switch
  const chkNoteEnv = $('chk-note-envelope');
  const txtNoteEnv = $('txt-note-envelope');
  if (chkNoteEnv) {
    const showEnv = p.showNoteFab !== false;
    chkNoteEnv.checked = showEnv;
    if (txtNoteEnv) txtNoteEnv.textContent = showEnv ? '信封开' : '信封关';
  }
  $('chk-companion').checked = Boolean(p.companionEnabled);
  const kCount = Number(stats.keys || 0);
  $('today-keys').textContent = `${kCount.toLocaleString()} 键`;
  $('today-clicks').textContent = `${Number(stats.clicks || 0).toLocaleString()} 点`;
  const clockKeys = $('clockout-keys');
  if (clockKeys) {
    const todayStr = getLocalTodayKey();
    let doneToday = false;
    try { doneToday = localStorage.getItem('maotao.clockOutDate') === todayStr; } catch {}
    clockKeys.textContent = doneToday ? `✓ 已打卡 · ${kCount.toLocaleString()} 敲键` : `今日 ${kCount.toLocaleString()} 敲键`;
    $('btn-open-clockout')?.classList.toggle('done', doneToday);
  }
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
  $('btn-open-notes').addEventListener('click', e => {
  if (e.target.closest('#lbl-note-envelope')) return;
  api?.openNotes?.();
});
$('chk-note-envelope')?.addEventListener('change', e => {
  const on = Boolean(e.target.checked);
  const txt = $('txt-note-envelope');
  if (txt) txt.textContent = on ? '信封开' : '信封关';
  setPref('showNoteFab', on);
});

  const COAT_LOGO_PALETTES = {
    silvertabby:  { fur: '#d2d7dd', mark: '#464d57', muzzle: '#f7f9fb', ear: '#efb3be', eye: '#c49d31', tabby: true },
    maotao:       { fur: '#f2ba7a', mark: '#c97932', muzzle: '#fff8ec', ear: '#f4b5bc', eye: '#7fa84a', tabby: true },
    solidblack:   { fur: '#1b1c20', mark: '#1b1c20', muzzle: null,      ear: '#7a4d57', eye: '#eebc46' },
    black:        { fur: '#faf7f0', mark: '#1d1d21', muzzle: null,      ear: '#f2b3be', eye: '#c79a30', cow: true },
    orange:       { fur: '#eba654', mark: '#bd651d', muzzle: '#fff5e6', ear: '#f5b5bd', eye: '#7aa649', tabby: true },
    bluegrey:     { fur: '#8d98a6', mark: '#6c7785', muzzle: '#e3e8ee', ear: '#eab4c0', eye: '#d6a438' },
    white:        { fur: '#fbfaf5', mark: '#e8e4da', muzzle: null,      ear: '#f5b8c5', eye: '#7fa8d8' },
    calico:       { fur: '#faf7ef', mark: '#e48b3b', mark2: '#262426',  ear: '#f3b3be', eye: '#82a648', calico: true },
    siamese:      { fur: '#f0dfc4', mark: '#4c352e', muzzle: null,      ear: '#6e4e44', eye: '#6ba8e2', points: true },
    ragdoll:      { fur: '#fcfaf5', mark: '#665146', muzzle: '#ffffff', ear: '#e8b6bf', eye: '#6ba8e2', points: true },
    devon:        { fur: '#d5c7b4', mark: '#b4a28b', muzzle: '#f5efe6', ear: '#eeb4be', eye: '#86ab4d' },
    lihua:        { fur: '#998060', mark: '#382a1e', muzzle: '#eee5d8', ear: '#e2a4ad', eye: '#82a648', tabby: true },
    goldenshaded: { fur: '#eab464', mark: '#c98234', muzzle: '#fbf2df', ear: '#f2b4bd', eye: '#59a66b', shaded: true },
    silvershaded: { fur: '#eef2f5', mark: '#838c97', muzzle: '#ffffff', ear: '#f2b5bf', eye: '#59a66b', shaded: true },
    mainecoon:    { fur: '#9c7e63', mark: '#4d3a2a', muzzle: '#efe6da', ear: '#e2a6ae', eye: '#c49d31', tabby: true }
  };

  function getCoatLogoStyle(coatId, customCat) {
    if (coatId === 'custom' && customCat) {
      return {
        fur: customCat.fur || '#ebb064',
        mark: customCat.patternColor || '#c97b34',
        mark2: customCat.calicoColor || '#262426',
        muzzle: customCat.lightMuzzle !== false ? '#fff8ec' : null,
        ear: customCat.innerColor || '#efb09e',
        eye: customCat.eyeLeft || '#25211d',
        tabby: Boolean(customCat.tabby),
        points: Boolean(customCat.points),
        calico: Boolean(customCat.calicoPatches),
        cow: Boolean(customCat.vanCap),
        shaded: Boolean(customCat.shaded)
      };
    }
    return COAT_LOGO_PALETTES[coatId] || COAT_LOGO_PALETTES.silvertabby;
  }

  function drawReceiptCatHeadLogo(g, cx, cy, size, coatId, customCat, darkBg = false) {
    const pal = getCoatLogoStyle(coatId, customCat);
    const r = size * 0.34;
    const strokeCol = (coatId === 'solidblack' && darkBg) ? '#dfd8ca' : '#352d25';
    const lw = Math.max(1.6, size * 0.048);

    const traceHead = () => {
      g.beginPath();
      // Left ear -> top -> right ear -> chubby cheeks -> chin
      g.moveTo(cx - r * 0.88, cy - r * 0.25);
      g.quadraticCurveTo(cx - r * 0.92, cy - r * 1.12, cx - r * 0.72, cy - r * 1.16);
      g.quadraticCurveTo(cx - r * 0.42, cy - r * 1.05, cx - r * 0.26, cy - r * 0.76);
      g.quadraticCurveTo(cx, cy - r * 0.86, cx + r * 0.26, cy - r * 0.76);
      g.quadraticCurveTo(cx + r * 0.42, cy - r * 1.05, cx + r * 0.72, cy - r * 1.16);
      g.quadraticCurveTo(cx + r * 0.92, cy - r * 1.12, cx + r * 0.88, cy - r * 0.25);
      g.bezierCurveTo(cx + r * 1.12, cy + r * 0.28, cx + r * 0.78, cy + r * 0.86, cx, cy + r * 0.86);
      g.bezierCurveTo(cx - r * 0.78, cy + r * 0.86, cx - r * 1.12, cy + r * 0.28, cx - r * 0.88, cy - r * 0.25);
      g.closePath();
    };

    g.save();
    traceHead();
    g.fillStyle = pal.fur;
    g.fill();

    // Coat markings clipped inside the head silhouette
    g.save();
    traceHead();
    g.clip();
    if (pal.shaded) {
      const grad = g.createLinearGradient(cx, cy - r * 1.1, cx, cy + r * 0.7);
      grad.addColorStop(0, pal.mark);
      grad.addColorStop(0.55, pal.fur);
      grad.addColorStop(1, pal.muzzle || pal.fur);
      g.fillStyle = grad;
      g.fillRect(cx - r * 1.3, cy - r * 1.3, r * 2.6, r * 2.4);
    }
    if (pal.cow) {
      g.fillStyle = pal.mark;
      g.beginPath();
      g.ellipse(cx - r * 0.56, cy - r * 0.68, r * 0.62, r * 0.58, -0.3, 0, Math.PI * 2);
      g.ellipse(cx + r * 0.64, cy - r * 0.74, r * 0.48, r * 0.48, 0.25, 0, Math.PI * 2);
      g.fill();
    }
    if (pal.calico) {
      g.fillStyle = pal.mark;
      g.beginPath();
      g.ellipse(cx - r * 0.62, cy - r * 0.62, r * 0.58, r * 0.56, -0.2, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = pal.mark2 || '#262426';
      g.beginPath();
      g.ellipse(cx + r * 0.62, cy - r * 0.62, r * 0.54, r * 0.54, 0.2, 0, Math.PI * 2);
      g.fill();
    }
    if (pal.points) {
      g.fillStyle = pal.mark;
      g.beginPath();
      g.ellipse(cx - r * 0.62, cy - r * 0.84, r * 0.42, r * 0.48, -0.2, 0, Math.PI * 2);
      g.ellipse(cx + r * 0.62, cy - r * 0.84, r * 0.42, r * 0.48, 0.2, 0, Math.PI * 2);
      g.ellipse(cx, cy + r * 0.14, r * 0.54, r * 0.42, 0, 0, Math.PI * 2);
      g.fill();
    }
    if (pal.muzzle && !pal.points) {
      g.fillStyle = pal.muzzle;
      g.beginPath();
      g.ellipse(cx, cy + r * 0.44, r * 0.56, r * 0.36, 0, 0, Math.PI * 2);
      g.fill();
    }
    if (pal.tabby) {
      g.strokeStyle = pal.mark;
      g.lineCap = 'round';
      g.lineWidth = Math.max(1.2, r * 0.11);
      for (const ox of [-0.22, 0, 0.22]) {
        g.beginPath();
        g.moveTo(cx + r * ox, cy - r * 0.82);
        g.lineTo(cx + r * ox * 0.72, cy - r * 0.46);
        g.stroke();
      }
      for (const side of [-1, 1]) {
        for (const oy of [0.06, 0.28]) {
          g.beginPath();
          g.moveTo(cx + side * r * 1.05, cy + r * oy);
          g.lineTo(cx + side * r * 0.64, cy + r * (oy + 0.05));
          g.stroke();
        }
      }
    }
    g.restore();

    // Inner ears
    g.fillStyle = pal.ear;
    for (const side of [-1, 1]) {
      g.beginPath();
      g.moveTo(cx + side * r * 0.74, cy - r * 0.52);
      g.lineTo(cx + side * r * 0.67, cy - r * 0.96);
      g.lineTo(cx + side * r * 0.38, cy - r * 0.68);
      g.closePath();
      g.fill();
    }

    // Minimalist hand-drawn head outline
    traceHead();
    g.strokeStyle = strokeCol;
    g.lineWidth = lw;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.stroke();

    // Eyes (minimalist rounded dots + sparkle)
    for (const side of [-1, 1]) {
      const ex = cx + side * r * 0.36, ey = cy + r * 0.04;
      g.fillStyle = (coatId === 'solidblack') ? pal.eye : '#2a221b';
      g.beginPath();
      g.arc(ex, ey, r * 0.115, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.arc(ex - r * 0.035, ey - r * 0.035, r * 0.038, 0, Math.PI * 2);
      g.fill();
    }

    // Cheek blush
    g.fillStyle = 'rgba(243, 138, 158, 0.48)';
    for (const side of [-1, 1]) {
      g.beginPath();
      g.ellipse(cx + side * r * 0.54, cy + r * 0.24, r * 0.14, r * 0.08, 0, 0, Math.PI * 2);
      g.fill();
    }

    // Tiny nose + w mouth
    g.fillStyle = '#ea8896';
    g.beginPath();
    g.ellipse(cx, cy + r * 0.21, r * 0.08, r * 0.055, 0, 0, Math.PI * 2);
    g.fill();

    g.strokeStyle = coatId === 'solidblack' ? '#dfd8ca' : strokeCol;
    g.lineWidth = Math.max(1.1, lw * 0.68);
    g.beginPath();
    g.moveTo(cx - r * 0.14, cy + r * 0.34);
    g.quadraticCurveTo(cx - r * 0.07, cy + r * 0.42, cx, cy + r * 0.31);
    g.quadraticCurveTo(cx + r * 0.07, cy + r * 0.42, cx + r * 0.14, cy + r * 0.34);
    g.stroke();

    // 2 minimalist short whiskers per side
    g.strokeStyle = strokeCol;
    g.lineWidth = Math.max(1.0, lw * 0.56);
    for (const side of [-1, 1]) {
      g.beginPath();
      g.moveTo(cx + side * r * 0.78, cy + r * 0.12);
      g.lineTo(cx + side * r * 1.16, cy + r * 0.06);
      g.moveTo(cx + side * r * 0.78, cy + r * 0.26);
      g.lineTo(cx + side * r * 1.16, cy + r * 0.30);
      g.stroke();
    }
    g.restore();
  }

  function renderReceiptCatLogoPng(coatId, customCat, theme) {
    const img = $('co-cat-logo-img');
    if (!img) return;
    const cv = document.createElement('canvas');
    cv.width = 96; cv.height = 96;
    const g = cv.getContext('2d');
    drawReceiptCatHeadLogo(g, 48, 52, 82, coatId, customCat, theme === 'ink');
    img.src = cv.toDataURL('image/png');
  }

  // Clock-out designer-toy thermal receipt modal + printer extrusion animation + PNG export
  const clockModal = $('clockout-modal');
  const receiptEl = $('co-receipt');
  const noteInput = $('co-note-input');
  let receiptTheme = 'cream';
  const getTodayKey = () => getLocalTodayKey();
  const getFishingCaught = () => {
    try {
      const raw = localStorage.getItem('maotao.fishing.v2');
      if (raw) return Number(JSON.parse(raw).totalCaught || 0);
    } catch {}
    return 0;
  };
  const playPrintAnim = () => {
    if (!receiptEl) return;
    receiptEl.classList.remove('printing');
    void receiptEl.offsetWidth;
    receiptEl.classList.add('printing');
  };
  const renderClockoutModal = (animate = false) => {
    const s = currentState || {};
    const now = new Date();
    const todayStr = getTodayKey();
    const keys = Number(s.stats?.keys || 0);
    const clicks = Number(s.stats?.clicks || 0);
    const focus = Number(s.stats?.focusSessions || 0);
    const caught = getFishingCaught();
    const fish = Number(s.wardrobe?.fish || 0);
    let done = false;
    try { done = localStorage.getItem('maotao.clockOutDate') === todayStr; } catch {}
    const h = now.getHours();
    const mood = h >= 22 || h < 5 ? '深夜守望' : h < 10 ? '早鸟达人' : keys >= 2000 ? '键盘战神' : '摸鱼冠军';
    $('co-mood-pill').textContent = mood;
    renderReceiptCatLogoPng(s.preferences?.coat || 'silvertabby', s.preferences?.customCat, receiptTheme);
    $('clockout-date').textContent = `${todayStr.replace(/-/g, '.')} · NO.${todayStr.replace(/-/g, '')}`;
    $('co-keys').textContent = `${keys.toLocaleString()} 次`;
    $('co-clicks').textContent = `${clicks.toLocaleString()} 次`;
    $('co-focus').textContent = `${focus} 轮`;
    $('co-caught').textContent = `${caught} 尾`;
    $('co-fish').textContent = `${fish} 🐟`;
    $('co-stamp').hidden = !done;
    const btnDo = $('btn-do-clockout');
    btnDo.disabled = done;
    btnDo.textContent = done ? '✓ 今日已打卡下班' : '🎉 打卡下班 (+10🐟)';
    const customNote = (noteInput?.value || '').trim();
    $('co-msg').textContent = customNote
      ? `“${customNote}”`
      : (done ? `“今天敲了 ${keys.toLocaleString()} 次键盘，收工早点钻被窝～”` : '“月亮都打哈欠了，盖个章准备下班吧～”');
    if (animate) playPrintAnim();
  };
  document.querySelectorAll('#co-themes .co-theme').forEach(btn => {
    btn.addEventListener('click', () => {
      receiptTheme = btn.dataset.ctheme || 'cream';
      document.querySelectorAll('#co-themes .co-theme').forEach(b => b.classList.toggle('active', b === btn));
      if (receiptEl) receiptEl.className = `co-receipt theme-${receiptTheme}`;
      renderReceiptCatLogoPng(currentState?.preferences?.coat || 'silvertabby', currentState?.preferences?.customCat, receiptTheme);
      playPrintAnim();
    });
  });
  noteInput?.addEventListener('input', () => renderClockoutModal(false));
  $('btn-open-clockout')?.addEventListener('click', () => {
    if (clockModal) clockModal.hidden = false;
    renderClockoutModal(true);
  });
  $('btn-close-clockout')?.addEventListener('click', () => { if (clockModal) clockModal.hidden = true; });
  clockModal?.addEventListener('click', e => { if (e.target === clockModal) clockModal.hidden = true; });
  $('btn-do-clockout')?.addEventListener('click', () => {
    const todayStr = getTodayKey();
    try { localStorage.setItem('maotao.clockOutDate', todayStr); } catch {}
    api?.menuCommand?.({ type: 'fishingAdjustFish', value: 10 });
    api?.menuCommand?.({ type: 'perform', value: 'happy' });
    renderClockoutModal(false);
    if (currentState) render(currentState);
  });
  $('btn-save-receipt')?.addEventListener('click', () => {
    const s = currentState || {};
    const todayStr = getTodayKey();
    const cv = document.createElement('canvas');
    cv.width = 560; cv.height = 700;
    const g = cv.getContext('2d');
    const bgMap = { cream: '#fffdf7', ink: '#1e1f24', matcha: '#eef6ec' };
    const fgMap = { cream: '#25201b', ink: '#f4f1ea', matcha: '#203828' };
    const subMap = { cream: '#766d62', ink: '#aba8b4', matcha: '#4f6c58' };
    g.fillStyle = '#ede8dc'; g.fillRect(0, 0, 560, 700);
    g.fillStyle = bgMap[receiptTheme] || '#fffdf7';
    g.fillRect(36, 28, 488, 634);
    // Sawtooth bottom edge
    g.fillStyle = '#ede8dc';
    for (let x = 36; x < 524; x += 24) {
      g.beginPath(); g.moveTo(x, 662); g.lineTo(x + 12, 648); g.lineTo(x + 24, 662); g.fill();
    }
    drawReceiptCatHeadLogo(g, 88, 80, 48, s.preferences?.coat || 'silvertabby', s.preferences?.customCat, receiptTheme === 'ink');
    g.fillStyle = fgMap[receiptTheme];
    g.font = 'bold 26px "Segoe UI","Microsoft YaHei",sans-serif';
    g.fillText('MAOTAO · 陪工小票', 124, 88);
    g.fillStyle = subMap[receiptTheme];
    g.font = '18px monospace';
    g.fillText(`${todayStr.replace(/-/g, '.')}   NO.${todayStr.replace(/-/g, '')}`, 64, 122);
    const rows = [
      ['⌨️ 真实敲键', `${Number(s.stats?.keys || 0).toLocaleString()} 次`],
      ['🖱️ 鼠标点击', `${Number(s.stats?.clicks || 0).toLocaleString()} 次`],
      ['🍅 番茄专注', `${Number(s.stats?.focusSessions || 0)} 轮`],
      ['🎣 摸鱼上钩', `${getFishingCaught()} 尾`],
      ['🐟 小鱼干余额', `${Number(s.wardrobe?.fish || 0)} 🐟`]
    ];
    let y = 195;
    for (const [lbl, val] of rows) {
      g.fillStyle = subMap[receiptTheme]; g.font = '22px "Segoe UI","Microsoft YaHei",sans-serif';
      g.fillText(lbl, 64, y);
      g.fillStyle = fgMap[receiptTheme]; g.font = 'bold 22px monospace';
      g.textAlign = 'right'; g.fillText(val, 496, y); g.textAlign = 'left';
      y += 54;
    }
    g.fillStyle = subMap[receiptTheme]; g.font = 'italic 20px "Segoe UI","Microsoft YaHei",sans-serif';
    g.textAlign = 'center'; g.fillText($('co-msg').textContent, 280, 505);
    g.fillStyle = fgMap[receiptTheme];
    for (let x = 110; x < 450; x += 9) g.fillRect(x, 540, (x % 4 === 0 ? 5 : 2), 54);
    g.fillStyle = subMap[receiptTheme]; g.font = '15px monospace';
    g.fillText('MAOTAO LAB · 桌上有伴，久坐不孤单', 280, 622);
    const a = document.createElement('a');
    a.href = cv.toDataURL('image/png');
    a.download = `maotao-receipt-${todayStr}.png`;
    a.click();
  });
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

/* ---------------- Account Login & Cloud Skin/Version Sync ---------------- */
const AUTH_KEY = 'maotao.auth.v1';
const SKINS_KEY = 'maotao.syncedSkins.v1';
let accMode = 'otp';
let accPendingOtp = null;

function loadAccount() {
  try {
    const raw = JSON.parse(localStorage.getItem(AUTH_KEY) || 'null');
    return raw && raw.email ? raw : null;
  } catch { return null; }
}
function loadSyncedSkins() {
  try {
    const arr = JSON.parse(localStorage.getItem(SKINS_KEY) || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch { return []; }
}
function updateAccountBadge() {
  const acc = loadAccount();
  const btn = document.getElementById('btn-account-login');
  const label = document.getElementById('auth-label');
  if (!btn || !label) return;
  if (acc) {
    btn.classList.add('signed');
    const shortName = (acc.nickname || acc.email.split('@')[0] || '已登录').slice(0, 5);
    label.textContent = shortName;
    btn.title = `已登录：${acc.email}（点击查看同步皮肤与版本）`;
  } else {
    btn.classList.remove('signed');
    label.textContent = '登录';
    btn.title = '登录账号并同步官网皮肤与版本更新';
  }
}
function renderAccountModal() {
  const acc = loadAccount();
  const guest = document.getElementById('acc-guest-view');
  const user = document.getElementById('acc-user-view');
  if (!guest || !user) return;
  guest.hidden = Boolean(acc);
  user.hidden = !acc;
  if (acc) {
    const skins = loadSyncedSkins();
    document.getElementById('acc-user-name').textContent = acc.nickname || acc.email.split('@')[0];
    document.getElementById('acc-user-email').textContent = acc.email;
    document.getElementById('acc-skin-count').textContent = `${skins.length} 套`;
    const upd = lastState?.update;
    document.getElementById('acc-ver-status').textContent = upd?.hasUpdate
      ? `新版本 v${upd.latestVersion}`
      : `v${upd?.currentVersion || '2.1.14'} 最新`;
  }
  updateAccountBadge();
}
async function syncAccountCloud(showStatus = true) {
  const msgEl = document.getElementById('acc-user-msg');
  const setMsg = (txt, ok = false) => {
    if (!msgEl || !showStatus) return;
    msgEl.textContent = txt;
    msgEl.classList.toggle('ok', ok);
  };
  setMsg('正在同步官网皮肤与版本信息…');
  // 1. Optional MT1 share code import
  const codeInput = document.getElementById('acc-skin-code');
  const codeVal = (codeInput?.value || '').trim();
  let skins = loadSyncedSkins();
  if (codeVal && codeVal.startsWith('MT1:')) {
    try {
      const payload = JSON.parse(decodeURIComponent(escape(atob(codeVal.slice(4)))));
      if (payload && typeof payload === 'object') {
        const entry = { id: `mt_${Date.now()}`, name: payload.name || '官网导入皮肤', data: payload, syncedAt: Date.now() };
        skins.unshift(entry);
        localStorage.setItem(SKINS_KEY, JSON.stringify(skins.slice(0, 32)));
        if (payload.customCat) await api?.setPrefs?.({ coat: 'custom', customCat: payload.customCat });
        else if (payload.coat) await api?.setPrefs?.({ coat: payload.coat });
        if (codeInput) codeInput.value = '';
      }
    } catch {
      setMsg('皮肤分享码格式无效，请检查 MT1: 前缀');
      return;
    }
  }
  // 2. Sync latest version info from maotao-desk.top/version.json & trigger native update check
  let remoteVer = null;
  try {
    const resp = await fetch('https://maotao-desk.top/version.json', { cache: 'no-store' });
    if (resp.ok) {
      const data = await resp.json();
      if (data?.version) remoteVer = data.version;
    }
  } catch {}
  try { await api?.checkForUpdates?.(); } catch {}
  renderAccountModal();
  const verHint = remoteVer ? ` · 官网最新 v${remoteVer}` : '';
  setMsg(`同步完成！已同步 ${skins.length} 套皮肤${verHint}`, true);
}

function bindAccountEvents() {
  const modal = document.getElementById('account-modal');
  const openBtn = document.getElementById('btn-account-login');
  const closeBtn = document.getElementById('btn-close-account');
  if (!modal || !openBtn) return;

  openBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    modal.hidden = false;
    renderAccountModal();
  });
  closeBtn?.addEventListener('click', () => { modal.hidden = true; });
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.hidden = true; });

  modal.querySelectorAll('.acc-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      accMode = tab.dataset.accMode || 'otp';
      modal.querySelectorAll('.acc-tab').forEach(t => t.classList.toggle('active', t === tab));
      document.getElementById('acc-otp-row').hidden = accMode !== 'otp';
      document.getElementById('acc-pwd').hidden = accMode !== 'pwd';
    });
  });

  const isValidAccount = v => /^1[3-9]\d{9}$/.test(v) || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  const formatAccountNick = v => (/^1[3-9]\d{9}$/.test(v) ? `${v.slice(0, 3)}****${v.slice(7)}` : v.split('@')[0]);

  document.getElementById('btn-acc-send-otp')?.addEventListener('click', (e) => {
    const account = (document.getElementById('acc-email')?.value || '').trim();
    const msg = document.getElementById('acc-msg');
    if (!isValidAccount(account)) {
      if (msg) { msg.textContent = '请输入有效的手机号或邮箱地址'; msg.classList.remove('ok'); }
      return;
    }
    accPendingOtp = String(Math.floor(100000 + Math.random() * 900000));
    const otpInput = document.getElementById('acc-otp');
    if (otpInput) otpInput.value = accPendingOtp;
    if (msg) { msg.textContent = `演示验证码已生成：${accPendingOtp}（已自动填入）`; msg.classList.add('ok'); }
    const btn = e.currentTarget;
    btn.disabled = true;
    let left = 30;
    btn.textContent = `${left}s`;
    const timer = setInterval(() => {
      left -= 1;
      if (left <= 0) { clearInterval(timer); btn.disabled = false; btn.textContent = '获取验证码'; }
      else btn.textContent = `${left}s`;
    }, 1000);
  });

  document.getElementById('btn-acc-submit')?.addEventListener('click', async () => {
    const account = (document.getElementById('acc-email')?.value || '').trim();
    const msg = document.getElementById('acc-msg');
    if (!isValidAccount(account)) {
      if (msg) { msg.textContent = '请输入有效的手机号或邮箱地址'; msg.classList.remove('ok'); }
      return;
    }
    if (accMode === 'otp') {
      const code = (document.getElementById('acc-otp')?.value || '').trim();
      if (!/^\d{6}$/.test(code)) {
        if (msg) { msg.textContent = '请输入 6 位数字验证码'; msg.classList.remove('ok'); }
        return;
      }
    } else {
      const pwd = (document.getElementById('acc-pwd')?.value || '').trim();
      if (pwd.length < 6) {
        if (msg) { msg.textContent = '请输入至少 6 位登录密码'; msg.classList.remove('ok'); }
        return;
      }
    }
    const profile = { email: account, nickname: formatAccountNick(account), signedInAt: Date.now() };
    localStorage.setItem(AUTH_KEY, JSON.stringify(profile));
    renderAccountModal();
    await syncAccountCloud(true);
  });

  document.getElementById('btn-acc-sync-now')?.addEventListener('click', () => syncAccountCloud(true));
  document.getElementById('btn-acc-logout')?.addEventListener('click', () => {
    localStorage.removeItem(AUTH_KEY);
    renderAccountModal();
  });

  updateAccountBadge();
  if (loadAccount()) syncAccountCloud(false);
}
bindAccountEvents();

api?.getMenuState?.().then(render).catch(() => {});
api?.onMenuState?.(render);
