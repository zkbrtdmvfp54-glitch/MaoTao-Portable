import {HuntPath} from './HuntPath.js';
// Physical coordinates are converted to the pet's 420 × 340 logical stage
// once by the native cursor poller. Only the toy can travel off that stage.
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
const ease=(a,b,x)=>{const f=clamp((x-a)/(b-a));return f*f*(3-2*f)};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const {sin}=Math;
const strikeTime=.46, missTime=.74;
const cordLength=46;

export class WandSession {
  constructor(reduced=false,api){
    this.path=new HuntPath(api,reduced);
    this.type='wand';
    this.care=true;
    this.automatic=false;
    this.reduced=reduced;
    this.age=this.lastMove=this.catches=this.anger=this.tired=0;
    this.lure={x:268,y:199};
    this.handle={x:268,y:162};
    this.dx=this.dy=this.speed=this.charge=this.rub=0;
    this.happyUntil=this.resultUntil=this.restUntil=this.sootheAfter=this.furyUntil=0;
    this.lastAttempt=-2;
    this.event=0;
    this.phase=null;
    this.engaged=false;
    this.tapped=this.eager=false;
    this.face={x:210,y:121,r:54};
    this.chest={x:210,y:199,r:57};
  }
  get expired(){return this.path.done;}
  returnHome(){
    this.phase=null;this.engaged=this.tapped=this.eager=false;this.charge=this.anger=this.tired=this.furyUntil=this.happyUntil=0;
    if(!this.path.goal && !this.path.x && !this.path.y)this.path.stance=this.phaseStance||0;
    this.path.home();
  }
  get happy(){return this.age<this.happyUntil;}
  get resting(){return this.age<this.restUntil;}
  get angry(){return !this.happy && !this.path.returning && this.age<this.furyUntil;}
  get label(){
    if(this.happy)return this.result==='pat'?'蹭蹭你':'抓住啦';
    if(this.angry && this.age<this.resultUntil)return this.anger>.7?'又扑空了！':'扑空，哼！';
    if(this.phase)return this.age-this.phase.start<.31?'瞄准啦':this.phase.pair?'抱住它':'扑过去';
    if(this.path.returning)return '走回键盘';
    if(this.path.goal)return this.path.tension>.22?'蓄力中':'追羽毛';
    if(this.angry)return '哼！摸摸我';
    if(this.resting)return '歇一会儿';
    if(!this.engaged)return '移动鼠标逗猫';
    if(this.charge>.08)return '盯住了';
    if(this.age-this.lastMove>5)return '再摇一摇';
    return this.anger>.36?'想抓住它':'好奇盯梢';
  }
  move(p,tap=false){
    if(!p||this.path.returning)return;
    p=this.path.local(p);
    if(!Number.isFinite(p?.x)||!Number.isFinite(p?.y))return;
    const x=clamp(p.x,-30000,30000),y=clamp(p.y,-30000,30000);
    if(!tap&&this.engaged&&Math.hypot(x-this.handle.x,y-this.handle.y)<.1)return;
    this.engaged=this.eager=true;
    this.tapped=this.tapped||tap;
    this.handle.x=x;this.handle.y=y;
    this.lastMove=this.age;
  }
  // A gravity-loaded cord. Substeps keep the spring stable at 15 Hz and
  // a hard radius prevents violent pointer jumps stretching it across a screen.
  swing(dt){
    const {handle:h,lure:q}=this,px=q.x,py=q.y;
    // Until the paw lets go, the bell follows the paw instead of gravity.
    if(this.phase?.grip && this.age-this.phase.start<.94){
      if(dist(h,q)<cordLength+3){this.speed=0;return}
      this.phase.grip=false;
    }
    const target=h.y+37;
    if(this.reduced){q.x=h.x;q.y=target}
    else{
      const n=Math.ceil(dt*120),step=dt/n;
      for(let i=0;i<n;i++){
        this.dx+=(145*(h.x-q.x)-9*this.dx)*step;
        this.dy+=(226*(target-q.y)-14*this.dy)*step;
        q.x+=this.dx*step;q.y+=this.dy*step;
        const d=dist(q,h);
        if(d>cordLength){
          const ux=(q.x-h.x)/d,uy=(q.y-h.y)/d;
          q.x=h.x+cordLength*ux;q.y=h.y+cordLength*uy;
          const v=Math.max(0,this.dx*ux+this.dy*uy);
          this.dx=clamp(this.dx-v*ux,-450,450);this.dy=clamp(this.dy-v*uy,-450,450);
        }
      }
    }
    this.speed=damp(this.speed,Math.min(950,Math.hypot(px-q.x,py-q.y)/dt),16,dt);
  }
  swat(x,y,elapsed=0,chase=false){
    this.phase={start:this.age-elapsed,x,y,side:x<this.chest.x?-1:1,chase,resolved:false};
    // The paws meet to cup a frontal catch. A sideways tap has a planted
    // supporting foreleg so the reaching arm doesn't clip the opposite paw.
    this.phase.pair=Math.abs(x-this.chest.x)<this.chest.r*(chase?.73:.52);
    this.lastAttempt=this.phase.start;
    this.charge=this.rub=0;
    this.tired=clamp(this.tired+(chase?.17:.21));
    this.tapped=false;
  }
  resolve(result){
    this.event++;
    this.result=result;
    this.resultUntil=this.age+.82;
    this.charge=this.rub=0;
    this.tapped=false;
    if(result==='miss'){
      // A single failed swipe must read as a sulk. Escaping again makes
      // the ears flatten harder and the tail bristle for longer.
      this.missedAt=this.age;
      this.anger=clamp(this.anger+.46);
      this.furyUntil=this.age+1.19+this.anger*1.48;
      this.sootheAfter=this.age+.56;
    }else{
      this.eager=false;
      this.sootheAfter=this.age+1.3;
      if(result==='catch'){this.catches++;this.caughtAt=this.age}
      this.happyUntil=this.age+(result==='pat'?1.02:.98);
      this.anger=0;
      this.furyUntil=0;
      if(result==='pat')this.tired=Math.max(0,this.tired-.28);
    }
  }
  step(seconds){
    const dt=clamp(seconds,0,.1);
    if(!dt)return;
    this.age+=dt;
    if(this.path.goal){
      const route=this.path.goal;
      this.path.step(dt,this);
      if(this.path.returning)return;
      this.swing(dt);
      // Running straight into a swat is one attempt, including when the
      // player has already whisked the feather away by the time we land.
      const end=route.elapsed-route.prep-route.duration;
      if(!this.phase && end>=0){
        const base=route.chest;
        const reachable=dist(this.lure,base)<base.r*1.56;
        const x=reachable?this.lure.x:base.x+route.side*36;
        const y=reachable?this.lure.y:base.y-6;
        this.swat(x,y,end,true);
        this.phase.side=x<base.x?-1:1;
        this.eager=!reachable && this.eager;
      }
      return;
    }
    this.swing(dt);
    const {lure,age,face,chest}=this;
    const arm=dist(lure,chest)/chest.r;
    const nearFace=dist(lure,face)/face.r;
    const brushing=nearFace<.93&&this.speed<166;
    const active=age-this.lastMove<1.7;
    const tap=this.tapped;this.tapped=false;
    if(this.phase){
      // Resolve from the actual paw after posing, with a deadline even
      // when a render is skipped, obstructed or running in power-save.
      const f=age-this.phase.start;
      if(!this.phase.resolved && f>missTime+.1){
        this.phase.resolved=true;
        this.resolve('miss');
      }
      if(f>=(this.phase.grip?1.28:.99)){
        this.phase=null;
        if(this.tired>.88){this.restUntil=age+2.7;}
      }
      return;
    }
    this.tired=Math.max(0,this.tired-dt*(this.resting?.29:.045));
    this.anger=Math.max(0,this.anger-dt*(this.angry?.017:active?.046:.11));
    if(!this.engaged||this.happy)return;
    // Let the lure settle against a cheek before charging a swat.
    const cheek=Math.hypot(this.handle.x-face.x,this.handle.y+37-face.y)<face.r*.89;
    if(!tap&&cheek&&nearFace<1.3&&(!brushing||age-this.lastMove>.53||age<=this.sootheAfter)){
      this.rub=0;
      this.charge=0;
      return;
    }
    if((brushing||tap&&nearFace<1.1)&&age>this.sootheAfter && age-this.lastMove<.53){
      this.charge=0;
      this.rub+=dt;
      if(this.rub>=.32||tap)this.resolve('pat');
      return;
    }
    this.rub=0;
    if(this.resting||age<this.resultUntil||!this.eager||(!this.path.limit&&arm>4.55)||age-this.lastAttempt<1.24){
      this.charge=Math.max(0,this.charge-dt*1.8);
      return;
    }
    // Waving the toy builds anticipation. A motionless cursor cannot farm catches.
    const intent=(arm<1.68?2.35:1.95)+Math.min(330,this.speed)*.0032;
    this.charge=clamp(this.charge+dt*intent+(tap?1:0));
    if(this.charge>=1){
      this.eager=false;
      // A tap can arrive before the pendulum settles. Commit to its resting
      // point, not the previous pointer position. A moving feather can still
      // escape during the wind-up and requires actual screen-space contact.
      const aim=tap?{x:this.handle.x,y:this.handle.y+37}:lure;
      if(dist(aim,chest)>1.31*chest.r&&this.path.approach(aim,chest)){
        this.charge=0;this.tired=clamp(this.tired+.11);
        return;
      }
      this.swat(aim.x,aim.y);
    }
  }
}

// The 3D pose owns neither a second cat nor any of its materials. Aim through
// the current camera, then constrain the wrist relative to the true shoulder.
export function wandMotion({THREE,head,cat,camera,paws,shoulders},s){
  const v=()=>new THREE.Vector3(),a=v(),b=v(),origin=v(),direction=v(),target=v(),root=v();
  const unit=s.reduced?.14:1;
  const project=(position,out)=>{
    a.copy(position).project(camera);
    out.x=(a.x+1)*210;out.y=(1-a.y)*170;
  };
  const wrist={x:0,y:0};
  let x0=0,dx=0;
  return {
    L:v(),R:v(),wand:true,gait:s.path,shift:0,hop:0,crouch:0,lean:0,lick:0,anger:0,
    turn:0,nod:0,tilt:0,gazeX:0,gazeY:0,tailBeat:0,blink:false,content:false,
    step(seconds){
      const dt=clamp(seconds,0,.1);
      s.step(dt);
      const {age:t,lure:q,chest,face,phase:p}=s;
      const tx=clamp((q.x-face.x)/face.r,-1.6,1.6),ty=clamp((q.y-face.y)/face.r,-1.32,1.72);
      const m=s.happy?ease(s.happyUntil-.88,s.happyUntil-.46,t)*(1-ease(s.happyUntil-.31,s.happyUntil,t)):0;
      const f=p?t-p.start:-1;
      const gather=ease(0,.31,f)*(1-ease(.31,.48,f))*(p?.chase?.45:1);
      const u=clamp((f-.3)/.43), arc=4*u*(1-u);
      const land=ease(.6,.75,f)*(1-ease(.75,.98,f));
      if(p&&p.x0===undefined){
        x0=p.x0=this.shift;
        const reach=clamp((p.x-chest.x)/chest.r,-3,3);
        dx=s.path.limit?0:clamp(x0+clamp(reach*.55,-1.38,1.38)*unit,-1.48,.84)-x0;
      }
      if(p)this.shift=x0+dx*ease(.31,.7,f);
      else if(t-s.lastMove>2.5)this.shift=damp(this.shift,0,2.2,dt);
      const sulk=s.angry?ease(0,.24,s.furyUntil-t):0;
      const sinceMiss=t-(s.missedAt??-10);
      const recoil=unit*sulk*ease(0,.125,sinceMiss)*(1-ease(.17,.47,sinceMiss));
      const lash=unit*sulk*ease(.12,.29,sinceMiss)*(1-ease(.49,.86,sinceMiss));
      this.lash=.61*lash*sin(19*(sinceMiss-.195));
      this.anger=sulk*(.51+s.anger*.49);
      const gait=s.path;
      gait.clock=t;
      gait.brush=damp(gait.brush||0,this.anger*(s.reduced?.29:.94),9,dt);
      this.content=s.happy;
      this.blink=m>.22||s.resting&&!s.angry&&sin(t*3)>.17;
      this.gazeX=clamp(tx*1.28,-1,1);
      this.gazeY=clamp(-ty*1.29,-1,1);
      this.turn=tx*.287*(1-.78*m)*(1-.67*recoil);
      this.nod=ty*.195+.1*gather+.13*s.tired-m*.22+.118*this.anger+.135*recoil;
      this.tilt=-tx*.074+unit*(.11*m*sin(13*t)+.036*sin(t*4)*(1-arc)+.093*sulk*sin(t*10.4));
      this.lean=unit*clamp(-.016*tx-.048*arc*(p?.side||1)+.024*gather*sin(26*t),-.083,.083);
      this.hop=unit*arc*(.135+.177*clamp(-ty+.83));
      this.crouch=unit*(.16*s.charge+.79*gather+.47*land+(s.resting?.32:.04));
      this.tailBeat=unit*(lash*5+s.charge*3+gather*6+arc*3+m*2+gait.tension*7+gait.stride*2);
      this.wiggle=unit*gather*sin(37*f);
      this.grow=ease(0,.35,t)*(1-(gait.returning?ease(.26,.64,gait.goal?gait.goal.elapsed-gait.goal.prep-gait.goal.duration:.64):0));
      s.phaseStance=.67*gather;
      this.hunt=p?.chase?0:gather;
      if(gait.returning || gait.goal&&!p){
        this.turn=clamp(gait.lead-.325*sin(gait.yaw),-.59,.59);
        this.nod=(.074+.056*gait.tension)*gait.stance;
        this.tilt=.024*sin(gait.phase);
        this.lean=0;
        this.gazeX=clamp(gait.lead*2.2,-1,1);
        this.gazeY=gait.returning?0:clamp(-ty*.37,-.46,.5);
        this.crouch=.27*gait.tension;
        if(gait.returning)this.anger=0;
      }
    },
    place(){
      camera.updateMatrixWorld(true);
      cat.updateWorldMatrix(true,false);
      head.getWorldPosition(b);project(b,s.face);
      b.addScaledVector(a.setFromMatrixColumn(camera.matrixWorld,0),.95*head.getWorldScale(root).x);
      s.face.r=clamp(Math.abs((b.project(camera).x+1)*210-s.face.x),32,82);
      cat.localToWorld(b.set(0,1,.81));project(b,s.chest);
      cat.localToWorld(b.set(1,1,.81));
      s.chest.r=clamp(Math.abs((b.project(camera).x+1)*210-s.chest.x),38,77);
      const p=s.phase,f=p?s.age-p.start:-1;
      const pre=ease(.04,.32,f)*(1-ease(.34,.5,f));
      const grasp=p?.grip?ease(.49,.76,f)*(1-ease(.95,1.19,f)):0;
      const hit=ease(.28,.49,f)*(1-(p?.grip?ease(.96,1.25,f):ease(.72,.97,f)));
      for(const side of [-1,1]){
        const key=side<0?'L':'R',hand=this[key];
        const shoulder=shoulders?.[key];
        const span=clamp(Math.abs(shoulder?.x||.41),.31,.55);
        hand.set(side*span,.16,.692);
        if(!p)continue;
        if(side!==p.side&&!p.pair){
          hand.y+=unit*(.142*hit+.308*grasp);
          hand.z+=unit*(.113*hit+.179*grasp);
          hand.x-=side*.156*grasp;
          continue;
        }
        hand.x+=side*(p.pair?.098:.146)*pre;
        hand.y+=(p.pair?.415:.512)*pre;
        if(hit<=0)continue;
        camera.getWorldPosition(origin);
        cat.worldToLocal(origin);
        direction.set(p.x/210-1,1-p.y/170,0).unproject(camera);
        cat.worldToLocal(direction).sub(origin);
        if(Math.abs(direction.z)<.0001)continue;
        target.copy(origin).addScaledVector(direction,(1.19-origin.z)/direction.z);
        if(p.pair){
          // Open around the plume before closing. Maintain a small clearance
          // between the pads at the wrist, even when the plume is centered.
          target.x+=side*(.34-.119*ease(.34,.52,f));
          if(side!==p.side)target.y-=.053;
        }
        target.x=side*clamp(side*target.x,.215,1.36);
        target.y=clamp(target.y,.215,1.71);
        target.z=1.19;
        b.set(side*span,(shoulder?.y||1.24)*(1-this.crouch*.16),.1);
        target.sub(b).clampLength(.6,1.51).add(b);
        // Curl the paw and draw the trophy close for a beat before release.
        if(grasp)target.lerp(b.set(side*.27,.75,.98),grasp*.59);
        hand.lerp(target,hit);
      }
    },
    afterPaws(){
      const p=s.phase;
      if(!p||s.path.returning)return;
      const f=s.age-p.start;
      if(f<strikeTime || p.resolved&&!p.grip)return;
      // Use the final rendered foot, including the gait blend, reach limits,
      // camera scale and joint smoothing. Never credit an intended hit.
      const locate=side=>{
        cat.localToWorld(b.copy(paws[side<0?'L':'R'].pos));
        project(b,wrist);
        return dist(wrist,s.lure);
      };
      if(!p.resolved && p.pair){
        const near=locate(p.side),other=locate(-p.side);
        p.owner=other<near?-p.side:p.side;
      }
      locate(p.owner||p.side);
      if(!p.resolved){
        const touch=dist(wrist,s.lure)<=clamp(.44*s.chest.r,18,27);
        if(!touch && f<missTime)return;
        p.resolved=true;
        p.grip=touch;
        s.resolve(touch?'catch':'miss');
      }
      if(p.grip&&f<.94){
        // The cord can go slack, but a tug frees the plume straight away.
        wrist.y+=5; // leave the claw visible over the bell
        const reach=dist(s.handle,wrist);
        if(reach>cordLength+9){p.grip=false;return}
        const pull=Math.min(1,cordLength/Math.max(1,reach));
        s.lure.x=s.handle.x+(wrist.x-s.handle.x)*pull;
        s.lure.y=s.handle.y+(wrist.y-s.handle.y)*pull;
        s.dx=s.dy=0;
      }
    },
    dispose(){s.path.close()}
  };
}
