import { drawBuddy, drawChute } from './snowtale-art.js';
import { HOLD_MS } from './snow-field.js';

// Draw in field coordinates for both the 124/340-unit scene and the monitor.
// The transparent canvas never receives clicks. See SnowField.target().
function disc(c,x,y,r,color,ry=r) {
  c.fillStyle=color;
  c.beginPath();c.ellipse(x,y,r,ry,0,0,Math.PI*2);c.fill();
}
function powder(c,x,y,r,angle=0) {
  const g=c.createRadialGradient(x-.32*r,y-.44*r,0,x,y,r);
  g.addColorStop(0,'#fff');g.addColorStop(.6,'#f4fbff');
  g.addColorStop(.88,'#c5e3f5');g.addColorStop(1,'#a5c3df');
  disc(c,x,y,r+.6,'#769abc');disc(c,x,y,r,g);
  for(let j=0;j<9;j++){
    const a=angle+j*2.4,d=(.36+j*.051)*r;
    disc(c,x+Math.cos(a)*d,y+Math.sin(a)*d,r*.044,j%2?'#b1cce288':'#ffffffb0');
  }
}
let atlas;
const PI=Math.PI;
function arc(t,start,duration) {
  const p=(t-start)/duration;
  return p<0||p>1?0:4*p*(1-p);
}

// Pose indices correspond to the joint poses in scripts/render-snowmen.cjs.
// The feet stay planted on the ledge even as the hat and mittens move.
function figure(c,m,field,width,ghost=false) {
  const {x,r,style=0,time:t=0,age=0}=m;
  const y=m.y??m.top, quiet=ghost||field.reduced;
  const held=field.friends.drag?.target.m===m;
  const phase=age*2.35+style*3.7;
  let frame=!quiet&&(age+style*.57)%4.67>4.48?1:0;
  let hop=0,stretch=quiet?0:.018*Math.sin(phase), angle=0, mirror=1;
  if(quiet){
    if(!ghost&&(held||m.action&&t<.34))frame=1;
  }else if(held||m.falling){
    frame=held?9:6;
    angle=Math.max(-.22,Math.min(.22,-m.vx*.00052))+.042*Math.sin(phase*3);
    stretch=held?.02:.065;
  }else switch(m.action){
    case 'born':
    case 'cheer':
      hop=arc(t,.066,.53)*1.18;
      stretch=.136*hop-.12*(arc(t,0,.12)+arc(t,.59,.14));
      frame=hop>.04?6:t<.13?5:1;
      angle=.115*Math.sin(t*12)*hop;
      break;
    case 'wave':
      frame=[2,3,4,3,4,3,4,3,2,0][Math.floor(t*8)]||0;
      angle=.072*Math.sin(t*15);
      mirror=m.dir;
      break;
    case 'spin': {
      const p=Math.min(1,Math.max(0,(t-.11)/.47));
      hop=1.48*arc(t,.06,.59);
      frame=hop>.11?6:5;
      stretch=-.1*(arc(t,0,.12)+arc(t,.62,.13));
      angle=m.dir*2*PI*p*p*(3-2*p);
      break;
    }
    case 'unwrap':
      hop=1.2*(arc(t,0,.32)+arc(t,.32,.32));
      stretch=hop*.1-.1*arc(t,.27,.1);
      frame=hop>.24?6:3;
      break;
    case 'land':
    case 'squash':
      stretch=-.2*arc(t,0,.17)+.095*arc(t,.16,.18)-.048*arc(t,.34,.13);
      frame=t<.155?5:t<.34?6:1;
      hop=m.action==='squash'?.51*arc(t,.14,.32):0;
      break;
    case 'toss':
      frame=t<.33?7:t<.58?8:2;
      mirror=m.dir;
      angle=m.dir*(-.16*arc(t,0,.34)+.17*arc(t,.34,.31));
      hop=.46*arc(t,.24,.42);
      break;
    case 'hit':
      frame=t<.38?9:1;
      stretch=-.12*arc(t,0,.17);
      angle=.19*Math.sin(t*23)*Math.exp(-t*4);
      break;
    default:
      angle=.019*Math.sin(phase*.62);
  }
  if(!quiet&&m.kind!=null&&!m.action&&!m.falling&&!held){
    hop=.083*Math.abs(Math.sin(m.stride));angle=.049*Math.sin(m.stride);
  }
  const w=r*4.2*(1-.61*stretch),h=r*4.2*(1+stretch);
  const lift=Math.min(hop*r,Math.max(0,y-h*.955));
  c.save();
  c.globalAlpha=ghost?.48:1;
  if(!m.falling&&!held)disc(c,x,y-1,r*(1.04-.21*hop),'#537daf30',.108*r);
  if(m.chute&&!quiet){
    c.save();c.translate(x,y-1.3*r);c.scale(r/13,-r/13);
    drawChute(c,m.chute);c.restore();
  }
  if(m.kind!=null){
    const scale=r*1.24/15;
    const paw=frame===8?1.27:frame===7?-1:frame===6?1.16:frame===9?.72:
      m.action==='wave'&&!quiet?.89+.49*Math.sin(t*17):0;
    c.translate(x,y-lift-1.76*r);c.rotate(angle);c.translate(0,1.76*r);
    c.scale(m.dir*scale*(1-.61*stretch),-scale*(1+stretch));
    drawBuddy(c,m.kind,quiet?0:age,paw,quiet?0:m.stride,-.43*angle);
  }else if(atlas?.naturalWidth) {
    // Centre a somersault, keeping the mittens inside even a 124px field.
    const margin=Math.min(width/2,r*(1.54+.69*Math.abs(Math.sin(angle))));
    c.translate(Math.max(margin,Math.min(width-margin,x)),y-h*.447-lift);
    c.rotate(angle);
    if(mirror<0)c.scale(-1,1);
    const row=Math.floor(style/6)+2*frame;
    c.drawImage(atlas,style%6*192,row*192,192,192,-w*.5,-h*.5,w,h);
  }else{
    powder(c,x,y-r,r);
    powder(c,x,y-2.53*r,.93*r);
  }
  c.restore();
}

function paintEffects(c,friends) {
  for(const q of friends.fireworks){
    const p=q.age/.65,travel=p*(2-p);
    const x=q.x+q.dx*travel,y=q.y+q.dy*travel;
    const color=['#ff3b30','#ffd642','#42e08a','#73d6ff'][q.color];
    c.save();c.globalAlpha=(1-p)*.28;disc(c,x,y,q.r+2,color);
    c.globalAlpha=1-p;disc(c,x,y,q.r,color);c.restore();
  }
  for(const s of friends.shots){
    const p=s.age/s.life;
    powder(c,s.x+(s.tx-s.x)*p,s.y+(s.ty-s.y)*p-4*s.arc*p*(1-p),s.r,p*6);
  }
  for(const q of friends.sparkles){
    const p=q.age/q.life;
    c.save();
    c.globalAlpha=Math.min(1,(1-p)*2.2);
    c.translate(q.x,q.y);
    const size=q.r*(.72+.38*Math.sin(p*PI));
    c.scale(size,size);
    c.rotate(q.heart?.26*Math.sin(p*6+q.angle):q.angle+p*2);
    c.fillStyle=q.heart?'#ff627d':'#ffd158';
    c.strokeStyle='#fff8df';c.lineWidth=.21;
    c.beginPath();
    if(q.heart){
      c.moveTo(0,.95);
      c.bezierCurveTo(-1.96,-.37,-.59,-1.54,0,-.65);
      c.bezierCurveTo(.59,-1.54,1.96,-.37,0,.95);
    }else{
      for(let i=0;i<8;i++){
        const a=i*PI/4, r=i%2?.32:1.13;
        c.lineTo(r*Math.cos(a),r*Math.sin(a));
      }
    }
    c.closePath(); c.stroke(); c.fill(); c.restore();
  }
}

export function paintSnowPlay(c,field,now,width,height) {
  c.save();c.globalAlpha=1;
  if(!atlas&&(field.ball||field.snowmen.length)){
    atlas=new Image();
    atlas.src=new URL('wardrobe-assets/snow-friends.webp',import.meta.url).href;
  }
  for(const m of field.friends.cast)figure(c,m,field,width);
  field.festival.paint(c);
  field.festival.paintPrizes(c);
  paintEffects(c,field.friends);
  const a=field.base,b=field.ball;
  if(a)powder(c,a.x,a.y,a.r,a.turn);
  if(!b){c.restore();return;}
  const progress=b.phase==='held'?Math.min(1,(now-b.down)/HOLD_MS):0;
  const snap=field.preview();
  if(snap)figure(c,snap,field,width,true);
  const r=b.r*(1+.07*progress);
  powder(c,b.x,b.y,r,b.turn);
  if(progress) {
    c.strokeStyle=snap?'#25976b':progress===1?'#ffa844':'#4c97d8';c.lineWidth=2;
    c.beginPath();c.arc(b.x,b.y,r+2,-Math.PI/2,-Math.PI/2+progress*Math.PI*2);c.stroke();
  }
  if(snap||b.phase==='ready'&&b.age>.62&&b.age<5.6&&field.target()===b) {
    const text=snap?'松手堆雪人':a?'长按拖到另一个球上':b.parked?'去旁边滚第二个球':'点一下放好，长按抛';
    const tiny=width<150;
    c.font=(tiny?'11':'12')+'px system-ui';
    const w=Math.min(width-2,c.measureText(text).width+16);
    const x=Math.max(w/2,Math.min(width-w/2,b.x));
    const y=Math.max(13,Math.min(height-13,b.y>r+39?b.y-r-21:b.y+r+21));
    c.fillStyle=snap?'#237b63':'rgba(39,53,76,.87)';
    c.beginPath();c.roundRect(x-w/2,y-11,w,22,11);c.fill();
    c.fillStyle='#fff';c.textAlign='center';c.fillText(text,x,y+4,w-8);
  }
  c.restore();
}
