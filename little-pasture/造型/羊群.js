// 不依赖窗口或场景的羊群逻辑。外观来自衣橱，访客永远不写入钱包。
const LambFlock=(()=>{
  'use strict';
  const LIMIT=5;
  const familiar=['graze','fluff','stretch','chase','jump','nap','cuddle','walk','walk'];
  const looks=SpringWear.items.map(i=>i.id);
  const duration=id=>id==='walk'?2.65:LambLife.actions[id]?.[1];
  const options={rest:[2.5,6.7],calls:[17,34],greeting:.56,repeat:2.7,arrival:.66};
  class Flock{
    constructor({item='none',tone=0,random=Math.random,voice=()=>{},silence=()=>{},complete=()=>{},sound=true,quiet=false}={}){
      this.dice=random;this.voice=voice;this.silence=silence;this.complete=complete;
      this.sound=sound;this.quiet=quiet;this.clock=0;this.next=0;this.lastVoice=-100;
      this.members=[];this.nextCall=this.between(...options.calls);this.called=-1;
      this.members.push(this.make(looks.includes(item)?item:'none',tone));
      this.members[0].hello=options.greeting;
    }
    get count(){return this.members.length}
    get full(){return this.count>=LIMIT}
    between(l,r){return l+(r-l)*this.dice()}
    pick(list){return list[Math.min(list.length-1,Math.floor(this.dice()*list.length))]}
    make(item,tone){
      const born=this.clock,uid=this.next++;
      return {uid,item,tone,born,seed:this.between(0,50),act:'idle',last:'',since:born,until:Infinity,
        next:born+this.between(1.9,3.9)+uid*.46,hello:Infinity,manual:false,speed:1,
        facing:this.between(-.3,.3),stride:this.dice()>.5?1:-1};
    }
    outfit(item,tone){
      const owner=this.members[0];
      owner.item=looks.includes(item)?item:'none';owner.tone=tone;
      const twin=this.members.find(s=>s.uid&&s.item===owner.item);
      if(twin)Object.assign(twin,this.guestLook());
    }
    guestLook(){
      const free=looks.filter(id=>!this.members.some(s=>s.item===id));
      const choices=free.filter(id=>id!==this.previous);
      const item=this.pick(choices.length?choices:free);
      return {item,tone:item==='shishi'?Math.floor(this.between(0,SpringWear.recipes.length)):0};
    }
    summon(){
      if(this.full)return null;
      const {item,tone}=this.guestLook();
      const sheep=this.make(item,tone);
      this.members.push(sheep);
      // When several lambs arrive at once only the last newcomer answers.
      for(const other of this.members)other.hello=Infinity;
      sheep.hello=this.clock+options.greeting;
      return sheep;
    }
    sendHome(){
      if(this.count===1)return null;
      const sheep=this.members.pop();this.previous=sheep.item;
      if(sheep.act==='baa')this.silence();
      return sheep;
    }
    setSound(on){
      this.sound=!!on;if(!on)this.silence();
    }
    setQuiet(on){
      this.quiet=!!on;
      if(on){
        for(const s of this.members){
          s.hello=Infinity;
          if(!s.manual)this.rest(s);
        }
        this.silence();
      }
    }
    rest(s){
      if(s.act!=='idle')s.last=s.act;
      s.act='idle';s.manual=false;s.speed=1;s.since=this.clock;
      s.until=Infinity;s.next=this.clock+this.between(...options.rest);
    }
    start(s,id,manual=false){
      if(!s||!this.members.includes(s)||!(duration(id)>0)||id==='idle')return false;
      if(s.act==='baa')this.silence();
      if(id==='baa'){
        const other=this.members.find(v=>v!==s&&v.act==='baa');
        if(other){this.silence();this.rest(other)}
        s.speed=manual?1:this.between(.96,1.075);
        this.lastVoice=this.clock;this.called=s.uid;
        this.nextCall=this.clock+this.between(...options.calls);
        if(this.sound)this.voice(s.speed,s.uid);
      }else s.speed=1;
      s.act=id;s.manual=manual;s.since=this.clock;s.hello=Infinity;
      s.until=this.clock+duration(id)/s.speed;
      if(id==='walk')s.stride*=-1;
      return true;
    }
    action(id){return LambLife.ids.includes(id)&&this.start(this.members[0],id,true)}
    advance(dt){
      if(!Number.isFinite(dt)||dt<0)return;
      this.clock+=Math.min(.25,dt);
      const now=this.clock;
      for(const s of this.members){
        if(now>=s.until){
          const id=s.act,credit=s.manual&&s.uid===0;this.rest(s);
          if(credit)this.complete(id);
        }
      }
      if(this.quiet)return;
      for(const s of this.members){
        if(now<s.hello)continue;
        s.hello=Infinity;
        if(s.act==='idle'){
          if(now-this.lastVoice>=options.repeat)this.start(s,'baa');
          else this.start(s,'cuddle');
        }
      }
      if(now>=this.nextCall){
        const idle=this.members.filter(s=>s.act==='idle'&&now-s.born>options.arrival);
        const others=idle.filter(s=>s.uid!==this.called);
        if(idle.length)this.start(this.pick(others.length?others:idle),'baa');
      }
      const occupied=this.members.filter(s=>s.act!=='idle');
      for(const s of this.members){
        if(s.act!=='idle'||now<s.next)continue;
        if(occupied.length>=Math.ceil(this.count*.6)||occupied.some(v=>now-v.since<.54)){
          s.next=now+this.between(.58,1.26);continue;
        }
        const pool=familiar.filter(id=>id!==s.last&&!occupied.some(v=>v.act===id));
        if(pool.length){this.start(s,this.pick(pool));occupied.push(s)}
      }
    }
    dispose(){this.silence();this.voice=this.silence=this.complete=()=>{}}
  }
  return {LIMIT,Flock,options};
})();
