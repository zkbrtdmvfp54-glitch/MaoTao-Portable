// node scripts/sync-cat-demo.cjs <released desktop checkout> [--check]
// node scripts/sync-cat-demo.cjs --check   (offline, using the release fingerprints)
// Pages ships from main, whose bundled Electron sources predate the Tauri releases.
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');

const args = process.argv.slice(2);
const check = args.includes('--check');
const desktop = args.find(arg => !arg.startsWith('--'));
if ((!desktop && !check) || args.some(arg => arg !== desktop && arg !== '--check')) {
  throw Error('Supply the desktop release directory, or use --check');
}
const root = path.resolve(__dirname, '..');
const docs = path.join(root, 'docs');
const demo = path.join(docs, 'demo');
const read = file => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const hash = text => createHash('sha256').update(text).digest('hex');
const version = JSON.parse(read(path.join(docs, 'version.json'))).version;
if (!version || (desktop && JSON.parse(read(path.join(desktop, 'package.json'))).version !== version)) {
  throw Error('Expected the same desktop version as docs/version.json (v' + version + ')');
}

// Share only browser code. Authentication, downloads, lighting and the homepage
// camera belong to Pages. Keep the web HTML instead of copying native entry points.
const shared = ['three.min.js', 'collectibles.js', 'design-engine.js', '7paws.js',
  'plaza-data.js', 'soft-brush.js', 'uv-board.js', 'creator.js', 'cat-hoods.js'];
const files = new Map();
const sha256 = {};
for (const name of shared) {
  const dir = name === 'cat-hoods.js' ? 'src/wok' : 'assets/pet/third-party/7paws';
  const dest = path.join(demo, name);
  const content = read(desktop ? path.join(desktop, dir, name) : dest);
  sha256[name] = hash(content);
  files.set(dest, content);
}
const pin = path.join(__dirname, 'cat-demo.lock.json');
const manifest = JSON.stringify({ version, sha256 }, null, 2) + '\n';
files.set(pin, manifest);
if (check) {
  const locked = JSON.parse(read(pin));
  if (locked.version !== version) throw Error('Refresh the website cat from v' + version);
  for (const name of shared) {
    if (locked.sha256[name] !== sha256[name]) throw Error('Release fingerprint mismatch: ' + name);
  }
}

const token = 'v=cat-' + version + '-' + hash(manifest).slice(0, 10);
const rig = shared.slice(0, 4);
const entries = [
  ['index.html', './demo/', [...shared.filter(name => name !== 'creator.js'), 'studio-lighting.js',
    'web-stage.js', 'studio-workbench.js', 'collection-ui.js']],
  ['demo/creator.html', '', shared.filter(name => name !== 'cat-hoods.js')],
  ['plaza.html', './demo/', ['collectibles.js', 'design-engine.js', 'plaza-data.js', 'plaza.js']],
  ['demo/fishing/index.html', '../', [...rig, 'cat-hoods.js']],
  ['demo/kitchen/index.html', '../', [...rig, 'cat-hoods.js']],
  ['demo/cannon/index.html', '../', rig],
  ['demo/cannon/bubbles.html', '../', rig],
  ['demo/ride/index.html', '../', rig],
  ['demo/plaza.js', '', ["./demo/'+src+'.js"]],
  ['demo/collection-ui.js', '', ["./assets/collection/'+id+'.webp"]]
];
for (const [file, prefix, required] of entries) {
  const dest = path.join(docs, file);
  const page = read(dest).replace(/\bv=cat[\w.-]+/g, token);
  for (const name of required) {
    if (!page.includes("'" + prefix + name + '?' + token + "'") &&
        !page.includes('"' + prefix + name + '?' + token + '"')) {
      throw Error(file + ' must load ' + prefix + name + '?' + token);
    }
  }
  if (file === 'demo/plaza.js' && !page.includes("script('7paws')")) {
    throw Error('The plaza preview must use the shared model');
  }
  files.set(dest, page);
}

// Validate the complete source and all entry points before changing any file.
for (const [file, content] of files) {
  if (fs.existsSync(file) && read(file) === content) continue;
  if (check) throw Error('Out of date: ' + path.relative(root, file));
  fs.writeFileSync(file, content);
}
console.log(check ? 'Verified' : 'Synced', shared.length, 'desktop assets and', entries.length, 'web entries,', token);
