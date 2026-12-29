const path = require('node:path');
const { BrowserWindow, screen } = require('electron');
const { edgeSide, peekBounds, interpolateBounds, visiblePeekWidth } = require('./edge-peek');
const { SCENE_WIDTH, SCENE_HEIGHT, KEYBOARD_WINDOW_SCALE, viewportFor, petViewportFor, windowPointToScene, scenePointToWindow, sceneOriginFromWindow } = require('./viewport');

const WIDTH = SCENE_WIDTH;
const HEIGHT = SCENE_HEIGHT;
const MASK_WIDTH = 105;
const MASK_HEIGHT = 85;
const sizes = { small: 0.76, medium: 1, large: 1.26 };

function fitPosition(bounds, area) {
  const keepX = Math.min(bounds.width, Math.max(24, Math.min(48, Math.floor(bounds.width / 4))));
  const keepY = Math.min(bounds.height, Math.max(24, Math.min(48, Math.floor(bounds.height / 4))));
  return {
    x: Math.round(Math.max(area.x - bounds.width + keepX, Math.min(bounds.x, area.x + area.width - keepX))),
    y: Math.round(Math.max(area.y - bounds.height + keepY, Math.min(bounds.y, area.y + area.height - keepY))),
    width: bounds.width,
    height: bounds.height
  };
}
function restrictContents(win) {
  win.webContents.on('will-navigate', event => event.preventDefault());
  win.webContents.on('will-attach-webview', event => event.preventDefault());
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
}
function webOptions() {
  return {
    preload: path.join(__dirname, '../preload/preload.js'),
    contextIsolation: true, sandbox: true, nodeIntegration: false,
    spellcheck: false, backgroundThrottling: false
  };
}

class PetWindow {
  constructor(store, onVisibility, onQuit) {
    Object.assign(this, { store, onVisibility, onQuit });
    this.edgePeek = null;
    this.edgePeekPressHeld = false;
    this.win = new BrowserWindow({
      show: false, transparent: true, frame: false, resizable: false,
      skipTaskbar: true, hasShadow: false, fullscreenable: false,
      backgroundColor: '#00000000', title: '毛桃桌面宠物',
      webPreferences: webOptions()
    });
    restrictContents(this.win);
    this.place('restore');
    this.setIgnored(true);
    this.win.once('ready-to-show', () => this.show());
    this.win.on('close', event => {
      if (this.quitting) return;
      event.preventDefault();
      if (this.store.prefs.hideOnClose) this.hide();
      else onQuit();
    });
    this.win.on('blur', () => { this.captureUntil=0; this.endDrag(); });
    this.win.on('hide', () => { this.cancelHunt(); this.snow?.hide(); this.ball?.hide(); this.endDrag(); });
    this.win.on('closed', () => this.snowScreen(false));
    this.win.on('closed', () => clearInterval(this.timer));
    this.win.loadURL('maotao://app/src/renderer/index.html');
    this.timer = setInterval(() => this.pollMouse(), 16);
    this.displayChanged = () => this.place('restore');
    for (const event of ['display-added', 'display-removed', 'display-metrics-changed']) {
      screen.on(event, this.displayChanged);
    }
  }
  place(mode) {
    this.cancelHunt();
    if (this.edgePeek) this.exitEdgePeek();
    const saved = this.store.prefs.position;
    const viewport = petViewportFor(this.store.prefs);
    this.wideStage = false;
    this.viewport = viewport;
    const rawScale = Number.isFinite(this.store.prefs.scale) ? this.store.prefs.scale : (sizes[this.store.prefs.size] || 1);
    const requestedScale = rawScale * (this.store.prefs.keyboard ? KEYBOARD_WINDOW_SCALE : 1);
    const old = this.win.getBounds();
    const screens = screen.getAllDisplays();
    const preferred = mode === 'restore' && saved && {
      x: saved.x + viewport.x * requestedScale,
      y: saved.y + viewport.y * requestedScale,
      width: viewport.width * requestedScale,
      height: viewport.height * requestedScale
    };
    const matched = preferred && screens.some(display => {
      const area = display.bounds;
      return preferred.x < area.x + area.width && preferred.x + preferred.width > area.x
        && preferred.y < area.y + area.height && preferred.y + preferred.height > area.y;
    });
    const display = matched ? screen.getDisplayMatching(preferred)
      : mode === 'primary' || mode === 'restore' ? screen.getPrimaryDisplay()
        : screen.getDisplayMatching(old);
    const work = display.workArea;
    const scale = Math.min(requestedScale, work.width / WIDTH, work.height / HEIGHT);
    const width = Math.round(viewport.width * scale);
    const height = Math.round(viewport.height * scale);
    const x = mode === 'center' ? work.x + Math.round((work.width - width) / 2)
      : matched ? saved.x + viewport.x * scale : this.store.prefs.dock === 'left' ? work.x + 2 : work.x + work.width - width - 2;
    const y = mode === 'center' ? work.y + Math.round((work.height - height) / 2)
      : matched ? saved.y + viewport.y * scale : work.y + work.height - height;
    this.win.setBounds(fitPosition({ x, y, width, height }, work));
    this.lastPoint = null;
  }
  show() {
    if (this.edgePeek) this.exitEdgePeek();
    this.win.showInactive();
    this.setTopmost(this.store.prefs.top);
    this.onVisibility(true);
  }
  setTopmost(enabled) {
    const level = enabled ? 'pop-up-menu' : 'normal';
    this.win.setAlwaysOnTop(Boolean(enabled), level);
  }
  hide() {
    if (this.edgePeek) this.exitEdgePeek();
    this.win.hide();
    this.setIgnored(true);
    this.onVisibility(false);
  }
  send(channel, value) {
    if (!this.win.isDestroyed()) this.win.webContents.send(channel, value);
  }
  setIgnored(ignored) {
    if (this.ignored === ignored || this.win.isDestroyed()) return;
    this.ignored = ignored;
    this.win.setIgnoreMouseEvents(ignored);
  }
  setMask(mask) {
    if (!(mask instanceof Uint8Array) || mask.length !== MASK_WIDTH * MASK_HEIGHT) return;
    this.mask = mask;
    this.pollMouse();
  }
  // Extra room is transient. Keep the original scene origin and scale so a
  // hidden keyboard or a narrow companion crop never clips the returning paws.
  setWideStage(wide) {
    if(this.win.isDestroyed()||this.drag||this.edgePeek||!this.viewport)return null;
    if(wide!==this.wideStage){
      const old=this.win.getBounds(),scale=old.width/this.viewport.width;
      const origin=sceneOriginFromWindow(old,this.viewport);
      const next=wide?{x:0,y:0,width:WIDTH,height:HEIGHT}:petViewportFor(this.store.prefs);
      if(wide)this.beforeStage={bounds:old,origin,scale};
      const prior=this.beforeStage;
      const target=!wide&&prior&&Math.abs(prior.origin.x-origin.x)<=1&&Math.abs(prior.origin.y-origin.y)<=1
        ?prior.bounds:{x:Math.round(origin.x+next.x*scale),y:Math.round(origin.y+next.y*scale),
          width:Math.round(next.width*scale),height:Math.round(next.height*scale)};
      this.win.setBounds(target,false);
      this.viewport=next;
      this.wideStage=wide;
      this.lastPoint=null;
      if(!wide)this.beforeStage=null;
    }
    const {x,y,width,height}=this.viewport;
    return {viewport:[x,y,width,height]};
  }
  cancelHunt(notify=true) {
    if (!this.huntAnchor) return;
    const {x,y}=this.huntAnchor;
    this.huntAnchor=null;
    if(this.win.isDestroyed())return;
    this.win.setPosition(x,y,false);
    this.lastPoint=null;
    if(notify)this.send('pet:action','wand-cancel');
  }
  hunt(op,token,x,y) {
    if(!Number.isSafeInteger(token)||this.win.isDestroyed())return null;
    if(op==='begin'){
      if(this.drag||this.edgePeek||!this.win.isVisible())return null;
      this.cancelHunt(false);
      if(!this.setWideStage(true))return null;
      const bounds=this.win.getContentBounds();
      const area=screen.getDisplayMatching(bounds).workArea;
      const origin=this.sceneOrigin();
      const unit=bounds.width/this.viewport.width;
      const l=(area.x-origin.x)/unit,t=(area.y-origin.y)/unit;
      const work=[l,t,l+area.width/unit,t+area.height/unit];
      this.huntAnchor={...bounds,unit,work,token,origin};
      this.lastPoint=null;
      return {origin:[origin.x,origin.y],unit,work};
    }
    const a=this.huntAnchor;
    if(!a||a.token!==token)return null;
    if(op==='end'){this.cancelHunt(false);return true;}
    if(op!=='move'||![x,y].every(Number.isFinite))return null;
    const [l,t,r,b]=a.work;
    const clamp=(v,min,max)=>Math.max(Math.min(0,min),Math.min(v,Math.max(0,max)));
    this.win.setPosition(Math.round(a.x+clamp(x,l-210,r-210)*a.unit),
      Math.round(a.y+clamp(y,t-180,b-180)*a.unit),false);
    return true;
  }
  sceneOrigin() {
    if(this.huntAnchor)return this.huntAnchor.origin;
    return sceneOriginFromWindow(this.win.getBounds(), this.viewport || viewportFor(this.store.prefs.keyboard));
  }
  snowScreen(enabled) {
    if (!enabled) {
      this.ball?.destroy();
      this.ball = null;
      this.snow?.destroy();
      this.snow = null;
      return null;
    }
    if (!this.win.isVisible() || this.win.isMinimized()) {
      this.snow?.hide();
      this.ball?.hide();
      return null;
    }
    const pet = this.win.getContentBounds();
    const area = screen.getDisplayMatching(pet).bounds;
    if (!this.snow || this.snow.isDestroyed()) {
      const win = new BrowserWindow({
        ...area, show: false, transparent: true, frame: false, hasShadow: false,
        resizable: false, focusable: false, skipTaskbar: true, alwaysOnTop: true,
        enableLargerThanScreen: true, backgroundColor: '#00000000',
        webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false }
      });
      restrictContents(win);
      win.setIgnoreMouseEvents(true);
      this.snow = win;
      win.once('closed', () => { if (this.snow === win) this.snow = null; });
      win.loadURL('maotao://app/src/renderer/snow.html');
    }
    const current = this.snow.getBounds();
    if (Object.keys(area).some(k => current[k] !== area[k])) this.snow.setBounds(area);
    if (!this.snow.isVisible()) this.snow.showInactive();
    const work = screen.getDisplayMatching(pet).workArea;
    return {
      bounds: [pet.x-area.x, pet.y-area.y, pet.width, pet.height],
      origin: [area.x, area.y], area: [area.width, area.height], scale: 1, floor: work.y-area.y+work.height
    };
  }
  snowWindows() {
    if (!this.snow?.isVisible()) return [];
    const area = this.snow.getBounds();
    return BrowserWindow.getAllWindows().filter(win =>
      win !== this.win && win !== this.snow && win !== this.ball && win.isVisible() && !win.isMinimized()
    ).map(win => {
      const b = win.getBounds();
      return [b.x-area.x,b.y-area.y,b.x+b.width-area.x,b.y+b.height-area.y];
    });
  }
  snowBall(ball) {
    if (!ball || !this.snow?.isVisible()) { this.ball?.hide(); return; }
    if (!Array.isArray(ball) || ball.length !== 3 || !ball.every(Number.isFinite)) { this.ball?.hide(); return; }
    const [x,y,r] = ball;
    const area = this.snow.getBounds();
    if (r<5 || r>24 || x<0 || x>area.width || y<0 || y>area.height) { this.ball?.hide(); return; }
    const bounds = {x:Math.round(area.x+x-r), y:Math.round(area.y+y-r), width:Math.round(2*r), height:Math.round(2*r)};
    if (!this.ball || this.ball.isDestroyed()) {
      const win = new BrowserWindow({
        ...bounds, show:false, transparent:true, frame:false, hasShadow:false, resizable:false,
        focusable:false, skipTaskbar:true, alwaysOnTop:true, backgroundColor:'#00000000',
        webPreferences: {sandbox:true, contextIsolation:true, nodeIntegration:false}
      });
      this.ball = win;
      restrictContents(win);
      win.once('closed', () => { if (this.ball === win) this.ball = null; });
      win.loadURL('maotao://app/src/renderer/snowball.html');
    }
    this.ball.setBounds(bounds);
    if (process.platform !== 'darwin' && this.ball.setShape) {
      // Electron uses display-independent coordinates for both the canvas and shape.
      const radius=bounds.width/2, rows=[];
      for(let y=0;y<bounds.height;y++){
        const half=Math.sqrt(radius**2-(y+.5-radius)**2);
        const x=Math.ceil(radius-half);
        if (bounds.width>2*x) rows.push({x,y,width:bounds.width-2*x,height:1});
      }
      this.ball.setShape(rows);
    }
    if (!this.ball.isVisible()) this.ball.showInactive();
  }
  startDrag(point) {
    if (!this.win.isVisible() || this.drag || !Number.isFinite(point?.x) || !Number.isFinite(point?.y)
        || point.x < 0 || point.x > WIDTH || point.y < 0 || point.y > HEIGHT) return;
    const content = this.win.getContentBounds();
    const viewport = this.viewport || viewportFor(this.store.prefs.keyboard);
    if (point.x < viewport.x || point.x > viewport.x + viewport.width || point.y < viewport.y || point.y > viewport.y + viewport.height) return;
    const cursor = scenePointToWindow(point, content, viewport);
    const bounds = this.win.getBounds();
    this.setIgnored(false);
    this.drag = { cursor, bounds, fromEdgePeek: false };
  }
  startDragFromEdgePeek() {
    const peek = this.edgePeek;
    if (!peek || this.drag || !this.win.isVisible() || this.win.isDestroyed()) return false;
    const bounds = { ...peek.normalBounds };
    const cursor = screen.getCursorScreenPoint();
    this.edgePeek = null;
    this.edgePeekPressHeld = false;
    this.win.setBounds(bounds);
    this.setIgnored(false);
    this.lastPoint = null;
    this.drag = { cursor, bounds, fromEdgePeek: true };
    this.send('pet:edge-peek', null);
    return true;
  }
  setEdgePeekPress(held) {
    if (!this.edgePeek) return;
    this.edgePeekPressHeld = held;
    if (held) this.setIgnored(false);
    else this.pollMouse();
  }
  endDrag(span) {
    if (!this.drag) return;
    const drag = this.drag;
    this.edgePeekPressHeld = false;
    if (this.win.isVisible()) this.pollMouse();
    this.drag = null;
    const bounds = this.win.getBounds();
    this.store.set('position', this.sceneOrigin());
    if (drag.fromEdgePeek) {
      const cursor = screen.getCursorScreenPoint();
      if (Math.hypot(cursor.x - drag.cursor.x, cursor.y - drag.cursor.y) < 20) return;
    }
    const display = screen.getDisplayMatching(bounds);
    if (this.store.prefs.autoEdgeSnap === false) return;
    const visible = Array.isArray(span) && span.length === 2 && span.every(Number.isFinite)
      && span[0] >= 0 && span[1] <= 1 && span[1] > span[0]
      ? { x: bounds.x + bounds.width * span[0], width: bounds.width * (span[1] - span[0]) }
      : bounds;
    const side = edgeSide(visible, display.workArea);
    if (side) this.enterEdgePeek(bounds, display.workArea, side);
  }
  enterEdgePeek(bounds, workArea, side) {
    this.edgePeek = { side, normalBounds: { ...bounds }, workArea: { ...workArea } };
    this.send('pet:edge-peek', side);
    const viewport = this.viewport || viewportFor(this.store.prefs.keyboard, this.store.prefs.numpad);
    const visibleBase = side === 'right'
      ? Math.max(1, 216 - viewport.x)
      : Math.max(1, viewport.x + viewport.width - 204);
    this.animateBounds(peekBounds(bounds, workArea, side, visiblePeekWidth(bounds, visibleBase, viewport.width)));
  }
  animateBounds(target) {
    if (this.win.isDestroyed()) return;
    const from = this.win.getBounds();
    const start = Date.now();
    const duration = 240;
    const step = () => {
      if (!this.edgePeek || this.win.isDestroyed()) return;
      const progress = Math.min(1, (Date.now() - start) / duration);
      this.win.setBounds(interpolateBounds(from, target, progress));
      if (progress < 1) setTimeout(step, 16);
      else this.lastPoint = null;
    };
    step();
  }
  exitEdgePeek() {
    const peek = this.edgePeek;
    if (!peek) return false;
    this.edgePeek = null;
    if (!this.win.isDestroyed()) {
      this.win.setBounds(peek.normalBounds);
      this.setIgnored(false);
      this.lastPoint = null;
      this.send('pet:edge-peek', null);
      this.pollMouse();
    }
    return true;
  }
  pollMouse() {
    if (!this.win.isVisible()) return;
    const point = screen.getCursorScreenPoint();
    if (this.drag) {
      const { cursor, bounds } = this.drag;
      const display = screen.getDisplayNearestPoint(point);
      const next = fitPosition({
        ...bounds, x: Math.round(bounds.x + point.x - cursor.x), y: Math.round(bounds.y + point.y - cursor.y)
      }, display.bounds);
      const current = this.win.getBounds();
      if (current.x !== next.x || current.y !== next.y) {
        this.win.setBounds(next);
        this.send('pet:drag-move', { dx: next.x - current.x, dy: next.y - current.y });
      }
      return;
    }
    if (this.edgePeekPressHeld && this.edgePeek) return;
    const bounds = this.win.getContentBounds();
    const viewport = this.viewport || viewportFor(this.store.prefs.keyboard, this.store.prefs.numpad);
    const { x, y } = windowPointToScene(point, bounds, viewport);
    const localX = point.x - bounds.x;
    const localY = point.y - bounds.y;
    const inside = localX >= 0 && localX < bounds.width && localY >= 0 && localY < bounds.height;
    let onOccupiedDisplay = true;
    if (this.edgePeek) {
      const { side, workArea } = this.edgePeek;
      const boundary = side === 'right'
        ? workArea.x + workArea.width - bounds.x
        : workArea.x - bounds.x;
      const logicalBoundary = viewport.x + boundary * viewport.width / bounds.width;
      onOccupiedDisplay = side === 'right' ? x < logicalBoundary : x >= logicalBoundary;
    }
    const index = Math.floor(y / 4) * MASK_WIDTH + Math.floor(x / 4);
    const insidePet = inside && onOccupiedDisplay;
    const overMask = Boolean(insidePet && this.mask?.[index]);
    this.setIgnored(Boolean(this.store.prefs.clickThrough) || (!overMask && !(Date.now() < this.captureUntil)));
    const baseOpacity = Math.max(0.2, Math.min(1, Number(this.store.prefs.petOpacity ?? 1)));
    const previewingPass = Boolean(this.passPreviewUntil && Date.now() < this.passPreviewUntil);
    const targetOpacity = ((this.store.prefs.clickThrough && overMask) || previewingPass)
      ? Math.max(0, Math.min(1, Number(this.store.prefs.passThroughOpacity ?? 0.28)))
      : baseOpacity;
    if (!this.win.isDestroyed() && Math.abs((this.lastOpacity ?? 1) - targetOpacity) > 0.008) {
      this.lastOpacity = targetOpacity;
      this.send('pet:opacity', targetOpacity);
      try { this.win.setOpacity(Math.max(0.05, targetOpacity)); } catch {}
    }
    if (this.lastPoint?.x === x && this.lastPoint?.y === y) return;
    const now = Date.now();
    if (now - (this.lastSent ?? 0) < 16) {
      return;
    }
    this.lastSent = now;
    this.lastPoint = { x, y };
    this.send('pet:cursor', { x, y, inside: insidePet, screenX: point.x, screenY: point.y });
  }
  destroy() {
    if (this.edgePeek) this.exitEdgePeek();
    this.quitting = true;
    clearInterval(this.timer);
    for (const event of ['display-added', 'display-removed', 'display-metrics-changed']) {
      screen.off(event, this.displayChanged);
    }
  }
}
module.exports = { PetWindow, restrictContents, webOptions, fitPosition };


