(() => {
  if (window.maotao || !window.__TAURI__) return;
  const { invoke } = window.__TAURI__.core;
  const { listen } = window.__TAURI__.event;
  const MASK_BYTES = 80 * 52;

  function on(channel, callback) {
    if (typeof callback !== 'function') return;
    listen(channel, event => callback(event.payload));
  }

  window.maotao = Object.freeze({
    getPreferences: () => invoke('wok_get_preferences'),
    getRecipes: () => invoke('wok_get_recipes'),
    claimInputOwner: () => { invoke('wok_claim_input_owner').catch(() => {}); },
    setWindowViewport: viewport => invoke('wok_set_window_viewport', { viewport }),
    setHitMask: bytes => {
      if (bytes instanceof Uint8Array && bytes.length === MASK_BYTES) {
        invoke('wok_set_mask', { mask: Array.from(bytes) }).catch(() => {});
      }
    },
    dragStart: point => {
      if (Number.isFinite(point?.x) && Number.isFinite(point?.y)) {
        return invoke('wok_drag_start', { point });
      }
      return Promise.resolve(false);
    },
    dragStartFromEdgePeek: delta => invoke('wok_drag_start_from_edge_peek', { delta }),
    dragEnd: () => { invoke('wok_drag_end').catch(() => {}); },
    openMenu: () => { invoke('wok_open_menu').catch(() => {}); },
    toggleKitchen: () => { invoke('wok_toggle_kitchen').catch(() => {}); },
    menuDragStart: () => { invoke('wok_menu_drag_start').catch(() => {}); },
    closeMenu: () => { invoke('wok_close_menu').catch(() => {}); },
    syncSave: payload => { invoke('wok_sync_save', { payload }).catch(() => {}); },
    toggleStow: () => { invoke('wok_toggle_stow').catch(() => {}); },
    stowAtEdge: () => { invoke('wok_stow_at_edge').catch(() => {}); },
    restoreFromEdge: () => { invoke('wok_restore_from_edge').catch(() => {}); },
    toggleVisible: () => { invoke('wok_toggle_visible').catch(() => {}); },
    centerPet: () => { invoke('wok_center').catch(() => {}); },
    quitApp: () => { invoke('wok_quit').catch(() => {}); },
    onCursor: callback => on('pet:cursor', callback),
    onInput: callback => on('wok:input', callback),
    onKitchenOpen: callback => on('wok:kitchen-open', callback),
    onKitchenToggle: callback => on('wok:kitchen-toggle', callback),
    onMenuOpen: callback => on('wok:menu-open', callback),
    onSaveSync: callback => on('wok:save-sync', callback),
    onStowToggle: callback => on('wok:stow-toggle', callback),
    onEdgePeek: callback => on('wok:edge-peek', callback),
    onDragStarted: callback => on('wok:drag-started', callback),
    onDragEnded: callback => on('wok:drag-ended', callback)
  });
})();
