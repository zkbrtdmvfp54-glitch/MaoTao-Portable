import { HOLD_MS } from './snow-field.js';

// Draw in field coordinates for both the 124/340-unit scene and the monitor.
// A paused ball has no DOM element and the snowman is always click-through.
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
function figure(c,m,reduced,ghost=false) {
  if(!atlas) {
    atlas=new Image();
    atlas.src=new URL('wardrobe-assets/snow-friends.webp',import.meta.url).href;
  }
  const {x,r}=m;
  const y=m.y??m.top,t=m.age||0;
  const style=m.style??0;
  const blink=!reduced&&!ghost&&((t+style*.57)%4.67>4.47||t<.24);
  const spring=reduced||ghost?0:Math.sin(t*15)*Math.exp(-t*5)*.12;
  const w=r*4.2*(1-spring),h=r*4.2*(1+spring);
  c.save();
  c.globalAlpha=ghost?.5:1;
  disc(c,x,y-1,r*1.04,'#5f8bb91f',.111*r);
  if(atlas.naturalWidth) {
    const row=Math.floor(style/6)+(blink?2:0);
    c.drawImage(atlas,style%6*192,row*192,192,192,x-w*.5,y-h*.947,w,h);
  } else {
    powder(c,x,y-r,r);
    powder(c,x,y-2.53*r,.93*r);
  }
  c.restore();
}

export function paintSnowPlay(c,field,now,width,height) {
  c.save();c.globalAlpha=1;
  for(const m of field.snowmen)figure(c,m,field.reduced);
  const a=field.base,b=field.ball;
  if(a)powder(c,a.x,a.y,a.r,a.turn);
  if(!b){c.restore();return;}
  const progress=b.phase==='held'?Math.min(1,(now-b.down)/HOLD_MS):0;
  const snap=field.preview();
  if(snap)figure(c,snap,true,true);
  const r=b.r*(1+.07*progress);
  powder(c,b.x,b.y,r,b.turn);
  if(progress) {
    c.strokeStyle=snap?'#25976b':progress===1?'#ffa844':'#4c97d8';c.lineWidth=2;
    c.beginPath();c.arc(b.x,b.y,r+2,-Math.PI/2,-Math.PI/2+progress*Math.PI*2);c.stroke();
  }
  if(snap||b.phase==='ready'&&b.age>.62&&b.age<5.6) {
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
