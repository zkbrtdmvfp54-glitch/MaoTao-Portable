// 地面位置在 X/Z 平面中积分。栅栏和羊只经过同一台正交相机。
const LambFold=(()=>{
  'use strict';
  const {W,H,CX,CY,PITCH,R}=FoldArt;
  const {sin,cos,atan2,hypot,PI,min,max,abs,exp}=Math;
  const {clamp,ease,inOut}=K1;
  const pi2=2*PI,arc=a=>atan2(sin(a),cos(a));
  const pitchOffset=PITCH-.2055;
  const tuning={stride:4.96,turn:7.3,gate:1.78,enter:1.42,drop:.435,rim:13,spacing:.88};
  const dist=(a,b,k=1)=>hypot(a.x-b.x,(a.z-b.z)*k);
  class Scene extends LambFlock.Flock{
    constructor(config={}){
      super(config);
      this.art=FoldArt.create();this.camera=FoldArt.camera();
      this.gateAt=-10;
      this.intro=!this.quiet;
      const hero=this.members[0];this.setup(hero,{x:1,z:23},83);
      hero.hello=this.quiet?Infinity:1.57;
      hero.next=this.between(3.5,5.9);
      if(this.intro){hero.x=-219;hero.z=49;hero.yaw=1.7}
    }
    setup(s,spot,size){
      Object.assign(s,spot,{size,age:0,yaw:s.facing,lean:0,walk:0,phase:0,route:null,
        anchor:spot,arrival:this.quiet?10:0});
    }
    setQuiet(q){
      super.setQuiet(q);
      if(!q)return;
      if(this.intro)Object.assign(this.members[0],this.members[0].anchor);
      this.intro=false;
      for(const s of this.members){s.arrival=10;s.walk=0;s.route=null;s.yaw=s.facing}
    }
    candidate(size,walk=null){
      // A best-candidate pass keeps faces legible as well as leaving room
      // for the actual fleece volume. Reserve destinations during a walk.
      const radius=R-size*.45-tuning.rim;
      let best=-Infinity,choice;
      const others=this.members.filter(s=>s!==walk);
      for(let i=0;i<76;i++){
        const a=pi2*(this.dice()+i*.618),r=radius*Math.sqrt(this.dice()*.96+.034);
        const point={x:r*cos(a),z:r*sin(a)};
        let room=150;
        for(const s of others){
          const here=this.intro&&s.uid===0?s.anchor:s;
          const span=(size+s.size)*.5;
          room=min(room,dist(point,here)-span*.95,dist(point,here,.48)-span*.77);
          if(s.route)room=min(room,dist(point,s.route.end)-span*.89);
        }
        const d=walk?dist(point,walk):0;
        if(walk&&(d<42||d>160))continue;
        const score=min(room,24)+this.between(0,8)-.055*abs(r-111)-(walk?.12*abs(d-94):0);
        if(score>best){choice=point;best=score}
      }
      return choice||(walk?{x:walk.x,z:walk.z}:{x:0,z:0});
    }
    summon(){
      if(this.full)return null;
      const size=this.between(71,78);
      const spot=this.candidate(size);
      const s=super.summon();
      this.setup(s,spot,size);
      s.yaw=s.facing-=spot.x*.004;
      return s;
    }
    sendHome(){
      const s=super.sendHome();
      if(s)this.gateAt=this.clock;
      return s;
    }
    gateAngle(){
      if(this.quiet)return 0;
      const open=1-ease((this.clock-.52)/.73);
      const bounce=-.062*sin(max(0,this.clock-1.2)*20)*exp(-max(0,this.clock-1.2)*7);
      return tuning.gate*max(0,open+bounce,inOut(this.clock-this.gateAt,0,.33,.57,.98));
    }
    prepareWalk(s){
      const end=this.candidate(s.size,s),a=this.between(-.22,.22);
      const mid={x:(s.x+end.x)*.5+(end.z-s.z)*a,z:(s.z+end.z)*.5+(s.x-end.x)*a};
      s.route={begin:{x:s.x,z:s.z},mid,end,since:s.since};
    }
    step(s,dt){
      const t=this.clock,oldX=s.x,oldZ=s.z;
      s.age=(t-s.since)*s.speed;s.arrival+=dt;
      const arriving=s.uid===0&&this.intro;
      if(arriving){
        const u=clamp(t/tuning.enter),v=1-(1-u)**2;
        s.x=-219+220*v;s.z=49-26*v-6*sin(PI*v);
        if(u===1)this.intro=false;
      }else if(s.act==='walk'){
        if(!s.route||s.route.since!==s.since)this.prepareWalk(s);
        const u=ease(s.age/(s.until-s.since)),v=1-u;
        const {begin,mid,end}=s.route;
        const at=k=>v*v*begin[k]+2*u*v*mid[k]+u*u*end[k];
        s.x=at('x');s.z=at('z');
      }else s.route=null;
      if(!arriving){
        // Stop at a neighbouring body instead of running through it.
        for(const other of this.members){
          if(other===s||other.uid===0&&this.intro)continue;
          const d=dist(other,s),contact=(s.size+other.size)*.5*tuning.spacing;
          if(d<contact&&d>0&&(oldX!==s.x||oldZ!==s.z)){
            const f=contact/d;
            s.x=other.x+(s.x-other.x)*f;s.z=other.z+(s.z-other.z)*f;
            if(s.route&&s.age>.38){s.route=null;this.rest(s);s.age=0}
          }
        }
        const radius=R-s.size*.45-tuning.rim;
        const pull=min(1,radius/(hypot(s.x,s.z)||1));s.x*=pull;s.z*=pull;
      }
      const dx=s.x-oldX,dz=s.z-oldZ,travel=hypot(dx,dz);
      const speed=travel/(max(.0001,dt)*s.size);
      s.walk+=(clamp(speed/.89)-s.walk)*(1-exp(-dt*15));
      s.phase=(s.phase+min(19*dt,travel*tuning.stride/s.size))%pi2;
      const target=travel>.085?atan2(dx,dz):
        s.act==='graze'?-.1:s.act==='baa'?s.facing*.36:s.facing+.22*sin(t*.69+s.seed);
      const delta=arc(target-s.yaw);
      s.yaw=arc(s.yaw+clamp(delta*(1-exp(-dt*(s.walk*7.6+4.8))),-tuning.turn*dt,tuning.turn*dt));
      s.lean+=(clamp(delta,-.8,.8)-s.lean)*(1-exp(-dt*10));
    }
    advance(delta){
      const n=min(.25,max(0,delta||0));
      const pieces=max(1,Math.ceil(n*60)),dt=n/pieces;
      for(let k=0;k<pieces;k++){
        super.advance(dt);
        for(const s of this.members)this.step(s,dt);
      }
    }
    pose(s){
      const t=this.clock,age=s.age,stay=this.quiet&&s.act==='idle';
      const step=s.walk,walk=s.act==='walk';
      const a=LambLife.state(walk?'idle':s.act,age,stay?s.seed:t+s.seed,
        [stay?0:sin(s.seed+t*.74)*.4,-.2],stay);
      const m=a.m;
      a.yaw+=s.yaw;
      m.phase=s.phase;m.pace=.895*step;
      m.bow-=.157+.092*step*cos(s.yaw);
      m.head+=.53*s.lean;m.wag+=step*sin(s.phase)*.23;
      m.turn=s.lean*.79;m.earWave+=step*sin(s.phase-.55)*1.23+s.lean*1.22;
      m.tip=step*.036*sin(s.phase+.36)-s.lean*.065*step;
      if(walk||step>.25)m.name='walk';
      let drop=0;
      const [x,y,d]=SoftMesh.point(this.camera,[s.x,0,s.z]);
      if(s.uid!==0&&s.arrival<.93){
        const u=s.arrival/tuning.drop;
        const bounce=clamp((s.arrival-tuning.drop)/.253);
        const land=inOut(s.arrival,.4,.46,.47,.566)+.4*inOut(s.arrival,.64,.70,.72,.85);
        const fall=1-clamp(u)**2;
        drop=fall*max(0,min(123,CY+y-s.size*1.07))+11.6*4*bounce*(1-bounce);
        m.lie+=.51*land;
        m.swatL+=.47*fall;m.swatR+=.36*fall;
        m.flick+=4.6*land-3.2*fall;
        m.tip+=fall*.16*s.stride;
        m.gy=.61*fall;m.wag+=.29*land;
      }
      return {s,a,x:CX+x,floor:CY+y,drop,depth:d,opacity:s.uid?ease(s.arrival/.08):1};
    }
    paint(c,width,height){
      const k=min(width/W,height/H);
      this.art.prepare(k);
      c.save();c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,width,height);
      c.setTransform(k,0,0,k,(width-W*k)*.5,(height-H*k)*.5);
      c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
      const previous=SpringWear.tone;
      try{
        this.art.bed(c);
        const view=[3,3,W-3,H-3];
        const sorted=this.members.map(s=>this.pose(s)).sort((a,b)=>a.depth-b.depth||a.s.uid-b.s.uid);
        for(const {s,x,floor,drop,a} of sorted){
          const d=clamp(drop/135+a.hop*2.2),r=1-.52*d;
          SpringPrint.shadow(c,x,floor+1.1,s.size*.406*r,s.size*.126*r,1.66-1.07*d);
          if(s.uid&&s.arrival>.43&&s.arrival<.82){
            const f=(s.arrival-.43)/.39;
            for(let i=0;i<6;i++){
              const angle=pi2*i/6+.32;
              c.beginPath();c.fillStyle='#fffbe3';
              c.ellipse(x+cos(angle)*(16+21*f),floor+sin(angle)*(7+9*f)-5*sin(f*PI),
                2.74*sin(f*PI),1.89*sin(f*PI),.1,0,pi2);c.fill();
            }
          }
        }
        for(const {s,a,x,floor,drop,opacity} of sorted){
          if(opacity<.001)continue;
          c.save();c.globalAlpha=opacity;
          if(s.item==='shishi'&&s.tone!==SpringWear.tone)SpringWear.recolor(s.tone);
          const y=floor-.361*s.size-drop;
          const draw=LambLife.render(c,x,y,s.size,a,s.item,view,{live:k<1.85?2:1,pitch:pitchOffset});
          s.last={x,y,bounds:draw.bounds,bubble:draw.s.bubble};c.restore();
        }
        this.art.fence(c,this.gateAngle());
      }finally{
        if(previous!==SpringWear.tone)SpringWear.recolor(previous);
        c.restore();
      }
    }
    get moving(){
      if(this.quiet)return this.members.some(s=>s.manual);
      return this.intro||this.clock-this.gateAt<1.04||this.members.some(s=>s.act!=='idle'||s.walk>.01||s.arrival<1);
    }
  }
  return {Scene,W,H,LIMIT:LambFlock.LIMIT,tuning};
})();
