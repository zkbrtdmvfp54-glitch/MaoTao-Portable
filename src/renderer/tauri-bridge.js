(() => {
  if (window.maotao || !window.__TAURI__) return;
  const { invoke } = window.__TAURI__.core;
  const { listen } = window.__TAURI__.event;
  // Long-lived menu follows the signed-in account. A game, journal or
  // checkout belongs to its original owner until its page is recreated.
  const ownerNow=()=>{try{return localStorage.getItem('maotao.active-resource-owner.v1')||''}catch{return ''}};
  const mountedOwner=ownerNow();
  const owner=location.pathname.endsWith('/menu.html')?ownerNow:()=>mountedOwner;

  function on(channel, callback) {
    if (typeof callback !== 'function') return;
    return listen(channel, event => callback(event.payload));
  }

  window.maotao = Object.freeze({
    notifyReady: () => { invoke('pet_ready').catch(() => {}); },
    cannon: (op,token,id=0) => invoke('pet_cannon',{op,token,id}),
    bubbleRound: (result,shots=0) => invoke('bubble_round',{result,shots,owner:owner()}),
    onCannonPoint: callback => on('pet:cannon-point',callback),
    hunt: (op,token,x=0,y=0) => invoke('pet_hunt',{op,token,x,y}),
    snowScreen: enabled => invoke('pet_snow_screen', { enabled }),
    snowWindows: () => invoke('pet_snow_windows'),
    snowBall: ball => invoke('pet_snow_ball', { ball }),
    getPreferences: () => invoke('pet_get_preferences'),
    getPetLayout: () => invoke('pet_get_layout'),
    onPetLayout: callback => on('pet:layout', callback),
    reportViewport: (key, snowEnabled, rect) => {
      if (typeof key !== 'string' || !rect) return Promise.resolve(null);
      const { x, y, width, height } = rect;
      if (![x, y, width, height].every(Number.isFinite)) return Promise.resolve(null);
      return invoke('pet_report_viewport', { key, snowEnabled, x, y, width, height }).catch(() => null);
    },
    setHitMask: bytes => {
      if (bytes instanceof Uint8Array && bytes.length === 8925) {
        invoke('pet_set_mask', { mask: Array.from(bytes) }).catch(() => {});
      }
    },
    dragStart: point => {
      if (Number.isFinite(point?.x) && Number.isFinite(point?.y)) {
        invoke('pet_drag_start', { point }).catch(() => {});
      }
    },
    dragStartFromEdgePeek: () => { invoke('pet_drag_start_from_edge_peek').catch(() => {}); },
    edgePeekPress: held => { invoke('pet_edge_peek_press', { held: Boolean(held) }).catch(() => {}); },
    petHold: held => { invoke('pet_hold', { held: Boolean(held) }).catch(() => {}); },
    dragEnd: span => { invoke('pet_drag_end', { span }).catch(() => {}); },
    exitEdgePeek: () => { invoke('pet_exit_edge_peek').catch(() => {}); },
    openMenu: () => { invoke('pet_open_menu').catch(() => {}); },
    count: kind => {
      if (kind === 'keys' || kind === 'clicks' || kind === 'pets') {
        invoke('pet_count', { kind }).catch(() => {});
      }
    },
    finishFocus: () => { invoke('pet_finish_focus').catch(() => {}); },
    tryKey: (code, key) => {
      if (typeof code === 'string' && code.length <= 32 && typeof key === 'string' && key.length <= 12) {
        invoke('try_key', { input: { code, key } }).catch(() => {});
      }
    },
    accountResources: (op,owner,data={}) => invoke('account_resources',{op,owner,data}),
    getMenuState: () => invoke('menu_get_state'),
    desktopUpdate: (op,version='') => invoke('desktop_update',{op,version}),
    onUpdateProgress: callback => on('update:progress',callback),
    setUpdateNotice: state => invoke('menu_set_update_notice', { state }),
    openExternalUrl: url => invoke('open_external_url', { url: String(url || '') }),
    setAutostart: enabled => invoke('menu_set_autostart', { enabled: Boolean(enabled) }),
    openReview: () => invoke('open_review_window'),
    reviewHistory: () => invoke('review_history',{owner:owner()}),
    wardrobeLook: (action,id,name='',expected=0) => invoke('wardrobe_look', {action,id:String(id),name,expected,owner:owner()}),
    reviewOutfit: (tier, wear) => invoke('review_outfit', {tier,wear,owner:owner()}),
    checkIn: (date,level=1) => invoke('menu_check_in', {date,level,owner:owner()}),
    onMenuState: callback => on('menu:state', callback),
    menuCommand: cmd => {
      if (cmd && typeof cmd.type === 'string') {
        return invoke('menu_command', {cmd,owner:owner()}).catch(() => {});
      }
      return Promise.resolve();
    },
    menuDragStart: () => { invoke('menu_drag_start').catch(() => {}); },
    menuDragEnd: () => { invoke('menu_drag_end').catch(() => {}); },
    closeMenu: () => { invoke('menu_close').catch(() => {}); },
    openConsole: tab => { invoke('open_console_window', { tab: tab ? String(tab) : null }).catch(() => {}); },
    openWardrobe: target => { invoke('open_wardrobe_window', { target: target || null }).catch(() => {}); },
    onWardrobeTarget: callback => on('wardrobe:target', callback),
    openNotes: () => { invoke('open_notes_window').catch(() => {}); },
    openFishing: () => { invoke('open_fishing_window').catch(() => {}); },
    openScene: mode => invoke('open_scene', { mode }),
    openSkillPlaza: () => invoke('open_skill_plaza'),
    kitchenOrder: order => invoke('kitchen_order', {order:order || null,owner:owner()}),
    fishingMask: bytes => invoke('fishing_mask', { mask: Array.from(bytes) }),
    resizeFishing: percent => invoke('fishing_resize', { percent }),
    fishingTrade: (id,amount) => invoke('fishing_trade', {id,amount,owner:owner()}),
    fishingHold: held => invoke('fishing_hold', { held }).catch(() => {}),
    dragFishing: () => invoke('fishing_drag').catch(() => {}),
    closeFishing: () => invoke('close_fishing').catch(() => {}),
    onFishingActivity: callback => on('fishing:activity', callback),
    openStudioPreview: payload => invoke('studio_preview_open', { payload }),
    closeStudioPreview: () => invoke('studio_preview_close'),
    getStudioPreviewState: () => invoke('studio_preview_get_state'),
    updateStudioPreview: payload => invoke('studio_preview_update', { payload }),
    updateStudioPaint: (slot, dataUrl) => invoke('studio_preview_paint', { slot, dataUrl }),
    setStudioPreviewHideFur: hidden => invoke('studio_preview_hide_fur', { hidden: Boolean(hidden) }),
    onStudioPreviewVisible: callback => on('studio-preview:visible', callback),
    onStudioPreviewUpdate: callback => on('studio-preview:update', callback),
    onStudioPreviewPaint: callback => on('studio-preview:paint', callback),
    onStudioPreviewHideFur: callback => on('studio-preview:hide-fur', callback),
    applyCursorPack: pack => invoke('cursor_apply_pack', { pack }),
    restoreCursorPack: () => invoke('cursor_restore'),
    onCursorStatus: callback => on('cursor:status', callback),
    onConsoleTab: callback => on('console:tab', callback),
    undoPreferences: () => invoke('settings_undo'),
    resetPreferenceKey: key => invoke('settings_reset_key', { key: String(key || '') }),
    resetAllPreferences: () => invoke('settings_reset_all'),
    exportBackup: () => invoke('settings_export_backup'),
    importBackup: raw => invoke('settings_import_backup', { raw: String(raw || '') }),
    isElevated: () => invoke('system_is_elevated'),
    relaunchAsAdmin: () => invoke('system_relaunch_as_admin'),
    onPreferences: callback => on('pet:preferences', callback),
    onCursor: callback => on('pet:cursor', callback),
    onDragMove: callback => on('pet:drag-move', callback),
    onEdgePeek: callback => on('pet:edge-peek', callback),
    onInput: callback => on('pet:input', callback),
    onAction: callback => on('pet:action', callback)
  });
})();
