// Electron 22 (Win7) uses device-independent pixels for all screen APIs.
const {screen} = require('electron');
const {FishingWindow} = require('./fishing-window');

function frame(area,anchor,racing) {
  const {x:left,y:top,width:w,height:h}=area;
  const scale=Math.min(1,w/244,h/226);
  const unit=Math.max(1,Math.floor(Math.min(68,w*.93/16,h*.93/9)));
  const width=racing?16*unit:Math.max(1,Math.round(244*scale));
  const height=racing?9*unit:Math.max(1,Math.round(226*scale));
  const x=racing?left+(w-width)/2:anchor.x+(anchor.width-width)/2;
  const y=racing?top+(h-height)/2:anchor.y+anchor.height-height;
  return {x:Math.round(Math.max(left,Math.min(x,left+w-width))),
    y:Math.round(Math.max(top,Math.min(y,top+h-height))),width,height};
}

class RideWindow extends FishingWindow {
  initialBounds() {
    this.origin=null;
    this.percent=100;
    this.direction=1;
    this.park();
    return this.bounds(this.pet.win.getBounds());
  }
  park(){
    this.last=performance.now();
    this.until=this.last+450;
    this.fraction=0;
  }
  bounds(anchor){
    // Drag release should keep the track where it was dragged.
    const area=screen.getDisplayMatching(anchor).workArea;
    if(!this.origin)return frame(area,anchor,false);
    const {width,height}=frame(area,anchor,true);
    return {x:Math.max(area.x,Math.min(anchor.x,area.x+area.width-width)),
      y:Math.max(area.y,Math.min(anchor.y,area.y+area.height-height)),width,height};
  }
  layout(racing){
    if(!this.ready||typeof racing!=='boolean')throw Error('请在骑行窗口操作');
    if(racing===!!this.origin)return;
    const current=this.win.getBounds();
    const anchor=racing?current:this.origin;
    const area=screen.getDisplayMatching(anchor).workArea;
    const rect=frame(area,anchor,racing);
    this.win.setBounds(rect);
    this.origin=racing?current:null;
    this.mask.fill(racing?255:0);
    this.held=false;
    this.drag=null;
    this.park();
    this.poll();
  }
  cruise(bytes,held){
    if(typeof held!=='boolean')throw Error('无效的骑行状态');
    if(this.origin)return [this.direction,0,false];
    this.setMask(bytes);
    const b=this.win.getBounds(),p=screen.getCursorScreenPoint();
    const over=p.x>=b.x&&p.y>=b.y&&p.x<b.x+b.width&&p.y<b.y+b.height;
    const now=performance.now(),dt=Math.min(.08,(now-this.last)/1000);
    this.last=now;
    this.held=held;
    if(over||held||this.drag)this.until=now+570;
    if(now<this.until)return [this.direction,0,over||held];
    const area=screen.getDisplayMatching(b).workArea;
    const travel=this.fraction+dt*64*this.direction;
    const dx=Math.round(travel);
    this.fraction=travel-dx;
    const x=Math.max(area.x,Math.min(b.x+dx,area.x+area.width-b.width));
    if(x!==b.x+dx){
      this.direction=b.x+dx<area.x?1:-1;
      this.fraction=0;
      this.until=now+550;
    }
    if(x!==b.x)this.win.setPosition(x,b.y);
    return [this.direction,x-b.x,false];
  }
}

module.exports={RideWindow};
