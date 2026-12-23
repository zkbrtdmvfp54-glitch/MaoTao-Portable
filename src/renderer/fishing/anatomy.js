import { TAU, blend, mix } from './shapes.js';

export const sides = [-1,1];

// Cross-sections run from the snout (-X) to the tail. Each station is
// [x, centre, vertical radius, transverse radius]. Use the same sampled
// surface for pigment and anatomy so markings wrap around the fish.
export function loft(s, stations, paint, steps=28) {
  const section=x=>{
    let i=1;
    while(i<stations.length-1 && x>stations[i][0])i++;
    const a=stations[i-1],b=stations[i],u=(x-a[0])/(b[0]-a[0]);
    return [mix(a[1],b[1],u),mix(a[2],b[2],u),mix(a[3],b[3],u)];
  };
  const surface=(x,y,side=1,add=0)=>{
    const [cy,h,d]=section(x);
    return [x,cy+y*h,side*(d*Math.sqrt(Math.max(0,1-y*y))+add)];
  };
  let prev;
  for(const [x,y,h,d] of stations) {
    const loop=Array.from({length:steps},(_,j)=>{
      const a=j*TAU/steps,ny=Math.sin(a);
      return {p:[x,y+h*ny,d*Math.cos(a)],c:paint(x,ny,Math.cos(a))};
    });
    if(prev) for(let j=0;j<steps;j++) {
      const k=(j+1)%steps,l=prev[j],r=prev[k],t=loop[k],b=loop[j];
      s.gradient(l.p,r.p,t.p,l.c,r.c,t.c);
      s.gradient(l.p,t.p,b.p,l.c,t.c,b.c);
    }
    prev=loop;
  }
  return surface;
}

// Folded fins have a leading edge, raised central rib and a thin trailing
// edge. Stations are two opposite points across each section of the fin.
export function foil(s,sections,base,edge,thickness=.012,axis=2,ribs=false) {
  let prev;
  const shadow=blend(base,'#202249',.24),light=blend(base,'#fffce5',.22);
  for(let i=0;i<sections.length;i++) {
    const [a,b]=sections[i];
    const mid=a.map((n,k)=>mix(n,b[k],.37));
    const radius=Math.min(thickness,Math.hypot(...b.map((n,k)=>n-a[k]))*.27);
    const top=mid.slice(),bottom=mid.slice();
    top[axis]+=radius; bottom[axis]-=radius;
    const ring=[a,top,b,bottom];
    const color=i===sections.length-1 ? edge : base;
    const tones=[edge,light,color,shadow];
    if(prev)for(let k=0;k<4;k++) {
      const j=(k+1)%4;
      s.gradient(prev.ring[k],prev.ring[j],ring[j],prev.tones[k],prev.tones[j],tones[j]);
      s.gradient(prev.ring[k],ring[j],ring[k],prev.tones[k],tones[j],tones[k]);
    }
    if(i===0||i===sections.length-1)s.fan(mid,ring,edge);
    if(ribs && prev && i<sections.length-1)s.tube([a,top,b],[.0027,.002,.001],edge,4);
    prev={ring,tones};
  }
}

export function eye(s,pos,r,side,iris='#66cce0') {
  const [x,y,z]=pos;
  r*=.82;
  const dot=(dx,dy,dz,size,tone,h=1)=>{
    s.blob([x+dx*r,y+dy*r,z+side*dz*r],[size*r,size*h*r,size*r*.38],tone,size>.75?-1:1,0,0);
  };
  dot(0,0,-.04,1.18,'#ffedc7',1.038);
  dot(-.035,.023,.115,1,'#473430',1.038);
  dot(-.035,-.084,.228,.866,blend(iris,'#956b46',.493),1.03);
  dot(-.092,.078,.342,.76,'#281c22',1.064);
  dot(-.027,-.681,.465,.345,blend(iris,'#ffe9a7',.59),.284);
  dot(-.36,.426,.628,.237,'#ffffff');
  dot(.315,-.179,.676,.091,'#fff7dc');
}

export function cheek(s,[x,y,z],r,k,tone='#ffbb93') {
  s.blob([x,y,z+k*.003],[r*.612,r*.254,r*.15],tone,2,0,0);
}

// Small discs projected onto the curved flank, including the back of
// the animal. rx is in world units, ry in fractions of local height.
export function bead(s,surface,x,y,side,rx,ry,color,lean=0,lift=.004) {
  const rings=ry>.29?4:ry>.15?2:1;
  let prev;
  for(let j=1;j<=rings;j++){
    const edge=Array.from({length:12},(_,i)=>{
      const sn=Math.sin(i*TAU/12)*j/rings,cs=Math.cos(i*TAU/12)*j/rings;
      return surface(x+rx*cs+sn*lean,Math.max(-1,Math.min(1,y+ry*sn)),side,lift);
    });
    if(prev)s.band(prev,edge,color);
    else s.fan(surface(x,y,side,lift),edge,color);
    prev=edge;
  }
}

export function ribbon(s,surface,x,width,color,side,bend=0,lift=.003) {
  let prev;
  for(let i=0;i<=20;i++){
    const y=Math.sin((i/20-.5)*Math.PI);
    const u=x+(1-y*y)*bend;
    const a=surface(u-width,y,side,lift),b=surface(u+width,y,side,lift);
    if(prev)s.quad(prev[0],prev[1],b,a,color,y<-.4?.88:1);
    prev=[a,b];
  }
}
