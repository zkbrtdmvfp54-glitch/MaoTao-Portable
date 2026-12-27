// Displacement is measured from the original *scene*, not the changing crop
// of the native window. All animation and interaction share this one clock.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const sCurve=t=>{const v=clamp(t);return v*v*(3-2*v)};
const journeyTime=(distance,home)=>{
  if(distance<1)return 0;
  const speed=home?238+Math.min(235,distance*.106):410+Math.min(425,distance*.23);
  return Math.max(.35,distance/speed+.18);
};
const deltaYaw=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
let serial=Date.now()>>>0;

export class HuntPath {
  constructor(api,reduced=false){
    this.api=api;
    this.reduced=reduced;
    this.token=serial=(serial+1)>>>0;
    this.x=this.y=this.yaw=this.phase=this.stride=this.stance=this.wiggle=this.tension=0;
    this.lead=this.trot=0;
    this.goal=null;
    this.closed=this.pending=this.done=this.returning=false;
    this.limit=null;
  }
  async connect(){
    if(!this.api?.hunt)return;
    let bounds;
    try{bounds=await this.api.hunt('begin',this.token)}catch{return}
    if(!bounds)return;
    this.open=true;
    if(this.closed){this.send();return}
    const {origin,unit,work}=bounds;
    if(!(unit>0)||!Number.isFinite(unit)||!Array.isArray(origin)||origin.length!==2||
       !Array.isArray(work)||work.length!==4||![...origin,...work].every(Number.isFinite))return;
    this.origin=origin;this.unit=unit;this.work=work;
    // Reserve space for an erect plume, tall hats, and the exit button.
    const [l,t,r,b]=work;
    this.limit=[l-74,t-43,r-346,b-325];
    if(this.limit[2]<this.limit[0]||this.limit[3]<this.limit[1])this.limit=null;
  }
  local(p){
    if(!this.limit||!Number.isFinite(p.screenX)||!Number.isFinite(p.screenY))return p;
    return {x:(p.screenX-this.origin[0])/this.unit-this.x,y:(p.screenY-this.origin[1])/this.unit-this.y};
  }
  screen(toy){
    if(this.limit){
      toy.screenX=this.origin[0]+(this.x+toy.x)*this.unit;
      toy.screenY=this.origin[1]+(this.y+toy.y)*this.unit;
      toy.unit=this.unit;
    }
    return toy;
  }
  // At most one native position write is in flight. Coalesce intermediate
  // frames on slow machines and always send the final restoration last.
  async send(){
    if(this.pending||!this.open)return;
    const op=this.closed?'end':'move',x=this.x,y=this.y;
    this.pending=true;
    try{
      const ok=await this.api.hunt(op,this.token,x,y);
      if(op==='move'&&!ok)this.done=true;
    }catch{this.done=true}
    finally{
      if(op==='end')this.open=false;
      this.pending=false;
      if(this.open&&(this.closed||!this.done&&(x!==this.x||y!==this.y)))this.send();
    }
  }
  close(){
    if(this.closed)return;
    this.closed=true;
    this.send();
  }
  target(x,y,chest){
    const [l,t,r,b]=this.limit,side=x<chest.x?-1:1;
    return [clamp(this.x+x-chest.x-side*36,l,r),clamp(this.y+y-chest.y+6,t,b)];
  }
  approach(p,chest){
    if(!this.limit||this.returning||this.goal)return false;
    const [tx,ty]=this.target(p.x,p.y,chest);
    if(Math.hypot(tx-this.x,ty-this.y)<Math.max(18,chest.r*.47))return false;
    this.plan(tx,ty,false);
    this.goal.chest={x:chest.x,y:chest.y,r:chest.r};
    this.goal.side=p.x<chest.x?-1:1;
    return true;
  }
  home(){
    if(this.returning)return;
    this.returning=true;
    this.plan(0,0,true);
  }
  plan(tx,ty,home){
    const dx=tx-this.x,dy=ty-this.y,distance=Math.hypot(dx,dy);
    const turn=distance<1?0:Math.atan2(dx,dy);
    const pivot=deltaYaw(this.yaw,turn);
    const prep=home?(distance<1?0:.22+Math.abs(pivot)*.122):.72;
    const duration=journeyTime(distance,home);
    this.goal={startX:this.x,startY:this.y,tx,ty,duration,prep,home,
      pivot,from:this.yaw,initial:this.stance,effort:this.tension,sway:this.wiggle,pace:this.stride,trot:this.trot,elapsed:0};
  }
  step(dt,s){
    const path=this.goal;
    if(!path)return;
    // Watch the tip while wiggling, then steer at a limited speed. Only
    // commit to a strike for the final leap, not for an entire long run.
    if(path.chest && path.elapsed<path.prep-.14){
      const [tx,ty]=this.target(s.handle.x,s.handle.y+37,path.chest);
      const dx=tx-path.startX,dy=ty-path.startY;
      if(Math.hypot(dx,dy)>=22){
        path.tx=tx;path.ty=ty;
        path.side=s.handle.x<path.chest.x?-1:1;
        path.duration=journeyTime(Math.hypot(dx,dy),false);
        const desired=deltaYaw(path.from,Math.atan2(dx,dy));
        path.pivot+=deltaYaw(path.pivot,desired)*(1-Math.exp(-dt*15));
      }
    }
    if(!path.home && path.chest && path.elapsed>=path.prep && path.elapsed<path.prep+path.duration-.32){
      const [tx,ty]=this.target(s.handle.x,s.handle.y+37,path.chest);
      const dx=tx-path.tx,dy=ty-path.ty,remaining=Math.hypot(dx,dy);
      // Never let rapid mouse motion drag the pet like a window. The body
      // turns with the new trajectory, and step length still follows travel.
      const amount=Math.min(1-Math.exp(-dt*10),dt*277/Math.max(remaining,1));
      path.tx+=dx*amount;path.ty+=dy*amount;
      const facing=Math.atan2(path.tx-path.startX,path.ty-path.startY);
      path.pivot+=deltaYaw(path.from+path.pivot,facing)*(1-Math.exp(-dt*9));
    }
    const {duration,prep,home}=path;
    const t=path.elapsed=Math.min(path.elapsed+dt,prep+duration+.68);
    const run=t-prep,end=run-duration;
    const u=duration?clamp(run/duration):1;
    // A trapezoidal speed curve with soft take-off and braking.
    const ramp=duration?Math.min(.31,.139/duration):.5;
    const f=u<ramp?u*u/(2*ramp):u>1-ramp?1-ramp-(1-u)**2/(2*ramp):u-ramp*.5;
    const progress=clamp(f/(1-ramp));
    const x=path.startX+(path.tx-path.startX)*progress;
    const y=path.startY+(path.ty-path.startY)*progress;
    const dx=x-this.x,dy=y-this.y;
    const step=Math.hypot(dx,dy);
    if(step>.0001){
      this.x=x;this.y=y;
      // A stationary mouse stays stationary in desktop space during a chase.
      for(const point of [s.handle,s.lure]){point.x-=dx;point.y-=dy}
      this.send();
    }
    const turn=prep?sCurve(t/(home?prep:.44)):1,align=sCurve((end+.03)/.355);
    const headed=path.from+path.pivot*turn;
    const nextYaw=headed+deltaYaw(headed,0)*align;
    const rotation=Math.abs(deltaYaw(this.yaw,nextYaw));
    this.yaw=nextYaw;
    // The eyes lock first. Keep the neck inside its natural range as the
    // feet pivot. Lose interest in a decoy crossing behind us at takeoff.
    const bearing=home ? path.from+path.pivot : Math.atan2(
      s.lure.x-path.chest.x,s.lure.y-path.chest.y);
    const theta=deltaYaw(nextYaw,bearing);
    const follow=(1-sCurve((end+.33)/.29))*(this.reduced?.2:1);
    const lead=clamp(theta,-.63,.63)*follow;
    this.lead+=(lead-this.lead)*(1-Math.exp(-20*dt));
    const rise=sCurve(t/.31);
    const sit=home?sCurve((end-.25)/.39):sCurve((end+.014)/.427);
    this.stance=(path.initial*(1-rise)+(duration?rise:0))*(1-sit);
    const stretch=home?1:.86;
    const speed=dt>0?step/dt:0;
    // Tie footfalls to distance instead of frame count.
    this.trot+=((home?0:sCurve((speed-265)/215))-this.trot)*(1-Math.exp(-12*dt));
    // A running diagonal pair travels farther per cycle. Smooth the change
    // instead of snapping to a different walk loop at the speed threshold.
    const length=clamp(74+speed*.065+47*this.trot,74,181);
    // A pivot needs short steps, too. Blend out a previous chase if the
    // player closes the toy mid-swing or mid-stride.
    const carry=1-sCurve(t/.19);
    const turnStep=clamp(rotation/(Math.max(.001,dt)*9))*.44*this.stance;
    this.phase+=step/length*Math.PI*2+rotation*2.1*this.stance+path.pace*carry*dt*9;
    this.stride=Math.max(clamp(speed/200)*stretch,turnStep,path.pace*carry);
    this.tension=home?path.effort*carry:sCurve(t/.35)*(1-sCurve(run/.18));
    this.wiggle=this.reduced?0:home?path.sway*carry:this.tension*Math.sin(Math.max(0,t-.19)*24.6);
    if(end>=.64){
      this.x=path.tx;this.y=path.ty;
      this.goal=null;
      this.stance=this.stride=this.tension=this.yaw=this.wiggle=this.lead=this.trot=0;
      if(home)this.done=true;
    }
  }
}
