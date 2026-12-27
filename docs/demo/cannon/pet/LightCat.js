// Canvas-only rig. Shares the coat library, gestures, keyboard, eye preferences
// and paw springs with the full pet, and never allocates a second GL context.
import { getCoatLogoStyle } from '../receipt/portrait.js';
import {catLayer,catSet,fluffy,sheets} from './PaperAssets.js';
import { clamp } from '../geometry.js';

import {shape,path,oval,both,linear} from './PaperInk.js';
import {tip,coveredEars,crown,facewear,jewelry,wing} from './PaperWardrobe.js';

const colors = {amber:'#e2ad36',blue:'#409ee8',emerald:'#79bd56',violet:'#a288e7',rose:'#ee829c'};
function palette(p) {
  const base = getCoatLogoStyle(p.coat,p.customCat);
  const coal = p.coat==='solidblack';
  const bib = base.muzzle || base.fur;
  const set = catSet(p);
  const tones = sheets[set]?.tones;
  return {...base,bib,coal,set,tones,eye:tones?.eye||base.eye,line:coal?'#080911':base.points?'#59433d':'#4f424b99'};
}
function tail(c,look,state,now) {
  c.save();
  const steady=state.prefs.reduceMotion;
  c.translate(23,210);
  if(!steady)c.rotate(.077*Math.sin(state.tailPhase)+state.typeEnergy*.04*Math.sin(now/116));
  c.translate(-23,-210);
  const long=fluffy(state.prefs);
  const width=long?50:21;
  if(!catLayer(c,look.set,'tail')){
    // The custom-coat vector path also uses smooth bands across the curve.
    // Dashes on a thick stroke collapse into wedges at the tip of a curled tail.
    c.save(); c.translate(24,209);
    if(long)c.scale(1.09,1.06);
    const d='M0-7C37-7 81-35 77-64Q76-75 59-64C48-56 38-73 50-82C78-103 99-85 99-64C99-23 49 15 0 15Z';
    const base=look.points||look.cow?look.mark:look.calico?look.mark2:look.fur;
    shape(c,d,base,look.line,1);
    if(look.tabby||look.calico){
      c.clip(path(d));
      for(const [x,y,t] of [[25,0,-.24],[56,-14,-.62],[81,-38,-1.04],[88,-70,-1.86],[54,-73,-.44]]){
        c.save();c.translate(x,y);c.rotate(t);
        c.fillStyle=linear(c,-9,0,9,0,base,look.mark,look.mark,base);
        c.fillRect(-9,-14,18,28); c.restore();
      }
    }
    c.restore();
  }
  c.translate(long?41:29,long?202:206);
  tip(c,state.prefs.tailAccessory,width,steady?0:now);
  c.restore();
}

function eyes(c,look,prefs,state) {
  const pointer = state.lastPointer || {x:210,y:98};
  const closed = Math.max(state.blink,state.sleepBlend,state.petEnergy>0.18?1:0);
  both(c,side=>{
    const x = 20.8;
    const y = 101;
    const style=prefs.eyeStyle;
    c.translate(x,y);
    if(closed>.85) {
      shape(c, state.petEnergy>.18 ? 'M-11 2 Q0 -10 11 2':'M-10 0 Q0 6 10 0',null,look.coal?'#fdeba8':'#402d34',2.6);
      return;
    }
    c.scale(1,(style==='sleepy'?.57:1)*(1-closed));
    const custom = prefs.coat==='custom' && side===1 ? prefs.customCat?.eyeRight : null;
    const col = prefs.eyeColor==='odd' ? (side===1 ? '#f5b746':'#59adf0') : colors[prefs.eyeColor] || custom || look.eye;
    const rx=style==='round'?17:14.4;
    oval(c,0,0,rx,17.1,col);
    c.clip();
    const dx = clamp((pointer.x-210-side*x)/124,-1,1)*5.2*side;
    const dy = clamp((pointer.y-100)/140,-1,1)*4.5;
    c.translate(dx,dy);
    oval(c,0,0,style==='slit'?3.7:style==='ring'?12.7:7.8,10.8,'#0f1015');
    if (prefs.eyeHighlight==='none')return;
    if (style==='star') shape(c,'M0 -9 Q1 -1 8 0 Q1 1 0 9 Q-1 1 -8 0 Q-1 -1 0 -9','#fff3b1');
    else oval(c,-2.9*side,-4.5,2.35,2.8,'#fff');
    oval(c,2.9*side,3.5,1.28,1.65,'#fff');
    if (prefs.eyeHighlight!=='classic') oval(c,3.2*side,-3.5,.9,.98,'white');
  });
}

const plush='M0 44 C38 44 60 66 67 90L64 88Q69 98 70 105L65 102Q70 109 69 116L62 112Q63 120 61 123L57 120Q44 141 0 141Q-44 141-57 120L-61 123Q-63 120-62 112L-69 116Q-70 109-65 102L-70 105Q-69 98-64 88L-67 90C-60 66-38 44 0 44Z';
const smooth='M0 45 C34 44 60 66 63 91 C67 123 39 139 0 139 C-39 139 -67 123 -63 91 C-60 66 -34 44 0 45 Z';
function vectorHead(c,p,pref,s){
  if(s.focusMode||!coveredEars(pref.accessory))both(c,side=>{
    const outer = p.points||p.cow?p.mark:p.calico?(side===1?p.mark2:p.mark):p.fur;
    shape(c,'M23 56 C31 39 41 22 48 27 Q60 32 57 82 Z',outer,p.line,1);
    shape(c,'M33 59 C43 39 50 31 52 68Z',p.ear);
  });
  const long=fluffy(pref);
  const face=long?plush:smooth;
  shape(c,face,p.shaded?linear(c,0,42,0,108,p.fur,p.bib):p.fur,p.line,1.05);
  c.save(); c.clip(path(face));
  if (p.points) {
    const rag=pref.coat==='ragdoll';
    const g=rag?linear(c,0,45,0,119,p.mark,'#937669','#f1e6dc',p.fur):c.createRadialGradient(0,101,4,0,98,60);
    if(!rag){g.addColorStop(0,p.mark);g.addColorStop(.31,p.mark);g.addColorStop(1,p.fur)}
    c.fillStyle=g;c.fillRect(-71,40,142,106);
    if(rag)shape(c,'M-43 114Q-21 102-12 76Q0 52 12 76Q21 102 43 114L42 145H-42Z',p.bib);
  }
  if (p.calico||p.cow) {
    shape(c,'M-67 103 Q-24 98 0 55 Q26 95 65 97 L65 43 L-65 42Z',p.mark);
    if(p.calico)shape(c,'M0 55 Q26 95 65 97 L65 43 L0 43Z',p.mark2);
  }
  if (p.tabby) {
    shape(c,'M0 61 Q-5 74 0 82 Q5 74 0 61',p.mark);
    both(c,()=>{
      shape(c,'M9 59 Q7 70 5 80 Q14 74 9 59 M40 101 Q54 93 60 95 Q54 100 40 101 M42 108 Q52 102 58 105 Q51 109 42 108',p.mark);
    });
  }
  if(p.muzzle||p.calico) {
    oval(c,0,118,31,11,p.bib);

  }
  c.restore();
  oval(c,0,114,3.6,2.45,pref.coat==='siamese'?'#a5796b':'#e68e92');
  both(c,()=>oval(c,38,115,7.4,2.8,'#fa879377',-.15));
}
function head(c,p,s,now){
  const pref=s.prefs;
  c.save();
  c.translate(0,126);
  c.rotate(pref.reduceMotion?0:.016*Math.sin(now/920)+s.tilt*1.8);
  c.translate(0,-126+s.sleepBlend*5);
  const visibleEars=s.focusMode||!coveredEars(pref.accessory);
  if(!catLayer(c,p.set,visibleEars?'face':'cap')) vectorHead(c,p,pref,s);
  eyes(c,p,pref,s);
  both(c,()=>{
    if(pref.showWhiskers!==false) {
      const d='M35 117 Q55 114 75 116 M36 120 Q58 120 74 125 M34 122 Q51 125 68 132';
      shape(c,d,null,'#74555799',1.5);
      shape(c,d,null,'#fffdf7',.93);
    }
  });
  if(!catLayer(c,'details',pref.faceAccessory))facewear(c,pref);
  if(!s.focusMode && !catLayer(c,'headwear',pref.accessory)){
    if(pref.accessory==='crown'){
      shape(c,'M-18 38 L-10 44 L0 30 L10 44 L18 38 L13 55 Q0 60 -13 55Z','#ffc954','#ba7836',.6);
      for(const [x,y] of [[-18,37],[0,30],[18,37]])oval(c,x,y,2.75,2.75,x?'#ffefb6':'#ef5163');
      for(const x of [-7,0,7])oval(c,x,55-(x?1:0),1.9,1.9,'#db4861');
    } else if(pref.accessory==='beret'){
      oval(c,5,49,23,9,'#b63235',.18);oval(c,6,41,3,5,'#86222a',.28);
      oval(c,-8,48,2.4,2.4,'#ffdd93');
    } else if(pref.accessory==='xmas') {
      shape(c,'M-24 51 Q-29 7 16 26 Q30 27 29 37 Q13 28 18 51Z','#cf443b');
      oval(c,29,37,6.5,6.5,'#fff8ec');
      shape(c,'M-24 53 Q-7 45 19 52',null,'#fffbef',10);
    } else crown(c,pref.accessory,pref.reduceMotion?0:now);
  }
  c.restore();
}

function vectorBody(c,p,state){
  shape(c,'M-28 122 C-42 156 -61 220 -28 231 Q0 241 28 231 C61 220 42 156 28 122Z',p.fur,p.line,1);
  both(c,side=>{
    if(p.tabby) for(const [x,y] of [[35,161],[39,183],[38,205]])oval(c,x,y,7.4,2.3,p.mark,-.6);
    if(p.calico||p.cow)oval(c,32,186,11,22,p.cow||side===-1?p.mark:p.mark2);
    oval(c,27,235,14,10,p.line);
    oval(c,27,234,13.4,10,p.points&&state.prefs.coat==='siamese'?p.mark:p.bib);
  });
  oval(c,0,174,32,50,p.bib);
}
export function drawLightCat(c,state,now){
  const p=palette(state.prefs);
  const {lean,roll,drop}=pose(state);
  c.save(); c.lineCap='round';c.lineJoin='round';
  c.translate(210,0);
  tail(c,p,state,now);
  c.translate(lean, 246+drop);
  const breath=state.prefs.reduceMotion ? 0 : .006*Math.sin(now/530);
  c.scale(1,1+breath-state.sleepBlend*.018);
  c.rotate(roll);
  c.translate(0,-246);
  const wings=state.prefs.wingAccessory;
  if(wings && wings!=='none'){
    c.save();
    c.translate(0,153);
    c.scale(1,state.prefs.reduceMotion?1:1+.059*Math.sin(now/378));
    c.translate(0,-153);
    if(!catLayer(c,'details',wings))wing(c,wings,state.prefs.reduceMotion?0:now);
    c.restore();
  }
  if(!catLayer(c,p.set,'torso')) vectorBody(c,p,state);
  if(!state.prefs.keyboard||state.dragging) {
    for(const side of [-1,1])drawLeg(c,p,state.prefs,side,side*31,166,side*15,245);
  }
  if(['xmasscarf','scarf'].includes(state.prefs.neckAccessory)){
    shape(c,'M16 132 Q19 156 30 182',null,'#c8423e',15);
    shape(c,'M21 178 L35 172 M18 171 L32 165',null,'#ffeac7',2);
    shape(c,'M-29 128 Q0 150 29 128',null,'#d44641',17);
  } else if(state.prefs.neckAccessory==='bell'){
    shape(c,'M-29 128 Q0 150 29 128',null,'#b22d3e',7);
    oval(c,0,145,10,10,'#e99f3b'); oval(c,0,143,9,8,'#ffdf82');
    shape(c,'M0 145V153',null,'#815634',2);
  }
  jewelry(c,state.prefs.neckAccessory,now);
  head(c,p,state,now);
  c.restore();
}

// The wrist follows the spring; the shoulder stays attached to the leaning
// torso. A soft elbow preserves volume when striking a distant key.
function pose(state) {
  const {leftPaw:l,rightPaw:r,prefs} = state;
  const desk=state.keyboard && prefs.keyboard && !state.dragging && prefs.gamepadMode!=='gamepad';
  const reach=desk ? clamp(((l.x-l.restX)+(r.x-r.restX))/126,-1,1) : 0;
  const forward=desk ? clamp((Math.max(l.y,r.y)-265)/44,0,1) : 0;
  return {
    lean: reach*8,
    roll: state.tilt + reach*.13,
    drop: forward*12+Math.abs(reach)*5-(state.poke ? Math.sin(state.poke/.55*Math.PI)*9 : 0)
  };
}
const gloves={white:'#f7f6f0',black:'#202024',pink:'#f7c9d3'};
function drawLeg(c,p,prefs,side,hx,hy,px,py,sx=1,sy=1) {
  const dx=px-hx,dy=py-hy,len=Math.max(10,Math.hypot(dx,dy));
  const angle=-Math.atan2(dx,dy);
  const dress=gloves[prefs.pawGloves];
  const sock=dress || p.tones?.glove || (prefs.coat==='siamese'?p.mark:p.bib);
  const edge=p.tones?.line||p.line;
  const stripe=p.tones?.[side===-1?'L':'R'];
  c.save(); c.lineJoin='round';c.lineCap='round';
  c.translate(hx,hy);c.rotate(angle);
  const bend=side*clamp(4+(len-75)*.065,2,10);
  const mid=bend*1.33;
  const limb=new Path2D();
  limb.moveTo(-14,0);
  limb.bezierCurveTo(-16+mid,len*.27,-11+mid,len*.58,-9,len);
  limb.quadraticCurveTo(0,len+7,9,len);
  limb.bezierCurveTo(11+mid,len*.58,16+mid,len*.27,14,0);
  limb.bezierCurveTo(11,-12,-11,-12,-14,0);
  const rim=c.createLinearGradient(0,0,0,len);
  rim.addColorStop(0,'transparent');
  rim.addColorStop(.33,'transparent');
  rim.addColorStop(.67,edge);rim.addColorStop(1,edge);
  c.lineWidth=2.8;c.strokeStyle=rim;c.stroke(limb);
  const fur=c.createLinearGradient(0,-8,0,len);
  const tone=i=>'#'+stripe.slice(6*i,6*i+6);
  if(stripe){
    fur.addColorStop(0,tone(2)+'00');
    for(let i=2;i<24;i++){
      const t=i/24;
      if(dress&&t>.56)break;
      fur.addColorStop(t,tone(i)+(i===2?'5c':i===3?'c4':'ff'));
    }
    if(dress)fur.addColorStop(.86,dress);
  }else{
    fur.addColorStop(0,'transparent');
    fur.addColorStop(.18,p.fur);fur.addColorStop(.5,p.fur);
    if(p.tabby){
      for(const t of [.25,.44]){
        fur.addColorStop(t-.055,p.fur);
        fur.addColorStop(t,p.mark);
        fur.addColorStop(t+.055,p.fur);
      }
    }
    fur.addColorStop(.84,sock);
  }
  fur.addColorStop(1,sock);
  c.fillStyle=fur;c.fill(limb);
  c.restore();
  c.save(); c.translate(px,py);c.rotate(angle*.28);c.scale(sx,sy);
  // Overlap the wrist, only outline the front edge of the mitt.
  oval(c,0,0,13,10,sock);
  shape(c,'M-11.3-5 Q-15.8 4-9.7 8 C-5.8 12.6 5.8 12.6 9.7 8 Q15.8 4 11.3-5',sock,edge,1.8);
  c.lineCap='round';
  shape(c,'M-4.1 4 Q-3.4 5.6-3.5 7.3 M3.4 4 Q4 5.7 3.8 7.4',null,p.tones?.shut||edge,1.18);
  c.restore();
}
export function drawLightPaw(c,state,paw,side=paw===state.leftPaw?-1:1) {
  const p=palette(state.prefs);
  const {lean,roll,drop}=pose(state);
  // The keyboard hides the tips of both resting paws. Use the actual
  // depth-tested forelegs here. During a strike only the moving side leaves
  // its original pose, so the other arm never jumps in front of the keys.
  if(p.set && !gloves[state.prefs.pawGloves]){
    const still=!!paw.hold;
    const targetX=still?paw.x:paw.hover?.x??paw.restX;
    const targetY=still?paw.y:paw.hover?.y??paw.restY;
    const dx=paw.x-targetX,dy=paw.y-targetY;
    if(Math.hypot(dx,dy)<1.25){
      c.save();
      c.translate(210+dx,dy);
      c.beginPath();c.rect(side<0?-115:0,120,115,160);c.clip();
      const ready=catLayer(c,p.set,still?'hold':paw.hover?'raised':'rest');
      c.restore();
      if(ready)return;
    }
  }
  const sx=side*31;
  const hx=210+lean+sx*Math.cos(roll)+80*Math.sin(roll);
  const hy=246+drop+sx*Math.sin(roll)-80*Math.cos(roll);
  drawLeg(c,p,state.prefs,side,hx,hy,paw.x,paw.y,paw.squashX,paw.squashY);
}
