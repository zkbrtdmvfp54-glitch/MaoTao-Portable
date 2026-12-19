const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { SettingsStore, localDate, WARDROBE_PRICES, resolveWardrobePreview } = require('../src/main/settings.js');

const ROOT = path.resolve(__dirname, '..');

function makeTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'maotao-wardrobe-test-'));
}

function readPersisted(dir) {
  return JSON.parse(fs.readFileSync(path.join(dir, 'preferences.json'), 'utf8'));
}

test('SettingsStore defaults to Silver Tabby (Maotao) coat and starter wardrobe unlocks', () => {
  const dir = makeTempDir();
  try {
    const store = new SettingsStore(dir);
    assert.equal(store.prefs.coat, 'silvertabby');
    assert.equal(store.prefs.accessory, 'crown');
    assert.equal(store.prefs.neckAccessory, 'none');
    assert.equal(store.prefs.neckColor, 'auto');

    assert.equal(typeof store.wardrobe.fish, 'number');
    assert.equal(store.wardrobe.fish, 15);
    for (const key of [
      'head:none',
      'head:crown',
      'head:headphones',
      'neck:none',
      'neck:bell',
      'desk:cream',
      'desk:matcha',
    ]) {
      assert.ok(store.wardrobe.unlocked.includes(key), `expected starter unlock ${key}`);
    }
    store.flush();
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('SettingsStore accepts ocean keyboardStyle and crimson colors', () => {
  const dir = makeTempDir();
  try {
    const store = new SettingsStore(dir);
    store.set('keyboardStyle', 'ocean');
    store.set('accessoryColor', 'crimson');
    store.set('neckColor', 'crimson');
    store.flush();

    const saved = readPersisted(dir);
    assert.equal(saved.prefs.keyboardStyle, 'ocean');
    assert.equal(saved.prefs.accessoryColor, 'crimson');
    assert.equal(saved.prefs.neckColor, 'crimson');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('SettingsStore migrates legacy bell and scarf from accessory to neckAccessory', () => {
  for (const legacyItem of ['bell', 'scarf']) {
    const dir = makeTempDir();
    try {
      fs.writeFileSync(
        path.join(dir, 'preferences.json'),
        JSON.stringify({
          prefs: { accessory: legacyItem },
          wardrobe: { fish: 30, unlocked: ['head:none'], lastDailyBonus: localDate() },
        })
      );
      const store = new SettingsStore(dir);
      assert.equal(store.prefs.accessory, 'none');
      assert.equal(store.prefs.neckAccessory, legacyItem);
      assert.ok(store.wardrobe.unlocked.includes(`neck:${legacyItem}`));
      store.flush();
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

test('SettingsStore awards daily check-in bonus once per calendar day', () => {
  const dir = makeTempDir();
  try {
    fs.writeFileSync(
      path.join(dir, 'preferences.json'),
      JSON.stringify({
        prefs: { coat: 'maotao' },
        wardrobe: { fish: 30, unlocked: ['head:none'], lastDailyBonus: '2000-01-01' },
      })
    );
    const first = new SettingsStore(dir);
    assert.equal(first.wardrobe.fish, 33);
    assert.equal(first.wardrobe.lastDailyBonus, localDate());
    first.flush();

    const second = new SettingsStore(dir);
    assert.equal(second.wardrobe.fish, 33);
    second.flush();
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('SettingsStore earns fish from keys, pets, and Pomodoro bonuses without polluting stats', () => {
  const dir = makeTempDir();
  try {
    fs.writeFileSync(
      path.join(dir, 'preferences.json'),
      JSON.stringify({
        prefs: { coat: 'maotao' },
        stats: { date: localDate(), keys: 0, clicks: 0 },
        wardrobe: { fish: 30, unlocked: ['head:none'], keyProgress: 0, petProgress: 0, lastDailyBonus: localDate() },
      })
    );
    const store = new SettingsStore(dir);
    const startFish = store.wardrobe.fish;

    for (let i = 0; i < 119; i++) store.count('keys');
    assert.equal(store.wardrobe.fish, startFish);
    store.count('keys');
    assert.equal(store.wardrobe.fish, startFish + 1);

    for (let i = 0; i < 11; i++) store.count('pets');
    assert.equal(store.wardrobe.fish, startFish + 1);
    store.count('pets');
    assert.equal(store.wardrobe.fish, startFish + 2);

    store.earnFish(3);
    assert.equal(store.wardrobe.fish, startFish + 5);
    store.flush();

    const saved = readPersisted(dir);
    assert.deepEqual(Object.keys(saved.stats).sort(), ['clicks', 'date', 'keys']);
    assert.equal(saved.stats.keys, 120);
    assert.equal(saved.stats.clicks, 0);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('SettingsStore unlockOrEquip deducts fish once, equips across slots, and rejects unaffordable items', () => {
  const dir = makeTempDir();
  try {
    fs.writeFileSync(
      path.join(dir, 'preferences.json'),
      JSON.stringify({
        prefs: { coat: 'maotao', accessory: 'crown', neckAccessory: 'none', keyboardStyle: 'cream' },
        wardrobe: { fish: WARDROBE_PRICES['neck:bowtie'], unlocked: ['head:none', 'head:crown', 'neck:none', 'desk:cream'], lastDailyBonus: localDate() },
      })
    );
    const store = new SettingsStore(dir);
    const bowtiePrice = WARDROBE_PRICES['neck:bowtie'];
    assert.ok(bowtiePrice > 0);

    const buyNeck = store.unlockOrEquip('neck:bowtie');
    assert.equal(buyNeck.ok, true);
    assert.equal(buyNeck.unlockedNow, true);
    assert.equal(buyNeck.fish, 0);
    assert.equal(store.prefs.neckAccessory, 'bowtie');
    assert.equal(store.prefs.accessory, 'crown');

    const reEquipNeck = store.unlockOrEquip('neck:bowtie');
    assert.equal(reEquipNeck.ok, true);
    assert.equal(reEquipNeck.unlockedNow, false);
    assert.equal(reEquipNeck.fish, 0);

    const buyExpensive = store.unlockOrEquip('desk:ocean');
    assert.equal(buyExpensive.ok, false);
    assert.ok(buyExpensive.needed > 0);
    assert.equal(store.prefs.keyboardStyle, 'cream');

    store.earnFish(WARDROBE_PRICES['desk:ocean']);
    const buyOcean = store.unlockOrEquip('desk:ocean');
    assert.equal(buyOcean.ok, true);
    assert.equal(buyOcean.unlockedNow, true);
    assert.equal(store.prefs.keyboardStyle, 'ocean');
    store.flush();
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('Desktop 7paws.js and docs/demo/7paws.js stay byte-for-byte identical', () => {
  const desktopModel = fs.readFileSync(path.join(ROOT, 'assets', 'pet', 'third-party', '7paws', '7paws.js'));
  const webModel = fs.readFileSync(path.join(ROOT, 'docs', 'demo', '7paws.js'));
  assert.equal(Buffer.compare(desktopModel, webModel), 0);
});

test('All menu coats can be preselected for the companion and survive a restart independently', async () => {
  const { COATS, companionCoatInfo } = await import('../src/renderer/desk-ui.js');
  const dir = makeTempDir();
  try {
    const store = new SettingsStore(dir);
    assert.equal(companionCoatInfo('unknown').id, store.prefs.companionCoat);
    for (const { id } of COATS) {
      store.set('companionCoat', id);
      assert.equal(store.prefs.companionCoat, id);
      assert.equal(store.prefs.coat, 'silvertabby');
      assert.equal(store.prefs.companionEnabled, false);
    }
    store.set('companionCoat', 'mainecoon');
    store.set('companionCoat', 'unknown');
    store.set('companionEnabled', true);
    store.set('coat', 'orange');
    store.flush();
    const saved = new SettingsStore(dir);
    assert.equal(saved.prefs.coat, 'orange');
    assert.equal(saved.prefs.companionEnabled, true);
    assert.equal(saved.prefs.companionCoat, 'mainecoon');
    saved.set('coat', 'maotao');
    saved.set('companionCoat', 'maotao');
    saved.flush();
    const both = new SettingsStore(dir).prefs;
    assert.equal(both.coat, 'maotao');
    assert.equal(both.companionCoat, 'maotao');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('SettingsStore validates all active breeds, customCat flags, paintLayers, furLength, eyeHighlight, passThroughOpacity, and sound switches', () => {
  const dir = makeTempDir();
  try {
    const store = new SettingsStore(dir);
    for (const breed of [
      'silvertabby', 'solidblack', 'black', 'orange', 'bluegrey', 'white', 'calico', 'siamese', 'ragdoll',
      'lihua', 'goldenshaded', 'silvershaded', 'custom'
    ]) {
      store.set('coat', breed);
      assert.equal(store.prefs.coat, breed);
    }
    store.set('customCat', {
      facePattern: 'bicolor_v',
      bodyPattern: 'saddle',
      tailPattern: 'tip',
      faceSpread: 65,
      sockHeight: 70,
      patternIntensity: 90,
      paintLayers: { head: 'data:image/png;base64,iVBORw0KGgo=' }
    });
    assert.equal(store.prefs.customCat.facePattern, 'bicolor_v');
    assert.equal(store.prefs.customCat.bodyPattern, 'saddle');
    assert.equal(store.prefs.customCat.paintLayers.head, 'data:image/png;base64,iVBORw0KGgo=');

    store.set('furLength', 'long');
    store.set('eyeHighlight', 'classic');
    store.set('pawGloves', 'pink');
    store.set('showWhiskers', false);
    store.set('personality', 'clingy');
    store.set('passThroughOpacity', 0.15);
    store.set('keySwitch', 'bubble');
    store.set('companionEnabled', true);
    store.set('companionCoat', 'silvershaded');
    store.set('showMug', false);
    store.set('powerSave', true);
    store.set('keyboardStyle', 'custom');
    store.set('keyboardCustom', { case: '#121314', plain: '#fffaf0', mod: '#d0cbb8', accent: '#ff77aa', mug: '#77bbff' });

    for (const acc of ['xmas', 'birthday', 'flower', 'glasses']) {
      store.set('accessory', acc);
      assert.equal(store.prefs.accessory, acc);
    }
    store.set('neckAccessory', 'pearl');
    assert.equal(store.prefs.neckAccessory, 'pearl');
    for (const kb of ['paw', 'strawberry']) {
      store.set('keyboardStyle', kb);
      assert.equal(store.prefs.keyboardStyle, kb);
    }
    store.set('keyboardStyle', 'custom');

    store.set('customCat', {
      name: '  测试渐层小猫  ',
      fur: '#fafbfc',
      patternColor: '#7d8692',
      shaded: true,
      earTufts: true,
      spots: true,
      longHair: true,
      eyeLeft: '#7bc844',
      eyeRight: '#45a3e5',
      headSize: 9.9,
      tailThick: 0.1
    });
    store.flush();

    const saved = new SettingsStore(dir);
    assert.equal(saved.prefs.coat, 'custom');
    assert.equal(saved.prefs.furLength, 'long');
    assert.equal(saved.prefs.eyeHighlight, 'classic');
    assert.equal(saved.prefs.pawGloves, 'pink');
    assert.equal(saved.prefs.showWhiskers, false);
    assert.equal(saved.prefs.personality, 'clingy');
    assert.equal(saved.prefs.passThroughOpacity, 0.15);
    assert.equal(saved.prefs.keySwitch, 'bubble');
    assert.equal(saved.prefs.companionEnabled, true);
    assert.equal(saved.prefs.companionCoat, 'silvershaded');
    assert.equal(saved.prefs.showMug, false);
    assert.equal(saved.prefs.powerSave, true);
    assert.equal(saved.prefs.keyboardStyle, 'custom');
    assert.equal(saved.prefs.keyboardCustom.accent, '#ff77aa');
    assert.equal(saved.prefs.customCat.name, '测试渐层小猫');
    assert.equal(saved.prefs.customCat.shaded, true);
    assert.equal(saved.prefs.customCat.earTufts, true);
    assert.equal(saved.prefs.customCat.spots, true);
    assert.equal(saved.prefs.customCat.eyeLeft, '#7bc844');
    assert.equal(saved.prefs.customCat.eyeRight, '#45a3e5');
    assert.equal(saved.prefs.customCat.headSize, 1.3);
    assert.equal(saved.prefs.customCat.tailThick, 0.65);

    // Try-on preview merges item & color non-destructively without mutating stored prefs, fish, or unlocks
    const beforeFish = saved.wardrobe.fish;
    const trialPrefs = resolveWardrobePreview(saved.prefs, { itemKey: 'neck:bib', colorId: 'sage' });
    assert.equal(trialPrefs.neckAccessory, 'bib');
    assert.equal(trialPrefs.neckColor, 'sage');
    assert.equal(saved.prefs.neckAccessory, 'pearl');
    assert.equal(saved.wardrobe.fish, beforeFish);
    assert.ok(!saved.wardrobe.unlocked.includes('neck:bib'));

    const unknownTrial = resolveWardrobePreview(saved.prefs, { itemKey: 'neck:doesnotexist', colorId: 'sage' });
    assert.equal(unknownTrial.neckAccessory, 'pearl');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
