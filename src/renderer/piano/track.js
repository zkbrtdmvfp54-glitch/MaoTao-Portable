// The two hands keep their colours in both layouts. All positions are in
// stage coordinates. A note reaches the judgement rail at scoreTime=note.time.
const W=480,H=224,rail=198,topY=23;
const cool={key:'#66e9f9',light:'#e3fffb',face:'#45dbc9',shade:'#177f9e',deep:'#104e6a'};
const warm={key:'#ffc46c',light:'#fff9d7',face:'#ffbf51',shade:'#d96a34',deep:'#914436'};
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const tint=(lane,n)=>lane<n/2?cool:warm;
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=x=>Math.max(0,Math.min(1,x));
const project=t=>.55*t/(1-.45*t);
const edge=t=>mix(115,31,t);
// At the keybed the perspective rail and the orthographic 3D cabinet
// share both outer edges. Only the runway widens towards the player.
const trim=6;
export const pianoWidthRatio=staff=>(staff?446:W-2*(edge(0)-trim))/W;
export function laneAtX(u,count,staff=false,t=0){
  const x=u*W,margin=staff?17:edge(clamp(t));
  const border=staff?0:trim;
  if(x<margin-border||x>W-margin+border)return -1;
  return Math.min(count-1,Math.floor(count*clamp((x-margin)/(W-2*margin))));
}
export function pickLane(u,v,count,staff){
  const y=v*H;
  if(staff){
    if(laneAtX(u,count,true)<0||y<25||y>206)return -1;
    return y<(79+156)*.5?0:1;
  }
  if(y<topY||y>rail+11)return -1;
  return laneAtX(u,count,false,(y-topY)/(rail-topY));
}
const laneX=(lane,n,t)=>edge(t)+(W-2*edge(t))*lane/n;
const yAt=t=>mix(topY,rail,t);
const lineY=i=>i===0?79:156;
const sideRail=68;
function grad(c,x,y,u,v,...colors){
  const g=c.createLinearGradient(x,y,u,v);
  colors.forEach((s,j)=>g.addColorStop(j/(colors.length-1),s));
  return g;
}
function path(c,coords,fill,line,weight=1){
  c.beginPath();c.moveTo(...coords[0]);for(let i=1;i<coords.length;i++)c.lineTo(...coords[i]);
  if(fill){c.closePath();c.fillStyle=fill;c.fill();}
  if(line){c.lineWidth=weight;c.strokeStyle=line;c.stroke();}
}
function pill(c,x,y,w,h,r,fill,line,weight=1){
  c.beginPath();c.roundRect(x,y,w,h,r);
  if(fill){c.fillStyle=fill;c.fill();}
  if(line){c.lineWidth=weight;c.strokeStyle=line;c.stroke();}
}
function circle(c,x,y,r,fill,line,weight=1){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);
  if(fill){c.fillStyle=fill;c.fill();}
  if(line){c.lineWidth=weight;c.strokeStyle=line;c.stroke();}
}
function glint(c,x,y,size,tone) {
  c.save();c.translate(x,y);c.scale(size,size);
  c.fillStyle=tone;c.beginPath();c.moveTo(0,-1);
  c.bezierCurveTo(.18,-.22,.15,-.1,.82,0);c.bezierCurveTo(.15,.1,.18,.22,0,1);
  c.bezierCurveTo(-.18,.22,-.15,.1,-.82,0);c.bezierCurveTo(-.15,-.1,-.18,-.22,0,-1);
  c.fill();c.restore();
}
function paw(c,x,y,size,tone){
  c.save();c.translate(x,y);c.scale(size,size);
  circle(c,0,.33,.46,tone);
  for(let i=-1;i<2;i++)circle(c,.55*i,-.53+.23*i*i,.21,tone);
  c.restore();
}
function lanePath(i,n,a,b) {
  return [[laneX(i,n,a),yAt(a)],[laneX(i+1,n,a),yAt(a)],[laneX(i+1,n,b),yAt(b)],[laneX(i,n,b),yAt(b)]];
}
function runway(c,n) {
  // Lacquered, tapered body. Both cheeks are inlaid with the same gold as the piano.
  const left=edge(0), front=edge(1);
  c.save();
  c.shadowColor='#070f2999';c.shadowBlur=9;c.shadowOffsetY=5;
  path(c,[[left,topY-3],[W-left,topY-3],[W-front+6,rail+1],[W-front,rail+12],[front,rail+12],[front-6,rail+1]],'#151829','#281e28',3);
  c.restore();
  const field=grad(c,0,topY,0,rail,'#181b32','#282843','#24324c','#152438');
  path(c,[[left,topY],[W-left,topY],[W-front,rail],[front,rail]],field);
  for(let i=0;i<n;i++){
    const t=tint(i,n);
    path(c,lanePath(i,n,0,1),grad(c,0,topY,0,rail,t.key+'05',i%2?'#ffffff03':'#ffffff0d',t.key+'16'));
  }
  for(let i=1;i<n;i++){
    const x=laneX(i,n,0),y=laneX(i,n,1);
    path(c,[[x,topY],[y,rail]],null,grad(c,x,topY,y,rail,'#eace9a0b','#fffbea53',i===n/2?'#fff3cc9d':'#fff9ee50'),i===n/2?1.65:1.05);
  }
  for(let i=0;i<84;i++){
    const t=((i*1117)%853)/853,u=(i*257%911)/911;
    const x=laneX(u,1,t),y=yAt(t);
    if(i%11===2)glint(c,x,y,1.45+t*1.25,'#ffefa355');
    else circle(c,x,y,.41+t*.59,'#e0eeff44');
  }
  for(const side of [0,1]){
    const t=side?warm:cool;
    const xx=i=>laneX(side,1,i),s=side?1:-1;
    for(const [d,w,color] of [[4.1,3.7,'#403140'],[5.2,1.6,'#edba73'],[2,1.3,'#fff4ca'],[-.7,2,t.key]]){
      path(c,[[xx(0)+s*d,topY],[xx(1)+s*d,rail+1]],null,color,w);
    }
    for(let k=0;k<5;k++){
      const f=(k+.5)/5,x=xx(f)+s*3,y=yAt(f);
      circle(c,x,y,2.9,'#65452f','#f1ca8c');
      circle(c,x,y,1.4,'#fffdd9');
    }
  }
  pill(c,front-7,rail-2,W-2*front+14,13,5,'#574156','#181624',2);
  pill(c,front-7,rail-3,W-2*front+14,7,4,grad(c,front,0,W-front,0,cool.key,'#faffea',warm.key),'#fffadb',1.6);
  for(let i=0;i<n;i++){
    const x=laneX(i+.5,n,1),t=tint(i,n);
    c.save();c.shadowBlur=7;c.shadowColor=t.key;
    pill(c,x-13,rail-2.4,26,5,3,'#fffefa');c.restore();
  }
  for(const x of [front-5,W-front+5]){
    circle(c,x,rail+1,8,'#9a5d37','#ffdf96',2);
    glint(c,x,rail+1,6,'#fff7d1');
  }
}
function staff(c) {
  c.save();
  c.shadowColor='#080f2755';c.shadowBlur=7;c.shadowOffsetY=5;
  pill(c,19,25,442,181,22,grad(c,0,25,0,207,'#26233b','#1b2944','#2a2033'),'#171525',4);
  c.restore();
  pill(c,20,27,440,178,20,null,'#f6c27b',1.6);
  pill(c,24,31,432,170,17,null,'#ffdba035');
  for(const i of [0,1]){
    const y=lineY(i),t=tint(i,2);
    pill(c,34,y-33,411,66,12,grad(c,34,0,445,0,t.key+'44',t.key+'07'));
    for(let j=-2;j<=2;j++){
      path(c,[[42,y+11*j],[438,y+11*j]],null,t.light+(j===0?'8b':'43'),.94);
    }
    c.save();c.shadowBlur=8;c.shadowColor=t.key;
    circle(c,sideRail,y,23,'#131830',t.key,3);
    circle(c,sideRail,y,18,t.key+'30',t.light,1);
    paw(c,sideRail,y,10,t.key);c.restore();
    for(let j=0;j<3;j++)glint(c,420+9*j,y-26,2.8-j*.44,t.light);
  }
}
function capsule(c,x,y,w,h,t) {
  const r=Math.min(h*.47,9);
  c.save();c.translate(x,y);
  c.shadowBlur=9;c.shadowColor=t.key+'a8';
  pill(c,-w*.5,-h*.5+2,w,h,r,t.shade,t.deep,1);
  c.shadowBlur=0;
  pill(c,-w*.5,-h*.5,w,h,r,grad(c,0,-h*.5,0,h*.5,t.light,t.key,t.face),t.light,1.47);
  pill(c,-w*.5+3,-h*.5+1.8,w-6,h*.26,r,'#ffffff91');
  paw(c,0,.45,h*.415,t.deep+'d8');
  for(const side of [-1,1])circle(c,side*w*.348,1,h*.083,t.light);
  c.restore();
}
function pearl(c,x,y,r,t){
  const g=c.createRadialGradient(x-r*.26,y-r*.46,r*.1,x,y,r);
  g.addColorStop(0,t.light);g.addColorStop(.64,t.face);g.addColorStop(1,t.shade);
  circle(c,x,y,r,g,t.light,2);
  paw(c,x,y+.6,r*.70,t.deep+'c8');
  circle(c,x-r*.46,y-r*.53,r*.16,'#ffffffeb');
}
function impact(c,x,y,age,t,success){
  if(age<0||age>=.48)return;
  const p=age/.48;
  c.save();c.translate(x,y);
  c.globalAlpha=(1-p)**1.6;
  circle(c,0,0,10+p*29,t.key+'26',t.light,success?2.8:1.2);
  glint(c,0,0,(1-p)*(success?22:12),t.light);
  if(success&&!reduced.matches){
    for(let m=0;m<9;m++) {
      const angle=3.45+m*.31, distance=(m%3*16+35)*Math.sqrt(p);
      const dx=Math.cos(angle)*distance,dy=Math.sin(angle)*distance+p*p*12;
      if(m%2)glint(c,dx,dy,6.5*(1-p),t.light);
      else circle(c,dx,dy,2.8*(1-p),t.key);
    }
  }
  c.restore();
}

export function makeTrack(canvas){
  const layer=document.createElement('canvas');
  const ctx=canvas.getContext('2d'),base=layer.getContext('2d');
  let n=4, horizontal=false, dirty=true, flashes=[];
  const dimensions=new ResizeObserver(()=>{dirty=true;});
  dimensions.observe(canvas);
  function reset(count,across){
    n=count;
    horizontal=across;
    flashes=Array(n).fill(null);
    dirty=true;
  }
  function draw(round,time,now,preview=false){
    if(dirty){
      const res=Math.max(1.4,Math.min(canvas.clientWidth*devicePixelRatio/W,3));
      const width=Math.round(W*res),height=Math.round(H*res);
      canvas.width=layer.width=width;canvas.height=layer.height=height;
      ctx.setTransform(width/W,0,0,height/H,0,0);
      base.setTransform(width/W,0,0,height/H,0,0);
      if(horizontal)staff(base);else runway(base,n);
      dirty=false;
    }
    const c=ctx;
    c.clearRect(0,0,W,H);c.drawImage(layer,0,0,W,H);
    if(!horizontal){
      for(let i=0;i<=5;i++){
        const f=project(((time*.54+i/6)%1+1)%1);
        path(c,[[edge(f)+2,yAt(f)],[W-edge(f)-2,yAt(f)]],null,'#faf4ff19',1);
      }
    }
    for(let i=0;i<n;i++){
      const t=tint(i,n),hit=flashes[i];
      if(!hit||now-hit.at>480)continue;
      const age=(now-hit.at)/1000;
      if(!horizontal){
        c.save();c.globalAlpha=clamp(1-age*3.3);
        path(c,lanePath(i,n,.06,1),grad(c,0,topY,0,rail,t.key+'00',t.key+'45',t.light+'e6'));
        c.restore();
      }
    }
    const drawNote=(i,progress)=>{
      const t=tint(i,n);
      c.save();
      c.globalAlpha=clamp(progress*8)*clamp(1-(progress-1)*9);
      if(horizontal){
        const x=mix(430,sideRail,progress),y=lineY(i);
        pearl(c,x,y,15,t);
      }else{
        const f=project(progress);
        const x=laneX(i+.5,n,f),y=yAt(f);
        const w=(W-2*edge(f))/n;
        const a=Math.max(0,f-.16);
        path(c,[[laneX(i+.19,n,a),yAt(a)],[laneX(i+.81,n,a),yAt(a)],[x+w*.41,y],[x-w*.41,y]],
          grad(c,0,yAt(a),0,y,t.key+'00',t.key+'65'));
        capsule(c,x,y,Math.min(119,w*.82),10+11*f,t);
      }
      c.restore();
    };
    if(preview){
      const pattern=horizontal?[0,1,1,0,1,0]:n===2?[0,1,0,0,1]:n===6?[3,1,5,2,4,0]:[1,3,0,2,1];
      pattern.forEach((i,k)=>drawNote(i,.13+k*.81/(pattern.length-1)));
    } else {
      const travel=(horizontal?1.82:1.52)*round.speed;
      for(let j=round.cursor;j<round.chart.length;j++) {
        const item=round.chart[j],d=item.time-time;
        if(d>travel)break;
        if(item.grade)continue;
        drawNote(item.lane,1-d/travel);
      }
    }
    flashes.forEach((hit,i)=>{
      if(!hit||now-hit.at>=480)return;
      impact(c,horizontal?sideRail:laneX(i+.5,n,1),horizontal?lineY(i):rail,
        (now-hit.at)/1000,tint(i,n),hit.success);
    });
  }
  return {reset,draw,flash(lane,at,success){flashes[lane]={at,success};}};
}
