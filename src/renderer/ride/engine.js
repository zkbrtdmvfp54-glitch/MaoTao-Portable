/* Fixed-step simulation. No DOM, renderer, profile or system input dependency. */
(function(host) {
'use strict';
const bankAngle=43*Math.PI/180;
const knobs={dt:1/120,metre:32,speed:405,topSpeed:3045,speedRamp:41400,
  rise:815,gravity:2040,drop:2650,second:748,cap:298,buffer:.105,
  bankIn:37,bankOut:32,brake:4660,charge:24,boostSeconds:3.25,boostGain:1.37,
  guard:1.72,playerX:264,road:583,front:47,back:41,top:170,banked:141,
  section:300,first:4.38,magnetSeconds:6,magnetReach:430,
  skyFirst:500,skyEvery:2000,skySeconds:8,warningSeconds:2.12};
// Three stops make a lap. Each six-stop ticket visits the coast and five
// different districts exactly once. Scene selection never consumes hazard RNG.
const courses=['面包街','蜜桃港','灯塔湾','云樱町','焦糖丘','萤火林','雪松谷','星轨城'];
function routeFor(seed){
  let state=(seed^0xa3720f91)>>>0;
  const pull=limit=>{
    state=(Math.imul(state,1664525)+1013904223)>>>0;
    state^=state>>>15;state=Math.imul(state,0x2c1b3c6d);
    state^=state>>>12;
    return Math.floor((state>>>0)*limit/4294967296);
  };
  const ticket=[pull(3),3,4,5,6,7];
  for(let j=ticket.length-1;j>0;j--){
    const k=pull(j+1);[ticket[k],ticket[j]]=[ticket[j],ticket[k]];
  }
  return ticket;
}
// Keep the jump, double jump and bank silhouettes unambiguous. Every family
// fits the same measured collision envelope even when its feet or wings move.
const critters={
  mochi:['slime','蜜柑团',1.06], taffy:['slime','弹簧糖',1.12], acorn:['slime','栗子球',1.19],
  puff:['wing','云朵雀',1.11],lantern:['wing','灯笼灵',1.2],bat:['wing','星翼蝠',1.29],
  stack:['boxes','双层雪团',1], dolls:['boxes','布丁塔',1.085],
  bolt:['slime','发条兽',1.36], comet:['wing','彗星团',1.39]
};
const families={slime:['mochi','taffy','acorn','bolt'],wing:['puff','lantern','bat','comet'],boxes:['stack','dolls']};
const favourites=['mochi','taffy','puff','lantern','dolls','acorn','stack','comet'];
const rushes=[
  ['slime','wing','boxes','slime','rocket'],['wing','slime','wing','boxes','banner'],
  ['boxes','wing','slime','rocket','wing'],['rocket','slime','boxes','wing','cone'],
  ['slime','slime','wing','banner','boxes'],['wing','boxes','slime','wing','rocket']
];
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
// A trap is scheduled by a phrase, but still belongs to a familiar control
// family. Width, height and motion are shared between art and collision.
const traps={
 roller:{type:'slime',label:'糖霜滚轮',at:260,w:90,h:89,hitW:66,hitH:79,factor:1.16},
 spring:{type:'slime',label:'弹簧刺球',at:390,w:111,h:117,hitW:67,hitH:92,factor:1},
 gate:{type:'banner',label:'糖果落闸',at:545,w:178,h:91,hitW:157,hitH:78,base:152,factor:1},
 amp:{type:'boxes',label:'节拍音箱',at:790,w:99,h:190,hitW:79,hitH:178,factor:1},
 twins:{type:'slime',label:'双滚轮',at:1180,w:182,h:89,hitW:161,hitH:76,factor:1.22}
};
const phrases=[
 ['roller','banner','slime','cone'],['slime','roller','wing','boxes'],
 ['spring','roller','boxes','wing'],['wing','spring','rocket','slime'],
 ['gate','boxes','spring','wing','slime'],['slime','gate','roller','wing','rocket'],
 ['amp','wing','roller','gate','boxes'],['rocket','spring','amp','slime','wing'],
 ['twins','gate','amp','wing','slime'],['amp','spring','twins','banner','boxes'],
 ['twins','slime','gate','wing','amp','rocket'],['amp','gate','spring','boxes','roller','wing']
];
// Braking in the air is a skill in its own right. The short pairs put
// a low obstacle after a high one. Use the down key to land AND stay low.
const expertPhrases=[
 ['amp','gate','roller','wing','twins','spring'],
 ['spring','wing','boxes','gate','slime','amp'],
 ['boxes','gate','twins','wing','roller','amp'],
 ['twins','gate','slime','slime','wing','boxes'],
 ['gate','roller','banner','spring','wing','amp','rocket'],
 ['amp','wing','spring','roller','boxes','gate']
];
// At long distances alternate the landing brake with a quick relaunch.
// Leave a full single-jump flight between consecutive ground obstacles.
const summitPhrases=[
 ['amp','gate','boxes','wing','roller','twins','gate'],
 ['twins','wing','amp','gate','spring','slime','banner','boxes'],
 ['spring','banner','twins','wing','boxes','gate','roller'],
 ['gate','amp','wing','spring','gate','slime','twins','wing'],
 ['roller','twins','gate','amp','banner','roller','wing','boxes'],
 ['boxes','wing','amp','gate','twins','spring','banner','slime']
];
const bonuses=[
 {id:'cloud',name:'云上奖励关',goal:'沿着金爪跳跃',tag:'猫爪 × 2'},
 {id:'rings',name:'星环跳台',goal:'看准高度，穿过星环',tag:'穿环'},
 {id:'slide',name:'霓虹滑道',goal:'蓝色压弯，粉色跳跃',tag:'节拍'},
 {id:'shower',name:'流星接力',goal:'接住流星，连续接取加分',tag:'接星'}
];
function bonusOrder(seed,number){
 const n=(number-1)%4;
 if(!n)return bonuses[0];
 const cycle=Math.floor((number-1)/4);
 const roll=(seed+cycle)%3;
 return bonuses[1+(roll+(seed&4?3-n:n-1))%3];
}
function smooth(n){n=clamp(n,0,1);return n*n*(3-2*n)}
// Freeze a closing gate and a rising pad before the leading collision edge.
// The same pose is sampled for the simulation and for drawing.
function trapPose(o,seconds){
 switch(o.trap){
   case 'spring':return smooth((1.13-seconds)/.47);
   case 'amp':return smooth((1.42-seconds)/.56);
   case 'gate':return smooth((1.31-seconds)/.68);
   default:return 1;
 }
}
class Ride {
 constructor(settings={},emit=()=>{}){
    this.k={...knobs,...settings};this.emit=emit;
    this.start();
 }
 start(seed=184){
    seed=seed>>>0;
    this.seed=seed;this.ticket=routeFor(seed);this.met=new Set();this.lastGuest={};this.introduced=new Set();this.phrase=-1;this.brakeNext=false;
    Object.assign(this,{time:0,dist:0,y:0,vy:0,air:0,bank:0,bankRate:0,bankHeld:false,queue:0,secondQueued:false,lock:0,hit:0,energy:0,boost:0,
      magnet:0,shield:false,sky:0,skyPaws:0,visits:0,bonus:null,bonusPoints:0,targets:0,marks:0,markChain:0,rewardSpeed:0,nextSky:this.k.skyFirst,
      speed:this.k.speed,lives:3,coins:0,streak:0,chain:0,segment:0,recordChain:0,
      result:false,points:0,rollback:0,rng:seed,list:[],n:0,pattern:[],next:this.k.speed*this.k.first,seen:0,stepCount:0});
    for(let j=0;j<4;j++)this.coin(404+82*j,74);
    this.item(1030,92,'magnet');
    this.populate();
 }
 random(){return ((this.rng=(Math.imul(1664525,this.rng)+1013904223)>>>0)/4294967296)}
 get metres(){return Math.floor(this.dist/this.k.metre)}
 get score(){return this.metres+this.points}
 region(segment){
   const stop=this.ticket[segment%6];
   return stop<3?(stop+Math.floor(segment/6))%3:stop;
 }
 get site(){return this.region(this.segment)}
 get area(){return this.sky>0?this.skyTitle:courses[this.site]}
 get skyTime(){return this.k.skySeconds-this.sky}
 get skyTitle(){return this.bonus?.name||'云上奖励关'}
 get skyTag(){return this.bonus?.id==='cloud'?'猫爪 × 2':this.bonus?.tag+' '+this.marks+'/'+this.targets}
 // During a reward lap the targets travel on a fixed beat, independent of
 // a leftover road battery, shield or magnet. Distance still accumulates.
 prizeY(o){
    if(o.prize==='star'){
      const left=o.eta-this.skyTime;
      return o.y+clamp(left,-.26,1.4)*223;
    }
    return o.y;
 }
 takePrize(o,dx){
    const y=this.prizeY(o),near=Math.abs(dx)<(o.prize==='ring'?47:41);
    const ok=o.prize==='low'?!this.air&&this.bank>.72:
      o.prize==='high'?this.air&&this.y>68&&y>=this.y-15&&y<this.y+this.height:
      Math.abs(y-(this.y+this.height*.47))<(o.prize==='star'?82:68);
    if(!near||!ok){
      if(dx< -50&&!o.missed){o.missed=true;this.markChain=0}
      return;
    }
    if(o.missed)return;
    this.markChain++;this.marks++;o.collected=true;
    const points=o.prize==='ring'?105:o.prize==='star'?50+10*Math.min(5,this.markChain-1):33;
    this.points+=points;this.bonusPoints+=points;
    this.emit('prize',{prize:o.prize,points,x:dx,y,combo:this.markChain});
    if(this.targets&&this.marks===this.targets){
      this.bonusPoints+=120;this.points+=120;this.emit('perfect',{points:120});
    }
 }
 get lap(){return 1+Math.floor(this.segment/3)}
 get chargeGoal(){return this.k.charge+Math.round(32*smooth((this.metres-1550)/7650))}
 get challenge(){return this.metres>=16000?'巅峰':this.metres>=8600?'极速':this.metres>=5150?'疾驰':this.metres>=2450?'追风':''}
 guest(type,x,i){
   if(!families[type]||i<3)return null;
   const m=x/this.k.metre,site=this.region(Math.floor(m/this.k.section));
   const chosen=favourites[site],cap=1+(m>360)+(m>820)+(m>1450);
   const pool=families[type].slice(0,type==='boxes'?1+(m>710):cap);
   if(!pool.includes(chosen)&&critters[chosen][0]===type)pool.push(chosen);
   // A familiar jelly or wooden crate can still appear between guests.
   if(i>5&&this.random()<.16)return null;
   if(pool.length>1&&pool.includes(this.lastGuest[type]))pool.splice(pool.indexOf(this.lastGuest[type]),1);
   const id=pool.includes(chosen)&&this.random()<.56?chosen:pool[Math.floor(this.random()*pool.length)];
   this.lastGuest[type]=id;
   return id;
 }
 baseSpeed(d){
   // Keep a gentle opening, then a long rising tail. Even the 9–20 km
   // stretch has a perceptible change in speed, without infinite velocity.
   const x=Math.max(0,d-5000)/this.k.speedRamp;
   const late=Math.max(0,(d/this.k.metre-2000)/7000);
   const start=.355*(1-Math.exp(-.80*x))+.645*x/(x+4.9);
   return this.k.speed+(this.k.topSpeed-this.k.speed)*(.5*start+.5*late*late/(1+late*late));
 }
 phraseFor(metres){
   if(metres>=10400&&this.random()<.32+.53*smooth((metres-10400)/8600)){
     const choices=summitPhrases.filter(seq=>seq!==this.phrase);
     this.phrase=choices[Math.floor(this.random()*choices.length)];
     return [...this.phrase];
   }
   if(metres>=5150&&this.random()<(metres>=8600?.79:.52)){
     const options=expertPhrases.filter(seq=>this.phrase!==seq);
     this.phrase=options[Math.floor(this.random()*options.length)];
     return [...this.phrase];
   }
   const lesson=Object.keys(traps).find(id=>traps[id].at<=metres&&!this.introduced.has(id));
   if(lesson){
     this.introduced.add(lesson);
     return [lesson,...(traps[lesson].type==='banner'?['slime','boxes']:['wing','slime'])];
   }
   const book=metres<635?sequences:rushes;
   const options=phrases.filter(seq=>seq.every(id=>!traps[id]||metres>=traps[id].at));
   const use=options.length&&this.random()<(metres<900?.51:metres<2200?.69:.83)?options:book;
   const fresh=use.filter(seq=>seq!==this.phrase);
   this.phrase=fresh[Math.floor(this.random()*fresh.length)]||use[0];return [...this.phrase];
 }
 coin(x,y){this.list.push({x,y,type:'paw',collected:false})}
 item(x,y,kind){this.list.push({x,y,type:'item',kind,collected:false})}
 // An obstacle's x is the road distance at which it meets the player.
 // The rocket traverses the very same line in the renderer and collision code.
 offset(o){return o.eta!=null?(o.eta-this.skyTime)*this.rewardSpeed:(o.x-this.dist)*(o.factor||1)}
 eta(o){return (o.x-this.dist)/Math.max(1,this.speed)}
 // On fast roads the animation must still unfold inside the viewport.
 // Keep the last ~470 px stable so a fully deployed obstacle is readable.
 trapClock(o){return (o.x-this.dist)/Math.max(1,Math.min(745,this.speed))}
 trapState(o){return trapPose(o,this.trapClock(o))}
 bottom(o){return o.trap==='gate'?o.base+(1-this.trapState(o))*134:o.base||o.track||0}
 hazardHeight(o){
   if(o.trap==='amp')return 83+this.trapState(o)*(o.hitH-83);
   if(o.trap==='spring')return 13+this.trapState(o)*(o.hitH-13);
   return o.hitH;
 }
 // With high closing speed a model can reach the rider in less than a
 // second on screen. Announce it before the artwork enters the viewport.
 prompts(){
   const out=[];
   if(this.sky||this.boost)return out;
   for(const o of this.list){
     if(!o.hitW||o.passed||o.damaged||o.broken||o.free)continue;
     const eta=this.eta(o);
     if(eta<-.058)continue;
     if(eta>(out.length?1.74:1.33))break;
     if(!o.trap&&this.speed*(o.factor||1)<870)break;
     out.push({o,eta,action:o.base?'bank':o.type==='boxes'?'double':'jump'});
     if(this.metres<4000||out.length>=2)break;
   }
   return out;
 }
 populate(){
   if(this.sky>0)return;
   const k=this.k;
   while(this.next-this.dist<Math.max(2210,2.44*this.baseSpeed(this.dist))){
     const i=this.n++,x=this.next,v=this.baseSpeed(x),metres=x/k.metre,difficulty=clamp((metres-200)/1860,0,1);
     if(i>=tutorial.length&&!this.pattern.length)this.pattern=this.phraseFor(metres);
     const symbol=tutorial[i]||this.pattern.shift(),trap=traps[symbol],type=trap?.type||symbol;
     const o={type,x,i,passed:false,broken:false,damaged:false,tip:false,...obstacles[type]};
     if(this.brakeNext){o.brakePair=true;this.brakeNext=false}
     if(trap){
        Object.assign(o,trap,{trap:symbol});
     }else{
        if(type==='wing')o.factor=1.24;
        o.guest=this.guest(type,x,i);
        if(o.guest)o.factor=critters[o.guest][2];
        if(type==='rocket'){o.factor=1+610/v;o.launched=false}
     }
     this.list.push(o);
     if(o.base){
       for(let j=-2;j<=2;j++)this.coin(x+j*Math.max(74,v*.109),57);
     }else{
       const high=type==='boxes',n=high?4:3;
       const pitch=Math.max(67,v*(high?.125:.135));
       for(let j=-n;j<=n;j++){
         if(i===2&&Math.abs(j)<2){
           if(j===0)this.item(x,324,'speed');
         }else this.coin(x+j*pitch,Math.round(68+(high?257:158)*(1-(j/n)**2)));
       }
     }
     let gap=[3.64,3.67,3.36,2.91,3.16,2.93][i]??(2.39-1.12*difficulty+this.random()*.41);
     // Let both jumps finish before the next committed move. Give rockets
     // their entire alert and use the end of a phrase as a breathing space.
     if(i>5&&!this.pattern.length)gap+=.38;
     const upcoming=traps[this.pattern[0]]?.type||this.pattern[0];
     if(type==='boxes'||upcoming==='boxes')gap=Math.max(1.59,gap);
     if(o.trap==='twins'||this.pattern[0]==='twins')gap=Math.max(1.50,gap);
     if(metres>1800)gap+=Math.max(.01,.23*2100/metres)*this.random();
     if(this.pattern[0]==='rocket')gap=Math.max(2.56,gap);
     gap+=i>2&&type==='boxes'?.24:0;
     if(metres>4000&&upcoming!=='rocket'){
       const push=smooth((metres-4000)/5500),hard=metres>=5150;
       const phraseEnd=upcoming==null;
       const under=upcoming==='banner'||upcoming==='wing';
       const fast=hard&&(expertPhrases.includes(this.phrase)||summitPhrases.includes(this.phrase));
       const summit=smooth((metres-9500)/10500);
       const normal=type==='boxes'?(upcoming==='boxes'?1.38:1.18):upcoming==='boxes'?1.14:.93;
       const tight=type==='boxes'?(upcoming==='boxes'?1.22:1.07):upcoming==='boxes'?.95:.807;
       gap=(1-push)*Math.max(1.245,normal)+push*tight+.06+this.random()*(.32-.19*push);
       gap-=summit*(o.base?.103:.054);
       if(phraseEnd)gap+=.56-.28*summit;
       if(fast&&under&&!o.base&&type!=='rocket'){
         gap=(type==='boxes'?.73:.69)-.127*push;
         this.brakeNext=true;
       }
     }
     this.next+=v*gap;
     const mid=(this.next+x)/2;
     if(i===0)this.item(mid,87,'shield');
     else if(i===3)this.item(x+v,91,'magnet');
     else if(i===4)this.item(x+.87*v,87,'shield');
     else if(i>=5&&gap>.85){
       const beat=metres>=8600?9:metres>=5150?7:metres>=2600?4:metres>=1300?3:2;
       if(i%beat===1)this.item(mid,89,['speed','magnet','shield'][(Math.floor(i/beat)+1)%3]);
       else if(gap>2.67)for(const dx of [-87,0,87])this.coin(mid+dx,74);
     }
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
    this.pattern=[];this.list=[];this.brakeNext=false;
    this.visits++;this.skyPaws=0;this.sky=this.k.skySeconds;
    const gate=this.nextSky;
    const stretch=1+2.1*smooth((this.metres-2400)/6800);
    this.nextSky+=Math.round(this.k.skyEvery*stretch/50)*50;
    const mode=this.bonus=bonusOrder(this.seed,this.visits),k=this.k;
    this.rewardSpeed=clamp(this.baseSpeed(this.dist)*.88,456,744);
    this.bonusPoints=this.targets=this.marks=this.markChain=0;
    const place=(time,y,prize='')=>{
       const eta=time*k.skySeconds/8;
       this.list.push({type:'paw',x:this.dist+eta*this.rewardSpeed,eta,y,prize,collected:false});
       if(prize)this.targets++;
    };
    if(mode.id==='cloud'){
       for(let j=0;j<35;j++){
         const eta=.85+j*.19,at=j%11;
         place(eta,74+Math.round(19*Math.sin(j*.62)));
         if(at>=3&&at<=9)place(eta,Math.round(195+116*Math.sin(Math.PI*(at-3)/6)));
       }
    }else if(mode.id==='rings'){
       // Single, double, ground recovery, double, single. The arcs mark
       // the appropriate moment for the jump, with a clear line of sight.
       const heights=(this.visits+this.seed)%2?[218,345,88,216,343]:[217,345,88,345,217];
       heights.forEach((h,i)=>{
          const at=1.37+i*1.39;
          for(let j=-3;j<=3;j++){
            if(!j)place(at,h,'ring');
            else place(at+.168*j,77+(h-77)*Math.cos(.47*j));
          }
       });
    }else if(mode.id==='slide'){
       for(let bar=0;bar<3;bar++){
          const t=1.12+bar*2.22;
          for(let j=0;j<4;j++)place(t+.175*j,59,'low');
          for(let j=-2;j<=2;j++)place(t+1.36+.158*j,248-29*j*j,'high');
       }
    }else{
       for(let j=0;j<9;j++){
          const t=1.08+j*.789;
          const h=[83,242,79,236,81,84,231,83,238][j];
          place(t,h,'star');
          for(let i=1;i<=3;i++)place(t+.162*i,65+16*Math.sin(j+i));
       }
    }
    this.emit('sky',{gate,mode});
 }
 descend(){
    this.list=[];this.sky=0;
    // No repeated reward from a score overshoot. Give a full clear runway
    // after the cloud layer parts, even at maximum road speed.
    if(this.score>=this.nextSky)this.nextSky=this.score+this.k.skyEvery;
    this.next=this.dist+this.baseSpeed(this.dist)*2.85;
    for(let i=0;i<4;i++)this.coin(this.dist+430+i*84,73);
    this.emit('return',{paws:this.skyPaws,points:this.bonusPoints,mode:this.bonus,marks:this.marks});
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
      const base=this.bottom(o);
      return this.y+this.height>base&&this.y<base+o.hitH;
   }
   const edge=o.type==='cone'?o.hitW*.5*Math.max(.27,1-this.y/o.hitH):o.hitW*.5;
   return dx>=-k.back-edge&&dx<=k.front+edge&&this.y<this.hazardHeight(o);
 }
 pawPosition(o){
   const u=o.pull||0,f=u*u*(3-2*u);
   return {x:this.offset(o)*(1-f),y:this.prizeY(o)+(this.y+86-o.y)*f+45*Math.sin(Math.PI*u)};
 }
 collect(o,dx){
   if(o.collected)return;
   if(o.prize)return this.takePrize(o,dx);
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
   if(this.sky>0){this.skyPaws++;this.bonusPoints+=20}
   else if(this.boost<=0){
     this.energy++;
     if(this.energy>=this.chargeGoal){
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
       for(const o of this.list)if(obstacles[o.type]&&!o.passed&&o.x-this.dist<(o.brakePair?1.03:.9)*this.speed)o.free=true;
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
       const special=o.trap||o.guest;
       o.tip=true;if(this.boost<=0&&!o.free&&(o.i<tutorial.length||special&&!this.met.has(special))){
         if(special)this.met.add(special);
         this.emit('teach',{type:o.type,guest:special});
       }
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
const api={Ride,knobs,traps,trapPose,bonuses,bonusOrder,bankAngle,obstacles,courses,clamp,critters,routeFor};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else host.CoastDrive=api;
})(globalThis);
