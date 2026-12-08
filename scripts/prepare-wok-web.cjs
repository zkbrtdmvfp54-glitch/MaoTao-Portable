const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'dist-wok-web');

function copyDir(src, dst) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (entry.isDirectory()) {
      copyDir(s, d);
    } else {
      fs.copyFileSync(s, d);
    }
  }
}

fs.mkdirSync(OUT, { recursive: true });

copyDir(path.join(ROOT, 'src', 'wok'), path.join(OUT, 'src', 'wok'));
fs.copyFileSync(path.join(ROOT, 'src', 'desktop-wardrobe.js'), path.join(OUT, 'src', 'desktop-wardrobe.js'));
fs.copyFileSync(path.join(ROOT, 'src', 'ui-tokens.css'), path.join(OUT, 'src', 'ui-tokens.css'));
fs.copyFileSync(path.join(ROOT, 'src', 'shared-wardrobe-trial.mjs'), path.join(OUT, 'src', 'shared-wardrobe-trial.mjs'));
fs.copyFileSync(path.join(ROOT, 'src', 'game-window-viewport.mjs'), path.join(OUT, 'src', 'game-window-viewport.mjs'));
copyDir(path.join(ROOT, 'assets', 'pet', 'third-party', '7paws'), path.join(OUT, 'assets', 'pet', 'third-party', '7paws'));

const catSvgSrc = path.join(ROOT, 'assets', 'pet', 'processed', 'cat.svg');
if (fs.existsSync(catSvgSrc)) {
  fs.mkdirSync(path.join(OUT, 'assets', 'pet', 'processed'), { recursive: true });
  fs.copyFileSync(catSvgSrc, path.join(OUT, 'assets', 'pet', 'processed', 'cat.svg'));
}
const audioSrc = path.join(ROOT, 'assets', 'pet', 'audio', 'handover-laowu.mp3');
if (fs.existsSync(audioSrc)) {
  fs.mkdirSync(path.join(OUT, 'assets', 'pet', 'audio'), { recursive: true });
  fs.copyFileSync(audioSrc, path.join(OUT, 'assets', 'pet', 'audio', 'handover-laowu.mp3'));
}

// Strip Electron-only main/preload files from frontendDist
for (const electronOnly of ['main.js', 'preload.js']) {
  const p = path.join(OUT, 'src', 'wok', electronOnly);
  if (fs.existsSync(p)) fs.unlinkSync(p);
}

// Sync Tauri desktop & tray icons into src-tauri-wok/icons
const iconDir = path.join(ROOT, 'src-tauri-wok', 'icons');
fs.mkdirSync(iconDir, { recursive: true });
for (const [srcName, dstName] of [
  ['app.ico', 'icon.ico'],
  ['app.icns', 'icon.icns'],
  ['linux.png', 'icon.png'],
  ['tray.png', 'tray.png']
]) {
  const s = path.join(ROOT, 'assets', 'pet', 'processed', srcName);
  if (fs.existsSync(s)) fs.copyFileSync(s, path.join(iconDir, dstName));
}

console.log('Prepared lightweight Tauri Wok frontend at:', OUT);
