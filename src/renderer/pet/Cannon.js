// The same trajectory drives the 3D launch, desktop effect and impact clock.
import {pickFirework,duration} from './FireworkPatterns.js';
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const pt=(x,y)=>({x,y});
let serial=Date.now()>>>0;
// Palm branches reach further sideways, while the last chrysanthemum
// embers can fall well below the original centre. Reserve that space only
// for automatic aiming. Manual shots keep their target.
const margin={side:204,top:186,bottom:265};
export const localStage={left:0,top:0,right:420,bottom:340,desktop:false};

// Nominal outer radius of the round shells is ~152 scene units.
// A 20% wider bloom, kept proportional even when the pet is tiny on a 4K display.
export function bloomScale(space){
  if(!space.desktop)return .576;
  const short=Math.min(space.right-space.left,space.bottom-space.top);
  return clamp(1.2,short*.36/304,short*.62/304);
}

export function shotPoint(shot,u){
  u=clamp(u,0,1);
  const {start:a,end:b,bend}=shot;
  return pt(a.x+(b.x-a.x)*u,a.y+(b.y-a.y)*u-4*bend*u*(1-u));
}

export class CannonSession{
  constructor(api,reduced=false,audio=null){
    this.type='cannon';this.care=true;
    this.api=api;this.reduced=reduced;this.audio=audio;
    this.token=serial=(serial+1)>>>0||1;
    this.age=0;this.serial=0;
    this.sight=pt(355,93);this.muzzle=pt(279,203);
    this.space=localStage;
    this.closed=this.busy=this.drag=false;
    this.demo=!reduced;
    this.shot=null;
    this.fireworks=this.switching=false;
    this.global=true;
    this.targets=[];this.trails=[];
    this.note='';this.until=0;
    this.open=Promise.resolve(api?.cannon?.('open',this.token)).catch(()=>null);
  }
  get label(){
    if(this.busy)return '正在打开泡泡消…';
    if(this.age<this.until)return this.note;
    if(this.fireworks)return this.global?'左键点哪打哪 · 再点关闭':'仅限小猫窗口 · 请开启键鼠联动';
    if(this.drag)return '松开放烟花';
    if(this.shot||this.age>8)return '';
    return '拖动瞄准 · 泡泡消首局奖励 200';
  }
  async toggleFireworks(){
    if(this.closed||this.busy||this.switching||this.start)return;
    const enabled=!this.fireworks;
    this.switching=true;
    this.demo=false;this.until=0;
    try{
      await this.open;
      if(this.closed)return;
      if(this.api?.cannon){
        const result=await this.api.cannon('fireworks',this.token,enabled?1:0);
        if(this.closed)return;
        if(result?.status!=='fireworks'||result.enabled!==enabled)throw Error();
        this.global=result.global!==false;
      }
      this.fireworks=enabled;
      this.targets.length=this.trails.length=0;
      this.shot=null;
    }catch{if(!this.closed)this.tell('切换失败，请重试')}
    finally{this.switching=false}
  }
  fireAt(point){
    if(!this.fireworks||this.closed||this.switching||this.busy||this.start)return false;
    const {left,top,right,bottom}=this.space;
    if(!Number.isFinite(point?.x)||!Number.isFinite(point?.y)||
       point.x<left||point.y<top||point.x>=right||point.y>=bottom)return false;
    // Never interrupt a launch. Limit queued recoil cycles on very fast clicks,
    // keeping the most recent destination instead of playing a long backlog.
    if(this.shot&&!this.shot.start){
      if(this.targets.length===3)this.targets.pop();
      this.targets.push(point);
    }else this.launchAt(point);
    return true;
  }
  launchAt(point){
    if(this.shot){
      this.trails.push(this.shot);
      if(this.trails.length>6)this.trails.shift();
      this.shot=null;
    }
    this.fire(point);
  }
  tell(text,seconds=2.5){this.note=text;this.until=this.age+seconds}
  inside(point,pad=0){
    const {left:l,top:t,right:r,bottom:b}=this.space;
    return pt(clamp(point.x,l+pad,r-pad),clamp(point.y,t+pad,b-pad));
  }
  // Point the demo toward the open side of the current monitor.
  freeTarget(){
    const {left:l,top:t,right:r,bottom:b,desktop}=this.space;
    const side=210-l>r-210?-1:1;
    if(!desktop)return pt(210+side*122,92);
    const zoom=bloomScale(this.space);
    const travel=Math.max(311,188*zoom+115)+(this.serial%3)*47;
    const x=clamp(210+side*travel,l+margin.side*zoom,r-margin.side*zoom);
    const y=184-(204+(this.serial%2)*54)*Math.max(1,zoom*.89);
    return pt(x,clamp(y,t+margin.top*zoom,b-margin.bottom*zoom));
  }
  begin(point){
    this.demo=false;
    if(this.closed||this.busy||this.fireworks||this.switching||(this.shot&&!this.shot.demo))return false;
    this.shot=null;
    this.start=point;
    this.drag=false;this.until=0;
    return true;
  }
  move(point){
    if(!Number.isFinite(point.x)||!Number.isFinite(point.y))return;
    if(this.fireworks){this.sight=this.inside(point);return}
    if(!this.start)return;
    if(!this.drag&&Math.hypot(point.x-this.start.x,point.y-this.start.y)<7)return;
    this.drag=true;this.sight=this.inside(point,8);
  }
  release(valid){
    if(!this.start)return;
    const drag=this.drag;
    this.drag=false;this.start=null;
    if(!valid)return;
    if(!drag){this.fire();return}
    this.fire(this.sight);
  }
  async playBubbles(){
    if(this.closed||this.switching||this.busy||this.start)return false;
    this.busy=true;
    try{
      await this.open;
      if(this.closed)return false;
      if(this.fireworks){
        const stopped=await this.api.cannon('fireworks',this.token,0);
        if(this.closed)return false;
        if(stopped?.enabled!==false)throw Error();
      }
      this.fireworks=this.demo=false;
      this.targets.length=this.trails.length=0;
      this.shot=null;
      await this.api.openScene('bubbles');
      return true;
    }catch{
      if(!this.closed)this.tell('泡泡消没有打开，请重试');
      return false;
    }finally{this.busy=false}
  }
  fire(point=this.freeTarget(),demo=false){
    if(this.closed||this.busy||this.switching||(this.shot&&!this.shot.demo)||this.start)return;
    this.demo=false;this.until=0;
    this.sight=point;
    const launch=this.age+(this.fireworks||this.reduced ? .235 : .425);
    this.shot={launch,impact:Infinity,end:point,seq:this.serial++,demo,show:pickFirework(),applied:false};
  }
  step(seconds){
    if(this.closed||!(seconds>0))return;
    this.age+=Math.min(seconds,.1);
    if(this.demo&&this.age>1.32)this.fire(this.freeTarget(),true);
    for(let i=this.trails.length-1;i>=0;i--){
      if(this.advance(this.trails[i]))this.trails.splice(i,1);
    }
    if(this.shot&&this.advance(this.shot))this.shot=null;
    if(this.targets.length&&(!this.shot||this.shot.start))this.launchAt(this.targets.shift());
  }
  advance(a){
    if(!a.start&&this.age>=a.launch){
      a.start={...this.muzzle};
      const dx=a.end.x-a.start.x,dy=a.end.y-a.start.y;
      const d=Math.hypot(dx,dy);
      const ceiling=Math.min(a.start.y,a.end.y)-this.space.top;
      a.bend=this.reduced?0:Math.max(0,Math.min(ceiling-31,34+d*.17,179));
      const {top,bottom,left,right}=this.space;
      const room=Math.min((a.end.y-top)/164,(bottom-a.end.y)/201,(a.end.x-left)/174,(right-a.end.x)/174);
      const zoom=bloomScale(this.space);
      a.zoom=this.reduced?1:clamp(room,zoom*.64,zoom);
      a.impact=a.launch+(this.reduced?.41:clamp(.47+d/1100,.54,1.36));
      this.audio?.playCannon?.('launch');
    }
    if(this.age>=a.impact&&!a.applied){
      a.applied=true;
      this.audio?.playCannon?.('stars');
    }
    return a.applied&&this.age>a.impact+duration(this.reduced,a.show);
  }
  close(){
    if(this.closed)return;
    this.closed=true;this.shot=null;this.start=null;
    this.fireworks=false;this.targets.length=this.trails.length=0;
    // Wait for a delayed registration before revoking it. A stale token
    // cannot disable a later session.
    this.open.then(()=>this.api?.cannon?.('close',this.token)).catch(()=>{});
  }
}
