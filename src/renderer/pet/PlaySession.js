// Logical scene coordinates are shared by the native hit map and the rig.
// A tap is always an alternative to continuous rubbing or holding a treat.
export const activities=['bath','treat','mouse','butterfly','knit','drink'];
export const isChase=type=>type==='mouse'||type==='butterfly';
export const knitDuration=7.2;
const sat=n=>Math.max(0,Math.min(1,n));
export function smooth(a,b,x){
  const k=sat((x-a)/(b-a));
  return k*k*(3-2*k);
}
export class PlaySession {
  constructor(type,automatic=false){
    this.type=type;
    this.automatic=automatic;
    this.care=type==='bath'||type==='treat';
    this.age=this.progress=this.lastAction=0;
    this.finishAt=null;
    this.contact=false;
    this.fedUntil=-1;
    this.rubAt=-5;
    this.pointer=null;
    this.mouth={x:210,y:161};
  }
  get endAge(){return this.finishAt===null?-1:this.age-this.finishAt;}
  get finished(){return this.finishAt!==null;}
  get feeding(){return this.type==='treat'&&(this.contact||this.age<this.fedUntil)&&!this.finished;}
  get scrubbing(){return this.type==='bath'&&this.age-this.rubAt<.4&&!this.finished;}
  get strength(){
    return smooth(.11,.43,this.age)*(1-smooth(1,1.37,this.endAge));
  }
  get expired(){return this.endAge>=1.4||this.care&&this.age-this.lastAction>=32;}
  get hint(){
    if(this.type==='treat')return this.finished?'吃饱啦':this.feeding?'慢慢吃':'拖到嘴边，或点按喂食';
    return this.finished?'洗香香啦':this.scrubbing?'搓出泡泡啦':'来回搓洗，或轻点小猫';
  }
  start(point){
    if(!this.care||this.finished||this.pointer)return false;
    this.pointer={...point,travel:0};
    this.lastAction=this.age;
    this.move(point);
    return true;
  }
  move(point){
    if(!this.pointer||this.finished)return;
    const distance=Math.hypot(this.pointer.x-point.x,this.pointer.y-point.y);
    Object.assign(this.pointer,point);
    this.pointer.travel+=distance;
    this.lastAction=this.age;
    if(this.type==='bath'){
      if(distance>0&&Math.abs(point.x-210)<98&&point.y>55&&point.y<273) {
        this.rubAt=this.age;
        this.gain(Math.min(45,distance)/414);
      }
    }else{
      const d=Math.hypot(point.x-this.mouth.x,point.y-this.mouth.y);
      this.contact=d<(this.contact?53:37);
    }
  }
  release(clicked){
    if(!this.pointer)return;
    if(clicked&&!this.finished&&this.pointer.travel<8){
      if(this.type==='bath'){
        this.rubAt=this.age;
        this.gain(.2);
      }else this.fedUntil=Math.min(this.age+2.5,Math.max(this.age,this.fedUntil)+.51);
    }else if(clicked&&this.contact&&!this.finished){
      this.fedUntil=Math.max(this.fedUntil,this.age+.5);
    }
    this.pointer=null;
    this.contact=false;
  }
  gain(n){
    if(this.finished)return;
    this.progress=sat(this.progress+n);
    if(this.progress>.9999){
      this.progress=1;
      this.finishAt=this.age;
    }
  }
  step(dt){
    const elapsed=Math.max(0,Math.min(.1,dt));
    this.age+=elapsed;
    if(this.feeding)this.gain(elapsed/2.1);
    if(this.type==='knit')this.gain(elapsed/knitDuration);
    if(this.type==='drink')this.gain(elapsed/4.21);
    if(isChase(this.type)&&!this.finished&&this.age>=(this.type==='mouse'?6.14:7.08))this.gain(1);
  }
}

// Keep the original nap clock independent of autonomous animation. A pointer
// update alone does not make the cat chase something every time it stops.
export function idleReady(state,now,due) {
  return now>=due && now-state.lastActivity>=21000 && !state.sleeping && !state.manualSleep &&
    !state.standbyMode && !state.focusMode && !state.dragging && !state.edgePeek &&
    !state.edgePeekTransition && !state.model?.isSleeping?.() && !state.model?.isHandoverActive?.() &&
    !state.model?.toyVisible?.() && now-state.lastActivity+9000<(state.prefs.sleepMinutes||5)*60000;
}
