import { balance, decorate, COATS, coatPortrait, companionCoatInfo, icon, token } from './desk-ui.js';
import {setupReceipt,checkedToday} from './receipt/dialog.js';
import {resourceKey} from './resource-key.js';
import {monitorResources} from './resource-sync.js';
import { MaoAuth } from './auth.js';
import { createSkillMenu } from './skills/menu.js';
import {updateFlow} from './native-update.js';
import { createUpdateChecker } from './update-checker.js';
import { downloadIndex, syncDownloads } from './download-store.js';

import { bindCursorSite } from './cursor-site.js';

const api = window.maotao;

let currentState = null;
let draggingScale = false;
let updateChecker = null;
let updateModalOpen = false;
const upgrades=updateFlow(api,()=>renderUpdateNotice());

const $ = id => document.getElementById(id);

let receipt;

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
      probe:api.desktopUpdate?()=>api.desktopUpdate('probe'):null,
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
    const doneToday=checkedToday(state);
    clockKeys.textContent = doneToday ? '已打卡' : '打卡下班';
    $('btn-open-clockout')?.classList.toggle('done', doneToday);
    receipt?.update(state);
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
      li.textContent = upgrades?'包含体验改进和问题修复。':'查看官网了解本次更新内容。';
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

  if(upgrades?.paint(addAction,closeUpdateModal,checkAgain))return;
  if (snapshot.status === 'checking') {
    setText('update-title', '正在检查更新');
    setText('update-message', '正在连接更新服务，通常只需几秒。');
  } else if (snapshot.status === 'offline') {
    if(upgrades){
      setText('update-title','暂时无法检查更新');
      setText('update-message','请检查网络或稍后重试，当前版本仍可正常使用。');
      addAction('重新检查','primary',checkAgain);
      addAction('关闭','secondary',closeUpdateModal);
      return;
    }
    setText('update-title', '暂时无法连接官网');
    setText('update-message', '网络暂时不可用，可以稍后重试或直接访问官网。');
    addAction('直接打开官网', 'primary', visitOfficial);
    addAction('重新检查', 'secondary', checkAgain);
  } else if (hasNewer) {
    setText('update-title', upgrades?.demo?'本地更新演练':'发现新版本');
    setText('update-message', `当前版本 v${snapshot.localVersion} → 最新版本 v${release.version}`);
    if(upgrades)addAction(upgrades.demo?'验证测试包':'下载更新','primary',()=>upgrades.download(release.version));
    else addAction('前往官网查看/下载', 'primary', openDownload);
    if (release.forceNotice) return;
    addAction(ignored ? '已忽略此版本' : '忽略此版本', 'secondary', () => {
      if (ignored) return;
      void updateChecker.ignoreLatest();
    }, ignored);
  } else if (snapshot.status === 'current') {
    setText('update-title', '已是最新版本');
    setText('update-message', `当前版本 v${snapshot.localVersion} 已是最新版。`);
    addAction('重新检查', 'primary', checkAgain);
    if(upgrades)addAction('完成','secondary',closeUpdateModal);
    else addAction('访问官网', 'secondary', visitOfficial);
  } else {
    setText('update-title', '检查更新');
    setText('update-message', `当前版本 v${snapshot.localVersion}。`);
    addAction('检查更新', 'primary', checkAgain);
    if(!upgrades)addAction('访问官网', 'secondary', visitOfficial);
  }
}

function openUpdateModal() {
  if (!updateChecker) return;
  updateModalOpen = true;
  $('update-modal').hidden = false;
  renderUpdateNotice();
  $('btn-close-update').focus();
  if(!upgrades?.active())void updateChecker.check({ manual: true });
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

  receipt=setupReceipt(api,()=>currentState,render);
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
        const raw = localStorage.getItem(resourceKey('maotao.fishing.v2'));
        if (raw) { const d = JSON.parse(raw); if (typeof d.autoMode === 'boolean') enabled = d.autoMode; }
      } catch {}
      chkFishAuto.checked = enabled;
      if (txtFishAuto) txtFishAuto.textContent = enabled ? '自动钓' : '手动钓';
      lblFishAuto?.classList.toggle('is-on', enabled);
    };
    syncFishAutoUi();
    window.addEventListener('maotao:resource-switch',syncFishAutoUi);
    window.addEventListener('storage',e=>{if(e.key===resourceKey('maotao.fishing.v2'))syncFishAutoUi()});
    chkFishAuto.addEventListener('change', () => {
      const enabled = chkFishAuto.checked;
      if (txtFishAuto) txtFishAuto.textContent = enabled ? '自动钓' : '手动钓';
      lblFishAuto?.classList.toggle('is-on', enabled);
      try {
        const raw = localStorage.getItem(resourceKey('maotao.fishing.v2'));
        const d = raw ? JSON.parse(raw) : {};
        d.autoMode = enabled;
        localStorage.setItem(resourceKey('maotao.fishing.v2'), JSON.stringify(d));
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
bindCursorSite($('btn-cursor-site'),api);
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
  btn.classList.toggle('restoring',!acc&&!!MaoAuth.service.restoring);
  btn.title = acc ? '我的账户 · ' + acc.nickname : MaoAuth.accountHint();
  setText('auth-label',acc?.nickname || MaoAuth.accountLabel());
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

const resources=monitorResources({
  api,auth:MaoAuth,
  status:s=>setText('resource-status',s),
  refresh:changed=>{
    receipt?.resourcesChanged(changed);
    if(changed)window.dispatchEvent(new Event('maotao:resource-switch'));
    api.getMenuState().then(render).catch(()=>{});
  }
});
if(resources){
  $('resource-row').hidden=$('resource-privacy').hidden=false;
  $('sync-resources').onclick=()=>resources.run();
  window.addEventListener('maotao:award-earned',resources.save);
}

MaoAuth.configure({
  device: renderAccountModal,
  create: kind => api?.openConsole?.('creator-'+kind)
});
MaoAuth.onChange(updateAccountBadge);
MaoAuth.service.onRestoreChange(()=>updateAccountBadge(MaoAuth.getUser()));
updateAccountBadge(MaoAuth.getUser());
$('btn-account-login').onclick = () => MaoAuth.openAccount();
$('btn-acc-sync-now').onclick = importSkinAndCheck;

api?.getMenuState?.().then(render).catch(() => {});
api?.onMenuState?.(render);
