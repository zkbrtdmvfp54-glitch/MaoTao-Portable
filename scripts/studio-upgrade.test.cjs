const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {files, manifest} = require('./update-manifest.cjs');
const signature = fs.readFileSync(path.resolve(__dirname, '../src-tauri/fixtures/example.signature'), 'utf8').trim();
test('stable update metadata lists all supported artifacts without including the preview or the legacy build', () => {
  const time = new Date('2026-12-26T12:00:00Z');
  const updates = manifest('2.3.1', () => signature + '\r\n', time);
  assert.equal(updates.version, '2.3.1');
  if(!process.env.MAOTAO_RELEASE_SUMMARY) assert.match(updates.notes, /长按.*毛线球/);
  assert.equal(updates.pub_date, time.toISOString());
  assert.deepEqual(Object.keys(updates.platforms).sort(), ['darwin-aarch64', 'darwin-x86_64', 'linux-x86_64', 'windows-x86_64']);
  for (const [platform, name] of Object.entries(files('2.3.1'))) {
    const item = updates.platforms[platform];
    const link = new URL(item.url);
    assert.equal(link.origin, 'https://github.com');
    assert.ok(link.pathname.endsWith('/releases/download/v2.3.1/' + name));
    assert.equal(item.signature, signature);
    assert.doesNotMatch(item.url, /local|studio|preview|win7/i);
  }
});
test('update metadata rejects unsigned, misplaced or pre-release versions', () => {
  for(const unsafe of ['2.3.1-local', 'v2.3.1', '2.3', '../2.3.1']) assert.throws(() => files(unsafe));
  for(const bad of ['', 'junk', signature.slice(0,30)]) assert.throws(() => manifest('2.3.1', () => bad));
  assert.throws(() => manifest('2.3.0', () => signature), /not bound/);
});
test('offline lab uses the real desktop movement, texture and hotspot modules', () => {
  const html = require('./studio/kitten-preview.cjs');
  for(const symbol of ['class KittenMotion', 'class Tracker', 'function posePaint(', 'function drawPlaymate(', 'function drawHotspot(']) {
    assert.ok(html.includes(symbol), symbol);
  }
  assert.ok(html.includes('MIT License'));
  const scripts=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length,1);
  assert.doesNotThrow(()=>new (require('node:vm').Script)(scripts[0][1]));
  assert.doesNotMatch(html,/<script\b[^>]*src=|<iframe\b|<link\b[^>]+href=['"]https?:/i);
});
