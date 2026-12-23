import {group,point,clamp,mix,disposeTree} from '../fishing/shapes.js';
import {makeBath,makeTreat,makeMouse,makeButterfly} from './PlayProps.js';
import {makeKnit,knit} from './Knitting.js';
import {makeCup,drink} from '../skills/drink.js';
import {smooth} from './PlaySession.js';

const {PI,sin,cos,abs}=Math;
const builders={bath:makeBath,treat:makeTreat,mouse:makeMouse,butterfly:makeButterfly,knit:makeKnit,drink:makeCup};
const glide=(a,b,t)=>mix(a,b,smooth(0,1,t));

function bath(props,pose,session,aim,motion,dt){
  const {body,suds,duck,scrub,bubbles}=props;
  const {age:t,strength:s,progress,finished,endAge:end,pointer,scrubbing}=session;
  body.scale.set(s,s*(1+.034*motion*sin(4*t)),s*.776);
  suds.scale.y=1+progress*.15;
  duck.position.set(.907+.081*motion*sin(2*t),.914+.074*progress+.032*sin(5*t),.95);
  duck.rotation.set(.04,-.35,.162*sin(t*5.4)*motion);
  const beat=(1-smooth(0,.42,t-session.rubAt))*motion;
  const rinse=finished?sin(end*26)*sin(PI*clamp(end*1.42,0,1))*motion:0;
  pose.nod=.058-.15*beat+.115*abs(rinse);
  pose.turn=.163*beat*sin(t*11)+.43*rinse;
  pose.tilt=-.094*motion*sin(3*t)+.2*rinse;
  pose.blink=scrubbing||finished&&end<.76;
  pose.content=scrubbing||progress>.4;
  pose.L.set(-.547,.828+.064*progress+.076*beat,1.214);
  pose.R.set(.519,.828+.064*progress+.075*motion*Math.max(0,sin(5*t)),1.204);
  const to=aim.target.set(-1.059,1.062+.071*motion*sin(3*t),1.177);
  if(pointer)aim.plane(pointer,1.234,to).clamp(aim.min,aim.max);
  else if(scrubbing)to.set(.314*sin(12*t),1.78+.34*cos(9*t),1.097);
  scrub.position.lerp(to,t<.16?1:1-Math.exp(-dt*25));
  scrub.rotation.set(-.126,.158,-.287+.172*beat*sin(18*t));
  scrub.scale.setScalar(s*(1-smooth(0,.23,end)));
  bubbles.forEach((mesh,i)=>{
    const j=i%2?1:-1;
    const u=(t*(.326+.059*(i%4))+i*.2754)%1;
    const wave=sin(u*PI);
    const burst=finished&&i>=5;
    const f=clamp(end*1.648,0,1);
    const size=burst?sin(f*PI)*(.046+.008*(i%5)):wave*(.059+.022*(i%5));
    mesh.visible=size>.01&&i<5+progress*10;
    if(!mesh.visible)return;
    mesh.position.set(j*(burst?.621+1.192*f:.976+.29*cos(i*1.137)+.263*sin(i*3+t*2)),
      burst?1.963+f*(3.112-4.729*f):.824+u*(1.756+.849*motion*sin(i*5.89)),
      .785+.378*cos(i*5));
    mesh.scale.setScalar(size*s);
    mesh.rotation.x=-.317;
  });
}

function treat(props,pose,session,aim,motion,dt){
  const {tube,sleeve,tip}=props;
  const {age:t,strength:s,progress,feeding,pointer,endAge:end}=session;
  const lick=feeding?.5+.5*sin(t*17):0;
  aim.mouth();
  const to=aim.target.set(.874,1.342+.059*motion*sin(4.2*t),1.036);
  if(feeding)to.copy(aim.lips).addScaledVector(aim.down,.115-.068*lick);
  else if(pointer)aim.plane(pointer,1.034,to).clamp(aim.min,aim.max);
  tube.position.lerp(to,t<.17?1:1-Math.exp(-dt*21));
  tube.rotation.z=feeding?.429+.042*lick:.572-.121*motion*sin(t*3);
  tube.rotation.x=feeding?-.445:-.274;
  tube.scale.setScalar(s*(1-smooth(0,.51,end)));
  tip.scale.setScalar(1-.41*lick);
  sleeve.scale.y=1-progress*.629;
  sleeve.scale.z=1-progress*.379;
  pose.turn=clamp(tube.position.x*.278,-.26,.26);
  pose.tilt=feeding?-.068:.103*motion*cos(t*3.7);
  pose.nod=feeding?.209+.076*motion*sin(17*t-.476):.164-.329*smooth(0,.656,end);
  pose.blink=feeding&&lick>.632||session.finished&&end<.95;
  pose.lick=lick;
  pose.content=feeding||progress>.1;
  pose.L.set(-.358,.267, .785);
  pose.R.set(.363,.267,.777);
  const reach=clamp(1.39-tube.position.x*.912,.31,1)*(1-smooth(0,.445,end));
  const grip=aim.temp.set(0,-.556*sleeve.scale.y,0).applyQuaternion(tube.quaternion).add(tube.position);
  pose.R.lerp(grip,reach);
  pose.R.x+=.157*reach;
  if(feeding){
    pose.L.copy(grip);pose.L.x-=.186;
    pose.L.y+=.098*sin(8*t)*motion;
  }
}

// The animal hesitates, changes direction and dodges the first bat. The
// second swipe is led by the shoulder, followed by a quick landing and release.
const mousePath=[
  [0,-1.96,.11],[.77,-1.258,.11],[1.18,-1.111,.11],[2.15,.97,.11],
  [2.428,1.078,.11],[2.846,1.56,.11],[3.46,1.328,.11],[4.505,-.543,.11],
  [4.978,-.38,.11],[5.416,-1.217,.11],[6.17,-1.861,.11]
];
const wingPath=[
  [0,-1.686,2.218],[.833,-1.15,2.553],[1.507,-.911,1.596],
  [2.099,-.589,1.177],[2.68,-1.489,2.174],[3.45,-.486,3.63],
  [4.214,1.44,4.010],[4.815,2.129,2.407],[5.376,.892,1.503],[5.867,.605,1.29],
  [6.478,1.377,1.949],[7.18,2.064,2.417]
];
function flight(points,t){
  let j=1;
  while(j<points.length-1&&points[j][0]<t)j++;
  const [start,x,y]=points[j-1],[end,tx,ty]=points[j];
  const u=(t-start)/(end-start);
  return [glide(x,tx,u),glide(y,ty,u),Math.sign(tx-x),sin(clamp(u,0,1)*PI)];
}
function chase(props,pose,session,motion){
  const {body}=props;
  const mouse=session.type==='mouse';
  const {age:t,strength:s}=session;
  const [x,y,side,speed]=flight(mouse?mousePath:wingPath,t);
  const cue=mouse?(t<3.4?2.294:4.648):(t<3.4?2.029:5.741);
  const a=t-cue;
  const leap=clamp((a+.349)/.419,0,1);
  const arc=4*leap*(1-leap);
  const swing=smooth(-.38,-.036,a)*(1-smooth(.117,.449,a));
  const gather=smooth(-.857,-.44,a)*(1-smooth(-.44,-.265,a));
  pose.crouch=motion*(.623*gather+.638*swing);
  pose.hop=(mouse?.088:.192)*arc*motion;
  pose.lean=-clamp(x,-1,1)*(.024+.077*arc)*s*motion;
  const d=mouse?.058*abs(sin(t*20))*speed:.087*sin(7*t);
  body.position.set(x,y+d*motion-pose.hop/.8-pose.lean*x,mouse?1.197:1.135+.179*sin(t*2.12));
  const duration=mouse?6.14:7.08;
  body.scale.setScalar(s*(1-smooth(duration-.355,duration,t)));
  body.visible=t<duration;
  pose.turn=clamp(x*.352,-.522,.522)*s;
  pose.nod=clamp((1.77-y)*.214,-.276,.348)*s;
  pose.tilt=clamp(-x*.131,-.179,.179)*s;
  pose.blink=a>.014&&a<.117;
  if(mouse){
    const target=side===1?-PI:0;
    body.rotation.y=mix(body.rotation.y,target,smooth(.037,.263,speed));
    body.rotation.z=sin(t*16)*.055*speed*motion;
    props.feet.forEach((foot,i)=>foot.position.y=.052+.069*motion*Math.max(0,sin(t*27+i*2.44))*speed);
    props.tail.rotation.y=.48*sin(t*7.4)*motion;
    props.tail.rotation.z=.17+.19*sin(t*5.5)*motion;
  }else{
    body.rotation.set(-.318,-.212*cos(6*t),-.266*side*speed+.101*sin(4*t));
    const flap=.585+(.489*motion+.058)*sin(t*26);
    props.wings[0].rotation.y=flap;props.wings[1].rotation.y=-flap;
  }
  pose.L.set(-.413,.177,.696);
  pose.R.set(.413,.177,.696);
  const right=mouse?t<3.4:t>3.4;
  const hand=right?pose.R:pose.L;
  hand.x+=(right?1:-1)*(.232*gather+.121*arc);
  hand.y+=gather*.449+arc*(mouse?.24:.91);
  hand.lerp(body.position,swing);
  hand.y+=swing*(mouse?.311:.122);
  hand.z+=.103*swing;
}

export function playMotion(context,session,reduced){
  const {THREE,cat,head,camera}=context;
  const mat=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
  const root=group(cat);
  root.visible=false;
  const props=builders[session.type](root,mat,session,context);
  const view=point(),from=point(),motion=reduced?.16:1;
  const aim={
    target:point(),temp:point(),lips:point(),down:point(0,-1,.256),
    min:point(-1.54,.926,.99),max:point(1.54,3.535,1.28),
    mouth(){
      head.localToWorld(view.set(.026,-.232,.82));
      cat.worldToLocal(this.lips.copy(view));
      view.project(camera);
      session.mouth.x=(view.x+1)*210;
      session.mouth.y=(1-view.y)*170;
    },
    plane(p,z,out){
      camera.getWorldPosition(from);
      cat.worldToLocal(from);
      view.set(p.x/210-1,1-p.y/170,0).unproject(camera);
      cat.worldToLocal(view).sub(from);
      return out.copy(from).addScaledVector(view,(z-from.z)/view.z);
    }
  };
  let delta=0;
  const pose={
    L:point(-.338,.214,.67),R:point(.338,.214,.67),
    turn:0,nod:0,tilt:0,lean:0,hop:0,crouch:0,lick:0,blink:false,content:false,
    step(dt){
      delta=dt;session.step(dt);
      root.visible=session.strength>.003;
      if(session.type==='knit')knit(props,this,session,motion);
      else if(session.type!=='drink'&&!session.care)chase(props,this,session,motion);
      else if(session.type==='bath')bath(props,this,session,aim,motion,dt);
    },
    place(){
      if(session.type==='treat')treat(props,this,session,aim,motion,delta);
      if(session.type==='drink')drink(props,this,session,aim,motion);
    },
    dispose(){disposeTree(root);mat.dispose();}
  };
  return pose;
}
