const canvas=document.querySelector('canvas');
const ctx=canvas.getContext('2d');
const channel=new BroadcastChannel('maotao.desktop.snow');
const flakes=[];
const settled=[];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let bounds,roof=[],last=0,latest=0,running=false;
function reset(f, initial) {
  f.x=Math.random()*innerWidth;
  f.y=initial ? Math.random()*innerHeight : -8;
  f.r=.9+Math.random()**2*2.45;
  f.phase=Math.random()*6.28;
  f.speed=24+f.r*18;
}
function resize(){
  const dpr=Math.min(1.5,devicePixelRatio);
  canvas.width=Math.round(innerWidth*dpr);
  canvas.height=Math.round(innerHeight*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  flakes.length=0;
  const count=Math.min(380,Math.max(66,innerWidth*innerHeight/7300))*(reduced.matches ? .42:1);
  for(let i=0;i<count;i++){const f={};reset(f,true);flakes.push(f);}
}
resize();
addEventListener('resize',resize);
reduced.addEventListener('change',resize);
function draw(x,y,r,alpha){
  ctx.globalAlpha=alpha;
  ctx.beginPath();
  ctx.arc(x,y,r,0,Math.PI*2);
  ctx.fill();
}
function frame(now){
  if (now-latest>2600) {
    ctx.clearRect(0,0,innerWidth,innerHeight);
    settled.length=0;running=false;
    return;
  }
  requestAnimationFrame(frame);
  if(now-last<1000/(reduced.matches?15:36)-1)return;
  const dt=Math.min(.065,(now-last)/1000);
  last=now;
  const [x,y,w,h]=bounds;
  ctx.clearRect(0,0,innerWidth,innerHeight);
  ctx.fillStyle='#fcfdff';
  for(const f of flakes){
    const before=f.y;
    f.y+=f.speed*dt*(reduced.matches ? .52:1);
    f.x+=Math.sin(f.phase+now*.0009)*dt*14;
    if(f.x<0)f.x+=innerWidth;
    if(f.x>innerWidth)f.x-=innerWidth;
    const bin=Math.floor((f.x-x)/w*roof.length);
    if(roof[bin]!=null){
      const surface=y+roof[bin]*h;
      if(before+f.r<=surface && f.y+f.r>=surface && settled.length<40) {
        settled.push({bin,r:Math.max(1.7,f.r),start:now,life:3500+Math.random()*5100});
        reset(f,false);
        continue;
      }
    }
    if(f.y>innerHeight+5)reset(f,false);
    draw(f.x,f.y,f.r,.28+.18*f.r);
  }
  for(let i=settled.length-1;i>=0;i--){
    const s=settled[i];
    const life=(now-s.start)/s.life;
    if(roof[s.bin]==null || life>=1){settled.splice(i,1);continue;}
    const r=s.r*(1-life*life);
    const px=x+(s.bin+.5)*w/roof.length;
    const py=y+roof[s.bin]*h;
    ctx.fillStyle='#a1c7e2';
    draw(px,py+.4,r*1.18,.46*(1-life));
    ctx.fillStyle='#fff';
    draw(px,py-r*.24,r,.98);
    draw(px+r*.7,py,r*.6,.9);
  }
}
channel.onmessage=({data})=>{
  if(!Array.isArray(data?.bounds) || !Array.isArray(data.roof))return;
  ({bounds,roof}=data);
  latest=performance.now();
  if(!running){running=true;requestAnimationFrame(frame);}
};
