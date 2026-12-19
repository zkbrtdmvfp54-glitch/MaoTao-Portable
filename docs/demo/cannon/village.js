// Paint the distant town once per size. Leave the broad middle of the sky
// unlit so the trails of even the palest fireworks remain visible.
export function paintVillage(canvas,w,h,ground,scale){
  const dpr=Math.min(2,devicePixelRatio||1);
  canvas.width=Math.round(w*dpr);
  canvas.height=Math.round(h*dpr);
  const c=canvas.getContext('2d');
  c.scale(dpr,dpr);
  let seed=7371;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  function disc(x,y,r,color){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill();
  }
  function star(x,y,r){
    c.beginPath();c.moveTo(x,y-r);
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2;
      c.quadraticCurveTo(x,y,x+r*Math.cos(a),y+r*Math.sin(a));
    }
    c.fillStyle='#fff1bd';c.fill();
  }
  for(let i=0;i<w*h/3200;i++){
    const x=random()*w,y=random()*ground;
    c.globalAlpha=.3+.6*random();
    if(i%23===0)star(x,y,(2+random()*2.5)*Math.min(1,scale));
    else disc(x,y,.35+random()*.75,i%4===0?'#ffe7b0':'#ddd9ff');
  }
  c.globalAlpha=1;
  const radius=Math.min(h,w)*.04, mx=w*.12,my=h*.15;
  const glow=c.createRadialGradient(mx,my,0,mx,my,radius*3.5);
  glow.addColorStop(0,'#ffdb9850');glow.addColorStop(1,'#ffdb9800');
  disc(mx,my,radius*3.5,glow);
  c.save();c.translate(mx,my);c.rotate(-.72);c.scale(radius,radius);
  c.fillStyle='#ffecb5';c.beginPath();
  const a=Math.acos(.4),b=Math.acos(-.14/.94);
  c.arc(0,0,1,a,Math.PI*2-a);
  c.arc(.54,0,.94,-b,b,true);c.fill();c.restore();
  const u=Math.min(w/420,h/440,1.3);
  function ridge(y,bump,shade){
    c.beginPath();c.moveTo(0,h);c.lineTo(0,y);
    c.bezierCurveTo(w*.16,y-bump,w*.31,y+bump,w*.58,y+bump*.47);
    c.bezierCurveTo(w*.72,y+bump*.26,w*.84,y-bump,w,y-bump*.45);
    c.lineTo(w,h);c.closePath();c.fillStyle=shade;c.fill();
  }
  ridge(ground-52*u,49*u,'#474470');
  ridge(ground-26*u,30*u,'#33355a');
  for(let x=-14*u;x<w;){
    const width=(12+random()*24)*u;
    const top=ground-(random()*22+17)*u;
    c.fillStyle=random()>.48?'#2a2b50':'#282846';
    c.beginPath();c.moveTo(x,ground+u*7);c.lineTo(x,top);
    c.lineTo(x+width*.47,top-width*.34);c.lineTo(x+width,top);
    c.lineTo(x+width,ground+7*u);c.fill();
    c.fillStyle='#ffc783';
    for(let j=x+3*u;j<x+width-3*u;j+=6*u){
      if(random()<.62)c.fillRect(j,top+3*u,2.5*u,3.5*u);
      if(random()<.3)c.fillRect(j,top+10*u,2.5*u,3.5*u);
    }
    x+=width+u*random()*6;
  }
  const pavement=c.createLinearGradient(0,ground-20*u,0,h);
  pavement.addColorStop(0,'#4d4369');pavement.addColorStop(.25,'#31294e');pavement.addColorStop(1,'#191930');
  c.fillStyle=pavement;c.beginPath();c.moveTo(0,ground+2*u);
  c.quadraticCurveTo(w*.5,ground-53*u,w,ground+2*u);c.lineTo(w,h);c.lineTo(0,h);c.fill();
  c.save();c.translate(w*.5,ground-5*scale);c.scale(1,.127);
  const shade=c.createRadialGradient(0,0,0,0,0,149*scale);
  shade.addColorStop(0,'#100d29bb');shade.addColorStop(1,'#21183500');
  disc(0,0,149*scale,shade);c.restore();
}
