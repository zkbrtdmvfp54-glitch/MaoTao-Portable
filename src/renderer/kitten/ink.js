import {getCoatLogoStyle} from '../receipt/portrait.js';
import {clamp,lerp,ease} from './motion.js';
import {rig,region} from './rig.js';
import {bicolor} from './bicolor.js';
import {studioPaint,posePaint} from './paint.js';
import {studioMarks} from './patterns.js';
import {drawYarn} from './yarn.js';
import {drawHotspot} from './pointer.js';

const pi=Math.PI,tau=pi*2,{cos,sin}=Math;
const choices=new Set(['solidblack','black','silvertabby','siamese','ragdoll','calico','custom']);
const valid=(v,fallback)=>typeof v==='string'&&/^#[\da-f]{6}$/i.test(v)?v:fallback;
const scaled=v=>clamp(Number(v)||1,.75,1.28);
export function kittenLook(p={}) {
  const pick=p.cursorFollowCoat, key=pick==='current'?p.coat:pick;
  const coat=choices.has(key)||pick==='current'&&key&&key!=='orange'?key:'solidblack';
  const custom=coat==='custom'&&p.customCat||{};
  const base=getCoatLogoStyle(coat,custom);
  const long=coat==='ragdoll'||coat==='mainecoon'||!!custom.longHair||pick==='current'&&p.furLength==='long';
  return {...base,coat,long,art:studioPaint(custom.paintLayers),diy:coat==='custom'?studioMarks(custom):null,
    earSpread:scaled(custom.earSpread),headW:scaled(custom.headW),eyeTilt:clamp(+custom.eyeTilt||0,-.35,.45),
    fur:valid(base.fur,'#272538'),mark:valid(base.mark,'#634637'),
    ear:valid(base.ear,'#efb3be'),eye:valid(base.eye,'#e8b342'),right:valid(custom.eyeRight,base.eye),
    nose:valid(custom.noseColor,coat==='solidblack'?'#ee9b9a':'#ca7971'),
    chest:valid(custom.chestColor,base.muzzle||'#fffaf2'),white:!!custom.whiteSocks||coat==='ragdoll',
    spots:!!custom.spots,bib:!!custom.lightBib||base.cow||coat==='ragdoll'||base.calico,
    earSize:scaled(custom.earSize),eyeSize:scaled(custom.eyeSize),eyeSpread:scaled(custom.eyeSpread),
    ears:custom.showInnerEar!==false,mouth:custom.showNoseMouth!==false,
    head:scaled(custom.headSize),thick:scaled(custom.tailThick),torso:scaled(custom.bodyW),
    style:p.eyeStyle};
}
const {TAIL,HIND,FOOT,FLANK,CHEST,ARM,PAD,THROAT,EAR,FACE}=region;
const color=(hex)=> {
  const n=parseInt(hex.slice(1),16);return [(n>>16)&255,(n>>8)&255,n&255];
};
const looks=new WeakMap();
function palette(o){
  if(!looks.has(o)){
    const noir=o.coat==='solidblack';
    looks.set(o,{
      noir,fur:color(noir?'#060607':o.fur),
      mark:color(o.mark),dark:color(o.mark2||o.mark),chest:color(o.chest),ear:color(o.ear),
      eye:noir?'#ffc63c':o.coat==='siamese'?'#8edff7':o.eye,right:noir?'#ffc63c':o.coat==='siamese'?'#8edff7':o.right
    });
  }
  return looks.get(o);
}
function makePigment(s,o,p) {
  const {abs,exp,max,min,sqrt}=Math;
  const [nx,ny,nz]=s.N,r=s.radius;
  const {axes:[right,up,nose],chest,back,sideVector:S}=s.joints;
  const [bx,by,bz]=back,A=chest[0]-bx,B=chest[1]-by,C=chest[2]-bz;
  const L=max(6,Math.hypot(A,B,C));
  // Right-handed body frame using the current spine. It remains stable
  // when the back points straight toward the camera and the cat turns.
  const dx=(S[1]*C-S[2]*B)/L,dy=(S[2]*A-S[0]*C)/L,dz=(S[0]*B-S[1]*A)/L;
  const wide=1/(13.7*o.torso);
  const q=t=>t*t;
  const colors=[0,0,0];
  const faceV=o.coat==='ragdoll'||o.cow;
  const hands=s.joints.legs;
  const paint=posePaint(s,o.art);
  return (x,y,z,part,tail,edge,along)=>{
    const f0=(x-nx)/r,f1=(y-ny)/r;
    const disk=1-f0*f0-f1*f1;
    const dome=sqrt(.5*(disk+sqrt(disk*disk+.004)));
    const f=f0*nose[0]+f1*nose[1]+dome*nose[2];
    const u=f0*right[0]+f1*right[1]+dome*right[2];
    const v=f0*up[0]+f1*up[1]+dome*up[2];
    // Colour belongs to the surface of the head. Use a continuation in
    // the peripheral band, so caps cover the forehead and both ears.
    const ear=part===EAR;
    const isHead=part===FACE||ear;
    const faceDepth=nz+dome*r;
    const surface=z< -1e4 ? (isHead?faceDepth:bz) : z;
    const t=isHead?1:ease((disk+.43)*2.72)*ease((faceDepth-surface+3.4)*.28);
    const band=abs(u),seen=ease((f+.15)*1.86);
    const ex=x-bx,ey=y-by,ez=surface-bz;
    const side=(ex*S[0]+ey*S[1]+ez*S[2])*wide;
    const dorsal=(ex*dx+ey*dy+ez*dz)*wide;
    const a0=(ex*A+ey*B+ez*C)/(L*L);
    const longitudinal=(a0-.46)*L;
    const shoulder=ease((dorsal+.52)*1.43);
    let crown=0,base=0,crown2=0,base2=0;
    const blaze=.352-v*.665+.081*v*v;
    const whitePatch=faceV?seen*ease((blaze-band)*5.4)*ease((.58-v)*4.33):0;
    if(o.cow){
      crown=1-max(whitePatch,ease((.038-v)*3.22)*ease((f-.18)*2.2));
      base=ease((dorsal+.31+.12*sin(side*4.22)+.11*sin(.31*longitudinal))*3.12);
      if(part===TAIL)base=1;
    }else if(o.points){
      // The ivory blaze is centered on the nose in all eight views.
      crown=(1-whitePatch)*clamp(.49+.45*seen+.44*ease(v*1.33));
      if(!faceV)crown*=.48+.48*seen;
      crown*=1-.87*ease((-v-.15)*2.66)*ease((f+.047)*1.5);
      base=.4*shoulder;
      crown=lerp(base,crown,ease((v+.98)*1.91));
      if(part===TAIL)base=.56+.44*ease(tail*2);
    }else if(o.calico||o.spots){
      const parting=u+.073*sin(v*5)-.091*f-.09;
      const patch=ease((v+.29-.21*seen+.084*sin(4*u)+.29*abs(u))*6);
      crown=patch*ease((-parting-.04)*5.5);
      crown2=o.calico?patch*ease((parting-.146)*6.9):0;
      if(o.spots&&!o.calico)crown+=patch*ease((parting-.146)*6.9);
      const panel=longitudinal+.94*sin(4*side)+1.67*dorsal;
      base=ease((1.14-q((panel+6.2)/8.23)-q((side-.36)/1.26)-q((dorsal-.64)/1.24))*3);
      base2=ease((1.06-q((panel-5.48)/6.63)-q((side+.59)/1.45)-q((dorsal-.66)/1.29))*4)*(1-base);
      if(!o.calico){base+=base2;base2=0}
      if(part===TAIL){base=ease((.62-tail)*7);base2=o.calico?1-base:0}
    }else if(o.tabby){
      const taper=ease((v-.169)*2.01);
      const dist=band*(1.23-.24*v);
      const groove=min(dist,abs(dist-.261));
      const brow=ease((.105*taper-groove)*19)*ease((v-.146)*6);
      const swash=abs(v+.254-.232*band-.106*(1-f));
      const whiskers=ease((band-.48)*5.31)*ease((.202-abs(swash-.082))*6.4)*ease((.072-abs(swash-.089))*26);
      crown=(1-ease((v-.72)*3.6))*seen*max(brow,whiskers*.86);
      const drift=longitudinal-.8+1.85*(1-dorsal)+.82*sin(side*3);
      const taperDown=ease((dorsal+.4)*1.64);
      const stripe=abs(drift-6.57*Math.round(drift/6.57));
      base=.91*ease((1.81*taperDown-stripe)*.94)*ease((11.86-abs(drift))*.291)*taperDown;
      if(part===TAIL)base=max(ease((tail-.79)*10),.93*ease((cos(22*tail)-.097)*1.63));
    }else if(o.shaded){
      base=.54*shoulder;
      crown=.54*ease((v+.32)*1.39);
    }
    if(o.diy){
      const {faceInk,bodyInk,tailInk}=o.diy;
      if(faceInk)[crown,crown2]=faceInk(u,v,f);
      if(part===TAIL){
        if(tailInk)[base,base2]=tailInk(tail);
      }else if(bodyInk)[base,base2]=bodyInk(side,dorsal,a0);
    }
    let socks=0;
    if(part!==TAIL&&(o.white||o.cow||o.calico||o.tabby)&&t<1){
      for(const {foot} of hands){
        const dx=x-foot[0],dy=y-foot[1];
        if(abs(dx)>17||abs(dy)>17)continue;
        const d2=dx*dx+dy*dy+q((surface-foot[2])*.79);
        socks=max(socks,ease(((o.diy?68+167*o.diy.sock:143)-d2)*.013));
      }
    }
    const fade=part===TAIL?0:socks;
    const w=lerp(base*(1-fade),crown,t);
    const w2=lerp(base2*(1-fade),crown2,t);
    const bib=o.bib&&part!==TAIL?ease((-dorsal-.26)*2.18)*ease((a0+.11)*1.58)*(1-t):0;
    const muzzle=o.muzzle?ease((-v-.14-.78*band*band)*3.07)*seen*t:0;
    const tip=o.diy&&part===TAIL&&(o.diy.tail==='tip'||o.diy.tail==='bicolor')?1-base:0;
    const milk=clamp(max(bib,muzzle,o.white?fade*(1-t):0,tip));
    const facing=ease((nose[2]+.18)*1.5);
    const light=o.ears&&ear&&!(o.cow||o.calico||o.points)?ease((v-.87)*2.1)*ease((-edge-1.8)*.71)*facing*.56:0;
    for(let i=0;i<3;i++){
      const skin=lerp(lerp(p.fur[i],p.mark[i],w),p.dark[i],w2);
      colors[i]=lerp(lerp(skin,p.chest[i],milk),p.ear[i],light);
    }
    if(paint)paint(colors,part,tail,along,x,y,surface,u,v,f,side,dorsal,a0);
    return colors;
  };
}
function buffer(side) {
  const layer=document.createElement('canvas');layer.width=layer.height=side;
  const ctx=layer.getContext('2d',{alpha:true});
  const n=side*side;
  return {layer,ctx,img:ctx.createImageData(side,side),d:new Float32Array(n),ridge:new Float32Array(n),part:new Uint8Array(n),
    seed:new Float32Array(n),crease:new Float32Array(n),depth:new Float32Array(n),along:new Float32Array(n)};
}
const layers=new WeakMap();
// Feather just the dye, with coverage-weighted sample taps. The sticker
// outline and the eyes are painted separately and stay pixel-sharp.
function featherCoat(layer,b,side,center,pixel,left,right,top,bottom) {
  const {d,ridge,part,depth}=b,n=d.length;
  if(!b.coat)b.coat=[new Float32Array(n),new Float32Array(n)];
  const [a,h]=b.coat;
  a.fill(-1);h.fill(-1);
  for(let y=top;y<bottom;y++){
    const fy=(y-center+.5)*pixel;
    for(let x=left,i=side*y+x;x<right;x++,i++) {
      if(Math.min(d[i],ridge[i])>1.7)continue;
      a[i]=layer.paint((x-center+.5)*pixel,fy,depth[i],part[i]);
    }
  }
  const r=Math.max(1,Math.round(1.05/pixel)),w=2*r;
  // Kernel [.0625, .25, .375, .25, .0625], normalized near the edges.
  for(let pass=0;pass<2;pass++){
    const dst=pass?a:h,src=pass?h:a,off=pass?side:1;
    for(let y=top;y<bottom;y++){
      for(let x=left,i=side*y+x;x<right;x++,i++){
        const v=src[i];
        if(v<0)continue;
        let s=6*v,count=6;
        if((pass?y:x)>=r&&src[i-off*r]>=0){s+=4*src[i-off*r];count+=4}
        if((pass?y:x)>=w&&src[i-off*w]>=0){s+=src[i-off*w];count++}
        if((pass?y:x)+r<side&&src[i+off*r]>=0){s+=4*src[i+off*r];count+=4}
        if((pass?y:x)+w<side&&src[i+off*w]>=0){s+=src[i+off*w];count++}
        dst[i]=s/count;
      }
    }
  }
  return a;
}
function drawFur(c,scale,s,o,p){
  // A distance field limited to the bounds of each stroke. This costs a few
  // thousand samples at cursor scale even on machines with no GPU context.
  const factor=Math.min(3.3,Math.max(1.08,scale*2.15));
  const extent=o.diy&&(o.head>1.14||o.earSize>1.16)?72:62;
  const side=2*Math.ceil(extent*factor),center=side>>1;
  let b=layers.get(c);
  if(!b||b.layer.width!==side){b=buffer(side);layers.set(c,b)}
  const {ctx,img,d,ridge,part,seed,crease,depth,along}=b;
  const density=side/(extent*2);
  const pixel=1/density;
  const border=Math.min(3.74,Math.max(2.18,1.59/scale)),pad=border+pixel+2;
  let xl=side,xr=0,yt=side,yb=0;
  d.fill(45);ridge.fill(45);part.fill(FLANK);depth.fill(-1e6);crease.fill(0);img.data.fill(0);
  for(const line of s.lines){
    const {a,b,r,s:r2,k,part:tag,flag}=line;
    const sx=a[0],sy=a[1],ex=b[0],ey=b[1];
    const left=Math.max(0,Math.floor(center+density*(Math.min(sx-r,ex-r2)-pad)));
    const right=Math.min(side,Math.ceil(center+density*(Math.max(sx+r,ex+r2)+pad)));
    const top=Math.max(0,Math.floor(center+density*(Math.min(sy-r,ey-r2)-pad)));
    const bottom=Math.min(side,Math.ceil(center+density*(Math.max(sy+r,ey+r2)+pad)));
    xl=Math.min(left,xl);xr=Math.max(right,xr);yt=Math.min(top,yt);yb=Math.max(bottom,yb);
    const dx=ex-sx,dy=ey-sy,dr=r2-r;
    const len=dx*dx+dy*dy;
    const inv=1/Math.max(.00001,len),taper=len>dr*dr+.001?dr/Math.sqrt(len-dr*dr):0;
    for(let j=top;j<bottom;j++){
      const y=(j-center+.5)*pixel-sy;
      let off=side*j+left;
      for(let i=left;i<right;i++,off++){
        const x=(i-center+.5)*pixel-sx;
        // Closest point on the expanding centerline of the segment.
        const u=Math.min(1,Math.max(0,(x*dx+y*dy+taper*Math.abs(y*dx-x*dy))*inv));
        const ax=x-dx*u,ay=y-dy*u;
        const dist=Math.sqrt(ax*ax+ay*ay)-r-dr*u;
        if(tag===EAR){ridge[off]=Math.min(ridge[off],dist);continue}
        const prior=d[off],delta=Math.max(0,k-Math.abs(prior-dist));
        d[off]=Math.min(prior,dist)-delta*delta/(k*4);
        if(dist>.89)continue;
        const zr=r+dr*u;
        const surface=a[2]+(b[2]-a[2])*u+Math.sqrt(Math.max(0,-dist*(2*zr+dist)));
        if(surface>depth[off]){
          const was=part[off],limb=tag===ARM||tag===PAD||tag===HIND||tag===FOOT;
          const crossing=(limb&&was>=FLANK&&was!==tag)||(tag===TAIL&&was!==TAIL);
          crease[off]=prior<-1.15&&crossing?Math.max(0,1+dist*.84):0;
          depth[off]=surface;part[off]=tag;seed[off]=tag===TAIL?flag-(1-u)/14:flag;along[off]=u;
        }
      }
    }
  }
  const ny=s.N[1],sa=sin(s.faceYaw);
  const wash=(o.coat==='black'||o.coat==='ragdoll'||o.coat==='siamese')?bicolor(s,o,p):null;
  const pigment=p.noir||wash?null:makePigment(s,o,p);
  const dye=wash?featherCoat(wash,b,side,center,pixel,xl,xr,yt,yb):null;
  const mixed=[0,0,0];
  const rgba=img.data,ink=p.fur;
  for(let y=yt;y<yb;y++){
    let i=side*y+xl;
    const fy=(y-center+.5)*pixel;
    for(let x=xl;x<xr;x++,i++){
      const ed=ridge[i],orig=d[i],gap=Math.max(0,4.94-Math.abs(orig-ed));
      const distance=Math.min(ed,orig)-gap*gap/19.76,sub=distance*density;
      if(sub>density*border+.52)continue;
      const fx=(x-center+.5)*pixel;
      const tag=ed<orig?EAR:part[i],f=seed[i];
      const edge=clamp(.5+sub);
      const a=i*4;
      const face=tag===FACE;
      let clr=ink,sh=1;
      if(p.noir){
        // One faint inner contour where the rounded head actually overlaps
        // the back. Gate it by depth, not a circle stroked over the whole cat.
        const dx=fx-s.N[0],dy=fy-ny;
        const rim=s.radius-.34,delta=dx*dx+dy*dy-rim*rim;
        const overlap=ease((-orig-.48)/2.52);
        const contact=overlap*ease((ed+.7)/1.78);
        const outline=face&&contact>0?1-ease((Math.abs(delta)/rim-.13)/.94):0;
        sh=.8+(face?outline*contact*(3.66+3.45*s.curled+1.5*s.roll):overlap*crease[i]*3.94);
        if(ed<-.16&&Math.abs(sa)>.44&&s.roll<.25){
          const groove=1-ease((Math.abs(ed+2.45)-.12)/.76);
          sh+=groove*ease((ny-fy-12.6)/6.1)*ease((Math.abs(sa)-.46)/.54)*7.4;
        }
      }else{
        if(wash){
          const v=clamp(dye[i]);
          for(let k=0;k<3;k++)mixed[k]=lerp(wash.white[k],wash.tips[k],v);
          clr=mixed;
        }else clr=pigment(fx,fy,depth[i],tag,f,ed,along[i]);
        const rim=clamp(1+distance*.28);
        sh=1.025-.076*clamp((fy+27)/58)-.064*rim-(wash?0:.025*crease[i]);
      }
      const white=252*edge;
      rgba[a]=white+(1-edge)*sh*clr[0];
      rgba[a+1]=white+(1-edge)*sh*clr[1];
      rgba[a+2]=white+(1-edge)*sh*clr[2];
      rgba[a+3]=255*clamp(.5+(border-distance)*density);
    }
  }
  ctx.putImageData(img,0,0);
  c.drawImage(b.layer,-extent,-extent,2*extent,2*extent);
}
function el(c,x,y,w,h,ink,r=0){
  c.beginPath();c.ellipse(x,y,w,h,r,0,tau);c.fillStyle=ink;c.fill();
}
// The trailing paws overlap the toy in profile. Facing the viewer the toy
// sits between the forepaws, in front of the chest. All views share this pass.
export function drawPlaymate(c,x,y,size,m,look,ball) {
  const front=ball && m.name==='yarn' && Math.cos(m.yaw)>.4;
  if(ball && !front)drawYarn(c,ball.x,ball.y,ball);
  drawKitten(c,x,y,size,m,look);
  if(front)drawYarn(c,ball.x,ball.y,ball);
  if(ball?.contact)drawHotspot(c,ball.x,ball.y,ball.contact,ball.cursorColor,ball.cursorSize);
}

export function drawKitten(c,x,y,size,m,o,extras=true) {
  const s=rig(m,o),p=palette(o);
  const z=size/90;
  c.save();c.translate(x,y);c.scale(z,z);c.lineCap='round';c.lineJoin='round';
  const [sx,sy,rx,ry]=s.shadow;
  c.save();c.translate(sx,sy);c.scale(rx*1.39,ry*1.27);
  const shadow=c.createRadialGradient(0,0,.12,0,0,1);
  shadow.addColorStop(0,'rgba(19,17,27,'+(.17-s.jump*.094)+')');shadow.addColorStop(1,'rgba(24,22,28,0)');
  el(c,0,0,1,1,shadow);c.restore();
  c.translate(0,s.yShift);
  drawFur(c,Math.abs(z*c.canvas.width/(c.canvas.clientWidth||c.canvas.width)),s,o,p);
  const wink=Math.max(m.blink,s.smile*.94);
  for(const eye of s.eyes){
    const {p:at,sign,a,theta}=eye;
    const iris=sign<0?p.eye:p.right;
    c.save();c.translate(at[0],at[1]);c.rotate(theta-sign*o.eyeTilt);
    c.scale(Math.pow(a,.69)*s.radius/16.5,1.026);
    const r=4.05*o.eyeSize,ring=clamp(1.04/Math.max(z,.28),1.14,1.65);
    c.lineWidth=ring;c.strokeStyle=iris;
    if(m.dizzy>.35){
      el(c,0,0,r+.19,r+.19,'#08070b');
      c.beginPath();
      c.lineWidth=1.19;
      for(let j=0;j<=38;j++){
        const t=j/38,angle=t*13.66-(m.reduced?0:m.time*7),rr=.2+t*r;
        c.lineTo(rr*cos(angle),rr*sin(angle));
      }
      c.stroke();
    }else if(wink>.78){
      c.beginPath();c.moveTo(-r,0);c.quadraticCurveTo(0,(s.smile>.25||m.heart<.5)?-4:3.5,r,0);c.stroke();
    }else{
      el(c,0,0,r,r*(1-wink),iris);
      el(c,m.gx*.29,m.gy*.33,r-ring,(r-ring)*(1-wink),'#060607');
      if(o.diy&&wink<.46)el(c,-r*.28,-r*.32,r*.172,r*.172,'#fffaf5');
    }
    c.restore();
  }
  const [mx,my]=s.mouth;
  const face=s.joints.axes[2][2];
  if(o.diy&&o.mouth&&face>.23){
    const right=s.joints.axes[0];
    c.save();c.translate(mx,my);c.rotate(Math.atan2(right[1],right[0]));c.scale(face,1);
    c.globalAlpha*=ease((face-.23)*3.53);
    c.lineWidth=.77;c.strokeStyle='#462a34';
    if(m.meow<.12){
      c.beginPath();c.moveTo(-2,.88);c.quadraticCurveTo(-1,2,0,.42);c.quadraticCurveTo(1,2,2,.88);c.stroke();
    }
    el(c,0,-.21,1.19,.8,o.nose);c.restore();
  }
  if(m.meow>.08&&face>.05)el(c,mx,my+1.2,2.42,2.76*m.meow,'#e58680');
  c.restore();
  if(extras)drawSigns(c,x,y+s.yShift*z,z,m,s.N,s.wrist);
}
function drawSigns(c,x,y,z,m,p,wrist){
  c.save();c.translate(x,y);c.scale(z,z);
  c.lineWidth=2.2;c.lineCap='round';c.lineJoin='round';
  c.font='bold 11px system-ui';c.textAlign='center';
  const signal=(tx,ty,word,s=1,f='#513442')=>{
    c.save();c.translate(tx,ty);c.scale(s,s);c.strokeStyle='#fff';c.lineWidth=3;
    c.strokeText(word,0,0);c.fillStyle=f;c.fillText(word,0,0);c.restore();
  };
  if(m.purr>.21){
    const k=(m.time*1.42)%1;c.globalAlpha=1-ease((k-.45)/.55);
    for(let n=0;n<2;n++)signal(p[0]+(n?16:-13)+k*(n?3:-2),p[1]-22-15*k+6*n,'♥',(1-n*.28)*(.7+.5*sin(pi*k)),n?'#ffa529':'#f75279');
  }
  if(m.name==='meow'&&m.meow>.03){
    c.save();c.translate(p[0]-11,p[1]-31);
    const pop=.66+.33*m.meow+.11*sin(m.meow*pi);
    c.scale(pop,pop);c.globalAlpha=Math.sqrt(m.meow);
    c.fillStyle='#fffdf6';c.strokeStyle='#201c20';c.lineWidth=1.23;
    c.beginPath();c.moveTo(3,7);c.bezierCurveTo(-24,10,-23,-9,0,-9);
    c.bezierCurveTo(23,-9,22,7,9,7);c.lineTo(10,12);c.closePath();c.fill();c.stroke();
    c.font='bold 10px system-ui';c.fillStyle='#201c20';c.fillText('喵~',0,3.05);c.restore();
  }
  if(m.name==='sleep')for(let j=0;j<3;j++){
    const k=(m.time*.47+j/3)%1;c.globalAlpha=sin(k*pi);
    signal(p[0]+12+9*k,p[1]-24-13*k,'z',.67+k*.77,'#4a78aa');
  }
  if(m.name==='busy'){
    for(let i=0;i<8;i++){
      c.save();c.translate(p[0],p[1]-5);c.rotate(i*pi/4);
      c.globalAlpha=.19+.74*((i+24-Math.floor(m.time*13)%8)%8)/7;
      c.strokeStyle='#c3c2c1';c.lineWidth=1.42;
      c.beginPath();c.moveTo(0,-2.55);c.lineTo(0,-4.79);c.stroke();c.restore();
    }
  }
  if(m.dizzy>.58){
    const sparkle=ease((m.dizzy-.58)/.42);
    for(let k=0;k<3;k++){
      const v=(m.reduced?.61:m.time*4.4)+k*tau/3;
      signal(p[0]-5+16*cos(v),p[1]-31+4.2*sin(v),'★',(.69+.15*sin(v))*sparkle,'#efa81a');
    }
  }
  c.restore();
}
