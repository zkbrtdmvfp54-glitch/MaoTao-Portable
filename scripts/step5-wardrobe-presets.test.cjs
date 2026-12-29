const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const root = path.resolve(__dirname, '..');

test('Step 5(D): OutfitPresets round-trips MT1 share codes and respects ownership on apply', async () => {
  const mod = await import(pathToFileURL(path.join(root, 'src/renderer/pet/OutfitPresets.js')).href);
  const {
    encodeOutfitShareCode,
    decodeOutfitShareCode,
    saveLocalPreset,
    loadLocalPresets,
    deleteLocalPreset,
    applyOutfitToApi
  } = mod;

  const outfit = {
    coat: 'orange',
    accessory: 'wizard',
    neckAccessory: 'bell',
    keyboardStyle: 'matcha',
    mouseStyle: 'cheese',
    volume: 0.9 // must be stripped!
  };
  const code = encodeOutfitShareCode('暖橘巫师', outfit);
  assert.ok(code.startsWith('MT1:'));

  const decoded = decodeOutfitShareCode(code);
  assert.equal(decoded.name, '暖橘巫师');
  assert.equal(decoded.outfit.coat, 'orange');
  assert.equal(decoded.outfit.accessory, 'wizard');
  assert.equal(decoded.outfit.volume, undefined, 'non-outfit prefs must not leak into share codes');

  assert.throws(() => decodeOutfitShareCode('BAD:123'), /MT1:/);

  // Storage round-trip with mock localStorage
  const mem = new Map();
  const mockStorage = {
    getItem: k => mem.get(k) ?? null,
    setItem: (k, v) => mem.set(k, v)
  };
  const { entry } = saveLocalPreset('测试套装', outfit, mockStorage);
  assert.equal(loadLocalPresets(mockStorage).length, 1);
  assert.equal(deleteLocalPreset(entry.id, mockStorage).length, 0);

  // Ownership check skips locked head:wizard while applying owned neck:bell & coat
  const cmds = [];
  const res = applyOutfitToApi(decoded.outfit, ['neck:bell', 'desk:matcha'], { menuCommand: c => cmds.push(c) });
  assert.deepEqual(res.skipped, ['head:wizard']);
  assert.ok(res.applied.includes('coat'));
  assert.ok(res.applied.includes('neckAccessory'));
  assert.ok(cmds.some(c => c.key === 'coat' && c.value === 'orange'));
});
