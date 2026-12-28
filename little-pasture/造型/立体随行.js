// 姿势与定位分开计算。坐标跟当前热点走，只有追赶距离、转身与关节带惯性。
// Path 的数值与桌面端/追随轨迹.cs 镜像。+Z 朝向观察者，对应屏幕向下。
const LambRun=(()=>{
  const {sin,cos,hypot,exp,atan2,abs,min,max,PI}=Math;
  const {clamp,ease}=K1;
  const tau=PI*2,arc=a=>atan2(sin(a),cos(a));
  const blend=(dt,k)=>1-exp(-dt*k);
  // The click point is never filtered. Feet stay planted inside their
  // reach. Only the excess distance pulls the animal toward the cursor.
  class Path{
    constructor(){this.reset()}
    reset(){
      this.ready=false;this.activity=0;this.energy=0;this.step=0;
      this.speed=0;this.bearing=0;this.yielding=null;this.locked=false;this.awake=-10;
    }
    hold(){
      this.locked=true;this.speed=this.activity=this.energy=0;this.yielding=null;
    }
    release(t){
      if(!this.locked)return;
      this.locked=false;this.awake=this.lastMove=this.t=t;
      this.rejoin=hypot(this.px-this.x,this.py-this.y);
    }
    advance(x,y,z,t,bounds,quiet=false){
      if(this.locked){this.t=t;this.px=x;this.py=y;return this}
      const [l,top,r,b]=bounds;
      const side=min((r-l)/2,.602*z+3),up=min((b-top)*.55,.741*z+4);
      const down=min(b-top-up,.536*z+3);
      const left=l+side,right=r-side,ceiling=top+up,floor=b-down;
      const limitX=u=>clamp(u,left,right),limitY=u=>clamp(u,ceiling,floor);
      const reach=6+.53*z;
      const fresh=!this.ready;
      const dt=fresh?1/60:clamp(t-this.t,0,.052);
      const travel=fresh?0:hypot(x-this.px,y-this.py);
      if(fresh){
        this.x=limitX(x);
        this.y=limitY(y-reach>=ceiling?y-reach:y+.73*z+7);
        this.bearing=atan2(x-this.x,y-this.y);this.lastMove=t;
      }
      this.t=t;this.px=x;this.py=y;this.ready=true;
      if(travel>.1){this.lastMove=t;this.yielding=null}
      this.x=limitX(this.x);this.y=limitY(this.y);
      let dx=x-this.x,dy=y-this.y,d=hypot(dx,dy);
      // A reversal can carry the real cursor right across the sheep.
      // Only if the cursor then rests on its face, take one gentle step
      // to uncover it. Never orbit or push away from a moving target.
      if(!this.yielding&&t-this.lastMove>.37&&d<.42*z+3){
        const sign=this.x<=x?-1:1;
        let tx=limitX(x+sign*reach);
        if(abs(tx-x)<reach-.5)tx=limitX(x-sign*reach);
        this.yielding=[tx,limitY(y)];
      }
      if(this.yielding){
        dx=this.yielding[0]-this.x;dy=this.yielding[1]-this.y;d=hypot(dx,dy);
        if(d<.25)this.yielding=null;
      }
      let gap=max(0,d-(this.yielding?0:reach));
      if(gap<(this.speed>1?.22:2.66))gap=0;
      const rate=this.yielding?11:24+19*clamp(gap/(2.8*z));
      const desire=dt>0?gap*blend(dt,rate)/dt:0;
      this.speed+=((this.yielding?min(desire,3.6*z):desire)-this.speed)*blend(dt,desire<this.speed?89:58);
      let take=gap>0?min(gap,this.speed*dt):0;
      // After a tumble a distant target needs a short accelerating run.
      const wake=t-this.awake;
      if(wake>=0&&wake<.82){
        const burst=max(9*z,1.52*this.rejoin/clamp(.18+this.rejoin/2600,.24,.76));
        take=min(take,dt*burst*ease(wake/.125));
        if(gap<1&&wake>.16)this.awake=-10;
      }
      if(gap===0)this.speed=0;
      const x0=this.x,y0=this.y;
      if(take>0){
        this.x=limitX(x0+dx*(take/d));this.y=limitY(y0+dy*(take/d));
      }
      const vx=this.x-x0,vy=this.y-y0,walk=hypot(vx,vy);
      if(walk>.0001)this.bearing=atan2(vx,vy);
      const pace=dt>0?walk/(dt*z):0;
      const drive=quiet?0:clamp(pace/1.53);
      this.activity+=(drive-this.activity)*blend(dt,drive>this.activity?26:15);
      this.energy+=(clamp(pace/10.5)-this.energy)*blend(dt,17);
      // Footfalls are distance driven. Limit their rate when crossing an
      // entire monitor so that fast motion remains readable at 30 Hz.
      if(!quiet)this.step=(this.step+min(walk*5.25/z,dt*19.8))%tau;
      return this;
    }
    place(sprite,x,y,stamp,quiet=false){
      if(stamp&&stamp<sprite.lastStamp)return false;
      if(stamp)sprite.lastStamp=stamp;
      sprite.pointerX=x;sprite.pointerY=y;
      this.advance(x,y,sprite.size,performance.now()/1000,[0,0,sprite.w,sprite.h],quiet);
      sprite.place(this.x,this.y);return true;
    }
  }
  // The head leads the turn, the hips follow on a shorter arc, the tail
  // and both ears lag behind. Each hoof uses its own phase on the 3D rig.
  class Rig{
    constructor(){this.yaw=-.28;this.head=0;this.turn=0;this.side=-1;this.bank=0;this.t=-1;this.sway=0}
    update(t,bearing,activity,energy,phase,quiet=false){
      const dt=this.t<0?1/60:clamp(t-this.t,.001,.085);
      this.t=t;
      const u=quiet?0:clamp(activity),v=quiet?0:clamp(energy);
      if(abs(sin(bearing))>.17)this.side=Math.sign(sin(bearing));
      const idle=this.side*(.338+.087*sin(t*1.43));
      const target=quiet?-.23:arc(idle+arc(bearing-idle)*ease(u*1.65));
      let delta=arc(target-this.yaw);
      if(abs(delta)>2.73&&abs(this.yaw)>1.02)delta=-Math.sign(this.yaw)*abs(delta);
      const amount=clamp(delta*blend(dt,8.9+u*7.1),-dt*12.8,dt*12.8);
      this.yaw=quiet?target:arc(this.yaw+amount);
      this.turn+=(clamp(amount/(dt*9),-1,1)-this.turn)*blend(dt,12);
      const lead=clamp(arc(target-this.yaw),-.74,.74);
      this.head+=(lead+.25*u*sin(this.yaw)-this.head)*blend(dt,23);
      this.bank+=(-this.turn*.108*u-this.bank)*blend(dt,10);
      this.sway+=(this.turn-this.sway)*blend(dt,5.8);
      const m=LambLife.state('idle',0,t,[0,0],quiet).m;
      m.name=u>.04?(v>.41?'run':'walk'):'idle';m.run=m.name==='run';
      m.phase=phase;m.pace=u*(.71+.51*v);
      m.head=quiet?0:this.head;m.turn=quiet?0:this.turn;
      m.gx=quiet?0:clamp(sin(bearing)*.65+lead,-1,1);
      m.gy=quiet?0:-.38+.41*u*cos(bearing);
      m.bow=quiet?0:-.074*(1-u)+u*(.066*v+.046*sin(2*phase-.91))+.039*cos(bearing);
      m.earWave=quiet?0:this.turn*2.67+sin(phase-.54)*u*.77;
      m.flick=quiet?0:u*(1.83*sin(2*phase-1.04)-.46*v)+1.47*K1.inOut(t%5.1,2.22,2.38,2.48,2.69);
      m.wag=quiet?0:-.46*this.sway+.175*sin(phase-.87)*u;
      m.tip=quiet?0:this.bank+.029*u*sin(phase+.5);
      m.rotor=quiet?-.25:t*1.6+phase;
      const pitch=quiet?0:.066+.084*u-.079*cos(this.yaw)*u+.018*u*sin(phase-.18);
      return {m,yaw:this.yaw,pitch};
    }
  }
  return {Path,Rig};
})();
