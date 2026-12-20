import {shotPoint} from './Cannon.js?v=221';

import {drawJelly} from './JellyPaw.js';
import {duration} from './FireworkPatterns.js';
import {comet,firework} from './Firework.js';
const {sin,PI}=Math,tau=PI*2;
const clamp=t=>Math.max(0,Math.min(1,t));

function flight(c,a,t,u,reduced){
  const sign=a.end.x>=a.start.x?1:-1;
  if(!reduced)comet(c,a,t,u);
  const squeeze=reduced?1:1+.34*Math.exp(-u*5.6)*Math.cos(u*20.2)+.064*sin(17*u)-.18*u**9;
  const turn=reduced?0:sign*(.21*sin(u*7)-.075);
  const emerge=reduced?1:.35+.65*clamp(u*8);
  drawJelly(c,0,0,t,turn,squeeze,emerge*(.837+.247*sin(PI*u)));
}
function sight(c,x,y,age,file){
  c.save();c.translate(x,y);
  c.lineCap='round';
  const radius=(file?35:24)+1.8*sin(age*9);
  for(const [weight,tint] of [[4.6,'#713856b0'],[2.9,'#fff4d7']]){
    c.strokeStyle=tint;c.lineWidth=weight;
    for(let j=0;j<4;j++){
      c.beginPath();c.arc(0,0,radius,-.43,.43);c.stroke();
      c.beginPath();c.moveTo(radius-5,0);c.lineTo(radius+5,0);c.stroke();c.rotate(PI/2);
    }
  }
  if(!file){c.beginPath();c.arc(0,0,2.8,0,tau);c.fillStyle='#ee8492';c.fill()}
  c.restore();
}
function badge(c,name){
  c.save();c.translate(0,-1);
  c.fillStyle='#fffdf1';c.strokeStyle='#715063';c.lineWidth=1.55;c.lineJoin='round';
  c.beginPath();c.moveTo(-14,-19);c.lineTo(4,-19);c.lineTo(14,-9);
  c.lineTo(14,19);c.lineTo(-14,19);c.closePath();c.fill();c.stroke();
  c.beginPath();c.moveTo(4,-19);c.lineTo(4,-9);c.lineTo(14,-9);
  c.stroke();drawJelly(c,0,4,0,-.18,1,.355);
  c.textAlign='center';c.font='bold 12px "Microsoft YaHei",sans-serif';
  const chars=Array.from(name);
  while(chars.length>6&&c.measureText(chars.join('')).width>133)chars.splice(4,2,'…');
  const label=chars.join(''),r=c.measureText(label).width*.5+9;
  c.fillStyle='#432f4be6';c.beginPath();c.roundRect(-r,32,r*2,21,11);c.fill();
  c.fillStyle='#fffdf1';c.fillText(label,0,47);
  c.restore();
}

// Keep the transparent surfaces small even on a 4K monitor. No desktop
// screenshots, pointer interception, or full-screen buffers are needed.
export function cannonCanvas(host){
  function surface(size,cls){
    const el=document.createElement('canvas');
    el.setAttribute('aria-hidden','true');el.className='cannon-fx '+cls;
    el.style.cssText='display:none;position:absolute;inset:auto;margin:0;pointer-events:none;z-index:17;filter:none';
    const c=el.getContext('2d');host.appendChild(el);
    return {
      at(x,y,scale){
        const s=Math.max(.14,scale),px=Math.min(1120,Math.ceil(size*s*(window.devicePixelRatio||1)));
        if(el.width!==px){el.width=el.height=px}
        el.style.width=el.style.height=size*s+'px';
        el.style.left=x-s*size/2+'px';el.style.top=y-s*size/2+'px';el.style.display='block';
        c.setTransform(px/size,0,0,px/size,px/2,px/2);
        c.clearRect(-size/2,-size/2,size,size);
        return c;
      },
      hide(){el.style.display='none'},
      destroy(){el.remove()}
    };
  }
  const target=surface(182,'cannon-sight'),layers=new Map();
  function paint({x=0,y=0,scale=1,frame}){
    const {age,shot:a,aim,reduced}=frame;
    const to=aim||a?.end;
    if(to&&(aim||a?.file&&age<a.impact)){
      const c=target.at(x+to.x*scale,y+to.y*scale,scale);
      if(a?.proxy)badge(c,a.name);
      sight(c,0,0,reduced?0:age,!!a?.file);
    }else target.hide();
    // A burst may keep sparkling as another paw leaves the barrel. Keep
    // its particle cache and backing surface until that particular shot ends.
    const shots=frame.trails||[];
    const visible=new Set();
    for(const shot of a?[...shots,a]:shots){
      if(!shot.start||age<shot.launch||age>shot.impact+duration(reduced,shot.show))continue;
      const key=shot.seq??shot.show.seed;
      visible.add(key);
      if(!layers.has(key))layers.set(key,{orb:surface(482,'cannon-orb'),burst:firework()});
      draw(layers.get(key),shot,x,y,scale,age,reduced);
    }
    for(const [key,layer] of layers){
      if(visible.has(key))continue;
      layer.orb.destroy();layers.delete(key);
    }
  }
  function draw({orb,burst},a,x,y,scale,age,reduced){
    const u=clamp((age-a.launch)/(a.impact-a.launch)),p=shotPoint(a,u);
    // Enlarge the backing surface too. Scaling only the paths clips falling sparks.
    const flying=age<a.impact;
    // Shift the buffer down, then undo that offset in the drawing transform.
    // This leaves 273 units below the hit and 209 above, at the same resolution.
    const unit=scale*(flying?1:a.zoom);
    const shift=flying?0:32;
    const c=orb.at(x+p.x*scale,y+p.y*scale+shift*unit,unit);
    if(flying)flight(c,a,age,u,reduced);
    else {
      c.translate(0,-shift);
      burst(c,age-a.impact,a.show,reduced);
    }
  }
  function hide(){
    for(const {orb} of layers.values())orb.destroy();
    layers.clear();target.hide();
  }
  return {paint,hide,destroy(){hide();target.destroy()}};
}
