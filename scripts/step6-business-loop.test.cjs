const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const root = path.resolve(__dirname, '..');

test('Step 6(F): WellnessMonitor triggers continuous-work rest and late-night reminders with cooldowns', async () => {
  const { WellnessMonitor } = await import(pathToFileURL(path.join(root, 'src/renderer/pet/WellnessAndLoop.js')).href);
  const wm = new WellnessMonitor({ workReminderMinutes: 50, breakResetMinutes: 3, lateNightEnabled: true, lateNightHour: 23.5 });

  const t0 = 1_000_000;
  for (let m = 0; m <= 50; m += 2) {
    wm.recordActivity(t0 + m * 60000);
  }
  const r1 = wm.evaluate(t0 + 51 * 60000, new Date('2026-12-10T14:00:00'));
  assert.equal(r1?.kind, 'rest');

  // Cooldown prevents immediate re-trigger
  const r2 = wm.evaluate(t0 + 52 * 60000, new Date('2026-12-10T14:01:00'));
  assert.equal(r2, null);

  // Late-night check at 23:45
  const r3 = wm.evaluate(t0 + 53 * 60000, new Date('2026-12-10T23:45:00'));
  assert.equal(r3?.kind, 'lateNight');
});

test('Step 6(F): computeAffinityLevel, getLocalHolidayGreeting, and CustomDialogues enforce bounds', async () => {
  const {
    computeAffinityLevel,
    getLocalHolidayGreeting,
    sanitizeDialoguePack,
    pickDialogue
  } = await import(pathToFileURL(path.join(root, 'src/renderer/pet/WellnessAndLoop.js')).href);

  assert.equal(computeAffinityLevel(0, 0).level, 1);
  assert.equal(computeAffinityLevel(2000, 10).level, 3);
  assert.equal(computeAffinityLevel(20000, 0).level, 5);

  assert.equal(getLocalHolidayGreeting(new Date('2026-12-25T10:00:00'))?.id, 'christmas');
  assert.equal(getLocalHolidayGreeting(new Date('2026-02-22T10:00:00'))?.id, 'cat_day');
  assert.equal(getLocalHolidayGreeting(new Date('2026-07-15T10:00:00')), null);

  const pack = sanitizeDialoguePack({
    rest: ['1', '2', '3', '4', '5', '6_overflow', '一二三四五六七八九十一二三四五六七八九十超长截断']
  });
  assert.equal(pack.rest.length, 5);
  assert.ok(pickDialogue('rest', pack).length <= 20);
});
