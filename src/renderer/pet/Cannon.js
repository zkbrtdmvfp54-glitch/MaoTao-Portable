// The same trajectory drives the 3D launch, desktop effect and impact clock.
// Only a shot approved by the OS dialog can carry a one-use recycle ticket.
import {pickFirework,duration} from './FireworkPatterns.js';
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const pt=(x,y)=>({x,y});
let serial=Date.now()>>>0;
// Palm branches reach further sideways, while the last chrysanthemum
// embers can fall well below the original centre. Reserve that space only
// for automatic aiming. Manual shots and approved files keep their target.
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
    this.open=Promise.resolve(api?.cannon?.('open',this.token)).then(reply=>{
      if(reply?.status==='open'){
        this.canPick=true;this.canAim=Boolean(reply.aim);
      }
    }).catch(()=>{});
  }
  get label(){
    if(this.busy)return '等你确认';
    if(this.age<this.until)return this.note;
    if(this.fireworks)return this.global?'左键点哪打哪 · 再点关闭':'仅限小猫窗口 · 请开启键鼠联动';
    if(this.drag)return this.canAim?'瞄准图标，松开后确认':'松开放烟花';
    if(this.shot?.id)return this.shot.pending?'正在回收':this.shot.applied?'':'瞄准桌面文件';
    if(this.shot||this.age>8)return '';
    return this.canAim?'拖动瞄准 · 可拖入桌面文件':'拖动瞄准 · 轻点放烟花';
  }
  async toggleFireworks(){
    if(this.closed||this.busy||this.switching||this.start||this.shot?.id)return;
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
    if(!this.fireworks||this.closed||this.switching||this.busy||this.start||this.shot?.id)return false;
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
    if(this.canAim)this.choose('aim');
    else this.fire(this.sight);
  }
  async choose(op='pick',dropId=0){
    this.demo=false;
    if(this.closed||this.busy||this.fireworks||this.switching||this.start||this.shot?.id)return;
    // A dropped file can take over from a firework, never from a confirmed file.
    this.shot=null;
    this.busy=true;
    this.until=0;
    try{
      await this.open;
      if(this.closed)return;
      if(!this.canPick){this.tell('此环境只支持烟花');return}
      const reply=await this.api.cannon(op,this.token,dropId);
      if(this.closed)return;
      this.busy=false;
      if(reply?.status==='empty'&&op==='aim'){this.fire(this.sight);return}
      if(reply?.status!=='ready'||!Number.isSafeInteger(reply.id)||reply.id<=0){
        this.tell(reply?.message||'已取消',1.65);return;
      }
      const point=this.space.fromScreen?.(reply.point);
      const visible=point&&Number.isFinite(point.x)&&Number.isFinite(point.y)
        &&point.x>=this.space.left&&point.x<this.space.right
        &&point.y>=this.space.top&&point.y<this.space.bottom;
      this.fire(visible?point:this.freeTarget(),reply,!visible);
    }catch(err){if(!this.closed)this.tell(typeof err==='string'?err:'未选择文件')}
    finally{this.busy=false}
  }
  fire(point=this.freeTarget(),approval=null,proxy=false,demo=false){
    if(this.closed||this.busy||this.switching||this.fireworks&&approval||(this.shot&&!this.shot.demo)||this.start)return;
    this.demo=false;this.until=0;
    this.sight=point;
    const launch=this.age+(this.fireworks||this.reduced ? .235 : .425);
    this.shot={launch,impact:Infinity,end:point,seq:this.serial++,proxy,demo,show:pickFirework(),
      id:approval?.id||0,name:approval?.name||'',applied:false};
  }
  step(seconds){
    if(this.closed||!(seconds>0))return;
    this.age+=Math.min(seconds,.1);
    if(this.demo&&this.age>1.32)this.fire(this.freeTarget(),null,false,true);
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
      if(a.id)this.impact(a);
      else this.audio?.playCannon?.('stars');
    }
    return a.applied&&!a.pending&&this.age>a.impact+duration(this.reduced,a.show);
  }
  async impact(shot){
    shot.pending=true;
    try{
      const reply=await this.api.cannon('impact',this.token,shot.id);
      if(this.closed)return;
      if(reply?.status==='recycled'){
        shot.success=true;
        this.tell('已移入回收站');
        this.audio?.playCannon?.('stars');
      }else this.tell(reply?.message||'已取消回收');
    }catch(err){if(!this.closed)this.tell(typeof err==='string'?err:'未确认回收，请检查文件')}
    finally{shot.pending=false}
  }
  close(){
    if(this.closed)return;
    this.closed=true;this.shot=null;this.start=null;
    this.fireworks=false;this.targets.length=this.trails.length=0;
    // Wait for a delayed registration before revoking it. A stale token
    // can neither commit a later shot nor disable a later session.
    this.open.then(()=>this.api?.cannon?.('close',this.token)).catch(()=>{});
  }
}
