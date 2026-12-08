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
let pizzas = 0;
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
  const recipeName = pizza3d?.recipeName || '玛格丽特';
  progressLabel.textContent = state === 'ADDING' ? recipeName + ' · 铺料 ' + toppings + '/24' : state === 'BAKING' ? recipeName + ' · 窑炉烘烤中…' : recipeName + '披萨出炉啦';
  coinLabel.textContent = '披萨金币 ' + coins + ' ✦';
}
function onBaked() {
  if (state !== 'BAKING') return;
  const recipeName = pizza3d?.recipeName || '披萨';
  state = 'SERVED';
  pizzas += 1;
  coins += 12;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ coins, pizzas })); } catch {}
  pizza3d?.serve();
  update();
  notify(recipeName + '披萨出炉啦！金币 +12');
  clearTimeout(nextTimer);
  nextTimer = setTimeout(() => {
    toppings = 0;
    state = 'ADDING';
    pizza3d?.reset();
    pizza3d?.setRecipe(pizzas);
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
  if (Number.isSafeInteger(saved?.pizzas) && saved.pizzas >= 0) pizzas = saved.pizzas;
} catch {}
update();
try {
  if (typeof window.createCat !== 'function' || !window.THREE) throw new Error('Shared 7paws model not loaded');
  catApi = window.createCat(host, {
    coat: 'solidblack', eyeColor: 'auto', accessory: 'headphones', neckAccessory: 'apron',
    keyboardStyle: 'cream', sleepMinutes: 60, focusMode: false
  });
  if (!catApi) throw new Error('WebGL unavailable');
  // Match the desktop app's default cat size so the preview frames like the real window.
  catApi.getWokContext?.().cat?.scale.setScalar(1);
  catApi.setOptions({
    showKeyboard: false, showMouse: false, showMug: false, followKeys: false,
    showKeyLabels: false, accessory: 'headphones', neckAccessory: 'apron', sleepMinutes: 60
  });
  pizza3d = window.attachMaoTaoPizza3D(catApi, { onBaked });
  pizza3d?.setRecipe(pizzas);
  update();
} catch (error) {
  console.error('Pizza preview could not start', error);
  host.querySelectorAll('canvas').forEach(canvas => canvas.remove());
  fallback.hidden = false;
  notify('3D 预览暂不可用');
}
document.getElementById('pizza-step')?.addEventListener('click', action);
// The cat's own parts answer a press: the tail and the nose, and the head pets itself.
// Anywhere else on the stage adds a topping.
let catDrag = null;
stage?.addEventListener('pointerdown', event => {
  if (!pizza3d || event.button !== 0) return;
  const part = pizza3d.hitPart?.(event.clientX, event.clientY, host);
  if (part || catApi?.headSideAt?.(event.clientX, event.clientY)) {
    catDrag = { x: event.clientX, y: event.clientY, lastX: event.clientX, lastY: event.clientY, moved: false, part };
    try { stage.setPointerCapture(event.pointerId); } catch {}
    return;
  }
  action();
});
stage?.addEventListener('pointermove', event => {
  if (!catDrag) return;
  if (!catDrag.moved && Math.hypot(event.clientX - catDrag.x, event.clientY - catDrag.y) > 6) {
    catDrag.moved = true;
    catApi?.setDragging?.(true);
    pizza3d?.setStowed?.(true);
  }
  if (catDrag.moved) {
    const dx = event.clientX - catDrag.lastX;
    const dy = event.clientY - catDrag.lastY;
    catDrag.lastX = event.clientX;
    catDrag.lastY = event.clientY;
    catApi?.dragImpulse?.(dx, dy);
    const ox = Math.max(-140, Math.min(140, event.clientX - catDrag.x));
    const oy = Math.max(-24, Math.min(64, event.clientY - catDrag.y));
    if (host) {
      host.style.transition = 'none';
      host.style.transform = `translate3d(${ox}px, ${oy}px, 0)`;
    }
  }
});
const endCatDrag = event => {
  if (!catDrag) return;
  const drag = catDrag;
  catDrag = null;
  if (drag.moved) {
    catApi?.setDragging?.(false);
    pizza3d?.setStowed?.(false);
    if (host) {
      host.style.transition = 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)';
      host.style.transform = '';
    }
  } else if (drag.part) {
    pizza3d.poke?.(drag.part);
  } else {
    action();
  }
  try { stage.releasePointerCapture(event.pointerId); } catch {}
};
stage?.addEventListener('pointerup', endCatDrag);
stage?.addEventListener('pointercancel', endCatDrag);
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
  const button = document.getElementById('pizza-download');
  const note = document.getElementById('pizza-release-note');
  const macArmButton = document.getElementById('pizza-mac-arm');
  const macX64Button = document.getElementById('pizza-mac-x64');
  const releaseTag = 'pizza-v1.0.20';
  const fallback = `https://github.com/${REPO}/releases/download/${releaseTag}/MAOTAO-Pizza-Setup-1.0.20-x64.exe`;
  if (button) button.href = fallback;
  if (macArmButton) macArmButton.href = `https://github.com/${REPO}/releases/download/${releaseTag}/MAOTAO-Pizza-1.0.20-arm64.dmg`;
  if (macX64Button) macX64Button.href = `https://github.com/${REPO}/releases/download/${releaseTag}/MAOTAO-Pizza-1.0.20-x64.dmg`;
  try {
    const parseVer = tag => (tag.match(/(\d+)\.(\d+)\.(\d+)/) || [0, 0, 0, 0]).slice(1, 4).map(Number);
    const cmpVer = (a, b) => {
      const va = parseVer(a.tag_name), vb = parseVer(b.tag_name);
      for (let i = 0; i < 3; i++) if (vb[i] !== va[i]) return vb[i] - va[i];
      return 0;
    };
    const response = await fetch('https://api.github.com/repos/' + REPO + '/releases?per_page=50', {
      headers: { Accept: 'application/vnd.github+json' }
    });
    if (!response.ok) return;
    const releases = (await response.json())
      .filter(release => !release.draft && !release.prerelease && /^pizza-v/i.test(release.tag_name))
      .sort(cmpVer);
    const latest = releases[0];
    const asset = latest?.assets?.find(file => /MAOTAO-Pizza-Setup-.*-x64\.exe$/i.test(file.name));
    const macArmAsset = latest?.assets?.find(file => /MAOTAO-Pizza-.*-arm64\.dmg$/i.test(file.name));
    const macX64Asset = latest?.assets?.find(file => /MAOTAO-Pizza-.*-x64\.dmg$/i.test(file.name));
    if (macArmButton && macArmAsset) {
      macArmButton.href = macArmAsset.browser_download_url;
      macArmButton.setAttribute('download', macArmAsset.name);
    }
    if (macX64Button && macX64Asset) {
      macX64Button.href = macX64Asset.browser_download_url;
      macX64Button.setAttribute('download', macX64Asset.name);
    }
    if (!asset || !button) return;
    button.href = asset.browser_download_url;
    button.setAttribute('download', asset.name);
    button.textContent = '立即下载 Windows 安装包';
    if (note) note.textContent = latest.tag_name.replace(/^pizza-/i, '') + ' · ' + asset.name;
  } catch {}
})();
