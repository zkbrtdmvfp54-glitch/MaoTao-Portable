'use strict';
/*MIT License

Copyright (c) 2026 0xlau and Cat Cursor contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
const K1=(()=>{
// Motion lives in CSS pixels and monotonic seconds. The OS owns the hit point.
// A replay, the interactive fitting card and the floating window share this clock.
const pi=Math.PI, tau=pi*2;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const lerp=(a,b,t)=>a+(b-a)*t;
const ease=t=>clamp(t)**2*(3-2*clamp(t));
const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-dt*k));
const arc=x=>Math.atan2(Math.sin(x),Math.cos(x));
const moves={
  idle:['站立',4],walk:['散步',.72],run:['小跑',.44],sit:['坐下',4],busy:['等候',3.2],
  down:['趴下',2.1],sleep:['打盹',3.6],wake:['睡醒',2.8],left:['左爪',.42],right:['右爪',.42],
  both:['双爪',.52],dizzy:['转晕',3.6],purr:['蹭蹭',2.6],stretch:['伸懒腰',2.8],meow:['喵呜',1.1],roll:['翻滚',.83],
  yarn:['扑线球',1.5]
};
const once=new Set(['left','right','both','meow','roll','purr','stretch','wake','dizzy','down']);
const inOut=(t,a,b,c,d)=>ease((t-a)/(b-a))*(1-ease((t-c)/(d-c)));
class KittenMotion {
  constructor({reduced=false,stationary=false}={}) {
    this.stationary=stationary;
    this.reduced=reduced;
    this.t=0;this.last=0;this.since=0;this.mode=stationary?'sit':'idle';
    this.yaw=0;this.facing=0;this.head=0;this.tail=0;this.turn=0;
    this.lagX=this.lagY=this.distance=this.speed=this.pace=this.phase=0;
    this.mx=0;this.my=0;
    this.held=0;this.heart=-8;this.volume=-8;
    this.lock=-1;this.end=-1;this.focused=false;this.sleep=0;this.stand=stationary?0:1;
    this.start=0;this.wheelSign=1;this.busy=false;this.safety=0;this.sway=0;
    this.kick=0;this.idling=0;this.fall=0;this.off=0;this.vx=0;this.vy=0;
  }
  use(id,hold=false) {
    if(!Object.hasOwn(moves,id))return;
    this.rollStart=0;this.nextTuck=0;this.queuedRoll=0;
    this.mode=id;this.since=this.t;this.end=this.t+moves[id][1];
    this.lock=hold?Infinity:this.end;
  }
  clear(){
    this.held=0;this.lock=-1;this.busy=false;
    this.kick=0;this.turn=0;this.safety=0;this.heart=-8;this.queuedRoll=0;
    this.lagX=this.lagY=this.speed=this.distance=this.vx=this.vy=0;
    this.last=this.t;this.focused=false;this.mx=this.my=0;this.dragging=false;
  }
  // Direction and distance, never absolute screen positions.
  move(x,y,elapsed=1/60) {
    if(!Number.isFinite(x+y))return;
    let d=Math.hypot(x,y);
    if(d<.25)return;
    if(this.sleep>.42&&this.mode!=='wake'&&this.mode!=='dizzy')this.use('wake');
    if(this.mode==='wake'&&this.t-this.since>.38&&d>2)this.lock=-1;
    const speed=Math.min(2800,d/clamp(elapsed,.008,.1));
    if(this.mode==='sleep'||this.mode==='down')this.use('wake');
    const u=x/d,v=y/d;
    this.last=this.t;this.distance+=d;
    this.speed=Math.max(speed,.52*this.speed);
    this.lagX-=x;this.lagY-=y;
    if(this.held)this.drag=(this.drag||0)+d;
    const next=Math.atan2(x,y);
    // A stream of sub-pixel deltas must not cause a head snap.
    const weight=clamp(d/4.25,.22,1);
    this.facing=arc(this.facing+arc(next-this.facing)*weight);
    this.mx=u;this.my=v;this.focused=true;
  }
  // Pet-selection cards use a local tracking target without displacing the card.
  aim(x,y) {
    this.mx=clamp(x,-1,1);this.my=clamp(y,-1,1);this.focused=true;
    this.facing=this.mx*1.48;
    this.last=this.t;
    if(this.sleep>.45&&this.mode!=='wake')this.use('wake');
  }
  leave(){this.focused=false;this.mx=this.my=this.facing=0;this.held=0;this.last=this.t}
  press(button=0){
    this.held|=button===0?1:button===2?2:4;
    this.start=this.last=this.heart=this.t;this.drag=0;
    this.use(this.held===1?'left':this.held===2?'right':'both');
    this.kick=1;
  }
  release(button=0){
    this.held&=~(button===0?1:button===2?2:4);
    if(this.mode==='yarn'&&!this.held){this.kick=.68;this.lock=-1;this.last=this.t}
    else if(!this.held&&['left','right','both'].includes(this.mode)){
      const period=moves[this.mode][1];
      this.since=Math.max(this.since,this.t-period*.59);
      this.lock=this.since+period;
    }
  }
  wheel(dir=1){
    this.last=this.t;
    if(this.reduced)return;
    if(this.mode==='roll'&&this.t-this.since<moves.roll[1]){
      // A stream of deltas means keep rolling, not stand up between ticks.
      if(!this.queuedRoll)this.nextTuck=1-ease(((this.t-this.since)/moves.roll[1]-.875)/.125);
      this.queuedRoll=dir<0?-1:1;
      return;
    }
    this.wheelSign=dir<0?-1:1;this.use('roll');
  }
  sound(){this.last=this.volume=this.t;this.use('meow')}
  step(seconds,size=72) {
    const dt=clamp(Number.isFinite(seconds)?seconds:0,0,.08);
    this.t+=dt;
    if(this.held&&this.t-this.start>22){this.held=0;this.dragging=false}
    const now=this.t,rest=now-this.last;
    if(this.held&&!this.dragging&&['left','right','both'].includes(this.mode))this.lock=Math.max(this.lock,now+.03);
    if((this.held&1)&&this.dragging){
      if(this.mode!=='yarn')this.use('yarn');
      this.lock=now+.075;
    }
    if(rest>.035)this.speed*=Math.exp(-dt*18);
    if(rest>.12)this.focused=false;
    if(rest>.41&&!this.stationary){this.mx=damp(this.mx,0,5,dt);this.my=damp(this.my,0,5,dt)}
    if(this.mode==='roll'&&now>=this.end&&this.queuedRoll){
      const tuck=this.nextTuck,carry=now-this.end;
      this.wheelSign=this.queuedRoll;
      this.use('roll');
      this.since-=carry;this.end-=carry;this.lock=this.end;this.rollStart=tuck;
    }
    let name=this.mode;
    const running=name==='run'?410:600;
    if(now>=this.lock){
      name=this.busy?'busy':this.held?'sit':
        !this.stationary&&rest<.145&&this.speed>15?(this.speed>=running?'run':'walk'):
        rest>14.1?'sleep':rest>12?'down':rest>8.8&&rest<11.6?'stretch':
        this.stationary||rest>1.85?'sit':'idle';
      if(name!==this.mode){this.mode=name;this.since=now}
    }
    const elapsed=now-this.since,period=moves[name][1];
    let t=once.has(name)?clamp(elapsed/period):elapsed/period%1;
    if(this.held&&!this.dragging&&['left','right','both'].includes(name))t=Math.min(.59,t);
    const run=name==='run',travel=run||name==='walk';
    const targetPace=run?1.20:travel?clamp(.53+this.speed/1450,.62,.97):0;
    this.pace=damp(this.pace,targetPace,travel?14:18,dt);
    this.phase=(this.phase+dt*tau*(run?2.27:1.39)*clamp(.7+this.pace*.35,.73,1.12))%tau;
    const upright=travel||name==='idle'||name==='stretch'||name==='yarn'||name==='dizzy'||['both','left','right'].includes(name);
    this.stand=damp(this.stand,upright?1:0,travel?13:5.8,dt);
    const lying=name==='sleep'?1:name==='down'?ease(t*1.32):name==='wake'?1-ease(t*3.1):0;
    this.sleep=damp(this.sleep,lying,10,dt);
    const quiet=this.reduced;
    const observe=['left','right','both','dizzy','busy','meow','sleep','down','purr'].includes(name);
    const turnTarget=observe?0:rest>1.38&&!this.stationary?.12*Math.sin(this.t*.7):this.facing;
    const shortest=arc(turnTarget-this.yaw);
    // Fold a sudden about-turn toward the viewer so the head leads the hips.
    const around=Math.abs(shortest)>2.65&&Math.abs(this.yaw)>1.04?Math.sign(-this.yaw)*Math.abs(shortest):shortest;
    const before=this.yaw;
    this.yaw=arc(before+clamp(around*(1-Math.exp(-dt*(travel?12:8))),-dt*10,dt*10));
    this.turn=damp(this.turn,clamp(arc(this.yaw-before)/Math.max(.001,dt)*.125,-1,1),8,dt);
    this.head=damp(this.head,clamp(arc(turnTarget-this.yaw),-.77,.77),21,dt);
    this.tail=damp(this.tail,this.turn,4.6,dt);
    // A nearly rear-facing gait keeps the previous side of the tail. Without
    // hysteresis, a 1px sideways jitter makes it flip across the whole back.
    const lateral=Math.sin(this.yaw);
    if(Math.abs(lateral)>.22||!this.fanTarget)this.fanTarget=lateral<=0?-1:1;
    this.fan=damp(this.fan??this.fanTarget,this.fanTarget,10,dt);
    const radius=Math.max(32,size);
    let lx=-.35*radius*Math.sin(this.yaw),ly=-.36*radius-.086*radius*Math.cos(this.yaw);
    if(rest>1.28&&!travel){lx-=.24*radius*ease((rest-1.28)/.75)}
    if(this.stationary||this.lock===Infinity)lx=ly=0;
    this.lagX=damp(this.lagX,lx,travel?19:13,dt);
    this.lagY=damp(this.lagY,ly,travel?19:13,dt);
    const norm=Math.max(1,Math.hypot(this.lagX,this.lagY)/(1.06*radius));
    this.lagX/=norm;this.lagY/=norm;
    const stretch=name==='stretch'?inOut(t,.03,.32,.73,1):name==='wake'?inOut(t,.19,.47,.77,1):0;
    const swat=name==='left'||name==='right'||name==='both';
    const hit=swat?inOut(t,.012,.31,.47,.97):0;
    this.kick*=Math.exp(-dt*11);
    const purr=name==='purr'?inOut(t,.01,.28,.81,1):0;
    const dizzy=name==='dizzy'?inOut(t,quiet?0:.26,quiet?.05:.378,.845,.969):0;
    const spin=name==='dizzy'?ease(t/.401)*tau*2:name==='purr'?ease((t-.26)/.6)*tau:0;
    const roll=quiet?0:name==='roll'?this.wheelSign*ease((t-.091)/.811)*tau:0;
    const tuck=quiet||name!=='roll'?0:lerp(this.rollStart||0,1,ease(t/.115))*
      (this.queuedRoll?this.nextTuck:1-ease((t-.875)/.125));
    const turn=arc(this.yaw+(quiet?0:spin));
    const eyelid=this.sleep>.64||purr>.2||stretch>.68||now-this.heart<.32&&this.stationary;
    const blink=now%4.63;
    return {name,t,time:now,x:this.lagX,y:this.lagY,yaw:turn,turn:this.turn,head:this.head,tail:this.tail,fan:this.fan,
      phase:this.phase,pace:this.pace,run,stand:this.stand,lie:this.sleep,stretch,roll,tuck,purr,dizzy,
      toyPull:name==='yarn'?ease(elapsed*8):0,
      blink:eyelid?1:inOut(blink,1.65,1.73,1.755,1.86),
      gx:this.mx,gy:this.my,swatL:name==='right'?0:hit,swatR:name==='left'?0:hit,
      meow:name==='meow'?inOut(t,0,.19,.62,.95):0,
      heart:now-this.heart,kick:this.kick,reduced:quiet};
  }
}

return {clamp,lerp,ease,moves,inOut,KittenMotion};})();