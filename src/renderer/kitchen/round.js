// Logical time advances only while the scene is visible. Input can be a
// pointer stroke, a tap or a typing pulse. An unattended kitchen never earns.
const clamp=x=>Math.max(0,Math.min(1,x));
export const phases={
  wok:['下料','翻炒','颠锅','装盘'],
  coffee:['研磨','萃取','注奶','出杯']
};
export function ingredients(recipe){
  // The two mixed seafood dishes have no separate rice/noodle course.
  return [recipe.staple,...recipe.requiredIngredients,...recipe.requiredSeasonings].filter(Boolean);
}

export class Round {
  constructor(mode,recipe) {
    this.mode=mode;
    this.coffee=mode==='coffee';
    this.recipe=recipe;
    this.queue=this.coffee?[]:ingredients(recipe);
    this.phase=0;
    this.clock=this.entered=this.progress=this.score=0;
    this.count=0;
    this.hit=0;
    this.last=-2;
    this.turn=0;
    this.lastStroke=-3;
    this.toss=-3;
    this.added=-3;
    this.grade='';
    this.brewing=false;
    this.finishing=false;
    this.keystrokes=0;
    this.pulseAt=-1;
  }
  get age(){return this.clock-this.entered;}
  get done(){return this.phase===3;}
  get stars(){return 1+Math.min(2,this.score);}
  get timing(){return this.coffee?this.phase===1&&this.brewing:this.phase===2;}
  get marker(){
    if(this.coffee)return clamp(this.age/3.55);
    return .5-.5*Math.cos(Math.max(0,this.clock-Math.max(this.entered,this.toss+.65))*2.77);
  }
  get target(){
    return this.coffee?[.594,.795]:this.count===0?[.51,.8]:[.34,.617];
  }
  get perfect(){
    const [a,b]=this.target;
    return this.marker>=a&&this.marker<=b;
  }
  get prompt(){
    if(this.done)return this.coffee?'出杯啦':'开饭啦';
    if(!this.coffee) {
      if(this.phase===0)return '下料';
      if(this.phase===1)return '翻炒';
      return this.count?'再颠一次':'颠锅';
    }
    return this.phase===0?'研磨':this.phase===1?this.brewing?'停止萃取':'开始萃取':
      this.recipe.art==='ice'?'加冰水':'拉花';
  }
  get hint(){
    if(this.done)return '成品已入库';
    if(!this.coffee)return [
      '点按下料，食材依次入锅',
      '在锅里左右拖动，或点按翻炒',
      '指针进入金色区时上划或点按'
    ][this.phase];
    if(this.phase===1)return this.brewing?'到金色区时点停，留住油脂':'点按开始，观察萃取进度';
    if(this.phase===2)return this.recipe.art==='ice'?'在杯中来回拖动加冰，或点按':'在杯中左右拖动拉花，或点按';
    return '按住研磨，或转动手柄';
  }
  next(){
    this.phase++;
    this.progress=this.count=0;
    this.entered=this.clock;
    this.brewing=false;
    this.finishing=false;
    this.keystrokes=0;
  }
  // The host only forwards an activity pulse, never the pressed character.
  // Rolling, stirring and pouring build up as the user types. Idle time
  // cannot complete a dish and a pulse has no access to sales.
  pulse(){
    if(this.done||this.finishing||this.clock-this.pulseAt<.042)return;
    this.pulseAt=this.clock;
    this.keystrokes++;
    if(this.coffee){
      if(this.phase!==1)return this.stroke(1/(this.phase===0?19:16));
      if(!this.brewing)return this.action();
      if(this.marker>=.598)return this.action();
    }else{
      if(this.phase===0){
        if((this.count===0||this.keystrokes>=3)&&this.clock-this.added>=.337){
          this.keystrokes=0;
          return this.action();
        }
      }else if(this.phase===1)return this.stroke(1/22);
      else if(this.clock-this.toss>.85&&this.marker>=this.target[0])return this.action();
    }
    return 'work';
  }
  tick(dt) {
    this.clock+=Math.min(.12,Math.max(0,dt));
    if(this.done)return;
    if(this.finishing&&this.clock-this.last>=(this.coffee?.68:.79)) {
      this.next();
      return 'done';
    }
    if(this.coffee&&this.phase===1&&this.brewing&&this.marker>=1)return this.action();
  }
  stroke(amount,turn=1) {
    if(this.finishing||this.done||amount<=0||!Number.isFinite(amount))return;
    if(this.coffee?this.phase===1:this.phase!==1)return;
    this.turn+=amount*turn*7.4;
    this.lastStroke=this.clock;
    this.progress=clamp(this.progress+amount);
    if(this.progress>=.9999){
      this.last=this.clock;
      if(this.phase===2) {
        this.finishing=true;
        this.score++;
        return 'pour';
      }
      this.next();
      return 'next';
    }
    return 'stroke';
  }
  action(){
    if(this.done||this.finishing||this.clock-this.last<.126)return;
    if(this.coffee) {
      if(this.phase!==1)return this.stroke(.2);
      if(!this.brewing) {
        this.last=this.entered=this.clock;
        this.brewing=true;
        return 'brew';
      }
      this.hit=this.marker;
      this.grade=this.perfect?'金黄油脂':this.marker<.594?'偏清爽':'偏浓郁';
      if(this.perfect)this.score++;
      this.last=this.clock;
      this.next();
      return 'stop';
    }
    if(this.phase===0) {
      this.added=this.last=this.clock;
      this.progress=++this.count/this.queue.length;
      if(this.count===this.queue.length)this.next();
      return 'drop';
    }
    if(this.phase===1)return this.stroke(.2);
    if(this.clock-this.toss<.68)return;
    this.hit=this.marker;
    this.grade=this.perfect?'火候正好':'稳稳接住';
    if(this.perfect)this.score++;
    this.toss=this.last=this.clock;
    this.progress=++this.count/2;
    this.finishing=this.count===2;
    return 'toss';
  }
}
