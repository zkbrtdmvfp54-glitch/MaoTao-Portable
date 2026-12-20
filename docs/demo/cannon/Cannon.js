// The web preview uses the desktop trajectory and burst timing in scene units.
import {pickFirework,duration} from './FireworkPatterns.js';
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const pt=(x,y)=>({x,y});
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
  constructor(reduced=false,audio=null){
    this.reduced=reduced;this.audio=audio;
    this.age=0;this.serial=0;
    this.sight=pt(355,93);this.muzzle=pt(279,203);
    this.space=localStage;
    this.demo=!reduced;this.fireworks=true;this.drag=false;
    this.targets=[];this.trails=[];this.shot=null;
  }
  clear(){
    this.demo=this.drag=false;
    this.targets.length=this.trails.length=0;
    this.shot=null;
  }
  fireAt(point){
    if(!this.fireworks)return false;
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
  inside(point,pad=0){
    const {left:l,top:t,right:r,bottom:b}=this.space;
    return pt(clamp(point.x,l+pad,r-pad),clamp(point.y,t+pad,b-pad));
  }
  fire(point){
    this.demo=false;
    this.sight=point;
    this.shot={launch:this.age+.235,impact:Infinity,end:point,seq:this.serial++,show:pickFirework(),applied:false};
  }
  step(seconds){
    if(!(seconds>0))return;
    this.age+=Math.min(seconds,.1);
    if(this.demo&&this.age>1.32)this.fireAt(this.freeTarget());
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
}
