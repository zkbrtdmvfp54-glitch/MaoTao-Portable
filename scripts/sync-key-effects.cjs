// node scripts/sync-key-effects.cjs <desktop checkout> [--check]
// Share the original Canvas2D renderer without shipping the native window code.
const fs = require('node:fs');
const path = require('node:path');
if (!process.argv[2]) throw Error('Supply a desktop source directory');
const root = path.resolve(process.argv[2], 'src/renderer');
const read = file => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const geometry = read(path.join(root, 'geometry.js'));
const effects = read(path.join(root, 'pet/Effects.js'));
const imports = "import { clamp, lerp, smoothstep } from '../geometry.js';";
if (!effects.startsWith(imports)) throw Error('Check desktop Effects imports before exporting');
const helpers = ['clamp', 'lerp', 'smoothstep'].map(name => {
  const fn = geometry.match(new RegExp('^export function ' + name + '\\([\\s\\S]*?^}', 'm'));
  if (!fn) throw Error('Missing geometry helper: ' + name);
  return fn[0].slice('export '.length);
});
const output = path.resolve(__dirname, '../docs/demo/key-effects.js');
const banner = '// Generated from desktop pet/Effects.js by scripts/sync-key-effects.cjs\n';
const data = banner + effects.replace(imports, helpers.join('\n\n')).replace(/[ \t]+$/gm, '').trimEnd() + '\n';
if (process.argv.includes('--check')) {
  if (read(output) !== data) throw Error('Out of date keyboard effects');
  console.log('Keyboard effects up to date');
} else {
  fs.writeFileSync(output, data);
  console.log('Keyboard effects exported');
}
