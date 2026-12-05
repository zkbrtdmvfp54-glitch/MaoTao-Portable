import * as CANNON from './demo/vendor/cannon-es.js';
import './demo/pizza-3d.js';

window.CANNON = CANNON;
const stage = document.getElementById('pizza-preview');
const host = document.getElementById('pizza-model');
const fallback = document.getElementById('pizza-fallback');
const toast = document.getElementById('pizza-toast');
const progressLabel = document.getElementById('pizza-progress');
const coinLabel = document.getElementById('pizza-coins');
const REPO = 'zkbrtdmvfp54-glitch/MaoTao-Portable';
const SAVE_KEY = 'maotao_pizza_web_preview_v1';
let catApi = null;
let pizza3d = null;
let toppings = 0;
let coins = 0;
let state = 'ADDING';
let nextTimer = null;
let toastTimer = null;

function notify(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 1600);
}
function update() {
  progressLabel.textContent = state === 'ADDING' ? '铺料 ' + toppings + '/24' : state === 'BAKING' ? '窑炉烘烤中…' : '披萨出炉啦';
  coinLabel.textContent = '披萨金币 ' + coins + ' ✦';
}
function onBaked() {
  if (state !== 'BAKING') return;
  state = 'SERVED';
  coins += 12;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ coins })); } catch {}
  pizza3d?.serve();
  update();
  notify('出炉啦！披萨金币 +12');
  clearTimeout(nextTimer);
  nextTimer = setTimeout(() => {
    toppings = 0;
    state = 'ADDING';
    pizza3d?.reset();
    update();
  }, 1500);
}
function action() {
  if (!pizza3d || state !== 'ADDING') return;
  pizza3d.queueTopping(toppings, toppings % 2 ? 'right' : 'left');
  toppings = Math.min(24, toppings + 1);
  update();
  if (toppings === 24) {
    state = 'BAKING';
    update();
    pizza3d.bake();
    notify('面饼铺满，送进窑炉！');
  }
}
try {
  const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
  if (Number.isSafeInteger(saved?.coins) && saved.coins >= 0) coins = saved.coins;
} catch {}
update();
try {
  if (typeof window.createCat !== 'function' || !window.THREE) throw new Error('Shared 7paws model not loaded');
  catApi = window.createCat(host, {
    coat: 'solidblack', eyeColor: 'auto', accessory: 'headphones', neckAccessory: 'apron',
    keyboardStyle: 'cream', sleepMinutes: 60, focusMode: false
  });
  if (!catApi) throw new Error('WebGL unavailable');
  catApi.setOptions({
    showKeyboard: false, showMouse: false, showMug: false, followKeys: false,
    showKeyLabels: false, accessory: 'headphones', neckAccessory: 'apron', sleepMinutes: 60
  });
  pizza3d = window.attachMaoTaoPizza3D(catApi, { onBaked });
} catch (error) {
  console.error('Pizza preview could not start', error);
  host.querySelectorAll('canvas').forEach(canvas => canvas.remove());
  fallback.hidden = false;
  notify('3D 预览暂不可用');
}
document.getElementById('pizza-step')?.addEventListener('click', action);
stage?.addEventListener('click', action);
stage?.addEventListener('keydown', event => {
  if (event.code === 'Enter' || event.code === 'Space') {
    event.preventDefault();
    event.stopPropagation();
    action();
  }
});
window.addEventListener('keydown', event => {
  if (event.defaultPrevented) return;
  if (event.repeat || event.metaKey || event.ctrlKey || event.altKey || event.isComposing) return;
  if (event.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(event.target.tagName)) return;
  if (event.code === 'Space') event.preventDefault();
  action();
});
window.addEventListener('beforeunload', () => {
  clearTimeout(nextTimer);
  clearTimeout(toastTimer);
  pizza3d?.destroy();
  catApi?.destroy();
}, { once: true });

(async () => {
  try {
    const response = await fetch('https://api.github.com/repos/' + REPO + '/releases?per_page=20', {
      headers: { Accept: 'application/vnd.github+json' }
    });
    if (!response.ok) return;
    const releases = (await response.json()).filter(release => !release.draft && !release.prerelease && /^pizza-v/i.test(release.tag_name));
    const latest = releases[0];
    const asset = latest?.assets?.find(file => /MAOTAO-Pizza-Setup-.*-x64\.exe$/i.test(file.name));
    if (!asset) return;
    const button = document.getElementById('pizza-download');
    const note = document.getElementById('pizza-release-note');
    button.href = asset.browser_download_url;
    button.textContent = '下载披萨独立版';
    note.textContent = latest.tag_name + ' · ' + asset.name;
  } catch {}
})();
