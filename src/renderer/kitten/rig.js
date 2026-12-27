// Feline joint track. +Y is height; +Z is the direction of the nose.
// Each projected stroke has a rounded cross-section, including the toes.
import {clamp,ease,lerp,inOut} from './motion.js';
const {hypot,cos,sin,PI}=Math;
const wave=(t,phase=0)=>sin(PI*2*(t+phase));
const v=(x,y,z)=>[x,y,z];
const mix=(a,b,x)=>a.map((n,i)=>lerp(n,b[i],x));
const envelope=(t,a,b)=>ease((t-a)/(b-a));
const tau=2*PI;
export const region={TAIL:0,HIND:1,FOOT:2,FLANK:3,CHEST:4,ARM:5,PAD:6,THROAT:7,EAR:8,FACE:9};
export function rig(m,o){
  const {phase:f,time:t,t:u,name:id}=m,q=m.reduced?.15:1;
  const walk=m.stand,pace=m.pace;
  const sprint=clamp((pace-.87)/.31);
  const step=pace*walk,scamper=step*sprint;
  const bob=(.76-cos(2*f+.6)*.86)*step+sin(f-.28)*scamper*3.55;
  const breathe=sin(t*2.92)*q;
  const hit=Math.max(m.swatL,m.swatR),pounce=id==='both';
  const w=pounce?1:.24;
  const charge=hit>0?inOut(u,0,.1,.14,.23):0;
  const jump=hit>0?inOut(u,.12,.34,.44,.6)*q:0;
  const slam=hit>0?inOut(u,.38,.61,.71,1):0;
  const roll=id==='roll'&&!m.reduced?(m.tuck??inOut(u,0,.115,.875,1)):0;
  const wobble=id==='dizzy'?inOut(u,.268,.394,.508,.65)*sin((u-.296)*34):0;
  const sprawl=id==='dizzy'?inOut(u,.475,.621,.79,.943):0;
  const rest=m.lie;
  const twist = -sprawl*(2.27+.104*sin((u-.57)*32));
  const flail=sprawl*inOut(u,.514,.619,.766,.884);
  const rc=cos(m.roll),rs=sin(m.roll);
  const wink=m.purr,stretch=m.stretch;
  const pawsUp=Math.max(hit,wink*.6);
  const restingFeet=1-walk;
  const teeter=clamp(m.turn*.83,-1,1);
  const ball=id==='yarn'?(m.toyPull??ease(u*10)):0;
  const sitting=(1-walk)*(1-rest)*(1-hit)*(1-roll)*(1-m.dizzy);
  const curled=m.lie;
  const seatTurn=q*sitting*cos(m.yaw);
  const yaw=lerp(m.yaw*(1-sprawl)-seatTurn*.38,-1.06,curled);
  const low=Math.max(rest,stretch*.84,slam*.55,ball*.58);
  const lean=teeter*walk*2.2+sin(f)*step*1.12+m.purr*2*sin(u*tau)*q;
  const rising=jump*(3+w*10)-charge*4+3*m.meow+q*wink*1.9;
  const pitch=lerp(.366,.42,rest);
  const A=sin(yaw),B=cos(yaw),D=Math.sqrt(1-pitch*pitch);
  const hand=id==='dizzy'||id==='purr'?clamp(A*4+.18,-1,1):m.fan??(A<0?-1:1);
  const bowBehind=ball*ease((B-.54)/.4);
  // Shift the weight on to one haunch when the toy is in front. Keep the
  // front paws aimed at the toy, with a clear channel for the raised tail.
  const haunchShift=-hand*bowBehind*15.62;
  const aim=m.head*1.13+m.gx*.12+teeter*.15+sin(u*PI*2)*m.purr*.32;
  const look=clamp(aim-.43*cos(t*1.35)*q*sitting*(1-low)*cos(m.yaw)**2,-.83,.83);
  // Neck yaw is local to the spine, even during multiple revolutions.
  const faceYaw=yaw+clamp(look+.24*seatTurn,-.89,.89)*(1-m.dizzy)*(1-roll)*(1-curled)+curled*1.116;
  const C=cos(faceYaw),S=sin(faceYaw);
  const splay=twist+wobble*.52+teeter*.038*walk*(1-roll);
  const flip=cos(splay),dip=sin(splay);
  const project=(p,face=false)=>{
    const [x,ph,pz]=p;
    // Forward roll around the lateral axis. The paws and ears pass behind
    // the round back while the contact shadow stays on the floor.
    const chin=face?.621*roll:0;
    const localH=ph*cos(chin)-pz*sin(chin);
    const localZ=ph*sin(chin)+pz*cos(chin);
    const h=16+(localH-16)*rc-localZ*rs+roll*1.3;
    const z=(localH-16)*rs+localZ*rc;
    const sinY=face?S:A,cosY=face?C:B;
    const rx=cosY*x+sinY*z,depth=z*cosY-x*sinY;
    const ry=17-h*D+pitch*depth;
    return [rx*flip-ry*dip,18+rx*dip+ry*flip+sprawl*1.33,depth*D+h*pitch];
  };
  const origin=project([0,0,0]);
  const faceOrigin=project([0,0,0],true);
  const point=(center,dir)=>[center[0]+dir[0]-faceOrigin[0],center[1]+dir[1]-faceOrigin[1],center[2]+dir[2]-faceOrigin[2]];
  const lines=[];
  const bone=(a,b,r,s,part,k=1.55,flag=0)=>lines.push({a,b,r,s,part,k,flag,z:(a[2]+b[2])*.5+1.6*r});
  const blob=(a,r,part,k,flag)=>bone(a,a,r,r,part,k,flag);
  // The pelvis stays low when sitting. At speed the shoulder leads the elastic spine.
  const h0=lerp(11.02,21.76,walk)+bob*.8+rising*.64+stretch*4+sin(f+.8)*scamper;
  const h1=lerp(23.95,24.86,walk)+bob+rising-.74*charge+sin(f-1)*scamper;
  const rump=v(-lean*.84+3.85*sitting,lerp(h0,10,rest)+sitting*1.07,
    lerp(-5.3,-12.2-5.88*sprint,walk)-rest*5.6);
  const front=v(lean+sitting*.45,lerp(h1,9.3,low)+breathe*.42,lerp(.85,8.37+5.81*sprint,walk)+3*stretch+4*rest+4*slam);
  rump[0]+=haunchShift;
  front[0]+=.37*haunchShift;
  const throat=v(front[0]+lean*.23,front[1]+lerp(10.2,4.86,walk)*(1-low),front[2]+3.7*walk);
  const bh=lerp(46.82,45.84,walk)-sprint*4.29+.68*breathe-1.47*m.gy+
    rising+bob*.96+1.7*wink-2.7*m.kick+sin(2*f-.36)*step*.5;
  const skull=v(lean*1.05-sitting*.48,lerp(bh,14.2,Math.max(rest,stretch,slam*.59,ball*.555)),
    lerp(6.98,21.37+sprint*5.7,walk)+5.4*slam+6*stretch+1.6*ball+9.3*rest*(1-walk));
  if(rest>.015){
    skull[0]-=rest*2;
    front[2]+=3*rest;
  }
  const settle=(p,target,ratio)=>{for(let i=0;i<3;i++)p[i]=lerp(p[i],target[i],ratio)};
  settle(rump,[0,17.7,-5],roll);
  settle(front,[0,16.8,1.7],roll);
  settle(throat,[0,16.1,4.5],roll);
  settle(skull,[0,16.75,6.81],roll);
  settle(rump,[0,11,-6],sprawl);
  settle(front,[0,24,2.1],sprawl);
  settle(throat,[0,29.4,5.1],sprawl);
  settle(skull,[1.26,37.2,8.42],sprawl);
  const N=project(skull);
  // Let the jaw settle just clear of the floor. Curl the pelvis behind the
  // shoulder rather than rotating the entire sleeping cat into a pancake.
  N[0]=lerp(N[0],-10.51,curled);
  N[1]=lerp(N[1],19.36+.24*breathe,curled);
  N[2]+=8.44*curled;
  settle(N,[-15.9,21.64+.53*wave(t*2.83),23.1],sprawl);
  const mellow=clamp((1-walk)*(1-low)*(1-hit));
  const curiosity=q*mellow*(.5+.5*cos(t*1.55));
  N[0]+=((.4+2.4*curiosity)*sin(t*1.3)-1.21)*mellow;
  const radius=(17.7-2.29*walk+.28*rest-1.92*roll)*o.head*(1+.39*(o.headW-1))*(1+.033*charge+.042*wink);
  const tilt=.245*curled-m.turn*.15+.132*wobble-.129*sprawl+q*(1-roll)*((-.263*curiosity*cos(t*1.35)+.034*sin(t*1.29)*(1-step))*C+.26*wink*sin(u*tau)+.16*sprawl+.045*(m.swatL-m.swatR));
  const ct=cos(tilt),st=sin(tilt);
  const headAt=(x,y,z)=>point(N,project([ct*x-y*st,st*x+ct*y,z],true));
  const R=region;
  const torso=(14.45-3.04*walk+.22*rest+.64*roll+1.04*sprawl+1.11*sitting)*o.torso;
  const rear=project(rump),chest=project(front),breast=project(throat);
  rear[0]=lerp(rear[0],12.3,curled);rear[1]=lerp(rear[1],20-breathe*.94,curled);
  chest[0]=lerp(chest[0],1.72,curled);chest[1]=lerp(chest[1],20-.66*breathe,curled);
  settle(rear,[11.7,16.57+1.07*wave(t*1.62),6.11],sprawl);
  settle(chest,[.41,19.64,8.6],sprawl);
  settle(breast,[-5.26,19.88,13.6],sprawl);
  const hoof=5.65;
  const axis=(x,y,z)=>headAt(x,y,z).map((n,i)=>n-N[i]);
  const sideVector=project([1,0,0]).map((n,i)=>n-origin[i]);
  const forwardVector=project([0,0,1]).map((n,i)=>n-origin[i]);
  const joints={head:N,sideVector,forwardVector,axes:[axis(1,0,0),axis(0,1,0),axis(0,0,1)],chest,back:rear,neck:breast,spine:mix(chest,rear,.49),legs:[],ears:[],tail:[]};
  bone(rear,chest,torso+1.47,torso+.08,R.FLANK,3.06);
  bone(chest,breast,torso+.18,torso-.38,R.CHEST,2.4);
  bone(breast,N,torso-.41,torso-1.66,R.THROAT,3.5);
  // Two-sided gait. A planted foot slides in local cat space only as much as
  // the spine advances. A trailing hind leg reaches the same spot a moment later.
  for(const sign of [-1,1]){
    for(const back of [true,false]){
      const tread=f/tau+(sign<0?.5:0)+(back?.196+.18*sprint:0)+(sign>0?.21*sprint:0);
      const cycle=tread-Math.floor(tread),contact=.617-.237*sprint;
      const swing=clamp((cycle-contact)/(1-contact)), lift=sin(PI*swing)**1.65;
      const length=lerp(21.6,24.8,sprint)*step;
      const reach=(cycle<contact?.5-cycle/contact:ease(swing)-.5)*length;
      const ankle=(back?5.44:5.26)+lift*pace*(5.5+sprint*1.9)+Math.max(0,bob-3.2)*sprint;
      if(back){
        const open=sign*(6.31+3.86*restingFeet)+3.14*sitting+haunchShift;
        const thigh=[open,rump[1]-.6,rump[2]+.1];
        let toes=[open,ankle,-12.54+reach-6.1*sprint-3*stretch];
        toes=mix(toes,[sign*8.4+sitting*2.72,4.9,3.9],restingFeet);
        toes=mix(toes,[sign*7.5,4.93,-2.7],rest);
        toes[1]+=jump*w*6.8;
        settle(thigh,[sign*6.6,15.1,-4.3],roll);
        settle(toes,[sign*6.03,10.9,-2.1],roll);
        settle(toes,[sign*(9.2+1.22*wave(4*t)*flail),4.36+flail*sign*2.11*wave(5*t),2.26+sign*4],sprawl);
        const knee=[open+.32*sign,lerp(thigh[1],toes[1],.63),lerp(thigh[2],toes[2],.54)-2.15*walk];
        const haunch=project(thigh),hock=project(knee),foot=project(toes);
        settle(haunch,[12+sign*4.16,16.8,6+sign*4],sprawl);
        settle(foot,[18.68+sign*8.47+2.36*wave(t*2.12),10.28-11.46*flail+sign*(7.9+3.35*wave(t*2.83)),7-sign*5],sprawl);
        settle(hock,mix(haunch,foot,.53),sprawl);
        joints.legs.push({knee:haunch,paw:hock,foot,hind:true,sign});
        bone(haunch,hock,8.28,5.88,R.HIND,4.7,sign);
        bone(hock,foot,5.45,hoof,R.FOOT,2.4,sign);
      }else{
        const shoulder=[front[0]+6.24*sign,front[1]+1.35,front[2]+.2];
        const fore=[6.07*sign,ankle,11.86+reach+5.7*sprint+9.6*stretch];
        let paw=mix([sign*5.97,5.26,13.62],fore,walk);
        paw=mix(paw,[sign*6.5,4.8,14.9],rest);
        if(stretch>.02)paw[2]=lerp(paw[2],22.6,stretch);
        const active=sign>0?m.swatL:m.swatR;
        if(active>0){
          const punch=hit>0?inOut(u,.05,.235,.363,.596):0;
          const stretchPaw=inOut(u,.27,.56,.67,.99);
          paw=mix(paw,[sign*(7+20*punch+5*stretchPaw),5.05+46*punch+5*stretchPaw,12+14*stretchPaw],ease(active*1.83));
        }
        if(ball){
          // Alternate pressing and returning paws, with the elbow lifted on
          // the return stroke and the toes grazing the near rim of the ball.
          const tap=wave(t*1.46,sign<0?.5:0),reach=ease(.55+.49*tap);
          const lift=clamp(-sign*wave(t*1.46,.25))*5.24;
          paw=mix(paw,[sign*6.32,5.41+lift+reach*1.96,19.41+13.84*reach],ball);
        }
        settle(paw,[sign*5.19,10.2,5.86],roll);
        settle(paw,[sign*(12.2+.92*wave(t*3.8)*flail),12+sign*flail*4.8*wave(t*3.65),14.1],sprawl);
        const elbow=[lerp(shoulder[0],paw[0],.47),lerp(shoulder[1],paw[1],.56),lerp(shoulder[2],paw[2],.45)-1.3];
        const upper=project(shoulder),joint=project(elbow),foot=project(paw);
        settle(upper,[-1+sign*3.46,21.9,11+sign*5],sprawl);
        settle(foot,[-3.46+sign*5.42+1.68*wave(t*2.21),15.7-9.7*flail+sign*(5.27+3.63*wave(t*2.6)),12.6+sign*1.3],sprawl);
        settle(joint,mix(upper,foot,.55),sprawl);
        joints.legs.push({knee:upper,paw:joint,foot,hind:false,sign});
        bone(upper,joint,6.52,5.32,R.ARM,3.65,sign);
        bone(joint,foot,5.31,5.27,R.PAD,2.06,sign);
      }
    }
  }
  // A continuous tapered tail with a travelling curl. The rump moves first.
  const side=1;
  let prev=project([rump[0],rump[1],rump[2]-6]);
  settle(prev,[11,16.48,3.1],sprawl);
  joints.tail.push(prev);
  const plume=o.long?1.68:1;
  const quarter=ease((-B-.28)/.59);
  const faceOn=ease((B-.566)/.43)*(1-bowBehind)*(1-roll)*(1-sprawl);
  for(let i=1;i<=14;i++){
    const v=i/14,v2=v*v,delay=t*3.12-v*2.6;
    const standing=clamp(walk+step);
    const leanBack=14.31+11.04*sprint;
    const tailUp=44.2-14.6*sprint;
    const sway=sin(delay)*q;
    // Carry the arch around the haunch rather than drawing a dark knot
    // through the shoulder. Curl the tip back towards the spine.
    const up=mix([
      v*(6.1*sin(delay)+8.6*teeter+6*m.tail+step*sin(f-3*v)*2.6)*q+haunchShift*(1+1.05*sin(v*2.44)),
      rump[1]+(tailUp-13.17*bowBehind)*v**1.32+4*v2*sway,
      rump[2]-6-leanBack*sin(v*2.22)-.7*step*v+4.75*v2*v2*(1-sprint)
    ],[
      hand*(25.4*sin(v*1.99)+2.9*sway*v2)+teeter*2.7*v,
      rump[1]+(tailUp+1.48-16.8*(1-Math.abs(hand)))*v**1.63+2.84*v2*sway,
      rump[2]-6-(8.79+sprint*5.2)*sin(v*2.39)-3.95*v
    ],quarter);
    // A foreshortened tail behind the skull would look like a third ear.
    // Sweep it out of the silhouette, maintaining the previous flank when
    // the heading jitters. Let the tip dip behind the cheek as it changes sides.
    up[0]=lerp(up[0],-hand*((25.8+4.9*ease((B-.89)/.11))*sin(v*2.014)+1.85*sway*v2)+teeter*3.3*v,faceOn);
    up[1]-=faceOn*((6.65*(1-.6*sprint)+18.75*(1-Math.abs(hand)))*v**1.44+10.7*sin(PI*v));
    const off=side*(41+sin(delay)*4.15*q)*v;
    const down=[off*B+3.85*sitting*(1-v),lerp(rump[1],3.42,ease(1.8*v))+v2*(3.7+2.83*sin(delay+.83)*q),
      rump[2]-6+off*A-5.8*sin(PI*v)+3*v*sin(delay)*q];
    let line=mix(down,up,standing);
    line=mix(line,[9.2*sin(v*PI),16-8.48*sin(v*PI*1.38),-7.22+9.65*v],roll);
    const around=[-9.4*sin(v*2.8),7.7-17.8*v+3.7*sin(v*PI),-7.4+6.2*sin(PI*v)];
    const wrap=[14+10*sin(v*PI*1.67),17+12.75*v+3.41*sin(v*3.2),-3+v*12];
    const pt=mix(project(mix(line,around,sprawl)),wrap,curled);
    // In a nearly straight rear view the tail fans to one side. It
    // passes under the cheek while crossing to the opposite side.
    const under=standing*(1-rest)*(1-roll)*(1-sprawl)*ease((-B-.2)/.47)*ease((17-Math.abs(pt[0]-N[0]))/11)*v*v;
    pt[1]+=under*10.3;
    const nearCrown=ease((1.52-Math.abs(pt[0]-N[0])/radius)/.66);
    const rise=N[1]-.72*radius-pt[1];
    // Flex through the base of the curl on reversal, allowing the visible
    // tip to rise as the tail clears the outside of the leading ear.
    pt[1]+=nearCrown*standing*ease((B-.31)/.46)*(1-roll)*(1-sprawl)*
      .5*(rise+Math.sqrt(rise*rise+12));
    settle(pt,[12+25*v,16.48+8.45*sin(v*2.39)+2.19*wave(t*2.19-.84*v)*v,2.21+v],sprawl);
    joints.tail.push(pt);
    const width=x=>(4.31-2.69*x+sin(PI*x)*(plume-1)*3.9)*o.thick;
    bone(prev,pt,width((i-1)/14),width(v),R.TAIL,i===1?2.8:.3,v);prev=pt;
  }
  // Slightly wider cheeks, a curved forehead and rounded triangular ears.
  const sy=o.head;
  blob(N,radius,R.FACE,3.19);
  for(const sign of [-1,1]){
    const twitch=q*(inOut(t%4.45,.31,.38,.42,.55)+hit*.31);
    const ax=sign*sy*(8.93*o.earSpread+1.87*hit+1.9*sprawl+1.2*twitch);
    // A flared base grows inside the cranium. The inner and outer ridge
    // then share a continuous taper instead of meeting along a seam.
    const earBase=headAt(sign*6.46*sy*(1+.7*(o.earSpread-1)),6.14*sy,-.58);
    const earTip=headAt(ax+sign*(1.16+sin(t*3+sign)*.36*q),sy*(10.46+13.87*o.earSize-1.59*twitch)-2.94*hit-2.42*rest-6.6*roll-3.18*sprawl,-1.46-3.04*roll);
    joints.ears.push({base:earBase,tip:earTip});
    const arch=r=>{
      const a=mix(earBase,earTip,r);
      a[0]+=C*sign*.86*sin(PI*r);
      a[1]-=.27*sin(PI*r);
      return a;
    };
    const edge=r=>(9.03-6.04*r+.31*sin(PI*r))*sy;
    // Rasterise as one continuous ridge for each ear.
    for(let i=0;i<8;i++){
      bone(arch(i/8),arch((i+1)/8),edge(i/8),edge((i+1)/8),R.EAR,.13,sign);
    }
  }
  const eyes=[];
  for(const sign of [-1,1]){
    const longitude=faceYaw+sign*.474*o.eyeSpread;
    const normal=roll>.01?joints.axes[2][2]*cos(.474*o.eyeSpread)+sign*joints.axes[0][2]*sin(.474*o.eyeSpread):cos(longitude);
    if(normal<.045)continue;
    const pt=headAt(sign*.463*radius*o.eyeSpread,.076*radius-1.9*m.gy-2.09*curled,.786*radius);
    pt[0]+=S**5*radius*.071*flip*(1-roll);
    pt[1]+=S**5*radius*.071*dip*(1-roll);
    // Keep eyes tangent to the cheek, including large custom pupils.
    const eyeR=4.05*o.eyeSize;
    const len=hypot(pt[0]-N[0],pt[1]-N[1]);
    const cap=radius-eyeR*(.225+.78*normal)-.24;
    if(len>cap)for(let dim=0;dim<2;dim++)pt[dim]=lerp(N[dim],pt[dim],cap/len);
    eyes.push({p:pt,a:clamp(normal+.104-.202*S**6,.098,1),sign,theta:roll>.01?Math.atan2(joints.axes[1][0],-joints.axes[1][1]):splay-tilt+S*.082});
  }
  // Maintain a single tangent with the desk during the somersault
  // and the flop, so projecting a sideways paw never lifts the shadow.
  let floor=-1e4;
  if(sprawl||roll)for(const l of lines)if(l.part!==R.TAIL)
    floor=Math.max(floor,l.a[1]+l.r,l.b[1]+l.s);
  const yShift=(35.3-floor)*Math.max(sprawl,roll);
  lines.sort((x,y)=>x.z-y.z);
  return {lines,joints,eyes,N,yShift,faceYaw,yaw,radius,mouth:headAt(0,-3.55,14.1),wrist:project(v(0,5,26)),smile:wink,
    shadow:[(chest[0]+rear[0])*.5,34,15+Math.abs(A)*(12*walk+6*rest),4.6+Math.abs(B)*(6*walk+3*rest)],jump:jump*w,roll,tilt,curled,walk};
}
