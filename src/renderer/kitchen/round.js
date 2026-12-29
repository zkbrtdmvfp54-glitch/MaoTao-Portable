// Logical time advances only while the scene is visible. Input can be a
// pointer stroke, a tap or a typing pulse. An unattended kitchen never earns.
const clamp=x=>Math.max(0,Math.min(1,x));
export const phases={
  wok:['下料','翻炒','颠锅','装盘'],
  coffee:['研磨','萃取','注奶','出杯']
};
export function ingredients(recipe){
  // Regional dishes can start with a fresh ingredient instead of a staple.
  return [recipe.staple,...recipe.requiredIngredients,...recipe.requiredSeasonings].filter(Boolean);
}

export class Round {
  constructor(mode,recipe) {
    this.mode=mode;
    this.coffee=mode==='coffee';
    this.recipe=recipe;
    this.tea=['奶茶','冰茶'].includes(recipe.category);
    this.frappe=recipe.category==='星冰乐';
    this.americano=recipe.category==='美式';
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
    this.dropTimes=[];
    this.grade='';
    this.brewing=false;
    this.finishing=false;
    this.pulseAt=-1;
    this.beats=0;
    this.pendingDrops=0;
  }
  // A visual tap has no ledger side effects. The short impulse works even
  // between ingredients, while timing a shot, and during serving.
  beat(){
    this.pulseAt=this.clock;
    this.beats++;
  }
  get impact(){
    const age=this.clock-this.pulseAt;
    if(age>=.22)return 0;
    const u=age/.048;
    return u*Math.exp(1-u)*(1-age/.22);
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
    if(this.phase===0)return this.tea?'备茶':this.frappe?'碎冰':'研磨';
    if(this.phase===1){
      const step=this.tea?'泡茶':this.frappe?'搅打':'萃取';
      return (this.brewing?'停止':'开始')+step;
    }
    return this.frappe?'挤奶油':this.tea?'加配料':this.americano?this.recipe.iced?'加冰水':'注热水':'拉花';
  }
  get hint(){
    if(this.done)return '成品已入库';
    if(!this.coffee)return [
      '点按下料，食材依次入锅',
      '在锅里左右拖动，或点按翻炒',
      '指针进入金色区时上划或点按'
    ][this.phase];
    if(this.phase===1)return this.brewing?'指针到金色区时点按停止':'点按'+this.prompt+'，观察进度';
    if(this.phase===2)return '在杯口拖动或点按'+this.prompt;
    return '按住或转动手柄'+this.prompt;
  }
  next(){
    this.phase++;
    this.progress=this.count=0;
    this.entered=this.clock;
    this.brewing=false;
    this.finishing=false;
    this.pendingDrops=0;
  }
  // The host only forwards an activity pulse, never the pressed character.
  // Rolling, stirring and pouring build up as the user types. Idle time
  // cannot complete a dish and a pulse has no access to sales.
  pulse(){
    this.beat();
    if(this.done||this.finishing)return;
    if(this.coffee){
      if(this.phase!==1)return this.stroke(1/(this.phase===0?19:16));
      if(!this.brewing)return this.action();
      if(this.marker>=.598)return this.action();
    }else{
      if(this.phase===0){
        // Each press requests one portion. Keep at most the next two
        // drops to avoid a long, unattended stream after a typing burst.
        if(this.clock-this.added>=.235)return this.action();
        this.pendingDrops=Math.min(this.queue.length-this.count,2,this.pendingDrops+1);
      }else if(this.phase===1)return this.stroke(1/22);
      else if(this.clock-this.toss>.85&&this.marker>=this.target[0])return this.action();
    }
    return 'work';
  }
  tick(dt) {
    this.clock+=Math.min(.12,Math.max(0,dt));
    if(this.done)return;
    if(this.pendingDrops&&this.clock-this.added>=.235){
      this.pendingDrops--;
      return this.action();
    }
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
      this.grade=this.perfect?(this.tea||this.frappe?'风味正好':'金黄油脂'):this.marker<.594?'偏清爽':'偏浓郁';
      if(this.perfect)this.score++;
      this.last=this.clock;
      this.next();
      return 'stop';
    }
    if(this.phase===0) {
      this.added=this.last=this.clock;
      this.dropTimes[this.count]=this.clock;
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
