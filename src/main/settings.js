const fs = require('node:fs');
const path = require('node:path');

const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const DEFAULT_CUSTOM_CAT = Object.freeze({
  name: '我的小猫',
  pattern: 'custom',
  fur: '#ebb064',
  patternColor: '#c97b34',
  calicoColor: '#262426',
  chestColor: '#fff8ec',
  innerColor: '#efb09e',
  noseColor: '#df918d',
  eyeLeft: '#99b854',
  eyeRight: '#99b854',
  lineColor: 'auto',
  blushEnabled: true,
  blushColor: '#f38da1',
  blushStrength: 0.45,
  tabby: true,
  spots: false,
  vanCap: false,
  lightMuzzle: true,
  lightBib: true,
  tuxedo: false,
  whiteSocks: false,
  calicoPatches: false,
  points: false,
  showInnerEar: true,
  showNoseMouth: true,
  shaded: false,
  longHair: false,
  furStyle: 'fluffy',
  earTufts: false,
  headSize: 1.0,
  headW: 1.0,
  bodyW: 1.0,
  earSize: 1.0,
  earSpread: 1.0,
  eyeSize: 1.0,
  eyeSpread: 1.0,
  eyeTilt: 0.11,
  tailThick: 1.0
});
const DEFAULT_KEYBOARD_CUSTOM = Object.freeze({
  case: '#1c1d1a',
  plain: '#fbfbf3',
  mod: '#e3dfce',
  accent: '#f2b25c',
  mug: '#9ac3e0'
});

function sanitizeNum(val, min, max, fallback) {
  const n = Number(val);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n * 100) / 100)) : fallback;
}
function sanitizeHex(val, fallback) {
  return typeof val === 'string' && HEX_RE.test(val) ? val.toLowerCase() : fallback;
}
function sanitizeCustomCat(raw) {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_CUSTOM_CAT };
  const name = typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim().slice(0, 24) : DEFAULT_CUSTOM_CAT.name;
  const legacyPat = typeof raw.pattern === 'string' ? raw.pattern : '';
  const hasFlags = ['tabby', 'spots', 'vanCap', 'tuxedo', 'calicoPatches', 'points', 'shaded'].some(k => k in raw);
  const bool = (k, def) => typeof raw[k] === 'boolean' ? raw[k] : def;
  return {
    name,
    pattern: typeof raw.pattern === 'string' && ['custom', 'solid', 'tabby', 'tuxedo', 'ragdoll', 'siamese', 'calico', 'van', 'blaze', 'shaded', 'spots'].includes(raw.pattern)
      ? raw.pattern : 'custom',
    fur: sanitizeHex(raw.fur, DEFAULT_CUSTOM_CAT.fur),
    patternColor: sanitizeHex(raw.patternColor, DEFAULT_CUSTOM_CAT.patternColor),
    calicoColor: sanitizeHex(raw.calicoColor, DEFAULT_CUSTOM_CAT.calicoColor),
    chestColor: sanitizeHex(raw.chestColor, DEFAULT_CUSTOM_CAT.chestColor),
    innerColor: sanitizeHex(raw.innerColor, DEFAULT_CUSTOM_CAT.innerColor),
    noseColor: sanitizeHex(raw.noseColor, DEFAULT_CUSTOM_CAT.noseColor),
    eyeLeft: sanitizeHex(raw.eyeLeft, DEFAULT_CUSTOM_CAT.eyeLeft),
    eyeRight: sanitizeHex(raw.eyeRight, sanitizeHex(raw.eyeLeft, DEFAULT_CUSTOM_CAT.eyeRight)),
    lineColor: raw.lineColor === 'auto' ? 'auto' : sanitizeHex(raw.lineColor, 'auto'),
    blushEnabled: bool('blushEnabled', DEFAULT_CUSTOM_CAT.blushEnabled),
    blushColor: sanitizeHex(raw.blushColor, DEFAULT_CUSTOM_CAT.blushColor),
    blushStrength: sanitizeNum(raw.blushStrength, 0, 1, DEFAULT_CUSTOM_CAT.blushStrength),
    tabby: hasFlags ? bool('tabby', false) : legacyPat === 'tabby',
    spots: hasFlags ? bool('spots', false) : legacyPat === 'spots',
    vanCap: hasFlags ? bool('vanCap', false) : legacyPat === 'van',
    lightMuzzle: hasFlags ? bool('lightMuzzle', true) : (legacyPat !== 'solid'),
    lightBib: hasFlags ? bool('lightBib', true) : (legacyPat !== 'solid'),
    tuxedo: hasFlags ? bool('tuxedo', false) : legacyPat === 'tuxedo',
    whiteSocks: hasFlags ? bool('whiteSocks', false) : legacyPat === 'tuxedo',
    calicoPatches: hasFlags ? bool('calicoPatches', false) : legacyPat === 'calico',
    points: hasFlags ? bool('points', false) : (legacyPat === 'siamese' || legacyPat === 'ragdoll'),
    showInnerEar: bool('showInnerEar', true),
    showNoseMouth: bool('showNoseMouth', true),
    shaded: hasFlags ? bool('shaded', false) : legacyPat === 'shaded',
    longHair: bool('longHair', DEFAULT_CUSTOM_CAT.longHair),
    furStyle: ['velvet','fluffy','cards'].includes(raw.furStyle) ? raw.furStyle : DEFAULT_CUSTOM_CAT.furStyle,
    furScale: sanitizeNum(raw.furScale, 0, 1.4, bool('longHair', DEFAULT_CUSTOM_CAT.longHair) ? 1.0 : 0),
    earTufts: hasFlags ? bool('earTufts', false) : bool('longHair', false),
    headSize: sanitizeNum(raw.headSize, 0.80, 1.30, DEFAULT_CUSTOM_CAT.headSize),
    headW: sanitizeNum(raw.headW, 0.82, 1.25, DEFAULT_CUSTOM_CAT.headW),
    bodyW: sanitizeNum(raw.bodyW, 0.78, 1.25, DEFAULT_CUSTOM_CAT.bodyW),
    earSize: sanitizeNum(raw.earSize, 0.75, 1.45, DEFAULT_CUSTOM_CAT.earSize),
    earSpread: sanitizeNum(raw.earSpread, 0.80, 1.30, DEFAULT_CUSTOM_CAT.earSpread),
    eyeSize: sanitizeNum(raw.eyeSize, 0.80, 1.35, DEFAULT_CUSTOM_CAT.eyeSize),
    eyeSpread: sanitizeNum(raw.eyeSpread, 0.80, 1.25, DEFAULT_CUSTOM_CAT.eyeSpread),
    eyeTilt: sanitizeNum(raw.eyeTilt, -0.35, 0.45, DEFAULT_CUSTOM_CAT.eyeTilt),
    tailThick: sanitizeNum(raw.tailThick, 0.65, 1.45, DEFAULT_CUSTOM_CAT.tailThick),
    facePattern: typeof raw.facePattern === 'string' && ['auto', 'none', 'bicolor_v', 'colorpoint', 'bangs_center', 'bangs_side', 'calico_face', 'cow_patch', 'tabby_mask'].includes(raw.facePattern) ? raw.facePattern : 'auto',
    bodyPattern: typeof raw.bodyPattern === 'string' && ['auto', 'none', 'saddle', 'shaded_back', 'tuxedo_bib', 'tabby_mackerel', 'calico', 'tortie'].includes(raw.bodyPattern) ? raw.bodyPattern : 'auto',
    tailPattern: typeof raw.tailPattern === 'string' && ['auto', 'none', 'tip', 'rings', 'bicolor'].includes(raw.tailPattern) ? raw.tailPattern : 'auto',
    faceSpread: sanitizeNum(raw.faceSpread, 0, 100, 50),
    sockHeight: sanitizeNum(raw.sockHeight, 0, 100, 45),
    patternIntensity: sanitizeNum(raw.patternIntensity, 15, 100, 88),
    paintLayers: (() => {
      const pl = raw.paintLayers && typeof raw.paintLayers === 'object' ? raw.paintLayers : {};
      const clean = {};
      for (const slot of ['head', 'body', 'tail', 'armL', 'armR']) {
        const v = pl[slot];
        clean[slot] = (typeof v === 'string' && v.startsWith('data:image/png;base64,') && v.length <= 2400000) ? v : '';
      }
      return clean;
    })()
  };
}
function sanitizeKeyboardCustom(raw) {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_KEYBOARD_CUSTOM };
  return {
    case: sanitizeHex(raw.case, DEFAULT_KEYBOARD_CUSTOM.case),
    plain: sanitizeHex(raw.plain, DEFAULT_KEYBOARD_CUSTOM.plain),
    mod: sanitizeHex(raw.mod, DEFAULT_KEYBOARD_CUSTOM.mod),
    accent: sanitizeHex(raw.accent, DEFAULT_KEYBOARD_CUSTOM.accent),
    mug: sanitizeHex(raw.mug, DEFAULT_KEYBOARD_CUSTOM.mug)
  };
}

const defaults = Object.freeze({
  top: true, keyboard: true, sound: true, keySound: true, focusMode: false, standbyMode: false, volume: 0.7,
  size: 'medium', scale: 1, dock: 'right', view: 'cat', keyboardStyle: 'cream', keyboardCustom: DEFAULT_KEYBOARD_CUSTOM, keyboardNeon: false, mouseStyle: 'classic',
  showMug: true, mugStyle: 'auto', mugColor: 'auto', showWhiskers: true, pawGloves: 'auto', theme: 'cream',
  coat: 'silvertabby', furLength: 'auto', eyeColor: 'auto', eyeHighlight: 'sparkle', eyeStyle: 'auto',
  accessory: 'crown', accessoryColor: 'auto', neckAccessory: 'none', neckColor: 'auto',
  mouthAccessory: 'none', ambientEffect: 'none',
  companionEnabled: false, companionCoat: 'calico', companionFurLength: 'auto', customCat: DEFAULT_CUSTOM_CAT,
  personality: 'balanced', sleepMinutes: 5, leftMouse: false, numpad: false, showKeyChips: true,
  privacyMode: false, clickThrough: false, petOpacity: 1, passThroughOpacity: 0.28, powerSave: false,
  easterEggsEnabled: true, idleFpsThrottle: true,
  keyPitch: 0, mouseSound: 'crisp', purrSound: true, mirrorMouse: false, fullscreenHide: false,
  stickerOutline: true, stickerOutlineColor: '#EFE9DC', keyboardMaterial: 'matte',
  keyboardRgbMode: 'wave', gamepadMode: 'auto', gamepadStyle: 'cream', gamepadDeadzone: 0.15,
  autoEdgeSnap: true, snowEnabled: false, snowMode: 'screen', showNoteFab: true, keyBubbleStyle: 'classic',
  snowBuddies: [0,1,1,0,0,0], snowPlow: 'yellow', snowSleigh: true,
  cursorEnabled: false, cursorPack: 'classic', cursorBerryLink: false, cursorStyle: 'mochi', cursorSize: 48, cursorLinkCoat: true,
  focusMinutes: 25, breakMinutes: 5,
  hideOnClose: true, launchAtStartup: false, keySwitch: 'brown', position: null
});
const COAT_LIST = [
  'silvertabby', 'solidblack', 'black', 'orange', 'bluegrey', 'white', 'calico', 'siamese', 'ragdoll',
  'lihua', 'goldenshaded', 'silvershaded', 'mainecoon', 'devon', 'maotao', 'custom'
];
const WARDROBE_PRICES = Object.freeze(require('../renderer/wardrobe-prices.json'));
const idsFor = slot => Object.keys(WARDROBE_PRICES).filter(k => k.startsWith(slot+':')).map(k => k.slice(slot.length+1));
// In older saves these two props were paid for as hats.
function migrateMouth(prefs, inventory) {
  if (prefs?.accessory === 'fish' || prefs?.accessory === 'rose') {
    if (!prefs.mouthAccessory || prefs.mouthAccessory === 'none') prefs.mouthAccessory = prefs.accessory;
    prefs.accessory = 'none';
  }
  if (Array.isArray(inventory?.unlocked)) {
    inventory.unlocked = [...new Set(inventory.unlocked.map(k =>
      k === 'head:fish' || k === 'head:rose' ? 'mouth:'+k.slice(5) : k))];
  }
}
const choices = {
  size: ['small', 'medium', 'large'],
  dock: ['left', 'right'],
  view: ['cat', 'mirror'],
  keyboardStyle: ['cream', 'matcha', 'sakura', 'obsidian', 'ocean', 'paw', 'strawberry', 'xmas', 'custom'],
  mugStyle: idsFor('mug'),
  mouseStyle: ['classic', 'cheese', 'ladybug', 'orange', 'bone', 'seed', 'gift'],
  coat: COAT_LIST,
  companionCoat: COAT_LIST,
  furLength: ['auto', 'short', 'long'],
  companionFurLength: ['auto', 'short', 'long'],
  snowMode: ['local', 'screen'],
  snowPlow: ['off', 'yellow', 'red', 'ginger', 'ice'],
  pawGloves: ['auto', 'white', 'black', 'pink'],
  eyeColor: ['auto', 'gold', 'emerald', 'blue', 'amber', 'odd', 'violet', 'rose'],
  eyeHighlight: ['none', 'classic', 'sparkle'],
  eyeStyle: ['auto', 'cat', 'ring', 'round', 'slit', 'sleepy', 'star'],
  accessory: idsFor('head'),
  accessoryColor: ['auto', 'crimson', 'sage', 'obsidian', 'cream', 'caramel', 'mist', 'sakura'],
  neckAccessory: idsFor('neck'),
  mouthAccessory: idsFor('mouth'),
  ambientEffect: idsFor('aura'),
  neckColor: ['auto', 'crimson', 'mist', 'sakura', 'sage', 'obsidian', 'cream', 'caramel'],
  personality: ['balanced', 'aloof', 'clingy', 'feisty', 'timid'],
  theme: ['cream', 'mint', 'night', 'green'],
  keySwitch: ['blue', 'brown', 'red', 'silentRed', 'silver', 'starPink', 'typewriter', 'paw', 'bubble', 'musicbox', 'mahjong', 'woodenfish', 'piano', 'meowKey'],
  mouseSound: ['off', 'crisp', 'silent', 'paw', 'bubble', 'musicbox'],
  keyboardMaterial: ['matte', 'pudding', 'jelly'],
  keyboardRgbMode: ['wave', 'ripple', 'breathe', 'cyber'],
  gamepadMode: ['auto', 'keyboard', 'gamepad'],
  gamepadStyle: ['cream', 'obsidian', 'sakura', 'ocean', 'mint', 'taro'],
  keyBubbleStyle: ['classic', 'xmas', 'iridescent'],
  cursorPack: ['classic', 'blueberry'],
  cursorStyle: ['mochi', 'doodle'],
  cursorSize: [32, 48, 64, 80, 96],
  sleepMinutes: [0, 1, 2, 3, 5, 10]
};
const STARTER_UNLOCKED = [
  'rod:sprout',
  'head:none', 'head:crown', 'head:headphones', 'head:xmas', 'head:antler', 'head:birthday',
  'mouth:none', 'mouth:lolly', 'aura:none', 'aura:letters', 'mug:auto', 'mug:moonbun', 'neck:bag-bear',
  'neck:none', 'neck:bell', 'neck:xmascape', 'neck:xmasscarf',
  'desk:cream', 'desk:matcha', 'desk:custom'
];
function localDate(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map(value => String(value).padStart(2, '0')).join('-');
}
function validate(key, value) {
  if (choices[key]) return choices[key].includes(value);
  if (key === 'mugColor') return typeof value === 'string' && (value === 'auto' || /^#[0-9a-f]{6}$/i.test(value));
  if (typeof defaults[key] === 'boolean') return typeof value === 'boolean';
  if (key === 'volume') return Number.isFinite(value) && value >= 0 && value <= 1;
  if (key === 'keyPitch') return Number.isFinite(value) && Math.abs(value) <= .25;
  if (key === 'snowBuddies') return Array.isArray(value) && value.length === 6 &&
    value.every(v => Number.isInteger(v) && v >= 0 && v <= 3);
  if (key === 'petOpacity') return Number.isFinite(value) && value >= 0.2 && value <= 1;
  if (key === 'passThroughOpacity') return Number.isFinite(value) && value >= 0 && value <= 1;
  if (key === 'scale') return Number.isFinite(value) && value >= 0.75 && value <= 1.5;
  if (key === 'focusMinutes') return Number.isInteger(value) && value >= 1 && value <= 120;
  if (key === 'breakMinutes') return Number.isInteger(value) && value >= 1 && value <= 60;
  if (key === 'customCat') return Boolean(value && typeof value === 'object');
  if (key === 'keyboardCustom') return Boolean(value && typeof value === 'object');
  if (key === 'position') return value === null || (
    Number.isInteger(value?.x) && Number.isInteger(value?.y)
    && Math.abs(value.x) < 100000 && Math.abs(value.y) < 100000
  );
  return false;
}
const {activityFor, countActivity, checkedIn} = require('./activity');
class SettingsStore {
  constructor(directory) {
    this.file = path.join(directory, 'preferences.json');
    let data = {};
    try {
      data = JSON.parse(fs.readFileSync(this.file, 'utf8')) || {};
    } catch {}
    migrateMouth(data.prefs, data.wardrobe);
    this.prefs = { ...defaults, customCat: { ...DEFAULT_CUSTOM_CAT }, keyboardCustom: { ...DEFAULT_KEYBOARD_CUSTOM } };
    for (const key of Object.keys(defaults)) {
      if (key === 'customCat') {
        if (data.prefs?.customCat && typeof data.prefs.customCat === 'object') {
          this.prefs.customCat = sanitizeCustomCat(data.prefs.customCat);
        }
      } else if (key === 'keyboardCustom') {
        if (data.prefs?.keyboardCustom && typeof data.prefs.keyboardCustom === 'object') {
          this.prefs.keyboardCustom = sanitizeKeyboardCustom(data.prefs.keyboardCustom);
        }
      } else if (validate(key, data.prefs?.[key])) {
        this.prefs[key] = data.prefs[key];
      }
    }
    // Before dual cats, "maotao" was the legacy name for the default silver tabby.
    if (data.prefs?.coat === 'maotao' && !Object.hasOwn(data.prefs, 'companionCoat')) {
      this.prefs.coat = defaults.coat;
    }
    // Migrate legacy single-slot neckwear ('bell' | 'scarf') stored under prefs.accessory
    if ((data.prefs?.accessory === 'bell' || data.prefs?.accessory === 'scarf') && !data.prefs?.neckAccessory) {
      this.prefs.neckAccessory = data.prefs.accessory;
      this.prefs.accessory = 'none';
    }
    this.stats = data.stats;
    this.activity = activityFor(localDate(), data.activity);
    this.rollover();
    this.fishingReceipt = data.fishingReceipt || null;
    this.kitchen = Array.isArray(data.kitchen)?data.kitchen.slice(0,2):[];
    this.tankLayout = data.tankLayout||null;
    const rawW = data.wardrobe || {};
    const unlockedSet = new Set(STARTER_UNLOCKED);
    if (Array.isArray(rawW.unlocked)) {
      for (const k of rawW.unlocked) {
        if (k==='desk:neon' || Object.hasOwn(WARDROBE_PRICES, k)) unlockedSet.add(k);
      }
    }
    if(this.prefs.keyboardNeon)unlockedSet.add('desk:neon');
    unlockedSet.add(`head:${this.prefs.accessory}`);
    unlockedSet.add(`neck:${this.prefs.neckAccessory}`);
    unlockedSet.add(`mouth:${this.prefs.mouthAccessory}`);
    unlockedSet.add(`aura:${this.prefs.ambientEffect}`);
    unlockedSet.add(`mug:${this.prefs.mugStyle}`);
    unlockedSet.add(`desk:${this.prefs.keyboardStyle}`);
    const today = localDate();
    let fish = Number.isSafeInteger(rawW.fish) && rawW.fish >= 0 ? rawW.fish : 15;
    const prevBonus = typeof rawW.lastDailyBonus === 'string' ? rawW.lastDailyBonus : today;
    const gotDailyBonus = Boolean(data.wardrobe) && prevBonus !== today;
    if (gotDailyBonus) fish = Math.min(Number.MAX_SAFE_INTEGER, fish + 3);
    this.wardrobe = {
      fish,
      rod: unlockedSet.has('rod:'+rawW.rod) ? rawW.rod : 'sprout',
      unlocked: [...unlockedSet],
      keyProgress: Number.isSafeInteger(rawW.keyProgress) && rawW.keyProgress >= 0 ? rawW.keyProgress % 120 : 0,
      petProgress: Number.isSafeInteger(rawW.petProgress) && rawW.petProgress >= 0 ? rawW.petProgress % 12 : 0,
      lastDailyBonus: today,
      bubbleDay: typeof rawW.bubbleDay==='string' ? rawW.bubbleDay : ''
    };
    this.presets = Array.isArray(data.presets) ? data.presets : [];
    this._history = [];
    if (gotDailyBonus) this.schedule();
  }
  _pushHistory(prefs=this.prefs) {
    if (this._history.length >= 20) this._history.shift();
    this._history.push(structuredClone(prefs));
  }
  undo() {
    if (!this._history.length) return false;
    this.prefs = this._history.pop();
    this.schedule();
    return true;
  }
  resetKey(key) {
    if (!Object.hasOwn(defaults, key)) return false;
    this.set(key, structuredClone(defaults[key]));
    return true;
  }
  resetAll() {
    this._pushHistory();
    const keepPos = this.prefs.position;
    this.prefs = { ...structuredClone(defaults), position: keepPos };
    this.schedule();
    return true;
  }
  exportBackupJson() {
    const cfg = structuredClone(this.prefs);
    cfg.position = null;
    return JSON.stringify({
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      config: cfg,
      stats: structuredClone(this.stats),
      inventory: structuredClone(this.wardrobe),
      presets: structuredClone(this.presets)
    }, null, 2);
  }
  importBackupJson(raw) {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.config) {
      throw new Error('Invalid backup archive');
    }
    this._pushHistory();
    const keepPos = this.prefs.position;
    const nextPrefs = { ...structuredClone(defaults), position: keepPos };
    migrateMouth(parsed.config, parsed.inventory);
    for (const [k, v] of Object.entries(parsed.config)) {
      if (k !== 'position' && validate(k, v)) {
        nextPrefs[k] = k === 'customCat' ? sanitizeCustomCat(v) : k === 'keyboardCustom' ? sanitizeKeyboardCustom(v) : v;
      }
    }
    this.prefs = nextPrefs;
    if (parsed.stats && typeof parsed.stats === 'object') this.stats = parsed.stats;
    if (parsed.inventory && typeof parsed.inventory === 'object') {
      const claimed=this.wardrobe.bubbleDay===localDate();
      this.wardrobe = parsed.inventory;
      if(claimed)this.wardrobe.bubbleDay=localDate();
    }
    const owned=new Set(Array.isArray(this.wardrobe.unlocked)?this.wardrobe.unlocked:[]);
    for(const id of [...STARTER_UNLOCKED,'aura:'+this.prefs.ambientEffect,'mug:'+this.prefs.mugStyle])owned.add(id);
    this.wardrobe.unlocked=[...owned];
    if (Array.isArray(parsed.presets)) this.presets = parsed.presets;
    this.rollover();
    this.flush();
    return true;
  }
  rollover(now=new Date()) {
    const date = localDate(now);
    if (this.activity?.date !== date) this.activity = activityFor(date, this.activity);
    if (this.stats?.date !== date || !['keys', 'clicks'].every(key =>
      Number.isSafeInteger(this.stats[key]) && this.stats[key] >= 0)) {
      this.stats = { date, keys: 0, clicks: 0 };
    }
  }
  set(key, value) {
    if (!validate(key, value)) return;
    const slot=key==='mugStyle'?'mug':key==='ambientEffect'?'aura':
      key==='neckAccessory'&&value.startsWith('bag-')?'neck':null;
    if(slot && WARDROBE_PRICES[slot+':'+value]>0 && !this.wardrobe.unlocked.includes(slot+':'+value))return;
    this._pushHistory();
    this.prefs[key] = key === 'customCat'
      ? sanitizeCustomCat(value)
      : key === 'keyboardCustom'
        ? sanitizeKeyboardCustom(value)
        : value;
    this.schedule();
  }
  checkIn(date, level=1) {
    this.rollover();
    if (date!==this.activity.date) throw Error('日期已更新，请重新打开小票');
    const prior={...this.activity}, balance=this.wardrobe.fish;
    if (!checkedIn(this.activity,level)) return false;
    this.wardrobe.fish=Math.min(Number.MAX_SAFE_INTEGER,balance+10);
    if (!this.flush()) {
      this.activity=prior;
      this.wardrobe.fish=balance;
      throw Error('保存失败，请重试');
    }
    return true;
  }
  tick(focus=false) {
    this.rollover();
    this.activity.companionSec++;
    if (focus) this.activity.focusSec++;
    if (this.activity.companionSec % 60 === 0) this.schedule();
  }
  count(key,now=new Date()) {
    this.rollover(now);
    countActivity(this.activity,key,now);
    if (key === 'keys' || key === 'clicks') {
      this.stats[key] = Math.min(Number.MAX_SAFE_INTEGER, this.stats[key] + 1);
      if (key === 'keys') {
        this.wardrobe.keyProgress += 1;
        if (this.wardrobe.keyProgress >= 120) {
          const gained = Math.floor(this.wardrobe.keyProgress / 120);
          this.wardrobe.keyProgress %= 120;
          this.wardrobe.fish = Math.min(Number.MAX_SAFE_INTEGER, this.wardrobe.fish + gained);
        }
      }
      this.schedule();
    } else if (key === 'pets') {
      this.wardrobe.petProgress += 1;
      if (this.wardrobe.petProgress >= 12) {
        const gained = Math.floor(this.wardrobe.petProgress / 12);
        this.wardrobe.petProgress %= 12;
        this.wardrobe.fish = Math.min(Number.MAX_SAFE_INTEGER, this.wardrobe.fish + gained);
      }
      this.schedule();
    }
  }
  // One local calendar day, one completed round. The caller cannot set the date or amount.
  bubbleRound(result,shots=0) {
    const today=localDate(), w=this.wardrobe;
    if(result!=='status'&&(!['win','out'].includes(result)||!Number.isSafeInteger(shots)||shots<1))
      throw Error('请先完成一局');
    if(result==='status'||w.bubbleDay===today)return {award:0,claimed:w.bubbleDay===today,fish:w.fish};
    const {fish,bubbleDay}=w;
    w.fish=Math.min(Number.MAX_SAFE_INTEGER,fish+200);
    w.bubbleDay=today;
    if(!this.flush()){
      Object.assign(w,{fish,bubbleDay});
      throw Error('小鱼干保存失败，请重试');
    }
    return {award:w.fish-fish,claimed:true,fish:w.fish};
  }
  earnFish(amount) {
    if (!Number.isInteger(amount) || amount <= 0) return;
    this.wardrobe.fish = Math.min(Number.MAX_SAFE_INTEGER, this.wardrobe.fish + amount);
    this.schedule();
  }
  equipChromatic(claim) {
    const owned=this.wardrobe.unlocked.includes('desk:neon'), wasActive=this.prefs.keyboardNeon;
    if (!owned && !wasActive && claim?.legacyClaimed!==true && claim?.chromaticCount!==126) return {ok:false};
    if(!owned)this.wardrobe.unlocked.push('desk:neon');
    this.prefs.keyboardNeon=true;
    if(this.flush())return {ok:true};
    this.prefs.keyboardNeon=wasActive;
    if(!owned)this.wardrobe.unlocked.pop();
    return {ok:false};
  }
  unlockOrEquip(itemKey) {
    if (!Object.hasOwn(WARDROBE_PRICES, itemKey)) return { ok: false, needed: 0, fish: this.wardrobe.fish };
    const price = WARDROBE_PRICES[itemKey];
    const already = this.wardrobe.unlocked.includes(itemKey);
    if (!already) {
      if (this.wardrobe.fish < price) {
        return { ok: false, needed: price - this.wardrobe.fish, fish: this.wardrobe.fish };
      }
      this.wardrobe.fish -= price;
      this.wardrobe.unlocked.push(itemKey);
    }
    const [slot, id] = itemKey.split(':');
    if(slot==='mug'||slot==='aura'||itemKey.startsWith('neck:bag-')){
      const before=this.prefs;
      this.prefs={...before};
      if(slot==='mug'){
        this.prefs.mugStyle=id;
        this.prefs.showMug=true;
      }else if(slot==='aura')this.prefs.ambientEffect=id;
      else this.prefs.neckAccessory=id;
      if(!this.flush()){
        this.prefs=before;
        if(!already){this.wardrobe.fish+=price;this.wardrobe.unlocked.pop();}
        return {ok:false,fish:this.wardrobe.fish};
      }
      this._pushHistory(before);
      return {ok:true,unlockedNow:!already,fish:this.wardrobe.fish};
    }
    if (slot === 'rod') {
      const before=this.wardrobe.rod;
      this.wardrobe.rod=id;
      if (!this.flush()) {
        this.wardrobe.rod=before;
        if (!already) {this.wardrobe.fish+=price;this.wardrobe.unlocked.pop();}
        return {ok:false,fish:this.wardrobe.fish};
      }
      return {ok:true,unlockedNow:!already,fish:this.wardrobe.fish};
    }
    if (slot === 'head') this.set('accessory', id);
    else if (slot === 'neck') this.set('neckAccessory', id);
    else if (slot === 'mouth') this.set('mouthAccessory', id);
    else if (slot === 'desk') { this.set('keyboardStyle', id); this.prefs.keyboardNeon = false; }
    this.schedule();
    return { ok: true, unlockedNow: !already, fish: this.wardrobe.fish };
  }
  fishingTrade(id, amount) {
    if (typeof id!=='string' || !/^[a-zA-Z0-9-]{12,64}$/.test(id) || !Number.isSafeInteger(amount)
      || amount<1 || amount>5000) throw Error('invalid fishing transaction');
    const previous=this.fishingReceipt, balance=this.wardrobe.fish;
    if (id===previous?.id) {
      if (amount!==previous.amount) throw Error('transaction mismatch');
      return [true,balance];
    }
    if (balance+amount<0 || !Number.isSafeInteger(balance+amount)) return [false,balance];
    this.wardrobe.fish+=amount;
    this.fishingReceipt={id,amount};
    if (!this.flush()) {
      this.wardrobe.fish=balance;
      this.fishingReceipt=previous;
      throw Error('could not save fishing wallet');
    }
    return [true,this.wardrobe.fish];
  }
  kitchenOrder(mode,order,day=localDate()) {
    const index=['wok','coffee'].indexOf(mode);
    if(index<0)throw Error('无效的厨房');
    const rates=[4,7,10],limit=100;
    const previous=this.kitchen[index],balance=this.wardrobe.fish;
    const book=JSON.parse(JSON.stringify(previous||{items:{},last:null,paid:0,earned:0,day}));
    if(book.day<day){book.day=day;book.earned=0;}
    const statement=()=>({...book,limit,rates,balance:this.wardrobe.fish});
    if(!order)return statement();
    const {seq,stars,recipe,action}=order;
    const last=book.last;
    if(last&&last.seq===seq&&last.action===action&&last.recipe===recipe&&last.stars===stars)return statement();
    const list=mode==='wok'?require('../wok/wok-recipes.json'):require('../renderer/kitchen/coffee.json');
    if(!Number.isSafeInteger(seq)||seq!==(last?.seq||0)+1||!list.recipes.some(r=>r.id===recipe)
      ||![1,2,3].includes(stars))throw Error('无效的订单');
    const dish=book.items[recipe]??={made:0,best:0,stock:[0,0,0]};
    const i=stars-1;
    if(action==='finish'){
      dish.made++;dish.best=Math.max(dish.best,stars);dish.stock[i]++;
      book.paid=0;
    }else if(action==='sell'&&dish.stock[i]>0&&book.earned<limit){
      const paid=Math.min(rates[i],limit-book.earned);
      if(!Number.isSafeInteger(balance+paid))throw Error('钱包已满');
      dish.stock[i]--;book.earned+=paid;book.paid=paid;
      this.wardrobe.fish+=paid;
    }else throw Error('成品或今日额度不足');
    book.last={seq,stars,recipe,action};
    this.kitchen[index]=book;
    if(!this.flush()){
      this.wardrobe.fish=balance;
      this.kitchen[index]=previous;
      throw Error('未能保存成品和钱包，请重试');
    }
    return statement();
  }
  schedule() {
    this.pending ??= setTimeout(() => this.flush(), 1000);
  }
  flush() {
    clearTimeout(this.pending);
    this.pending = null;
    try {
      fs.mkdirSync(path.dirname(this.file), { recursive: true });
      fs.writeFileSync(this.file + '.tmp', JSON.stringify({ prefs: this.prefs, stats: this.stats, activity:this.activity, wardrobe: this.wardrobe, presets: this.presets, fishingReceipt: this.fishingReceipt, kitchen:this.kitchen, tankLayout:this.tankLayout }, null, 2));
      fs.renameSync(this.file + '.tmp', this.file);
      return true;
    } catch (error) {
      console.error('毛桃设置写入失败', error.code);
    }
  }
}
function resolveWardrobePreview(basePrefs, trial) {
  if (!basePrefs || !trial || typeof trial.itemKey !== 'string') return basePrefs;
  if (!Object.hasOwn(WARDROBE_PRICES, trial.itemKey)) return basePrefs;
  const [slot, id] = trial.itemKey.split(':');
  const next = { ...basePrefs };
  if (slot === 'head') {
    next.accessory = id;
    if (typeof trial.colorId === 'string' && choices.accessoryColor.includes(trial.colorId)) next.accessoryColor = trial.colorId;
  } else if (slot === 'neck') {
    next.neckAccessory = id;
    if (typeof trial.colorId === 'string' && choices.neckColor.includes(trial.colorId)) next.neckColor = trial.colorId;
  } else if (slot === 'mouth') {
    next.mouthAccessory = id;
  } else if (slot === 'aura') {
    next.ambientEffect = id;
  } else if (slot === 'mug') {
    next.mugStyle = id;
    next.showMug = true;
  } else if (slot === 'desk') {
    next.keyboardStyle = id;
  }
  return next;
}
module.exports = { SettingsStore, localDate, WARDROBE_PRICES, DEFAULT_CUSTOM_CAT, sanitizeCustomCat, resolveWardrobePreview };
