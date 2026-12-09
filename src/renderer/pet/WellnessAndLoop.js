/**
 * WellnessAndLoop — 纯本地健康提醒、本地节日彩蛋、亲密关系等级与自定义台词引擎（Step 6 / 攻坚单 F）
 * 100% 离线运行，无任何联网上报。
 */

const DIALOGUE_STORAGE_KEY = 'maotao.dialogues.v1';

export const DEFAULT_DIALOGUES = Object.freeze({
  rest: Object.freeze(['连续敲很久啦，歇会儿吧~', '伸个懒腰，喝口水哦~', '摸摸头再续 10 分钟~']),
  lateNight: Object.freeze(['夜深啦，早点休息哦~', '困困的…打个哈欠 Zzz', '熬夜会长黑眼圈的喵~']),
  frenzy: Object.freeze(['手速起飞啦！', '火力全开喵~', '键盘要冒烟啦！'])
});

export const AFFINITY_TIERS = Object.freeze([
  { level: 1, title: '初次见面', minPoints: 0 },
  { level: 2, title: '桌面熟客', minPoints: 300 },
  { level: 3, title: '默契搭档', minPoints: 1500 },
  { level: 4, title: '贴心密友', minPoints: 5000 },
  { level: 5, title: '灵魂猫伴', minPoints: 15000 }
]);

/** 基于纯本地累计敲键与摸头次数计算亲密关系等级（每升一级提高互动包容度） */
export function computeAffinityLevel(totalKeys = 0, totalPets = 0) {
  const points = Math.max(0, Math.floor(totalKeys)) + Math.max(0, Math.floor(totalPets)) * 25;
  let current = AFFINITY_TIERS[0];
  let next = AFFINITY_TIERS[1];
  for (let i = 0; i < AFFINITY_TIERS.length; i++) {
    if (points >= AFFINITY_TIERS[i].minPoints) {
      current = AFFINITY_TIERS[i];
      next = AFFINITY_TIERS[i + 1] || null;
    }
  }
  const progress = next
    ? Math.min(1, (points - current.minPoints) / Math.max(1, next.minPoints - current.minPoints))
    : 1;
  return {
    level: current.level,
    title: current.title,
    points,
    nextMinPoints: next ? next.minPoints : null,
    progress: Number(progress.toFixed(3))
  };
}

/** 纯本地公历节日与猫日彩蛋检测 */
export function getLocalHolidayGreeting(date = new Date()) {
  const m = date.getMonth() + 1;
  const d = date.getDate();
  if (m === 1 && d === 1) return { id: 'new_year', badge: '🎉 新年快乐', greeting: '新年快乐！今年也一起努力喵~' };
  if (m === 2 && d === 14) return { id: 'valentine', badge: '💖 情人节', greeting: '今天也要被温柔对待喵~' };
  if (m === 2 && d === 22) return { id: 'cat_day', badge: '🐾 猫咪日', greeting: '2.22 猫咪日快乐！多摸摸我吧~' };
  if (m === 6 && d === 1) return { id: 'children', badge: '🎈 儿童节', greeting: '永远保持童心喵~' };
  if (m === 10 && d === 31) return { id: 'halloween', badge: '🎃 万圣夜', greeting: '不给小鱼干就捣蛋喵！' };
  if (m === 12 && (d === 24 || d === 25)) return { id: 'christmas', badge: '🎄 圣诞快乐', greeting: '圣诞快乐！戴上圣诞帽过节吧~' };
  return null;
}

/** 自定义台词包：每场景最多 5 句，每句最多 20 字 */
export function sanitizeDialoguePack(raw = {}) {
  const out = {};
  for (const scene of Object.keys(DEFAULT_DIALOGUES)) {
    const arr = Array.isArray(raw?.[scene]) ? raw[scene] : [];
    const cleaned = arr
      .map(s => String(s || '').trim().slice(0, 20))
      .filter(Boolean)
      .slice(0, 5);
    if (cleaned.length) out[scene] = cleaned;
  }
  return out;
}

export function loadCustomDialogues(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem?.(DIALOGUE_STORAGE_KEY);
    return raw ? sanitizeDialoguePack(JSON.parse(raw)) : {};
  } catch {
    return {};
  }
}

export function saveCustomDialogues(pack, storage = globalThis.localStorage) {
  const clean = sanitizeDialoguePack(pack);
  try { storage?.setItem?.(DIALOGUE_STORAGE_KEY, JSON.stringify(clean)); } catch {}
  return clean;
}

export function pickDialogue(scene, customPack = {}) {
  const custom = Array.isArray(customPack?.[scene]) && customPack[scene].length ? customPack[scene] : null;
  const pool = custom || DEFAULT_DIALOGUES[scene] || DEFAULT_DIALOGUES.rest;
  return pool[Math.floor(Math.random() * pool.length)];
}

/** 连续工作久坐提醒 & 深夜催睡状态追踪器（纯本地时钟） */
export class WellnessMonitor {
  constructor(opts = {}) {
    this.workReminderMinutes = Number.isFinite(opts.workReminderMinutes) ? opts.workReminderMinutes : 50;
    this.breakResetMs = (opts.breakResetMinutes || 3) * 60000;
    this.lateNightEnabled = opts.lateNightEnabled !== false;
    this.lateNightHour = Number.isFinite(opts.lateNightHour) ? opts.lateNightHour : 23.5;
    this.workSessionStart = null;
    this.lastActiveAt = null;
    this.lastRestRemindAt = -Infinity;
    this.lastLateNightAt = -Infinity;
  }

  recordActivity(nowMs) {
    if (this.lastActiveAt === null || nowMs - this.lastActiveAt >= this.breakResetMs) {
      this.workSessionStart = nowMs;
    }
    this.lastActiveAt = nowMs;
  }

  evaluate(nowMs, date = new Date()) {
    // 1) Continuous work reminder
    if (
      this.workReminderMinutes > 0 &&
      this.workSessionStart !== null &&
      this.lastActiveAt !== null &&
      nowMs - this.lastActiveAt < this.breakResetMs &&
      nowMs - this.workSessionStart >= this.workReminderMinutes * 60000 &&
      nowMs - this.lastRestRemindAt >= 10 * 60000
    ) {
      this.lastRestRemindAt = nowMs;
      return { kind: 'rest', text: pickDialogue('rest') };
    }
    // 2) Late-night sleep reminder (e.g. >= 23:30 or < 05:00)
    if (this.lateNightEnabled && nowMs - this.lastLateNightAt >= 20 * 60000) {
      const hourVal = date.getHours() + date.getMinutes() / 60;
      if (hourVal >= this.lateNightHour || hourVal < 5.0) {
        this.lastLateNightAt = nowMs;
        return { kind: 'lateNight', text: pickDialogue('lateNight') };
      }
    }
    return null;
  }
}
