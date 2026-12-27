import {clamp,ease,lerp} from './motion.js';
import {paintWool} from './wool.js';
export const drawYarn=paintWool;

const hypot=Math.hypot;
// Diameter including the white rim is approximately one third of the cat's
// nominal size, regardless of monitor width, DPR, drag state or replay zoom.
export function yarnRadius(size=48) {
  return clamp(size/6,32/6,54);
}
export function restYarn(width,height,size){
  const r=yarnRadius(size);
  return {x:Math.min(width*.786,width-r*2.52),y:Math.min(height*.704,height-r*1.25),r,angle:.15};
}

// A standing cat needs room above the contact point. Keep an earned roll
// on the reachable part of the play mat, including after wall rebounds.
export function playBounds(room,size,mat){
  const [l,t,r,h]=room,b=yarnRadius(size);
  return [b-l,(mat?Math.min(size*.822,t+h-b):b)-t,r-b,h-b];
}
// Coordinates are relative to the exact hotspot, not the lagging cat.
export class Yarn {
  constructor(){this.clear()}
  clear(){this.ball=null;this.vx=this.vy=0}
  place(x,y,size=54){
    this.ball={x,y,angle:.21,r:yarnRadius(size),alpha:1,age:0,slide:0};
  }
  move(dx,dy){
    if(!Number.isFinite(dx+dy))return;
    if(this.ball){this.ball.x-=dx;this.ball.y-=dy}
  }
  hit(){return !!this.ball&&hypot(this.ball.x,this.ball.y)<this.ball.r+Math.min(3,this.ball.r*.26)}
  step(dt,room,size,persist=false,mat=false){
    if(this.ball) {
      const b=this.ball;
      b.r=yarnRadius(size);
      const drag=Math.exp(-dt*3.56);
      const dx=this.vx*(1-drag)/3.56,dy=this.vy*(1-drag)/3.56;
      b.x+=dx;b.y+=dy;b.angle+=dx/b.r;
      this.vx*=drag;this.vy*=drag;b.slide*=drag;
      b.age+=dt;
      const [l,t,r,h]=playBounds(room,size,mat);
      if(b.x<l||b.x>r){
        b.x=clamp(b.x,l,r);this.vx*=-.52;
      }
      if(b.y<t||b.y>h){
        b.y=clamp(b.y,t,h);this.vy*=-.52;
      }
      if(!persist){
        b.alpha=1-ease((b.age-.69)/.64);
        if(!b.alpha)this.clear();
      }
    }
    if(this.ball){
      const b=this.ball;
      // Keep the strand inside the play area when the ball reaches the right.
      const space=(room[2]-b.x)/b.r;
      if(space<2.48)b.side=-1;
      else if(space>3.18)b.side=1;
      b.end=lerp(b.end??1,b.side??1,1-Math.exp(-dt*15));
    }
    return this.ball;
  }
}

// The replay begins with a visible walk-up. First touch, rolling contact,
// release and a single bounce use the same radius as the interactive yard.
export function yarnReplay(age,width,height,size) {
  const t=age%4.91;
  const r=yarnRadius(size),cx0=Math.max(.57*size,width*.5-1.48*size);
  const distance=Math.min(width*.47,1.92*size);
  const start=width*.5,by=height*.5+.321*size;
  const push=clamp((t-1.14)/1.45);
  const bounce=clamp((t-2.59)/1.58);
  const roll=push*push*(1.7-.7*push)*(1-bounce)**2;
  const x=start+roll*distance;
  const reach=ease((t-.89)/.21);
  const grip=reach*(1-ease((t-2.08)/.246));
  const approach=ease((t-.04)/.85), retreat=ease((t-2.45)/1.66);
  const pressed=Math.min(push,.675);
  const cx=lerp(lerp(cx0,start-.472*size,approach)+pressed*pressed*(1.7-.7*pressed)*distance,cx0,retreat);
  const pace=Math.max(Math.sin(Math.PI*approach),Math.sin(Math.PI*retreat));
  const yaw=1.38-2.86*ease((t-2.27)/.51)+2.86*ease((t-4.02)/.68);
  return {x,y:by,cx,cy:height*.5,yaw,pace,hold:grip,
    ball:{r,angle:.15+(x-start)/r,end:1-2*ease((t-2.27)/.26)+2*ease((t-2.94)/.41),
    slide:push>0&&push<1?.42*push:-.28*Math.sin(bounce*Math.PI),contact:1-ease((t-2.08)/.21)}};
}
