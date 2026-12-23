/* Fixed-step simulation. No DOM, renderer, profile or system input dependency. */
(function(host) {
'use strict';
const bankAngle=43*Math.PI/180;
const knobs={dt:1/120,metre:32,speed:405,topSpeed:659,speedRamp:29000,
  rise:815,gravity:2040,drop:2650,second:748,cap:298,buffer:.105,
  bankIn:37,bankOut:32,brake:4200,charge:24,boostSeconds:3.25,boostGain:1.37,
  guard:1.72,playerX:264,road:583,front:47,back:41,top:170,banked:141,
  section:300,first:4.38,magnetSeconds:6,magnetReach:430,
  skyFirst:500,skyEvery:2000,skySeconds:8,warningSeconds:2.12};
const courses=['面包街','蜜桃港','灯塔湾'];
const obstacles={
  cone:{w:68,h:75,hitW:39,hitH:61},
  boxes:{w:98,h:192,hitW:80,hitH:177},
  banner:{w:162,h:99,hitW:146,hitH:80,base:153},
  slime:{w:91,h:79,hitW:69,hitH:67},
  wing:{w:106,h:76,hitW:75,hitH:70,base:155},
  rocket:{w:119,h:54,hitW:85,hitH:83,track:61}
};
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const tutorial=['cone','banner','boxes','slime','wing','rocket'];
const sequences=[
 ['cone','wing','rocket','boxes'],['boxes','slime','banner','wing'],
 ['wing','cone','slime','boxes'],['slime','boxes','rocket','cone'],
 ['cone','slime','wing','boxes'],['banner','boxes','slime','rocket']
];
class Ride {
 constructor(settings={},emit=()=>{}){
    this.k={...knobs,...settings};this.emit=emit;
    this.start();
 }
 start(seed=184){
    Object.assign(this,{time:0,dist:0,y:0,vy:0,air:0,bank:0,bankRate:0,bankHeld:false,queue:0,secondQueued:false,lock:0,hit:0,energy:0,boost:0,
      magnet:0,shield:false,sky:0,skyPaws:0,visits:0,nextSky:this.k.skyFirst,
      speed:this.k.speed,lives:3,coins:0,streak:0,chain:0,segment:0,recordChain:0,
      result:false,points:0,rollback:0,rng:seed,list:[],n:0,pattern:[],next:this.k.speed*this.k.first,seen:0,stepCount:0});
    for(let j=0;j<4;j++)this.coin(404+82*j,74);
    this.item(1030,92,'magnet');
    this.populate();
 }
 random(){return ((this.rng=(Math.imul(1664525,this.rng)+1013904223)>>>0)/4294967296)}
 get metres(){return Math.floor(this.dist/this.k.metre)}
 get score(){return this.metres+this.points}
 get area(){return this.sky>0?'云上奖励关':courses[this.segment%courses.length]}
 get lap(){return 1+Math.floor(this.segment/courses.length)}
 baseSpeed(d){return this.k.speed+(this.k.topSpeed-this.k.speed)*(1-Math.exp(-Math.max(0,d-5000)/this.k.speedRamp))}
 coin(x,y){this.list.push({x,y,type:'paw',collected:false})}
 item(x,y,kind){this.list.push({x,y,type:'item',kind,collected:false})}
 // An obstacle's x is the road distance at which it meets the player.
 // The rocket traverses the very same line in the renderer and collision code.
 offset(o){return (o.x-this.dist)*(o.factor||1)}
 populate(){
   if(this.sky>0)return;
   const k=this.k;
   while(this.next-this.dist<2210){
     const i=this.n++,x=this.next,v=this.baseSpeed(x),difficulty=clamp((this.metres-120)/1300,0,1);
     if(i>=tutorial.length&&!this.pattern.length)this.pattern=[...sequences[Math.floor(this.random()*sequences.length)]];
     const type=tutorial[i]||this.pattern.shift();
     const o={type,x,i,passed:false,broken:false,damaged:false,tip:false,...obstacles[type]};
     if(type==='wing')o.factor=1.24;
     if(type==='rocket'){o.factor=1+610/v;o.launched=false}
     this.list.push(o);
     if(o.base){
       for(let j=-2;j<=2;j++)this.coin(x+j*78,57);
     }else{
       const high=type==='boxes',n=high?4:3;
       const pitch=Math.max(67,v*(high?.125:.135));
       for(let j=-n;j<=n;j++){
         if(i===2&&Math.abs(j)<2){
           if(j===0)this.item(x,324,'speed');
         }else this.coin(x+j*pitch,Math.round(68+(high?257:158)*(1-(j/n)**2)));
       }
     }
     let gap=[3.64,3.67,3.36,2.91,3.16,2.93][i]??(2.5-.83*difficulty+this.random()*.45);
     if(this.pattern[0]==='rocket')gap=Math.max(2.56,gap);
     this.next+=v*(gap+(i>2&&type==='boxes'?.24:0));
     const mid=(this.next+x)/2;
     if(i===0)this.item(mid,87,'shield');
     else if(i===3)this.item(x+v,91,'magnet');
     else if(i===4)this.item(x+.87*v,87,'shield');
     else if(i>=5&&i%2===1)this.item(mid,89,['speed','magnet','shield'][((i-5)/2)%3]);
     else if(i!==1&&(i<3||gap>2.67))for(const dx of [-87,0,87])this.coin(mid+dx,74);
   }
 }
 accelerate(){
    this.energy=0;
    this.boost=this.k.boostSeconds;
    this.emit('boost',{});
 }
 equip(o){
    if(o.collected)return;
    o.collected=true;
    const spare=o.kind==='shield'&&this.shield;
    if(o.kind==='magnet')this.magnet=this.k.magnetSeconds;
    if(o.kind==='shield'){this.shield=true;if(spare)this.points+=50}
    if(o.kind==='speed')this.accelerate();
    this.emit('item',{kind:o.kind,spare,x:this.offset(o),y:o.y});
 }
 ascend(){
    // Replace the road atomically, preserving unfinished tutorial encounters.
    const pending=this.list.find(o=>o.i!=null&&!o.passed&&!o.broken&&o.x>this.dist);
    if(pending)this.n=pending.i;
    this.pattern=[];this.list=[];
    this.visits++;this.skyPaws=0;this.sky=this.k.skySeconds;
    const gate=this.nextSky;
    this.nextSky+=this.k.skyEvery;
    // Timed rows follow the current pace. Fly high for a second arc of paws.
    const v=this.baseSpeed(this.dist),k=this.k;
    for(let j=0;j<35;j++){
       const eta=(.85+j*.19)*k.skySeconds/8;
       const x=this.dist+v*(eta+(k.boostGain-1)*Math.min(this.boost,eta));
       this.coin(x,74+Math.round(19*Math.sin(j*.62)));
       const at=j%11;
       if(at>=3&&at<=9)this.coin(x,Math.round(195+116*Math.sin(Math.PI*(at-3)/6)));
    }
    this.emit('sky',{gate});
 }
 descend(){
    this.list=[];this.sky=0;
    // No repeated reward from a score overshoot. Give a full clear runway
    // after the cloud layer parts, even at maximum road speed.
    if(this.score>=this.nextSky)this.nextSky=this.score+this.k.skyEvery;
    this.next=this.dist+this.baseSpeed(this.dist)*2.85;
    for(let i=0;i<4;i++)this.coin(this.dist+430+i*84,73);
    this.emit('return',{paws:this.skyPaws,points:this.skyPaws*20});
 }
 jump(){
   if(this.result||this.bankHeld)return false;
   if(this.air===1&&this.lock>0){this.secondQueued=true;return true}
   if(this.air===2||this.lock>0){
     // Presses just before landing are carried over. Key repeat is filtered by the view.
     if(this.vy<0&&this.y<Math.abs(this.vy)*this.k.buffer+12)this.queue=this.k.buffer;
     return false;
   }
   this.queue=0;this.air+=1;
   this.vy=this.air===1?this.k.rise:this.k.second;this.lock=.068;
   this.emit('jump',{stage:this.air,y:this.y});return true;
 }
 setBank(value){
   if(this.result)return;
   if(value&&!this.bankHeld){
     this.queue=0;this.secondQueued=false;
     this.vy=Math.min(this.vy,0);
     if(!this.air)this.emit('bank',{});
   }
   this.bankHeld=!!value;
 }
 get height(){
   // Interpolate the helmet envelope by projected height, not key state.
   const lowered=(1-Math.cos(this.bank*bankAngle))/(1-Math.cos(bankAngle));
   return this.k.top-(this.k.top-this.k.banked)*lowered;
 }
 steer(){
   // Complete a successful pass if the key is released beyond the middle.
   // Letting go on approach, or staying upright, cannot auto-clear a sign.
   let hold=false;
   if(!this.bankHeld&&!this.air&&this.bank>.5)for(const o of this.list){
     const dx=this.offset(o);
     if(o.base&&this.height<=o.base&&!o.damaged&&!o.broken&&!o.free&&dx<=0&&dx>=-o.w/2-20){hold=true;break}
   }
   const target=!this.air&&(this.bankHeld||hold)?1:0; // Air input only brakes the jump.
   if(!target&&!this.bank&&!this.bankRate)return;
   // Closed form of a critically damped steering spring. Reversing input
   // midway keeps angular velocity continuous; no pop on key up.
   const k=this.k,w=target?k.bankIn:k.bankOut,e=Math.exp(-w*k.dt);
   const d=this.bank-target,a=this.bankRate+w*d;
   this.bank=clamp(target+(d+a*k.dt)*e,0,1);
   this.bankRate=(this.bankRate-w*a*k.dt)*e;
   if(Math.abs(target-this.bank)<.00035&&Math.abs(this.bankRate)<.012){
      this.bank=target;this.bankRate=0;
   }
 }
 contact(o,dx){
   const k=this.k;
   if(o.type==='rocket'&&!o.launched)return false;
   if(o.base){
      // Turning toward the viewer moves the helmet behind the front axle.
      const rear=18+26*this.bank,front=20-40*this.bank*this.bank;
      if(dx < -o.hitW/2-rear || dx > o.hitW/2+front)return false;
      return this.y+this.height>o.base&&this.y<o.base+o.hitH;
   }
   const edge=o.type==='cone'?o.hitW*.5*Math.max(.27,1-this.y/o.hitH):o.hitW*.5;
   return dx>=-k.back-edge&&dx<=k.front+edge&&this.y<o.hitH;
 }
 pawPosition(o){
   const u=o.pull||0,f=u*u*(3-2*u);
   return {x:this.offset(o)*(1-f),y:o.y+(this.y+86-o.y)*f+45*Math.sin(Math.PI*u)};
 }
 collect(o,dx){
   if(o.collected)return;
   const inReach=Math.abs(dx)<51&&o.y>=this.y-14&&o.y<=this.y+this.height;
   if(o.type==='item'){
      if(inReach)this.equip(o);
      return;
   }
   if(!o.pull&&this.magnet>0&&dx>=-40&&dx<=this.k.magnetReach){
      o.pullRate=1/clamp((dx+50)/(this.speed+170),.1,.46);
   }
   if(o.pullRate){
      // Finish the flight even if the magnet runs out on the way.
      o.pull=Math.min(1,(o.pull||0)+o.pullRate*this.k.dt);
      if(o.pull>=1)this.catch(o);
   }else if(inReach||(this.boost>0&&dx>=-38&&dx<105))this.catch(o);
 }
 catch(o){
   const k=this.k;
   this.coins++;this.streak++;this.points+=this.sky>0||this.boost>0?20:10;o.collected=true;
   this.emit('coin',{...this.pawPosition(o),count:this.streak});
   if(this.sky>0)this.skyPaws++;
   else if(this.boost<=0){
     this.energy++;
     if(this.energy>=k.charge){
       this.accelerate();
     }
   }
 }
 tick(){
   if(this.result)return;
   const k=this.k,dt=k.dt;this.time+=dt;this.stepCount++;
   for(const field of ['hit','lock','queue','rollback','magnet'])this[field]=Math.max(0,this[field]-dt);
   if(this.secondQueued&&this.lock<=0){this.secondQueued=false;this.jump()}
   if(this.boost>0){
     this.boost=Math.max(0,this.boost-dt);
     if(this.boost===0){
       // Do not reveal a solid obstacle with insufficient warning on boost exit.
       for(const o of this.list)if(obstacles[o.type]&&!o.passed&&o.x-this.dist<.9*this.speed)o.free=true;
       this.emit('coast',{});
     }
   }
   const rate=(this.boost>0?k.boostGain:1)*(1-.52*Math.pow(this.rollback/.45,2));
   this.speed+=(this.baseSpeed(this.dist)*rate-this.speed)*(1-Math.exp(-dt*10));
   this.dist+=this.speed*dt;
   if(this.air){
     const g=this.bankHeld?k.brake:this.vy>0?k.gravity:k.drop;
     this.y+=this.vy*dt-g*.5*dt*dt;
     this.vy-=g*dt;
     if(this.y>=k.cap){this.y=k.cap;this.vy=Math.min(0,this.vy)}
     if(this.y<=0){
       this.emit('land',{speed:-this.vy});this.y=0;this.vy=0;this.air=0;
       if(this.bankHeld)this.emit('bank',{});
       else if(this.queue)this.jump();
     }
   }
   this.steer();
   const seg=Math.floor(this.metres/k.section);
   if(seg!==this.segment){this.segment=seg;if(!this.sky)this.emit('area',{name:this.area,lap:this.lap})}
   this.populate();
   for(const o of this.list){
     const dx=this.offset(o);
     if(o.type==='paw'||o.type==='item'){
       this.collect(o,dx);
       continue;
     }
     if(o.passed||o.broken)continue;
     if(o.type==='rocket'){
       if(o.warnedAt==null&&o.x-this.dist<=this.speed*k.warningSeconds){
         o.warnedAt=this.time;this.emit('warning',{});
       }
       if(!o.launched&&o.warnedAt!=null&&dx<=1280-k.playerX+o.w*.5){
         // A dash may have shortened the allotted warning. Do not create a
         // late live rocket when the player has not seen the red line yet.
         if(this.time-o.warnedAt<.5)o.free=true;
         o.launched=true;this.emit('launch',{});
       }
     }
     if(o.x-this.dist<=this.speed*1.32&&!o.tip){
       o.tip=true;if(this.boost<=0&&!o.free&&o.i<tutorial.length)this.emit('teach',{type:o.type});
     }
     if(this.contact(o,dx)&&!o.damaged){
       if(this.boost>0||o.free){
         o.broken=true;this.points+=50;this.emit('burst',{type:o.type,x:dx,y:o.base||0});continue;
       }
       if(this.hit<=0&&this.shield){
         this.shield=false;o.broken=true;this.emit('block',{type:o.type,x:dx,y:o.base||0});
         continue;
       }
       if(this.hit<=0){
         this.lives--;this.streak=this.chain=0;this.hit=k.guard;this.rollback=.45;o.damaged=true;
         this.emit('hit',{lives:this.lives,type:o.type,x:dx,y:o.base||0});
         if(this.lives<=0){this.result=true;this.emit('end',{score:this.score,metres:this.metres});break}
       }
     }
     if(dx<-(o.w/2+64)){
       o.passed=true;this.seen++;
       if(!o.damaged){
         ++this.chain;this.recordChain=Math.max(this.recordChain,this.chain);
         this.points+=25*Math.min(4,this.chain);
         this.emit('clear',{count:this.chain,type:o.type});
       }
     }
   }
   this.list=this.list.filter(o=>(o.pull||this.offset(o)>-485)&&!o.collected);
   if(this.result)return;
   if(this.sky>0){
      this.sky=Math.max(0,this.sky-dt);
      if(this.sky<1e-8)this.descend();
   }else if(this.score>=this.nextSky)this.ascend();
 }
}
const api={Ride,knobs,bankAngle,obstacles,courses,clamp};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else host.CoastDrive=api;
})(globalThis);
