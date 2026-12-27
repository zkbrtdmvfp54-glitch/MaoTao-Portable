export const OFFICIAL_SITE_HTTPS_URL = 'https://maotao-desk.top/';
export const OFFICIAL_SITE_URL = 'https://zkbrtdmvfp54-glitch.github.io/MaoTao-Portable/';
// Prefer the canonical HTTPS host. Pages can redirect to HTTP, which fetch must reject.
export const UPDATE_FEED_URL = OFFICIAL_SITE_HTTPS_URL + 'version.json';
export const UPDATE_FEED_HTTPS_FALLBACK_URL = OFFICIAL_SITE_URL + 'version.json';
export const UPDATE_TIMEOUT_MS = 5000;
export const AUTO_CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;
export const AUTO_CHECK_DELAY_MS = 4000;

const SEMVER_PATTERN = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/;

export function parseSemVer(value) {
  if (typeof value !== 'string' || value.length > 200) return null;
  const match = SEMVER_PATTERN.exec(value);
  if (!match) return null;
  const prerelease = match[4] ? match[4].split('.') : [];
  if (prerelease.some(part => /^\d+$/.test(part) && part.length > 1 && part.startsWith('0'))) return null;
  return {
    major: BigInt(match[1]),
    minor: BigInt(match[2]),
    patch: BigInt(match[3]),
    prerelease
  };
}

export function compareSemVer(left, right) {
  const a = parseSemVer(left);
  const b = parseSemVer(right);
  if (!a || !b) throw new TypeError('版本号必须符合 SemVer');
  for (const key of ['major', 'minor', 'patch']) {
    if (a[key] < b[key]) return -1;
    if (a[key] > b[key]) return 1;
  }
  if (!a.prerelease.length || !b.prerelease.length) {
    if (a.prerelease.length === b.prerelease.length) return 0;
    return a.prerelease.length ? -1 : 1;
  }
  const count = Math.min(a.prerelease.length, b.prerelease.length);
  for (let index = 0; index < count; index += 1) {
    const x = a.prerelease[index];
    const y = b.prerelease[index];
    if (x === y) continue;
    const xNumeric = /^\d+$/.test(x);
    const yNumeric = /^\d+$/.test(y);
    if (xNumeric && yNumeric) return BigInt(x) < BigInt(y) ? -1 : 1;
    if (xNumeric !== yNumeric) return xNumeric ? -1 : 1;
    return x < y ? -1 : 1;
  }
  return Math.sign(a.prerelease.length - b.prerelease.length);
}

export function isHttpsUrl(value) {
  if (typeof value !== 'string' || value.length > 2048) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && Boolean(url.hostname) && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function normalizeRelease(raw) {
  if (!raw || typeof raw !== 'object' || !parseSemVer(raw.version)) return null;
  const highlights = Array.isArray(raw.highlights)
    ? raw.highlights.filter(item => typeof item === 'string' && item.trim()).slice(0, 8).map(item => item.trim().slice(0, 200))
    : [];
  return {
    version: raw.version,
    releaseDate: typeof raw.releaseDate === 'string' ? raw.releaseDate.slice(0, 32) : '',
    title: typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim().slice(0, 120) : '毛桃桌宠更新',
    downloadUrl: isHttpsUrl(raw.downloadUrl) ? raw.downloadUrl : OFFICIAL_SITE_HTTPS_URL,
    highlights,
    forceNotice: raw.forceNotice === true
  };
}

function cleanStoredState(value) {
  const source = value && typeof value === 'object' ? value : {};
  return {
    ignoredVersion: typeof source.ignoredVersion === 'string' && parseSemVer(source.ignoredVersion) ? source.ignoredVersion : null,
    lastCheckedAt: typeof source.lastCheckedAt === 'string' ? source.lastCheckedAt : null,
    lastAutoCheckAt: typeof source.lastAutoCheckAt === 'string' ? source.lastAutoCheckAt : null,
    latest: normalizeRelease(source.latest)
  };
}

export function createUpdateChecker({
  localVersion,
  initialState,
  fetchImpl = globalThis.fetch?.bind(globalThis),
  probe = null,
  persist = async () => {},
  openExternal = async () => {},
  now = () => Date.now(),
  setTimer = globalThis.setTimeout.bind(globalThis),
  clearTimer = globalThis.clearTimeout.bind(globalThis),
  onChange = () => {}
}) {
  if (!parseSemVer(localVersion)) throw new TypeError('本地版本号必须符合 SemVer');
  const data = cleanStoredState(initialState);
  const safeOfficialSite = isHttpsUrl(OFFICIAL_SITE_HTTPS_URL) ? OFFICIAL_SITE_HTTPS_URL : OFFICIAL_SITE_URL;
  let status = 'idle';
  let checking = false;
  let timer = null;

  const snapshot = () => {
    const updateAvailable = Boolean(data.latest && compareSemVer(data.latest.version, localVersion) > 0);
    const ignored = updateAvailable && data.ignoredVersion === data.latest.version;
    const showDot = updateAvailable && (!ignored || data.latest.forceNotice);
    return {
      localVersion,
      latest: data.latest,
      ignoredVersion: data.ignoredVersion,
      lastCheckedAt: data.lastCheckedAt,
      lastAutoCheckAt: data.lastAutoCheckAt,
      updateAvailable,
      showDot,
      checking,
      status
    };
  };

  const notify = () => onChange(snapshot());
  const persistState = async () => {
    try {
      await persist({ ...data });
    } catch {
      // A failed preference write must not interrupt the local pet or the update flow.
    }
  };
  const isoNow = () => new Date(now()).toISOString();

  async function check({ manual = false } = {}) {
    if (checking) return snapshot();
    const currentTime = now();
    const lastAuto = Date.parse(data.lastAutoCheckAt || '');
    if (!manual && Number.isFinite(lastAuto) && currentTime >= lastAuto && currentTime - lastAuto < AUTO_CHECK_INTERVAL_MS) {
      return snapshot();
    }
    if (manual && timer !== null) {
      clearTimer(timer);
      timer = null;
    }

    checking = true;
    status = 'checking';
    if (!manual) data.lastAutoCheckAt = isoNow();
    notify();
    await persistState();

    let timeout = null;
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    try {
      if (probe) {
        // A notification URL or cached string can never select an installer.
        const metadata=await probe();
        const next=normalizeRelease(metadata);
        if(!next)throw new Error('invalid release');
        data.latest=next;
        data.lastCheckedAt=isoNow();
        status=compareSemVer(next.version,localVersion)>0?'available':'current';
      }else{
        if (typeof fetchImpl !== 'function') throw new Error('fetch unavailable');
        const requestFeeds = async () => {
          let lastError;
          for (const feedUrl of [UPDATE_FEED_URL, UPDATE_FEED_HTTPS_FALLBACK_URL]) {
            try {
              const feed = new URL(feedUrl);
              feed.searchParams.set('_', String(now()));
              const response = await fetchImpl(feed.toString(), {
                method: 'GET',
                cache: 'no-store',
                credentials: 'omit',
                referrerPolicy: 'no-referrer',
                redirect: 'error',
                headers: { Accept: 'application/json' },
                ...(controller ? { signal: controller.signal } : {})
              });
              if (!response?.ok) throw new Error('feed unavailable');
              const release = normalizeRelease(await response.json());
              if (!release) throw new Error('invalid release');
              return release;
            } catch (error) {
              if (controller?.signal.aborted) throw error;
              lastError = error;
            }
          }
          throw lastError || new Error('feed unavailable');
        };
        const deadline = new Promise((_, reject) => {
          timeout = setTimer(() => {
            controller?.abort();
            reject(new Error('timeout'));
          }, UPDATE_TIMEOUT_MS);
        });
        const release = await Promise.race([requestFeeds(), deadline]);
        data.latest = release;
        data.lastCheckedAt = isoNow();
        status = compareSemVer(release.version, localVersion) > 0 ? 'available' : 'current';
      }
    } catch {
      data.lastCheckedAt = isoNow();
      status = 'offline';
    } finally {
      if (timeout !== null) clearTimer(timeout);
      checking = false;
      await persistState();
      notify();
    }
    return snapshot();
  }

  function scheduleAutoCheck(delay = AUTO_CHECK_DELAY_MS) {
    if (timer !== null) clearTimer(timer);
    timer = setTimer(() => {
      timer = null;
      void check({ manual: false });
    }, Math.max(3000, Math.min(5000, Number(delay) || AUTO_CHECK_DELAY_MS)));
    return timer;
  }

  function updateStoredState(value) {
    const incoming = cleanStoredState(value);
    Object.assign(data, incoming);
    notify();
    return snapshot();
  }

  async function ignoreLatest() {
    if (!data.latest || compareSemVer(data.latest.version, localVersion) <= 0 || data.latest.forceNotice) return snapshot();
    data.ignoredVersion = data.latest.version;
    await persistState();
    notify();
    return snapshot();
  }

  async function openUrl(url) {
    if (!isHttpsUrl(url)) return false;
    try {
      await openExternal(url);
      return true;
    } catch {
      return false;
    }
  }

  return Object.freeze({
    snapshot,
    check,
    scheduleAutoCheck,
    cancelAutoCheck: () => {
      if (timer !== null) clearTimer(timer);
      timer = null;
    },
    updateStoredState,
    ignoreLatest,
    openOfficial: () => openUrl(safeOfficialSite),
    openDownload: () => openUrl(data.latest?.downloadUrl || OFFICIAL_SITE_HTTPS_URL)
  });
}
