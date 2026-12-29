/* Orthographic 3D scooter. The path is the side elevation. Extruded solids,
 * sculpted wheel guards, rotating hubs, light bezel and grips have real depth. */
(function(host){
'use strict';
const T=host.THREE,{add,group,tube,ring,oval,paint,spinPart}=host.RideSculpt;
const pi=Math.PI;
const ink=(obj,id)=>{obj.userData.outline=id;return obj};
const ivory=paint(0xffebca),lemon=paint(0xffdc50),coal=paint(0x483938),rubber=paint(0x484348),white=paint(0xfffcf6),hub=paint(0xaa9c8b),red=paint(0xff5529),light=paint(0xfff597);
function profile(parent,m,id,d,z,depth,bevel){
 const shape=new T.Shape();
 shape.moveTo(d[0][0],-d[0][1]);
 for(const q of d.slice(1)){
   if(q.length===2)shape.lineTo(q[0],-q[1]);
   else if(q.length===4)shape.quadraticCurveTo(q[0],-q[1],q[2],-q[3]);
   else shape.bezierCurveTo(q[0],-q[1],q[2],-q[3],q[4],-q[5])
 }
 shape.closePath();
 const geo=new T.ExtrudeGeometry(shape,{depth,steps:1,bevelEnabled:true,bevelSegments:4,bevelThickness:bevel,bevelSize:bevel,curveSegments:14});
 return ink(add(parent,geo,m,0,0,z-depth/2),id);
}
// Keep the road contact solver on the same sampled cross section as the tyre.
const tread=[[-13,0],[-14,31],[-12,36],[-7,38],[7,38],[12,36],[14,31],[13,0]];
const bandsOnTyre=Array.from({length:tread.length*4+1},(_,i)=>host.RideSculpt.sample(tread,i/(tread.length*4)));
function wheel(parent,x){
 const w=group(parent,x,145,0,'rubber wheel');
 ink(spinPart(w,rubber,tread,0,0,0,'z',72),61);
 for(const s of [-1,1]){
    ink(oval(w,white,0,0,s*14.6,24.3,24.3,3),62);
    ink(ring(w,paint(0xedbf82),19,2.1,0,0,s*17.5),62);
    ink(oval(w,paint(0xe0a75e),0,0,s*17.5,10.6,10.6,2.5),63);
    // Slightly off-axis cut on the hub turns with the wheel.
    ink(oval(w,white,-4,-4,s*19.3,2.8,1.46,.48),63).rotation.z=-.69;
 }
 return w
}
function makeScooter(parent,m){
 const root=group(parent,0,0,0,'compact step-through');
 const scale=5.04;
 const shape=p=>{
    const obj=group(p,1311,-45.76,0);
    obj.scale.set(-scale,scale,scale);
    return obj;
 };
 const axles=shape(root);
 function makeWheel(x,y,r){
   const w=wheel(axles,x);w.position.y=-y;w.scale.setScalar(r/38);w.scale.z*=.79;
   return w
 }
 const wheels=[makeWheel(52,190,29),makeWheel(174,191,28)];
 // Both wheels have the same profile but different radii. Find each outer
 // shoulder's supporting plane before rolling the whole assembly. A small
 // fore/aft pitch correction keeps both contact patches on y=0.
 const contacts=wheels.map(()=>new T.Vector3());
 function onRoad(bike,roll,heading){
   const s=Math.sin(roll),c=Math.cos(roll);
   let max=-Infinity,r=0,z=0;
   for(const [side,rad] of bandsOnTyre){
      const support=rad*c+side*.79*s;
      if(support>max){max=support;r=rad;z=side}
   }
   const rise=(w)=>scale*(max*w.scale.y-(219+w.position.y)*c);
   const along=(w)=>(parent.position.x+axles.position.x+axles.scale.x*w.position.x)*bike.scale.x;
   const frontX=along(wheels[0]),rearX=along(wheels[1]);
   const pitch=(rise(wheels[0])-rise(wheels[1]))/((frontX-rearX)*c);
   bike.rotation.set(roll,heading,pitch,'YXZ');
   bike.position.y=rise(wheels[0])-frontX*pitch*c;
   for(let i=0;i<wheels.length;i++){
     const w=wheels[i];
     contacts[i].set(w.position.x,w.position.y-r*w.scale.y,z*w.scale.z);
   }
 }
 const sprung=group(root,0,0,0,'seat, step and steering column');
 const b=shape(sprung);
 // A plain continuous leg shield sweeps back to the step. Its leading edge
 // is set behind the separate front guard, even at full suspension travel.
 const rear=[[99,183],[107,173,121,177,125.8,170],[130,164,127.7,152,137,147],
    [149,140,181,140,192,149],[203,156,208,173,208,189],[208,194,204,195,197,195],
    [116,195],[107,195,99,189.5,99,183]];
 for(const s of [-1,1])profile(b,ivory,66,rear,s*16.55,4.25,1.65);
 profile(b,ivory,66,[[100,181],[104,176,119,177,126,172],[131,164,128,151,138,146],
  [148,144,183,142,193,151],[199,155,203,163,204,172],
  [191,151,153,150,144,175],[140,184,141,191,140,194],[102,194]],0,28.2,1.45);
 const shield=profile(b,ivory,66,[[51,124],[56,118,72,115,78,123],
    [82,136,84,154,94,166],[99,172,102,173,111,173],
    [125,173],[131,194.7],[106,194.7],[96,194.7,93,189.6,92,180],
    [91.1,161,77.4,146.5,58.5,145.6],[50,145.1,46,148.2,43.5,145.2],
    [41.1,142.3,46.8,128.3,51,124]],0,26,1);
 shield.name='cream apron and step';
 profile(b,coal,76,[[138,146],[138,141,142,139,149,139],[164,139],[171,139,174,141,174,145],
   [174,149,172,152,167,152],[143,152],[139,152,137,150,138,146]],0,32,2.05);
 profile(b,red,69,[[203,168],[214,158,216,176,207,177],[205,176]],0,24,1.35);

 // A rolled canvas weekender with two leather belts on the luggage rack.
 const bag=group(b,195,125.4,0,'weekend bag');
 const caramel=paint(0xf7b16b),leather=paint(0xa0502d),gold=paint(0xffce7a);
 for(const s of [-1,1]){
    ink(tube(b,m.brass,1.8,[[183,146,s*11],[183,141,s*11],[199,141,s*11],[202,160,s*11]]),106);
 }
 ink(spinPart(b,m.brassHi,[[-21.5,.01],[-21.3,1],[-19.5,2.3],[18.7,2.3],[20.8,1],[21.1,.01]],194,139.45,0,'x'),107);
 ink(spinPart(bag,caramel,[[-20.75,.01],[-20.7,6],[-19.9,9],[-17.1,10.4],
   [-10.5,10.6],[10.5,10.6],[17.1,10.4],[19.9,9],[20.7,6],[20.75,.01]],0,0,0,'x'),83);
 for(const sign of [-1,1]){
   const x=sign*10.9;
   ink(spinPart(bag,leather,[[-2.8,10.21],[-2.49,11.15],[-1.9,11.59],[1.9,11.59],[2.49,11.15],[2.8,10.21]],x,0,0,'x'),109);
   const end=ink(ring(bag,paint(0xd78547),6.35,.62,sign*20.63,0,0),83);
   end.rotation.y=pi/2;
   for(const s of [-1,1]){
     const border=[[-3,-2.15],[-2.15,-2.93],[2.15,-2.93],[3,-2.15],[3,2.15],[2.15,2.93],[-2.15,2.93],[-3,2.15]];
     ink(tube(bag,gold,.87,border.map(([a,d])=>[x+a,d-.45,s*(11.96-.044*d*d)]),true,30),109);
     ink(oval(bag,gold,x,-2.34,s*12,.61,1.3,.83),109);
   }
 }
 // Sweep the mudguard about the actual front axle. The turned-under lip,
 // domed crown, and rounded ends remain a single shell. The cavity leaves
 // an open strip of air between the tread and the inside of the crown.
 const front=group(b,52,190,0,'front wheel guard');
 const sections=[[0,39.8],[6,39.08],[11.4,37.55],[15.2,34.9],[16.7,31.3],
    [16.5,29.3],[15.75,28.85],[14.83,29.1],[13.45,31.42],[11,33.22],
    [6,33.65],[0,33.79],[-6,33.65],[-11,33.22],[-13.45,31.42],[-14.83,28.26],[-15.75,27.78],[-16.5,28.6],
    [-16.7,31.3],[-15.2,34.9],[-11.4,37.55],[-6,39.08]];
 const bands=Array.from({length:88},(_,i)=>host.RideSculpt.sample(sections,i/88,true));
 const fender=ink(host.RideSculpt.grid(front,m.peach,76,88,(t,u,i,j)=>{
    const [lateral,rad]=bands[j],q=t*2-1;
    const tip=Math.sqrt(Math.max(0,1-Math.pow(q,8)));
    const a=-1.215+2.016*t,arc=33.91+(rad-33.91)*tip;
    const tail=Math.max(0,Math.sin(a))**1.36*9.8*host.RideSculpt.ease((Math.abs(lateral*tip)-11)/4)*host.RideSculpt.ease((34-rad)/4);
    return [Math.sin(a)*arc,-Math.cos(a)*arc+tail*tip,lateral*tip]
 }),70);
 fender.name='tangerine mudguard';
 // A short socket sits in the wheel well. The guard and wind shield share
 // one suspension frame. Only the lower fork slides with the wheel.
 ink(oval(b,coal,61,148.7,0,6.45,4.95,5.85),101);
 const links=[],up=new T.Vector3(0,1,0),delta=new T.Vector3();
 for(const s of [-1,1]){
    const strut=ink(tube(axles,m.brassHi,2.62,[[0,0,0],[0,-1,0]]),101);
    strut.position.set(52,-190,s*18.83);
    links.push({strut,s});
    ink(oval(axles,m.brassHi,52,190,s*19.6,5.45,5.45,4.25),101);
    ink(oval(front,m.brassHi,10.5,-26.9,s*19.95,3.63,3.63,3.84),102);
 }
 function compress(amount){
   sprung.position.y=-amount;
   for(const {strut,s} of links){
     delta.set(10.5,26.9-amount/scale,s*.94);
     strut.scale.y=delta.length();
     strut.quaternion.setFromUnitVectors(up,delta.normalize());
   }
 }
 compress(0);
 // Back-to-front position of the physical grips is x=81, y=109, z=±24.
 const bulb=group(b,61,116.3,0,'headlight');
 bulb.rotation.y=.164;bulb.rotation.z=.06;
 ink(spinPart(bulb,ivory,[[-13,0],[-12,11],[-5,14.1],[2.5,13.8],[11,9],[14,5],[14,1]],0,0,0,'x'),82);
 ink(spinPart(bulb,m.brass,[[-10,12],[-12,13.6],[-15.4,12.5],[-15.8,10.8],[-15,9.3]],0,0,0,'x'),105);
 const lamp=ink(oval(bulb,lemon,-15,0,0,3.2,10.7,10.7),74);
 for(let i=-2;i<=2;i++){
   const a=i*3.5,points=[];
   for(let j=-4;j<=4;j++){
     const y=j*2.45*Math.sqrt(1-a*a/110);
     points.push([-15.16-3.27*Math.sqrt(Math.max(0,1-(a*a+y*y)/118)),y,a]);
   }
   ink(tube(bulb,paint(0xf0af38),.291,points),74)
 }
 for(const s of [-1,1]){
   ink(tube(b,ivory,6.5,[[61,116.5,s*2],[71,114,s*8],[79,110,s*12]]),82);
   ink(tube(b,m.brassHi,6.2,[[80.2,109.3,s*11],[80.2,109.3,s*14.5]]),104);
   ink(tube(b,m.brown2,4.72,[[81,109,s*14.45],[81,109,s*24],[81,109,s*34]]),81);
   ink(oval(b,m.brown,81,109,s*34,4.66,4.66,2.6),81);
   ink(tube(b,m.brass,1.6,[[64,112,s*11],[62,102,s*18],[53+s*2.2,94,s*28]]),102);
   ink(oval(b,m.brassHi,63,107,s*13,2.72,1.68,2.83),102);
   const mirror=group(b,53+s*2.2,91.6+s*1.1,s*28,'mirror');
   mirror.rotation.y=-.716-s*.065;
   ink(oval(mirror,m.brassHi,0,0,0,6.9,8.1,2.4),102);
   ink(oval(mirror,m.brass,0,0,-1,6.5,7.6,2.02),102)
 }
 return {root,frame:sprung,wheels,axles,contacts,onRoad,lamp,layout:b,compress,bag,fender,front,shield};
}
host.makeScooter=makeScooter;
})(window);
