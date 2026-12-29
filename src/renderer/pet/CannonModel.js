// Each moving part of the little patisserie cannon is baked by the same
// clay modeller as 月亮兔子 and 草莓布丁. No extra scene lights or filters.
const {PI,sin,cos}=Math;
const clamp=x=>Math.min(1,Math.max(0,x));
const ease=(a,b,t)=>{const f=clamp((t-a)/(b-a));return f*f*(3-2*f)};
const blend=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
const cream='#fff6dd',white='#fffcf1',jam='#f1879e',rose='#d76a81',biscuit='#d88f55';

function pastry({root:p,pill,blob,group,loft,mix,smooth}){
  pill(p,biscuit,0,-.099,0,.886,.136,.339,.135,.012);
  pill(p,'#ffbc7d',0,-.026,0,.966,.15,.366,.149,.009);
  pill(p,cream,0,.067,0,.98,.104,.374,.099,.012);
  pill(p,'#f99eab',0,.141,0,.96,.132,.369,.124,.013);
  for(const side of [-1,1])blob(p,cream,side*.828,.224,.084,.126,.091,.12,0,.007);
  for(let i=-1;i<=1;i++){
    blob(p,white,i*.097,.11,.371,.020);
  }
  const stand=group(p,0,.193,-.02);
  loft(stand,rose,[[0,0,0,.63,.28],[0,.14,0,.54,.26],[0,.25,0,.237,.15],[0,.26,0,0]],{
    paint:(q,a,v)=>mix('#cf6480','#ffb699',smooth(.012,.74,v))
  });
}
function wheel({root:p,blob,ring,loft,group,mix,smooth}){
  const axis=group(p);axis.rotation.x=PI*.5;
  loft(axis,biscuit,[[0,-.107,0,0],[0,-.101,0,.246],[0,-.083,0,.294],[0,-.045,0,.32],
    [0,.071,0,.319],[0,.122,0,.293],[0,.139,0,.249],[0,.138,0,0]],{
    cols:80,rings:20,edge:.011,
    warp(q,a){const flute=1+.018*cos(a*16);q.x*=flute;q.z*=flute},
    paint:(q,a,v)=>mix('#c4774b','#ffce87',smooth(.44,.72,v))
  });
  ring(p,'#e49954',0,0,.128,.253,.011);
  blob(p,cream,0,0,.134,.246,.246,.036,0,.007);
  // A macaron paw pressed into vanilla icing.
  const pad='#ff9fa5';
  for(const k of [-1,1]){
    blob(p,pad,.048*k,-.078,.175,.076,.062,.038,.32*k);
    blob(p,pad,.118*k,.041,.171,.041,.057,.026,-.52*k);
  }
  blob(p,pad,0,-.057,.177,.082,.086,.038);
  blob(p,pad,0,.103,.176,.046,.06,.035);
}
function barrel({root:p,loft,group,blob,ring,gem,star,mix,smooth,gleam}){
  const axis=group(p);axis.rotation.x=PI*.5;
  // Rounded custard body tapering into a broad, rolled, sugar-glazed muzzle.
  loft(axis,'#ffe6bd',[[0,-.714,0,.002],[0,-.68,0,.208],[0,-.52,0,.389],[0,-.229,0,.473],
    [0,.064,0,.467],[0,.409,0,.405],[0,.71,0,.38],[0,1.055,0,.429],[0,1.056,0,.036]],{
    edge:.012,rings:36,cols:64,
    paint(q,a,v){
      const milk=mix('#ffcf97','#fff3d6',smooth(-.47,.22,-q.z));
      return mix('#f9a88c',milk,smooth(-.724,-.345,q.y));
    }
  });
  loft(axis,jam,[[0,.703,0,.373],[0,.678,0,.389],[0,.738,0,.401],[0,.956,0,.436],
    [0,1.055,0,.454],[0,1.103,0,.417],[0,1.116,0,.311],[0,1.043,0,.302]],{
    edge:.009,cols:96,rings:32,
    warp(q,a,v){
      const drip=(1-smooth(.16,.486,v))*(.084+.071*cos(8*a)+.076*(.5+.5*cos(5*a+.96)));
      q.y-=drip;q.x*=1+drip*.29;q.z*=1+drip*.29;
    },
    paint:(q,a,v)=>mix('#f57f99','#ffbec0',smooth(.044,.703,v))
  });
  ring(p,'#fff5df',0,0,1.058,.394,.068);
  ring(p,'#ffe3b4',0,0,1.095,.392,.038);
  ring(p,'#fc9a9b',0,0,1.098,.331,.031);
  loft(axis,'#864051',[[0,1.105,0,.33],[0,1.091,0,.296],[0,1.075,0,.231],[0,1.067,0,.017],[0,1.066,0,0]],{
    paint:(q,a,v)=>mix('#c46773','#6e3a4c',smooth(.04,.58,v))
  });
  for(const s of [-1,1]){
    // Small wings and a single rounded honey star on the side.
    const decal=group(p,s*.464,.03,.126);
    decal.rotation.y=s*1.461;
    for(let j=2;j>=0;j--){
      const plume=blob(decal,white,s*(.297-.023*j),.114-j*.109,-.018,.221-.017*j,.074,.072,s*(.49-.181*j),.008);
      plume.rotation.y=.24*s;
    }
    star(decal,'#ffbc55',0,0,.046,.246,-s*.15);
    blob(decal,'#fff5c0',-.06,.058,.114,.027,.044,.012,-.52);
    gem(decal,'#ffca6d',-.357*s,.091,.02,.067,s*.115);
    gleam(decal,.429*s,.084,-.131,.041,-.76);
    for(const [z,a,d] of [[.798,.95,.047],[.847,1.83,.026],[.946,1.32,.021]]){
      const sheen=group(p,0,0,z);
      sheen.rotation.z=-s*a;
      blob(sheen,'#fff1df',0,.418+(z-.837)*.16,0,d*.52,.01,d);
    }
  }
}
function cherryLever({root:p,blob,curve,leaf}){
  curve(p,'#d4925e',[[0,.018,0],[0,.36,0],[0,.656,0]],.046,.008);
  curve(p,'#ffe4a9',[[-.018,.108,.04],[-.018,.37,.04],[-.018,.613,.04]],.012);
  blob(p,'#d15970',0,.675,0,.167,.155,.17,0,.009);
  blob(p,'#fc7f8a',0,.721,.012,.159,.148,.162);
  leaf(p,-.07,.709,0,1.17,.163,'#adcd78');
  blob(p,'#fff0d3',-.069,.761,.157,.021,.038,.014,-.62);
}
function sugarPearl({root:p,blob}){
  blob(p,'#f28ba5',0,0,1.087,.234,.234,.171);
  blob(p,'#ffbfcc',0,.035,1.121,.208,.171,.152);
  blob(p,'#fff9f3',-.074,.093,1.252,.051,.027,.012,.42);
}

function cannon(T,cat){
  const v=()=>new T.Vector3(),parts=[];
  function group(parent,x=0,y=0,z=0){
    const obj=new T.Group();obj.position.set(x,y,z);parent.add(obj);return obj;
  }
  function build(parent,name,sculpt,x=0,y=0,z=0){
    const clay=window.MaoCollectibles.clay(T);
    sculpt(clay);
    const mesh=clay.finish(name);
    mesh.position.set(x,y,z);
    parent.add(mesh);parts.push(mesh);
    return mesh;
  }
  const root=group(cat);root.name='jelly-cannon';
  const carriage=build(root,'icing',pastry,0,.29,1.17);
  const nearWheel=build(carriage,'biscuit',wheel,-.586,-.011,.348);
  const farWheel=nearWheel.clone();farWheel.position.x*=-1;
  carriage.add(farWheel);
  const lever=build(carriage,'cherry',cherryLever,-.827,.042,.085);
  const pivot=group(root);
  const bolt=build(pivot,'strawberry-cannon',barrel);
  const jelly=build(bolt,'jelly',sugarPearl);
  const muzzle=group(bolt,0,0,1.215);
  const dispose=()=>{
    cat.remove(root);
    for(const part of parts){part.geometry.dispose();part.material.dispose()}
  };
  return {root,pivot,bolt,carriage,lever,wheels:[nearWheel,farWheel],jelly,muzzle,tip:v(),grip:v(),aimPoint:v(),dispose};
}

export function cannonMotion({THREE:T,cat,camera},session){
  const c=cannon(T,cat),motion=session.reduced?.19:1;
  let direction=1,elevation=.34;
  return {
    L:new T.Vector3(),R:new T.Vector3(),cannon:true,
    turn:0,nod:0,tilt:0,lean:0,hop:0,crouch:0,lick:0,blink:false,content:false,
    grow:0,gazeX:0,gazeY:0,shift:0,
    step(dt){
      session.step(dt);
      const {age:t,shot}=session;
      const f=shot?t-shot.launch:-2;
      const hit=shot?t-shot.impact:-2;
      const focus=session.fireworks&&shot?.start?session.sight:shot?.end||session.sight;
      const side=focus.x<210?-1:1;
      direction=blend(direction,side,shot?14:9,dt);
      const az=Math.max(46,Math.abs(focus.x-210));
      // Account for the launch arc and the camera looking down at the barrel.
      const lift=Math.atan2(230-focus.y+.54*az,az);
      elevation=blend(elevation,Math.max(.141,Math.min(.631,lift*.704)),12,dt);
      const wind=ease(-.38,-.04,f)*(1-ease(0,.198,f));
      const kick=motion*ease(-.015,.062,f)*(1-ease(.076,.318,f));
      const pop=motion*ease(.02,.121,f)*(1-ease(.133,.343,f));
      const spring=motion*ease(.12,.211,f)*(1-ease(.234,.41,f));
      const smile=ease(0,.21,hit)*(1-ease(.43,.68,hit));
      this.grow=ease(0,.32,t);
      this.turn=.284*direction*(1-.61*smile);
      this.gazeX=direction;this.gazeY=Math.max(-1,Math.min(1,(140-focus.y)/117));
      this.nod=.146*wind+.063-.31*kick-.316*elevation-.085*smile;
      this.tilt=-.067*direction+.046*motion*sin(t*3.7)+.103*direction*kick;
      this.lean=direction*(.027*wind-.082*kick+.04*spring);
      this.crouch=.32*wind+.19*spring;
      this.hop=.416*this.grow+.169*pop;
      this.blink=(f>.013&&f<.156)||smile>.72;
      this.content=smile>.16;
      // Keep the carriage grounded through body recoil.
      const s=ease(0,.32,t);
      c.root.scale.setScalar(.02+s*.98);
      c.root.position.y=-.169*pop;
      c.root.rotation.z=-this.lean;
      c.root.position.x=-.116*direction*kick;
      c.carriage.position.y=.29-.047*kick+.018*spring;
      c.pivot.rotation.order='YXZ';
      c.pivot.rotation.y=direction*.99;
      c.pivot.rotation.x=-elevation-.129*kick+.05*spring;
      c.pivot.position.set(.042*direction,.798-.047*kick+.014*motion*sin(t*3),1.18);
      c.bolt.position.z=-.268*kick+.064*spring;
      c.bolt.scale.set(1+.081*wind,1+.082*wind,1-.062*wind);
      c.jelly.visible=f<0||hit>.263;
      c.lever.position.x=-.826*direction;
      c.lever.rotation.z=direction*(.149+.657*wind-.111*spring);
      for(const w of c.wheels)w.rotation.z=direction*(.276*kick-.096*spring);
      c.grip.set(-.024*direction,.839,.043).applyQuaternion(c.lever.quaternion).add(c.lever.position).add(c.carriage.position);
      c.aimPoint.set(0,.493,.23).applyQuaternion(c.pivot.quaternion).add(c.pivot.position);
      c.aimPoint.x+=.108*direction;
      c.aimPoint.z+=.218;
      const fwd=clamp((direction+1)*.5);
      this.L.copy(c.aimPoint).lerp(c.grip,fwd);
      this.R.copy(c.grip).lerp(c.aimPoint,fwd);
      const swivel=.478*(1-direction*direction);
      this.L.x-=swivel;this.R.x+=swivel;
      for(const hand of [this.L,this.R]){
        hand.applyQuaternion(c.root.quaternion).add(c.root.position);
        hand.y*=.44+.56*s;
      }
    },
    place(){
      camera.updateMatrixWorld(true);
      c.muzzle.getWorldPosition(c.tip).project(camera);
      session.muzzle.x=(1+c.tip.x)*210;
      session.muzzle.y=(1-c.tip.y)*170;
    },
    dispose:c.dispose
  };
}

// Measure the actual visible headdress with the cat on the carriage. Keep
// space for recoil at the top while the wheel contact line stays put.
export function fitBubbleCannon(context,motion,stage,reduced){
  const {THREE:T,head,camera}=context;
  const bounds=new T.Box3(),matrix=new T.Matrix4(),projection=new T.Matrix4();
  const width=stage.clientWidth,height=stage.clientHeight;
  // Anchor zoom on the wheels. A full kick lifts tall hats farther than the
  // idle breathing pose, so reserve space above them even at 60% window size.
  const ground=height-18,recoilSpace=16,axleOffset=62;
  let check=true,zoom=.68,target=zoom,previous=performance.now();
  function frameAt(zoom){
    camera.zoom=zoom;
    camera.setViewOffset(width,height,0,axleOffset*zoom+height/2-ground,width,height);
  }
  frameAt(zoom);
  const place=motion.place;
  motion.place=()=>{
    const now=performance.now();
    const dt=Math.min(64,now-previous);previous=now;
    if(check&&motion.grow>.995){
      head.updateWorldMatrix(true,true);
      camera.updateMatrixWorld(true);
      camera.zoom=1;
      camera.clearViewOffset();
      projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      let top=0;
      head.traverseVisible(part=>{
        if(!part.isMesh||part.material?.visible===false)return;
        const g=part.geometry;
        if(!g.boundingBox)g.computeBoundingBox();
        if(g.boundingBox.isEmpty())return;
        matrix.multiplyMatrices(projection,part.matrixWorld);
        bounds.copy(g.boundingBox).applyMatrix4(matrix);
        if(Number.isFinite(bounds.max.y))top=Math.max(top,bounds.max.y*height/2);
      });
      target=Math.min(.81,(ground-recoilSpace)/(axleOffset+top));
      zoom=reduced?target:Math.min(zoom,target);
      frameAt(zoom);
      check=false;
    }
    if(zoom<target){
      zoom+=(target-zoom)*(1-Math.exp(-dt/58));
      if(target-zoom<.001)zoom=target;
      frameAt(zoom);
    }
    place.call(motion);
  };
  return ()=>{check=true};
}
