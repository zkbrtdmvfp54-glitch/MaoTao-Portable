import { Shapes, TAU, blend, mix, randomSequence } from './shapes.js';

export const GROUND=.22;
const CX=-.18, CZ=.87, RX=3.61, RZ=2.05;
function bank(a) {
  return .975+.046*Math.sin(3*a+.4)-.051*Math.cos(2*a-1.6)+.025*Math.sin(5*a-.2);
}
function shore(a,scale,y) {
  const r=bank(a)*scale;
  return [CX+RX*r*Math.cos(a),y,CZ+RZ*r*Math.sin(a)];
}
export function inWater(x,z,margin=0) {
  const u=(x-CX)/RX, v=(z-CZ)/RZ;
  return Math.hypot(u,v)<bank(Math.atan2(v,u))*(1-margin);
}
function perimeter(a,scale,y) {
  const r=(1+.04*Math.sin(3*a+.8)+.029*Math.cos(5*a))*scale;
  return [4.77*r*Math.cos(a),y,3.91*r*Math.sin(a)];
}
function loop(count,fn) { return Array.from({length:count},(_,i)=>fn(i*TAU/count,i)); }
function interpolate(a,b,t) { return a.map((v,j)=>mix(v,b[j],t)); }

function bed(s,p,rnd) {
  const ice=p.id==='winter', sides=ice?18:16;
  const outer=loop(sides,a=>perimeter(a,1,GROUND));
  const collar=loop(sides,(a,i)=>perimeter(a,1.008,-.06-.05*(i%3)));
  const rim=loop(sides,(a,i)=>perimeter(a,.966,-.24-.08*(i%2)));
  const strata=loop(sides,a=>perimeter(a,.932,-.57-rnd()*.23));
  const base=loop(sides,a=>perimeter(a,.81,-1.07-rnd()*.22));
  const foot=loop(sides,a=>perimeter(a,.69,-1.33-rnd()*.14));
  s.band(collar,outer,p.rim,.13);
  s.band(rim,collar,p.edge,.19);
  s.band(strata,rim,p.stone,.19);
  s.band(base,strata,[p.soil,blend(p.soil,p.stone,.32),p.soil,p.stone],.16);
  s.band(foot,base,p.soil,.3);
  s.fan([0,-1.5,0],foot,p.soil,.32);
  for(let i=0;i<sides;i++) {
    const j=(i+1)%sides;
    const mid=interpolate(collar[i],collar[j],.44);
    mid[1]-=.24+rnd()*.19;
    if (!ice) {
      // Uneven grass overhang, dangling leaves and exposed chips in the cliff.
      const a=interpolate(collar[i],collar[j],.03), b=interpolate(collar[i],collar[j],.82);
      const l=interpolate(a,mid,.53), r=interpolate(b,mid,.55);
      l[1]-=.09; r[1]-=.085;
      s.quad(a,l,r,b,p.rim,.94); s.tri(l,mid,r,p.rim,.94);
      if(i%3!==0){
        for(let k=0;k<5;k++){
          const v=interpolate(collar[i],collar[j],.73+.044*k);
          v[0]*=1.004; v[2]*=1.004;
          v[1]-=.06+Math.sin(k*.82)*.32;
          s.blob(v,[.125,.14,.12],k%2?p.ground:p.turf,0);
        }
      }
    }
  }
  // Both loops share the same topology. There is a real hole in the meadow.
  const count=sides*5;
  const top=loop(count,(a,i)=>interpolate(outer[Math.floor(i/5)],outer[(Math.floor(i/5)+1)%sides],(i%5)/5));
  const grass=loop(count,a=>shore(a,1.034,GROUND));
  const sand=loop(count,a=>shore(a,1.022,.132));
  const wet=loop(count,a=>shore(a,1,.001));
  s.band(grass,top,p.ground);
  s.band(sand,grass,p.rim,.1);
  s.band(wet,sand,p.bank,.08);
  const shallow=loop(count,a=>shore(a,.944+.012*Math.cos(9*a),.001));
  const pool=loop(count,a=>shore(a,.84+.028*Math.sin(7*a),.001));
  const deep=loop(count,a=>shore(a,.65+.051*Math.sin(4*a),.001));
  s.band(shallow,wet,p.shallows);
  s.band(pool,shallow,blend(p.shallows,p.water,.62));
  s.band(deep,pool,p.water);
  s.fan([CX,.001,CZ],deep,blend(p.deep,p.water,.27));
  for(let i=0;i<count;i++){
    const j=(i+1)%count;
    if(rnd()<.57) {
      const v=interpolate(grass[i],grass[j],.5);
      s.box([v[0],.18,v[2]],[.042,.074,.042],p.turf,0,.3);
    }
    if(i%5===0||i%7===0) {
      const a=i*TAU/count;
      s.quad(shore(a,.965,.005),shore(a+.085,.963,.005),
        shore(a+.085,.982,.005),shore(a,.982,.005),blend(p.glint,p.shallows,.25));
    }
  }
}

export function tuft(s,x,y,z,h,c) {
  for(let side=-1;side<=1;side++) {
    const d=side*h*.6;
    s.tri([x-h*.2,y,z],[x+h*.2,y,z+.01],[x+d,y+h*(side===0?1:.72),z+h*.14],c,side===0?1:.9);
  }
}
export function flower(s,x,z,h,c,p,petals=5) {
  const y=GROUND+h;
  s.disc(x+.036,GROUND+.004,z+.02,h*.77,h*.55,p.shadow);
  s.pole([x,GROUND,z],[x,y,z],.018,p.grass,.012,4);
  for(let i=0;i<petals;i++){
    const a=i*TAU/petals;
    s.blob([x+Math.cos(a)*h*.38,y-Math.sin(a)*.025,z+Math.sin(a)*h*.38],[h*.36,h*.24,h*.37],c,0,0,.46);
  }
  s.blob([x,y+h*.14,z+h*.07],[h*.33,h*.2,h*.33],'#ffd456',1,0,.45);
}
function lily(s,x,z,size,p,flower) {
  s.disc(x+.03,.006,z+.04,size,size*.88,blend(p.deep,p.water,.2));
  const petals=13;
  const pt=i=>[x+Math.cos(i*TAU/petals)*size,.022,z+Math.sin(i*TAU/petals)*size*.89];
  for(let i=0;i<petals;i++)if(i!==2)s.tri([x,.021,z],pt(i),pt(i+1),p.lily,i%3===1?.95:1);
  if(flower){
    for(let i=0;i<6;i++) {
      const a=i*TAU/6;
      s.blob([x+Math.cos(a)*.094,.086,z+Math.sin(a)*.094],[.082,.10,.07],i%2?'#ff9fc2':'#ffe3e7',1,[0,-a,.7],.45);
    }
    s.blob([x,.14,z],.064,'#ffe583',1);
  }
}
function reeds(s,x,z,p) {
  for(let k=0;k<6;k++) {
    const v=x+k*.09, h=.23+.22*(Math.cos(k*2.4)+1)*.5;
    s.tri([v-.05,.01,z],[v+.055,.01,z],[v+(k-2.5)*.074,h,z+.04],p.reeds,k%2?.9:1);
    if(k%2===1) {
      s.pole([v,0,z],[v,.13+h,z],.014,p.reeds,.012,4);
      s.pole([v,.09+h,z],[v,.29+h,z],.038,'#a96736',.035,6);
    }
  }
}
function scatter(s,p,rnd) {
  const ice=p.id==='winter';
  for(let k=0;k<460;k++) {
    const x=(rnd()-.5)*9.05,z=(rnd()-.5)*7.36;
    if(Math.hypot(x/4.7,z/3.85)>.934||inWater(x,z,-.07))continue;
    const r=rnd();
    if(ice){
      if(r<.3)s.blob([x,GROUND,z],[.11+r*.36,.065,.13],'#ffffff',1,0,.45);
      else s.disc(x,.224,z,.022+rnd()*.048,.025,p.turf,0,6);
    }else if(r<.16){
      flower(s,x,z,.104+rnd()*.104,p.blooms[Math.floor(rnd()*p.blooms.length)],p);
    }else if(r<.48){
      tuft(s,x,GROUND,z,.08+rnd()*.12,p.grass);
    }else {
      s.disc(x,.223,z,.035+rnd()*.075,.04,r<.72?p.turf:blend(p.ground,'#fff9b3',.36),(rnd()-.5)*1.6,6);
    }
  }
  if(ice){
    for (const [x,z,r] of [[-2.66,.2,.53],[-2.99,.67,.44],[1.91,2.3,.38],[2.5,1.98,.5],[2.8,1.45,.26],[-.14,2.72,.23]]) {
      s.pole([x,.004,z],[x,.068,z],r,p.rim,r,6);
      s.pole([x,.07,z],[x,.096,z],r,p.ground,r*.97,6);
    }
  }else{
    for (const [x,z,r] of [[-2.39,.01,.35],[-1.91,-.14,.24],[-2.81,.42,.25],[2.35,1.55,.33],[2.79,1.37,.2],[2.03,1.81,.18]]) {
      lily(s,x,z,r,p,r>.31);
    }
    reeds(s,-3.61,.16,p); reeds(s,2.43,2.05,p);
  }
}
export function dockPosition(along=0, cross=0) {
  return [.57-along*.285+cross*.959,.42,-1.53+along*.959+cross*.285];
}
function dock(s,p) {
  const night=p.id==='summer';
  const wood=night?'#905e66':'#aa5934';
  const boards=night?['#cf8e70','#e79f77','#c38167']:['#efac5e','#ffc773','#f5b864'];
  const yaw=-.289;
  const pl=(a,c,y)=>{const v=dockPosition(a,c);v[1]=y;return v;};
  for(const side of [-1,1]){
    s.box(pl(1.03,.58*side,.278),[.12,.135,2.30],wood,yaw);
    for (const a of [.52,1.98]){
      const u=.73*side;
      s.pole(pl(a,u,-.033),pl(a,u,.505),.09,wood,.10,9);
      s.pole(pl(a,u,.44),pl(a,u,.505),.105,'#f7d592',.105,9);
      s.pole(pl(a,u,.505),pl(a,u,.516),.074,boards[0],.074,9);
    }
  }
  for(let i=0;i<8;i++){
    const along=i*.29;
    s.box(pl(along,0,.366),[1.47+(i%2)*.036,.11,.273],boards[i%3],yaw,.66);
    for(let side of [-.58,.58]){
      const [x,,z]=pl(along,side,.425);
      s.disc(x,.424,z,.024,.024,wood,0,7);
    }
    s.box(pl(along+.042,i%2?.38:-.32,.423),[.29,.003,.014],blend(boards[i%3],wood,.24),yaw,0);
  }
  const [x,,z]=pl(1.49,0,.43);
  s.disc(x+.05,.428,z,.55,.48,blend(wood,boards[0],.44),yaw);
  s.disc(x+.09,.009,z+.32,.90,.55,blend(p.deep,'#183479',.1),yaw);
}
export function addPond(parent,material,palette) {
  const s=new Shapes(),rnd=randomSequence(97534);
  bed(s,palette,rnd);
  scatter(s,palette,rnd);
  dock(s,palette);
  return s.build(parent,material);
}
