// The editor and the pet share one local list. Notifications carry no note text.
const KEY = 'maotao_quick_notes_v1';
const CHANGED = 'maotao:notes-updated';
let channel;
try { channel = new BroadcastChannel('maotao_notes_sync'); } catch {}

export function loadNotes() {
  try {
    const items = JSON.parse(localStorage.getItem(KEY) || '[]');
    if (!Array.isArray(items)) return [];
    return items.filter(it => it && it.id != null && typeof it.text === 'string' && it.text.trim());
  } catch { return []; }
}

export function saveNotes(items) {
  localStorage.setItem(KEY, JSON.stringify(items));
  channel?.postMessage({ type: 'notes-updated' });
  window.__TAURI__?.event?.emit?.(CHANGED, null)?.catch(() => {});
}

export function watchNotes(render) {
  // A change may arrive over multiple transports, depending on the WebView.
  let scheduled = false;
  const sync = () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      render();
    });
  };
  window.addEventListener('storage', event => {
    if (event.key === KEY || event.key === null) sync();
  });
  window.addEventListener('focus', sync);
  channel?.addEventListener('message', sync);
  window.__TAURI__?.event?.listen?.(CHANGED, sync)?.catch(() => {});
}
