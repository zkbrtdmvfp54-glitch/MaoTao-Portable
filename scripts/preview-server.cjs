'use strict';

const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { SettingsStore, WARDROBE_PRICES, resolveWardrobePreview } = require('../src/main/settings.js');

const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, '.codex-scratch-2026-12-11', 'preview-profile');
const PORT = Number(process.env.MAOTAO_PREVIEW_PORT || 4179);
const store = new SettingsStore(DATA_DIR);
if (typeof store.prefs.autoEdgeSnap !== 'boolean') store.prefs.autoEdgeSnap = true;

let listening = false;
let resumeInput = false;
let visible = true;
let wardrobeTrial = null;
let edgePeek = null;
let pomodoro = { phase: 'idle', paused: false, remainingSec: store.prefs.focusMinutes * 60, rounds: 0 };
const eventClients = new Set();

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.cjs': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.gif': 'image/gif', '.mp3': 'audio/mpeg', '.wav': 'audio/wav',
  '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf'
};

function snapshot() {
  return structuredClone({
    prefs: store.prefs,
    stats: store.stats,
    wardrobe: store.wardrobe,
    wardrobeTrial,
    pomodoro,
    listening,
    visible,
    unavailableReason: '',
    version: '本地预览',
    waylandSession: false
  });
}

function publish(channel, payload) {
  const packet = `data: ${JSON.stringify({ channel, payload })}\n\n`;
  for (const client of eventClients) {
    try { client.write(packet); } catch { eventClients.delete(client); }
  }
}

function sendPrefs() {
  publish('pet:preferences', resolveWardrobePreview(store.prefs, wardrobeTrial));
  publish('menu:state', snapshot());
}

function setInputState(next) {
  if (listening === next) return;
  listening = next;
  publish('pet:action', listening ? 'input-on' : 'input-off');
}

function showPet() {
  visible = true;
  if (resumeInput && !store.prefs.standbyMode) {
    resumeInput = false;
    setInputState(true);
  }
}

function hidePet() {
  visible = false;
  if (listening) resumeInput = true;
  setInputState(false);
}

function applySet(key, value) {
  if (key === 'standbyMode' && value === true) {
    if (listening) resumeInput = true;
    setInputState(false);
  }
  if (key === 'autoEdgeSnap' && value === false && edgePeek) {
    edgePeek = null;
    publish('pet:edge-peek', null);
  }
  if (key === 'autoEdgeSnap') {
    store.prefs.autoEdgeSnap = Boolean(value);
    store.schedule();
  } else if (key === 'launchAtStartup') {
    store.prefs.launchAtStartup = Boolean(value);
    store.schedule();
  } else {
    store.set(key, value);
  }
  if (key === 'standbyMode' && value === false && resumeInput && visible) {
    resumeInput = false;
    setInputState(true);
  }
  if (key === 'focusMinutes' && pomodoro.phase === 'idle') {
    pomodoro.remainingSec = store.prefs.focusMinutes * 60;
  }
  sendPrefs();
}

function startPomodoro() {
  if (pomodoro.phase === 'idle') {
    pomodoro = { ...pomodoro, phase: 'focus', paused: false, remainingSec: store.prefs.focusMinutes * 60 };
  } else {
    pomodoro.paused = !pomodoro.paused;
  }
  publish('menu:state', snapshot());
}

function command(cmd = {}) {
  const value = cmd.value;
  switch (cmd.type) {
    case 'set': applySet(cmd.key, value); break;
    case 'typing': showPet(); break;
    case 'toggleInput':
      if (!store.prefs.standbyMode) {
        setInputState(!listening);
        resumeInput = listening;
        publish('menu:state', snapshot());
      }
      break;
    case 'perform':
      showPet();
      publish('pet:action', value);
      publish('menu:state', snapshot());
      break;
    case 'focusStart': startPomodoro(); break;
    case 'focusPause': startPomodoro(); break;
    case 'focusSkip':
      pomodoro.phase = pomodoro.phase === 'focus' ? 'break' : 'focus';
      pomodoro.paused = false;
      pomodoro.remainingSec = (pomodoro.phase === 'focus' ? store.prefs.focusMinutes : store.prefs.breakMinutes) * 60;
      publish('menu:state', snapshot());
      break;
    case 'focusReset':
      pomodoro = { phase: 'idle', paused: false, remainingSec: store.prefs.focusMinutes * 60, rounds: pomodoro.rounds };
      publish('menu:state', snapshot());
      break;
    case 'edgePeekToggle':
      edgePeek = edgePeek ? null : 'right';
      publish('pet:edge-peek', edgePeek);
      break;
    case 'toggle': visible ? hidePet() : showPet(); publish('menu:state', snapshot()); break;
    case 'reset':
      store.set('position', null);
      showPet();
      publish('pet:edge-peek', null);
      publish('menu:state', snapshot());
      break;
    case 'dock':
      if (value === 'left' || value === 'right') store.set('dock', value);
      store.set('position', null);
      sendPrefs();
      break;
    case 'wardrobePreview': {
      if (value === 'cancel' || value == null) wardrobeTrial = null;
      else if (typeof value === 'string' && WARDROBE_PRICES[value] !== undefined) wardrobeTrial = { itemKey: value, colorId: 'auto' };
      else if (value && typeof value.itemKey === 'string' && WARDROBE_PRICES[value.itemKey] !== undefined) {
        wardrobeTrial = { itemKey: value.itemKey, colorId: value.colorId || 'auto' };
      }
      sendPrefs();
      break;
    }
    case 'wardrobeSelect': {
      const itemKey = typeof value === 'string' ? value : cmd.key;
      if (itemKey && itemKey.includes(':')) {
        const result = store.unlockOrEquip(itemKey);
        if (result.ok) {
          wardrobeTrial = null;
          const colorId = cmd.colorId || cmd.color_id;
          if (colorId && itemKey.startsWith('head:')) store.set('accessoryColor', colorId);
          if (colorId && itemKey.startsWith('neck:')) store.set('neckColor', colorId);
          sendPrefs();
        }
      }
      break;
    }
    case 'quit': visible = false; publish('menu:state', snapshot()); break;
    case 'previewReset':
      store.resetAll();
      store.prefs.autoEdgeSnap = true;
      wardrobeTrial = null;
      listening = false;
      resumeInput = false;
      visible = true;
      edgePeek = null;
      pomodoro = { phase: 'idle', paused: false, remainingSec: store.prefs.focusMinutes * 60, rounds: 0 };
      sendPrefs();
      publish('pet:edge-peek', null);
      break;
    default: break;
  }
}

function apiCall(name, args = {}) {
  switch (name) {
    case 'pet_get_preferences': return resolveWardrobePreview(store.prefs, wardrobeTrial);
    case 'menu_get_state': return snapshot();
    case 'menu_command': command(args.cmd); return null;
    case 'menu_set_autostart': applySet('launchAtStartup', Boolean(args.enabled)); return true;
    case 'pet_open_menu': return null;
    case 'open_console_window': return null;
    case 'open_wardrobe_window':
    case 'open_notes_window': return null;
    case 'pet_count':
      store.count(args.kind);
      publish('menu:state', snapshot());
      return null;
    case 'pet_finish_focus':
      if (pomodoro.phase === 'focus') pomodoro.rounds += 1;
      pomodoro.phase = pomodoro.phase === 'focus' ? 'break' : 'idle';
      pomodoro.paused = false;
      pomodoro.remainingSec = (pomodoro.phase === 'break' ? store.prefs.breakMinutes : store.prefs.focusMinutes) * 60;
      publish('menu:state', snapshot());
      return null;
    case 'try_key':
      store.count('keys');
      publish('pet:input', { kind: 'global', code: args.input?.code, key: args.input?.key, label: args.input?.key, ctrl: false });
      publish('menu:state', snapshot());
      return null;
    case 'settings_undo': store.undo(); sendPrefs(); return true;
    case 'settings_reset_key':
      if (args.key === 'autoEdgeSnap') store.prefs.autoEdgeSnap = true;
      else store.resetKey(args.key);
      sendPrefs();
      return true;
    case 'settings_reset_all':
      store.resetAll();
      store.prefs.autoEdgeSnap = true;
      wardrobeTrial = null;
      pomodoro = { phase: 'idle', paused: false, remainingSec: store.prefs.focusMinutes * 60, rounds: 0 };
      sendPrefs();
      return true;
    case 'settings_export_backup': return store.exportBackupJson();
    case 'settings_import_backup':
      store.importBackupJson(args.raw);
      if (typeof store.prefs.autoEdgeSnap !== 'boolean') store.prefs.autoEdgeSnap = true;
      sendPrefs();
      return true;
    case 'cursor_apply_pack': return true;
    case 'cursor_restore': return true;
    case 'system_is_elevated': return false;
    case 'system_relaunch_as_admin': return false;
    case 'event_emit': publish(args.channel, args.payload); return true;
    case 'preview_reset':
      store.resetAll();
      store.prefs.autoEdgeSnap = true;
      wardrobeTrial = null;
      listening = false;
      resumeInput = false;
      visible = true;
      edgePeek = null;
      pomodoro = { phase: 'idle', paused: false, remainingSec: store.prefs.focusMinutes * 60, rounds: 0 };
      sendPrefs();
      publish('pet:edge-peek', null);
      return true;
    default: return null;
  }
}

function write(res, status, body, type = 'text/plain; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(body);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
  if (req.method === 'GET' && url.pathname === '/__preview/events') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    res.write(': preview connected\n\n');
    eventClients.add(res);
    req.on('close', () => eventClients.delete(res));
    return;
  }
  if (req.method === 'POST' && url.pathname === '/__preview/api') {
    let raw = '';
    req.setEncoding('utf8');
    req.on('data', chunk => { raw += chunk; if (raw.length > 1_000_000) req.destroy(); });
    req.on('end', () => {
      try {
        const { name, args } = JSON.parse(raw || '{}');
        const result = apiCall(name, args || {});
        write(res, 200, JSON.stringify({ result }), 'application/json; charset=utf-8');
      } catch (error) {
        write(res, 400, JSON.stringify({ error: error?.message || '预览命令执行失败' }), 'application/json; charset=utf-8');
      }
    });
    return;
  }

  let pathname;
  try { pathname = decodeURIComponent(url.pathname); } catch { return write(res, 400, 'Bad path'); }
  if (pathname === '/') pathname = '/preview/';
  if (pathname === '/preview/') pathname = '/preview/index.html';
  if (!(pathname.startsWith('/preview/') || pathname.startsWith('/src/') || pathname.startsWith('/assets/'))) {
    return write(res, 404, 'Not found');
  }
  const file = path.resolve(ROOT, `.${pathname}`);
  if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return write(res, 404, 'Not found');
  let body = fs.readFileSync(file);
  if (pathname.startsWith('/src/renderer/') && pathname.endsWith('.html')) {
    let html = body.toString('utf8');
    const injection = '<script src="/preview/mock-tauri.js"></script><script src="tauri-bridge.js"></script>';
    html = html.replace('<script src="tauri-bridge.js"></script>', injection);
    if (pathname === '/src/renderer/index.html') {
      html = html.replace('</head>', '<link rel="stylesheet" href="/preview/pet-preview.css"></head>');
    }
    body = Buffer.from(html);
  }
  return write(res, 200, body, TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream');
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`毛桃本地预览已启动：http://127.0.0.1:${PORT}/preview/`);
  console.log('预览状态保存在工作区 .codex-scratch-2026-12-11/preview-profile，不会读取正式应用设置。');
});
