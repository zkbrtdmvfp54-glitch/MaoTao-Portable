/* Sculpting utilities. Model measurements follow the approved side elevation.
 * Units: one design pixel, y down on paper, +z on the camera side.
 * No baked image planes are used for the rider, the motorcycle or its fittings. */
(function (host) {
'use strict';
const T=host.THREE,pi=Math.PI,TAU=2*pi,{sqrt,abs,sin,cos,pow}=Math;
const sPow=(v,n)=>Math.sign(v)*pow(abs(v),n);
const V=(x,y,z=0)=>new T.Vector3(x,-y,z);
const lerp=(a,b,t)=>a+(b-a)*t;
const clip=t=>Math.min(1,Math.max(0,t));
const ease=t=>clip(t)*clip(t)*(3-2*clip(t));
function color(c){return new T.Color(c).convertSRGBToLinear()}
function paint(c){return new T.MeshBasicMaterial({color:c,side:T.DoubleSide})}
const group=(p,x=0,y=0,z=0,name='')=>{const g=new T.Group();g.name=name;g.position.set(x,-y,z);p.add(g);return g};
function add(p,g,m,x=0,y=0,z=0){
 const obj=new T.Mesh(g,m);obj.position.set(x,-y,z);p.add(obj);return obj;
}
const unit=new T.SphereGeometry(1,32,22);
function oval(p,m,x,y,z,w,h=w,d=w){const o=add(p,unit,m,x,y,z);o.scale.set(w,h,d);return o}
function tube(p,m,r,points,closed=false,n=0,sides=10){
 const curve=new T.CatmullRomCurve3(points.map(q=>V(...q)),closed);
 return add(p,new T.TubeGeometry(curve,n||Math.max(12,points.length*5),r,sides,closed),m)
}
function ring(p,m,r,a,x,y,z){return add(p,new T.TorusGeometry(r,a,14,56),m,x,y,z)}
// Chordal cubic contours, common knots across sections preserve ridge alignment.
function sample(rows,t,loop=false){
 const max=rows.length-1,k=clip(t)*(max+Number(loop)),i=Math.floor(k),u=k-i;
 const pick=i=>rows[loop?(i+rows.length)%rows.length:Math.min(max,Math.max(0,i))];
 const a=pick(i-1),b=pick(i),c=pick(i+1),d=pick(i+2);
 return b.map((x,j)=>x+.5*u*((c[j]-a[j])+u*((2*a[j]-5*x+4*c[j]-d[j])+u*(3*(x-c[j])+d[j]-a[j]))))
}
function grid(p,m,rows,cols,fn,flip=false,closed=true,around=false){
 const pos=new T.BufferAttribute(new Float32Array((rows+!around)*(cols+!closed)*3),3);
 const width=cols+!closed, height=rows+!around;
 const indices=[];
 for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
   const a=i*width+j,b=i*width+(j+1)%width,c=((i+1)%height)*width+j,d=((i+1)%height)*width+(j+1)%width;
   if(flip)indices.push(a,c,b,c,d,b);else indices.push(a,b,c,c,b,d);
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',pos);geo.setIndex(indices);
 const obj=add(p,geo,m);
 obj.reshape=f=>{
   let k=0;
   for(let i=0;i<height;i++)for(let j=0;j<width;j++){
     const q=f(i/rows,j/cols,i,j);
     pos.setXYZ(k++,q[0],-q[1],q[2])
   }
   pos.needsUpdate=true;geo.computeVertexNormals();geo.boundingSphere=null;
 };
 obj.reshape(fn);return obj
}
// Cross section [top.x, top.y, bottom.x, bottom.y, half depth, z offset].
// The span may turn upright into the steering column.
function loft(p,m,sections,e=.8,detail=5){
 const n=sections.length*detail,rows=Array.from({length:n+1},(_,i)=>sample(sections,i/n));
 return grid(p,m,n,40,(u,v,i)=>{
   const [x,y,a,b,d,z=0]=rows[i],t=.5-.5*sPow(cos(v*TAU),e);
   return [lerp(x,a,t),lerp(y,b,t),z+Math.max(d,.05)*sPow(sin(v*TAU),e)]
 })
}
// Radial cap around a closed planar contour with an adjustable domed surface.
function cushion(p,m,path,z,depth,scale=.7,side=1){
 const n=path.length*5,outline=Array.from({length:n},(_,i)=>sample(path,i/n,true));
 const cx=outline.reduce((s,q)=>s+q[0],0)/n,cy=outline.reduce((s,q)=>s+q[1],0)/n;
 return grid(p,m,26,n,(t,u,i,j)=>{
   const f=pow(sin(t*pi),scale),q=outline[j];
   return [lerp(cx,q[0],f),lerp(cy,q[1],f),side*(z-depth*sPow(cos(t*pi),scale))];
 })
}
// Soft articulated stroke between waypoints [x,y,z,vertical radius,depth radius].
function brush(p,m,rows,n=28,facets=14){
 let result;
 function generate(points){
   points=points.map(([x,y,z,w,h=w])=>[x,y,z,w,h]);
   const rows=Array.from({length:n+1},(_,i)=>sample(points,i/n));
   const axes=rows.map((q,i)=>{
      const a=rows[Math.max(0,i-1)],b=rows[Math.min(n,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1;
      return [-dy/d,dx/d]
   });
   return (u,v,i)=>{
     const q=rows[i],a=q[3]*cos(v*TAU);
     return [q[0]+a*axes[i][0],q[1]+a*axes[i][1],q[2]+(q[4]??q[3])*sin(v*TAU)]
   }
 }
 result=grid(p,m,n,facets,generate(rows));
 result.bend=points=>result.reshape(generate(points));return result
}
function spinPart(p,m,rows,x,y,z,axis='z',seg=60){
 // [axial offset,radius], suitable for turnings and rolled edges.
 const n=rows.length*4,steps=Array.from({length:n+1},(_,i)=>sample(rows,i/n));
 return grid(p,m,n,seg,(t,v,i)=>{
   const [a,b]=steps[i],r=Math.max(0,b),j=r*cos(v*TAU),k=r*sin(v*TAU);
   if(axis==='x')return [a+x,y+j,z+k];
   if(axis==='y')return [x+j,y+a,z+k];
   return [x+j,y+k,z+a]
 });
}
function palette(){
 const m={
  vanilla:paint(0xffe9c4,.105,30),edge:paint(0xfff2d4,.11),shadow:paint(0xb5784f,.04),peach:paint(0xf58e4f,.13,40),sunset:paint(0xd6602e,.1,28),
  brass:paint(0xd39a54,.34,32),brassHi:paint(0xefbc72,.46,45),bronze:paint(0x945328,.20),brown:paint(0x603420,.035),brown2:paint(0x8b492a,.044),
  caramel:paint(0xb46f3d,.062,20),biscuit:paint(0xf3bc7e,.13),coal:paint(0x3c3131,.028,16),groove:paint(0x211d22,.009),rim:paint(0xffdeab,.14),
  lens:paint(0xffd46c,.29),white:paint(0xfff9ee,.015,6),orange:paint(0xe45831,.064),paprika:paint(0xe0432e,.079),black:paint(0x242127,.026,14),
  inner:paint(0x714c48,.01),leaf:paint(0x7e8b36,.053),blush:paint(0xf28e76,.072),shine:paint(0xfffbe9,.028),iris:paint(0xffb526,.1),pupil:paint(0x211510,.029)
 };
 return m
}
host.RideSculpt={V,lerp,clip,ease,paint,group,add,oval,tube,ring,sample,grid,loft,cushion,brush,spinPart,palette,TAU,sPow,color};
})(window);
