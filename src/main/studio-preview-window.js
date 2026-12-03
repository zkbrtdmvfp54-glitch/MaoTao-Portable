const { BrowserWindow, screen } = require('electron');
const { restrictContents, webOptions } = require('./window');

const PREVIEW_W = 360;
const PREVIEW_H = 436;

class StudioPreviewWindow {
  constructor(previewUrl) {
    this.previewUrl = previewUrl;
    this.win = null;
    this.ready = false;
    this.pendingPayload = null;
  }

  ensure() {
    if (this.win && !this.win.isDestroyed()) return this.win;
    this.ready = false;
    this.win = new BrowserWindow({
      width: PREVIEW_W,
      height: PREVIEW_H,
      minWidth: 300,
      minHeight: 340,
      show: false,
      resizable: true,
      maximizable: false,
      minimizable: false,
      fullscreenable: false,
      skipTaskbar: false,
      backgroundColor: '#f6f1e7',
      title: '毛桃捏猫 · 3D 独立观察窗',
      autoHideMenuBar: true,
      webPreferences: webOptions()
    });
    restrictContents(this.win);
    this.win.setAlwaysOnTop(true, 'floating');
    this.win.webContents.once('did-finish-load', () => {
      this.ready = true;
      if (this.pendingPayload) {
        this.win.webContents.send('studio-preview:update', this.pendingPayload);
      }
    });
    this.win.on('closed', () => {
      this.win = null;
      this.ready = false;
    });
    this.win.loadURL(this.previewUrl);
    return this.win;
  }

  positionBeside(menuBounds) {
    if (!this.win || this.win.isDestroyed()) return;
    const anchor = menuBounds
      ? { x: menuBounds.x + menuBounds.width * 0.5, y: menuBounds.y + menuBounds.height * 0.5 }
      : screen.getCursorScreenPoint();
    const work = screen.getDisplayNearestPoint(anchor).workArea;
    const cur = this.win.getBounds();
    const w = cur.width || PREVIEW_W;
    const h = cur.height || PREVIEW_H;
    let x = menuBounds ? menuBounds.x - w - 12 : Math.round(work.x + (work.width - w) * 0.5);
    if (x < work.x + 8 && menuBounds) {
      x = menuBounds.x + menuBounds.width + 12;
    }
    x = Math.max(work.x + 8, Math.min(x, work.x + work.width - w - 8));
    let y = menuBounds ? menuBounds.y : Math.round(work.y + (work.height - h) * 0.5);
    y = Math.max(work.y + 8, Math.min(y, work.y + work.height - h - 8));
    this.win.setBounds({ x, y, width: w, height: h });
  }

  showBeside(menuBounds, payload) {
    const win = this.ensure();
    if (payload) this.pendingPayload = payload;
    if (!win.isVisible()) this.positionBeside(menuBounds);
    win.setAlwaysOnTop(true, 'floating');
    win.show();
    if (this.ready && this.pendingPayload) {
      win.webContents.send('studio-preview:update', this.pendingPayload);
    }
  }

  pushUpdate(payload) {
    if (!payload) return;
    this.pendingPayload = payload;
    if (this.win && !this.win.isDestroyed() && this.ready) {
      this.win.webContents.send('studio-preview:update', payload);
    }
  }

  pushPaint(slot, dataUrl) {
    if (this.win && !this.win.isDestroyed() && this.ready) {
      this.win.webContents.send('studio-preview:paint', { slot, dataUrl });
    }
  }

  setHideFur(hidden) {
    if (this.win && !this.win.isDestroyed() && this.ready) {
      this.win.webContents.send('studio-preview:hide-fur', Boolean(hidden));
    }
  }

  hide() {
    if (this.win && !this.win.isDestroyed() && this.win.isVisible()) {
      this.win.hide();
    }
  }

  destroy() {
    if (this.win && !this.win.isDestroyed()) this.win.destroy();
    this.win = null;
    this.ready = false;
  }
}

module.exports = { StudioPreviewWindow };
