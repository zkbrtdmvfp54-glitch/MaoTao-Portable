// node scripts/sync-snow-demo.cjs <desktop checkout> [--check]
// Share the desktop snow physics, painting and original snowman art. The
// website owns the pointer surface and the WebGL particles, never native IPC.
const fs = require('node:fs');
const path = require('node:path');
if (!process.argv[2]) throw Error('Supply a desktop source directory');
const src = path.resolve(process.argv[2], 'src/renderer');
const out = path.resolve(__dirname, '../docs/demo/snow');
const check = process.argv.includes('--check');
function read(name) {
  return fs.readFileSync(path.join(src, name), 'utf8').replace(/\r\n/g, '\n');
}
function publish(name, data) {
  const dest = path.join(out, name);
  if (check) {
    const same = Buffer.isBuffer(data)
      ? data.equals(fs.readFileSync(dest))
      : data === fs.readFileSync(dest, 'utf8').replace(/\r\n/g, '\n');
    if (!same) throw Error('Out of date snow asset: ' + name);
  } else {
    fs.mkdirSync(path.dirname(dest), {recursive:true});
    fs.writeFileSync(dest, data);
  }
}
for (const name of ['snow-field.js','snow-paint.js','snow-play.js']) publish(name, read(name));
// Only the pure Three.js projection is shared. Keep native window hooks out of Pages.
const profile = read('snow-profile.js').match(/^export function headProfile\([\s\S]*?^\}/m);
if (!profile) throw Error('Desktop head projection not found');
publish('head-profile.js', profile[0] + '\n');
const art = 'wardrobe-assets/snow-friends.webp';
publish(art, fs.readFileSync(path.join(src, art)));
console.log(check ? 'Snow demo up to date' : 'Snow demo exported');
