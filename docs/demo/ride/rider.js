/* MaoTao | a seated riding rig with independent grip and step anchors. */
(function(host){
'use strict';
const T=host.THREE,{V,lerp,clip,ease,paint,group,add,oval,tube,ring,loft,cushion,brush,grid,TAU,sample,color}=host.RideSculpt;
const pi=Math.PI,{cos,sin,abs,atan2}=Math;
const axleLine=new T.Vector3(1,0,0);
function helmet(head,m){
 const holder=group(head,0,-2,-5,'open-ear riding cap');
 function edge(a,t,layer=1){
    // Roll the front edge up over the eyes. Back and sides reach the neck.
    const b=t*(1.739-.781*ease((cos(a)+.05)/1.02));
    return [211*sin(b)*sin(a)*layer,-189*cos(b)*layer,175*sin(b)*cos(a)*layer];
 }
 grid(holder,m.vanilla,20,84,(t,u)=>edge(u*TAU,t));
 grid(holder,m.peach,18,14,(t,u)=>edge((u-.5)*.38,t,1.007),false,false);
 grid(holder,m.peach,15,14,(t,u)=>edge(pi+(u-.5)*.38,t,1.007),false,false);
 tube(holder,m.brown2,7.2,Array.from({length:84},(_,j)=>edge(j*TAU/84,1)),true,108);
 holder.userData.outline=4;
 return holder;
}
function makeFace(renderer,parent,m,options){
 // Use the v2.2.3 rig directly. Its painted face, eye patches and blink remain live.
 const agent={renderer,stage:{clientWidth:550,clientHeight:486}};
 const catApi=host.createCat(document.createElement('div'),{coat:'black',eyeColor:'auto',eyeStyle:'auto',eyeHighlight:'auto',...options,_actor:agent,
    neckAccessory:'none',accessory:'none',showWhiskers:false,showKeyboard:false,showMouse:false,showMug:false,previewOnly:true,manualPreviewView:true,gamepadMode:'off',powerSaveMode:false});
 const rig=catApi.getWokContext(),{S,head}=rig;
 const still={x:0,z:0,scale:1,yaw:0,stance:0,phase:0,stride:0,clock:0,look:.15,turn:0,nod:0,tilt:0,blink:false,joy:false,talk:0,nap:false,arch:0,dip:0,brush:0};
 Object.assign(S,{last:performance.now()-30,nextAct:1e12,blinkAt:1e12,twitchAt:1e12,turn:0,nod:0,tilt:0,gazeX:.2,pet:false});
 agent.update(still);
 const cranium=group(parent,690,227,0,'head joint'),holder=group(cranium);
 holder.scale.set(235,248,245);
 const ears=head.children.filter(o=>o.isGroup&&Math.abs(o.position.y-.28)<.04&&Math.abs(o.position.x)>.38);
 for(const e of ears)for(const mesh of e.children)if(mesh.isMesh&&mesh.visible&&!mesh.material.transparent){
    if(mesh===e.children[0])mesh.material=m.black;
    else if(mesh.renderOrder===3)mesh.material=m.inner
 }
 cranium.userData.outline=3;holder.add(head);head.position.set(0,0,0);head.rotation.set(0,0,0);
 cranium.scale.set(1.158,1.024,1.20);
 const hat=helmet(cranium,m);
 [-1,1].forEach(s=>{
   const side=group(cranium,84*s,51,143,'whisker fan');
   side.userData.outline=47;
   for(const j of [-1,0,1]){
     brush(side,paint(0x816059),[[0,j*9,0,.1],[21*s,3+j*12,6,2.85],[79*s,4+j*17,3,3.56],[111*s,4+j*22,-4,2.85],[115*s,4+j*23,-5,.1]],16,8);
   }
 });
 function update(t,pose){
   const {bank,roll,land,fall,wide,boost,cheer}=pose;
   S.nextAct=S.blinkAt=1e12;S.happyUntil=0;S.lastMouse=S.lastKey=-1e9;
   still.clock=t;still.blink=cheer||((t+1.84)%4.53<.126);still.joy=cheer;
   still.look=pose.look??.24;
   agent.update(still);
   head.position.set(0,0,0);head.rotation.set(0,0,0);
   for(const e of ears){
     e.position.x=Math.sign(e.position.x)*.547;e.position.y=.318;e.position.z=.015;e.scale.set(1.23,1.07,1.23);
   }
   // Turn into the bend. Keep the head centre fixed to the rider, with
   // a small counter-roll for gaze stability. No shortening of the neck.
   cranium.rotation.set(.092+.031*land+.056*fall+.014*sin(t*2.42),
     .837-.032*wide+.023*sin(t*1.57)+.18*bank,-.068+.015*sin(t*2),'YXZ');
   cranium.rotateOnWorldAxis(axleLine,-roll*.22);
   cranium.position.set(723+7*boost,-219-18*land-13*boost+3*sin(t*3),0);
 }
 return {update,cranium,hat,rig};
}
function riderBody(frame,m,renderer,options){
 const face=makeFace(renderer,frame,m,options);
 // The seat and the contact points share one paper-space reference.
 // (81,109,±24) at the bars, (142,136.1) at the hip, (115,172) on the step.
 const rider=group(frame,1311,-45.76,0,'mounted cat');
 rider.scale.set(-5.04,5.04,5.04);
 const chest=group(rider,142,136.1,0,'chest pivot');
 const bodyProfile=[[-23,-68,1],[-22,-67,12],[-22,-57,22],[-15,-44,30],[-5,-26,33],[0,-13,28],[-1,-3,20],[-1,.2,14],[-1,.6,.5]];
 function frameRow(t){return sample(bodyProfile,t)}
 function contour(q,a,offset=0){
   const [x,y,rx]=q;
   return [x-(rx+offset)*cos(a),y,(rx*.65+offset)*sin(a)]
 }
 // Smooth chest-to-hip skin. A fitted bib follows its local circumference.
 grid(chest,m.black,46,52,(t,v)=>contour(frameRow(t),v*TAU));
 grid(chest,m.white,28,24,(t,v)=>{
   const q=frameRow(.337+.298*t);return contour(q,(2*v-1)*1.32*Math.pow(sin(pi*t),.46),.295)
 },false,false);
 for(const s of [-1,1]){
    const leg=group(rider,0,0,s*8.76,'resting hind paw');
    // Smooth curve from the haunch down to the sole, outside the saddle edge.
    brush(leg,m.black,[[149,124,0,.25],[139,126,0,9.2,9.6],[128,130,0,10.35,9.2],
      [119,141,0,8.95,8.5],[118.2,152,0,8.2,8.4],[119.7,161,0,7,7.7],[119,164,0,1]],34,20);
    oval(leg,m.white,117.9,164.7,0,8.65,7.15,8.4).rotation.z=-.21;
    for(let j=-1;j<=1;j++)oval(leg,m.white,113.5-1.41*(j===0),166.9,j*4.3,4.7,4.85,3.3).rotation.z=.18
 }
 const neck=group(rider,126,87,0,'scarf');
 neck.userData.outline=5;
 // Sample the same changing chest section as the shirt. The rolled edge
 // runs all the way round the throat, even when the cat bends at the hips.
 const wrap=grid(chest,m.paprika,24,64,(u,v)=>{
    const section=frameRow(.342+.052*sin(TAU*u)-.014*cos(TAU*v));
    return contour(section,v*TAU,2.45+1.8*cos(TAU*u));
 },false,true,true);
 wrap.userData.outline=5;
 oval(neck,m.orange,16,1.3,18,6.8,5.8,5.2);
 const arms=[],ribbons=[];
 for(const s of [-1,1]){
    const controls=(bend)=>[[141,101+19*bend,s*9,.5],[129,101+19.8*bend,s*16,9.35,8],
      [109,102+16.35*bend,s*19,7.95,8],[96,100+8*bend,s*21.6,6.9,6.8],[90,99+2.4*bend,s*23,3.1,5],[87,99,s*24,.1]];
    const arm=brush(rider,m.black,controls(0),32,18);
    arm.userData.outline=1;arms.push(k=>arm.bend(controls(k)));
    const hand=group(rider,81,98.9,s*24,'hand on bar');
    hand.userData.outline=s>0?7:8;
    oval(hand,m.white,1,0,0,10.56,6.35,8.3).rotation.z=.10;
    for(let j=-1;j<=1;j++)oval(hand,m.white,-5-.66*(j===0),3.9,j*4.5,4.55,5.64,3.46).rotation.z=-.21;
    // Form a shallow curved pad against the tangent of the 4.72-radius grip.
    hand.updateMatrixWorld(true);
    for(const toe of hand.children){
      const geo=toe.geometry.clone(),p=geo.attributes.position,v=new T.Vector3();
      toe.geometry=geo;toe.updateMatrix();const inverse=toe.matrix.clone().invert();
      for(let j=0;j<p.count;j++){
        v.fromBufferAttribute(p,j).applyMatrix4(toe.matrix);
        const cap=10.1-Math.sqrt(Math.max(0,4.827*4.827-v.x*v.x));
        v.y=Math.max(v.y,-cap);
        v.applyMatrix4(inverse);p.setXYZ(j,v.x,v.y,v.z)
      }
      geo.computeVertexNormals()
    }
    const silk=brush(neck,s>0?m.orange:m.paprika,[[0,0,0,1],[1,2,3,1]],21,10);
    ribbons.push((t,k,bank)=>{
       const a=sin(7*t+1.46*s)*k,b=sin(4.77*t+s)*k;
       silk.bend([[16,0,18,2],[23,s*2.5,18,3.1,1.9],[32,2*a+s*5.4,16-2*bank,4.6,2],
         [40,s*6.1+2*b,13-5*bank,2.8,1.5],[46,s*7.38-1.4*a,11-9*bank,.3,.23]]);
    })
 }
 const tail=brush(rider,m.black,[[0,0,0,1],[2,2,2,1]],30,18);tail.userData.outline=2;
 const tip=oval(rider,m.black,207,125,0,5.8,6.25,6);tip.userData.outline=2;
 let old=-1,oldBank=-1,last=-1e9;
 return {face,tail,arms,rider,update(t,o){
   face.update(t,o);
   const {bank,fall,land,boost}=o;
   // Only landing and acceleration load the seat. A turn is a rigid roll.
   const load=.13*land+.089*boost;
   chest.scale.y=1-.445*load;
   chest.rotation.z=-.014*load;
   neck.position.set(126-.5*load,-89.1-20.8*load,0);
   if(Math.abs(t-last)>.018||Math.abs(load-old)>.001||Math.abs(bank-oldBank)>.005){
      for(const f of ribbons)f(t,1+.22*boost,bank);
      for(const f of arms)f(load);
      const v=sin(t*3.74)*2.6-fall*2.3-boost*2.7;
      tip.position.set(205.9,-94-v,0);
      tail.bend([[150,124,-3,.1],[159,118,-2,5],[168,109,-1,5.25],
        [180,103+v*.18,0,5.28],[194,101+v*.53,0,5.47],[202,96.9+v,0,5.86],[206,94+v,0,6],[210,91+v,0,.12]]);
      last=t;old=load;oldBank=bank
   }
 }};
}
function makeRider(width=760,options={}){
 const renderer=new T.WebGLRenderer({alpha:true,premultipliedAlpha:true,antialias:false,preserveDrawingBuffer:true,powerPreference:'default'});
 const span=1340,tall=1196,center=550;
 let ink;
 function resize(w){
    const h=Math.round(w*tall/span);
    renderer.setSize(w,h,false);if(ink)ink.resize(w,h)
 }
 resize(width);renderer.setClearColor(0,0);
 const m=host.RideSculpt.palette();
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-span/2,span/2,tall/2,-tall/2,1,16000);
 cam.position.set(0,center+126,6400);cam.lookAt(0,center,0);cam.updateProjectionMatrix();
 const bike=group(scene),base=group(bike,-721,-1058,0,'contact frame');
 const frame=group(base,0,0,0,'suspension');
 const actor=riderBody(frame,m,renderer,options);
 const kit=host.makeScooter(base,m);
 renderer.outputEncoding=T.LinearEncoding;
 ink=host.inkRender(renderer,width,renderer.domElement.height,span);
 ink.prep(kit.root,61);ink.prep(frame,1);
 function draw(t,pose={}){
   const o={bank:0,fall:0,land:0,boost:0,wide:0,spin:0,turn:0,...pose};
   o.roll=host.CoastDrive.bankAngle*o.bank;
   actor.update(t,o);
   const compression=9.5*o.land-1.32*sin(t*10);
   frame.position.y=-compression;
   kit.compress(compression);
   for(const w of kit.wheels)w.rotation.z=o.spin;
   // The viewer sees the front quarter progressively as the scooter
   // carves. Do not undo the perspective shortening during bank.
   const straight=-.29-.074*o.wide+o.turn,heading=straight-.565*o.bank;
   bike.scale.x=1/cos(straight);
   bike.position.x=-sin(o.roll)*sin(heading)*316;
   kit.onRoad(bike,o.roll,heading);
   ink.draw(scene,cam);
   return renderer.domElement
 }
 return {draw,renderer,rig:actor.face.rig,frame,hat:actor.face.hat,scene,bike,cam,actor,base,kit,resize,span,tall,ground:1-(tall/2-center-4)/tall}
}
host.makeRider=makeRider;
})(window);
