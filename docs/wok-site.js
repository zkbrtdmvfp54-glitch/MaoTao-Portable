import * as CANNON from './demo/vendor/cannon-es.js';
import { attachCatsWok3D } from './demo/wok-3d.js';

window.CANNON = CANNON;

const WOK_REPO = 'zkbrtdmvfp54-glitch/MaoTao-Portable';
const RELEASES_URL = 'https://github.com/zkbrtdmvfp54-glitch/MaoTao-Portable/releases?q=wok-';
const stage = document.getElementById('wok-preview');
const modelHost = document.getElementById('preview-model');
const fallback = document.getElementById('preview-fallback');
const toastEl = document.getElementById('wok-toast');
const progressBar = document.getElementById('wok-progress-bar');
const progressText = document.getElementById('wok-progress-text');
const dishBadge = document.getElementById('wok-dish-badge');
const servedCard = document.getElementById('served-card');
const servedDishName = document.getElementById('served-dish-name');
const servedDishSub = document.getElementById('served-dish-sub');
const downloadBtn = document.getElementById('wok-download');
const heroDlBtn = document.getElementById('wok-hero-dl');
const downloadStatus = document.getElementById('download-status');
const versionBadge = document.getElementById('wok-ver-badge');
const versionValue = document.getElementById('wok-source-val');
const sizeValue = document.getElementById('wok-size-val');

const REGIONS = [
  { name: '寻常巷陌', dishes: ['素炒本味', '葱香家常炒', '金丝蛋炒', '清炒时蔬', '肉香家常炒'] },
  { name: '川湘赣 · 嗜辣江湖', dishes: ['微辣开胃炒', '红油浓辣炒', '湘味辣炒蛋', '川湘爆炒肉', '魔鬼喷火重锅'] },
  { name: '粤港闽 · 镬气排档', dishes: ['豉油滑蛋炒', '蚝油鲜蔬炒', '粤式干炒粉面', '排档海鲜肉炒', '深夜排档重锅'] },
  { name: '江浙沪 · 本帮寻鲜', dishes: ['猪油蒜香炒', '油香嫩蛋炒', '江南清鲜蔬炒', '本帮糯香粉糕', '江南鲜肉蟹炒'] },
  { name: '京晋陕 · 酱醋胡同', dishes: ['酱醋咸香炒', '浓酱老醋炒', '胡同酱蛋炒', '铁板胡同饼面', '京味酱爆肉炒'] }
];

const LEFT_KEYS = new Set(['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5']);

let regionIdx = 0;
let cookProgress = 0;
let tossCount = 0;
let stirCount = 0;
let serving = false;
let servingTimer = null;
const REQUIRED_TOSSES = 4;
const DEMO_BATCH = {
  staple: { id: 'rice', name: '米饭', color: '#FAF8F5' },
  ingredients: [
    { id: 'egg', name: '鸡蛋', color: '#FFD15C' },
    { id: 'greens', name: '青菜段', color: '#6BBF59' },
    { id: 'sausage', name: '腊肠片', color: '#C84B31' }
  ],
  seasonings: [
    { id: 'scallion_garlic', name: '葱蒜', color: '#5CA454' },
    { id: 'dark_soy', name: '老抽', color: '#4A2C2A' }
  ]
};
const DEMO_ORDER = [DEMO_BATCH.staple, ...DEMO_BATCH.ingredients, ...DEMO_BATCH.seasonings];
let toastTimer = null;
let catApi = null;
let wok3d = null;

function showWokToast(msg) {
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
}

function updateProgressUI() {
  const pct = Math.min(100, cookProgress);
  const doneToss = Math.min(REQUIRED_TOSSES, tossCount);
  if (progressBar) progressBar.setAttribute('width', String(Math.round(24 + pct * 2.16)));
  if (progressText) {
    progressText.textContent = serving
      ? '金币 +12 · 新一锅马上开始'
      : pct >= 100
        ? '火候正好 · 颠锅 ' + doneToss + '/' + REQUIRED_TOSSES
        : '翻炒进度 ' + pct + '% · 按键或点击取菜';
  }
}

function serveDemoDish() {
  if (serving) return;
  serving = true;
  const reg = REGIONS[regionIdx];
  const dish = reg.dishes[Math.floor(Math.random() * reg.dishes.length)];
  wok3d?.serve?.({ name: dish, plateColor: '#e9c477' }, DEMO_BATCH);
  if (servedCard && servedDishName && servedDishSub) {
    servedDishName.textContent = dish;
    servedDishSub.textContent = reg.name + ' · 小鱼干 +12';
    servedCard.classList.add('show');
  }
  showWokToast('🍽️ ' + dish + ' 出锅！小鱼干 +12');
  updateProgressUI();
  clearTimeout(servingTimer);
  servingTimer = setTimeout(() => {
    serving = false;
    cookProgress = 0;
    tossCount = 0;
    stirCount = 0;
    wok3d?.reset?.();
    servedCard?.classList.remove('show');
    updateProgressUI();
  }, 1500);
}

function cookDemoAction(heavy = false) {
  if (!wok3d || serving) return;
  if (cookProgress < 100) {
    const item = DEMO_ORDER[stirCount % DEMO_ORDER.length];
    const left = stirCount % 2 === 0;
    stirCount += 1;
    wok3d.triggerKey(item, left);
    cookProgress = Math.min(100, cookProgress + 7);
    wok3d.setCookLevel?.(cookProgress / 100);
    if (cookProgress === 100) showWokToast('火候正好，继续按键颠锅 4 次！');
  } else {
    wok3d.triggerToss(heavy);
  }
  updateProgressUI();
}

function onDemoToss() {
  if (serving || cookProgress < 100) return;
  tossCount = Math.min(REQUIRED_TOSSES, tossCount + 1);
  if (tossCount >= REQUIRED_TOSSES) serveDemoDish();
  else {
    showWokToast('颠锅 ' + tossCount + '/' + REQUIRED_TOSSES + ' · 再来几下！');
    updateProgressUI();
  }
}

try {
  if (typeof window.createCat !== 'function' || !window.THREE) {
    throw new Error('本地 3D 模型未载入');
  }
  catApi = window.createCat(modelHost, {
    coat: 'silvertabby',
    eyeColor: 'auto',
    accessory: 'chefhat',
    neckAccessory: 'apron',
    keyboardStyle: 'cream',
    sleepMinutes: 60,
    focusMode: false
  });
  if (!catApi) throw new Error('WebGL 暂不可用');
  catApi.setOptions({
    showKeyboard: false,
    showMouse: false,
    showMug: false,
    followKeys: false,
    showKeyLabels: false,
    accessory: 'chefhat',
    neckAccessory: 'apron',
    sleepMinutes: 60
  });
  wok3d = attachCatsWok3D(catApi, {
    onToss: onDemoToss
  });
  wok3d.setTrays?.({
    ingredients: [
      DEMO_BATCH.staple,
      { id: 'instant_noodle', name: '泡面面饼', color: '#F3D37A' },
      { id: 'rice_noodle', name: '米粉', color: '#F7F4EB' },
      { id: 'hefen', name: '宽河粉', color: '#EFECE4' },
      ...DEMO_BATCH.ingredients,
      { id: 'sprout', name: '黄豆芽', color: '#F5E28C' }
    ].map(item => ({ item, enabled: true })),
    seasonings: [
      ...DEMO_BATCH.seasonings,
      { id: 'chili_oil', name: '辣椒油', color: '#D63228' },
      { id: 'oyster_sauce', name: '蚝油', color: '#5E3A32' },
      { id: 'cumin', name: '孜然粉', color: '#C49A45' },
      { id: 'thirteen_spice', name: '十三香', color: '#A67C52' }
    ].map(item => ({ item, enabled: true }))
  });
  wok3d.setBatch?.(DEMO_BATCH);
} catch (error) {
  console.error('猫猫炒菜官网 3D 预览降级', error);
  modelHost.querySelectorAll('canvas').forEach(c => c.remove());
  fallback.hidden = false;
}

document.getElementById('btn-wok-toss')?.addEventListener('click', () => {
  cookDemoAction(false);
});
document.getElementById('btn-wok-heavy')?.addEventListener('click', () => {
  cookDemoAction(true);
});
document.getElementById('btn-wok-region')?.addEventListener('click', () => {
  regionIdx = (regionIdx + 1) % REGIONS.length;
  const reg = REGIONS[regionIdx];
  if (dishBadge) dishBadge.textContent = `当前菜系：${reg.name}`;
  wok3d?.setRegionTheme?.(regionIdx);
  showWokToast(`已切换至「${reg.name}」`);
});
stage?.addEventListener('click', () => cookDemoAction(false));

window.addEventListener('keydown', e => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
  if (e.code === 'Space') e.preventDefault();
  cookDemoAction(false);
});

const HEAD_ITEMS = [
  ['none', '不戴头饰'], ['chefhat', '👨‍🍳 厨师高帽'], ['sprout', '🌱 小嫩芽'], ['crown', '👑 迷你皇冠'], ['beret', '🍳 画家贝雷帽'],
  ['egg', '🍳 荷包蛋头套'], ['saltedfish', '🐟 咸鱼头套'], ['fish', '🐟 嘴叼鱼干'], ['dizzy', '⭐ 眩晕星星'],
  ['halo', '😇 天使光环'], ['star', '✨ 伴星发卡'], ['flower', '🌼 小雏菊'], ['shades', '🕶️ 酷盖墨镜'],
  ['glasses', '👓 金丝眼镜'], ['retro', '🎧 复古细梁'], ['headphones', '🎧 经典头戴'], ['wizard', '🧙 巫师尖帽'],
  ['xmas', '🎄 圣诞帽'], ['birthday', '🎂 生日派对帽'], ['bunny', '🐰 兔兔头套'], ['bear', '🐻 小熊头套'],
  ['panda', '🐼 熊猫头套'], ['chick', '🐥 小鸡头套'], ['frog', '🐸 青蛙头套'], ['puppy', '🐶 小狗头套'],
  ['shark', '🦈 小鲨鱼头套'], ['crystalcrown', '❄️ 雪花水晶冠'], ['hollybow', '🎀 冬青蝴蝶结'],
  ['heartarrow', '💘 爱心箭穿头'], ['rose', '🌹 嘴叼玫瑰']
];
const NECK_ITEMS = [
  ['none', '不戴颈饰'], ['apron', '🧑‍🍳 厨师围裙'], ['bell', '🔔 铃铛项圈'], ['bib', '🐟 小鱼围兜'], ['bowtie', '🎀 小领结'],
  ['scarf', '🧣 暖冬围巾'], ['lace', '🤍 蕾丝领'], ['pearl', '📿 珍珠项链'], ['tie', '👔 程序员领带'],
  ['omamori', '🧧 招财御守'], ['workbadge', '🪪 摸鱼工牌'], ['camera', '📷 复古相机'],
  ['magiccape', '🪄 魔法披风'], ['xmascape', '🎅 圣诞斗篷'], ['angelwings', '🪽 天使羽翼'],
  ['butterflywings', '🦋 琉璃蝶翼'], ['snowwings', '❄️ 冰晶雪翼']
];

const selHead = document.getElementById('wok-sel-head');
const selNeck = document.getElementById('wok-sel-neck');
if (selHead) {
  selHead.innerHTML = HEAD_ITEMS.map(([v, l]) => `<option value="${v}"${v === 'chefhat' ? ' selected' : ''}>${l}</option>`).join('');
  selHead.addEventListener('change', () => catApi?.setOptions({ accessory: selHead.value }));
}
if (selNeck) {
  selNeck.innerHTML = NECK_ITEMS.map(([v, l]) => `<option value="${v}"${v === 'apron' ? ' selected' : ''}>${l}</option>`).join('');
  selNeck.addEventListener('change', () => catApi?.setOptions({ neckAccessory: selNeck.value }));
}

document.getElementById('wok-skin-pills')?.addEventListener('click', e => {
  const btn = e.target.closest('button');
  if (!btn || !catApi) return;
  if (btn.dataset.coat) {
    document.querySelectorAll('#wok-skin-pills [data-coat]').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    catApi.setOptions({ coat: btn.dataset.coat });
  }
});

stage?.addEventListener('pointermove', event => {
  if (!wok3d) return;
  const bounds = stage.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return;
  const x = Math.max(-1.2, Math.min(1.2, ((event.clientX - bounds.left) / bounds.width) * 2 - 1));
  const y = Math.max(-1.2, Math.min(1.2, 1 - ((event.clientY - bounds.top) / bounds.height) * 2));
  wok3d.setPointer(x, y, event.clientX, event.clientY);
}, { passive: true });
stage?.addEventListener('pointerleave', () => wok3d?.setPointer(0, 0, NaN, NaN), { passive: true });
window.addEventListener('beforeunload', () => {
  wok3d?.destroy();
  catApi?.destroy();
}, { once: true });

// Check MaoTao-Portable GitHub Releases for the newest independent wok-* build.
(async function checkCatsWokRelease() {
  try {
    const res = await fetch(`https://api.github.com/repos/${WOK_REPO}/releases?per_page=15`, {
      headers: { Accept: 'application/vnd.github+json' }
    });
    if (!res.ok) throw new Error('GitHub Releases unavailable');
    const rels = (await res.json()).filter(r => !r.draft && !r.prerelease && /^wok-/i.test(r.tag_name));
    const latest = rels[0];
    if (!latest) throw new Error('No Wok releases found');
    const assets = latest.assets || [];
    const winAsset = assets.find(a => /Setup.*x64\.exe$/i.test(a.name)) || assets.find(a => /\.exe$/i.test(a.name));
    const releaseLabel = latest.tag_name.replace(/^wok-/i, '');
    if (winAsset) {
      downloadBtn.href = winAsset.browser_download_url;
      heroDlBtn.href = winAsset.browser_download_url;
      const mb = winAsset.size ? `${(winAsset.size / 1048576).toFixed(1)} MB` : '~2.5 MB';
      if (versionBadge) versionBadge.textContent = `${latest.tag_name} · ${mb}`;
      if (versionValue) versionValue.textContent = `MAOTAO Wok ${releaseLabel}`;
      if (sizeValue) sizeValue.textContent = mb;
      downloadStatus.textContent = `已同步 ${latest.tag_name} 轻量安装包：${winAsset.name} (${mb})`;
    } else {
      downloadBtn.href = RELEASES_URL;
      heroDlBtn.href = RELEASES_URL;
      if (versionBadge) versionBadge.textContent = `${latest.tag_name} · 无 Windows 安装包`;
      if (versionValue) versionValue.textContent = `MAOTAO Wok ${releaseLabel}`;
      if (sizeValue) sizeValue.textContent = '暂无安装包';
      downloadStatus.textContent = '当前版本暂未找到 Windows 安装包，请查看 GitHub 独立发行版本。';
    }
  } catch {
    downloadBtn.href = RELEASES_URL;
    heroDlBtn.href = RELEASES_URL;
    if (versionBadge) versionBadge.textContent = '版本查询暂不可用';
    if (versionValue) versionValue.textContent = 'MAOTAO Wok';
    if (sizeValue) sizeValue.textContent = '请查看 Releases';
    downloadStatus.textContent = '无法读取最新发布信息，请打开 GitHub Releases 选择当前炒菜版。';
  }
})();
