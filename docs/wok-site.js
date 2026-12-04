const WOK_REPO = 'Cjiang-dot/CatsWok';
const DIRECT_WIN_URL = './downloads/CatsWok-Windows-x64.exe';
const stage = document.getElementById('wok-preview');
const modelHost = document.getElementById('preview-model');
const fallback = document.getElementById('preview-fallback');
const toastEl = document.getElementById('wok-toast');
const progressBar = document.getElementById('wok-progress-bar');
const progressText = document.getElementById('wok-progress-text');
const dishBadge = document.getElementById('wok-dish-badge');
const downloadBtn = document.getElementById('wok-download');
const heroDlBtn = document.getElementById('wok-hero-dl');
const downloadStatus = document.getElementById('download-status');

const REGIONS = [
  { name: '寻常巷陌', dishes: ['素炒本味', '葱香家常炒', '金丝蛋炒', '清炒时蔬', '肉香家常炒'] },
  { name: '川湘赣 · 嗜辣江湖', dishes: ['微辣开胃炒', '红油浓辣炒', '湘味辣炒蛋', '川湘爆炒肉', '魔鬼喷火重锅'] },
  { name: '粤港闽 · 镬气排档', dishes: ['豉油滑蛋炒', '蚝油鲜蔬炒', '粤式干炒粉面', '排档海鲜肉炒', '深夜排档重锅'] },
  { name: '江浙沪 · 本帮寻鲜', dishes: ['猪油蒜香炒', '油香嫩蛋炒', '江南清鲜蔬炒', '本帮糯香粉糕', '江南鲜肉蟹炒'] },
  { name: '京晋陕 · 酱醋胡同', dishes: ['酱醋咸香炒', '浓酱老醋炒', '胡同酱蛋炒', '铁板胡同饼面', '京味酱爆肉炒'] }
];

let regionIdx = 0;
let cookProgress = 0;
let toastTimer = null;
let catApi = null;

function showWokToast(msg) {
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1800);
}

try {
  if (typeof window.createCat !== 'function' || !window.THREE) {
    throw new Error('本地 3D 模型未载入');
  }
  catApi = window.createCat(modelHost, {
    coat: 'maotao',
    eyeColor: 'auto',
    accessory: 'sprout',
    keyboardStyle: 'cream',
    sleepMinutes: 0,
    focusMode: false
  });
  if (!catApi) throw new Error('WebGL 暂不可用');
  catApi.setOptions({
    showKeyboard: false,
    showMouse: false,
    showMug: false,
    followKeys: false,
    showKeyLabels: false,
    accessory: 'sprout',
    sleepMinutes: 0
  });
} catch (error) {
  console.error('猫猫炒菜官网 3D 预览降级', error);
  modelHost.querySelectorAll('canvas').forEach(c => c.remove());
  fallback.hidden = false;
}

function updateProgressUI() {
  const pct = Math.min(100, cookProgress);
  if (progressBar) progressBar.setAttribute('width', String(Math.round(24 + pct * 2.2)));
  if (progressText) progressText.textContent = `翻炒进度 ${pct}% · 按键开火`;
}

function doStirFry(heavy = false) {
  if (stage) {
    stage.classList.remove('tossing');
    void stage.offsetWidth;
    stage.classList.add('tossing');
    setTimeout(() => stage.classList.remove('tossing'), 150);
  }
  catApi?.wakeUp?.();
  if (heavy) catApi?.playToy?.();
  else catApi?.petHappy?.(650);

  cookProgress += heavy ? 34 : 18;
  if (cookProgress >= 100) {
    cookProgress = 0;
    const reg = REGIONS[regionIdx];
    const dish = reg.dishes[Math.floor(Math.random() * reg.dishes.length)];
    showWokToast(`🍳 出锅啦！${reg.name} · ${dish}`);
  } else {
    showWokToast(heavy ? '⚡ 大火重颠！镬气满满 ~' : '🔥 颠勺翻炒中…');
  }
  updateProgressUI();
}

document.getElementById('btn-wok-toss')?.addEventListener('click', () => doStirFry(false));
document.getElementById('btn-wok-heavy')?.addEventListener('click', () => doStirFry(true));
document.getElementById('btn-wok-region')?.addEventListener('click', () => {
  regionIdx = (regionIdx + 1) % REGIONS.length;
  const reg = REGIONS[regionIdx];
  if (dishBadge) dishBadge.textContent = `当前菜系：${reg.name}`;
  showWokToast(`已切换至「${reg.name}」`);
});
stage?.addEventListener('click', () => doStirFry(false));

window.addEventListener('keydown', e => {
  if (e.repeat || ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
  doStirFry(e.code === 'Space' || e.code === 'Enter');
});

document.getElementById('wok-skin-pills')?.addEventListener('click', e => {
  const btn = e.target.closest('button');
  if (!btn || !catApi) return;
  if (btn.dataset.coat) {
    document.querySelectorAll('#wok-skin-pills [data-coat]').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    catApi.setOptions({ coat: btn.dataset.coat });
  } else if (btn.dataset.acc) {
    document.querySelectorAll('#wok-skin-pills [data-acc]').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    catApi.setOptions({ accessory: btn.dataset.acc });
  }
});

window.addEventListener('pointermove', event => {
  if (!catApi) return;
  const bounds = modelHost.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return;
  const x = Math.max(-1.4, Math.min(1.4, ((event.clientX - bounds.left) / bounds.width) * 2 - 1));
  const y = Math.max(-1.4, Math.min(1.4, 1 - ((event.clientY - bounds.top) / bounds.height) * 2));
  catApi.setPointerNdc(x, y);
}, { passive: true });
window.addEventListener('pointerleave', () => catApi?.setPointerNdc(0, 0), { passive: true });
window.addEventListener('beforeunload', () => catApi?.destroy(), { once: true });

// Check CatsWok GitHub Releases for newer official builds; fall back to bundled 2.43 MB Win x64 exe
(async function checkCatsWokRelease() {
  try {
    const res = await fetch(`https://api.github.com/repos/${WOK_REPO}/releases?per_page=10`, {
      headers: { Accept: 'application/vnd.github+json' }
    });
    if (!res.ok) return;
    const rels = (await res.json()).filter(r => !r.draft && !r.prerelease);
    const latest = rels[0];
    if (!latest) return;
    const winAsset = (latest.assets || []).find(a => /\.exe$/i.test(a.name));
    if (winAsset) {
      downloadBtn.href = winAsset.browser_download_url;
      heroDlBtn.href = winAsset.browser_download_url;
      downloadStatus.textContent = `已同步 CatsWok ${latest.tag_name} 官方安装包：${winAsset.name}`;
    }
  } catch {
    // Keep direct bundled CatsWok-Windows-x64.exe fallback
    downloadBtn.href = DIRECT_WIN_URL;
    heroDlBtn.href = DIRECT_WIN_URL;
  }
})();
