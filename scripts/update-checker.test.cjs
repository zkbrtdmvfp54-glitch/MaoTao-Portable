const assert = require('node:assert/strict');
const test = require('node:test');

async function loadChecker() {
  return import('../src/renderer/update-checker.js');
}

const release = (overrides = {}) => ({
  version: '2.1.11',
  releaseDate: '2026-12-11',
  title: '毛桃桌宠更新',
  downloadUrl: 'https://example.com/download',
  highlights: ['修复和优化'],
  ...overrides
});

function response(body) {
  return { ok: true, json: async () => body };
}

test('更新检测：没有新版本时不显示红点', async () => {
  const { createUpdateChecker } = await loadChecker();
  const checker = createUpdateChecker({
    localVersion: '2.1.11',
    fetchImpl: async () => response(release()),
    now: () => Date.parse('2026-12-12T04:00:00.000Z')
  });
  const result = await checker.check({ manual: true });
  assert.equal(result.status, 'current');
  assert.equal(result.updateAvailable, false);
  assert.equal(result.showDot, false);
});

test('更新检测：官网源不可用时尝试 GitHub Pages，两次请求均拒绝跳转', async () => {
  const { createUpdateChecker, UPDATE_FEED_URL, UPDATE_FEED_HTTPS_FALLBACK_URL } = await loadChecker();
  const requested = [];
  const checker = createUpdateChecker({
    localVersion: '2.1.9',
    fetchImpl: async (url, options) => {
      requested.push({ url, options });
      if (requested.length === 1) throw new TypeError('redirect blocked');
      return response(release());
    },
    now: () => Date.parse('2026-12-12T04:00:00.000Z')
  });
  const result = await checker.check({ manual: true });
  assert.equal(result.latest.version, '2.1.11');
  assert.equal(new URL(requested[0].url).origin + new URL(requested[0].url).pathname, UPDATE_FEED_URL);
  assert.equal(new URL(requested[1].url).origin + new URL(requested[1].url).pathname, UPDATE_FEED_HTTPS_FALLBACK_URL);
  assert.equal(requested.every(item => item.options.method === 'GET' && item.options.redirect === 'error'), true);
});

test('更新检测：远端版本高于本地时显示红点', async () => {
  const { createUpdateChecker } = await loadChecker();
  const checker = createUpdateChecker({
    localVersion: '2.1.9',
    fetchImpl: async () => response(release()),
    now: () => Date.parse('2026-12-12T04:00:00.000Z')
  });
  const found = await checker.check({ manual: true });
  assert.equal(found.showDot, true);
  assert.equal(found.updateAvailable, true);
});

test('更新检测：忽略新版后持久化忽略版本并隐藏红点', async () => {
  const { createUpdateChecker } = await loadChecker();
  let persisted;
  const checker = createUpdateChecker({
    localVersion: '2.1.9',
    fetchImpl: async () => response(release()),
    persist: async value => { persisted = value; },
    now: () => Date.parse('2026-12-12T04:00:00.000Z')
  });
  await checker.check({ manual: true });
  const ignored = await checker.ignoreLatest();
  assert.equal(ignored.showDot, false);
  assert.equal(persisted.ignoredVersion, '2.1.11');
});

test('更新检测：离线自动检查静默降级并记录自动检查时间', async () => {
  const { createUpdateChecker } = await loadChecker();
  let persisted;
  let requestOptions;
  const checker = createUpdateChecker({
    localVersion: '2.1.9',
    fetchImpl: async (_url, options) => {
      requestOptions = options;
      throw new TypeError('offline');
    },
    persist: async value => { persisted = value; },
    now: () => Date.parse('2026-12-12T04:00:00.000Z')
  });
  const result = await checker.check({ manual: false });
  assert.equal(result.status, 'offline');
  assert.equal(result.showDot, false);
  assert.equal(requestOptions.method, 'GET');
  assert.equal(requestOptions.cache, 'no-store');
  assert.equal(requestOptions.credentials, 'omit');
  assert.equal(persisted.lastAutoCheckAt, '2026-12-12T04:00:00.000Z');
});

test('更新检测：六小时内跳过自动检查，但手动检查仍强制刷新', async () => {
  const { createUpdateChecker } = await loadChecker();
  let requests = 0;
  const checker = createUpdateChecker({
    localVersion: '2.1.9',
    initialState: { lastAutoCheckAt: '2026-12-12T03:00:00.000Z' },
    fetchImpl: async () => { requests += 1; return response(release()); },
    now: () => Date.parse('2026-12-12T04:00:00.000Z')
  });
  await checker.check({ manual: false });
  assert.equal(requests, 0);
  await checker.check({ manual: true });
  assert.equal(requests, 1);
});

test('更新检测：仅通过系统浏览器打开 HTTPS 官网或下载地址', async () => {
  const { createUpdateChecker, OFFICIAL_SITE_URL, OFFICIAL_SITE_HTTPS_URL, UPDATE_FEED_URL, UPDATE_FEED_HTTPS_FALLBACK_URL } = await loadChecker();
  const opened = [];
  const checker = createUpdateChecker({
    localVersion: '2.1.9',
    initialState: { latest: release({ downloadUrl: 'javascript:alert(1)' }) },
    openExternal: async url => { opened.push(url); }
  });
  assert.equal(await checker.openOfficial(), true);
  assert.equal(await checker.openDownload(), true);
  assert.deepEqual(opened, [OFFICIAL_SITE_HTTPS_URL, OFFICIAL_SITE_HTTPS_URL]);
  assert.equal(OFFICIAL_SITE_URL, 'https://zkbrtdmvfp54-glitch.github.io/MaoTao-Portable/');
  assert.equal(UPDATE_FEED_URL, 'https://maotao-desk.top/version.json');
  assert.equal(UPDATE_FEED_HTTPS_FALLBACK_URL, 'https://zkbrtdmvfp54-glitch.github.io/MaoTao-Portable/version.json');
});

test('更新检测：forceNotice 可越过已忽略版本', async () => {
  const { createUpdateChecker } = await loadChecker();
  const checker = createUpdateChecker({
    localVersion: '2.1.9',
    initialState: {
      ignoredVersion: '2.1.11',
      latest: release({ forceNotice: true })
    }
  });
  assert.equal(checker.snapshot().showDot, true);
});
