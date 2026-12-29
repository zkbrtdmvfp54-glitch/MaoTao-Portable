// A spherical shell of sparks, projected into the transparent screen layer.
// The stars slow in the air. Their hot trails cool and fall under gravity.
import {createShell,duration} from './FireworkPatterns.js';
const {cos,sin,PI,exp,min,max}=Math;
const tau=2*PI,clamp=x=>min(1,max(0,x));

const haloes=new Map();
function glow(c,x,y,r,color,alpha){
  if(alpha<.01||r<=0)return;
  let stamp=haloes.get(color);
  if(!stamp){
    stamp=document.createElement('canvas');stamp.width=stamp.height=72;
    const ctx=stamp.getContext('2d'),gradient=ctx.createRadialGradient(36,36,0,36,36,36);
    for(const [s,a] of [[0,'ff'],[.085,'cd'],[.24,'71'],[.49,'27'],[.74,'0b'],[1,'00']])gradient.addColorStop(s,color+a);
    ctx.fillStyle=gradient;ctx.fillRect(0,0,72,72);
    haloes.set(color,stamp);
  }
  c.globalAlpha=clamp(alpha);c.drawImage(stamp,x-r,y-r,r*2,r*2);
}

function segment(c,x,y,u,v,w,tint,alpha){
  if(alpha<.012)return;
  c.globalAlpha=clamp(alpha);c.lineWidth=w;c.strokeStyle=tint;
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
}
// Cubic Hermite interpolation. Using the actual velocity at each end
// keeps the long willow trails smooth through the apex, even at low FPS.
function trail(c,particle,start,end,w,tint,alpha){
  if(alpha<.012||end<=start)return;
  const {x,y,vx,vy,drift,fall,speed}=particle;
  const a=exp(-start*speed),b=exp(-end*speed),h=(end-start)/3;
  const x1=x+vx*(1-a)+drift*start,y1=y+vy*(1-a)+fall*start*start;
  const x2=x+vx*(1-b)+drift*end,y2=y+vy*(1-b)+fall*end*end;
  c.globalAlpha=clamp(alpha);c.lineWidth=w;c.strokeStyle=tint;
  c.beginPath();c.moveTo(x1,y1);
  c.bezierCurveTo(x1+h*(vx*speed*a+drift),y1+h*(vy*speed*a+2*fall*start),
    x2-h*(vx*speed*b+drift),y2-h*(vy*speed*b+2*fall*end),x2,y2);
  c.stroke();
}
function dot(c,x,y,r){
  c.beginPath();c.arc(x,y,r,0,tau);c.fill();
}

export function firework(){
  let pack;
  return (c,age,show,reduced,scale=1)=>{
    if(!pack||pack.id!==show.seed)pack=createShell(show);
    const {sparks,embers,flashes,scheme}=pack;
    const f=age/duration(reduced,show);
    if(f>=1)return;
    c.save();
    const zoom=reduced?.41:scale;
    c.scale(zoom,zoom);c.lineCap='round';
    // Faint rose smoke lives behind the sparks, with no opaque dark disc.
    if(!reduced){
      for(let j=0;j<7;j++){
        const a=j*2.399,recession=1-exp(-age*1.87);
        glow(c,cos(a)*recession*65-age*7,sin(a)*recession*47-age*16,51+recession*66,
          j%2?'#996278':'#b88677',.29*sin(PI*f)**.57);
      }
      glow(c,0,0,117,scheme[0],.44*exp(-age*4));
    }
    for(let index=0;index<sparks.length;index++){
      if(reduced&&index%4)continue;
      const {x:ox,y:oy,vx,vy,drift,fall,speed,tint,dust,life,delay,flicker,size,tail,plain}=sparks[index];
      const t=(reduced?f*duration(false,show):age)-delay;
      if(t<=0||t>life)continue;
      const p=t/life,fade=clamp((1-p)*2.61);
      const flick=.81+.19*sin(flicker+64*t);
      const flash=fade*(p<.493?1:flick);
      const amount=1-exp(-speed*t);
      const x=ox+vx*amount+drift*t,y=oy+vy*amount+fall*t*t;
      if(plain){
        glow(c,x,y,15*size,tint,flash);
        c.fillStyle=tint;c.globalAlpha=flash;dot(c,x,y,1.92*size);
        c.fillStyle='#fffce5';c.globalAlpha=flash*.88;dot(c,x,y,.875*size);
        continue;
      }
      const start=max(0,t-tail*.34),mid=max(0,t-tail*.678),w=size*(1.26-.47*p);
      // Taper the hot core and let dust slip out of its wake.
      const spark=sparks[index];
      trail(c,spark,max(0,t-tail),mid,.53*w,tint,.375*fade);
      trail(c,spark,mid,start,.847*w,tint,.64*fade);
      trail(c,spark,start,t,2.42*w,tint,.33*flash);
      trail(c,spark,start,t,.79*w,p<.32?'#fff6d9':tint,flash);
      if(!reduced){
        for(let j=0;j<dust.length;j++){
          const [a,b,offset,bright]=dust[j];
          const u=(j+offset)/dust.length,lag=tail*u,dt=t-lag;
          if(dt<0)continue;
          const step=1-exp(-speed*dt);
          const sx=ox+step*vx+drift*dt+a*(1+lag*9),sy=oy+step*vy+fall*dt*dt+b*(1+lag*7)+lag*lag*5;
          const light=.53+.47*sin(flicker+j*4.3+age*23);
          c.globalAlpha=(1-u*.8)*fade*light;
          c.fillStyle=j%3===0?'#fff5d6':tint;
          dot(c,sx,sy,size*(.32+.747*bright));
        }
      }
      glow(c,x,y,(11+4*flash)*size,tint,.945*flash);
      c.globalAlpha=flash;c.fillStyle=p<.68?'#fffde8':'#fff0b4';
      dot(c,x,y,(.76+.53*flash)*size);
      if(p>.35&&flick>.974){
        segment(c,x-2.76*w,y,x+2.76*w,y,.68,tint,.91*flash);
        segment(c,x,y-3.6*w,x,y+3.6*w,.79,'#fff6cf',.91*flash);
      }
    }
    if(!reduced){
      for(const flash of flashes){
        const dt=age-flash.t;
        if(dt<0||dt>.253)continue;
        glow(c,flash.x,flash.y,46,scheme[1],.948*exp(-dt*10));
        glow(c,flash.x,flash.y,21,'#fffde7',exp(-dt*17));
      }
      const warm=scheme[2];
      for(const e of embers){
        const t=age-e.a;
        if(t<=0||t>=e.life)continue;
        const q=t/e.life,m=1-exp(-t*5.1);
        const x=e.x+e.dx*m,y=e.y+e.dy*m+t*(19+52*t);
        const light=(1-q*q)*(.625+.355*sin(e.noise+54*t));
        segment(c,x,y,x-.185*e.dx*(1-m),y-.185*e.dy*(1-m)-1.66*m,1.04,warm,light);
        glow(c,x,y,6,warm,light*.796);
        c.globalAlpha=clamp(light);
        c.fillStyle='#fffcdd';dot(c,x,y,.816);
      }
      c.globalCompositeOperation='lighter';
      glow(c,0,0,89,'#ffbd69',.88*exp(-age*8));
      glow(c,0,0,41,'#fffbde',exp(-age*12));
    }
    c.restore();
  };
}

export function comet(c,a,t,u){
  const step=min(.0066,136/(36*(Math.abs(a.end.x-a.start.x)+Math.abs(a.end.y-a.start.y)+4*a.bend)));
  for(let i=36;i>0;i--){
    const lag=i*step;
    if(lag>u)continue;
    const dt=lag*(a.impact-a.launch),w=1-i/37;
    const x=(a.start.x-a.end.x)*lag;
    const y=(a.start.y-a.end.y)*lag+4*a.bend*lag*(1-2*u+lag);
    const dx=sin(i*13.73+t*7.12),dy=sin(i*27.1+t*8.2);
    glow(c,x,y,12*w+7,'#ffb763',w*.54);
    c.globalAlpha=w*.93;c.fillStyle=i%2?'#fff7d7':'#ffac5b';
    dot(c,x+dx*dt*109,y+dy*dt*108+dt*dt*39,.44+1.45*w);
  }
  c.globalAlpha=1;
}
