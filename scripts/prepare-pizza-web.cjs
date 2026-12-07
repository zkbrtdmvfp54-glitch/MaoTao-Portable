const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'dist-pizza-web');

function copyDir(src, dst) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const from = path.join(src, entry.name);
    const to = path.join(dst, entry.name);
    if (entry.isDirectory()) copyDir(from, to);
    else fs.copyFileSync(from, to);
  }
}

fs.mkdirSync(OUT, { recursive: true });
copyDir(path.join(ROOT, 'src', 'pizza'), path.join(OUT, 'src', 'pizza'));
fs.copyFileSync(path.join(ROOT, 'src', 'desktop-wardrobe.js'), path.join(OUT, 'src', 'desktop-wardrobe.js'));
fs.copyFileSync(path.join(ROOT, 'src', 'ui-tokens.css'), path.join(OUT, 'src', 'ui-tokens.css'));
fs.mkdirSync(path.join(OUT, 'src', 'wok'), { recursive: true });
fs.copyFileSync(path.join(ROOT, 'src', 'wok', 'cat-hoods.js'), path.join(OUT, 'src', 'wok', 'cat-hoods.js'));
fs.copyFileSync(path.join(ROOT, 'src', 'game-window-viewport.mjs'), path.join(OUT, 'src', 'game-window-viewport.mjs'));
fs.copyFileSync(path.join(ROOT, 'src', 'shared-wardrobe-trial.mjs'), path.join(OUT, 'src', 'shared-wardrobe-trial.mjs'));
copyDir(path.join(ROOT, 'assets', 'pet', 'third-party', '7paws'), path.join(OUT, 'assets', 'pet', 'third-party', '7paws'));

const catSvg = path.join(ROOT, 'assets', 'pet', 'processed', 'cat.svg');
if (fs.existsSync(catSvg)) {
  const dst = path.join(OUT, 'assets', 'pet', 'processed', 'cat.svg');
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(catSvg, dst);
}
const audioSrc = path.join(ROOT, 'assets', 'pet', 'audio', 'handover-laowu.mp3');
if (fs.existsSync(audioSrc)) {
  const dst = path.join(OUT, 'assets', 'pet', 'audio', 'handover-laowu.mp3');
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(audioSrc, dst);
}

const iconDir = path.join(ROOT, 'src-tauri-pizza', 'icons');
fs.mkdirSync(iconDir, { recursive: true });
for (const [source, target] of [
  ['app.ico', 'icon.ico'],
  ['app.icns', 'icon.icns'],
  ['linux.png', 'icon.png'],
  ['tray.png', 'tray.png']
]) {
  const from = path.join(ROOT, 'assets', 'pet', 'processed', source);
  if (fs.existsSync(from)) fs.copyFileSync(from, path.join(iconDir, target));
}

console.log('Prepared independent transparent Pizza frontend at:', OUT);
