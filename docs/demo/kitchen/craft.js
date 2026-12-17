import { TAU, blend, mix, piece, group, randomSequence } from '../fishing/fishing/shapes.js';

export const brass='#e5ac5b',gold='#ffdc90',cream='#fff1d6',iron='#34323c',teal='#25776e',wood='#ae542b';
const sides=[-1,1];
const sin=Math.sin,cos=Math.cos;
export const arc=(count,f)=>Array.from({length:count+1},(_,j)=>f(j/count));

// Bent plywood, rolled enamel and brushed metal are baked into the same
// vertex buffers. A bevel has its own face and catches a thin line of light.
function loop(x,y,z,w,d,r){
  const points=[];
  r=Math.max(.001,Math.min(w/2-.0001,d/2-.0001,r));
  for(let j=0;j<4;j++){
    const cx=x+(j===0||j===3?1:-1)*(w/2-r),cz=z+(j<2?1:-1)*(d/2-r);
    for(let i=0;i<6;i++){
      const a=(j+i/5)*Math.PI/2;
      points.push([cx+r*cos(a),y,cz+r*sin(a)]);
    }
  }
  return points;
}
export function block(s,x,y,z,w,h,d,r,color,bevel=.026){
  const b=Math.min(bevel,h*.368,r*.684,w*.216,d*.216);
  const a=loop(x,y-h/2,z,w-b*2,d-b*2,r-b);
  const c=loop(x,y-h/2+b,z,w,d,r);
  const e=loop(x,y+h/2-b,z,w,d,r);
  const f=loop(x,y+h/2,z,w-b*2,d-b*2,r-b);
  const dark=blend(color,'#432235',.266);
  s.fan([x,y-h/2,z],a,dark);
  s.band(a,c,dark,.08);s.band(c,e,color,.136);
  s.band(e,f,blend(color,'#ffe3b4',.28),.1);
  s.fan([x,y+h/2,z],f,blend(color,'#ffeed3',.097));
}

// Profile entries are [height,radius,colour of the incoming strip,gloss].
// Run the profile back down the inside to produce a hollow vessel.
export function turn(s,x,z,profile,n=36) {
  let prev;
  for(const [y,r,tone,shine=0] of profile){
    const row=Array.from({length:n},(_,i)=>{
      const a=TAU*i/n,k=sin(a*2.5-.8);
      const tint=blend(tone,'#34233c',.103*(1+cos(a-.384)));
      const c=shine?blend(tint,'#fff8db',shine*(Math.max(0,k)**12+.26*Math.max(0,-k)**5)):tint;
      return {p:[x+r*cos(a),y,z+r*sin(a)],c};
    });
    if(prev)for(let j=0;j<n;j++) {
      const k=(j+1)%n;
      const a=prev[j].p,b=prev[k].p,u=row[j],v=row[k];
      s.gradient(a,b,v.p,u.c,v.c,v.c);
      s.gradient(a,u.p,v.p,u.c,u.c,v.c);
    }
    prev=row;
  }
}
export function rim(s,x,y,z,r,thick,color,n=32){
  const points=arc(n,u=>[x+r*cos(TAU*u),y,z+r*sin(TAU*u)]);
  s.tube(points,thick,color,7);
}
export function pawPrint(s,x,y,z,r,tone){
  s.blob([x,y-r*.22,z],[r*.59,r*.459,.012],tone,2);
  for(let j=-1;j<=1;j++)s.blob([x+j*r*.611,y+(.54-.213*j*j)*r,z],[r*.219,r*.27,.012],tone,2,[0,0,-j*.394]);
}
export function saucer(s,x,y,z,r,color) {
  turn(s,x,z,[
    [y,0,color],[y,r*.62,color],[y+.02,r*.81,color],[y+.07,r,blend(color,'#4c2542',.146)],
    [y+.087,r,color],[y+.093,r*.946,cream],[y+.068,r*.818,color],[y+.051,r*.664,cream],[y+.051,0,cream]
  ]);
  rim(s,x,y+.079,z,r*.881,.009,brass);
}
export function bowl(s,x,y,z,r,tint,fill) {
  turn(s,x,z,[[y,0,tint],[y,r*.55,tint],[y+r*.124,r*.55,tint],[y+r*.238,r*.782,tint],
    [y+r*.49,r*.958,tint,.21],[y+r*.672,r,tint,.21],[y+r*.693,r*.935,cream],[y+r*.294,r*.696,cream],[y+.037,0,cream]],22);
  rim(s,x,y+r*.669,z,r,r*.05,cream,22);
  if(fill)s.disc(x,y+r*.554,z,r*.923,r*.923,fill,0,24);
}
export function leaf(s,x,y,z,angle,len,width,tone,tilt=.335){
  const p=(t,v)=>{
    const span=len*t;
    return [x+span*cos(angle)-v*sin(angle),y+span*tilt+len*.16*sin(t*2.94)-Math.abs(v)*.33,
      z+span*sin(angle)+v*cos(angle)];
  };
  let prior;
  for(let j=0;j<=7;j++){
    const t=j/7,w=width*Math.sin(Math.PI*t)**.728;
    const a=p(t,-w),b=p(t,0),c=p(t,w);
    if(prior){
      s.quad(prior[0],a,b,prior[1],tone,.88);
      s.quad(prior[1],b,c,prior[2],tone);
    }
    prior=[a,b,c];
  }
  s.tube(arc(7,u=>p(u,0)),Math.max(.002,width*.049),blend(tone,'#f7f298',.44),4);
}
export function potted(s,x,y,z,r) {
  turn(s,x,z,[[y,0,wood],[y,r*.716,wood],[y+r,r,'#d77b53'],[y+1.11*r,r,cream],[y+1.18*r,r*.91,cream],[y+1.15*r,0,'#683326']],18);
  for(let i=0;i<10;i++)leaf(s,x,y+r*1.15,z,i*2.398,r*(1.36-.034*i),r*.32,['#5e9856','#6daf77','#98bc55'][i%3],i*.16);
}
// Keep the lettering in the scene. Its size, angle, hit area and occlusion
// follow the actual counter, even on a different monitor or after rotation.
export function counterSign(parent,coffee) {
  const T=window.THREE,c=document.createElement('canvas');
  c.width=960;c.height=180;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#ffebbb';
  ctx.textAlign='center';ctx.textBaseline='middle';
  if(coffee){
    ctx.font='700 136px Georgia, "Times New Roman", serif';
    ctx.fillText('MAOTAO CAFÉ',480,96,728);
  }else{
    ctx.font='700 142px "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif';
    [...'毛桃夜市'].forEach((letter,i)=>ctx.fillText(letter,480+(i-1.5)*162,99));
  }
  const map=new T.CanvasTexture(c);
  const material=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false});
  material.userData.islandOwned=true;
  const plate=new T.Mesh(new T.PlaneGeometry(2.25,.422),material);
  plate.position.set(0,.306,1.757);
  parent.add(plate);
  return {plate,dispose:()=>map.dispose()};
}

export function nightMarket(world,mat) {
  const rnd=randomSequence(736);
  const accent='#c44631',dark='#752f24';
  piece(world,mat,s=>{
    for(const k of sides)for(const j of sides)block(s,k*1.881,-.292,1.173*j,.531,.34,.449,.12,'#633b32');
    block(s,0,-.202,0,4.84,.24,3.133,.403,'#723f30',.072);
    block(s,0,-.143,0,4.956,.101,3.236,.461,brass);
    block(s,0,-.063,0,5.04,.157,3.316,.494,dark,.041);
    block(s,0,.028,0,5.086,.122,3.35,.5,'#cb8f58',.052);
    for(let j=0;j<12;j++) {
      const x=(j-5.5)*.414;
      const len=j===0||j===11?2.945:3.22;
      block(s,x,.083,0,.405,.05,len,.077,['#d99457','#e7a769','#eaa966','#dc9758'][j%4],.01);
    }
    // Rounded counter front, thin brass bead and recessed vertical slats.
    block(s,0,.301,.965,4.631,.443,1.285,.261,dark);
    for(let j=-8;j<=8;j++)block(s,j*.244,.294,1.613,.231,.386,.051,.022,j%2?accent:blend(accent,cream,.045),.013);
    for(const y of [.123,.481])block(s,0,y,1.644,4.167,.044,.054,.022,brass);
    // Twin gilt paws beside a lacquer sign, with four brass studs.
    block(s,0,.302,1.666,2.38,.485,.107,.053,brass,.026);
    block(s,0,.302,1.713,2.314,.428,.073,.034,'#55201b',.017);
    for(const k of sides){
      pawPrint(s,k*.983,.303,1.76,.122,gold);
      for(const y of [.143,.46])s.blob([k*1.09,y,1.753],.019,gold,1);
      block(s,k*1.643,.304,1.658,.402,.311,.055,.034,dark);
      for(let i=0;i<3;i++){
        const x=k*1.643+(i-1)*.092;
        s.tube(arc(11,t=>[x+.018*sin(t*TAU),.204+.181*t,1.692]),.016,brass,6);
      }
    }
    block(s,0,.526,.942,4.836,.142,1.427,.223,'#a85632',.044);
    block(s,0,.602,.935,4.904,.104,1.46,.237,'#ecb673',.034);
    for(let j=0;j<4;j++){
      const z=.404+j*.352;
      if(j>0)s.box([0,.656,z-.175],[4.761,.004,.012],'#c68b50');
      for(let i=0;i<8;i++) {
        const left=rnd()*3.956-2.254;
        const v=z+rnd()*.21-.12;
        s.tube([[left,.656,v],[left+.114,.656,v+.007],[left+.148+rnd()*.231,.656,v]],
          [.001,.004,.001],rnd()<.4?'#d89957':'#f7ce91',4);
      }
    }
    // Side rails enclose a little working area without hiding the tail.
    for(const k of sides) {
      block(s,k*1.966,.315,-.531,.712,.419,1.414,.126,dark);
      block(s,k*1.966,.544,-.508,.799,.12,1.528,.157,'#cb7840');
      for(let j=0;j<4;j++)s.blob([k*2.326,.344,-.944+j*.271],.037,brass,1);
    }
    s.disc(0,.113,-.624,.981,.68,'#a85930',0,32);
    potted(s,2.011,.613,-.797,.254);
  });
  return {sign:shopSign(world,mat),...counterSign(world,false)};
}

function shopSign(parent,mat) {
  const x=-1.991, z=-1.18;
  const post=group(parent,[x,0,z]);
  const sign='#b42825';
  piece(post,mat,s=>{
    s.pole([0,.561,0],[0,2.838,0],.071,'#81452d',.068,12);
    block(s,0,2.768,.248,.144,.136,1.03,.042,'#ab6735');
    for(const y of [1.13,2.59,2.728,2.862])s.pole([0,y,0],[0,y+.029,0],.08,brass,.08,10);
    for(const k of sides)s.pole([.153*k,2.348,.681],[.01*k,2.773,.681],.015,'#664332');
  });
  const prop=piece(post,mat,s=>{
    // Silk lantern with lacquered caps, bamboo ribs, gilt paw and tassel.
    turn(s,0,0,[[-.388,0,iron],[-.374,.177,iron],[-.317,.175,iron],[-.264,.246,sign],
      [-.143,.31,'#eb4430'],[.12,.319,'#f45036'],[.24,.269,'#e64329'],[.304,.192,sign],
      [.313,.184,brass],[.39,.183,iron],[.39,0,iron]],32);
    for(let j=-3;j<=3;j++) {
      const r=[.319,.317,.307,.269][Math.abs(j)];
      rim(s,0,j*.075,0,r,.0075,'#b63025',24);
    }
    s.blob([0,0,.31],[.218,.222,.037],gold,-1);
    pawPrint(s,0,0,.348,.149,'#ad2a21');
    s.pole([0,-.377,0],[0,-.526,0],.024,brass);
    s.blob([0,-.493,0],.072,gold,2);
    s.pole([0,-.545,0],[0,-.808,0],.036,sign,.103,16);
    rim(s,0,-.602,0,.056,.013,gold);
  },[0,1.995,.683]);
  return prop;
}
