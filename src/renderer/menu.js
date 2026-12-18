import { balance, decorate, COATS, coatPortrait, companionCoatInfo, icon, token } from './desk-ui.js';
import { MaoAuth } from './auth.js';
import { createSkillMenu } from './skills/menu.js';
import { createUpdateChecker } from './update-checker.js';
import { downloadIndex, syncDownloads } from './download-store.js';

const api = window.maotao;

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

// Both cats share a portrait grid. Only the trigger that opened it decides which preference to set.
const coatGrid = $('pet-dropdown');
const mainPicker = $('btn-pet-picker');
const companionPicker = $('btn-companion-picker');
let openPicker = null;

function closeCoats(restoreFocus = false) {
  if (!openPicker) return;
  openPicker.setAttribute('aria-expanded', 'false');
  coatGrid.hidden = true;
  if (restoreFocus) openPicker.focus({ preventScroll: true });
  openPicker = null;
}

function renderCoats(p) {
  const main = COATS.find(c => c.id === p.coat) || COATS[0];
  const companion = companionCoatInfo(p.companionCoat);
  for (const [prefix, info] of [['pet', main], ['companion', companion]]) {
    const portrait = $(prefix + '-dot');
    if (portrait.dataset.portrait === info.id) continue;
    portrait.dataset.portrait = info.id;
    portrait.src = 'wardrobe-assets/coat-' + info.id + '.webp';
    $(prefix + '-name').textContent = info.name;
  }
  mainPicker.setAttribute('aria-label', '主猫花色，' + main.name);
  companionPicker.setAttribute('aria-label', '陪伴小猫花色，' + companion.name);
  companionPicker.title = p.companionEnabled ? '切换陪伴小猫的花色' : '预选花色，开启双猫陪伴后显示';
  if (!openPicker) return;
  const current = openPicker === companionPicker ? companion : main;
  const caption = p.companionEnabled ? '陪伴小猫花色' : '陪伴小猫花色 · 开启双猫陪伴后显示';
  if ($('coat-caption').textContent !== caption) $('coat-caption').textContent = caption;
  if (coatGrid.dataset.active === current.id) return;
  coatGrid.dataset.active = current.id;
  for (const option of coatGrid.querySelectorAll('button')) {
    const active = option.dataset.coat === current.id;
    option.classList.toggle('active', active);
    option.setAttribute('aria-pressed', String(active));
  }
}

function bindCoatGrid() {
  const scroller = $('qc-scroll');
  let pickerScrollTop = 0;
  coatGrid.innerHTML = '<span id="coat-caption"></span>' + COATS.map(c =>
    `<button type="button" class="qc-pet-opt" data-coat="${c.id}">${coatPortrait(c)}<span>${c.name}</span></button>`
  ).join('');
  for (const trigger of [mainPicker, companionPicker]) {
    trigger.addEventListener('click', () => {
      const wasOpen = openPicker === trigger;
      closeCoats();
      if (wasOpen) return;
      openPicker = trigger;
      pickerScrollTop = scroller.scrollTop;
      const second = trigger === companionPicker;
      trigger.setAttribute('aria-expanded', 'true');
      trigger.after(coatGrid);
      coatGrid.classList.toggle('for-companion', second);
      coatGrid.setAttribute('aria-label', second ? '陪伴小猫花色' : '主猫花色');
      renderCoats(currentState?.prefs || {});
      // Open toward the larger free area on short screens, without changing the menu height.
      const rect = trigger.getBoundingClientRect();
      const below = innerHeight - rect.bottom;
      const above = below < 292 && rect.top > below;
      coatGrid.style.maxHeight = Math.max(0, (above ? rect.top : below) - 15) + 'px';
      coatGrid.style.top = above ? 'auto' : rect.bottom + 5 + 'px';
      coatGrid.style.bottom = above ? innerHeight - rect.top + 5 + 'px' : 'auto';
      coatGrid.hidden = false;
      const selected = coatGrid.querySelector('.active');
      selected.focus({ preventScroll: true });
      coatGrid.scrollTop = selected.offsetTop - (coatGrid.clientHeight - selected.offsetHeight) / 2;
    });
  }
  coatGrid.addEventListener('click', e => {
    const option = e.target.closest('button[data-coat]');
    if (!option || !openPicker) return;
    const key = openPicker === companionPicker ? 'companionCoat' : 'coat';
    closeCoats(true);
    if (currentState?.prefs[key] !== option.dataset.coat) setPref(key, option.dataset.coat);
  });
  const dismiss = e => {
    if (openPicker && !e.target.closest('[aria-controls="pet-dropdown"], #pet-dropdown')) closeCoats();
  };
  document.addEventListener('click', dismiss);
  document.addEventListener('focusin', dismiss);
  window.addEventListener('blur', () => closeCoats());
  window.addEventListener('resize', () => closeCoats());
  scroller.addEventListener('scroll', () => {
    if (openPicker === companionPicker && Math.abs(scroller.scrollTop - pickerScrollTop) > 1) closeCoats();
  });
}

function render(state) {
  if (!state || !state.prefs) return;
  currentState = state;
  skillMenu.update(state);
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

  renderCoats(p);
  balance($('fish-balance'),w.fish);
  $('btn-open-wardrobe').toggleAttribute('data-long',w.fish>=10000);
  $('sel-eye-style').value = p.eyeStyle || 'auto';
  $('sel-eye-color').value = p.eyeColor || 'auto';
  $('sel-fur-length').value = p.furLength || 'auto';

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
  $('tile-snow').title='滚两个雪球，长按拖到一起堆雪人。点按雪人或玩偶看动作，连点三次一起庆祝。可在交互显示中选玩偶和推雪机';
  $('snow-scope').hidden=!p.snowEnabled;
  for(const b of document.querySelectorAll('[data-snow-mode]')){
    b.classList.toggle('active',b.dataset.snowMode===(p.snowMode||'screen'));
  }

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
  const clicks = Number(stats.clicks || 0);
  const count = n => n >= 10000 ? (n / 10000).toFixed(1) + '万' : n.toLocaleString();
  $('today-keys').textContent = `${count(kCount)}键`;
  $('today-clicks').textContent = `${count(clicks)}点`;
  $('btn-open-typing').title = `今日敲键 ${kCount.toLocaleString()} 次，点击 ${clicks.toLocaleString()} 次`;
  const clockKeys = $('clockout-keys');
  if (clockKeys) {
    const todayStr = getLocalTodayKey();
    let doneToday = false;
    try { doneToday = localStorage.getItem('maotao.clockOutDate') === todayStr; } catch {}
    clockKeys.textContent = doneToday ? '已打卡' : '打卡下班';
    $('btn-open-clockout')?.classList.toggle('done', doneToday);
    if(!$('clockout-modal').hidden)$('co-fish').innerHTML = Number(w.fish||0)+' '+token;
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
  muteBtn.innerHTML=icon(p.sound?'volume':'mute');
  muteBtn.setAttribute('aria-label',p.sound?'全局静音':'开启声音');
  muteBtn.title=muteBtn.getAttribute('aria-label');

  // Status pills
  $('pill-top').classList.toggle('active', Boolean(p.top));
  $('pill-through').classList.toggle('active', Boolean(p.clickThrough));
  $('pill-privacy').classList.toggle('active', Boolean(p.privacyMode));
  $('pill-auto-edge-snap').classList.toggle('active', p.autoEdgeSnap !== false);
  for(const b of document.querySelectorAll('.qc-pill,.qc-seg button,#tile-snow,#tile-rest')) {
    b.setAttribute('aria-pressed',String(b.classList.contains('active')));
  }
}

function setText(id, value) {
  const element = $(id);
  if (element) element.textContent = value || '';
}

function formatCheckedAt(value) {
  const date = new Date(value || '');
  return Number.isNaN(date.getTime()) ? '' : `上次检查：${date.toLocaleString('zh-CN', { hour12: false })}`;
}

function renderAccountVersion(snapshot = updateChecker?.snapshot()) {
  let label = '尚未检查';
  if (snapshot) {
    const current = 'v' + snapshot.localVersion;
    if (snapshot.checking) label = '正在检查…';
    else if (snapshot.status === 'offline') label = current + ' · 离线';
    else if (snapshot.updateAvailable) label = '新版本 v' + snapshot.latest.version;
    else if (snapshot.status === 'current') label = current + ' · 已是最新';
    else label = '当前 ' + current;
  }
  setText('acc-ver-status', label);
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

  renderAccountVersion(snapshot);
  const syncButton = $('btn-acc-sync-now');
  if (syncButton) syncButton.disabled = snapshot.checking;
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
    if (e.target.id === 'qc-scroll' && e.offsetX >= e.target.clientWidth) return;
    if (e.target.closest('button, input, select, label, a, .qc-note-row, .qc-card-head, .qc-pet-dropdown')) return;
    api?.menuDragStart?.();
  });
  window.addEventListener('mouseup', () => api?.menuDragEnd?.());
  window.addEventListener('blur', () => api?.menuDragEnd?.());

  bindCoatGrid();

  // Open independent windows
  $('btn-open-wardrobe').addEventListener('click', () => api?.openWardrobe?.());
  $('btn-open-console').addEventListener('click', () => api?.openConsole?.('appearance'));
  $('btn-open-studio').addEventListener('click', () => api?.openConsole?.('studio'));
  $('btn-open-notes').addEventListener('click',()=>api?.openNotes?.());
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
    renderReceiptCatLogoPng(s.prefs?.coat || 'silvertabby', s.prefs?.customCat, receiptTheme);
    $('clockout-date').textContent = `${todayStr.replace(/-/g, '.')} · NO.${todayStr.replace(/-/g, '')}`;
    $('co-keys').textContent = `${keys.toLocaleString()} 次`;
    $('co-clicks').textContent = `${clicks.toLocaleString()} 次`;
    $('co-focus').textContent = `${focus} 轮`;
    $('co-caught').textContent = `${caught} 尾`;
    $('co-fish').innerHTML = Number(fish)+' '+token;
    $('co-stamp').hidden = !done;
    const btnDo = $('btn-do-clockout');
    btnDo.disabled = done;
    btnDo.innerHTML = done ? '✓ 今日已打卡下班' : '打卡下班 +10 '+token;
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
      renderReceiptCatLogoPng(currentState?.prefs?.coat || 'silvertabby', currentState?.prefs?.customCat, receiptTheme);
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
    if($('btn-do-clockout').disabled)return;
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
    drawReceiptCatHeadLogo(g, 88, 80, 48, s.prefs?.coat || 'silvertabby', s.prefs?.customCat, receiptTheme === 'ink');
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
  $('btn-open-fishing')?.addEventListener('click', () => {
    api?.openFishing?.();
  });
  for(const b of document.querySelectorAll('[data-scene]')){
    b.onclick=async()=>{
      try{await api.openScene(b.dataset.scene);}
      catch{b.title='场景正在打开，请稍后再试';}
    };
  }
  for(const b of document.querySelectorAll('[data-play]')) {
    b.onclick=()=>{
      api.menuCommand({type:'perform',value:b.dataset.play});
      api.closeMenu?.();
    };
  }
  const idlePlay=$('chk-idle-play');
  idlePlay.checked=localStorage.getItem('maotao.idlePlay')!=='off';
  idlePlay.onchange=()=>localStorage.setItem('maotao.idlePlay',idlePlay.checked?'on':'off');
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
      if (txtFishAuto) txtFishAuto.textContent = enabled ? '自动钓' : '手动钓';
      lblFishAuto?.classList.toggle('is-on', enabled);
    };
    syncFishAutoUi();
    window.addEventListener('storage',e=>{if(e.key==='maotao.fishing.v2')syncFishAutoUi()});
    chkFishAuto.addEventListener('change', () => {
      const enabled = chkFishAuto.checked;
      if (txtFishAuto) txtFishAuto.textContent = enabled ? '自动钓' : '手动钓';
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
  $('clear-snowmen').onclick=()=>{
    const snow=new BroadcastChannel('maotao.desktop.snow');
    snow.postMessage({kind:'clearPlay'});
    snow.close();
  };
  for(const b of document.querySelectorAll('[data-snow-mode]')){
    b.onclick=()=>setPref('snowMode',b.dataset.snowMode);
  }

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
  // An unlit control always turns sound on, including after global mute.
  function toggleSound(key) {
    const p=currentState?.prefs || {};
    const on=Boolean(p.sound && p[key] && p[key]!=='off');
    if (!p.sound) setPref('sound',true);
    const tone=p.mouseSound && p.mouseSound!=='off' ? p.mouseSound : 'crisp';
    setPref(key,key==='mouseSound'?(on?'off':tone):!on);
  }
  $('pill-keysound').addEventListener('click',()=>toggleSound('keySound'));
  $('pill-mousesound').addEventListener('click',()=>toggleSound('mouseSound'));
  $('pill-purr').addEventListener('click',()=>toggleSound('purrSound'));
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
    if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return;
    if (openPicker) { closeCoats(true); return; }
    if (!$('clockout-modal').hidden) { $('btn-close-clockout').click(); return; }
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

decorate();
const skillMenu=createSkillMenu({api,setPref,closeCoats});
bindEvents();

const SKINS_KEY = 'maotao.syncedSkins.v1';
function loadSyncedSkins() {
  try {
    const arr = JSON.parse(localStorage.getItem(SKINS_KEY) || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch { return []; }
}
function updateAccountBadge(acc) {
  const btn = $('btn-account-login');
  btn.classList.toggle('signed',!!acc);
  btn.title = acc ? '我的账户 · ' + acc.nickname : '登录或注册毛桃账号';
  setText('auth-label',acc?.nickname || '登录');
  if(!acc){$('acc-skin-code').value='';setText('acc-user-msg','')}
}
function renderAccountModal() {
  setText('acc-skin-count',loadSyncedSkins().length+' 套');
  updateDownloadedCount();
  renderAccountVersion();
}
async function updateDownloadedCount() {
  const user=MaoAuth.getUser();
  if (!user || !api?.openConsole) return;
  try {
    const account=await MaoAuth.service.deviceAccount();
    const all=account ? await downloadIndex(account) : [];
    if (user!==MaoAuth.getUser()) return;
    const saved=all.filter(row=>!row.removed);
    setText('acc-skin-count',(loadSyncedSkins().length+saved.length)+' 套');
    for (const type of ['pet','keyboard']) {
      const label=type==='pet'?'官网皮肤':'官网键盘';
      setText('acc-download-'+type,label+' '+saved.filter(row=>row.kind===type).length);
    }
  } catch { /* A storage failure must not interrupt sign-in or update checks. */ }
}

// Preload on sign-in, startup and returning to the menu. Never poll on a keypress.
let lastDownloadCheck=0, checkingAccount=null;
async function receiveDownloads() {
  const user=MaoAuth.getUser();
  if (!api?.openConsole || !user?.publicId || checkingAccount===user ||
      Date.now()-lastDownloadCheck<15000) return;
  checkingAccount=user;
  const valid=()=>user===MaoAuth.getUser();
  try {
    const owner=await MaoAuth.service.deviceAccount();
    if (!owner || !valid()) return;
    const rows=await downloadIndex(owner);
    if (!window.MaoDesign) await import('../../assets/pet/third-party/7paws/design-engine.js');
    if (!window.MaoPlaza) await import('../../assets/pet/third-party/7paws/plaza-data.js');
    const P=window.MaoPlaza, coats=COATS.map(c=>c.id);
    await syncDownloads({
      service:MaoAuth.service,owner,publicId:user.publicId,valid,
      cursor:rows.reduce((max,row)=>Math.max(max,row.revision),0),
      decode:(kind,data)=>P.part(P.merge(window.MaoDesign.defaults(),data,kind,coats),kind),
      onSaved:()=>{}
    });
    if(valid()) updateDownloadedCount();
  } catch { /* Retry on focus. The workshop also checks on open and offers manual retry. */ }
  finally {
    if(checkingAccount===user) checkingAccount=null;
    if(valid()) lastDownloadCheck=Date.now();
  }
}
$('acc-downloads').hidden=!api?.openConsole;
for(const kind of ['pet','keyboard']) $('acc-download-'+kind).onclick=()=>api?.openConsole?.('downloads-'+kind);
window.addEventListener('focus',receiveDownloads);
window.addEventListener('online',()=>{lastDownloadCheck=0;receiveDownloads()});
MaoAuth.onChange(()=>{ lastDownloadCheck=0;receiveDownloads(); });
MaoAuth.ready.then(receiveDownloads);
async function importSkinAndCheck() {
  const msgEl = document.getElementById('acc-user-msg');
  const setMsg = (txt, ok = false) => {
    if (!msgEl) return;
    msgEl.textContent = txt;
    msgEl.classList.toggle('ok', ok);
  };
  setMsg('正在检查官网版本…');
  // 1. Optional MT1 share code import
  const codeInput = document.getElementById('acc-skin-code');
  const codeVal = (codeInput?.value || '').trim();
  let skins = loadSyncedSkins();
  if (codeVal && !codeVal.startsWith('MT1:')) return setMsg('请输入 MT1: 开头的皮肤分享码。');
  if (codeVal) {
    try {
      const payload = JSON.parse(decodeURIComponent(escape(atob(codeVal.slice(4)))));
      if (!payload?.customCat && !COATS.some(c => c.id === payload?.coat)) return setMsg('未识别到有效花色。');
      if (payload && typeof payload === 'object') {
        const entry = { id: `mt_${Date.now()}`, name: payload.name || '官网导入皮肤', data: payload, syncedAt: Date.now() };
        skins.unshift(entry);
        localStorage.setItem(SKINS_KEY, JSON.stringify(skins.slice(0, 32)));
        if (payload.customCat) await api?.menuCommand?.({ type: 'set', key: 'customCat', value: payload.customCat });
        setPref('coat', payload.customCat ? 'custom' : payload.coat);
        if (codeInput) codeInput.value = '';
      }
    } catch {
      setMsg('皮肤分享码格式无效，请检查 MT1: 前缀');
      return;
    }
  }
  // Automatic checks run once in the pet window. Explicit sync uses the menu checker.
  const result = await updateChecker?.check({ manual: true });
  renderAccountModal();
  const hint = result?.status === 'offline' ? ' · 暂时无法连接官网' : '';
  setMsg(`分享码导入 ${loadSyncedSkins().length} 套${hint}`, !hint);
}

MaoAuth.configure({
  device: renderAccountModal,
  create: kind => api?.openConsole?.('creator-'+kind)
});
MaoAuth.onChange(updateAccountBadge);
updateAccountBadge(MaoAuth.getUser());
$('btn-account-login').onclick = () => MaoAuth.openAccount();
$('btn-acc-sync-now').onclick = importSkinAndCheck;

api?.getMenuState?.().then(render).catch(() => {});
api?.onMenuState?.(render);
