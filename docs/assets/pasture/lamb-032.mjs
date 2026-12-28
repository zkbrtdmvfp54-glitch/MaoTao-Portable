/* Little Pasture · pointer & portrait renderer 0.3.2
MIT License

Copyright (c) 2026 MaoTao-Portable Contributors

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
const {KittenMotion,moves}=K1;
/* Black-faced lamb: a true spherical volume, 3D joints and projected ink.
 * Model units: positive Y is up; nose points along positive Z. Output Y is down.
 * The pose clock comes from the v2.3.1 kitten, dimensions and landmarks are lamb-specific. */
const Sheep=(()=>{
  const {sin,cos,hypot,abs,sqrt,min,max,PI,atan2,pow}=Math,tau=2*PI;
  const clamp=(x,a=0,b=1)=>min(b,max(a,x)),mix=(x,y,t)=>x+(y-x)*t;
  const ease=x=>clamp(x)**2*(3-2*clamp(x));
  const ink='#373634',milk='#ffffff',cool='#e2e9e2';
  const profile={ear:1};
  const rect=(pts)=>{const x=pts.map(p=>p[0]),y=pts.map(p=>p[1]);return [min(...x),min(...y),max(...x),max(...y)]};
  const mid=(a,b)=>a.map((x,i)=>(x+b[i])*.5);
  // Closed, tangent-continuous paths. There is no per-pixel choice of material.
  function smooth(points){
    const p=new Path2D(),N=points.length;if(!N)return p;
    const v=mid(points[N-1],points[0]);p.moveTo(v[0],v[1]);
    for(let j=0;j<N;j++){
      const a=points[j],b=mid(a,points[(j+1)%N]);
      p.quadraticCurveTo(a[0],a[1],b[0],b[1]);
    }
    p.closePath();return p;
  }
  function circle(x,y,r){
    const p=new Path2D();p.arc(x,y,r,0,tau);return p;
  }
  function curve(map,segments,density=14){
    let [X,Y]=segments[0],points=[];
    for(let j=1;j<segments.length;j++){
      const [a,b,c,d,x,y]=segments[j];
      for(let k=0;k<density;k++){
        const u=k/density,v=1-u,m=v*v*v,n=3*u*v*v,h=3*u*u*v,r=u*u*u;
        points.push(map(m*X+n*a+h*c+r*x,m*Y+n*b+h*d+r*y));
      }
      X=x;Y=y;
    }
    return points;
  }
  const fleece=[];
  // Even, staggered latitude rings in local space. No longitudinal extension.
  for(const [lat,count,offset] of [[-90,1,0],[-59,6,.24],[-30,9,-.18],[0,11,.122],[29,10,-.09],[58,6,.35],[90,1,0]]){
    for(let i=0;i<count;i++){
      const a=tau*i/count+offset,b=lat*PI/180;
      const d=23.61+.28*sin(i*5.15+lat),r=10.49+.48*cos(2.1*i+lat);
      fleece.push([d*cos(b)*sin(a),d*sin(b),d*cos(b)*cos(a),r]);
    }
  }
  // A smooth radial envelope of the projected 3D wool tufts.
  const samples=Array.from({length:216},(_,i)=>[cos(i*tau/216),sin(i*tau/216)]);
  function envelope(cloud){
    const edge=cloud.filter(([x,y,z,r])=>x*x+y*y>(29.04-r)**2);
    return samples.map(([x,y])=>{
      let radius=30.55;
      for(const p of edge){
        const h=p[0]*y-p[1]*x, dis=p[3]*p[3]-h*h;if(dis<=0)continue;
        const r=x*p[0]+y*p[1]+sqrt(dis);
        const k=max(0,1.43-abs(radius-r));
        radius=max(radius,r)+k*k/5.72;
      }
      return [x*radius,y*radius];
    });
  }
  // The brow grows from the same volume as the fleece. The small tufts
  // draw only the fringe at the face. A much wider arc joins crown to nape.
  function crown(body,cap){
    const radii=body.map(([bx,by],i)=>{
      const [u,v]=samples[i];
      let r=hypot(bx,by);
      for(const [x,y,z,R] of cap){
        const e=x*v-y*u,d=R*R-e*e;
        if(d<0)continue;
        const t=x*u+y*v+sqrt(d),k=max(0,4.2-abs(t-r));
        r=max(r,t)+k*k/16.8;
      }
      return r;
    });
    return samples.map(([x,y],i)=>{
      let r=0;
      for(let j=-4;j<=4;j++)r+=radii[(i+j+radii.length)%radii.length]*(5-abs(j))/25;
      const base=hypot(body[i][0],body[i][1]);
      const v=mix(base,r,.20+.80*ease((radii[i]-base)/1.10));
      return [x*v,y*v];
    });
  }
  function rig(m,yaw,fit=profile){
    const t=m.time,f=m.phase,q=m.reduced?.1:1,nap=m.lie,gait=m.pace*(1-nap),dash=clamp((m.pace-.84)/.32);
    const roll=m.tuck||0,angle=m.roll||0,sg=sin(angle),cg=cos(angle);
    const hit=max(m.swatL,m.swatR),jump=m.name==='both'?hit:0,breath=sin(t*2.7)*q;
    const bob=(.73*(1-cos(2*f))+.16+max(0,sin(f+.44))*dash*2.8)*gait*q;
    const bleat=m.bleat??m.meow??0;
    const lift=(m.leap||0)+bob+.82*bleat*q+.43*breath+6.8*jump-4.38*nap-4.4*roll;
    const pitch=sin(.2055+(fit.pitch??0)),D=sqrt(1-pitch*pitch),baseYaw=yaw+m.turn*.026;
    const yawH=baseYaw-.295*sin(baseYaw)+.035*sin(2*baseYaw)+m.head*.52+.035*m.gx;
    const tilt=(sin(t*1.57)*.029+gait*sin(f-.6)*.042+.135*m.purr-.053*hit)*q-.192*nap-.078*sin(2*yaw);
    const bow=(m.bow||0)+(-.092*bleat*q+m.stretch*.15+nap*.28+.063*hit-.039*jump+.05*m.gy);
    function project(x,h,z,a=baseYaw){
      if(m.tip){const co=cos(m.tip),si=sin(m.tip),u=x*co-h*si;h=h*co+x*si;x=u}
      const v=h*cg-z*sg,w=h*sg+z*cg;
      const xx=x*cos(a)+w*sin(a),dd=w*cos(a)-x*sin(a);
      return [xx,-v*D+pitch*dd,dd*D+pitch*v];
    }
    function head(x,h,z){
      const u=x*cos(tilt)-h*sin(tilt),v=x*sin(tilt)+h*cos(tilt);
      return project(u,v*cos(bow)-z*sin(bow),v*sin(bow)+z*cos(bow),yawH);
    }
    const cloud=fleece.map(([x,h,z,r],i)=>[...project(x,h,z),r+.092*sin(2.7*t+.57*i)*q]);
    const body=envelope(cloud);
        // Local axes after posture, roll, head lead and camera pitch.
    // All facial dimensions are local. Depth is positive towards the viewer.
    const X=head(1,0,0),Y=head(0,-1,0),Z=head(0,0,1);
    const local=(x,y,z)=>[X[0]*x+Y[0]*y+Z[0]*z,X[1]*x+Y[1]*y+Z[1]*z,X[2]*x+Y[2]*y+Z[2]*z];
    const cap=[[...local(0,-8.42,22.85),14.49],...[1,-1].map(k=>[...local(k*9.48,-10.47,18.45),11.77])];
    // During an oblique roll the near temple opens out, exposing the wool
    // over the ear. At rest the brow flows into one continuous crown.
    const reveal=roll*ease((abs(sin(yawH))-.36)/.48)*ease(-sg/.355)*ease((cg+.61)/.50);
    const outline=crown(body,cap).map(([x,y],i)=>[mix(x,body[i][0],reveal),mix(y,body[i][1],reveal)]);
    const dot2=(v,n)=>v[0]*n[0]+v[1]*n[1];
    const dirs=Array.from({length:96},(_,i)=>[cos(i*tau/96),sin(i*tau/96)]);
    const signedPow=(x,e)=>Math.sign(x)*abs(x)**e;
    // A plump, forward-projecting superellipsoid. A slight shear offsets
    // the lower jaw. Its silhouette is the analytic support in the image plane.
    const rx=12.44,ry=12.32,rz=9.17,P=2.61,cy=1.51,cz=28.83;
    const A=1/(P-1),skew=.115;
    const faceLocal=(u,v,w)=>local(u,v+cy,w+cz+skew*v);
    const faceAt=(u,v)=>faceLocal(u,v,rz*max(0,1-abs(u/rx)**P-abs(v/ry)**P)**(1/P));
    function nzAt(u,v){
      const i=u/rx,j=v/ry,w=max(0,1-abs(i)**P-abs(j)**P)**(1/P);
      const dz=w**(P-1)/rz,dx=signedPow(i,P-1)/rx,dy=signedPow(j,P-1)/ry-skew*dz;
      return (X[2]*dx+Y[2]*dy+Z[2]*dz)/max(.0001,hypot(dx,dy,dz));
    }
    const faceCenter=faceLocal(0,0,0);
    const facePoints=dirs.map(n=>{
      const a=dot2(X,n)*rx,b=(dot2(Y,n)+skew*dot2(Z,n))*ry,d=dot2(Z,n)*rz;
      const L=(abs(a)**(1+A)+abs(b)**(1+A)+abs(d)**(1+A))**(-1/P);
      return faceLocal(rx*signedPow(a,A)*L,ry*signedPow(b,A)*L,rz*signedPow(d,A)*L);
    });
    // Eyelids and lips live on the visible surface. No billboarded eye sprites.
    const eyes=[];
    const du=-2.11*sin(yawH)*ease((abs(sin(yawH))-.45)/.42),dv=1.34*ease((Y[2]-.15)/.58);
    for(const sign of [-1,1]){
      const u=sign*5.0+.22*sin(yawH)+du,v=.37+.36*m.gy+dv;
      const p=faceAt(u,v),up=faceAt(u,v-1);
      eyes.push({u,v,p,sign,nz:nzAt(u,v),th:atan2(up[0]-p[0],p[1]-up[1])});
    }
    const lipX=du*.82,lipY=2.76+dv+.22*m.gy,nose=faceAt(lipX,lipY),noseNZ=nzAt(lipX,lipY);
    // Fleece around the skull sits at different depths from the nose and ears.
    const locks=[],cheeks=[],ears=[];
    for(const [x,y,z,r] of [[-14.73,-15.15,27.58,5.95],[-8.01,-12.81,30.8,5.62],[-.15,-12.37,32.3,6.0],[7.84,-12.96,30.52,5.88],[14.57,-15.13,27.54,6.11]]){
      const p=local(x,y,z);
      locks.push({p,r,x,crest:[p[0]*(.66+.34*reveal),p[1]*(.66+.34*reveal)]});
    }
    for(const sign of [-1,1]){
      for(const [x,y,z,r] of [[17.82,-5.19,26.71,6.25],[17.86,.24,26.35,6.11],[18.31,6.03,25.69,6.62]]){
        cheeks.push({p:local(sign*x,y,z),r,sign});
      }
      // The ear is swept from root to tip with nonzero depth at every section.
      // Along the bend it rotates backwards, folds inward and follows the gait.
      const spring=(m.flick||0)+(m.earWave||0)*sign+q*(1.36*bleat+.63*sin(t*3.74+sign)+1.27*gait*sin(f-.5*sign)+1.86*hit+1.51*m.purr)-1.93*nap;
      const length=(fit.ear??1)*(1-.46*roll);
      const lobes=[];
      for(let i=0;i<=14;i++){
        const a=i/14,b=sin(a*PI),root=mix(.68+.32*ease(a/.44),1,reveal),r=(.58+.42*(1-a)+.179*b)*root;
        const x=sign*(13.81+(fit.earShift??0)*(1-.76*roll)+.81*reveal+(12.09*a-.48*b-reveal*(.81*a+.14*b))*length);
        const y=-10.72+(fit.earDrop??0)*(1-.76*roll)+7.66*a+1.26*b+reveal*(-.95+.89*a+.15*b)-spring*a-.94*sign*sin(yawH)*a+.95*roll*a*cg;
        const z=mix(26.54-4.09*a+.58*b-roll*(1.83+1.46*a)+.70*roll*sg*a,
          28.31-5.47*a+.94*b-2.35*roll*a+.94*roll*sg*a,reveal)+1.16*a*cos(f)*gait;
        const p=local(x,y,z),h=1.01-1.03*a,ca=cos(h),sa=sin(h);
        const w=3.52*r,d=3.47*r;
        const V=local(-sign*sa*w,ca*w,0),U=local(sign*ca*2.81*root,sa*2.81*root,0),T=local(0,0,d);
        const aa=U[0]*U[0]+V[0]*V[0]+T[0]*T[0],bb=U[1]*U[1]+V[1]*V[1]+T[1]*T[1];
        const ab=U[0]*U[1]+V[0]*V[1]+T[0]*T[1],det=aa*bb-ab*ab;
        lobes.push({p,xx:bb/det,yy:aa/det,xy:-ab/det});
      }
      const base=lobes[0].p,bend=lobes[7].p,tip=lobes[14].p;
      // Project the swept ellipsoids, then solve each radial intersection.
      // This retains the concavity on the upper edge as the ear turns over.
      const path=dirs.map(([u,v])=>{
        let extent=0;
        for(const l of lobes){
          const x=l.p[0]-bend[0],y=l.p[1]-bend[1];
          const H=l.xx*u+l.xy*v,K=l.xy*u+l.yy*v;
          const aa=H*u+K*v,bb=x*H+y*K,cc=l.xx*x*x+2*l.xy*x*y+l.yy*y*y-1;
          const D=bb*bb-aa*cc;if(D<0)continue;
          const d=(bb+sqrt(D))/aa;
          const k=max(0,.38-abs(extent-d));
          extent=max(extent,d)+k*k/1.52;
        }
        return [bend[0]+u*extent,bend[1]+v*extent];
      });

      ears.push({points:path,base,bend,tip,sign});
    }

    const tailYaw=baseYaw+(m.wag||0)+.58*sin(baseYaw*2)+.052*sin(4.16*t)*q;
    const tail=project(0,11.99+q*1.06*sin(t*4.36+f),-31.58+3.78*roll,tailYaw);
    const pom=Array.from({length:90},(_,i)=>{
      const a=i*tau/90,r=6.84+.393*cos(7*a+t*.3)+.12*cos(a*3);
      return [tail[0]+cos(a)*r,tail[1]+sin(a)*r];
    });
        const feet=[];
    for(const sign of [-1,1]){
      for(const front of [true,false]){
        const on=front?(sign>0?m.swatL:m.swatR):0;
        const cycle=f/tau+(sign<0?.5:0)+(front?0:.29+.11*dash);
        const a=cycle-Math.floor(cycle),stance=.635-.18*dash;
        const sweep=a<stance?a/stance:1-(a-stance)/(1-stance);
        const travel=sin(PI*clamp((a-stance)/(1-stance)))**1.68;
        const spread=m.splay||0,kick=spread*sin(t*10.35+(front?0:1.94)+(sign<0?PI:0));
        const x=sign*(11.81+4.86*on+spread*(front?-3.93:11.6)+.84*kick)*(1-.27*nap-.25*roll),z=(front?12.93:-14.13)*(1-.43*nap-.26*roll);
        const dz=(1-2*sweep)*(6.18+dash*2.42)*gait*(1-roll);
        const knee=project(x*.86,-17.75,z*.77);
        const ankle=project(x,-26+spread*(front?-3.8:2.4)+1.52*kick+on*6.25+7.54*roll,z+dz*.42+on*4.5);
        const toe=project(x+on*sign*3.14,-36.29+spread*(front?-10.67:2.41)+3.31*kick+travel*gait*6.18+nap*11.47+roll*15.06+on*11.65+jump*2.2,
          z+dz+on*9.6+(front?1:-.46)*(m.reach||0));
        const vx=toe[0]-ankle[0],vy=toe[1]-ankle[1],L=max(1,hypot(vx,vy));
        const A=atan2(-vx,vy),lean=abs(m.tip||0)>.48?A:clamp(A,-.53,.53)*(1-roll)+roll*A;
        const B=cos(lean),C=sin(lean),width=1+.038*gait;
        const sole=max(0,-pitch)*(10.8+9.6*ease((toe[2]-21)/5))*ease((toe[2]-2)/9);
        function at(u,v){v+=sole*ease(1+v/8);return [toe[0]+u*width*B-v*C,toe[1]+u*width*C+v*B]}
        const l=clamp(9.23+.58*L,11.12,17.9);
        const points=curve(at,[
          [-4.4,-l],[-5.05,-l*.7,-5.71,-4.6,-4.93,-2.31],
          [-4.19,.05,-1.86,.05,.55,0],
          [4.86,-.12,5.54,-.94,5.28,-4.49],
          [5.03,-8.11,4.69,-l+.3,4.23,-l],
          [2.18,-l-1.6,-1.8,-l-1.6,-4.4,-l]
        ],10);
        feet.push({knee,ankle,toe,points,front,sign,on});
      }
    }
    feet.sort((a,b)=>a.toe[2]-b.toe[2]);
    const bounds=rect(outline.concat(pom,facePoints,...locks.map(({crest:p,r})=>[[p[0]-r,p[1]-r],[p[0]+r,p[1]+r]]),...feet.map(x=>x.points),...ears.map(x=>x.points)));
    const yShift=-lift;
    const joints={feet,ears,tail,head:faceAt(0,-10),face:faceAt(0,0),
       chest:project(0,0,12.2),back:project(0,0,-13.2),tufts:cloud,axes:[head(1,0,0),head(0,1,0),head(0,0,1)]};
    return {outline,reveal,cloud,eyes,facePoints,faceAt,faceCenter,nzAt,lipX,lipY,noseNZ,locks,cheeks,nose,pom,tail,feet,ears,joints,
        yaw,yShift,lift,roll,nap,bounds,bodyBounds:rect(body),woolBounds:rect(outline)};

  }
    // Hand-lettered 咩~ in strokes, including the two soft horns of 羊.
  // No font installation or OS fallback, also usable on a transparent export.
  function bleatLetters(c,font,age=0,reduced=false){
    c.save();
    const k=font/32,jig=reduced?0:sin(age*17);
    c.scale(k,k);
    c.rotate(-.062+.016*jig);
    c.lineCap='round';c.lineJoin='round';c.strokeStyle=ink;
    const brush=(width,plot)=>{c.lineWidth=width;c.beginPath();plot();c.stroke()};
    c.save();c.translate(-13.5,.2);
    brush(3.76,()=>{
      c.moveTo(-16.76,-4.58);c.quadraticCurveTo(-17.1,-6.58,-15.05,-6.73);
      c.lineTo(-11.97,-7.11);c.quadraticCurveTo(-9.37,-7.41,-9.52,-4.81);
      c.lineTo(-9.76,5.04);c.quadraticCurveTo(-9.8,7.19,-11.86,7.06);
      c.lineTo(-14.66,7.08);c.quadraticCurveTo(-16.63,7.19,-16.62,4.96);c.closePath();
    });
    brush(4.12,()=>{
      c.moveTo(-1.16,-14.92);c.quadraticCurveTo(-.15,-14.13,.63,-12.32);
      c.moveTo(10.14,-15.61);c.quadraticCurveTo(9.68,-14.1,7.95,-12.28);
    });
    brush(3.76,()=>{
      c.moveTo(-5.46,-7.36);c.quadraticCurveTo(3.9,-8.1,13.65,-7.36);
      c.moveTo(-3.84,-1.24);c.quadraticCurveTo(4.11,-1.98,12.09,-1.47);
      c.moveTo(-5.9,5.19);c.quadraticCurveTo(4.68,4.27,14.42,5.03);
    });
    brush(4.26,()=>{
      c.moveTo(4.35,-7.01);c.quadraticCurveTo(4.01,3.48,4.59,14.46);
    });
    c.restore();
    c.translate(0,1.3*jig);
    brush(4.08,()=>{
      c.moveTo(7.1,2.78);c.bezierCurveTo(9.44,-2.99,14.42,-3.12,18.11,.37);
      c.bezierCurveTo(22.88,4.81,27.75,3.51,30.75,-2.96);
    });
    c.restore();
  }

  // One vocal gesture drives breathing, the mouth and the speech balloon.
  // The audio player belongs to the host, so scrubbing or exporting a frame is silent.
  function speech(c,x,y,size,m,s,fit){
    const open=m.bleat??m.meow??0;
    if(open<=.001)return null;
    const tx=c.getTransform();
    const bounds=fit.viewport||[3,3,c.canvas.width/tx.a-3,c.canvas.height/tx.d-3];
    const [left,top,right,bottom]=bounds;
    const font=clamp(.074*size,14,86);
    const w=font*3.29,h=font*1.91,r=h*.49;
    const z=size/90,centre=y+s.yShift*z;
    let side=s.nose[0]<-1?-1:1;
    if(fit.hood && Math.abs(s.nose[0])>4)side*=-1;
    const reach=(fit.hood?.504:.364)*size+.23*w+.145*max(0,100-size);
    if(side>0&&x+reach+w*.5>right&&x-left>right-x)side=-1;
    else if(side<0&&x-reach-w*.5<left&&right-x>x-left)side=1;
    const vertical=centre-.124*size-h<top&&bottom-centre>centre-top?1:-1;
    const u=clamp(x+side*reach,left+w*.51,right-w*.51);
    const v=clamp(centre+vertical*(.286*size+.36*h+.133*max(0,120-size)),top+h*.53,bottom-h*.53);
    const strength=ease(open*2.5);
    const pop=.82+.18*strength+(m.reduced?0:.034*sin(PI*strength));
    const path=new Path2D(),L=-w/2,R=w/2,T=-h/2,B=h/2;
    path.moveTo(L+r,T);path.lineTo(R-r,T);
    path.arcTo(R,T,R,T+r,r);path.lineTo(R,B-r);path.arcTo(R,B,R-r,B,r);
    path.lineTo(-.045*w,B);
    path.bezierCurveTo(-.105*w,B+.13*h,-.19*w,B+.23*h,-.305*w,B+.25*h);
    path.quadraticCurveTo(-.32*w,B+.25*h,-.30*w,B+.21*h);
    path.quadraticCurveTo(-.235*w,B+.13*h,-.227*w,B);
    path.lineTo(L+r,B);path.arcTo(L,B,L,B-r,r);
    path.lineTo(L,T+r);path.arcTo(L,T,L+r,T,r);path.closePath();
    c.save();c.globalAlpha*=strength;c.translate(u,v);c.scale(pop,pop);
    c.save();c.scale(side,-vertical);
    c.lineJoin='round';c.lineWidth=clamp(size*.0042,1,5.5);
    c.fillStyle=milk;c.strokeStyle='#b5c3c6';
    c.fill(path);c.stroke(path);c.restore();
    bleatLetters(c,font,m.time,m.reduced);
    c.restore();
    return {text:'咩~',x:u,y:v,width:w*pop,height:h*pop,side,vertical};
  }

    function draw(c,x,y,size,m,yaw=m.yaw,mode='ink',fit=profile,rim=false){
    const s=rig(m,yaw,fit),z=size/90,small=1-ease((size-38)/64);
    c.save();c.translate(x,y);c.scale(z,z);c.lineCap='round';c.lineJoin='round';
    const fill=(p,color)=>{c.fillStyle=color;c.fill(p)};
    const stroke=(p,col,w)=>{c.lineWidth=w;c.strokeStyle=col;c.stroke(p)};
    if(rim){
      c.save();c.translate(0,35.1);c.scale(30.27,6.71);
      const shadow=c.createRadialGradient(0,0,.06,0,0,1);
      shadow.addColorStop(0,'rgba(28,29,36,.17)');shadow.addColorStop(1,'rgba(28,29,36,0)');
      fill(circle(0,0,1),shadow);c.restore();
    }
    c.translate(0,s.yShift);
    const outline=smooth(s.outline),tail=smooth(s.pom),feet=s.feet.map(f=>smooth(f.points)),ears=s.ears.map(e=>smooth(e.points));
    const mask=smooth(s.facePoints),locks=s.locks.map(({p,r})=>circle(...p.slice(0,2),r));
    const crests=s.reveal>0?s.locks.map(({crest:p,r})=>circle(p[0],p[1],r)):[];
    const wool=new Path2D(outline);
    for(const crest of crests)wool.addPath(crest);
    const outer=[tail,...feet,...ears,outline,mask,...crests];
    if(rim){
      for(const path of outer)stroke(path,milk,2*clamp(1.36/z,1.79,3.7));
    }
    if(mode==='silhouette'){
      for(const path of outer)fill(path,ink);
      c.restore();return s;
    }
    if(mode==='rig'){
      for(const [u,v,d,r] of s.cloud){
        if(d<-3)continue;
        const path=circle(u,v,r);fill(path,'rgba(251,209,110,.115)');stroke(path,'rgba(122,69,16,.3)',.23);
      }
      const guide=(pts,col)=>{
        const path=new Path2D();for(const a of pts)path.lineTo(...a.slice(0,2));
        stroke(path,col,.7);
        for(const a of pts)fill(circle(a[0],a[1],1.15),col);
      };
      const {joints:j}=s;
      stroke(outline,'#9b6232',.6);
      guide([j.tail,j.back,j.chest,j.head,j.face],'#8b6439');
      for(const a of j.feet)guide([a.front?j.chest:j.back,a.knee,a.ankle,a.toe],a.front?'#1e7667':'#bc664f');
      for(const a of j.ears)guide([j.head,a.base,a.bend,a.tip],'#57508c');
      stroke(smooth(s.facePoints),'#906127',.46);for(const a of s.eyes)fill(circle(a.p[0],a.p[1],1.35),'#613c1a');
      c.restore();return s;
    }
    const mint=rim?'#dce5e6':cool;
    const pom=()=>{
      c.save();c.clip(tail);fill(tail,mint);c.translate(-.36,-1.38);fill(tail,milk);c.restore();
      if(rim)stroke(tail,'#c5d2db',clamp(.86/z,.32,1.75));
    };
    pom();
    const footInk=s.feet.map(f=>{const light=c.createLinearGradient(f.knee[0],f.knee[1],f.toe[0],f.toe[1]);light.addColorStop(0,"#252527");light.addColorStop(.68,f.toe[2]<0?"#302f31":"#444140");light.addColorStop(1,f.toe[2]<0?"#29292b":"#373534");return light});
    feet.forEach((p,i)=>fill(p,footInk[i]));
    ears.forEach(p=>fill(p,ink));
    fill(mask,ink);crests.forEach(p=>fill(p,milk));
    // A single white fleece, with one cool reflected edge under the belly.
    fill(outline,mint);
    c.save();c.clip(outline);
    c.save();c.translate(-.47,-1.72);fill(outline,milk);c.restore();
    c.restore();
    const volume=c.createRadialGradient(-11,-15,3,-6,-8,43);
    volume.addColorStop(0,"#fffefa00");volume.addColorStop(.40,"#fffffb00");
    volume.addColorStop(.72,"#c4dadd2c");volume.addColorStop(.92,"#c3d9d65b");volume.addColorStop(1,"#b6d2d07c");
    fill(outline,volume);
    if(s.tail[2]<0){
      c.save();c.clip(tail);stroke(outline,mint,1.03);c.restore();
    }
    if(rim)stroke(outline,'#c7d4dd',clamp(.84/z,.26,1.84));
    if(s.tail[2]>=0){
      stroke(tail,mint,1.31);pom();
    }
    // Only the visible part of a moving hoof crosses the wool contour.
    s.feet.forEach((f,i)=>{
      const h=ease((f.toe[2]+2)/18)*(1-ease(s.roll/.79));
      if(h<=0)return;
      const path=new Path2D();path.rect(-55,-55,110,110);
      const shrink=1-h*(.096+.31*f.on);
      path.addPath(smooth(s.outline.map(([x,y])=>[x*shrink,y*shrink])));
      c.save();c.clip(path,'evenodd');fill(feet[i],footInk[i]);c.restore();
    });
        // Contact shadows stay on the fleece. The exposed edge of an ear or
    // muzzle still has its own silhouette when it crosses the body contour.
    const nz=s.joints.axes[2][2];
    const front=(e)=>e.bend[2]>0&&e.bend[2]>s.faceCenter[2]+.65;
    const shade=(path,color,dx,dy)=>{
      c.save();c.clip(outline);c.translate(dx,dy);fill(path,color);c.restore();
    };
    const fillEar=(ear,i)=>{
      const p=ears[i];
      c.save();if(ear.bend[2]<10){
        const trim=new Path2D();trim.rect(-60,-60,120,120);
        const k=1-ease(ear.bend[2]/10);
        trim.addPath(smooth(s.outline.map(([x,y])=>[x*k,y*k])));
        c.clip(trim,'evenodd');
      }
      if(ear.bend[2]>0)shade(p,'#e2e9e3',.25,.83);
      fill(p,'#292827');
      c.save();c.clip(p);
      const grad=c.createLinearGradient(ear.base[0],ear.base[1],ear.tip[0],ear.tip[1]);
      grad.addColorStop(0,'#302f2d');grad.addColorStop(.64,'#3f3e3c');grad.addColorStop(1,ink);
      c.translate(-.27,-.72-.85*abs(s.joints.axes[1][2]));
      fill(p,grad);c.restore();
      const l=s.locks[i===0?0:4];
      c.clip(wool);c.clip(p);fill(circle(l.p[0],l.p[1],l.r+.27),milk);c.restore();
    };
    s.ears.forEach((e,i)=>{if(e.bend[2]>0&&!front(e))fillEar(e,i)});
    const tuft=(path,bright=mint,d=1.15)=>{
      fill(path,bright);c.save();c.clip(path);c.translate(-.31,-d);fill(path,milk);c.restore();
    };
    // Depth order when the forehead goes behind the muzzle in a somersault.
    for(let i=0;i<s.locks.length;i++){
      const l=s.locks[i];
      if(l.p[2]>0&&l.p[2]<s.faceCenter[2]-3.4){c.save();c.clip(wool);tuft(locks[i],milk);c.restore();}
    }
    if(nz>0){
      c.save();
      if(nz<.68){
        const cut=new Path2D();cut.rect(-68,-68,136,136);
        const q=1-ease(nz/.68);cut.addPath(smooth(s.outline.map(([x,y])=>[x*q,y*q])));
        c.clip(cut,'evenodd');
      }
      for(const {p,r} of s.cheeks){
        if(p[2]>0&&p[2]>s.faceCenter[2]-1.9){
          const omit=new Path2D();omit.rect(-66,-66,132,132);omit.addPath(circle(p[0],p[1],r));c.clip(omit,'evenodd');
        }
      }
      shade(mask,'#dfe7e1',.25,1.02);
      const [X,Y]=s.faceCenter;
      const [U,V]=s.nose;
      const light=c.createRadialGradient(X-1,Y-3,.4,X-.31,Y-1.7,14.1);
      light.addColorStop(0,'#3e3d3b');light.addColorStop(.55,ink);light.addColorStop(1,'#302f2e');
      fill(mask,'#2a2928');
      c.save();c.clip(mask);
      const depth=max(0,s.joints.axes[1][2]);
      c.translate(.23*(U-X)-.17,.18*(V-Y)-1.04-depth*2.36);
      fill(mask,light);
      c.restore();
      c.clip(mask);
      const blink=max(m.blink,m.purr*.98),thick=clamp(.67/z,.60,1.4);
      for(const a of s.eyes){
        const alpha=ease((a.nz-(a.sign*s.joints.axes[0][2]<-.25?.40:.12))/.153)*mix(ease((nz-.175)/.093),1,s.reveal);
        if(!alpha)continue;
        c.save();c.globalAlpha*=alpha;
        const rx=2.53+.44*small,ry=2.14+.54*small;
        const at=(u,v)=>s.faceAt(u+a.u+.24*m.gx,v+a.v+.11*m.gy);
        const path=new Path2D();
        if(m.dizzy>.36){
          for(let k=0;k<=46;k++){
            const a=k/46,A=a*13.6-m.time*5.34;
            path.lineTo(...at(cos(A)*a*rx,sin(A)*a*ry).slice(0,2));
          }
          stroke(path,milk,thick);
        }else if(blink>.77){
          path.moveTo(...at(-rx*.94,0).slice(0,2));
          path.quadraticCurveTo(...at(0,m.purr>.2?-2.02:2.38).slice(0,2),...at(rx*.94,0).slice(0,2));
          stroke(path,milk,thick);
        }else{
          for(let k=0;k<36;k++){
            const a=tau*k/36;
            path.lineTo(...at(rx*cos(a),ry*sin(a)*(1-blink)).slice(0,2));
          }
          path.closePath();stroke(path,milk,thick);
        }
        c.restore();
      }
      // A lamb's inverted triangular nose and short split upper lip. Keep
      // their junction fixed on the muzzle. Only the lower jaw moves.
      const call=Math.max(m.nibble||0,m.bleat??m.meow??0);
      if(s.noseNZ>.36){
        c.save();c.globalAlpha*=ease((s.noseNZ-.36)/.19);
        // At pointer sizes give the nose and lips enough coverage for a
        // single antialiased pixel without touching either eye ring.
        const mini=1-ease((size-36)/135),K=1+.71*mini;
        const offset=mini*(1.02+.38*mini);
        const at=(u,v)=>s.faceAt(s.lipX+u*K,s.lipY+v*K+offset).slice(0,2);
        const weight=clamp(.52/z,.32,1.18);
        const lip='#f9ede6',split=.75,corner=1.48;
        const open=call*(1+.075*sin(34*m.time));
        if(open>.02){
          const jaw=new Path2D(),d=1.36+1.04*open;
          jaw.moveTo(...at(-1.00,1.45));
          jaw.quadraticCurveTo(...at(-.28,1.22),...at(0,split));
          jaw.quadraticCurveTo(...at(.39,1.36),...at(1.00,1.46));
          jaw.bezierCurveTo(...at(.71,d),...at(.34,d+.035),...at(0,d+.035));
          jaw.bezierCurveTo(...at(-.52,d),...at(-.76,d-.05),...at(-1.00,1.45));
          jaw.closePath();
          c.save();c.globalAlpha*=ease(open*2.5);
          fill(jaw,'#231e1c');
          if(size>=110){
            c.save();c.clip(jaw);
            const tint=new Path2D();
            tint.moveTo(...at(-.84,d-.10));tint.quadraticCurveTo(...at(0,d-.74*open),...at(.84,d-.11));
            tint.lineTo(...at(.61,d+.1));tint.lineTo(...at(-.6,d+.1));tint.closePath();
            fill(tint,'#d99a92');c.restore();
          }
          stroke(jaw,lip,weight*.87);c.restore();
        }
        const lips=new Path2D();
        lips.moveTo(...at(0,-.08));
        lips.quadraticCurveTo(...at(-.02,.27),...at(0,split));
        lips.bezierCurveTo(...at(-.18,1.16),...at(-.75,corner-.01),...at(-1.34,corner));
        lips.moveTo(...at(0,split));
        lips.bezierCurveTo(...at(.20,1.14),...at(.72,corner+.01),...at(1.32,corner+.035));
        stroke(lips,lip,weight);
        const nose=new Path2D();
        nose.moveTo(...at(-.89,-.76));
        nose.bezierCurveTo(...at(-.69,-.99),...at(.61,-.98),...at(.86,-.78));
        nose.bezierCurveTo(...at(1.07,-.59),...at(.42,.005),...at(.12,.12));
        nose.quadraticCurveTo(...at(.02,.17),...at(-.12,.12));
        nose.bezierCurveTo(...at(-.55,-.10),...at(-1.04,-.54),...at(-.89,-.76));
        nose.closePath();fill(nose,'#efb4a8');
        if(size<96)stroke(nose,'#efb4a8',clamp(.27/z,.14,.65));
        c.restore();
      }
      c.restore();
    }
    s.ears.forEach((e,i)=>{if(front(e))fillEar(e,i)});
    const fringe=new Path2D();
    for(let i=0;i<s.locks.length;i++){
      const l=s.locks[i];
      if(l.p[2]>0&&l.p[2]>=s.faceCenter[2]-3.4)fringe.addPath(locks[i]);
    }
    c.save();c.clip(mask);c.translate(.24,1.13);fill(fringe,mint);c.restore();
    if(s.joints.axes[1][2]>.34&&nz>0){
      c.save();c.clip(mask);c.clip(outline);
      const H=s.joints.axes[1],d=9*ease((H[2]-.34)/.46);
      c.translate(-s.joints.axes[2][0]*d,-s.joints.axes[2][1]*d);fill(fringe,milk);c.restore();
    }
    c.save();c.clip(wool);fill(fringe,milk);c.restore();

    if(fit.wear)fit.wear(c,s);
    c.restore();s.bubble=speech(c,x,y,size,m,s,fit);return s;
  }

  return {draw,rig,profile};
})();

// 模型和小羊共用右手坐标。+Y 朝上，+Z 朝鼻尖。所有部件以各自的连接点为原点。
const SoftMesh=(()=>{
  const {sin,cos,PI,hypot,min,max,abs,round,floor,ceil,sqrt}=Math, tau=2*PI;
  const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
  const norm=a=>mul(a,1/(hypot(...a)||1));
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const zero=[0,0,0],xs=[1,0,0],ys=[0,1,0],zs=[0,0,1];
  const identity=[xs,ys,zs,zero];
  const dir=([a,b,c],[x,y,z])=>[a[0]*x+b[0]*y+c[0]*z,a[1]*x+b[1]*y+c[1]*z,a[2]*x+b[2]*y+c[2]*z];
  const point=(m,p)=>add(dir(m,p),m[3]);
  const join=(a,b)=>[dir(a,b[0]),dir(a,b[1]),dir(a,b[2]),point(a,b[3])];
  // Angles are in radians. Z is the tilt seen from the front.
  function basis(o=zero,[z=0,x=0,y=0]=zero,scale=1){
    const a=cos(z),b=sin(z),c=cos(x),d=sin(x),e=cos(y),f=sin(y);
    const s=typeof scale==='number'?[scale,scale,scale]:scale;
    return [mul([a*e-b*d*f,b*e+a*d*f,-c*f],s[0]),mul([-b*c,a*c,d],s[1]),
      mul([a*f+b*d*e,b*f-a*d*e,c*e],s[2]),o];
  }
  const clamp=x=>min(1,max(0,x));
  function spline(values,t){
    const u=clamp(t)*(values.length-1),i=min(values.length-2,floor(u)),f=u-i;
    const a=values[max(i-1,0)],b=values[i],c=values[i+1],d=values[min(i+2,values.length-1)];
    return b.map((v,k)=>v+.5*f*(c[k]-a[k]+f*(2*a[k]-5*v+4*c[k]-d[k]+f*(3*(v-c[k])+d[k]-a[k]))));
  }
  const channels=s=>[parseInt(s.slice(1,3),16),parseInt(s.slice(3,5),16),parseInt(s.slice(5,7),16)];
  function paint(color,shade,shine=0){
    const c=channels(color);
    return [...c,...(shade?channels(shade):c.map(x=>round(x*.81))),shine];
  }
  class Part {
    constructor(lod=0,frame=identity,move=null){
      this.lod=lod;this.frame=frame;this.move=move;
      this.children=[];this.coords=[];this.colors=[];this.faces=[];
    }
    part(o=zero,angles=zero,move=null,scale=1){
      const p=new Part(this.lod,basis(o,angles,scale),move);
      this.children.push(p);return p;
    }
    // Sample once. Analytic or smoothed vertex normals keep the cel shading
    // continuous along the seam of a closed surface.
    patch(color,w,h,fn,wrap=false,normal=null){
      const verts=this.coords,links=this.faces,start=verts.length/6;
      const W=max(4,round(w*[1,.74,.47][this.lod])),H=max(1,round(h*[1,.74,.5][this.lod]));
      const n=wrap?W:W+1,samples=[];
      for(let y=0;y<=H;y++)for(let x=0;x<n;x++)samples.push(fn(x/W,y/H));
      for(let y=0;y<=H;y++)for(let x=0;x<n;x++){
        const k=y*n+x,p=samples[k];
        let N;
        if(normal)N=normal(x/W,y/H,p);
        else {
          const i=y===0?1:y===H?H-1:y;
          const u=j=>sub(samples[j*n+(wrap?(x+1)%n:min(W,x+1))],samples[j*n+(wrap?(x+n-1)%n:max(x-1,0))]);
          let du=u(y);if(hypot(...du)<1e-6)du=u(i);
          N=cross(du,sub(samples[min(y+1,H)*n+x],samples[max(y-1,0)*n+x]));
        }
        verts.push(...p,...norm(N));
        this.colors.push(typeof color==='function'?color(x/W,y/H,p):color);
        if(y<H&&x<W){
          const a=start+k,b=start+y*n+(x+1)%n;
          links.push(a,b,a+n,b,b+n,a+n);
        }
      }
    }
    ball(c,o,r,ang=zero,n=0){
      const R=typeof r==='number'?[r,r,r]:r;
      n=n||max(12,min(36,ceil(9*sqrt(max(...R)))));
      const mat=basis(o,ang),xyz=(u,v)=>[sin(tau*u)*sin(PI*v),-cos(PI*v),cos(tau*u)*sin(PI*v)];
      this.patch(c,n,ceil(n*.56),(u,v)=>point(mat,xyz(u,v).map((x,i)=>x*R[i])),true,
        (u,v)=>dir(mat,xyz(u,v).map((x,i)=>x/R[i])));
    }
    lathe(c,profile,o=zero,stretch=1,n=40){
      this.patch(c,n,max(7,(profile.length-1)*4),(a,t)=>{
        const [r,h]=spline(profile,t);
        return add(o,[r*sin(a*tau),h,r*stretch*cos(a*tau)]);
      },true);
    }
    ring(c,o,rx,rz,r,n=44){
      this.patch(c,n,10,(u,v)=>{
        const a=tau*u,b=tau*v;
        return add(o,[(rx+r*cos(b))*sin(a),r*sin(b),(rz+r*cos(b))*cos(a)]);
      },true);
    }
    // Rotation-minimising cross sections for stems, handles, cords and tassels.
    tube(c,path,r=1,caps=true,n=10,steps=0){
      const at=t=>spline(path,t);
      const radius=(t,p)=>typeof r==='function'?r(t):p[3]??r;
      const t0=norm(sub(at(.01),at(0)));
      let guide=abs(t0[2])>.82?xs:zs,last=-1,p,X,Y;
      this.patch(c,n,steps||max(5,(path.length-1)*5),(u,t)=>{
        if(t!==last){
          p=at(t);const T=norm(sub(at(t+.002),at(t-.002)));
          X=norm(cross(T,guide));Y=norm(cross(X,T));guide=Y;last=t;
        }
        const a=u*tau;
        return add(p,mul(add(mul(X,sin(a)),mul(Y,cos(a))),radius(t,p)));
      },true);
      if(caps)for(const t of [0,1]){const p=at(t),R=radius(t,p);if(R>.04)this.ball(c,p.slice(0,3),R,zero,max(9,n))}
    }
    seal(){
      this.coords=new Float32Array(this.coords);this.faces=new Uint32Array(this.faces);
      this.screen=new Float32Array(this.coords.length);
      for(const c of this.children)c.seal();
      return this;
    }
  }
  return {Part,basis,dir,join,point,paint,identity,zero,clamp,spline,add,sub,mul,norm,cross,tau};
})();

// 无需 WebGL 或外部贴图。屏幕空间按实际饰品的外接矩形分配深度缓冲。
const WearPaint=(()=>{
  const {join,point,mul,zero,clamp,basis}=SoftMesh;
  const {abs,min,max,sqrt,ceil,floor,hypot,round}=Math;
  const tile=document.createElement('canvas'),ctx=tile.getContext('2d',{willReadFrequently:true});
  let width=0,height=0,img,pixels,depth,ox,oy,scale,cols,rows;
  function allocate(w,h){
    if(w>width||h>height||width*height>4e6&&w*h<8e5){
      width=tile.width=ceil(w/96)*96;height=tile.height=ceil(h/96)*96;
      img=ctx.createImageData(width,height);pixels=new Uint32Array(img.data.buffer);
      depth=new Float32Array(width*height);
    }
    cols=w;rows=h;
    for(let y=0;y<h;y++){
      const i=y*width;depth.fill(-1e5,i,i+w);pixels.fill(0,i,i+w);
    }
  }
  // Orthographic positions, screen-relative light, soft two-tone colour and a
  // short reflected edge. Compile each item's geometry once per level of detail.
  function project(obj,parent,state,parts,box){
    let M=join(parent,obj.frame);
    if(obj.move)M=join(M,obj.move(state));
    const [a,b,c,o]=M;
    if(obj.coords.length){
      const p=obj.coords,v=obj.screen,colors=obj.colors;
      const na=1/(a[0]**2+a[1]**2+a[2]**2),nb=1/(b[0]**2+b[1]**2+b[2]**2),nc=1/(c[0]**2+c[1]**2+c[2]**2);
      for(let i=0,k=0;i<p.length;i+=6,k++){
        const x=p[i],y=p[i+1],z=p[i+2];
        const X=v[i]=a[0]*x+b[0]*y+c[0]*z+o[0],Y=v[i+1]=a[1]*x+b[1]*y+c[1]*z+o[1];
        v[i+2]=a[2]*x+b[2]*y+c[2]*z+o[2];
        box[0]=min(box[0],X);box[1]=min(box[1],Y);box[2]=max(box[2],X);box[3]=max(box[3],Y);
        const u=p[i+3]*na,r=p[i+4]*nb,t=p[i+5]*nc;
        const A=a[0]*u+b[0]*r+c[0]*t,B=a[1]*u+b[1]*r+c[1]*t,C=a[2]*u+b[2]*r+c[2]*t;
        const inv=(C<0?-1:1)/sqrt(A*A+B*B+C*C+1e-12);
        const light=(-.41*A-.75*B+.53*C)*inv;
        const band=clamp((.135-light)*2.28);
        const shadow=band*band*(3-2*band)*.63+.29*clamp(1-light)+.065;
        const mat=colors[k];
        const glint=max(0,(-.36*A-.515*B+.78*C)*inv-.82);
        const shine=glint*glint*mat[6]*5.5;
        for(let j=0;j<3;j++){
          const main=mat[j]+shadow*(mat[j+3]-mat[j]);
          v[i+3+j]=main+(255-main)*shine;
        }
      }
      parts.push(obj);
    }
    for(const child of obj.children)project(child,M,state,parts,box);
  }
  // Triangle scan-conversion. Interpolate depth and colour over each covered run.
  function raster(part){
    const v=part.screen,f=part.faces;
    for(let i=0;i<v.length;i+=6){v[i]=v[i]*scale-ox;v[i+1]=v[i+1]*scale-oy}
    for(let k=0;k<f.length;k+=3){
      let i=f[k]*6,j=f[k+1]*6,l=f[k+2]*6,tmp;
      if(v[i+1]>v[j+1]){tmp=i;i=j;j=tmp}
      if(v[j+1]>v[l+1]){tmp=j;j=l;l=tmp}
      if(v[i+1]>v[j+1]){tmp=i;i=j;j=tmp}
      const x=v[i],y=v[i+1],xa=v[j]-x,ya=v[j+1]-y,xb=v[l]-x,yb=v[l+1]-y;
      const y0=ceil(y),y2=ceil(v[l+1]);
      if(y0>=y2)continue;
      const D=xa*yb-ya*xb;
      if(abs(D)<1e-7)continue;
      const beta=xb/yb,s1=ya===0?0:xa/ya,s2=yb===ya?0:(xb-xa)/(yb-ya);
      const h=yb/D,u=-ya/D,g=-xb/D,m=xa/D;
      const z=v[i+2],z1=v[j+2]-z,z2=v[l+2]-z;
      const dx=h*z1+u*z2,dy=g*z1+m*z2;
      const r=v[i+3],G=v[i+4],b=v[i+5],r1=v[j+3]-r,r2=v[l+3]-r;
      const g1=v[j+4]-G,g2=v[l+4]-G,b1=v[j+5]-b,b2=v[l+5]-b;
      for(let yy=y0;yy<y2;yy++){
        const dist=yy-y;
        const L=x+beta*dist,R=dist<ya?x+s1*dist:v[j]+s2*(dist-ya);
        const first=ceil(min(L,R)),last=ceil(max(L,R));
        let zz=z+dy*dist+dx*(first-x),a=h*(first-x)+g*dist,d=u*(first-x)+m*dist;
        let off=yy*width+first;
        for(let xx=first;xx<last;xx++,zz+=dx,off++,a+=h,d+=u){
          if(zz<=depth[off])continue;
          depth[off]=zz;
          pixels[off]=0xff000000|((r+a*r1+d*r2+.5)|0)|(((G+a*g1+d*g2+.5)|0)<<8)|(((b+a*b1+d*b2+.5)|0)<<16);
        }
      }
    }
  }
  // Near fleece, forehead and ears hide an accessory when the attachment
  // rotates away. Small indents create a seated contact rather than a flat decal.
  function occlude([x,y,z,r],sy=1){
    const R=r*scale,U=x*scale-ox,V=y*scale-oy;
    if(U+R<0||U-R>=cols||V+R*sy<0||V-R*sy>=rows)return;
    const end=min(rows-1,floor(V+R*sy));
    for(let j=max(0,ceil(V-R*sy));j<=end;j++){
      const span=R*R-((j-V)/sy)**2;if(span<0)continue;
      const w=sqrt(span),right=min(cols-1,floor(U+w));
      let i=max(0,ceil(U-w)),addr=j*width+i;
      for(;i<=right;i++,addr++){
        const Z=z+sqrt(max(0,span-(i-U)*(i-U)))/scale;
        if(Z>depth[addr])depth[addr]=Z;
      }
    }
  }
  // The cheeks are superellipsoids and the silhouette is a smoothed envelope.
  // Block the complete projected contours for parts behind their centres.
  function mask(points,z){
    const edges=[];
    let top=rows,bot=-1,a=points[points.length-1];
    for(const b of points){
      const y1=scale*a[1]-oy,y2=scale*b[1]-oy;
      if(y1!==y2&&max(y1,y2)>0&&min(y1,y2)<rows){
        const low=ceil(min(y1,y2)),high=ceil(max(y1,y2));
        if(high>low){
          const slope=(b[0]-a[0])/(b[1]-a[1]);
          edges.push([low,high,slope,scale*a[0]-ox-y1*slope]);
          top=min(top,low);bot=max(bot,high);
        }
      }
      a=b;
    }
    for(let y=max(0,top);y<min(rows,bot);y++){
      let L=cols,R=-1;
      for(const e of edges)if(y>=e[0]&&y<e[1]){
        const x=e[2]*y+e[3];L=min(L,x);R=max(R,x);
      }
      const right=min(cols,ceil(R)),p=y*width;
      for(let x=max(0,ceil(L));x<right;x++)if(depth[p+x]<z)depth[p+x]=z;
    }
  }
  function cover(s,axes,hood){
    mask(s.outline,0);
    mask(s.facePoints,s.faceCenter[2]+2.49);
    if(hood){
      // The continuous padded shell covers stray surface tufts, including
      // when the body and the head point in different directions in a roll.
      occlude([0,0,0,29.28]);
      return;
    }
    occlude([0,0,0,30.5]);
    for(const p of s.cloud)occlude(p);
    for(const [x,h,z,r] of [[0,8.42,22.85,14.2],[9.48,10.47,18.45,11.55],[-9.48,10.47,18.45,11.55]]){
      occlude([...point(axes,[x,h,z]),r]);
    }
    for(const e of s.locks)if(e.p[2]>0)occlude([...e.p,e.r-.25]);
    occlude([...s.faceCenter,10.45],1.12);
    for(const e of s.ears){
      occlude([...e.base,3.1]);occlude([...e.bend,3.44]);occlude([...e.tip,2.38]);
    }
  }
  function draw(c,mesh,axes,state,s=null,shadow=true,hood=false){
    const parts=[],box=[Infinity,Infinity,-Infinity,-Infinity];
    project(mesh,axes,state,parts,box);
    const M=c.getTransform(),unit=hypot(M.a,M.b);
    const span=max(box[2]-box[0],box[3]-box[1]);
    if(span<.001)return;
    // Keep a bounded screen-space buffer while orbiting. Static views and
    // image exports keep the full supersampling and original topology.
    scale=state.live?min((state.live===2?380:575)/span,max(2.7,unit*(unit<2?2.6:1.33)))
      :min(1950/span,max(3.3,unit*(unit<3?3.4:unit<9?2.15:1.5)));
    ox=floor(box[0]*scale)-2.5;oy=floor(box[1]*scale)-2.5;
    const w=ceil(box[2]*scale-ox)+4,h=ceil(box[3]*scale-oy)+4;
    allocate(w,h);
    if(s)cover(s,axes,hood);
    for(const mesh of parts)raster(mesh);
    // Downsampling taps outside the source rectangle in some browsers.
    // Clear an apron so no previous pose bleeds across a shrinking frame.
    const pad=ceil(5*scale/unit)+3;
    ctx.clearRect(w,0,pad,h+pad);ctx.clearRect(0,h,w,pad);
    ctx.putImageData(img,0,0,0,0,w,h);
    const X=(ox-.5)/scale,Y=(oy-.5)/scale;
    c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
    if(s&&shadow&&Math.abs(s.joints.axes[1][2])<.85){
      const p=new Path2D();for(const [x,y] of s.outline)p.lineTo(x,y);p.closePath();
      c.save();c.clip(p);c.globalAlpha*=.115;
      c.drawImage(tile,0,0,w,h,X+.28,Y+1.08,w/scale,h/scale);c.restore();
    }
    c.drawImage(tile,0,0,w,h,X,Y,w/scale,h/scale);c.restore();
    return box;
  }
  function bounds(mesh,axes,state){
    const box=[Infinity,Infinity,-Infinity,-Infinity];
    project(mesh,axes,state,[],box);return box;
  }
  return {draw,bounds};
})();

// 新春衣橱。每款有独立挂点、姿态响应和小尺寸细节。不会改写小羊原始几何。
const SpringWear=(()=>{
  const {Part,basis,join,point,paint,zero,clamp,spline,tau}=SoftMesh;
  const {sin,cos,sqrt,hypot,abs,PI,min,max,pow}=Math;
  const scarlet=paint('#f24439','#bd2030',.52),red=paint('#df292e','#a31530',.54),
    wine=paint('#ae2130','#761634'),coral=paint('#ff7861','#e74442',.6),rose=paint('#ffabb0','#ef687b'),
    shell=paint('#fff8e9','#e5d4c0',.2),white=paint('#fffefa','#e2e6e0'),gold=paint('#ffce4f','#ed8732',.72),
    sunny=paint('#ffe788','#f5ab36',.74),ochre=paint('#e99632','#c3642b'),honey=paint('#ffb533','#e77527'),
    leaf1=paint('#a6d850','#64ae49',.22),leaf2=paint('#6dbc55','#38804e',.2),leaf3=paint('#45965f','#206048'),
    teal=paint('#28aaa0','#197375',.45),
    ink=paint('#39312f','#211f22'),wood=paint('#8d5039','#643834'),cream=paint('#fff5c9','#ffdb77'),
    spark=paint('#fffdf3','#fff2d4'),blush=paint('#ff947d','#ed685d');
  const dot=(o,c,x,y,z,r)=>o.ball(c,[x,y,z],r);
  function feather(o,where,rotation,w,h,d,c,vein=null,bend=0){
    const p=o.part(where,rotation);
    const span=t=>pow(max(0,sin(PI*t)),.73)*(1.18-.36*t);
    p.patch(c,18,18,(u,t)=>[w*span(t)*sin(tau*u),h*t,d*span(t)*cos(tau*u)+bend*t*t],true);
    if(vein&&p.lod<2)p.tube(vein,[0,.19,.39,.59,.75].map(t=>[0,h*t,d*span(t)+bend*t*t,w*(.068-t*.063)]));
    return p;
  }
  function flower(o,pos,R,c,n=5,angle=0){
    const p=o.part(pos,[angle],null,R);
    for(let i=0;i<n;i++){
      const a=i*tau/n;
      p.ball(c,[-sin(a)*.545,cos(a)*.545,0],[.406,.506,.266],[a,-.14],18);
    }
    dot(p,gold,0,0,.24,.272);
    if(p.lod===0)for(let i=0;i<n;i++){
      const a=i*tau/n;
      dot(p,sunny,sin(a)*.34,cos(a)*.34,.266,.068);
    }
    return p;
  }
  function apple(o){
    const p=o.part([-1.46,31.28,8.55],[.109,.134,-.09],k=>basis([0,-k.fold*2.1,0],[.047*k.gait+.045*k.call],1-.27*k.fold));
    const ruby=paint('#f73e38','#bf1934',.67),shine=paint('#ffedcf','#ffc2a5');
    // A continuous dimple follows the stem. Two high shoulders, one round belly.
    const fruit=(u,v)=>{
      const a=u*tau,t=(v-.5)*PI,q=cos(t),h=sin(t);
      const r=(10.83+1.76*h)*q*(1-.052*cos(2*a)*h*h);
      const y=10+10.7*h-(h>0?2.44*Math.exp(-q*q*11)+.52*cos(2*a)*Math.exp(-q*q*3)*sin(q*4.1):-1.2*Math.exp(-q*q*8));
      return [r*sin(a),y,r*cos(a)*.969];
    };
    p.patch(ruby,64,46,fruit,true);
    const gloss=(a,b,w,h,tilt)=>{
      p.patch(shine,25,4,(u,v)=>{
        const x=w*cos(u*tau)*v,y=h*sin(u*tau)*v;
        const pt=fruit(a+x+y*tilt,b+y-x*tilt);
        return [pt[0]*1.007,10+(pt[1]-10)*1.007,pt[2]*1.007];
      },true);
    };
    gloss(-.111,.707,.022,.078,.086);
    if(o.lod<2)gloss(-.071,.757,.0098,.016,0);
    p.tube(wood,[[0,17.65,0,1.12],[.59,20.13,0,.91],[2.33,23.61,-.26,.82],[3.17,24.39,-.31,.92]]);
    const twig=p.part([1.02,21.04,0],zero,k=>basis(zero,[.135*k.gait+.078*k.call]));
    feather(twig,zero,[1.075,-.05,-.24],3.69,10.66,1.45,leaf2,leaf1,1.12);
  }
  function coffee(o){
    const p=o.part([.58,30.43,7.93],[-.046,.205,-.047],k=>basis([0,-k.fold*2,0],[-.026*k.gait],1-.25*k.fold));
    const espresso=paint('#955439','#713824'),foam=paint('#cf8650','#a85a36');
    p.lathe(red,[[0,0],[7.41,0],[8.2,.95],[8.62,2.61],[10.62,3.86],[12.28,7.34],[12.88,12.9],[13.05,16.82],[12.68,17.59],[11.86,17.46],[11.55,16.62],[11.44,13.8],[0,13.6]],zero,1,60);
    p.ring(gold,[0,2.41,0],8.68,8.68,.7);
    p.ring(shell,[0,17.12,0],12.46,12.46,.89,58);
    if(o.lod<2)p.ring(honey,[0,15.22,0],13.02,13.02,.25);
    p.tube(scarlet,[[-11.3,13.12,0,2.01],[-15.68,13.58,0,1.92],[-18.97,11.96,0,1.85],[-19.52,8.44,0,1.74],[-17.36,5.62,0,1.78],[-14.23,4.91,0,1.86],[-10.53,5.75,0,1.9]],2,true,18);
    p.ball(espresso,[0,16.08,0],[11.92,.4,11.86]);
    p.ball(foam,[.08,16.32,.19],[10.62,.21,10.58]);
    if(o.lod<2){
      p.ring(shell,[0,16.49,0],8.81,8.81,.21);
      p.patch(shell,60,5,(u,v)=>{
        const a=tau*u;
        return [6.3*v*pow(sin(a),3),16.65,-.43*v*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))-.73];
      },true);
    }
    for(const a of [0,PI]){
      const face=p.part(zero,[0,0,a]);
      flower(face,[0,9.52,12.56],3.81,shell,5,.22);
      if(o.lod===0)for(const s of [-1,1]){
        dot(face,sunny,s*5.41,10.01,11.71,.48);
        dot(face,sunny,s*6.46,11.49,11.36,.32);
      }
    }
    if(o.lod<2)for(const s of [-1,1]){
      const steam=p.part([s*3.17,19.81,-3.26],zero,k=>basis([.58*sin(k.sec*2.72+s),.52*sin(k.sec*2.43+s),0],
        [.075*sin(2*k.sec+s)],[1,(1-k.fold*.9)*(.94+.091*sin(3.1*k.sec+s)),1]));
      steam.tube(white,[[.4,0,0,.27],[-.64,1.84,0,.61],[-.09,4.11,0,.69],[.72,5.88,0,.53],[.18,7.66+s*.91,0,.052]]);
    }
  }
  function sprout(o){
    const p=o.part([0,31.34,8.61],[-.071,.1],k=>basis([0,-k.fold*1.65,0],[.088*k.gait],1-.38*k.fold));
    const stem=paint('#86bb44','#4b853a');
    p.tube(stem,[[0,0,0,1.29],[-.65,4.93,.4,1.12],[-.28,8.46,.13,1],[1.33,12.6,0,.79]]);
    const big=p.part([.46,10.42,0],zero,k=>basis(zero,[.175*k.gait+.13*k.call,-.047*k.gait]));
    const small=p.part([.16,10.18,0],zero,k=>basis(zero,[.123*k.gait-.14*k.call,.052*k.gait]));
    feather(big,zero,[-.877,-.16,-.03],5.48,15.88,2.14,leaf2,leaf1,2.07);
    feather(small,zero,[1.191,.052,-.21],4.56,13.68,1.87,leaf1,sunny,1.66);
  }

  function ingot(o){
    const p=o.part([0,30.04,8.85],[.012,.145,-.072],k=>basis([0,-k.fold*1.66,0],[.052*k.gait],1-.24*k.fold));
    const shape=[[0,0,0],[7.4,4.86,.2],[10.3,6.86,1.5],[13.12,8.93,5.48],[16.36,9.74,8.56],[17.42,9.98,10.12],[16.12,9.01,10.06],[11.11,6.93,7.41],[6.57,3.53,6.97],[0,0,6.83]];
    const curve=(u,t)=>{
      const a=u*tau,[w,d,h]=spline(shape,t);
      const f=sin(a),R=Math.pow(f,4);
      return [w*f,h+5.87*R*(w/17.42)**1.58,d*cos(a)];
    };
    // Both ends of the boat rise above the solid gold centre.
    p.patch((u,v)=>v<=5/9?gold:ochre,64,36,curve,true);
    p.patch(sunny,64,10,(u,v)=>{
      const [x,y,z]=curve(u,5/9),a=u*tau,b=v*tau,r=1.06;
      return [x+r*sin(a)*cos(b),y+r*sin(b),z+r*cos(a)*cos(b)];
    },true);
    p.ball(gold,[0,9.57,0],[9.73,8.52,7.21]);
    p.ball(cream,[-3.48,15.65,3.87],[2.44,.49,.88],[.38,.63,.06]);
    p.ball(cream,[4.32,14.95,-4.52],[1.89,.53,.96],[-.41,-.66,.04]);
    if(o.lod<2){
      for(const a of [0,PI]){
        const knot=p.part(zero,[0,0,a]);
        knot.ball(honey,[0,6.3,9.18],[3.6,3.06,.7]);
        knot.ball(sunny,[0,6.3,9.59],[3.08,2.66,.64]);
        knot.patch(ochre,8,3,(u,v)=>[2.24*u-1.12,5.3+v*2.04,10.28]);
      }
    }
  }
  function plum(o){
    const p=o.part([-16.79,24.37,23.24],[.114,-.622,-.428],k=>basis([0,0,-1.8*k.fold],[.025*k.gait],1-.16*k.fold));
    feather(p,[-2.97,1.55,.25],[1.21,-.11,-.32],3.82,13.41,1.66,leaf3,leaf1,.43);
    feather(p,[1.31,2.6,-.4],[.195,.21,-.34],3.02,11.74,1.31,leaf2,leaf1,-.75);
    feather(p,[4.7,-.09,.04],[-1.934,-.076,.11],2.76,10.69,1.27,leaf3,leaf1,.64);
    p.tube(wood,[[-7,-3,0],[-8.63,2.52,0],[-8.78,6.14,0],[-10.47,9.32,0]],.67);
    dot(p,rose,-10.98,9.51,.21,2.16);dot(p,coral,-7.61,7.37,.42,1.37);
    const redBloom=p.part([-2.68,-.26,1.03],[.31,0,-.06],k=>basis(zero,[.036*k.gait]));
    flower(redBloom,zero,7.82,scarlet,5,.164);
    flower(p,[6.68,4.41,.66],5.57,rose,5,.39);
    const dangler=p.part([-5.01,-4.63,.68],[-.096,.03],k=>basis(zero,[.155*k.gait+.078*k.call],1-.27*k.fold));
    dangler.tube(red,[[0,.86,0],[0,-4.49,1.58],[.21,-8.32,3.28]],.42);
    dot(dangler,gold,.13,-4.54,1.66,1.28);
    dot(dangler,red,.23,-9.41,3.51,2.04);
    dot(dangler,gold,.23,-11.73,3.51,.88);
    dot(dangler,cream,-.53,-8.77,5.21,.47);
  }

  // Loops go through the actual tips of the two animated ears.
  function lantern(o){
    for(const s of [-1,1]){
      const base=o.part(zero,zero,k=>{
        const tip=k.tips?.[s]||[s*8.12,s*2.1,0];
        return basis(tip,[s*.147+.147*k.gait-.082*s*k.call,.038,0],1-.38*k.fold);
      });
      const loop=base.part([0,-1.24,.42],[0,0,.33*s]);
      loop.tube(gold,Array.from({length:17},(_,i)=>[1.44*sin(tau*i/16),2.11*cos(tau*i/16),1.68*sin(tau*i/16)]),.478,false,10,42);
      const p=base.part([0,-10.44,2.46]);
      const radius=(a,t)=>6.51*(1-.048*cos(10*a))*Math.pow(Math.max(.01,cos(t*1.358)),.53);
      p.patch(scarlet,80,21,(u,v)=>{
        const a=u*tau,t=2*v-1,R=radius(a,t);
        return [R*sin(a),5.24*t,R*cos(a)];
      },true);
      if(o.lod!==2)for(let j=0;j<10;j++){
        const a=(j+.0)*tau/10;
        const line=Array.from({length:11},(_,k)=>{
          const t=k/5-1,R=radius(a,t);
          return [R*sin(a),t*5.24,R*cos(a)];
        });
        p.tube(j%2?coral:gold,line,.194,false,7,20);
      }
      for(const d of [1,-1]){
        p.ball(wine,[0,d*5.09,0],[3.76,.74,3.76]);
        p.lathe(gold,[[0,-.81],[2.64,-.81],[3.15,-.68],[3.11,.68],[2.69,.81],[0,.81]],[0,d*5.78,0],1,22);
      }
      dot(p,teal,0,7.02,0,1.17);
      const pendant=p.part([0,-6.01,0],zero,k=>basis([0,0,0],[.196*k.gait+.083*s*sin(3.1*k.sec)]));
      dot(pendant,red,0,-1.5,0,1.4);
      pendant.lathe(honey,[[0,-7.66],[1.89,-7.65],[2.16,-7.4],[1.22,-3.18],[0,-2.61]],zero,1,22);
      pendant.ring(sunny,[0,-3.92,0],1.39,1.39,.41,19);
      if(!o.lod)for(const a of [-.84,.53,2.74,3.82]){
        pendant.tube(ochre,[[1.52*sin(a),-4.18,1.5*cos(a)],[2.07*sin(a),-7.42,2.05*cos(a)]],.12,false,6);
      }
    }
  }
  // Two opposite helical paddles on one vertical bamboo shaft.
  function rotor(o){
    const bamboo=paint('#f7c86f','#d78634',.36),twig=paint('#ffe6a3','#e8a348',.28);
    const p=o.part([.1,31.64,6.57],[.04,.115,-.047],k=>basis([0,-2.2*k.fold,0],[.057*k.gait],1-.29*k.fold));
    p.tube(bamboo,[[0,-3.65,0,1.14],[0,6.5,0,1.11],[0,14.47,0,1.06]],1,true,18);
    if(o.lod<2){
      p.tube(twig,[[-.52,.62,.86],[-.52,6.23,.94],[-.52,13.51,.9]],.19,true,7);
      p.ring(ochre,[0,7.25,0],1.09,1.09,.21,18);
      p.ring(sunny,[0,7.52,0],1.12,1.12,.18,18);
    }
    p.ball(teal,[0,2.97,0],[2.45,1.74,2.45]);
    p.ring(gold,[0,3.97,0],1.83,1.83,.45,23);
    p.ball(red,[0,12.94,0],[2.33,1.68,2.33]);
    p.ring(sunny,[0,13.84,0],2.26,2.26,.44,24);
    const spin=p.part([0,15.23,0],zero,k=>basis(zero,[0,0,k.rotor??-.22]));
    for(const s of [-1,1]){
      const blade=spin.part(zero,[0,.315,s>0?0:PI]);
      const paddle=(u,t,inflate=1)=>{
        const angle=u*tau;
        const [X,R,Z]=spline([[.48,1.08,.91],[3.8,1.91,.82],[7.5,2.85,.81],[12.8,3.66,.83],[16.89,3.62,.78],[19.89,2.59,.71],[20.71,0,0]],t);
        return [X,.92*t*t+Z*inflate*cos(angle),R*inflate*sin(angle)+1.14*t*t-.5];
      };
      blade.patch(bamboo,28,39,paddle,true);
      blade.patch(scarlet,28,17,(u,v)=>paddle(u,.675+.325*v,1.059),true);
      if(o.lod<2){
        blade.patch(spark,24,3,(u,v)=>paddle(u,.585+.045*v,1.071),true);
        for(const a of [-.62,.59]){
          const line=Array.from({length:9},(_,i)=>paddle(a/tau,.11+.406*i/8,1.05));
          blade.tube(twig,line,t=>.128*sin(PI*t),false,8,14);
        }
      }
    }
    spin.ball(gold,[0,.07,0],[2.83,1.95,2.83]);
    dot(spin,scarlet,0,1.49,0,1.59);
    dot(spin,spark,-.62,2.28,.99,.352);
  }
  function tangyuan(o){
    const p=o.part([0,30.24,8.07],[.046,.136,.012],k=>basis([0,-1.82*k.fold,0],[.041*k.gait],1-.305*k.fold));
    const glaze=paint('#389f99','#1b696e',.68), porcelain=paint('#fffbf4','#e4ddd7',.37);
    p.lathe(glaze,[[0,0],[6.13,0],[6.73,.59],[6.97,1.83],[11.72,4.14],[14.89,8.18],[15.82,11.5],[15.57,12.14],[14.57,12.17],[13.82,10.61],[0,9.24]],zero,1,54);
    p.ring(gold,[0,1.85,0],6.91,6.91,.59);
    p.ring(shell,[0,11.85,0],15.41,15.41,.79,58);
    p.ring(honey,[0,10.34,0],15.64,15.64,.394,58);
    p.ball(cream,[0,11.51,0],[14.73,.8,14.73]);
    if(o.lod!==2)for(let i=0;i<14;i++){
      const side=p.part(zero,[0,0,i*PI/7]);
      const line=Array.from({length:11},(_,i)=>{
        const a=.22*(i-5)/5,h=6.6+1.21*cos(14*a);
        const R=14.12+(h-6.6)*.698;
        return [R*sin(a),h,R*cos(a)];
      });
      side.tube(shell,line,.317,false,6,14);
    }
    const spoon=p.part([9.11,10.67,-1.66],[-.689,-.161],k=>basis(zero,[.047*k.gait]));
    spoon.tube(porcelain,[[0,-.66,0,2.83],[0,4.23,0,1.53],[.11,9.21,.11,1.55],[.36,14.31,0,2.11]]);
    dot(spoon,scarlet,.34,14.16,1.96,.81);
    const pink=paint('#ffc2b8','#e68f91'),rice=paint('#fffef6','#eaddc9'),custard=paint('#ffe393','#f4b55b');
    for(const [i,[x,h,z,R,c]] of [[-6.53,14.55,-3.39,6.17,pink],[5.35,15.02,-4.18,6.23,custard],[.06,14.82,5.53,6.34,rice]].entries()){
      const ball=p.part([x,h,z],[-.063+.086*i,-.18,(i-1)*.13],k=>basis([0,(.52*k.gait+.43*k.call)*(i===1?-.63:1),0]));
      dot(ball,c,0,0,0,R);
      if(i===2&&o.lod<2){
        for(const s of [-1,1]){
          ball.ball(ink,[s*2.21,.66,5.88],[.48,.71,.39]);
          ball.ball(blush,[s*3.17,-.18,5.46],[.87,.41,.39],[0,0,s*.44]);
        }
        ball.tube(wood,[[-.65,.27,6.33],[0,-.16,6.34],[.65,.27,6.33]],.214);
      }
    }
  }
  // One set of geometry, five dye recipes. Vertex materials retain these
  // small shared arrays, so switching dye never rebuilds the animated mesh.
  const recipes=[
    {name:'朱红',base:'#eb3d31',shadow:'#b4212c',inside:'#ba232c',rim:'#ff8e42',bridge:'#4cbfb0',trim:'#ffda80',panel:'#eb3d31',trimShade:'#e79b3c'},
    {name:'蓝白',base:'#fff9e8',shadow:'#c7cfdd',inside:'#315481',rim:'#5573a3',bridge:'#dc3e3c',trim:'#4775a8',panel:'#426da3',trimShade:'#243f6b'},
    {name:'青绿',base:'#7fc4aa',shadow:'#389683',inside:'#358379',rim:'#a7d9ad',bridge:'#ed4e42',trim:'#fff1ad',panel:'#62b499',trimShade:'#ddb14f'},
    {name:'桃粉',base:'#ff9eae',shadow:'#e3657b',inside:'#c5415d',rim:'#ffc3a1',bridge:'#de4944',trim:'#fff0b7',panel:'#fa8194',trimShade:'#d8994e'},
    {name:'杏黄',base:'#ffbf50',shadow:'#f08531',inside:'#cb532b',rim:'#ff8739',bridge:'#dd442c',trim:'#fff5c2',panel:'#f99a2d',trimShade:'#df872d'}
  ];
  const dye={cloth:[],lining:[],piping:[],bead:[],panel:[],stitch:[]};
  let selected=0;
  function recolor(i=0){
    if(!Number.isInteger(i)||!recipes[i])i=0;
    const d=recipes[i];selected=i;
    const blend=(key,a,b,shine)=>dye[key].splice(0,7,...paint(a,b,shine));
    blend('cloth',d.base,d.shadow,.34);
    blend('lining',d.inside,i===0?'#88192c':undefined,.1);
    blend('piping',d.rim,i===0?'#cf4128':undefined,.28);
    blend('bead',d.bridge,i===0?'#297e7d':'#b72c32',.46);
    blend('panel',d.panel,i===0?d.shadow:d.inside,.34);
    blend('stitch',d.trim,d.trimShade,.29);
  }
  recolor();
  // The lion is an open-faced hood. Its plush edge follows the whole head
  // circumference; the high part of the arch sits over the five forehead curls.
  function shishi(o){
    const {cloth,lining,piping,bead,panel,stitch}=dye;
    const plush=paint('#fff9ea','#e6d7c7',.19),velvet=paint('#fffdf4','#ede1ce',.1);
    const brocade=paint('#ffda80','#e79b3c',.31),turquoise=paint('#4cbfb0','#297e7d',.37);
    const iris=paint('#58342a','#311f25',.42),pupil=paint('#302328','#1f1c22',.21);
    const p=o.part(zero,zero,k=>basis([0,-.57*k.fold,0],[0,-.011*k.call],1-.012*k.fold));
    // A fitted shell with four different curvatures. Every rib begins at the
    // edge of the opening. No face plate or lower jaw is drawn over the sheep.
    function hem(a){
      const f=max(0,cos(a));
      return 5.44+9.37*pow(f,7.75)+2.86*(1-f)**2+16.46*pow(max(0,-cos(a)),2.38);
    }
    function hood(a,h,pad=0){
      const r=sqrt(max(0,1-(h/39.68)**2)),u=sin(a),w=cos(a);
      return [(34.69*r+pad)*u,h,(r*(35.78+4.79*max(0,w)**1.61)+pad)*w+1.03];
    }
    const skin=(u,t)=>{
      const a=u*tau,phi=Math.asin(hem(a)/39.68);
      return hood(a,39.68*sin(phi+(PI/2-phi)*t));
    };
    p.patch(cloth,108,28,skin,true);
    const ring=(mat,off,pad,w,fn=()=>0)=>{
      const path=Array.from({length:99},(_,i)=>{
        const a=tau*(i-1)/96-PI;return [...hood(a,hem(a)+off,pad),w+fn(a)];
      });
      p.tube(mat,path,w,false,o.lod===0?14:10,153);
    };

    ring(plush,.14,.1,3.48,a=>.21*cos(22*a)+.08*cos(a*38));
    if(o.lod<2)ring(stitch,4.21,-.22,.415);
    const cap=(a,h,bump)=>hood(a,h,bump);
    // The lion ears fold away from the central fabric button.
    for(const s of [-1,1]){
      const ear=p.part([s*21.85,31.18,12.16],[-s*.45,-.18,s*.35],k=>basis(zero,[-s*(k.gait*.048+k.call*.067)]));
      ear.ball(cloth,[0,1.8,0],[7.84,8.44,4.91]);
      ear.ball(piping,[0,2.54,2.24],[6.76,7.17,3.47]);
      ear.ball(velvet,[0,2.58,3.16],[5.9,6.24,3.17]);
      ear.ball(lining,[0,2.46,4.54],[4.14,4.45,2.13]);
      ear.ball(cloth,[-s*.4,1.54,5.46],[3.01,3.33,1.48]);
    }
    const finial=p.part([0,38.84,3.85],[0,.06]);
    finial.ball(plush,zero,[6.21,1.52,5.21]);
    finial.ball(brocade,[0,1.17,0],[4.55,1.23,4.42]);
    finial.ball(gold,[0,2.08,0],[3.06,2.89,2.95]);
    for(const s of [-1,1]){
      const eye=p.part([s*13.01,22.94,28.09],[s*.056,-.262,s*.36]);
      eye.ball(lining,[0,-.28,0],[11.78,10.46,5.86]);
      eye.ball(plush,[0,0,1.08],[11.05,10.41,6.22]);
      eye.ball(velvet,[0,-.18,2.65],[10.41,9.8,5.22]);
      const disc=eye.part([-s*.64,-.09,6.07],zero,k=>basis([-.11*s*k.gait,.3*k.call,0]));
      disc.ball(turquoise,zero,[7.98,7.69,2.58]);
      disc.ball(cream,[0,-.01,.46],[7.46,7.25,2.77]);
      disc.ball(honey,[-s*.14,-.01,1.12],[6.68,6.67,2.74]);
      disc.ball(iris,[-s*.36,.02,1.87],[5.76,5.88,2.69]);
      disc.ball(pupil,[-s*.55,.27,2.47],[4.99,5.03,2.56]);
      dot(disc,white,-1.67,2.05,4.64,1.38);
      if(o.lod<2)dot(disc,spark,1.86,-1.39,4.72,.57);
      // One swept fleece eyebrow per eye, tapering at both ends.
      const brow=eye.part(zero,zero,k=>basis([0,.71*k.call+.17*k.gait,0],[s*.039*k.call]));
      const arch=[[-8.42,2.87,6.59,2.37],[-6.14,5.83,6.47,3.31],[-2.38,7.86,5.47,3.87],[2.38,8.93,3.83,4.17],[7.61,7.58,2.41,3.86],[10.31,5.11,1.93,3.03],[11.39,2.83,1.02,1.61]];
      brow.tube(velvet,arch.map(([x,y,z,r])=>[s*x,y,z,r]),1,true,20,47);
      // Soft red side flaps leave the lamb's own ears and muzzle in view.
      const cheek=p.part([s*18.48,9.18,27.26],[s*.123,-.377,s*.17],k=>basis(zero,[.054*k.gait]));
      cheek.ball(lining,[0,-6,0],[5.27,10.94,3.87]);
      cheek.ball(panel,[s*.31,-5.42,.65],[5.14,10.36,3.9]);
      const cord=cheek.part([0,-15.42,.7],zero,k=>basis(zero,[.15*k.gait-.135*k.call*s],1-.38*k.fold));
      cord.tube(gold,[[0,2,0],[0,-5.89,.16]],.59);
      dot(cord,brocade,0,-6.54,.16,2.92);
      if(o.lod===0)dot(cord,spark,-.97,-5.42,2.51,.58);
    }
    // Three velvet beads sit just above the arched hem.
    for(const s of [-1,1]){
      p.ball(gold,[s*4.95,18.84,37.15],[2.98,3.24,3.08]);
    }
    p.ball(bead,[0,19.45,37.54],[3.95,3.79,3.78]);
    // Ruyi-shaped embroidery follows the sloped front of the crown.
    const crest=p.part([0,31.99,24.51],[0,-.815]);
    if(o.lod<2){
      const path=[[-2.12,-1.38,0],[-4.81,-.86,-.38],[-5.31,1.01,-.49],[-3.12,1.89,-.19],[-1.15,3.73,-.02],[1.46,3.71,-.02],[3.25,2.04,-.18],[5.28,1.46,-.52],[5.05,-.43,-.41],[2.51,-1.19,-.06],[1.36,-2.47,0],[-.5,-2.96,0],[-2.25,-1.33,0],[-2.18,.38,0],[-.61,1.51,.02],[1.48,1.12,.04],[1.45,-.14,.03],[.22,-.44,.05]];
      crest.tube(stitch,path,.576,true,9,84);
    }else crest.ball(gold,zero,[2.92,2.19,.87]);
    if(o.lod<2)for(const s of [-1,1]){
      const path=[];
      for(let i=0;i<=50;i++){
        const t=i/50,a=t*9.33,r=1.13+5.48*t;
        path.push(cap(s*(1.36+(r*.035)*cos(a)),21.86+r*sin(a),.25));
      }
      p.tube(stitch,path,.722,true,9,65);
      const band=[];
      for(let i=0;i<=22;i++){
        const t=i/22,a=1.293+.516*t;
        band.push(cap(s*a,16.62+.78*cos(PI*t*1.8),.23));
      }
      p.tube(stitch,band,t=>.19+.47*sin(PI*t),true,9,34);
    }
  }

  const items=[
    {"id":"shishi","name":"舞狮头套","note":"白绒帽沿绕过额头，两边垂下小金铃。咩一声，狮眉跟着轻轻一挑。","turn":0.025,"pitch":0.182,make:shishi},
    {"id":"apple","name":"红苹果","note":"一颗红苹果陷在白绒里。跑起来，果柄旁的小叶子就跟着摇。","turn":0.08,"iconScale":0.94,perched:true,make:apple},
    {"id":"coffee","name":"梅花咖啡杯","note":"红釉杯上开着白梅，杯沿里藏着爱心拉花。两缕热气会慢慢晃。","pitch":0.48,"turn":-0.18,perched:true,make:coffee},
    {"id":"sprout","name":"嫩芽","note":"一大一小两片新叶，刚从羊毛里冒出来。跑得越快，叶尖摇得越欢。","turn":0.06,"iconScale":0.93,perched:true,make:sprout},
    {"id":"ingot","name":"金元宝","note":"两头翘起的金元宝，正中鼓着圆肚子。小羊点头时，金边跟着一闪。","pitch":0.33,"turn":0.2,perched:true,make:ingot},
    {"id":"plum","name":"梅花发夹","note":"一朵朱红、一朵浅粉，别在耳边。下面串着两颗随脚步摇晃的小珠子。","turn":0.44,make:plum},
    {"id":"lantern","name":"双灯笼","note":"两盏小红灯笼系在耳尖。耳朵先动，金穗慢半拍摆回来。","turn":0.09,"iconScale":1.05,make:lantern},
    {"id":"rotor","name":"竹蜻蜓","note":"两片竹桨的尖儿蘸了朱红。站着时慢慢转，迈开小蹄子就越转越快。","turn":0.05,"pitch":0.4,perched:true,make:rotor},
    {"id":"tangyuan","name":"团圆汤圆碗","note":"青瓷碗里挤着三颗小汤圆，最前面那颗正冲你笑。","turn":0.18,"pitch":0.24,perched:true,make:tangyuan}
  ];
  // 头顶摆放的物品在仰倒时淡出，戴着或系着的配饰仍贴合关节。
  const perched=new Set(items.filter(piece=>piece.perched).map(piece=>piece.id));
  const cache=new Map();
  function get(id,lod){
    const key=id+lod;
    if(!cache.has(key)){
      const model=new Part(lod);
      const item=items.find(v=>v.id===id);
      if(!item)return null;
      item.make(model);cache.set(key,model.seal());
    }
    return cache.get(key);
  }
  function motion(m,s){
    const q=m.reduced?0:1;
    const call=q*(m.bleat??m.meow??0);
    const tips={};
    for(const ear of s.ears){
      const [u,v,w]=ear.tip;
      // Keep the exact projected ear tip. The short front loop has to clear
      // the fleece even when the roll tucks the 3D ear into the silhouette.
      const z=w+clamp((w-2)/11)*max(0,32.6-w);
      tips[ear.sign]=s.joints.axes.map(([a,b,c])=>a*u+b*v+c*z);
    }
    return {call,rotor:m.rotor??(-.25+q*m.time*.37),sec:q*m.time,phase:m.phase,pace:q*m.pace,tips,
      gait:q*(sin(m.phase-.37)*m.pace+.127*sin(2.42*m.time)),fold:s.roll||0,
      rest:m.lie||0,blink:m.blink||0};
  }
  function layer(c,s,m,opt){
    const {id,size,live}=opt;
    const opacity=perched.has(id)?(m.topOpacity??1):1;
    if(opacity<=0)return;
    const model=get(id,size<50?2:size<112||(live&&id==='shishi')?1:0);
    if(!model)return;
    const axes=[...s.joints.axes,zero];
    // Fade the composited mesh and its contact shadow together. Never
    // change the alpha of the lamb, the click point or individual triangles.
    if(opacity<1){c.save();c.globalAlpha*=opacity}
    const box=WearPaint.draw(c,model,axes,{...motion(m,s),live},s,true,id==='shishi');
    if(opacity<1)c.restore();
    if(!box)return;
    s.wearBox=box;
    s.bounds=[min(s.bounds[0],box[0]),min(s.bounds[1],box[1]),max(s.bounds[2],box[2]),max(s.bounds[3],box[3])];
  }
  const fitFor=id=>id==='shishi'?{ear:.98,earShift:7.93,earDrop:7.06,hood:true}:{ear:1};
  function draw(ctx,x,y,size,m,yaw,id,fit={},rim=false){
    return Sheep.draw(ctx,x,y,size,m,yaw,'ink',{...fit,...fitFor(id),wear:id&&id!=='none'?(c,s)=>layer(c,s,m,{id,size,live:fit.live}):null},rim);
  }
  function icon(c,id,w,h){
    const item=items.find(v=>v.id===id),model=get(id,w>195?0:1);
    if(!item||!model)return;
    const state={call:0,sec:0,phase:0,pace:0,gait:0,fold:0,rest:0,blink:0};
    const view=basis(zero,[0,item.pitch??.20,item.turn??.14]);
    const axes=view.map(([x,y,z])=>[x,-y,z]);
    const [l,t,r,b]=WearPaint.bounds(model,axes,state);
    const f=min(w*.89/(r-l),h*.87/(b-t))*(item.iconScale??1);
    c.save();c.translate(w*.5,h*.5);c.scale(f,f);c.translate(-(l+r)/2,-(t+b)/2);
    WearPaint.draw(c,model,axes,state);c.restore();
  }
  return {draw,icon,items,get,motion,fitFor,recipes,recolor,get tone(){return selected}};
})();

// 试戴台与合影共用年画纹样。图案只画在桌面背景，透明导出不携带纹样。
const SpringPrint=(()=>{
  const {PI,cos,sin,min,max}=Math;
  const names=['青瓷','雾蓝','夜色','米白'];
  const colors=['#548789','#859fb6','#353541','#eee8db'];
  const yaw=[7,-19,17,12,-18,28,0,10,-17];
  const pi=PI/180;
  function pose(id,age,reduced=false){
    const k=new KittenMotion({stationary:true,reduced});
    k.use(id,true);
    let m=k.step(0);
    for(let i=0,n=Math.ceil(age*60);i<n;i++)m=k.step(age/n);
    return m;
  }
  function circle(c,x,y,r,ink){
    c.fillStyle=ink;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill();
  }
  function flower(c,x,y,r,a=0,color='#ee5947'){
    c.save();c.translate(x,y);c.rotate(a);
    for(let i=0;i<5;i++){c.rotate(PI*.4);circle(c,0,-r*.59,r*.434,color)}
    circle(c,0,0,r*.259,'#ffdf81');
    for(let j=0;j<5;j++){c.rotate(PI*.4);circle(c,0,-r*.427,r*.055,'#fff1b7')}
    c.restore();
  }
  function cloud(c,x,y,k,ink){
    c.save();c.translate(x,y);c.scale(k,Math.abs(k));c.fillStyle=ink;
    c.fill(new Path2D('M-14 21 C-20 10 -23 -5 -11 -16 C-2 -25 10 -27 20 -20 C31 -43 65 -48 84 -25 C103 -33 121 -23 124 -8 C140 -9 145 10 135 15 C129 20 120 17 120 10 C120 5 126 3 129 7 C128 2 123 0 118 4 C111 9 116 21 127 21 H-14Z'));
    c.lineCap='round';c.strokeStyle=ink;c.lineWidth=4;c.beginPath();c.moveTo(-3,30);c.lineTo(78,30);
    c.moveTo(91,30);c.lineTo(112,30);c.stroke();c.restore();
  }
  function petal(c,x,y,r,a,color){
    c.save();c.translate(x,y);c.rotate(a);c.scale(.66*r,r);
    c.beginPath();c.moveTo(0,1);c.bezierCurveTo(-1.54,-.3,-.84,-1.47,0,-.89);
    c.bezierCurveTo(.88,-1.31,1.49,-.53,0,1);c.closePath();c.fillStyle=color;c.fill();c.restore();
  }
  function pattern(c,w,h,color,gallery=false){
    const dim=color===3,scale=min(w/580,h/500),q=dim?'rgba(129,98,57,.085)':'rgba(255,253,227,.108)';
    c.fillStyle=colors[color];c.fillRect(0,0,w,h);
    const gold=dim?'#d99845':'#ffda88',ivory=dim?'#c67c55':'#ffebbc';
    if(gallery){
      for(const [x,y,s] of [[-.014,.128,1.66],[1.001,.186,-1.46],[-.02,.582,1.14],[1.013,.61,-1.47],[.2,.968,1.22],[.77,.971,-.91]]){
        cloud(c,x*w,y*h,s,q);
      }
      for(const [u,v,r] of [[.128,.057,7],[.83,.072,5],[.944,.057,8],[.062,.041,4],[.027,.448,6],[.963,.496,7],[.421,.972,5],[.854,.942,5]]){
        petal(c,w*u,h*v,r,u*8,ivory);
      }
    }else{
      for(const [x,y,s] of [[-.048,.295,.97],[1.04,.183,-.98],[-.045,.796,.774],[1.029,.684,-1.14]]){
        cloud(c,x*w,y*h,s*scale,q);
      }
      for(const [x,y,r,a] of [[.179,.145,5.8,.86],[.851,.305,5.3,.63],[.89,.814,6.4,-1.04],[.12,.636,5.8,-.86]]){
        petal(c,x*w,y*h,r*scale,a,ivory);
      }
      for(const [x,y,r] of [[.126,.434,2.3],[.232,.094,2.41],[.823,.858,2.4],[.914,.381,2.73],[.128,.682,1.86],[.891,.77,1.72]]){
        circle(c,x*w,y*h,r*scale,gold);
      }
      flower(c,w*.117,h*.465,10.47*scale,.38,dim?'#e98271':'#fca48b');
      flower(c,w*.875,h*.792,9.86*scale,-.25,dim?'#d86250':'#ffab87');
    }
  }
  function shadow(c,x,y,w,h,fade=1){
    c.save();c.translate(x,y);c.scale(w,h);c.globalAlpha*=fade;
    const grad=c.createRadialGradient(0,0,.13,0,0,1);
    grad.addColorStop(0,'rgba(21,39,47,.21)');grad.addColorStop(1,'rgba(26,34,43,0)');
    c.fillStyle=grad;c.fillRect(-1,-1,2,2);c.restore();
  }
  function album(canvas,scale=1.5,color=0){
    const w=1200,h=1200,dark=color===3,ink=dark?'#60402d':'#fff7e4',gold=dark?'#cd8031':'#fdda88';
    canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
    const c=canvas.getContext('2d',{willReadFrequently:true});
    c.scale(scale,scale);pattern(c,w,h,color,true);
    c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';
    c.font='900 51px "Noto Serif SC","STKaiti","KaiTi","Microsoft YaHei",serif';
    c.fillText('小羊的新春衣橱',w/2,72);
    for(const sign of [-1,1]){
      const X=w/2+sign*238;
      c.strokeStyle=gold;c.lineWidth=2.2;c.lineCap='round';
      c.beginPath();c.moveTo(X+sign*34,72);c.lineTo(X+sign*110,72);c.stroke();
      circle(c,X+sign*122,72,3.6,gold);
      flower(c,X,71,20,.09*sign,'#ee5544');
      petal(c,X+sign*21,47,7,sign*.79,gold);
      petal(c,X+sign*20,93,5,-sign*.92,ink);
    }
    c.font='630 26px "Noto Sans SC","Microsoft YaHei",sans-serif';
    for(const [i,item] of SpringWear.items.entries()){
      const x=218+i%3*382,base=119+Math.floor(i/3)*351;
      const size=241,Y=base+173;
      const m=pose('idle',.28+i*.113);
      shadow(c,x,Y+size*.419,size*.356,size*.041,.83);
      SpringWear.draw(c,x,Y,size,m,yaw[i]*pi,item.id,{ear:1});
      c.fillStyle=ink;c.fillText(item.name,x,base+309);
    }
    return canvas;
  }
  function cutout(id,m,angle,res=1536,pitch=0){
    const output=document.createElement('canvas');output.width=output.height=res;
    const c=output.getContext('2d',{willReadFrequently:true});
    // Fit every rolling pose from its actual projected bounds. Leave the same
    // scale across normal poses so switching outfits never resizes the lamb.
    const fit={...SpringWear.fitFor(id),pitch},s=Sheep.rig(m,angle,fit),model=SpringWear.get(id,0);
    let [l,t,r,b]=s.bounds;
    if(model){
      const B=WearPaint.bounds(model,[...s.joints.axes,SoftMesh.zero],SpringWear.motion(m,s));
      l=min(l,B[0]);t=min(t,B[1]);r=max(r,B[2]);b=max(b,B[3]);
    }
    const unit=res/max(111,r-l+12,b-t+12);
    const x=res/2-(l+r)*unit/2,y=res/2-((t+b)*.5+s.yShift)*unit;
    SpringWear.draw(c,x,y,90*unit,m,angle,id,{pitch,viewport:[res*.032,res*.032,res*.968,res*.968]});
    return output;
  }
  return {pose,pattern,album,cutout,shadow,colors,names,yaw};
})();

// 背景只在尺寸、缩放或视图变化时重绘。远景、近景和小羊互相独立。
const LambField=(()=>{
  const {PI,sin,cos,min,max}=Math;
  function oval(c,x,y,rx,ry,color,a=0){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,a,0,PI*2);c.fill();
  }
  function path(c,d,color,stroke=0){
    const p=new Path2D(d);
    if(stroke){c.strokeStyle=color;c.lineWidth=stroke;c.lineCap='round';c.lineJoin='round';c.stroke(p)}
    else{c.fillStyle=color;c.fill(p)}
  }
  function daisy(c,x,y,r,gold=false){
    c.save();c.translate(x,y);c.rotate(x*.2);
    for(let j=0;j<6;j++){c.rotate(PI/3);oval(c,0,-.67*r,.353*r,.54*r,gold?'#ffe474':'#fffdf1')}
    oval(c,0,0,r*.42,r*.42,gold?'#ee9944':'#ffc551');c.restore();
  }
  function tree(c,x,y,z,alt=false){
    c.save();c.translate(x,y);c.scale(z,z);
    oval(c,8,0,31,4,'#529a782d');
    path(c,'M-4 -22 L-3 0 Q0 2 4 0 L4 -25Z','#936e57');
    path(c,'M-4 -10 C-27 -10 -27 -36 -19 -45 C-20 -61 -9 -79 2 -78 C19 -76 21 -56 23 -42 C37 -16 13 -7 -4 -10Z',alt?'#448d71':'#548f61');
    path(c,'M-13 -20 Q-32 -26 -19 -47 C-20 -65 -7 -80 3 -78 Q14 -75 16 -63 Q19 -49 12 -46 Q19 -29 6 -25 Q-1 -18 -13 -20Z',alt?'#60a982':'#83af5c');
    oval(c,-8,-52,3,6,'#b4d980',.41);oval(c,0,-60,2.1,3.4,'#b4d980',-.2);c.restore();
  }
  function barn(c,x,y,z){
    c.save();c.translate(x,y);c.scale(z,z);c.lineJoin='round';
    oval(c,-1,0,63,6,'#537e5240');
    path(c,'M-50 0V-38L-20 -69 10 -40V0Z','#ffebba');
    path(c,'M10 -38H55V0H10Z','#e5b776');
    path(c,'M-19 -69H23L41 -57 59 -35H8L-6 -55Z','#cd583e');
    path(c,'M-21 -69H23L41 -57H-5Z','#ee8060');
    path(c,'M-54 -36L-38 -58 -20 -70 -3 -58 13 -36','#a54634',7);
    path(c,'M-54 -35L-38 -57 -20 -69 -3 -57 13 -35','#fff6d8',3);
    path(c,'M-35 0V-24H-6V0Z','#ae644b');
    path(c,'M-35 0V-24H-6V0M-35 -24L-6 0M-35 0L-6 -24','#fff9df',2.3);
    oval(c,-20,-42,6.4,6.4,'#fff7d6');oval(c,-20,-42,4.2,4.2,'#786c55');
    for(const i of [19,38]){c.fillStyle='#fff7d6';c.fillRect(i,-24,11,13);c.fillStyle='#788776';c.fillRect(i+2,-22,7,9)}
    c.restore();
  }
  function fence(c,x,y,z,side){
    c.save();c.translate(x,y);c.scale(side*z,z);
    const beam='#f7dfae';
    for(const k of [-22,-9]){
      path(c,'M-7 '+k+'L245 '+(k-37),beam,7);
      path(c,'M-7 '+(k-3)+'L245 '+(k-40),'#fff5d7',2);
    }
    for(let i=0;i<=5;i++){
      c.save();c.translate(i*47,-7*i);c.rotate((i%3-1)*.05);
      path(c,'M-5 1V-27Q-5 -30 0 -34Q5 -30 5 -27V1Z','#ffedc8');
      path(c,'M2 -32L5 -27V1H2Z','#dcbc84');oval(c,-.7,-21,1.35,1.35,'#d6a56f');
      c.restore();
    }c.restore();
  }
  function paint(c,w,h,follow=false){
    c.save();
    const z=min(w/950,h/483),k=min(w/685,h/455),mobile=w<561;
    const sky=c.createLinearGradient(0,0,0,h*.69);
    sky.addColorStop(0,'#a7dce6');sky.addColorStop(1,'#fffae0');c.fillStyle=sky;c.fillRect(0,0,w,h);
    function cloud(x,y,s){
      c.save();c.translate(w*x,h*y);c.scale(s*z,s*z);
      path(c,'M-69 8 Q-71 -7 -53 -9 Q-45 -31 -23 -24 C-4 -65 45 -56 49 -23 Q71 -24 80 -6 C96 -5 102 9 89 10H-60Q-68 10 -69 8Z','#fffef2d1');
      path(c,'M48 18H98M106 18H116','#fffef296',4);c.restore();
    }
    oval(c,w*.793,h*.184,30*z,30*z,'#fff4c2');
    cloud(.175,.226,.91);cloud(.825,.238,.77);cloud(.577,.115,.36);cloud(.01,.39,.48);
    c.save();c.scale(w/1000,h/500);
    path(c,'M0 252 Q65 240 132 212 Q208 175 304 231 Q440 313 579 232 Q696 165 782 204 Q936 265 1000 210 V500 H0Z','#88bca2');
    path(c,'M0 204 Q130 192 339 292 Q419 336 602 266 Q820 168 1000 216 V500 H0Z','#b4d482');
    path(c,'M310 307 Q710 209 1000 196 V500H310Z','#9bc775');
    c.restore();
    tree(c,w*.783,h*.496,z*.65,true);tree(c,w*.743,h*.5,z*.43);
    barn(c,w*.844,h*.479,z*.87);tree(c,w*.926,h*.466,z*.82);tree(c,w*.96,h*.47,z*.57,true);
    c.save();c.scale(w/1000,h/500);
    path(c,'M0 250 C190 183 521 351 735 290 Q924 230 1000 242 V500H0Z','#c9df88');
    path(c,'M0 329 C402 286 795 297 1000 246 V500H0Z','#a8d087');
    path(c,'M0 313 Q265 269 600 327 Q860 361 1000 298 V500H0Z','#b8d988');
    c.restore();
    tree(c,w*.058,h*.579,z*1.55,true);tree(c,w*.133,h*.568,z*.94);tree(c,w*.172,h*.565,z*.55,true);
    fence(c,w*.201,h*.628,z*.91,-1);fence(c,w*.808,h*.637,z*.94,1);
    const green=c.createLinearGradient(0,h*.58,0,h);green.addColorStop(0,'#c5e58e');green.addColorStop(1,'#94cc83');
    c.beginPath();c.moveTo(0,h*.67);c.quadraticCurveTo(.52*w,h*.481,w,h*.678);c.lineTo(w,h);c.lineTo(0,h);c.fillStyle=green;c.fill();
    let seed=29;
    const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
    const u=max(.69,k);
    for(let i=0;i<(mobile?73:185);i++){
      const x=rng(),y=.63+rng()*.39;
      if(x>.27&&x<.73&&y<.917)continue;
      const a=x*w,b=y*h,s=(.25+1.8*(y-.53))*u;
      if(i%3===0){
        oval(c,a-2*s,b,1.7*s,4*s,'#609e5f65',-.65);
        oval(c,a+2*s,b-1*s,1.8*s,5*s,'#609e5f65',.54);
      }else oval(c,a,b,(2+6*rng())*s,1.6*s,i%2?'#7cb6797a':'#d9ef9999');
    }
    for(const [x,y,r] of [[.054,.766,4.3],[.104,.836,5.7],[.22,.98,7],[.27,.74,3],[.678,.945,4],[.806,.779,4],[.933,.827,6],[.96,.802,4],[.856,.955,8],[.029,.937,9],[.127,.96,5],[.751,.74,3]]){
      if(mobile&&((x<.12&&y<.9)||x>.9&&y<.9))continue;
      daisy(c,x*w,y*h,r*u,x>.92||x===.22||x===.678||x===.054);
    }
    if(follow){c.fillStyle='#e9f6f330';c.fillRect(0,0,w,h)}
    c.restore();
  }
  return {path,oval,daisy,paint};
})();

// 同一套关节供 Windows 动态指针和三维试戴使用。所有时序均以秒计。
const LambLife=(()=>{
  const {PI,cos,sin,min,max,abs,hypot}=Math;
  const {clamp,ease,inOut}=K1;
  const {path,oval,daisy}=LambField;
  const actions={
    graze:['吃青草',4.15,'低头吃草'],chase:['追蝴蝶',4.36,'在追蝴蝶'],
    stretch:['伸懒腰',3.12,'伸个懒腰'],fluff:['抖抖毛',1.96,'抖一抖'],
    nap:['打个盹',5.62,'睡着了'],cuddle:['摸摸头',2.45,'蹭蹭你的手'],
    jump:['蹦一下',1.47,'开心跳跳'],baa:['咩一声',1.1,'咩～'],
    idle:['站立',Infinity,'自由活动']
  };
  const ids=Object.keys(actions).slice(0,-1);
  const auto=['graze','chase','fluff','stretch','graze','jump','nap'];
  const base=SpringPrint.pose('idle',.28);
  function state(id,t,clock,aim=[0,0],quiet=false){
    const between=(a,b,c,d)=>inOut(t,a,b,c,d),rise=(a,b)=>ease((t-a)/(b-a));
    const a=clamp(aim[0],-1,1),b=clamp(aim[1],-1,1);
    const calm=quiet&&id==='idle';
    const m={...base,time:clock,rotor:.72*clock,phase:0,head:a*.40,gy:b*.7,gx:a,
      blink:calm?0:inOut(clock%4.75,1.64,1.73,1.77,1.87),reduced:calm,
      flick:0,earWave:0,bow:0,wag:0,reach:0,leap:0,nibble:0};
    let yaw=.09*a,dx=0,dy=0,hop=0,grain=0;
    if(id==='graze'){
      const dip=between(.19,.91,1.37,2.09),want=between(0,.55,2.43,3.94);
      grain=between(1.04,1.21,3.06,3.56);
      const chew=.5-.5*cos(PI*4.55*(t-1.02));
      yaw+=want*.335;m.head=(1-want)*m.head+want*.174;
      m.gy=dip;m.gx=.55*want;
      m.bow=.393*dip-.086*between(1.6,2.26,2.62,3.52)+grain*.046*chew;
      m.lie=.285*dip;m.reach=3.94*dip;
      m.nibble=grain*(.23+.59*chew);
      m.flick=-1.96*dip+grain*chew*2.39;m.wag=sin(t*8)*want*.234;
      m.purr=.98*between(2.35,2.62,3.19,3.54);
      m.blink=max(m.blink,between(.91,1.06,1.34,1.6));
      dx=.024*want;
    }else if(id==='chase'){
      const look=between(0,.45,3.65,4.3),sweep=sin(1.63*t-.14);
      const land=between(1.88,2.52,2.84,3.32);
      const target=look*(1-land)*sweep;
      yaw+=.346*target;m.head=(1-look)*m.head+.5*target;
      m.gx=target;m.gy=-.81*look*(1-land);
      m.bow=-.19*look*(1-land)+.068*land;
      m.earWave=1.77*target;m.flick=1.6*look+3.9*between(2.89,3.05,3.24,3.61);
      m.blink=max(m.blink,between(2.78,2.88,3.02,3.23));
      m.swatR=.65*between(.81,1.09,1.31,1.74);
      hop=.055*between(2.96,3.13,3.16,3.42);
      dx=.061*target;
    }else if(id==='stretch'){
      const bow=between(.02,.91,1.64,2.38),up=between(1.91,2.52,2.61,3.11);
      yaw+=.485*bow;m.stretch=bow;m.lie=.513*bow;
      m.reach=13.83*bow;m.bow=.118*bow-.263*up;
      m.purr=between(.41,.76,1.8,2.41);
      m.flick=-1.84*bow+2.41*up;m.nibble=.98*between(1.72,2.19,2.44,2.69);
      m.leap=1.66*up;dx=-.047*bow;m.wag=.33*bow;
    }else if(id==='fluff'){
      const pulse=between(.06,.27,1.26,1.87),r=t*23.33;
      yaw+=sin(r)*.128*pulse;m.head=m.head*(1-pulse)+sin(r-.57)*.374*pulse;
      m.earWave=4.65*pulse*cos(r+1.14);m.wag=.314*pulse*sin(r-1.16);
      m.flick=2.15*pulse*cos(.5*r);m.bow=.067*pulse*sin(.5*r);
      m.purr=pulse;m.leap=1.24*pulse*cos(r);dx=.013*pulse*sin(r+.71);
    }else if(id==='nap'){
      const rest=between(.08,.93,4.68,5.5),breath=sin((t-.74)*3.4);
      yaw+=.185*rest;m.head=m.head*(1-rest)-.05*rest;
      m.lie=rest;m.gy=rest;m.bow=rest*(-.079+.036*breath);
      m.blink=max(m.blink,between(.16,.74,4.57,5.07));m.leap=.71*breath*rest;
      m.flick=.73*breath*rest+2.9*between(4.75,4.9,5,5.5);
      m.earWave=2.7*between(2.25,2.32,2.38,2.65);
      dy=.024*rest;
    }else if(id==='cuddle'){
      const u=between(.02,.3,1.77,2.42),rub=sin(t*5.73);
      m.head=m.head*(1-u)+u*(.22*rub+.29*a);
      m.bow=-.203*u;m.purr=u;m.lie=.16*u*(1-rub);
      m.wag=.284*sin(t*12)*u;m.flick=1.64*u;m.earWave=2.05*rub*u;
      yaw+=u*(.127*a+.09*rub);dx=.019*rub*u;
    }else if(id==='jump'){
      const arc=(s,d)=>{const u=clamp((t-s)/d);return 4*u*(1-u)};
      const push=between(0,.14,.15,.264),land=between(.648,.77,.78,.899),bump=between(1.1,1.166,1.2,1.45);
      hop=.132*arc(.225,.503)+.063*arc(.83,.309);
      m.lie=.46*push+.37*land+.22*bump;m.purr=between(.19,.39,1.14,1.39);
      m.flick=4.15*(push+land+bump)-25*hop;m.bow=-1.25*hop;
      m.swatL=hop*5.3;m.swatR=hop*5.3;
      yaw+=.117*sin(t*6)*between(0,.35,1.1,1.46);
    }else if(id==='baa'){
      const call=between(.005,.19,.7,1.058);
      m.meow=call;m.bleat=call;m.flick=.93*call;m.wag=.17*sin(t*9)*call;
      m.head*=1-call;m.gy*=1-call;yaw-=.08*call;
    }
    return {id,m,yaw,t,clock,hop,dx,dy:dy-hop,grain};
  }
  // A rosette of soft, folded leaves. The crease, curved edges, pale tip
  // and the attached shadow use one bend, both here and at the lips.
  const leafInk=[
    ['#418767','#65b276','#93d081'],['#4c9d61','#8ace62','#bce878'],
    ['#5aaf57','#ace45f','#d5f480'],['#357f60','#58ab6f','#9adb7b']
  ];
  function blade(c,dir,height,width,tone,bend,dew=false){
    const [deep,light,glint]=leafInk[tone];
    c.save();c.rotate(dir);c.scale(width,height);
    const tip=bend;
    c.beginPath();
    c.moveTo(0,.035);
    c.bezierCurveTo(-.42,-.08,-1.26+tip*.4,-.54,-.88+tip,-.849);
    c.bezierCurveTo(-.62+tip,-1.07,.34+tip,-1.059,.75+tip,-.894);
    c.bezierCurveTo(1.36+tip,-.66,.878+tip*.26,-.176,0,.035);
    c.fillStyle=deep;c.fill();
    c.beginPath();c.moveTo(.06,-.074);
    c.bezierCurveTo(-.13+tip*.25,-.342,-.73+tip,-.794,tip+.15,-.813);
    c.bezierCurveTo(tip+.83,-.85,tip+.49,-.455,.06,-.074);
    c.fillStyle=glint;c.fill();
    c.beginPath();c.moveTo(.16,-.103);
    c.bezierCurveTo(-.55,-.302,tip-1.323,-.671,tip-.778,-.897);
    c.bezierCurveTo(-.41+tip,-1.076,.49+tip,-1.026,.784+tip,-.872);
    c.bezierCurveTo(1.171+tip,-.667,.776+tip*.4,-.304,.16,-.103);
    c.fillStyle=light;c.fill();
    c.beginPath();c.moveTo(-.08,-.175);
    c.bezierCurveTo(-.538,-.36,-.64+tip,-.682,-.157+tip,-.815);
    c.bezierCurveTo(-.277+tip,-.651,tip*.46-.105,-.374,-.08,-.175);
    c.fillStyle=glint;c.fill();
    if(dew){oval(c,tip-.42,-.838,.15,.044,'#edffaada',.05)}
    c.restore();
  }
  function grass(c,x,y,r,angle=0,full=1,wind=0,held=false){
    if(full<.008)return;
    c.save();c.translate(x,y);c.rotate(angle);
    const k=r/54;
    c.scale(k*(.6+.4*full),k*full);
    // Low side shoots have a different inclination from the central leaves.
    blade(c,-1.17+wind*.05,33,9.76,0,-.22);
    blade(c,1.04+wind*.05,36,10.63,3,.37);
    blade(c,-.612+wind*.092,48,11.93,1,.02,true);
    blade(c,.38+wind*.12,54,12.12,0,.32);
    blade(c,-.086+wind*.145,47,10.87,2,.37,true);
    blade(c,.883+wind*.1,35,8.89,1,.29);
    blade(c,-.928+wind*.064,31,9.16,1,-.18);
    blade(c,.22+wind*.073,23.4,7.8,1,-.06);
    if(!held){
      c.save();c.translate(-16,-2);c.rotate(-.39+.09*wind);
      path(c,'M0 0Q-3 -9 0 -16','#4e9260',2.1);
      daisy(c,0,-16,6.48);c.restore();
    }
    c.restore();
  }
  function heart(c,x,y,r,rot=0){
    c.save();c.translate(x,y);c.rotate(rot);c.scale(r,r);
    path(c,'M0 .87C-1.54 -.12 -1.02 -1.34 -.31 -.88Q-.06 -.74 0 -.52C.77 -1.67 1.85 -.37 0 .87Z','#fb766c');
    oval(c,-.48,-.62,.17,.099,'#ffd7bf',-.63);c.restore();
  }
  function moth(c,x,y,r,seconds,bank=0){
    c.save();c.translate(x,y);c.rotate(bank);c.scale(r/22,r/22);
    path(c,'M0 -3Q0 -11 -7 -14M0 -3Q0 -11 7 -14','#704b3b',1.34);
    for(const side of [-1,1]){
      c.save();c.scale(side*(.736+.267*cos(seconds*19.44)),1);
      path(c,'M0 2 C2 -8 17 -22 21 -13 C26 -6 17 2 12 3 C20 6 18 17 9 15 Q2 14 0 2Z','#f68947');
      path(c,'M2 0 C10 -12 17 -17 19 -12 C22 -5 11 0 2 0Z M3 4Q13 1 14 8Q12 16 7 11Z','#ffd560');
      oval(c,14,-9,2.5,2.8,'#fff7c3');oval(c,10,8,1.5,1.5,'#fff4b8');c.restore();
    }
    oval(c,0,1,2.6,8,'#784f37');oval(c,0,-5,3.1,3.1,'#64432e');
    c.restore();
  }
  function bite(c,x,y,r,t){
    const shrink=1-.243*ease((t-1.76)/.17)-.268*ease((t-2.29)/.17)-.233*ease((t-2.78)/.16)-.256*ease((t-3.18)/.18);
    if(shrink<=.004)return;
    c.save();c.translate(x,y);c.rotate(.46+.117*cos(t*14.3)-.37*ease((t-1.23)/.52));c.scale(r*shrink,r*min(1,shrink*2.1));
    path(c,'M0 0Q.16 .124 .366 .15','#458558',.068);
    c.translate(.18,.087);
    blade(c,2.307,.543,.156,0,-.11);
    blade(c,1.42,.847,.184,1,.25,true);
    blade(c,1.955,.567,.131,2,-.146);
    c.restore();
  }
  function love(c,x,y,z,t,offset){
    for(let i=0;i<3;i++){
      const d=clamp((t-offset-i*.37)/.96);
      if(d<=0||d>=1)continue;
      c.save();c.globalAlpha=1-ease((d-.56)/.44);
      const s=i%2?-1:1;
      heart(c,x+s*z*(.38+.135*d+.026*i),y-z*(.064+.282*d),z*(.028+.009*i)*sin(d*PI)**.49,.32*s);
      c.restore();
    }
  }
  // The returned landmarks are in scene pixels and include pitch, gait and leap.
  function render(c,x,y,z,a,id,view,props={}){
    const {m,t,clock,yaw}=a,action=a.id,sz=z/90,field=props.field;
    const cx=x+z*a.dx,cy=y+z*a.dy,floor=y+.426*z;
    if(field)SpringPrint.shadow(c,cx,floor,z*(.425-a.hop*.69),.063*z,1.31-4.51*a.hop);
    const s=SpringWear.draw(c,cx,cy,z,m,yaw,id,{viewport:view,live:props.live||0},!!props.rim);
    const point=p=>[cx+p[0]*sz,cy+(p[1]+s.yShift)*sz];
    const nose=point(s.nose),mouth=point(s.faceAt(s.lipX,s.lipY+(z>110?1.24:2.7)));
    const pad=field?Math.min(.375*z,field.w*.23):0;
    const start=field?[max(26,field.w*.5-min(field.w*.352,.779*z)),floor-.021*z]:null;
    let butterfly=null;
    if(field){
      const r=clamp(z*.156,36,79);
      if(props.drag)grass(c,props.drag[0],props.drag[1]+.63*r,r,.21,.99,sin(clock*7.53),true);
      else if(action!=='graze'||t>2.43){
        const g=action==='graze'?ease((t-2.43)/1.2):1;
        oval(c,start[0],start[1],.57*r,.084*r,'#507e5044');
        grass(c,start[0],start[1],r,.032*sin(2.2*clock),g,sin(clock*2.45));
      }
      if(action==='graze'&&t<1.73){
        const from=props.feed||start;
        const d=ease(t/.706);
        const gx=(1-d)*from[0]+d*mouth[0],gy=(1-d)*from[1]+d*floor-.069*z*sin(d*PI);
        const n=1-.416*ease((t-.54)/.394)-.238*ease((t-1.016)/.36)-.346*ease((t-1.37)/.36);
        grass(c,gx,gy,r,-.126*d,n,sin(clock*5.11),d>.19);
      }
    }
    if(!field&&action==='graze'&&t<1.7){
      const progress=inOut(t,0,.36,1.04,1.68),r=clamp(z*.248,10.5,44);
      grass(c,x+.21*z,y+.44*z,r,-.1,progress*(1-.33*ease((t-.55)/.39)),sin(t*4),true);
    }
    if(action==='graze'){
      if(t>1.073&&t<3.44)bite(c,...mouth,max(z*.113,field?0:6.35),t);
      for(let i=0;i<5;i++){
        const d=clamp((t-1.57-.31*i)/.54);
        if(d>0&&d<1)oval(c,mouth[0]+z*(.026+(.09+.028*sin(i))*d),mouth[1]+z*(.125*d*d-.044*sin(d*PI)),z*.008*sin(PI*d),z*.004,'#62913d',i+4*d);
      }
      love(c,cx,cy,z,t,2.51);
    }else if(action==='cuddle'){love(c,cx,cy,z,t,.13)}
    else if(action==='nap'){
      for(let j=0;j<3;j++){
        const d=((t+.524*j)%1.58)/1.58,g=inOut(t,.47,1.12,4.31,4.96)*sin(d*PI);
        if(g<.02)continue;
        const r=z*(.019+d*.021);
        c.save();c.globalAlpha=g;c.translate(cx+z*(.313+.152*d+.039*sin(PI*2*d)),cy-z*(.031+.421*d));c.rotate(-.19+.34*d);c.scale(r,r);
        path(c,'M-.75 -.84H.74L-.76 .74H.81','#43698b',.42);c.restore();
      }
    }else if(action==='fluff'||action==='jump'){
      for(let j=0;j<8;j++){
        const jumping=action==='jump';
        const d=clamp((t-(jumping?(j<4?.15:.763):.154+j*.132))/.694);
        if(d<=0||d>=1)continue;
        const k=j%2?-1:1,u=sin(d*PI);
        const X=x+z*k*((jumping?.16:.315)+.217*d+.038*sin(j)),Y=jumping?floor-z*(.073+.027*sin(j))*u:y-z*(.218*sin(j*5)+.22*d);
        oval(c,X,Y,z*.017*u,z*.014*u,'#fffef4');
        oval(c,X+z*.029*k,Y-z*.022,z*.008*u,z*.009*u,'#fffef4');
      }
    }
    if(action==='chase'||field){
      const u=action==='chase'?t:0;
      const extent=field?min(field.w*.342,z*.713):z*.525;
      const idleX=x+extent+z*.023*sin(1.28*clock),idleY=y-z*(.194+.039*cos(2.05*clock));
      const arrive=inOut(u,0,.86,3.57,4.32),land=inOut(u,1.87,2.43,2.98,3.54);
      let bx=idleX+(x+sin(u*1.67)*extent*.82-idleX)*arrive;
      let by=idleY+(-.135*z-.073*z*sin(u*4.98))*arrive;
      const r=field?clamp(z*.057,13,31):max(4.35,z*.079);
      bx+=(nose[0]-bx)*land;by+=(nose[1]-.41*r-by)*land;
      butterfly=[bx,by];
      moth(c,bx,by,r,clock,-.27+.32*arrive+.3*sin(clock*3.22));
    }
    const bounds=s.bounds.map((v,i)=>i%2?cy+(v+s.yShift)*sz:cx+v*sz);
    return {nose,mouth,center:[cx,cy],start,butterfly,size:z,s,bounds,pad};
  }
  function layout(w,h,id){
    const cap=id&&id!=='none',z=min(w*.824,h*(cap?.685:.784));
    return {w,h,z,x:w*.5,y:h*.838-z*.425};
  }
  const svg={
    graze:'<path fill="#449563" d="M24 41Q7 32 6 13Q22 19 24 41Z"/><path fill="#77b64c" d="M23 41Q11 18 27 4Q36 21 23 41Z"/><path fill="#33825a" d="M24 41Q25 21 43 16Q40 37 24 41Z"/><path stroke="#bdde6e" stroke-width="2" d="M24 36Q23 22 26 13"/>',
    chase:'<path fill="#f38f48" d="M24 25C5-11 -6 24 11 26C1 34 14 48 24 30C34 48 47 34 37 26C54 24 43-11 24 25Z"/><path fill="#ffcf62" d="M19 22C9 20 6 10 13 13ZM29 22C39 20 42 10 35 13ZM21 29Q14 39 13 31Q13 27 21 29M27 29Q34 39 35 31Q35 27 27 29"/><path stroke="#744739" stroke-width="3.5" d="M24 19V33"/><path stroke="#744739" stroke-width="1.6" d="M24 20Q24 13 19 11M24 20Q24 13 29 11"/>',
    stretch:'<g stroke="#ec9d3f" stroke-width="3.4"><path d="M24 4v5m0 30v5M4 24h5m30 0h5M10 10l4 4m20 20 4 4m0-28-4 4M14 34l-4 4"/></g><circle cx="24" cy="24" r="12" fill="#ffc75a"/><path d="M16 24q2-5 5 0m6 0q3-5 5 0m-11 4q3 4 6 0" stroke="#795138" stroke-width="1.9"/>',
    fluff:'<path fill="#8bbfd6" d="M12 34C-4 32 0 18 8 16Q11 5 21 9Q32 1 38 15C50 17 50 33 38 35Q29 45 20 36Q16 39 12 34Z"/><path stroke="#f4fcff" stroke-width="3.3" d="M10 20h13a4 4 0 1 0-4-4M7 26h25a4 4 0 1 1-4 4"/><circle fill="#6caac6" cx="40" cy="7" r="3"/>',
    nap:'<path fill="#8982cf" d="M29 5C1-1 -5 40 23 43Q39 44 44 27Q16 35 29 5Z"/><path fill="#ffbc4c" d="M37 6Q38 13 44 14Q38 15 37 21Q36 15 30 14Q36 13 37 6Z"/><path stroke="#fff9fa" stroke-width="2.3" d="M11 25q2 4 5 0m3 1q2 4 5 0"/>',
    cuddle:'<path fill="#f27c85" d="M24 42C-11 20 7-6 24 13C41-6 59 20 24 42Z"/><path stroke="#ffdad4" stroke-width="3.7" d="M11 19q0-5 5-6"/>',
    jump:'<path d="M9 40q-3-30 15-30t15 30" stroke-width="3.4" stroke="#73b1a6" stroke-dasharray="3 6"/><path fill="#eb8871" d="M12 29Q24 8 36 29Q37 32 33 32L24 25L15 32Q11 33 12 29Z"/><ellipse fill="#78c3ad" cx="24" cy="40" rx="7" ry="2"/>',
    baa:'<path fill="#77a9e7" d="M6 34C-9 4 40-7 45 19Q49 40 22 38L10 44Q6 46 7 41Z"/><g fill="#fff"><circle cx="15" cy="22" r="2.7"/><circle cx="24" cy="22" r="2.7"/><circle cx="33" cy="22" r="2.7"/></g>'};
  const icon=id=>'<svg viewBox="0 0 48 48" style="stroke:none" aria-hidden="true">'+svg[id]+'</svg>';
  return {actions,ids,auto,state,render,layout,icon,grass};
})();

// Same 32×32 shape and 16,16 hotspot for CSS cursors, desktop assets and previews.
// Coordinates below are CSS pixels. Only the pose clock consumes elapsed time.
const LambPointer=(()=>{
  const colors=[
    ['#24242a','墨黑'],['#ffffff','雪白'],['#fa4144','朱红'],
    ['#ffce26','明黄'],['#25cb74','草绿'],['#3788ff','天蓝']
  ];
  const sizes=[32,48,64,80,96],key='lamb.pointer.v1';
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  const valid=(i,max)=>Number.isInteger(i)&&i>=0&&i<max;
  const prefs={color:0,size:48,bar:'walk'};
  function dot(c,x,y,color=prefs.color,size=prefs.size){
    const r=2.56+clamp((size-32)/64,0,1)*1.53;
    const dark='#22232e',pale='#ffffff',light=color===1||color===3||color===4;
    const disc=(R,col)=>{
      c.beginPath();c.arc(Math.floor(x)+.5,Math.floor(y)+.5,R,0,Math.PI*2);c.fillStyle=col;c.fill();
    };
    disc(r+1.9,light?pale:dark);disc(r+1,light?dark:pale);disc(r,colors[color][0]);
  }
  const lut=new Map();
  function png(color=prefs.color,size=prefs.size){
    const k=color+'-'+size;
    if(!lut.has(k)){
      const cv=document.createElement('canvas');cv.width=cv.height=32;
      dot(cv.getContext('2d'),16,16,color,size);lut.set(k,cv.toDataURL());
    }
    return lut.get(k);
  }
  function cursor(color=prefs.color,size=prefs.size){
    return 'url("'+png(color,size)+'") 16 16, crosshair';
  }
  // The body keeps a fixed gap to the tip. At the upper edge, place it
  // below the tip. Clamping depends on this input only, never the last frame.
  function anchor(x,y,w,h,size){
    const side=Math.min(w/2,.626*size+3),top=Math.min(h*.54,.738*size+4);
    const bottom=Math.min(h-top,.606*size+3),lift=.49*size+8,drop=top+7;
    const Y=y>=top+lift?y-lift:y+drop;
    let X=x;
    const fixed=clamp(Y,top,h-bottom);
    if(Math.abs(fixed-y)<size*.45)X+=x<w*.5?side+4:-side-4;
    return [clamp(X,side,w-side),fixed];
  }
  // A compositor layer is positioned directly by the event. No transition,
  // lerp, follow queue, timeout or wait for the next pose render.
  class Sprite {
    constructor(host){
      const el=this.el=document.createElement('canvas');
      el.className='lambSprite';el.setAttribute('aria-hidden','true');
      el.style.cssText='position:absolute;left:0;top:0;right:auto;bottom:auto;pointer-events:none;will-change:transform;transform-origin:0 0;transition:none;display:none';
      this.host=host;host.appendChild(el);
      this.c=el.getContext('2d',{willReadFrequently:true});
      this.half=0;this.shown=false;this.lastStamp=-Infinity;
    }
    resize(size,w,h){
      this.size=size;this.w=w;this.h=h;
      const half=this.half=Math.ceil(Math.max(77,size*1.16));
      const ratio=Math.min(2,window.devicePixelRatio||1);
      const W=Math.ceil(2*half*ratio);
      if(this.el.width!==W||this.el.height!==W){
        this.el.width=this.el.height=W;
        this.el.style.width=this.el.style.height=(2*half)+'px';
      }
      this.c.setTransform(W/(2*half),0,0,W/(2*half),0,0);
    }
    place(x,y){
      this.x=x;this.y=y;
      this.el.style.transform='translate3d('+(x-this.half)+'px,'+(y-this.half)+'px,0)';
      if(!this.shown){this.el.style.display='block';this.shown=true}
    }
    move(x,y,stamp=0){
      if(stamp&&stamp<this.lastStamp)return false;
      if(stamp)this.lastStamp=stamp;
      this.pointerX=x;this.pointerY=y;
      this.place(...anchor(x,y,this.w,this.h,this.size));return true;
    }
    hide(){
      this.el.style.display='none';this.shown=false;this.lastStamp=-Infinity;
    }
    clear(){
      const d=this.half;this.c.clearRect(0,0,2*d,2*d);
      const L=d-this.x,T=d-this.y;
      return {c:this.c,x:d,y:d,viewport:[Math.max(1,L+3),Math.max(1,T+3),Math.min(2*d-1,L+this.w-3),Math.min(2*d-1,T+this.h-3)]};
    }
  }
  return {colors,sizes,dot,png,cursor,anchor,Sprite};
})();
// 画圈用最近不到一秒的坐标，单位为逻辑像素和秒。与桌面端/画圈手势.cs 同步。
// 不累计总路程。直线猛甩、拖拽、往返摆动和缓慢绕圈都不能触发。
const LambTumble=(()=>{
  const {PI,sin,cos,min,max,abs,hypot,atan2}=Math;
  const {ease,inOut}=K1;
  const duration=3.4;
  class Tracker {
    constructor(){this.points=[];this.until=0}
    reset(){this.points.length=0}
    move(x,y,now){
      if(now<this.until)return false;
      const p=this.points,prev=p.at(-1);
      if(prev){
        const dt=now-prev.t;
        if(dt<.007)return false;
        if(dt>.18)this.reset();
        else if(hypot(x-prev.x,y-prev.y)<2.5)return false;
      }
      while(p.length&&now-p[0].t>.94)p.shift();
      p.push({x,y,t:now});
      let left=x,right=x,top=y,bottom=y;
      // 尝试不同起点，允许入圈之前有一小段直线。
      for(let i=p.length-2;i>=0;i--){
        const v=p[i];
        left=min(left,v.x);right=max(right,v.x);top=min(top,v.y);bottom=max(bottom,v.y);
        const w=right-left,h=bottom-top;
        if(p.length-i<8||min(w,h)<38||min(w,h)<max(w,h)*.42)continue;
        if(hypot((x-v.x)/w,(y-v.y)/h)>.37)continue;
        let sweep=0,travel=0,u=0,q=0;
        for(let j=i;j<p.length;j++){
          const a=(2*p[j].x-left-right)/w,b=(2*p[j].y-top-bottom)/h;
          const r2=a*a+b*b;
          if(r2<.17||r2>1.94){sweep=0;break}
          if(j>i){
            const d=atan2(u*b-q*a,u*a+q*b);
            if(abs(d)>1.68){sweep=0;break}
            travel+=abs(d);sweep+=d;
          }
          u=a;q=b;
        }
        if(abs(sweep)>=1.79*PI&&abs(sweep)>=.83*travel){
          this.reset();this.until=now+duration+1.05;
          return true;
        }
      }
      return false;
    }
  }
  // 围绕脊柱侧翻，先踉跄，再仰倒、交替蹬腿，最后撑起来。
  // 姿态直接参与关节、毛团、脸和配饰的空间投影，脚和帽子都保留深度。
  // Fade out before the body tips past the side. Bring the item back only
  // once the hooves are down and the head is upright again.
  const topOpacity=t=>1-inOut(t,.055,.435,2.98,3.34);
  function pose(t){
    const m=LambLife.state('idle',0,t).m;
    const out=ease((t-.24)/.52),up=ease((t-2.35)/.61),f=out-up;
    const wobble=inOut(t,.04,.17,.3,.46);
    const bounce=max(0,t-.75),rebound=max(0,t-2.95);
    const sprawl=inOut(t,.43,.74,2.38,2.72);
    m.tip=PI*f-.255*wobble+.22*sin(15*bounce)*Math.exp(-3.65*bounce)
        -.146*sin(19*rebound)*Math.exp(-8*rebound);
    m.roll=sprawl*(.039+.044*sin(t*6.7));
    m.splay=sprawl;
    m.topOpacity=topOpacity(t);
    m.dizzy=inOut(t,.02,.165,2.58,2.99);
    m.head=.45*wobble-.078*sprawl*sin(t*7.94);
    m.flick=-3.9*sprawl+sin(12*t)*m.dizzy*1.75;
    m.earWave=sin(t*14)*m.dizzy*1.9;
    m.blink=inOut(t,2.84,2.93,2.995,3.09);
    m.purr=inOut(t,2.88,3,3.04,3.18)*.8;
    m.wag=.17*m.dizzy*sin(t*9);
    m.rotor=t*4.86;
    const yaw=.45*sin(f*2*PI)+.36*sin(t*13)*wobble+.067*sin(t*6.1)*sprawl;
    const lift=.241*ease((f-.31)/.68)+.044*sin(f*PI)**2+.026*inOut(t,2.79,2.93,2.96,3.08);
    return {m,yaw,lift};
  }
  function render(c,x,y,z,t,id,view,options={}){
    const {m,yaw,lift}=pose(t);
    // 指针靠近顶边时羊在热点下方，翻身只需轻微上移，避开点击圆点。
    const cy=y-z*lift*(options.centered?.23:options.below?.146:1),live=options.live??1;
    const align=(options.facing||0)*(1-inOut(t,0,.235,2.94,duration));
    const s=SpringWear.draw(c,x,cy,z,m,yaw+align,id,{viewport:view,live},options.rim??true);
    // 一小圈轻快的金色光点只出现在仰躺阶段。
    const show=inOut(t,.69,.93,2.18,2.52);
    if(show>0){
      c.save();c.translate(x,cy-.566*z);c.scale(z/90,z/90);
      c.globalAlpha*=show;c.lineCap='round';
      for(let i=0;i<3;i++){
        const a=t*5.25+i*(2*PI/3);
        c.beginPath();c.ellipse(0,0,25,5.1,-.09,a-.98,a-.24);
        c.strokeStyle='#ffbc36';c.lineWidth=1.65;c.stroke();
        const X=cos(a)*25,Y=sin(a)*5.1-.09*X;
        c.beginPath();c.arc(X,Y,2.41+.68*sin(a),0,2*PI);
        c.lineWidth=1.5;c.strokeStyle='#fff9df';c.stroke();
        c.fillStyle=i===1?'#ff915b':'#ffbf2e';c.fill();
      }
      c.restore();
    }
    return s;
  }
  return {duration,Tracker,topOpacity,pose,render};
})();

// 姿势与定位分开计算。坐标跟当前热点走，只有追赶距离、转身与关节带惯性。
// Path 的数值与桌面端/追随轨迹.cs 镜像。+Z 朝向观察者，对应屏幕向下。
const LambRun=(()=>{
  const {sin,cos,hypot,exp,atan2,abs,min,max,PI}=Math;
  const {clamp,ease}=K1;
  const tau=PI*2,arc=a=>atan2(sin(a),cos(a));
  const blend=(dt,k)=>1-exp(-dt*k);
  class Path{
    constructor(){this.reset()}
    reset(){
      this.ready=false;this.course=0;this.activity=0;this.energy=0;this.step=0;
      this.lastMove=-5;this.vx=0;this.vy=0;
    }
    advance(x,y,z,t,bounds,quiet=false){
      const fresh=!this.ready||t-this.t>.38;
      const dt=fresh?1/60:clamp(t-this.t,.001,.08);
      const dx=fresh?0:x-this.px,dy=fresh?0:y-this.py,d=hypot(dx,dy);
      this.t=t;this.px=x;this.py=y;this.ready=true;
      if(d>.15){
        const speed=d/dt,turn=clamp(speed/(z*12)),a=blend(dt,38);
        if(t-this.lastMove>.155){this.vx=dx/d;this.vy=dy/d;}
        else{
          // A short directional average damps noise while retaining diagonal motion.
          const gain=max(a,min(.93,d/(.39*z)));
          this.vx+=(dx/d-this.vx)*gain;this.vy+=(dy/d-this.vy)*gain;
        }
        this.lastMove=t;
        const course=atan2(this.vx,this.vy);
        let delta=arc(course-this.course);
        if(abs(delta)>2.82&&abs(this.course)>1)delta=-Math.sign(this.course)*abs(delta);
        const turnLimit=dt*24+min(.92,d/z*.95);
        this.course=arc(this.course+clamp(delta*max(blend(dt,36),min(1,d/z*1.6)),-turnLimit,turnLimit));
        this.energy+=(turn-this.energy)*max(.15,blend(dt,19));
      }else if(t-this.lastMove>.055)this.energy*=exp(-dt*10);
      const drive=t-this.lastMove<.105?1:0;
      this.activity+=(drive-this.activity)*blend(dt,drive?26:10.8);
      this.step=(this.step+dt*tau*(1.2+this.energy*1.79)*this.activity)%tau;
      const move=quiet?0:this.activity,course=quiet?0:this.course;
      const sx=sin(course),sy=cos(course);
      // Contract after a stop. A little more space on the hat side keeps
      // the hit point clear even with the tallest item.
      const radius=8+z*(.555+max(0,-sy)*.189+move*(.252+.22*this.energy));
      let X=x-sx*radius,Y=y-sy*radius;
      const [l,top,r,b]=bounds;
      const side=min((r-l)/2,.602*z+3),up=min((b-top)*.55,.741*z+4);
      const down=min(b-top-up,.536*z+3);
      const left=l+side,right=r-side,ceiling=top+up,floor=b-down;
      X=clamp(X,left,right);Y=clamp(Y,ceiling,floor);
      // When a screen edge blocks the direct route, move around the pointer
      // on the inside edge, keeping the click point uncovered.
      const risk=.505*z+7+.17*z*clamp((Y-y)/z);
      if(hypot(x-X,y-Y)<risk){
        const options=[[clamp(x-radius,left,right),Y],[clamp(x+radius,left,right),Y],
          [X,clamp(y-radius,ceiling,floor)],[X,clamp(y+max(radius,.74*z+7),ceiling,floor)]];
        let best=Infinity;
        for(const [a,b] of options){
          const shortage=max(0,.53*z+7+.18*z*clamp((b-y)/z)-hypot(x-a,y-b));
          const cost=shortage*8+hypot(a-(fresh?x:this.x),b-(fresh?y:this.y))+.25*hypot(a-x+sx*radius,b-y+sy*radius);
          if(cost<best){best=cost;X=a;Y=b}
        }
      }
      this.x=X;this.y=Y;this.bearing=atan2(x-X,y-Y);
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

export {SpringWear as wardrobe,LambLife as life,SpringPrint as art,LambPointer as pointer,KittenMotion as Kinetics,LambTumble as tumble,LambRun as run};
