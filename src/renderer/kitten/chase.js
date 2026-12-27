import {clamp,ease,lerp} from './motion.js';
import {playBounds} from './yarn.js';

// Positions use the same screen-pixel origin as Yarn, not the cursor's
// follow lag. The player can point far ahead, but only the paws move the toy.
const shortest=a=>Math.atan2(Math.sin(a),Math.cos(a));
const sidePose=1.39;
function aim(yaw,size) {
  const z=Math.cos(yaw);
  return [Math.sin(yaw)*size*.477,size*(.302+.112*z+.098*Math.max(0,z)**2)];
}
function constrained(x,y,room,s){
  const [l,a,r,b]=room;
  return [clamp(x,s*.448-l,r-s*.448),clamp(y,s*.48-a,b-s*.445)];
}
function walk(actor,tx,ty,dt,s,limit){
  const dx=tx-actor.ax,dy=ty-actor.ay,d=Math.hypot(dx,dy);
  const step=Math.min(d,dt*limit,dt*(4*s+5*d));
  if(d>.01){
    actor.ax+=dx*step/d;actor.ay+=dy*step/d;
  }
  return {dx,dy,d,step};
}
// Only an input edge can grab the ball. A cursor hit alone is not enough:
// check the actual cat on screen, including any lag behind the pointer.
export function inReach(actor,size) {
  const b=actor.toy.ball;
  if(!b)return 0;
  const x=b.x-actor.ax,y=b.y-actor.ay;
  const side=x>=0?1:-1;
  const [ox,oy]=aim(side*sidePose,size);
  if(Math.hypot(x,y)>size*.84||Math.hypot(x-ox,y-oy)>size*.347)return 0;
  return side;
}

export class ToyContact {
  constructor(actor,dir){
    const m=actor.motion;
    m.lock=-1;m.held=0;m.dragging=true;m.kick=0;m.heart=-9;
    m.lagX=m.lagY=m.speed=0;m.last=m.t;m.safety=m.t+.55;
    this.phase='reach';this.age=0;this.dir=dir;this.yaw=dir*sidePose;this.moved=false;
    this.vx=this.vy=0;
    actor.toy.vx=actor.toy.vy=0;
    this.downX=actor.mouse.x;this.downY=actor.mouse.y;
  }
  next(phase){this.phase=phase;this.age=0}
  tick(a,dt,s,rate,keep){
    const m=a.motion,yarn=a.toy,room=keep?a.room:a.room.map(v=>Math.min(151,v));
    const held=!!(a.lastButtons&1);
    const b=yarn.step(dt,room,s,true,a.yard);
    if(!b){a.chase=null;return}
    b.age=0;b.alpha=1;this.age+=dt;
    const [l,top,r,bottom]=playBounds(room,s,a.yard);
    const speed=Math.min(Math.max(rate*.65,4.4*s),Math.min(932,205+s*4));
    if(Math.hypot(a.mouse.x-this.downX,a.mouse.y-this.downY)>4&&held)this.moved=true;
    m.last=m.t;m.sleep*=Math.exp(-dt*17);m.safety=m.t+.5;m.held=0;
    m.dragging=this.phase==='push'||this.phase==='reach';
    m.turn*=Math.exp(-dt*16);m.head*=Math.exp(-dt*14);
    let run=0;
    if(this.phase==='reach'){
      const [ox,oy]=aim(this.yaw,s);
      const touching=Math.hypot(a.ax+ox-b.x,a.ay+oy-b.y)<s*.115;
      const turned=Math.abs(shortest(this.yaw-m.yaw))<.35;
      if(touching&&turned&&this.age>=.15)this.next('push');
      else if(this.age>.46){this.next('watch')}
    }
    if(this.phase==='push'){
      if(!held){
        // A tap gives one impulse. After a drag, release the accumulated
        // rolling speed instead of firing a second, unrelated kick.
        yarn.vx=this.moved?this.vx*.69:Math.sin(this.yaw)*s*4.8;
        yarn.vy=this.moved?this.vy*.61:0;
        this.next('watch');
      }else if(this.moved){
        const d=Math.hypot(b.x,b.y);
        const target=d>3?Math.atan2(-b.x,-b.y):this.yaw;
        const turn=shortest(target-this.yaw);
        this.yaw=shortest(this.yaw+clamp(turn,-dt*6.4,dt*6.4));
        // If the pointer crosses the ball, step around it first.
        const forward=clamp(1-Math.abs(turn)/1.08);
        const shift=forward*Math.min(d*(1-Math.exp(-dt*21)),speed*.68*dt);
        const [ox,oy]=aim(this.yaw,s);
        const contact=1-ease((Math.hypot(a.ax+ox-b.x,a.ay+oy-b.y)/s-.095)/.245);
        const vx=d>0?-b.x/d*shift*contact:0,vy=d>0?-b.y/d*shift*contact:0;
        const x=b.x,y=b.y;
        b.x=clamp(x+vx,l,r);b.y=clamp(y+vy,top,bottom);
        b.angle+=(b.x-x)/b.r;
        this.vx=lerp(this.vx||0,(b.x-x)/dt,1-Math.exp(-dt*25));
        this.vy=lerp(this.vy||0,(b.y-y)/dt,1-Math.exp(-dt*25));
        b.slide=clamp(this.vx/410,-1,1);
      }
    }
    if(this.phase!=='watch'){
      const [ox,oy]=aim(this.yaw,s);
      const [tx,ty]=constrained(b.x-ox,b.y-oy,room,s);
      run=walk(a,tx,ty,dt,s,speed).step/dt;
    }
    m.facing=this.yaw;
    if(m.mode!=='yarn')m.use('yarn',true);
    const state=m.step(dt,s);
    state.toyPull=this.phase==='reach'?ease(this.age/.14):this.phase==='watch'?1-ease((this.age-.04)/.23):1;
    state.pace=.64*clamp(run/(s*3.6));state.gy=.52;
    if(this.phase==='watch'&&this.age>=.32){
      a.chase=null;m.lock=-1;m.dragging=false;m.speed=0;
      a.follow.advance(a.mouse,a.time,2500,true);a.mx=a.mouse.x;a.my=a.mouse.y;
      a.returning=true;
    }
    if(!keep){
      // Native transparent window moves with the real OS cursor.
      const lim=154-s*.448;
      a.ax=clamp(a.ax,-lim,lim);a.ay=clamp(a.ay,-lim,lim);
    }
    return {...state,x:a.ax,y:a.ay,size:s,ball:b,toyPhase:this.phase};
  }
}
