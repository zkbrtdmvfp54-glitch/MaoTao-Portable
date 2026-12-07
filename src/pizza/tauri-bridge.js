(() => {
  if (window.maotao || !window.__TAURI__) return;
  const { invoke } = window.__TAURI__.core;
  const { listen } = window.__TAURI__.event;
  const MASK_BYTES = 80 * 52;
  const on = (channel, callback) => {
    if (typeof callback === 'function') listen(channel, event => callback(event.payload));
  };
  window.maotao = Object.freeze({
    getPreferences: () => invoke('pizza_get_preferences'),
    claimInputOwner: () => { invoke('pizza_claim_input_owner').catch(() => {}); },
    setHitMask: bytes => {
      if (bytes instanceof Uint8Array && bytes.length === MASK_BYTES) {
        invoke('pizza_set_mask', { mask: Array.from(bytes) }).catch(() => {});
      }
    },
    setWindowViewport: viewport => invoke('pizza_set_window_viewport', { viewport }),
    dragStart: point => {
      if (Number.isFinite(point?.x) && Number.isFinite(point?.y)) invoke('pizza_drag_start', { point }).catch(() => {});
    },
    dragStartFromEdgePeek: () => invoke('pizza_drag_start_from_edge_peek'),
    edgePeekPress: held => { invoke('pizza_edge_peek_press', { held: Boolean(held) }).catch(() => {}); },
    dragEnd: () => invoke('pizza_drag_end').catch(() => null),
    openMenu: () => { invoke('pizza_open_menu').catch(() => {}); },
    togglePanel: () => { invoke('pizza_toggle_panel').catch(() => {}); },
    menuDragStart: () => { invoke('pizza_menu_drag_start').catch(() => {}); },
    closeMenu: () => { invoke('pizza_close_menu').catch(() => {}); },
    syncSave: payload => { invoke('pizza_sync_save', { payload }).catch(() => {}); },
    toggleStow: () => { invoke('pizza_toggle_stow').catch(() => {}); },
    toggleVisible: () => { invoke('pizza_toggle_visible').catch(() => {}); },
    centerPet: () => { invoke('pizza_center').catch(() => {}); },
    quitApp: () => { invoke('pizza_quit').catch(() => {}); },
    onCursor: callback => on('pet:cursor', callback),
    onInput: callback => on('pizza:input', callback),
    onPanelOpen: callback => on('pizza:panel-open', callback),
    onPanelToggle: callback => on('pizza:panel-toggle', callback),
    onMenuOpen: callback => on('pizza:menu-open', callback),
    onSaveSync: callback => on('pizza:save-sync', callback),
    onStowToggle: callback => on('pizza:stow-toggle', callback),
    onEdgePeek: callback => on('pizza:edge-peek', callback)
  });
})();
