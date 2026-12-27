import {clamp,ease} from './motion.js';

// Compact equivalents of the pattern selectors in the cat editor. The base
// colour, two inks and hand painting remain independent of the active pose.
const {abs,sin,cos,exp,max,min,round}=Math;
const sq=n=>n*n;
const fade=(x,lo,hi)=>ease((x-lo)/(hi-lo));

export function studioMarks(cat){
  const face=cat.facePattern||'auto',body=cat.bodyPattern||'auto',tail=cat.tailPattern||'auto';
  const spread=clamp((cat.faceSpread??50)/100);
  const strength=clamp((cat.patternIntensity??88)/100,.15,1);
  const style={
    face,body,tail,strength,
    sock:clamp((cat.sockHeight??45)/100),
    // These branching functions are resolved here, outside the pixel loop.
    faceInk:null,bodyInk:null,tailInk:null
  };
  const pair=[0,0];
  const inks=(a,b=0)=>{pair[0]=strength*clamp(a);pair[1]=strength*clamp(b);return pair};
  if(face==='none')style.faceInk=()=>inks(0);
  if(face==='bicolor_v')style.faceInk=(u,v,f)=>{
    const gap=fade(.39-.55*v+.094*(.5-spread)-abs(u),-.2,.18);
    return inks((1-gap*fade(f,-.11,.41))*fade(v,-.67,-.23));
  };
  if(face==='colorpoint')style.faceInk=(u,v,f)=>{
    const scale=.423+.31*spread;
    const nose=exp(-sq(u/scale)-sq((v-.112)/(scale*.78)))*fade(f,-.05,.58);
    const tips=fade(v,.56,1.22)*fade(abs(u),.14,.5);
    return inks(1-(1-nose)*(1-tips));
  };
  if(face==='bangs_center')style.faceInk=(u,v,f)=>{
    const part=.44-.23*spread+.27*exp(-sq(u/.24))*fade(f,0,.75);
    return inks(fade(v-part+.06*sin(5*u),-.12,.093));
  };
  if(face==='bangs_side')style.faceInk=(u,v,f)=>inks(fade(v+.03-.42*u*fade(f,-.1,.46),.38-.25*spread,.59-.25*spread));
  if(face==='calico_face')style.faceInk=(u,v,f)=>{
    const cap=fade(v+.31*abs(u)+.099*cos(4.6*u)+.25*spread,.245,.52);
    const stripe=fade(u-.11*sin(v*4.4)+.1*f,-.085,.13);
    return inks(cap*(1-stripe),cap*stripe);
  };
  if(face==='cow_patch')style.faceInk=(u,v,f)=>{
    const cheek=sq((u+.52)/(.43+.32*spread))+sq((v-.165)/.48);
    const ear=sq((u-.57)/(.31+.24*spread))+sq((v-.768)/.55);
    return inks(max(1-fade(cheek,.54,1.08),1-fade(ear,.5,1.2))*fade(f,-.54,.12));
  };
  if(face==='tabby_mask')style.faceInk=(u,v,f)=>{
    const d=abs(u)*(1.16-.17*v);
    const marks=1-fade(min(d,abs(d-.272)),.025,.132);
    return inks(marks*fade(v,.1,.39)*(1-fade(v,.69,.94))*fade(f,0,.53));
  };
  if(body==='none')style.bodyInk=()=>inks(0);
  if(body==='saddle')style.bodyInk=(side,dorsal,a)=>inks(fade(dorsal+.084*sin(8*a)+.13*sin(side*3),-.53,.031));
  if(body==='shaded_back')style.bodyInk=(side,dorsal,a)=>inks(.9*fade(dorsal,-.64,.91)*exp(-sq((a-.53)/1.19)));
  if(body==='tuxedo_bib')style.bodyInk=(side,dorsal,a)=>inks(1-.986*fade(-dorsal,.12,.71)*fade(a,-.11,.57));
  if(body==='tabby_mackerel')style.bodyInk=(side,dorsal,a)=>{
    const pos=a*3.35+.22*sin(4*side)+.23*dorsal;
    return inks(fade(dorsal,-.4,.54)*(1-fade(abs(pos-round(pos)),.042,.28)));
  };
  if(body==='calico'||body==='tortie')style.bodyInk=(side,dorsal,a)=>{
    const panel=side+.27*cos(a*9.56)+.17*sin(6*dorsal);
    const point=.5*sin(5.15*a-.56)+.26*cos(2.62*panel);
    const cover=fade(dorsal+.24*cos(a*8+side),body==='calico'?-.19:-.83,.31);
    const cut=fade(point+.66*panel,-.21,.24);
    return inks(cover*(1-cut),cover*cut);
  };
  if(tail==='none')style.tailInk=()=>inks(0);
  if(tail==='tip')style.tailInk=t=>inks(fade(t,.28,.92));
  if(tail==='rings')style.tailInk=t=>inks(fade(.5+.5*cos((t*5+.12)*Math.PI*2),.42,.8)*.88);
  if(tail==='bicolor')style.tailInk=t=>inks(fade(t,.42,.58));
  return style;
}
