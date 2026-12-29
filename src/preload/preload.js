const { contextBridge, ipcRenderer } = require('electron');

function on(channel, callback) {
  if (typeof callback !== 'function') return;
  const listener = (_event, value) => callback(value);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

contextBridge.exposeInMainWorld('maotao', Object.freeze({
  cannon: (op,token,id=0) => ipcRenderer.invoke('pet:cannon',op,token,id),
  bubbleRound: (result,shots=0) => ipcRenderer.invoke('bubbles:round',result,shots),
  onCannonPoint: callback => on('pet:cannon-point',callback),
  wideStage: wide => ipcRenderer.invoke('pet:wide-stage',wide),
  hunt: (op,token,x=0,y=0) => ipcRenderer.invoke('pet:hunt',op,token,x,y),
  snowScreen: enabled => ipcRenderer.invoke('pet:snow-screen', enabled),
  snowWindows: () => ipcRenderer.invoke('pet:snow-windows'),
  snowBall: ball => ipcRenderer.invoke('pet:snow-ball', ball),
  getPreferences: () => ipcRenderer.invoke('pet:preferences'),
  setHitMask: bytes => {
    if (bytes instanceof Uint8Array && bytes.length === 8925) ipcRenderer.send('pet:mask', bytes);
  },
  dragStart: point => {
    if (Number.isFinite(point?.x) && Number.isFinite(point?.y)) ipcRenderer.send('pet:drag-start', point);
  },
  dragStartFromEdgePeek: () => ipcRenderer.send('pet:edge-peek-drag-start'),
  edgePeekPress: held => ipcRenderer.send('pet:edge-peek-press', Boolean(held)),
  petHold: held => ipcRenderer.send('pet:hold', Boolean(held)),
  dragEnd: span => ipcRenderer.send('pet:drag-end', span),
  exitEdgePeek: () => ipcRenderer.send('pet:edge-peek-exit'),
  openMenu: () => ipcRenderer.send('pet:menu'),
  openWardrobe: target => ipcRenderer.send('wardrobe:open', target),
  onWardrobeTarget: callback => on('wardrobe:target', callback),
  openFishing: () => ipcRenderer.send('fishing:open'),
  openScene: mode => ipcRenderer.invoke('scene:open',mode),
  openSkillPlaza: () => ipcRenderer.invoke('skills:plaza'),
  openCursorSite: () => ipcRenderer.invoke('cursor:site'),
  kitchenOrder: order => ipcRenderer.invoke('kitchen:order',order||null),
  closeFishing: () => ipcRenderer.send('fishing:close'),
  resizeFishing: percent => ipcRenderer.invoke('fishing:resize',percent),
  dragFishing: () => ipcRenderer.send('fishing:drag'),
  endDragFishing: () => ipcRenderer.send('fishing:stop'),
  fishingHold: held => ipcRenderer.send('fishing:hold',!!held),
  fishingMask: bytes => ipcRenderer.invoke('fishing:mask', bytes),
  rideCruise: (mask,held) => ipcRenderer.invoke('ride:cruise', Uint8Array.from(mask), held),
  rideLayout: racing => ipcRenderer.invoke('ride:layout', racing),
  fishingTrade: (id,amount) => ipcRenderer.invoke('fishing:trade',id,amount),
  onFishingActivity: callback => on('fishing:activity',callback),
  openNotes: () => ipcRenderer.send('notes:open'),
  claimInputOwner: () => ipcRenderer.send('pet:claim-input-owner'),
  count: kind => {
    if (kind === 'keys' || kind === 'clicks' || kind === 'pets') ipcRenderer.send('pet:count', kind);
  },
  finishFocus: () => ipcRenderer.send('pet:focus-complete'),
  tryKey: (code, key) => {
    if (typeof code === 'string' && code.length <= 32 && typeof key === 'string' && key.length <= 12) {
      ipcRenderer.send('try:key', { code, key });
    }
  },
  getMenuState: () => ipcRenderer.invoke('menu:state'),
  wardrobeLook: (action,id,name='',expected=0)=>ipcRenderer.invoke('wardrobe:look',action,String(id),name,expected),
  checkIn: (date,level=1) => ipcRenderer.invoke('menu:check-in', date,level),
  setAutostart: enabled => ipcRenderer.invoke('menu:autostart', Boolean(enabled)),
  exportCustomCat: jsonStr => ipcRenderer.invoke('menu:export-custom-cat', jsonStr),
  importCustomCat: () => ipcRenderer.invoke('menu:import-custom-cat'),
  captureSnapshot: () => ipcRenderer.invoke('menu:capture-snapshot'),
  onMenuState: callback => on('menu:state', callback),
  menuCommand: cmd => {
    if (cmd && typeof cmd.type === 'string') ipcRenderer.send('menu:command', cmd);
  },
  menuDragStart: () => ipcRenderer.send('menu:drag-start'),
  menuDragEnd: () => ipcRenderer.send('menu:drag-end'),
  closeMenu: () => ipcRenderer.send('menu:close'),
  openStudioPreview: payload => ipcRenderer.send('studio:preview-open', payload),
  closeStudioPreview: () => ipcRenderer.send('studio:preview-close'),
  updateStudioPreview: payload => ipcRenderer.send('studio:preview-update', payload),
  updateStudioPaint: (slot, dataUrl) => ipcRenderer.send('studio:preview-paint', { slot, dataUrl }),
  setStudioPreviewHideFur: hidden => ipcRenderer.send('studio:preview-hide-fur', Boolean(hidden)),
  onStudioPreviewUpdate: callback => on('studio-preview:update', callback),
  onStudioPreviewPaint: callback => on('studio-preview:paint', callback),
  onStudioPreviewHideFur: callback => on('studio-preview:hide-fur', callback),
  onPreferences: callback => on('pet:preferences', callback),
  onOpacity: callback => on('pet:opacity', callback),
  onCursor: callback => on('pet:cursor', callback),
  onDragMove: callback => on('pet:drag-move', callback),
  onEdgePeek: callback => on('pet:edge-peek', callback),
  onInput: callback => on('pet:input', callback),
  onAction: callback => on('pet:action', callback)
}));
