// Bicolour pigment flows over the visible surface. Do not use the ID of
// the nearest primitive (a shin, a shoulder, an ear…) as a colour mask.
import {clamp,ease,lerp} from './motion.js';
const {abs,sqrt,min,max,exp,sin,hypot}=Math;
const sq=x=>x*x;
export function bicolor(s,o,p) {
  const {axes:[right,up,front],back,sideVector:side,chest,ears,tail}=s.joints;
  const [ox,oy,oz]=s.N,scale=1/s.radius;
  const [x0,y0,z0]=back;
  const a=chest[0]-x0,b=chest[1]-y0,c=chest[2]-z0;
  const L=max(7,hypot(a,b,c)),r=13*o.torso;
  const dx=(side[1]*c-side[2]*b)/L;
  const dy=(side[2]*a-side[0]*c)/L;
  const dz=(side[0]*b-side[1]*a)/L;
  const cow=!!o.cow,seal=o.coat==='siamese';
  const white=cow?p.fur:seal?[252,231,197]:[255,251,244];
  const tips=cow?p.mark:seal?[60,38,33]:[89,64,57];
  const earAxis=ears.map(({base:[x,y],tip:[X,Y]})=>{
    const u=X-x,v=Y-y;
    return {x,y,u,v,inv:1/max(1,u*u+v*v)};
  });
  const [tx,ty]=tail[4];
  const shade=(u,v,f)=>{
    // The white blaze narrows from the chin to a rounded peak. Its edge
    // is broader on the temples, and the eyebrows keep a little warmth.
    const lateral=seal?abs(u):abs(u-.038*sin(v*5.31));
    const face=ease((f+.036)*1.64);
    const blaze=.494-.588*v-.174*v*v;
    const bib=ease((blaze-lateral+.146)/.341)*ease((.722-v)*2.54);
    const chin=ease((.083-v)*2.58);
    if(cow) return .995-.988*face*max(bib,chin);
    if(seal){
      // One continuous focus at the bridge. Width increases gently
      // towards the nose. The gradient never has two orbital peaks.
      const height=v-.127;
      const width=.537+.124*ease((.23-v)*2);
      const stain=exp(-sq(lateral/width)-sq(height/(height>0?.406:.493)));
      return .032+.088*ease((v+.32)*1.12)+.945*face*stain;
    }
    const orbit=exp(-sq((lateral-.48)/.356)-sq((v-.118)/.448));
    const pool=.224+.71*orbit*face+.38*ease((v+.23)*1.07);
    return pool*(1-.99*max(bib,chin)*face);
  };
  // The bib starts below the whisker pads and flows over the throat
  // into the chest. Its centre recedes as the cat turns away.
  const chin=[ox+front[0]*s.radius*.767-up[0]*s.radius*.38,
              oy+front[1]*s.radius*.767-up[1]*s.radius*.38];
  const fromX=chest[0]+Math.sin(s.yaw)*r*.91;
  const fromY=chest[1]+Math.cos(s.yaw)*r*.33;
  const deltaX=fromX-chin[0],deltaY=fromY-chin[1];
  const vlen=1/max(.01,deltaX*deltaX+deltaY*deltaY);
  const visible=ease((front[2]+.61)*1.95);
  function paint(x,y,z,part){
    const h=(x-ox)*scale,k=(y-oy)*scale,t=1-h*h-k*k;
    const depth=sqrt((t+sqrt(t*t+.009))*.5);
    const baseZ=z < -1e4 ? lerp(z0,oz,ease(t+.72)) : z;
    const u=h*right[0]+k*right[1]+depth*right[2];
    const v=h*up[0]+k*up[1]+depth*up[2];
    const f=h*front[0]+k*front[1]+depth*front[2];
    const localX=x-x0,localY=y-y0,localZ=baseZ-z0;
    const longitudinal=(localX*a+localY*b+localZ*c)/L;
    const dorsal=(localX*dx+localY*dy+localZ*dz)/r;
    const cross=(localX*side[0]+localY*side[1]+localZ*side[2])/r;
    const root=longitudinal/L;
    const wrap=.11*sin(3.1*cross+.46)+.13*sin(.28*longitudinal-.66);
    const saddle=ease((dorsal+wrap+.674-.199*root)*1.04);
    const shoulder=exp(-sq((root-.73)/.321)-sq((cross+.66)/.78));
    const haunch=exp(-sq((root-.064)/.562)-sq((cross-.41)/.86));
    const lateral=ease((dorsal+1.012)*1.85);
    const backwash=1-(1-saddle)*(1-.73*shoulder*lateral)*(1-.85*haunch*lateral);
    let pigment=cow?ease((backwash-.065)*1.132):seal?.012+.076*backwash:.015+.283*backwash;
    let paw=0,tip=0;
    for(const {foot:[px,py,pz],paw:[ax,ay,az]} of s.joints.legs){
      const px2=sq(x-px)+sq(y-py);
      const toe=ease((227-px2)*.0067)*ease((pz+15-baseZ)/8.56);
      const ankle=ease((159-sq(x-ax)-sq(y-ay))*.0082)*ease((az+11-baseZ)/7.85);
      paw=max(paw,toe,ankle*.89);
      if(seal)tip=max(tip,exp(-px2*.0101)*ease((pz+15-baseZ)*.095));
    }
    const pawDepth=lerp(.045,1,s.walk+(1-s.walk)*ease((front[2]+.876)*2));
    pigment=seal?lerp(pigment,.954,tip):pigment*(1-paw*pawDepth);
    const hi=ease((oz+depth/scale-baseZ+5.5)/7.8);
    const skull=ease((t+.43)/.758)*hi;
    const frontOnly=ease((front[2]+.702)*1.89);
    const face=lerp(cow?1:seal?.096:.319,shade(u,v,f),frontOnly);
    // Fade behind the cheek and into the nape; the dark ear tips pick up
    // the underlying colour before reaching the crown.
    let cap=0;
    if(t> -3.9)for(const e of earAxis){
      const ex=x-e.x,ey=y-e.y;
      const along=(ex*e.u+ey*e.v)*e.inv;
      const dist2=sq(ex*e.v-ey*e.u)*e.inv;
      const opacity=ease((along+.144)*.953)*ease((1.914-along)*2.4);
      const pigment=opacity*exp(-dist2*(.023-.017*opacity));
      cap+=pigment*(1-cap);
    }
    const onHead=lerp(skull,1,ease((v-.45)*1.91)*ease((t+3.45)*1.47));
    pigment=lerp(pigment,face,onHead);
    pigment+=cap*(1-pigment)*(seal?1.12:1);
    const w=clamp(((x-chin[0])*deltaX+(y-chin[1])*deltaY)*vlen);
    const reach=5.65+6.97*w;
    const curve=sin(w*Math.PI)*.038;
    const spread=(sq(x-chin[0]-w*deltaX+curve*deltaY)+sq(y-chin[1]-w*deltaY-curve*deltaX))/sq(reach);
    const bib=ease((1.74-spread)*.708)*ease((w+.17)*2.87);
    pigment*=1-bib*visible*(1-s.curled)*(seal?.126:.956);
    // Project the tail as a single diluted brush from root to tip.
    const near=sq(tx-x)+sq(ty-y);
    if(near<498||part===0){
      let sum=.008,paint=0,coverage=0;
      for(let j=0;j<tail.length;j++){
        const [cx,cy,cz]=tail[j],ex=x-cx,ey=y-cy;
        if(abs(ex)>17||abs(ey)>17)continue;
        const weight=exp(-(ex*ex+ey*ey)*(o.long?.022:.045));
        const visible=ease((cz+15-baseZ)*.092);
        const q=ease(j/7.65);
        sum+=weight;
        paint+=weight*visible*(cow?.983:seal?.21+.77*q:.414+.538*q);
        coverage=max(coverage,weight*q);
      }
      const distance2=sq(x-x0)+sq(y-y0);
      const rootFade=ease((distance2-67)/319);
      const weight=ease(coverage*2.66)*(part===0?1:ease((498-near)/279))*rootFade;
      pigment=lerp(pigment,max(pigment,paint/sum),weight);
    }
    if(s.curled>0){
      const warmth=ease((localY+.34*localX-1.24)/13.9);
      const nap=lerp(cow?.997:seal?.055:.304,cow?.76:seal?.154:.116,warmth);
      pigment=lerp(pigment,nap,s.curled*(1-skull)*ease((x-ox)/r));
    }
    return clamp(pigment);
  }
  return {paint,white,tips};
}
