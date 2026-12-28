// 木栏与小羊共用 SoftMesh、WearPaint、同一俯仰和世界坐标。+Y 朝上，+Z 朝镜头。
const FoldArt=(()=>{
  'use strict';
  const {Part,basis,paint,point,zero,tau}=SoftMesh;
  const {sin,cos,atan2,PI,hypot,abs,sqrt,min,max,ceil}=Math;
  const W=512,H=296,R=196,N=18,CX=267,CY=189,PITCH=.478;
  const camera=(pitch=PITCH)=>basis(zero,[0,pitch,0]).map(([x,y,z])=>[x,-y,z]);
  const pole=paint('#ffda69','#df8f2e',.18);
  const plank=paint('#ffda64','#e2992e',.15);
  const top=paint('#ffe89c','#ffc455',.19);
  const gateWood=paint('#ffb83f','#d77427',.18);
  const brass=paint('#ffda70','#ab6023',.52);
  const joint=paint('#b56b39','#915030',.12);
  const nodes=Array.from({length:N},(_,i)=>[R*cos(i*tau/N),0,R*sin(i*tau/N)]);
  const last=nodes[N/2-1],end=nodes[N/2];
  // Soft chamfered rails with a flat front, rounded edges and real end faces.
  function plankBetween(group,p,q,h,color,thick=2.54,depth=1.88){
    const dx=q[0]-p[0],dz=q[2]-p[2],length=hypot(dx,dz);
    const local=group.part([(p[0]+q[0])/2,h,(p[2]+q[2])/2],[0,0,-atan2(dz,dx)]);
    const rounded=u=>Math.sign(u)*Math.pow(abs(u),.42);
    const profile=[[0,-length/2],[.84,-length/2],[1,-length/2+.62],[1,length/2-.62],[.84,length/2],[0,length/2]];
    local.patch(color,16,5,(u,v)=>{
      const [r,x]=profile[Math.round(v*5)];
      return [x,r*thick*rounded(cos(u*tau)),r*depth*rounded(sin(u*tau))];
    },true);
  }
  function upright(group,p){
    const post=group.part(p);
    post.lathe(pole,[[.02,.2],[3.1,.2],[3.75,1.1],[3.76,6],[3.76,24],[3.74,29.3],[3.45,30.25],[2.9,30.7],[.02,30.8]],zero,1,16);
    post.ball(top,[0,30.65,0],[3.17,.57,3.17],zero,12);
  }
  function wood(){
    const back=new Part(),front=new Part(),door=new Part();
    for(let i=0;i<N;i++){
      const group=i<N/2?front:back;
      upright(nodes[i][2]>=-.01?front:back,nodes[i]);
      if(i===N/2-1)continue;
      for(const y of [9.15,21.48])plankBetween(group,nodes[i],nodes[(i+1)%N],y,plank);
    }
    const pivot=door.part(last,zero,s=>basis(zero,[0,0,s.open]));
    const vector=[end[0]-last[0],0,end[2]-last[2]];
    for(const y of [9.15,21.48]){
      plankBetween(pivot,zero,vector,y,gateWood,2.6,1.95);
      door.lathe(joint,[[3.6,-2.25],[4.12,-1.9],[4.16,1.9],[3.6,2.25]],[last[0],y,last[2]],1,14);
    }
    for(const f of [.32,.67,.96]){
      const p=[vector[0]*f,0,vector[2]*f];
      pivot.tube(gateWood,[[p[0],7.4,p[2]],[p[0],23.2,p[2]]],1.78,true,10,1);
    }
    door.ball(brass,[last[0],31.6,last[2]],[3.53,1.86,3.53],zero,14);
    return {back:back.seal(),front:front.seal(),gate:door.seal()};
  }
  // The ground has no wall or extruded base. Scatter tiny tapered shoots
  // in the plane of the feet, and keep the desktop visible between them.
  function shoots(){
    let seed=0x2bee;
    const next=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const mint=paint('#dff3af','#9fce84'),cream=paint('#fffde7','#dadfbf'),butter=paint('#fff2a9','#efc456');
    const seeds=new Part(),grass=[];
    for(let i=0;i<114;i++){
      const a=tau*next(),r=R*.925*sqrt(next()),x=r*cos(a),z=r*sin(a);
      const h=2.6+next()*3.4;
      const tuft=seeds.part([x,0,z],[0,0,tau*next()]);
      const material=i%5===0?butter:i%3===1?mint:cream;
      grass.push([x,0,z,h]);
      for(let k=0;k<(i%4?1:3);k++){
        const shift=k===0?0:k===1?-.7:.7;
        const blade=tuft.part([shift*h*.39,0,0],[-shift*.55,0,0]);
        const height=h*(k?.72:1);
        blade.patch(material,7,4,(s,t)=>{
          const w=height*(.28+.21*t)*(1-t*t);
          return [sin(tau*s)*w,height*t,cos(tau*s)*w];
        },true);
      }
    }
    return {mesh:seeds.seal(),grass};
  }
  let geometry;
  function create(){
    let saved,scale,pitch,axes;
    const getGeometry=()=>geometry||(geometry={...wood(),...shoots()});
    function picture(render){
      const canvas=document.createElement('canvas');
      canvas.width=ceil(W*scale);canvas.height=ceil(H*scale);
      const c=canvas.getContext('2d',{willReadFrequently:true});c.scale(scale,scale);c.translate(CX,CY);
      render(c);return canvas;
    }
    function ellipse(c,x,y,w,h,ink,angle=0){
      c.fillStyle=ink;c.beginPath();c.ellipse(x,y,w,h,angle,0,tau);c.fill();
    }
    function build(c,m){
      const flat=sin(pitch);
      // Feathered lighting, never a solid coloured platform. The barely
      // visible central fill gives Win32 a hit target inside the pen.
      c.save();c.scale(1,flat);
      const light=c.createRadialGradient(-24,-33,14,0,0,R);
      light.addColorStop(0,'rgba(175,215,184,.10)');light.addColorStop(.9,'rgba(109,181,160,.145)');
      light.addColorStop(1,'rgba(91,164,155,.08)');
      ellipse(c,0,0,R,R,light);
      for(const [x,z,r,d,a] of [[-76,-53,70,29,-.65],[-44,-105,35,18,-.22],[72,31,59,36,-.6],
        [92,-39,33,22,-.29],[-84,61,42,27,-.48],[24,-118,57,23,.56],[31,120,23,16,0]]){
        ellipse(c,x,z,r,d,'#ccefdc38',a);
      }
      for(const [x,,z,h] of m.grass)ellipse(c,x+1,z+1,h*.42,h*.31,'#34694c36');
      for(const [x,,z] of nodes)ellipse(c,x+2,z+2.7,6.2,5.6,'#604f3145');
      c.restore();
      c.lineCap='round';c.lineJoin='round';
      for(const [a,w,dx,dy] of [[.09,4.8,1.45,2.75],[.076,2.8,2.15,4.2]]){
        c.beginPath();for(let i=9;i<=N+8;i++){const p=nodes[i%N];c.lineTo(p[0]+dx,p[2]*flat+dy)}
        c.strokeStyle='rgba(58,48,45,'+a+')';c.lineWidth=w;c.stroke();
      }
      WearPaint.draw(c,m.back,axes,{},null,false);
      WearPaint.draw(c,m.mesh,axes,{},null,false);
    }
    function prepare(density,ang=PITCH){
      const k=min(3,max(1.5,ceil(2*density)/2));
      if(saved&&scale===k&&pitch===ang)return;
      scale=k;pitch=ang;axes=camera(ang);
      const mesh=getGeometry();
      const back=picture(c=>build(c,mesh));
      const front=picture(c=>WearPaint.draw(c,mesh.front,axes,{},null,false));
      const gate=picture(c=>WearPaint.draw(c,mesh.gate,axes,{open:0},null,false));
      saved={back,front,gate};
    }
    function layer(c,img){c.drawImage(img,0,0,W,H)}
    return {prepare,bed(c){layer(c,saved.back)},
      fence(c,angle=0){
        if(angle>.001){
          c.save();c.translate(CX,CY);
          WearPaint.draw(c,geometry.gate,axes,{open:angle,live:1},null,false);c.restore();
        }else layer(c,saved.gate);
        layer(c,saved.front);
      }
    };
  }
  return {W,H,CX,CY,PITCH,R,N,nodes,camera,create};
})();
