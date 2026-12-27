/**
 * OutfitPresets — 纯本地穿搭套装与 MT1: 分享码引擎（Step 5 / 攻坚单 D）
 * 仅包含外观/毛色/配饰/键鼠样式，不含窗口坐标、音量等隐私或设备绑定信息。
 */

export const OUTFIT_KEYS = Object.freeze([
  'coat', 'furLength', 'eyeColor', 'eyeHighlight', 'eyeStyle',
  'accessory', 'accessoryColor', 'neckAccessory', 'neckColor',
  'mouthAccessory', 'tailAccessory','faceAccessory','wingAccessory', 'ambientEffect', 'mugStyle', 'mugColor',
  'keyboardStyle', 'mouseStyle', 'pawGloves'
]);

const STORAGE_KEY = 'maotao.outfitPresets.v1';

export function extractOutfitFromPrefs(prefs = {}) {
  const out = {};
  for (const key of OUTFIT_KEYS) {
    if (typeof prefs[key] === 'string' && prefs[key].length > 0 && prefs[key].length <= 40) {
      out[key] = prefs[key];
    }
  }
  if (out.accessory === 'fish' || out.accessory === 'rose') {
    out.mouthAccessory ||= out.accessory;
    out.accessory = 'none';
  }
  if(['glasses','shades'].includes(out.accessory)){out.faceAccessory=out.accessory;out.accessory='none'}
  if(['angelwings','snowwings','butterflywings'].includes(out.neckAccessory)){out.wingAccessory=out.neckAccessory;out.neckAccessory='none'}
  return out;
}

function toBase64Utf8(str) {
  if (typeof Buffer !== 'undefined') return Buffer.from(str, 'utf8').toString('base64');
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

function fromBase64Utf8(b64) {
  if (typeof Buffer !== 'undefined') return Buffer.from(b64, 'base64').toString('utf8');
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function encodeOutfitShareCode(name, outfit) {
  const payload = {
    v: 1,
    n: String(name || '我的套装').trim().slice(0, 24) || '我的套装',
    o: extractOutfitFromPrefs(outfit)
  };
  return 'MT1:' + toBase64Utf8(JSON.stringify(payload));
}

export function decodeOutfitShareCode(raw) {
  const text = String(raw || '').trim();
  if (!text.startsWith('MT1:')) {
    throw new Error('分享码必须以 MT1: 开头');
  }
  let parsed;
  try {
    parsed = JSON.parse(fromBase64Utf8(text.slice(4)));
  } catch {
    throw new Error('分享码解码失败，请检查是否完整粘贴');
  }
  if (!parsed || typeof parsed !== 'object' || !parsed.o || typeof parsed.o !== 'object') {
    throw new Error('分享码内容无效');
  }
  const outfit = extractOutfitFromPrefs(parsed.o);
  if (Object.keys(outfit).length === 0) {
    throw new Error('分享码未包含有效穿搭字段');
  }
  return {
    name: String(parsed.n || '导入套装').trim().slice(0, 24) || '导入套装',
    outfit
  };
}

export function loadLocalPresets(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem?.(STORAGE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function saveLocalPreset(name, prefs, storage = globalThis.localStorage) {
  const list = loadLocalPresets(storage);
  const label = String(name || '').trim().slice(0, 24) || `套装 ${list.length + 1}`;
  const entry = {
    id: `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name: label,
    outfit: extractOutfitFromPrefs(prefs),
    createdAt: new Date().toISOString()
  };
  const next = [entry, ...list].slice(0, 24);
  try { storage?.setItem?.(STORAGE_KEY, JSON.stringify(next)); } catch {}
  return { entry, list: next };
}

export function deleteLocalPreset(id, storage = globalThis.localStorage) {
  const next = loadLocalPresets(storage).filter(item => item.id !== id);
  try { storage?.setItem?.(STORAGE_KEY, JSON.stringify(next)); } catch {}
  return next;
}

/**
 * 将穿搭方案应用到桌面小猫；未解锁的付费槽位保持原状（与竞品安全策略一致）。
 */
export function applyOutfitToApi(outfit, unlockedList, api) {
  const unlocked = new Set(Array.isArray(unlockedList) ? unlockedList : []);
  const applied = [];
  const skipped = [];
  for (const [key, value] of Object.entries(extractOutfitFromPrefs(outfit))) {
    if (key === 'accessory' && value !== 'none' && unlocked.size > 0 && !unlocked.has(`head:${value}`)) {
      skipped.push(`head:${value}`);
      continue;
    }
    if (key === 'neckAccessory' && value !== 'none' && unlocked.size > 0 && !unlocked.has(`neck:${value}`)) {
      skipped.push(`neck:${value}`);
      continue;
    }
    if (key === 'tailAccessory' && !['none','tip-band'].includes(value) && !unlocked.has(`tail:${value}`)) {
      skipped.push(`tail:${value}`);
      continue;
    }
    if (key === 'mouthAccessory' && !['none','lolly'].includes(value) &&
        !unlocked.has(`mouth:${value}`) &&
        !(['fish','rose'].includes(value) && unlocked.has(`head:${value}`))) {
      skipped.push(`mouth:${value}`);
      continue;
    }
    if (key === 'keyboardStyle' && value !== 'custom' && unlocked.size > 0 && !unlocked.has(`desk:${value}`)) {
      skipped.push(`desk:${value}`);
      continue;
    }
    api?.menuCommand?.({ type: 'set', key, value });
    applied.push(key);
  }
  return { applied, skipped };
}
