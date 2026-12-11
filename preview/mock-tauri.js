(() => {
  const handlers = new Map();
  const stream = new EventSource('/__preview/events');
  stream.onmessage = event => {
    try {
      const { channel, payload } = JSON.parse(event.data);
      for (const callback of handlers.get(channel) || []) callback({ payload });
    } catch {}
  };

  function invoke(name, args = {}) {
    const cmd = args.cmd;
    if (name === 'pet_open_menu') window.open('/src/renderer/menu.html', 'maotao-preview-menu', 'width=350,height=650,resizable=no');
    if (name === 'open_console_window') {
      const tab = args.tab ? `?tab=${encodeURIComponent(args.tab)}` : '';
      window.open(`/src/renderer/console.html${tab}`, 'maotao-preview-console', 'width=1100,height=850,resizable=yes');
    }
    if (name === 'open_wardrobe_window') window.open('/src/renderer/wardrobe.html', 'maotao-preview-wardrobe', 'width=1080,height=800,resizable=yes');
    if (name === 'open_notes_window') window.open('/src/renderer/notes.html', 'maotao-preview-notes', 'width=520,height=640,resizable=yes');
    if (name === 'menu_close') window.close();
    if (name === 'menu_command') {
      if (cmd?.type === 'typing') window.open('/src/renderer/typing.html', 'maotao-preview-typing', 'width=470,height=260,resizable=no');
      if (cmd?.type === 'perform' || cmd?.type === 'reset' || cmd?.type === 'toggle') window.open('/src/renderer/index.html', 'maotao-preview-pet', 'width=520,height=440,resizable=yes');
    }
    return fetch('/__preview/api', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, args })
    }).then(async response => {
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || '预览命令失败');
      return body.result;
    });
  }

  window.__TAURI__ = {
    core: { invoke },
    event: {
      listen: (channel, callback) => {
        if (!handlers.has(channel)) handlers.set(channel, new Set());
        handlers.get(channel).add(callback);
        return Promise.resolve(() => handlers.get(channel)?.delete(callback));
      },
      emit: (channel, payload) => invoke('event_emit', { channel, payload })
    }
  };
  document.documentElement.dataset.maotaoPreview = '1';

  const isPetStage = location.pathname === '/src/renderer/index.html';
  const isTypingPage = location.pathname === '/src/renderer/typing.html';
  if (!isPetStage && !isTypingPage) {
    window.addEventListener('keydown', event => {
      if (event.repeat) return;
      invoke('menu_get_state').then(state => {
        if (!state.listening || state.prefs.standbyMode) return;
        invoke('try_key', { input: { code: event.code, key: event.key } });
      }).catch(() => {});
    }, true);
  }
})();
