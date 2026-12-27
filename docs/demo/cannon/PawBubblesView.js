import {RADIUS,ROW,WIDTH,ORIGIN,LIMIT,along} from './PawBubbles.js?v=230';

const tau=Math.PI*2;
const colors=[
  ['#ffb1b4','#ff637d','#c22b62','#ffe2dc'],
  ['#a3f7fc','#41b8fc','#3662c4','#f2ffff'],
  ['#fff493','#ffbd3b','#e47720','#fffcdc'],
  ['#b6ffc7','#4ddda4','#148e84','#ebffdb'],
  ['#f2cbff','#b580f5','#663db9','#fff2ff'],
  ['#ffffff','#fff2e0','#978987','#ab7170']
];

function disk(c,x,y,r,fill){
  c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=fill;c.fill();
}
function art(w,h,draw){
  const el=document.createElement('canvas');
  el.width=w;el.height=h;
  const c=el.getContext('2d');
  draw(c);return el;
}
function sparkle(c,x,y,w,fill){
  c.beginPath();
  c.moveTo(x,y-w);
  for(let i=0;i<4;i++){
    const a=tau*i/4;
    c.quadraticCurveTo(x,y,x+w*Math.cos(a),y+w*Math.sin(a));
  }
  c.fillStyle=fill;c.fill();
}
function symbol(c,i,tint){
  c.save();c.translate(0,5);c.fillStyle=tint;
  if(i===0){
    c.beginPath();c.moveTo(0,23);
    c.bezierCurveTo(-55,-5,-16,-37,0,-16);
    c.bezierCurveTo(16,-37,55,-5,0,23);c.fill();
  }else if(i===1){
    sparkle(c,0,0,31,tint);sparkle(c,17,-15,10,tint);
  }else if(i===2){
    for(const k of [-1,0,1])disk(c,k*16,Math.abs(k)*7-16,7,tint);
    c.beginPath();c.moveTo(-16,9);c.bezierCurveTo(-4,-11,4,-11,16,9);
    c.bezierCurveTo(23,28,9,19,0,19);c.bezierCurveTo(-9,19,-23,28,-16,9);c.fill();
  }else if(i===4){
    c.beginPath();c.moveTo(-4,-23);c.bezierCurveTo(-41,-16,-22,34,12,21);
    c.quadraticCurveTo(21,18,23,6);c.bezierCurveTo(0,16,-14,-2,-4,-23);c.fill();
    sparkle(c,13,-11,14,tint);
  }else if(i===5){
    c.beginPath();c.moveTo(0,-29);c.lineTo(21,0);c.lineTo(0,28);c.lineTo(-21,0);c.closePath();
    c.strokeStyle=tint;c.lineWidth=9;c.stroke();disk(c,0,0,5,tint);
  }else{
    for(let j=0;j<5;j++)disk(c,14*Math.sin(j*tau/5),-14*Math.cos(j*tau/5),11.6,tint);
    disk(c,0,0,7,'#42b990');
  }
  c.restore();
}
// Bake each candy once. Its white crest, reflected base and inset print stay
// crisp at high DPI while the playfield uses simple image blits.
const candies=colors.map(([light,main,shadow,cream],i)=>art(128,128,c=>{
  c.translate(64,64);
  disk(c,0,2,62,'#0d324898');
  disk(c,0,0,60,shadow);
  const glaze=c.createRadialGradient(-16,-21,1,0,-4,57);
  [light,main,main,shadow].forEach((v,j)=>glaze.addColorStop([0,.47,.715,1][j],v));
  disk(c,0,-2,57,glaze);
  c.lineWidth=4;c.strokeStyle=light;c.stroke();
  c.lineWidth=6;c.lineCap='round';c.strokeStyle=cream;c.globalAlpha=.61;
  c.beginPath();c.arc(0,0,48,.304,1.83);c.stroke();c.globalAlpha=1;
  c.save();c.translate(0,3);c.globalAlpha=.62;symbol(c,i,shadow);c.restore();
  symbol(c,i,cream);
  c.fillStyle='#ffffffe8';c.beginPath();c.ellipse(-27,-32,16,7,-.59,0,tau);c.fill();
  disk(c,-5,-43,5.1,'white');disk(c,37,16,3.6,cream);
}));
const glass=art(900,1122,c=>{
  c.scale(3,3);
  const g=c.createLinearGradient(18,0,72,374);
  g.addColorStop(0,'#132d49');g.addColorStop(.5,'#204965');g.addColorStop(1,'#31767b');
  c.fillStyle=g;c.fillRect(0,0,WIDTH,374);
  for(let i=0;i<72;i++){
    const x=i*170.89%WIDTH,y=i*43.53%374;
    if(i%7)disk(c,x,y,.34+(i%4)*.24,'#cef8ee47');
    else sparkle(c,x,y,3+i%4,'#c4faf886');
  }
  for(let i=0;i<5;i++){
    c.lineWidth=.52;c.strokeStyle='#fff7ac25';c.beginPath();
    c.arc(i*77,360,97-i*13,0,tau);c.stroke();
  }
  c.fillStyle='#13394860';c.fillRect(0,LIMIT,WIDTH,374-LIMIT);
  c.fillStyle='#fffbde85';c.fillRect(15,2,270,1.2);
});
export function nextBall(reserve,index){
  const c=reserve.getContext('2d');
  c.clearRect(0,0,88,88);c.drawImage(candies[index],10,10,68,68);
}
function launcher(c,angle,recoil){
  c.save();c.translate(ORIGIN.x,ORIGIN.y);
  disk(c,0,3,29,'#0c2e46');disk(c,0,0,29,'#eda256');disk(c,0,-1,26,'#ffeab5');disk(c,0,-1,22,'#af573d');
  c.rotate(angle);c.translate(0,6*recoil);
  const brass=c.createLinearGradient(-18,0,18,0);
  for(const [t,col] of [[0,'#b65b37'],[.2,'#ffbc58'],[.36,'#ffeb9a'],[.6,'#fda54c'],[1,'#d57539']])brass.addColorStop(t,col);
  for(const [r,y,h,fill] of [[16,-34,30,'#8a473e'],[14,-32,30,'#ed8566'],[18,-38,9,brass]]){
    c.beginPath();c.roundRect(-r,y,r*2,h,3);c.fillStyle=fill;c.fill();
  }
  disk(c,0,0,22,'#ffda91');disk(c,0,0,19,'#784544');c.restore();
}
function ball(c,color,x,y,r=RADIUS){
  c.drawImage(candies[color],x-r,y-r,2*r,2*r);
}
const crystal=art(96,96,c=>{
 c.translate(48,48);c.beginPath();
 for(let i=0;i<6;i++)c.lineTo(44*Math.sin(i*tau/6),44*Math.cos(i*tau/6));
 c.closePath();c.fillStyle='#b8f6ff42';c.fill();c.lineJoin='round';
 c.strokeStyle='#07739e';c.lineWidth=8;c.stroke();
 c.strokeStyle='#b8f4ff';c.lineWidth=6;c.stroke();
 c.strokeStyle='#ffffffec';c.lineWidth=4;
 c.beginPath();c.moveTo(-38,-20);c.lineTo(0,-44);c.lineTo(14,-36);c.stroke();
 c.beginPath();c.moveTo(-37,-14);c.lineTo(-10,-35);c.lineTo(3,-32);c.lineTo(-36,4);c.fillStyle='#ffffffbf';c.fill();
 sparkle(c,32,20,10,'#fff');
});
const gem=art(80,80,c=>{
 c.translate(40,40);c.beginPath();
 for(let j=0;j<10;j++){
   const r=j%2?18:34;c.lineTo(r*Math.sin(j*tau/10),-r*Math.cos(j*tau/10));
 }
 c.closePath();c.lineJoin='round';c.strokeStyle='#a65216';c.lineWidth=10;c.stroke();
 c.fillStyle='#ffcd23';c.fill();c.strokeStyle='#fffbd7';c.lineWidth=5;c.stroke();
 sparkle(c,-8,-6,10,'white');
});
const core=art(80,80,c=>{
 c.translate(40,40);c.beginPath();
 c.moveTo(0,-33);c.bezierCurveTo(37,-9,33,30,0,33);
 c.bezierCurveTo(-30,32,-35,-2,-17,-8);c.quadraticCurveTo(-19,13,-11,-4);c.quadraticCurveTo(-2,-25,0,-33);
 c.lineWidth=8;c.strokeStyle='#702941';c.stroke();c.fillStyle='#ff6c31';c.fill();
 c.lineWidth=4;c.strokeStyle='#ffffef';c.stroke();sparkle(c,3,8,18,'#ffef6b');
});
function charm(c,x,y,size,sprite){c.drawImage(sprite,x-size,y-size,size*2,size*2)}
export function paintBoard(canvas){
  const c=canvas.getContext('2d',{alpha:false});
  const fx=[];
  let slide=0,kick=0,bump;
  function effects(event,plan,now,reduced){
    if(reduced)return;
    if(event.pushed)slide=now;
    for(const p of event.cracked)fx.push({...p,start:now,type:3});
    for(const p of event.flashed)fx.push({...p,start:now,type:4});
    if(!event.popped.length)bump={when:now,id:plan.cell+(event.pushed?10:0)};
    for(const {x,y,color} of event.popped){
      fx.push({x,y,color,start:now,type:0});
      for(let i=0;i<4;i++){
        const a=tau*(i+.147)/4+x*.007;
        fx.push({x,y,color,start:now,type:1,vx:Math.sin(a)*30,vy:Math.cos(a)*28});
      }
    }
    for(const p of event.fallen)fx.push({...p,start:now,type:2,vx:(p.x-150)*.23});
  }
  function draw(board,aim,flight,now,reduced){
    c.setTransform(canvas.width/WIDTH,0,0,canvas.height/374,0,0);
    c.drawImage(glass,0,0,WIDTH,374);
    if(board.stage){
      c.fillStyle=board.stage.tone+'12';c.fillRect(0,0,WIDTH,374);
      for(let i=0;i<11;i++){
        const x=15+(i*67)%276,y=216+(i*17)%84;
        sparkle(c,x,y,2.5+(reduced?0:1.1*Math.sin(i+now/523)),board.stage.tone+'66');
      }
    }
    const risk=[...board.grid.keys()].some(id=>board.pos(id).y>LIMIT-ROW*2.5);
    c.save();c.setLineDash([4,5]);c.lineWidth=risk?1.75:1.3;
    c.strokeStyle=risk?'#ff8d85':'#c0f7e390';
    c.beginPath();c.moveTo(1,LIMIT);c.lineTo(WIDTH-1,LIMIT);c.stroke();c.restore();
    const push=slide?Math.max(0,1-(now-slide)/246)**2*ROW:0;
    for(const [id,color] of board.grid){
      const p=board.pos(id);
      const hit=bump?.id===id?Math.max(0,1-(now-bump.when)/215):0;
      const y=p.y-push;
      ball(c,color,p.x,y,RADIUS*(1+.22*hit*Math.sin(hit*tau)));
      if(board.ice.has(id))charm(c,p.x,y,16,crystal);
      if(board.stars.has(id))charm(c,p.x,y,11,gem);
      if(board.flares.has(id))charm(c,p.x,y,10.5,core);
    }
    const plan=flight?.plan||aim;
    let angle=0;
    if(plan){
      const dir=plan.line[1];
      angle=Math.atan2(dir.x-ORIGIN.x,ORIGIN.y-dir.y);
      if(!flight){
        for(let d=45+(reduced?0:now*.019%13);d<plan.total-13;d+=13){
          const pt=along(plan,d);disk(c,pt.x,pt.y,2.05,colors[plan.color][0]);
        }
        const pos=plan.line.at(-1);
        c.save();c.globalAlpha=.48;ball(c,plan.color,pos.x,pos.y);c.restore();
        c.strokeStyle='#fffbed';c.lineWidth=1.6;
        c.beginPath();c.arc(pos.x,pos.y,RADIUS-1,0,tau);c.stroke();
      }
    }
    launcher(c,angle,!reduced&&kick?Math.max(0,1-(now-kick)/180):0);
    if(flight){
      if(!reduced){
        for(let j=4;j>0;j--){
          const pt=along(plan,Math.max(0,flight.d-7*j));
          disk(c,pt.x,pt.y,10-j*1.7,colors[plan.color][0]+'57');
        }
      }
      const pt=along(plan,flight.d);
      ball(c,plan.color,pt.x,pt.y);
    }else if(!board.result)ball(c,board.current,ORIGIN.x,ORIGIN.y,17);
    for(let j=fx.length-1;j>=0;j--){
      const e=fx[j],v=(now-e.start)/(e.type===2?600:342);
      if(v>=1){fx.splice(j,1);continue}
      c.globalAlpha=1-v*v;
      if(e.type===2)ball(c,e.color,e.x+e.vx*v,e.y-75*v+452*v*v,15-6*v);
      else if(e.type===3||e.type===4){
        c.beginPath();c.arc(e.x,e.y,11+(e.type===3?16:41)*v,0,tau);
        c.strokeStyle=e.type===3?'#b5faff':'#ffae5a';c.lineWidth=5*(1-v);c.stroke();
        for(let k=0;k<6;k++)sparkle(c,e.x+28*v*Math.sin(k*tau/6),e.y+28*v*Math.cos(k*tau/6),4*(1-v),'#fffbd8');
      }
      else if(e.type===1)sparkle(c,e.x+e.vx*v,e.y+e.vy*v+14*v*v,5*(1-v),colors[e.color][0]);
      else{
        c.beginPath();c.arc(e.x,e.y,12+16*v,0,tau);
        c.strokeStyle=colors[e.color][0];c.lineWidth=3.2*(1-v);c.stroke();
      }
      c.globalAlpha=1;
    }
  }
  return {draw,effects,launch(now){kick=now},reset(){fx.length=0;slide=kick=0;bump=null}};
}
