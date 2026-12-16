// Electron 22 compatibility build. Match Tauri's transparent hit mask and
// keep the existing pet alive until the island's first frame is ready.
const { BrowserWindow, screen } = require('electron');
const { restrictContents, webOptions } = require('./window');

const COLS=80, ROWS=66;
class FishingWindow {
  constructor(url, pet, getState, refresh) {
    Object.assign(this,{url,pet,getState,refresh});
    this.win=null;
    this.ready=false;
    pet.win.on('show',()=>this.leave(false));
  }
  bounds(anchor,percent) {
    const area=screen.getDisplayMatching(anchor).workArea;
    const factor=Math.min(percent/100,area.width/536,area.height/446);
    const width=Math.max(1,Math.round(536*factor)),height=Math.max(1,Math.round(446*factor));
    const x=Math.round(Math.min(area.x+area.width-width,Math.max(area.x,anchor.x+(anchor.width-width)/2)));
    const y=Math.round(Math.min(area.y+area.height-height,Math.max(area.y,anchor.y+anchor.height-height)));
    return {x,y,width,height};
  }
  resize(percent) {
    if(!this.win || !Number.isInteger(percent) || percent<60 || percent>160)throw Error('invalid island size');
    const b=this.bounds(this.win.getBounds(),percent);
    this.win.setBounds(b);
    this.percent=percent;
    return Math.round(b.width*100/536);
  }
  open() {
    if(this.win) {this.win.focus();return;}
    this.percent=100;
    const win=this.win=new BrowserWindow({
      ...this.bounds(this.pet.win.getBounds(),this.percent),show:false,transparent:true,frame:false,resizable:false,hasShadow:false,
      maximizable:false,minimizable:false,fullscreenable:false,skipTaskbar:true,
      backgroundColor:'#00000000',title:'毛桃 · 四季钓鱼岛',webPreferences:webOptions()
    });
    this.restore=this.pet.win.isVisible();
    this.mask=this.drag=null;
    this.ignored=this.held=false;
    restrictContents(win);
    win.on('closed',()=>{
      clearInterval(this.timer);
      clearTimeout(this.timeout);
      this.win=null;
      this.ready=false;
      if(this.restore && !this.pet.win.isDestroyed() && !this.pet.win.isVisible())this.pet.show();
    });
    win.on('blur',()=>this.release());
    win.webContents.on('render-process-gone',()=>{if(!win.isDestroyed())win.destroy();});
    this.timeout=setTimeout(()=>{if(!win.isDestroyed()&&!this.ready)win.destroy();},15000);
    win.loadURL(this.url).catch(()=>{if(!win.isDestroyed())win.destroy();});
  }
  leave(restore=this.restore) {
    this.restore=restore;
    this.win?.destroy();
  }
  send(channel,data) {
    if (this.ready) this.win.webContents.send(channel,data);
  }
  pushState() {
    if(!this.ready)return;
    const state=this.getState();
    this.win.setAlwaysOnTop(!!state.prefs.top,'pop-up-menu');
    this.send('menu:state',state);
  }
  setMask(bytes) {
    if(!(bytes instanceof Uint8Array) || bytes.length!==COLS*ROWS/8)return;
    this.mask=bytes;
    if(this.ready)return;
    clearTimeout(this.timeout);
    this.ready=true;
    this.win.show();
    this.pet.win.hide();
    this.refresh();
    this.timer=setInterval(()=>this.poll(),24);
  }
  startDrag() {
    const cursor=screen.getCursorScreenPoint();
    const b=this.win.getBounds();
    this.drag={x:b.x-cursor.x,y:b.y-cursor.y};
  }
  release() {
    this.held=false;
    if(this.drag && this.win && !this.win.isDestroyed())this.resize(this.percent);
    this.drag=null;
  }
  poll() {
    if(!this.win || !this.ready)return;
    const p=screen.getCursorScreenPoint(),b=this.win.getBounds();
    if(this.drag) {
      const area=screen.getDisplayNearestPoint(p).workArea;
      const x=Math.max(area.x,Math.min(p.x+this.drag.x,area.x+area.width-b.width));
      const y=Math.max(area.y,Math.min(p.y+this.drag.y,area.y+area.height-b.height));
      if(x!==b.x || y!==b.y)this.win.setPosition(x,y);
      return;
    }
    const col=Math.floor((p.x-b.x)*COLS/b.width),row=Math.floor((p.y-b.y)*ROWS/b.height);
    const i=col+row*COLS;
    const hit=col>=0&&col<COLS&&row>=0&&row<ROWS&&(this.mask[i>>3]&(1<<(i&7)));
    const ignore=!this.held&&!hit;
    if(ignore!==this.ignored) {
      this.win.setIgnoreMouseEvents(ignore);
      this.ignored=ignore;
    }
  }
}
module.exports={ FishingWindow };
