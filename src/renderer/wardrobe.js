const api = window.maotao;
const $ = id => document.getElementById(id);

const CATALOG = {
  head: [
    { id: 'none', name: '不戴头饰', ico: '🚫', price: 0 },
    { id: 'crown', name: '小皇冠', ico: '👑', price: 0 },
    { id: 'headphones', name: '头戴耳机', ico: '🎧', price: 0 },
    { id: 'xmas', name: '圣诞小红帽', ico: '🎅', price: 0 },
    { id: 'antler', name: '驼鹿角头饰', ico: '🦌', price: 0 },
    { id: 'birthday', name: '生日派对帽', ico: '🎉', price: 0 },
    { id: 'sprout', name: '小豆芽', ico: '🌱', price: 10 },
    { id: 'flower', name: '小雏菊', ico: '🌼', price: 10 },
    { id: 'beret', name: '画家贝雷帽', ico: '🎨', price: 15 },
    { id: 'star', name: '星星发卡', ico: '⭐', price: 15 },
    { id: 'fish', name: '小鱼干发夹', ico: '🐟', price: 15 },
    { id: 'retro', name: '复古细梁镜', ico: '👓', price: 15 },
    { id: 'glasses', name: '圆框眼镜', ico: '🤓', price: 15 },
    { id: 'hollybow', name: '圣诞蝴蝶结', ico: '🎀', price: 15 },
    { id: 'rose', name: '嘴叼玫瑰', ico: '🌹', price: 15 },
    { id: 'shades', name: '酷盖墨镜', ico: '🕶️', price: 20 },
    { id: 'wizard', name: '魔法巫师帽', ico: '🧙', price: 20 },
    { id: 'dizzy', name: '晕乎星星', ico: '💫', price: 20 },
    { id: 'shark', name: '鲨鱼头套', ico: '🦈', price: 20 },
    { id: 'bunny', name: '兔耳头套', ico: '🐰', price: 20 },
    { id: 'bear', name: '小熊头套', ico: '🐻', price: 20 },
    { id: 'egg', name: '荷包蛋帽', ico: '🍳', price: 20 },
    { id: 'panda', name: '熊猫头套', ico: '🐼', price: 20 },
    { id: 'chick', name: '小黄鸡头套', ico: '🐥', price: 20 },
    { id: 'frog', name: '青蛙头套', ico: '🐸', price: 20 },
    { id: 'puppy', name: '修勾头套', ico: '🐶', price: 20 },
    { id: 'saltedfish', name: '咸鱼头套', ico: '🐠', price: 20 },
    { id: 'heartarrow', name: '爱心箭穿头', ico: '💘', price: 20 },
    { id: 'halo', name: '天使光环', ico: '😇', price: 25 },
    { id: 'crystalcrown', name: '雪花水晶冠', ico: '❄️', price: 25 },
    { id: 'xmas_star', name: '圣诞星树帽', ico: '🎄', price: 35 },
    { id: 'toastring', name: '吐司圈头套', ico: '🍞', price: 20 },
    { id: 'toasthood', name: '吐司狗头套', ico: '🐶', price: 20 },
    { id: 'applegreen', name: '青苹果头套', ico: '🍏', price: 20 },
    { id: 'applered', name: '红苹果头套', ico: '🍎', price: 20 },
    { id: 'chickenring', name: '炸鸡头套', ico: '🍗', price: 20 },
    { id: 'chestnutring', name: '板栗头套', ico: '🌰', price: 20 },
    { id: 'dragonyellow', name: '黄恐龙头套', ico: '🦖', price: 25 },
    { id: 'dragonpink', name: '粉恐龙头套', ico: '🦕', price: 25 },
    { id: 'pighood', name: '小猪头套', ico: '🐷', price: 20 },
    { id: 'orangehood', name: '橙子头套', ico: '🍊', price: 20 },
    { id: 'persimmonhood', name: '柿子头套', ico: '🍅', price: 20 },
    { id: 'trashbaghood', name: '垃圾袋头套', ico: '🛍️', price: 20 },
    { id: 'carrothood', name: '胡萝卜头套', ico: '🥕', price: 20 }
  ],
  neck: [
    { id: 'none', name: '不戴颈饰', ico: '🚫', price: 0 },
    { id: 'bell', name: '铃铛项圈', ico: '🔔', price: 0 },
    { id: 'xmascape', name: '圣诞披肩', ico: '🧣', price: 0 },
    { id: 'xmasscarf', name: '圣诞飘逸围巾', ico: '🧣', price: 0 },
    { id: 'bowtie', name: '绅士领结', ico: '🎀', price: 15 },
    { id: 'bib', name: '小鱼围兜', ico: '🍼', price: 15 },
    { id: 'lace', name: '蕾丝花边领', ico: '🤍', price: 15 },
    { id: 'pearl', name: '珍珠项链', ico: '📿', price: 15 },
    { id: 'omamori', name: '平安御守', ico: '🏮', price: 15 },
    { id: 'workbadge', name: '摸鱼工牌', ico: '🪪', price: 15 },
    { id: 'scarf', name: '红围巾', ico: '🧣', price: 20 },
    { id: 'camera', name: '复古相机', ico: '📷', price: 20 },
    { id: 'cone', name: '伊丽莎白圈', ico: '🛸', price: 20 },
    { id: 'tie', name: '程序员领带', ico: '👔', price: 25 },
    { id: 'magiccape', name: '星光魔法披风', ico: '✨', price: 25 },
    { id: 'donut', name: '甜甜圈颈圈', ico: '🍩', price: 25 },
    { id: 'butterflywings', name: '琉璃小蝶翼', ico: '🦋', price: 25 },
    { id: 'snowwings', name: '冰晶雪花翼', ico: '❄️', price: 25 },
    { id: 'angelwings', name: '迷你天使翼', ico: '🪽', price: 25 },
    { id: 'xmas_tree', name: '圣诞树披风', ico: '🎄', price: 40 }
  ],
  desk: [
    { id: 'cream', name: '经典奶白', ico: '⌨️', price: 0 },
    { id: 'xmas', name: '圣诞雪夜键盘', ico: '🎄', price: 0, limitedUntil: '2026-12-31' },
    { id: 'matcha', name: '抹茶团子', ico: '🍵', price: 0 },
    { id: 'custom', name: '自定义配色', ico: '🎨', price: 0 },
    { id: 'paw', name: '猫爪奶茶', ico: '🐾', price: 15 },
    { id: 'strawberry', name: '草莓牛奶', ico: '🍓', price: 15 },
    { id: 'sakura', name: '樱花粉韵', ico: '🌸', price: 15 },
    { id: 'obsidian', name: '曜黑机械', ico: '🖤', price: 15 },
    { id: 'ocean', name: '海盐小鱼', ico: '🌊', price: 20 }
  ],
  mouse: [
    { id: 'classic', name: '经典极简鼠标', ico: '🖱️', price: 0 },
    { id: 'cheese', name: '奶酪小老鼠', ico: '🧀', price: 0 },
    { id: 'ladybug', name: '荷叶小瓢虫', ico: '🐞', price: 0 },
    { id: 'orange', name: '水润小橘子', ico: '🍊', price: 0 },
    { id: 'bone', name: '奶酥小骨头', ico: '🦴', price: 0 },
    { id: 'seed', name: '香脆大瓜子', ico: '🌻', price: 0 },
    { id: 'gift', name: '圣诞星光礼盒', ico: '🎁', price: 0 }
  ],
  gamepad: [
    { id: 'cream', name: '奶白手柄', ico: '🎮', price: 0 },
    { id: 'obsidian', name: '曜黑手柄', ico: '🖤', price: 0 },
    { id: 'sakura', name: '樱花粉手柄', ico: '🌸', price: 0 },
    { id: 'ocean', name: '海盐蓝手柄', ico: '🌊', price: 0 },
    { id: 'mint', name: '薄荷绿手柄', ico: '🌿', price: 0 },
    { id: 'taro', name: '香芋紫手柄', ico: '🍇', price: 0 }
  ]
};

const PRESETS_KEY = 'maotao_local_outfit_presets_v1';
let currentSlot = 'head';
let tryonMode = false;
let stateCache = null;
let previewItem = null;
let previewCat = null;
let previewYaw = 0;
let previewDragX = null;
let previousPreviewFrame = 0;

function loadPresets() {
  try { return JSON.parse(localStorage.getItem(PRESETS_KEY) || '[]'); } catch { return []; }
}
function savePresets(list) {
  localStorage.setItem(PRESETS_KEY, JSON.stringify(list.slice(0, 24)));
}
function encodeShareCode(outfit) {
  return 'MT1:' + btoa(unescape(encodeURIComponent(JSON.stringify(outfit))));
}
function decodeShareCode(code) {
  const s = String(code || '').trim();
  if (!s.startsWith('MT1:')) return null;
  try { return JSON.parse(decodeURIComponent(escape(atob(s.slice(4))))); } catch { return null; }
}

function getCurrentColorId() {
  const p = stateCache?.prefs || {};
  return currentSlot === 'neck' ? (p.neckColor || 'auto') : (p.accessoryColor || 'auto');
}

function renderEquippedBar(p) {
  const findName = (slot, id) => (CATALOG[slot]?.find(x => x.id === id)?.name || id);
  $('wd-equipped-bar').innerHTML = `
    <span>当前搭配</span>
    <span class="wd-eq-chip">头饰: ${findName('head', p.accessory)} ${p.accessory !== 'none' ? '<button data-unequip="head">×</button>' : ''}</span>
    <span class="wd-eq-chip">颈部: ${findName('neck', p.neckAccessory)} ${p.neckAccessory !== 'none' ? '<button data-unequip="neck">×</button>' : ''}</span>
    <span class="wd-eq-chip">键盘: ${findName('desk', p.keyboardStyle)}</span>
    <span class="wd-eq-chip">鼠标: ${findName('mouse', p.mouseStyle || 'classic')}</span>
  `;
  $('wd-equipped-bar').querySelectorAll('[data-unequip]').forEach(btn => {
    btn.addEventListener('click', () => {
      const slot = btn.dataset.unequip;
      api?.menuCommand?.({ type: 'wardrobeSelect', value: `${slot}:none` });
    });
  });
}

function renderGrid() {
  if (!stateCache) return;
  const p = stateCache.prefs;
  const w = stateCache.wardrobe || { fish: 0, unlocked: [] };
  const unlocked = new Set(w.unlocked || []);
  const trialKey = stateCache.wardrobeTrial?.itemKey || null;

  $('wd-fish').textContent = String(w.fish ?? 0);
  $('cnt-head').textContent = String(CATALOG.head.length);
  $('cnt-neck').textContent = String(CATALOG.neck.length);
  $('cnt-desk').textContent = String(CATALOG.desk.length);
  $('cnt-mouse').textContent = String(CATALOG.mouse.length);
  if ($('cnt-gamepad')) $('cnt-gamepad').textContent = String(CATALOG.gamepad.length);

  renderEquippedBar(p);

  const cid = getCurrentColorId();
  document.querySelectorAll('#wd-color-bar .wd-cdot').forEach(b => {
    b.classList.toggle('active', b.dataset.cid === cid);
  });

  if (currentSlot === 'presets') {
    $('wd-grid').hidden = true;
    $('wd-presets-pane').hidden = false;
    renderPresets();
    return;
  }
  $('wd-grid').hidden = false;
  $('wd-presets-pane').hidden = true;

  const XMAS_DEADLINE_TS = new Date('2026-12-31T23:59:59').getTime();
  const isXmasOpen = () => Date.now() <= XMAS_DEADLINE_TS;
  const isXmasDeskRedeemed = () => {
    try { return localStorage.getItem('maotao.xmasDeskRedeemed') === '1'; } catch { return false; }
  };
  const items = CATALOG[currentSlot] || [];
  $('wd-grid').innerHTML = items.map(item => {
    const itemKey = `${currentSlot}:${item.id}`;
    const isMouse = currentSlot === 'mouse';
    const isGamepad = currentSlot === 'gamepad';
    const isLimitedXmas = Boolean(item.limitedUntil);
    const xmasRedeemed = isLimitedXmas && (isXmasDeskRedeemed() || unlocked.has(itemKey) || p.keyboardStyle === item.id);
    const xmasExpired = isLimitedXmas && !xmasRedeemed && !isXmasOpen();
    const isOwned = isLimitedXmas
      ? (xmasRedeemed || isXmasOpen())
      : (isMouse || isGamepad || item.price === 0 || unlocked.has(itemKey));
    const isEquipped =
      (currentSlot === 'head' && p.accessory === item.id) ||
      (currentSlot === 'neck' && p.neckAccessory === item.id) ||
      (currentSlot === 'desk' && p.keyboardStyle === item.id) ||
      (currentSlot === 'mouse' && (p.mouseStyle || 'classic') === item.id) ||
      (currentSlot === 'gamepad' && (p.gamepadStyle || 'cream') === item.id);
    const isTrying = trialKey === itemKey;
    const badge = isEquipped
      ? '<span class="wd-badge on">佩戴中</span>'
      : xmasExpired
        ? '<span class="wd-badge price">已截止</span>'
        : isLimitedXmas && !xmasRedeemed
          ? '<span class="wd-badge price">12.31截止</span>'
          : isOwned
            ? '<span class="wd-badge owned">已拥有</span>'
            : `<span class="wd-badge price">🐟 ${item.price}</span>`;
    const subText = isTrying
      ? '试穿中'
      : xmasExpired
        ? '12.31 兑换已截止'
        : isLimitedXmas && !xmasRedeemed
          ? '12.31前免费兑换·永久保留'
          : isOwned
            ? '点击穿戴'
            : (tryonMode ? '点击试穿' : '点击解锁穿戴');
    return `<button type="button" class="wd-card${isEquipped ? ' equipped' : ''}${isTrying ? ' trying' : ''}" data-id="${item.id}" data-owned="${isOwned}" data-expired="${xmasExpired}" data-limited="${isLimitedXmas}">` +
      `${badge}<div class="wd-ico">${item.ico}</div><div class="wd-name">${item.name}</div>` +
      `<div class="wd-sub">${subText}</div></button>`;
  }).join('');

  $('wd-grid').querySelectorAll('.wd-card').forEach(card => {
    card.addEventListener('click', () => {
      const id = card.dataset.id;
      if (card.dataset.expired === 'true') {
        alert('🎄 「圣诞雪夜键盘」限时兑换已于 2026.12.31 截止（已兑换用户永久保留）');
        return;
      }
      if (card.dataset.limited === 'true') {
        try { localStorage.setItem('maotao.xmasDeskRedeemed', '1'); } catch {}
      }
      const syncAfter = (p) => Promise.resolve(p)
        .then(() => api?.getMenuState?.())
        .then(s => { if (s) { stateCache = s; renderGrid(); } })
        .catch(() => {});
      if (currentSlot === 'mouse') {
        syncAfter(api?.menuCommand?.({ type: 'set', key: 'mouseStyle', value: id }));
        return;
      }
      if (currentSlot === 'gamepad') {
        syncAfter(Promise.all([
          api?.menuCommand?.({ type: 'set', key: 'gamepadStyle', value: id }),
          api?.menuCommand?.({ type: 'set', key: 'gamepadMode', value: 'gamepad' })
        ]));
        return;
      }
      const itemKey = `${currentSlot}:${id}`;
      const isOwned = card.dataset.owned === 'true';
      if (!isOwned) {
        openItemPreview(itemKey);
        return;
      }
      if (tryonMode && !isOwned) {
        syncAfter(api?.menuCommand?.({ type: 'wardrobePreview', value: { itemKey, colorId: getCurrentColorId() } }));
      } else {
        syncAfter(api?.menuCommand?.({ type: 'wardrobeSelect', value: itemKey, colorId: getCurrentColorId() }));
      }
    });
  });
}

function itemOptions() {
  const p = stateCache?.prefs || {};
  const item = previewItem;
  const options = {
    coat: p.coat || 'maotao',
    customCat: p.customCat || null,
    furLength: p.furLength || 'auto',
    eyeColor: p.eyeColor || 'auto',
    eyeHighlight: p.eyeHighlight || 'sparkle',
    eyeStyle: p.eyeStyle || 'auto',
    showWhiskers: p.showWhiskers !== false,
    pawGloves: p.pawGloves || 'auto',
    showKeyboard: false,
    showMouse: false,
    showMug: false
  };
  if (item.slot === 'head') {
    options.accessory = item.id;
    options.accessoryColor = getCurrentColorId();
    options.neckAccessory = p.neckAccessory || 'none';
    options.neckColor = p.neckColor || 'auto';
  } else if (item.slot === 'neck') {
    options.accessory = p.accessory || 'none';
    options.accessoryColor = p.accessoryColor || 'auto';
    options.neckAccessory = item.id;
    options.neckColor = getCurrentColorId();
  } else {
    options.accessory = p.accessory || 'none';
    options.accessoryColor = p.accessoryColor || 'auto';
    options.neckAccessory = p.neckAccessory || 'none';
    options.neckColor = p.neckColor || 'auto';
    options.showKeyboard = true;
    options.showMouse = true;
    options.keyboardStyle = item.id === 'neon' ? (p.keyboardStyle || 'cream') : item.id;
    options.keyboardNeon = item.id === 'neon';
  }
  return options;
}

let previewModeDesk = false;
function updatePreviewCat() {
  const stage = $('wd-preview-stage');
  const wantDesk = previewItem?.slot === 'desk';
  const hint = document.querySelector('.wd-preview-hint');
  if (hint) hint.textContent = wantDesk ? '3D 键盘预览 · 拖动可调整角度' : '小猫会自动旋转，拖动可调整角度';
  if (previewCat && previewModeDesk !== wantDesk) {
    previewCat.destroy?.();
    previewCat = null;
  }
  if (!previewCat && typeof window.createCat === 'function') {
    previewModeDesk = wantDesk;
    previewCat = window.createCat(stage, {
      previewOnly: true,
      showDeskInPreview: wantDesk,
      ...itemOptions()
    });
    previewCat?.setOrbitYaw?.(wantDesk ? 0 : previewYaw);
  } else {
    previewCat?.setOptions?.(itemOptions());
  }
}

function renderItemPreview() {
  if (!previewItem || !stateCache) return;
  const { item, key } = previewItem;
  const fish = Number(stateCache.wardrobe?.fish || 0);
  $('wd-preview-icon').textContent = item.ico;
  $('wd-preview-name').textContent = item.name;
  $('wd-preview-cost').textContent = `需要 🐟 ${item.price}`;
  $('wd-preview-balance').textContent = `现有 🐟 ${fish}`;
  const buy = $('wd-preview-buy');
  buy.disabled = fish < item.price;
  buy.textContent = fish < item.price ? '鱼币不足' : '确认购买';
  buy.dataset.itemKey = key;
  updatePreviewCat();
}

async function openItemPreview(itemKey) {
  const [slot, id] = itemKey.split(':');
  const item = CATALOG[slot]?.find(entry => entry.id === id);
  if (!item) return;
  previewItem = { slot, id, item, key: itemKey };
  $('wd-preview').hidden = false;
  renderItemPreview();
  await api?.menuCommand?.({ type: 'wardrobePreview', value: { itemKey, colorId: getCurrentColorId() } });
}

async function closeItemPreview() {
  $('wd-preview').hidden = true;
  previewItem = null;
  previewCat?.destroy?.();
  previewCat = null;
  await api?.menuCommand?.({ type: 'wardrobePreview', value: 'cancel' });
}

function rotatePreview(now) {
  requestAnimationFrame(rotatePreview);
  if (!previewCat || previewDragX !== null) {
    previousPreviewFrame = now;
    return;
  }
  const elapsed = previousPreviewFrame ? Math.min(now - previousPreviewFrame, 50) : 0;
  previousPreviewFrame = now;
  previewYaw = (previewYaw + elapsed * 0.00025) % (Math.PI * 2);
  previewCat.setOrbitYaw?.(previewYaw);
}

function renderPresets() {
  const list = loadPresets();
  const box = $('preset-list');
  if (!list.length) {
    box.innerHTML = '<div class="wd-sub">还没有保存套装，点击上方「存下套装」记录当前搭配。</div>';
    return;
  }
  box.innerHTML = list.map((it, idx) =>
    `<div class="wd-preset-item"><strong>${it.name}</strong><div class="acts">` +
    `<button type="button" class="wd-btn-outline" data-apply="${idx}">换上</button>` +
    `<button type="button" class="wd-btn-outline" data-copy="${idx}">复制分享码</button>` +
    `<button type="button" class="wd-btn-outline" data-del="${idx}">删除</button></div></div>`
  ).join('');
  box.querySelectorAll('[data-apply]').forEach(b => b.addEventListener('click', () => {
    const it = loadPresets()[Number(b.dataset.apply)];
    if (it) applyOutfit(it.outfit);
  }));
  box.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', () => {
    const it = loadPresets()[Number(b.dataset.copy)];
    if (it) {
      navigator.clipboard?.writeText(encodeShareCode(it.outfit)).catch(() => {});
      $('preset-msg').textContent = `已复制「${it.name}」的 MT1: 分享码`;
    }
  }));
  box.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => {
    const next = loadPresets().filter((_, i) => i !== Number(b.dataset.del));
    savePresets(next);
    renderPresets();
  }));
}

function applyOutfit(outfit) {
  if (!outfit) return;
  if (outfit.coat) api?.menuCommand?.({ type: 'set', key: 'coat', value: outfit.coat });
  if (outfit.accessory) api?.menuCommand?.({ type: 'wardrobeSelect', value: `head:${outfit.accessory}`, colorId: outfit.accessoryColor || 'auto' });
  if (outfit.neckAccessory) api?.menuCommand?.({ type: 'wardrobeSelect', value: `neck:${outfit.neckAccessory}`, colorId: outfit.neckColor || 'auto' });
  if (outfit.keyboardStyle) api?.menuCommand?.({ type: 'wardrobeSelect', value: `desk:${outfit.keyboardStyle}` });
  if (outfit.mouseStyle) api?.menuCommand?.({ type: 'set', key: 'mouseStyle', value: outfit.mouseStyle });
  $('preset-msg').textContent = '已应用搭配（未解锁装扮自动保持原样）';
}

function bindEvents() {
  $('wd-preview-cancel').addEventListener('click', closeItemPreview);
  $('wd-preview-close').addEventListener('click', closeItemPreview);
  $('wd-preview').addEventListener('click', e => {
    if (e.target === $('wd-preview')) closeItemPreview();
  });
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !$('wd-preview').hidden) closeItemPreview();
  });
  $('wd-preview-stage').addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    previewDragX = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
  });
  $('wd-preview-stage').addEventListener('pointermove', e => {
    if (previewDragX === null) return;
    previewYaw += (e.clientX - previewDragX) * 0.014;
    previewDragX = e.clientX;
    previewCat?.setOrbitYaw?.(previewYaw);
  });
  $('wd-preview-stage').addEventListener('pointerup', () => { previewDragX = null; });
  $('wd-preview-stage').addEventListener('pointercancel', () => { previewDragX = null; });
  $('wd-preview-buy').addEventListener('click', async e => {
    const itemKey = e.currentTarget.dataset.itemKey;
    if (!itemKey || e.currentTarget.disabled) return;
    await api?.menuCommand?.({ type: 'wardrobeSelect', value: itemKey, colorId: getCurrentColorId() });
    const next = await api?.getMenuState?.();
    if (next) {
      stateCache = next;
      renderGrid();
      const unlocked = new Set(next.wardrobe?.unlocked || []);
      if (unlocked.has(itemKey)) closeItemPreview();
      else renderItemPreview();
    }
  });
  document.querySelectorAll('#wd-slots .wd-slot').forEach(btn => {
    btn.addEventListener('click', () => {
      currentSlot = btn.dataset.slot;
      document.querySelectorAll('#wd-slots .wd-slot').forEach(b => b.classList.toggle('active', b === btn));
      renderGrid();
    });
  });

  document.querySelectorAll('#wd-color-bar .wd-cdot').forEach(btn => {
    btn.addEventListener('click', () => {
      const key = currentSlot === 'neck' ? 'neckColor' : 'accessoryColor';
      api?.menuCommand?.({ type: 'set', key, value: btn.dataset.cid });
    });
  });

  const syncTryonUI = () => {
    $('btn-tryon-toggle').classList.toggle('active', tryonMode);
    $('wd-tryon-dock').hidden = !tryonMode;
    if (!tryonMode) api?.menuCommand?.({ type: 'wardrobePreview', value: 'cancel' });
    renderGrid();
  };
  $('btn-tryon-toggle').addEventListener('click', () => { tryonMode = !tryonMode; syncTryonUI(); });
  $('btn-tryon-reset').addEventListener('click', () => api?.menuCommand?.({ type: 'wardrobePreview', value: 'cancel' }));
  $('btn-tryon-done').addEventListener('click', () => { tryonMode = false; syncTryonUI(); });

  $('btn-save-preset').addEventListener('click', () => {
    const p = stateCache?.prefs || {};
    const list = loadPresets();
    const name = ($('preset-name').value || '').trim() || `套装 ${list.length + 1}`;
    list.unshift({
      name,
      outfit: {
        coat: p.coat, accessory: p.accessory, accessoryColor: p.accessoryColor,
        neckAccessory: p.neckAccessory, neckColor: p.neckColor,
        keyboardStyle: p.keyboardStyle, mouseStyle: p.mouseStyle
      }
    });
    savePresets(list);
    $('preset-name').value = '';
    $('preset-msg').textContent = `已保存「${name}」`;
    renderPresets();
  });

  $('btn-import-code').addEventListener('click', () => {
    const decoded = decodeShareCode($('preset-code').value);
    if (!decoded) {
      $('preset-msg').textContent = '分享码格式无效（需以 MT1: 开头）';
      return;
    }
    applyOutfit(decoded);
    $('preset-code').value = '';
  });

  window.addEventListener('beforeunload', () => {
    if (tryonMode) api?.menuCommand?.({ type: 'wardrobePreview', value: 'cancel' });
  });
}

bindEvents();
requestAnimationFrame(rotatePreview);
api?.getMenuState?.().then(s => { stateCache = s; renderGrid(); }).catch(() => {});
api?.onMenuState?.(s => {
  stateCache = s;
  renderGrid();
  renderItemPreview();
});
api?.onPreferences?.(() => api?.getMenuState?.().then(s => { if (s) { stateCache = s; renderGrid(); renderItemPreview(); } }).catch(() => {}));
