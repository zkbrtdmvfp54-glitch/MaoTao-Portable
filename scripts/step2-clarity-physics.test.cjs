const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const root = path.resolve(__dirname, '..');

test('T1-01..T1-06: WebGL renders directly at up to 2x DPR with 768px procedural textures, sticker outline, and anisotropic filtering', () => {
  const css = fs.readFileSync(path.join(root, 'src/renderer/style.css'), 'utf8');
  assert.match(css, /#pet-scene > canvas:not\(#pet\)[^}]*opacity:\s*1/);
  assert.match(css, /drop-shadow\(1\.5px 0 0 var\(--sticker-color\)\)/);

  const spRenderer = fs.readFileSync(path.join(root, 'src/renderer/pet/SevenPawsRenderer.js'), 'utf8');
  const drawBody = spRenderer.slice(spRenderer.indexOf('draw(context)'));
  assert.equal(drawBody.includes('context.drawImage(this.canvas'), false, 'must not resample WebGL via 2D drawImage');

  const sevenPaws = fs.readFileSync(path.join(root, 'assets/pet/third-party/7paws/7paws.js'), 'utf8');
  const demoPaws = fs.readFileSync(path.join(root, 'docs/demo/7paws.js'), 'utf8');
  assert.equal(sevenPaws, demoPaws, 'docs/demo/7paws.js must stay byte-for-byte identical');
  assert.match(sevenPaws, /premultipliedAlpha:\s*true/);
  assert.match(sevenPaws, /Math\.min\(2,\s*devicePixelRatio \|\| 1\)/);
  assert.match(sevenPaws, /const TEX = 768/);
  assert.match(sevenPaws, /t\.anisotropy = MAX_ANISO/);
  assert.match(sevenPaws, /setPowerSaveMode\(enabled\)/);
  assert.match(sevenPaws, /setKeyboardMaterial\(mode\)/);
});

test('T1-07: Rust settings allow full 50%-200% (0.5..2.0) scale range', () => {
  const settingsRs = fs.readFileSync(path.join(root, 'src-tauri/src/settings.rs'), 'utf8');
  assert.match(settingsRs, /p\.scale < 0\.5 \|\| p\.scale > 2\.0/);
});

test('T2-02 & T2-03: 2nd-order springStep converges smoothly at both 60Hz and 20Hz without overshoot instability', async () => {
  const { springStep } = await import(pathToFileURL(path.join(root, 'src/renderer/pet/PawMotion.js')).href);
  for (const dt of [1 / 60, 0.05]) {
    let x = 0, v = 0;
    const steps = Math.round(1.0 / dt);
    for (let i = 0; i < steps; i++) {
      [x, v] = springStep(x, v, 100, 240, 22, dt);
      assert.ok(Number.isFinite(x) && Number.isFinite(v));
      assert.ok(Math.abs(x) < 130, 'must not blow up');
    }
    assert.ok(Math.abs(x - 100) < 1.5, `spring should converge near 100 at dt=${dt}, got ${x}`);
  }
});
