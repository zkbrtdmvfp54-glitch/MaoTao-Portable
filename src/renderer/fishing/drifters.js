import { blend, piece, ring, TAU } from './shapes.js';
import { cheek, eye, foil, sides } from './anatomy.js';
import { whorl } from './shellfish.js';

function medusa(g,mat,c) {
  const {body,fin,white,ink,belly,pattern}=c;
  const moon=pattern==='moon'||pattern==='sun';
  const bell=piece(g,mat,s=>{
    // Rounded canopy with a fluted margin, radial canals and a pale inner veil.
    const surface=(a,v)=>{
      const r=.257*Math.sin(v*1.711)*(1+.042*Math.cos(10*a)*v*v);
      return [r*Math.cos(a),.029+.234*Math.cos(v*1.54)+.012*Math.cos(10*a)*v**4,r*Math.sin(a)];
    };
    let prev;
    for(let i=0;i<=14;i++){
      const v=i/14;
      const row=Array.from({length:60},(_,j)=>surface(j*TAU/60,v));
      const color=v<.67?blend(white,body,.212+v):blend(body,fin,(v-.67)*1.74);
      if(prev)for(let j=0;j<60;j++) {
        const k=(j+1)%60;
        s.gradient(prev.row[j],prev.row[k],row[k],prev.color,prev.color,color);
        s.gradient(prev.row[j],row[j],row[k],prev.color,color,color);
      }
      prev={row,color};
    }
    s.fan([0,.104,0],prev.row,belly);
    s.tube([...prev.row,prev.row[0]],.012,white,7);
    for(let i=0;i<10;i++) {
      const a=(i+.5)*TAU/10;
      const points=Array.from({length:13},(_,j)=>surface(a,(j+2)/14));
      s.tube(points,.003,blend(body,white,.49),4);
      const [x,y,z]=surface(a,1);
      s.blob([x*.928,y-.002,z*.928],[.042,.022,.042],belly,2);
      for(let j=0;j<2;j++){
        const p=surface(a-.12*j,.669+.229*j);
        s.blob(p,i%2?.009:.006,white,1);
      }
    }
    if(moon)for(let j=0;j<4;j++){
      const path=Array.from({length:17},(_,i)=>surface(TAU*j/4+.646*Math.sin(i*TAU/16),.247+.183*Math.cos(i*TAU/16)));
      s.tube(path,.007,blend(fin,white,.42),5);
    }
    for(const k of sides)eye(s,[.096*k,.111,.234],.029,1,fin);
    s.tube([[-.015,.083,.255],[0,.076,.259],[.015,.083,.255]],[.002,.004,.002],ink,5);
  });
  const arms=piece(g,mat,s=>{
    for(let j=0;j<14;j++){
      const a=j*TAU/14,r=j%2?.209:.103;
      const length=j%2?.253+.061*Math.cos(j*4):.366+.056*Math.sin(j*4);
      const path=Array.from({length:22},(_,i)=>{
        const v=i/21;
        return [(r+.027*Math.cos(j+v*10))*Math.cos(a)+Math.sin(i*.47)*.022,
          .039-length*v,(r+.031*Math.sin(i*.53))*Math.sin(a)];
      });
      s.tube(path,path.map((_,i)=>(j%2?.009:.022)*(1-.81*i/21)),path.map((_,i)=>blend(j%2?fin:belly,body,i/21)),7);
      if(j%2===0)for(let i=1;i<18;i+=2){
        const [x,y,z]=path[i];
        s.blob([x,y,z],[.023-i*.0008,.033,.016],i%4===1?white:belly,1,[0,0,.45*Math.sin(j+i)]);
      }
      if(j%2)s.blob(path.at(-1),.013,white,1);
    }
  });
  return t=>{
    const squash=Math.sin(3.24*t);
    bell.scale.set(1-.063*squash,1+.121*squash,1-.063*squash);
    arms.scale.set(1-.089*squash,1+.077*Math.sin(t*3.24-1),1-.089*squash);
    arms.rotation.set(.094*Math.cos(t*2),.354*Math.sin(t*1.53),.123*Math.cos(t*1.86));
  };
}

function nautilus(g,mat,c) {
  const {body,fin,white,belly,ink}=c;
  piece(g,mat,s=>{
    whorl(s,.074,.018,0,1.41,white,fin);
    s.blob([-.158,-.056,0],[.134,.106,.112],body,-1);
    s.blob([-.168,.012,0],[.162,.055,.128],fin,-1,[0,0,.156]);
    for(const k of sides){
      eye(s,[-.207,-.054,.107*k],.043,k,ink);
      for(let i=0;i<4;i++)s.blob([-.256+i*.048,.022,.098*k],.012,belly,1);
    }
  });
  const arms=piece(g,mat,s=>{
    for(let j=0;j<13;j++) {
      const a=j*TAU/13;
      const path=Array.from({length:11},(_,i)=>[-i*.019,.01*i*Math.sin(a)-.03*Math.sin(i*.48+a),.01*i*Math.cos(a)]);
      s.tube(path,path.map((_,i)=>.014-.0012*i),j%2?body:belly,7);
    }
  },[-.23,-.078,0]);
  return t=>{arms.rotation.z=.21+.166*Math.sin(4*t);arms.rotation.x=.36*Math.cos(3*t);};
}

export function drifter(g,mat,c) {
  if(c.arch==='jelly')return medusa(g,mat,c);
  if(c.pattern==='shell')return nautilus(g,mat,c);
  const {body,fin,white,ink,belly,pattern}=c;
  const squid=pattern==='squid',ears=pattern==='ears',kraken=pattern==='stars';
  const limbs=[];
  piece(g,mat,s=>{
    if(squid) {
      let prev;
      for(const [r,y] of [[.133,-.008],[.166,.073],[.144,.185],[.09,.312],[.042,.37],[.002,.396]]){
        const row=ring(0,y,0,r,r*.945,32);
        if(prev)s.band(prev,row,y>.21?blend(body,white,.326):body,.14);
        prev=row;
      }
    } else {
      s.blob([0,.088,0],[.209,.199,.195],body,-1);
    }
    s.blob([0,.003,.003],[.171,.121,.174],body,-1);
    for(const k of sides) {
      if(ears) {
        s.blob([.202*k,.168,-.021],[.126,.077,.048],fin,-1,[0,0,.51*k]);
        s.blob([.226*k,.181,.01],[.084,.051,.027],belly,2,[0,0,.51*k]);
      }
      if(squid)foil(s,[[[.063*k,.211,0],[.017*k,.369,0]],[[.159*k,.185,0],[.129*k,.31,0]],[[.248*k,.163,0],[.226*k,.218,0]]],body,belly,.028);
      s.blob([.103*k,.027,.107],.071,body,2);
      eye(s,[.108*k,.033,.166],.045,1,fin);
      cheek(s,[.131*k,-.026,.123],.024,1);
    }
    const marks=pattern==='rings'||pattern==='spots'||kraken;
    for(let i=-2;i<=2;i++){
      const u=Math.abs(i),z=squid?.119-.009*i*i:.159-.014*i*i;
      const p=[i*.062,.202-.009*u,z];
      s.blob(p,marks?.023:.012,marks?fin:white,2);
      if(pattern==='rings')s.blob([p[0],p[1],z+.012],.013,body,1);
    }
    s.blob([0,-.026,.171],[.029,.026,.017],fin,2);
    s.blob([0,-.027,.187],[.015,.013,.005],ink,2);
  });
  // Four independently phased pairs. The two longer hunting tentacles
  // of the squid carry a leaf-shaped club, regular arms have suckers.
  for(const k of sides)for(let j=0;j<(squid?5:4);j++){
    const long=squid&&j===4;
    const d=long?.123:squid?.081:kraken?.306:.189;
    const z=j===4?.018:.108-.073*j;
    const aim=j===4?.078:.023+j*.029;
    const arm=piece(g,mat,s=>{
      const path=Array.from({length:21},(_,i)=>{
        const u=i/20;
        const spread=squid?.447:.47+j*.239;
        const curl=Math.max(0,(u-.58)/.42)*Math.PI*1.27;
        const x=k*(d*spread*(u+.07*Math.sin(u*6+j))+.031*Math.sin(curl));
        const y=long?-.344*u:-Math.sin(u*2.114)*(.177-j*.032)+.037*(1-Math.cos(curl))-.021*Math.sin(9*u)*u;
        return [x,y,z*u*.563];
      });
      const r=long?.018:squid?.029:.047;
      s.tube(path,path.map((_,i)=>r*(1-.92*i/20)),path.map((_,i)=>blend(body,fin,i/21)),9);
      if(long)s.blob(path.at(-1),[.021,.055,.018],fin,2,[0,0,.29*k]);
      else for(let i=3;i<16;i+=3){
        const [x,y,z]=path[i];
        const p=r*(1-i*.045);
        s.blob([x,y-p*.69,z+p*.618],[p*.389,p*.208,p*.32],belly,1);
      }
    },[k*aim,-.052,z]);
    limbs.push({arm,k,j});
  }
  return t=>{
    for(const {arm,k,j} of limbs){
      arm.rotation.z=k*(.182*Math.sin(3.1*t+j*1.53)+.065*j-.078);
      arm.rotation.x=.192*Math.sin(4*t+j*2.3);
    }
  };
}
