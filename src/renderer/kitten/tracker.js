import {KittenMotion,clamp} from './motion.js';
import {Yarn} from './yarn.js';
import {PointerTurns} from './gestures.js';
import {ToyContact,inReach} from './chase.js';
import {DragGestureState,CatFollower} from './siamese/input.js';

// Mouse buttons are latched across native polling ticks. A brief press/release
// can be delivered together and still produces one complete gesture.
export class Tracker {
  constructor(reduced=false){
    this.motion=new KittenMotion({reduced});
    this.reset();
  }
  reset(){
    this.motion.clear();this.turns=new PointerTurns();this.follow=new CatFollower();this.touch=new DragGestureState();
    this.toy=new Yarn();this.chase=null;this.yard=false;this.returning=false;this.nearSide=0;this.dragStarted=false;this.size=48;
    this.mouse={x:0,y:0};this.lastButtons=0;this.time=0;
    this.room=[316,316,316,316];this.ax=0;this.ay=0;
    this.follow.advance(this.mouse,0);this.mx=this.my=0;
  }
  enter(catX,catY,toyX,toyY,size){
    this.ax=catX;this.ay=catY;this.yard=true;this.size=size;
    this.toy.place(toyX,toyY,size);
    this.motion.yaw=this.motion.facing=0;this.motion.stand=0;
  }
  leave(cancel=false){
    this.turns.reset();
    if(cancel&&this.chase){
      this.chase=null;this.returning=true;this.motion.lock=-1;this.motion.dragging=false;
    }
    this.sample({down:0});
  }
  sample({dx=0,dy=0,taps=0,down=0,wheel=0,busy=false,room,reset=false}){
    if(reset)this.reset();
    const m=this.motion;
    if(down||taps||wheel||this.lastButtons||this.chase||m.t<m.safety){
      if(this.turns.last>=0)this.turns.reset();
    }else{
      const action=this.turns.sample(dx,dy,this.time);
      if(action==='dizzy'){
        m.use('dizzy');m.safety=m.t+4;
      }else if(action==='purr'&&!m.reduced&&m.mode!=='purr')m.use('purr');
    }
    if(Number.isFinite(dx+dy)){
      if(this.yard||this.chase||this.returning){this.ax-=dx;this.ay-=dy}
      this.toy.move(dx,dy);this.mouse.x+=dx;this.mouse.y+=dy;
      if(Math.hypot(dx,dy)>2700){
        // Teleport between widely separated monitors without a screen-wide flight.
        this.follow.advance(this.mouse,this.time,2500,true);this.toy.clear();
        this.mx=this.mouse.x;this.my=this.mouse.y;
        this.chase=null;this.returning=false;this.ax=this.ay=0;
      }
    }
    if(room?.length===4)this.room=room;
    this.motion.busy=busy;
    const pressed=taps|(down&~this.lastButtons);
    // A miss is final for this press, even if the cat subsequently catches
    // up with the pointer or a held button crosses the yarn.
    if(pressed&1){
      const side=this.toy.hit()&&inReach(this,this.size);
      if(side&&!this.chase)this.chase=new ToyContact(this,side);
      this.dragStarted=!!this.toy.ball;
    }
    if(!(down&1))this.dragStarted=false;
    if(this.chase&&(wheel||(pressed&6))){
      this.chase=null;this.returning=true;this.motion.lock=-1;
    }
    for(const [bit,n] of [[1,0],[2,2],[4,1]]){
      if(bit===1&&this.chase)continue;
      if(pressed&bit)this.motion.press(n);
      if(!(down&bit)&&((this.lastButtons|pressed)&bit))this.motion.release(n);
    }
    this.lastButtons=down;
    if(wheel)this.motion.wheel(-wheel);
    this.touch.sample(this.mouse,!!(down&1),this.time);
  }
  advance(seconds,{cursorSize=48,cursorGap=15,cursorFollowSpeed=2000,keepYarn=false,yardSize}={}){
    const dt=clamp(seconds,.001,.08),m=this.motion;
    this.time+=dt;
    const size=keepYarn&&Number.isFinite(yardSize)?clamp(yardSize,32,310):clamp(cursorSize,32,96);
    const drag=this.touch.sample(this.mouse,!!(this.lastButtons&1),this.time);
    this.size=size;
    // On the floating OS pointer there is no permanent play area. A fresh
    // native drag can produce a toy at a nearby paw, never summon a distant one.
    if(drag&&!this.dragStarted&&!this.yard&&!keepYarn&&!this.chase&&!this.toy.ball){
      this.dragStarted=true;
      const dir=this.ax>0?-1:1;
      const x=this.ax+dir*size*.466,y=this.ay+size*.318;
      if(Math.hypot(x,y)<size*.79){
        this.toy.place(x,y,size);
        this.chase=new ToyContact(this,dir);
      }
    }
    if(this.chase){
      const pose=this.chase.tick(this,dt,size,cursorFollowSpeed,keepYarn);
      if(pose)return pose;
    }
    m.dragging=false;
    const pos=this.follow.advance(this.mouse,this.time,cursorFollowSpeed);
    const dx=pos.x-this.mx,dy=pos.y-this.my;
    this.mx=pos.x;this.my=pos.y;
    if((dx||dy)&&!this.yard)m.move(dx,dy,dt);
    const gap=clamp(cursorGap,0,60);
    const ball=this.toy.step(dt,this.room,size,keepYarn,this.yard);
    const [left,above,right,below]=this.room;
    const margin=size*.587;
    let x=this.mx-this.mouse.x,y=this.my-this.mouse.y;
    if(m.held)y=-size*.364;
    else y-=gap;
    // Leave space for the mouse to select the ball without the face
    // covering it. Mere hovering does not move the ball.
    if(keepYarn&&ball){
      const d=Math.hypot(ball.x,ball.y);
      const catDistance=Math.hypot(ball.x-this.ax,ball.y-this.ay);
      const near=clamp((size*.91-d)/(size*.64))*clamp((size*1.22-catDistance)/(size*.30));
      const sign=ball.x+left<size*1.2?-1:ball.x+size*1.2>right?1:
        d<size*.64?(this.nearSide||Math.sign(ball.x-this.ax)||1):Math.sign(ball.x-this.ax)||1;
      this.nearSide=near?sign:0;
      x+=near*(ball.x-sign*size*.633-x);
      y+=near*(ball.y-size*.32-y);
    }
    // Fit against the screen first, then the transparent overlay. Never move
    // the system pointer, even if the kitty switches sides at a corner.
    const room=keepYarn?Infinity:154-margin;
    const keep=(n,lo,hi)=>clamp(n,Math.max(-room,margin-lo),Math.min(room,hi-margin));
    if(!this.nearSide&&above<margin+size*.49+gap&&below>size*1.35){
      const p=clamp(1-(above-margin)/(size*.49+gap));
      x+=(left>right?-1:1)*p*margin;y+=p*(size*.59+gap);
    }
    const approach=this.yard||this.returning;
    if(approach){
      const ux=keep(x,left,right)-this.ax,uy=keep(y,above,below)-this.ay;
      const d=Math.hypot(ux,uy);
      const speed=Math.min(cursorFollowSpeed,clamp(size*5.4+204,340,1080));
      const k=Math.min(1-Math.exp(-dt*17),dt*speed/Math.max(.01,d));
      const runX=ux*k,runY=uy*k;
      if(d>1){
        m.move(runX,runY,dt);
        if(Math.hypot(runX,runY)>.25)m.speed=Math.hypot(runX,runY)/dt;
      }
      this.ax+=runX;this.ay+=runY;
      if(this.returning&&d<2)this.returning=false;
      if(this.nearSide&&d<size*.35)m.facing=this.nearSide*1.35;
    }
    const state=m.step(dt,size);
    if(!approach){
      const k=1-Math.exp(-dt*28);
      this.ax=keep(this.ax+(state.x+x-this.ax)*k,left,right);
      this.ay=keep(this.ay+(state.y+y-this.ay)*k,above,below);
    }
    return {...state,x:this.ax,y:this.ay,size,ball,canTouch:this.toy.hit()&&!!inReach(this,size)};
  }
}
