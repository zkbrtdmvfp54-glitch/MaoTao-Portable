const api = window.maotao;
const SAVE_KEY = 'maotao_pizza_save_v1';

const wardrobe = {
  coats: [
    { id: 'silvertabby', name: '银虎斑（毛桃）', cost: 0 },
    { id: 'solidblack', name: '黑猫', cost: 0 },
    { id: 'black', name: '奶牛猫', cost: 20 },
    { id: 'orange', name: '橘猫', cost: 25 },
    { id: 'bluegrey', name: '蓝灰猫', cost: 25 },
    { id: 'white', name: '白猫', cost: 25 },
    { id: 'calico', name: '三花猫', cost: 35 },
    { id: 'siamese', name: '暹罗猫', cost: 35 },
    { id: 'ragdoll', name: '布偶猫', cost: 40 },
    { id: 'lihua', name: '狸花猫', cost: 35 },
    { id: 'goldenshaded', name: '金渐层', cost: 45 },
    { id: 'silvershaded', name: '银渐层', cost: 45 }
  ],
  hats: [
    { id: 'none', name: '不戴', cost: 0 },
    { id: 'headphones', name: '经典头戴', cost: 0 },
    { id: 'chefhat', name: '厨师帽', cost: 0 },
    { id: 'crown', name: '迷你皇冠', cost: 0 },
    { id: 'xmas', name: '圣诞帽', cost: 0 },
    { id: 'birthday', name: '生日派对帽', cost: 0 },
    { id: 'sprout', name: '小嫩芽', cost: 10 },
    { id: 'flower', name: '小雏菊', cost: 10 },
    { id: 'beret', name: '画家贝雷帽', cost: 15 },
    { id: 'star', name: '伴星发卡', cost: 15 },
    { id: 'fish', name: '嘴叼鱼干', cost: 15 },
    { id: 'retro', name: '复古细梁', cost: 15 },
    { id: 'glasses', name: '金丝眼镜', cost: 15 },
    { id: 'shades', name: '酷盖墨镜', cost: 20 },
    { id: 'wizard', name: '巫师尖帽', cost: 20 },
    { id: 'dizzy', name: '眩晕星星', cost: 20 },
    { id: 'halo', name: '天使光环', cost: 25 },
    { id: 'shark', name: '小鲨鱼头套', cost: 20 },
    { id: 'bunny', name: '兔兔头套', cost: 20 },
    { id: 'bear', name: '小熊头套', cost: 20 },
    { id: 'egg', name: '荷包蛋头套', cost: 20 },
    { id: 'panda', name: '熊猫头套', cost: 20 },
    { id: 'chick', name: '小鸡头套', cost: 20 },
    { id: 'frog', name: '青蛙头套', cost: 20 },
    { id: 'puppy', name: '小狗头套', cost: 20 },
    { id: 'saltedfish', name: '咸鱼头套', cost: 20 },
    { id: 'crystalcrown', name: '雪花水晶冠', cost: 25 },
    { id: 'hollybow', name: '冬青蝴蝶结', cost: 15 },
    { id: 'heartarrow', name: '爱心箭穿头', cost: 20 },
    { id: 'rose', name: '嘴叼玫瑰', cost: 15 },
    { id: 'xmas_star', name: '圣诞星帽子', cost: 35 }
  ],
  necks: [
    { id: 'none', name: '不戴', cost: 0 },
    { id: 'bell', name: '铃铛项圈', cost: 0 },
    { id: 'bowtie', name: '小领结', cost: 15 },
    { id: 'bib', name: '小鱼围兜', cost: 15 },
    { id: 'lace', name: '蕾丝领', cost: 15 },
    { id: 'pearl', name: '珍珠项链', cost: 15 },
    { id: 'scarf', name: '暖冬围巾', cost: 20 },
    { id: 'tie', name: '程序员领带', cost: 25 },
    { id: 'omamori', name: '招财御守', cost: 15 },
    { id: 'workbadge', name: '摸鱼工牌', cost: 15 },
    { id: 'camera', name: '复古相机', cost: 20 },
    { id: 'magiccape', name: '魔法披风', cost: 25 },
    { id: 'xmascape', name: '圣诞斗篷', cost: 0 },
    { id: 'butterflywings', name: '琉璃蝶翼', cost: 25 },
    { id: 'snowwings', name: '冰晶雪翼', cost: 25 },
    { id: 'angelwings', name: '天使羽翼', cost: 25 },
    { id: 'cone', name: '伊丽莎白圈', cost: 20 },
    { id: 'donut', name: '甜甜圈颈圈', cost: 25 },
    { id: 'xmas_tree', name: '圣诞树衣服', cost: 40 }
  ]
};

const defaultSave = {
  coins: 0, pies: 0, coat: 'solidblack', hat: 'headphones', neck: 'none', scale: 1,
  unlockedCoats: ['silvertabby', 'solidblack'],
  unlockedHats: ['none', 'headphones', 'chefhat', 'crown', 'xmas', 'birthday'],
  unlockedNecks: ['none', 'bell', 'xmascape']
};

let save = null;
const els = {
  header: document.getElementById('drag-header'),
  closeBtn: document.getElementById('close-btn'),
  coinCount: document.getElementById('coin-count'),
  panel: document.getElementById('panel-content')
};

function copy(v) { return JSON.parse(JSON.stringify(v)); }

function loadSave() {
  const result = copy(defaultSave);
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (raw && typeof raw === 'object') {
      if (Number.isSafeInteger(raw.coins) && raw.coins >= 0) result.coins = raw.coins;
      if (Number.isSafeInteger(raw.pies) && raw.pies >= 0) result.pies = raw.pies;
      if (Array.isArray(raw.unlockedCoats)) result.unlockedCoats = [...new Set([...result.unlockedCoats, ...raw.unlockedCoats.filter(id => wardrobe.coats.some(x => x.id === id))])];
      if (Array.isArray(raw.unlockedHats)) result.unlockedHats = [...new Set([...result.unlockedHats, ...raw.unlockedHats.filter(id => wardrobe.hats.some(x => x.id === id))])];
      if (Array.isArray(raw.unlockedNecks)) result.unlockedNecks = [...new Set([...result.unlockedNecks, ...raw.unlockedNecks.filter(id => wardrobe.necks.some(x => x.id === id))])];
      if (wardrobe.coats.some(x => x.id === raw.coat) && result.unlockedCoats.includes(raw.coat)) result.coat = raw.coat;
      if (wardrobe.hats.some(x => x.id === raw.hat) && result.unlockedHats.includes(raw.hat)) result.hat = raw.hat;
      if (wardrobe.necks.some(x => x.id === raw.neck) && result.unlockedNecks.includes(raw.neck)) result.neck = raw.neck;
      if (Number.isFinite(raw.scale)) result.scale = Math.max(0.55, Math.min(1.45, raw.scale));
    }
  } catch {}
  return result;
}

function persistAndSync() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {}
  api?.syncSave?.(save);
}

function render() {
  els.coinCount.textContent = String(save.coins);
  const wrap = document.createElement('div');
  wrap.className = 'wardrobe-sections';
  const defs = [
    { key: 'coats', unlockKey: 'unlockedCoats', slot: 'coat', title: '猫猫花色' },
    { key: 'hats', unlockKey: 'unlockedHats', slot: 'hat', title: '头饰 / 头套' },
    { key: 'necks', unlockKey: 'unlockedNecks', slot: 'neck', title: '颈饰 / 衣服' }
  ];
  for (const def of defs) {
    const sec = document.createElement('section');
    sec.className = 'section-card';
    const h2 = document.createElement('h2');
    h2.textContent = def.title;
    const row = document.createElement('div');
    row.className = 'pill-row';
    for (const c of wardrobe[def.key]) {
      const unlocked = save[def.unlockKey].includes(c.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pill-btn';
      btn.dataset.group = def.key;
      btn.dataset.id = c.id;
      btn.textContent = unlocked ? c.name : `${c.name} · ${c.cost}`;
      btn.setAttribute('aria-pressed', String(save[def.slot] === c.id));
      btn.disabled = !unlocked && save.coins < c.cost;
      row.appendChild(btn);
    }
    sec.append(h2, row);
    wrap.appendChild(sec);
  }
  const sizeSec = document.createElement('section');
  sizeSec.className = 'section-card';
  sizeSec.innerHTML = `<h2>小猫与烤炉大小</h2><label class="size-row"><input id="cat-size-range" type="range" min="55" max="145" step="5" value="${Math.round((save.scale || 1) * 100)}"><output id="cat-size-out">${Math.round((save.scale || 1) * 100)}%</output></label>`;
  wrap.appendChild(sizeSec);
  els.panel.replaceChildren(wrap);
}

save = loadSave();
render();

els.header.addEventListener('pointerdown', e => {
  if (e.button === 0 && !e.target.closest('button')) api?.menuDragStart?.();
});
els.closeBtn.addEventListener('click', () => api?.closeMenu?.());
els.panel.addEventListener('click', e => {
  const btn = e.target.closest('button[data-group]');
  if (!btn || btn.disabled) return;
  const { group, id } = btn.dataset;
  const meta = {
    coats: { unlockKey: 'unlockedCoats', slot: 'coat' },
    hats: { unlockKey: 'unlockedHats', slot: 'hat' },
    necks: { unlockKey: 'unlockedNecks', slot: 'neck' }
  }[group];
  const item = wardrobe[group]?.find(x => x.id === id);
  if (!meta || !item) return;
  if (!save[meta.unlockKey].includes(id)) {
    if (save.coins < item.cost) return;
    save.coins -= item.cost;
    save[meta.unlockKey].push(id);
  }
  save[meta.slot] = id;
  persistAndSync();
  render();
});
els.panel.addEventListener('input', e => {
  if (e.target?.id !== 'cat-size-range') return;
  save.scale = Math.max(0.55, Math.min(1.45, Number(e.target.value) / 100));
  const out = document.getElementById('cat-size-out');
  if (out) out.textContent = `${Math.round(save.scale * 100)}%`;
  persistAndSync();
});
api?.onMenuOpen?.(() => { save = loadSave(); render(); });
api?.onSaveSync?.(next => { if (next) { save = next; render(); } });
