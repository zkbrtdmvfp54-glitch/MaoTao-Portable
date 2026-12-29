// The wand cursor is painted independently of the WebGL hit mask. A small
// transparent canvas follows the handle, even on high-DPI desktop overlays.
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
export function drawFeather(g,dx,dy,beat=0,catchAge=-1){
  const line=(d,stroke,width=1,fill='')=>{
    const path=new Path2D(d);
    if(fill){g.fillStyle=fill;g.fill(path)}
    if(stroke){g.lineWidth=width;g.strokeStyle=stroke;g.stroke(path)}
  };
  const dot=(x,y,r,color)=>{
    g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
  };
  g.lineCap=g.lineJoin='round';
  // Belt slack follows the separation of the ferrule and the brass bell.
  const length=Math.hypot(dx,dy),slack=Math.max(0,46-length);
  const h=dx*.54-4-slack*.3, k=dy*.5+slack*.6;
  const cord='M0 0 Q'+h+' '+k+' '+dx+' '+dy;
  line(cord,'#fffff0',2.45);line(cord,'#62413c',1.12);
  g.save();
  g.rotate(-.67+clamp(dx*.006,-.21,.21));
  line('M0 4L0 29','#fff7e7',9);
  line('M0 4L0 29','#6e3742',7);
  line('M0 4L0 29','#ee7058',4.8);
  line('M-1.4 11L-1.4 24','#ffaf79',1.35);
  line('M0 7L0 23','#dd5143',1.45);
  for(const y of [5,25,29]){
    line('M-2.7 '+y+'h5.4','#713844',3.7);
    line('M-2.4 '+y+'h4.8','#ffd778',2.23);
  }
  dot(0,0,5.3,'#fff9ed');dot(0,0,4.2,'#613841');dot(0,0,2.84,'#ffd568');dot(-.6,-.9,1.2,'#fff4cb');
  g.restore();
  g.save();g.translate(dx,dy);
  // A short glint at the bell marks actual contact. Keep it on the
  // feather layer so it follows the claw even outside the pet window.
  if(catchAge>=0&&catchAge<.38){
    const t=catchAge/.38;
    g.save();
    g.globalAlpha=Math.sin(Math.PI*t)**.55;
    for(const side of [-1,1]){
      g.save();g.translate(side*(12+t*7),side*6-4*t);
      const k=(1.05-.49*t)*(side<0?1:.77);
      g.scale(k,k);
      line('M0 -7Q1 -1 5 0Q1 1 0 7Q-1 1 -5 0Q-1 -1 0 -7Z','#fffdf5',1.65,'#ffbe38');
      g.restore();
    }
    g.restore();
  }
  g.rotate(Math.atan2(-dx,dy)+.11*Math.sin(beat*5));
  const plume=(angle,size,dark,light,tint)=>{
    g.save();g.rotate(angle);g.scale(size,size);
    const edge='M0 0C-7 2 -9 10 -5 15L-1 17L-4 17Q-3 21 4 25Q3 18 6 14L3 13L7 12Q9 3 0 0Z';
    line(edge,'#fff7e7',3.08,'#fff7e7');line(edge,dark,1.65,light);
    line('M-.5 1Q-5 6 -.8 14Q-.5 17 3 21Q1 16 2 8Q3 5 -.5 1Z',null,0,tint);
    line('M0 2 Q-2 14 3.6 23','#fff5da',1.15);
    line('M-4.6 8L-1.3 10 M2.8 6 L-.2 8.4','#fff5da',.9);
    g.restore();
  };
  plume(.76,.84,'#34566b','#4bcabe','#a0fff1');
  plume(-.6,.77,'#664879','#9e85ef','#f2bdff');
  plume(.08,1,'#9d3f47','#ff646c','#ffbc73');
  line('M-3 2Q-17 -6 -11 -9Q-5 -11 0 -1Q6 -11 11 -8Q13 -1 3 2Z','#743d47',1.12,'#f75765');
  dot(0,0,6.1,'#6f403d');dot(0,-.35,5,'#ffa127');dot(.1,-1.4,3.9,'#ffe378');
  dot(-1.6,-2.5,1.55,'#fffbea');dot(1.2,1.7,1.22,'#6d3b4c');
  line('M1.2 1.7L2 4.5','#693847',1.1);
  g.restore();
}

export function wandCanvas(host){
  const cv=document.createElement('canvas');
  cv.setAttribute('aria-hidden','true');
  cv.className='maotao-wand';
  cv.style.cssText='position:absolute;pointer-events:none;filter:none;inset:auto;z-index:21;display:none';
  host.appendChild(cv);
  const g=cv.getContext('2d');
  function paint({x,y,dx,dy,beat,scale=1,catchAge}){
    if(![x,y,dx,dy,beat,scale].every(Number.isFinite)||!g)return;
    const edge=clamp(scale, .25,3.5)*154;
    const px=Math.round(edge*Math.min(2,devicePixelRatio||1));
    if(cv.width!==px){cv.width=cv.height=px;cv.style.width=cv.style.height=edge+'px'}
    cv.style.left=(x-edge*.5)+'px';cv.style.top=(y-edge*.5)+'px';
    cv.style.display='block';
    g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,px,px);
    g.setTransform(px/154,0,0,px/154,px*.5,px*.5);
    drawFeather(g,dx,dy,beat,catchAge);
  }
  return {paint,hide(){cv.style.display='none'},destroy(){cv.remove()}};
}

// Fallback for the first frame, platforms without the display layer, and web
// previews. The bob stays visible along the edge when only local play is available.
export function wandView(stage,screen,state,onClose){
  const strip=document.getElementById('wand-strip');
  const label=strip.querySelector('strong'),count=strip.querySelector('output');
  const stamina=strip.querySelector('.wand-stamina'),anger=strip.querySelector('.wand-anger');
  strip.querySelector('button').onclick=onClose;
  const local=wandCanvas(stage);
  strip.hidden=false;
  let event=0,lastLabel='',lastAmount=-1;
  function update(session){
    const {handle:h,lure:q,age}=session;
    const toy={x:h.x,y:h.y,dx:q.x-h.x,dy:q.y-h.y,beat:session.reduced?0:age};
    if(!session.reduced && session.result==='catch')toy.catchAge=age-session.caughtAt;
    session.path.screen(toy);
    if(screen?.wand(toy))local.hide();
    else{
      const scale=stage.clientWidth/420;
      local.paint({...toy,scale,x:clamp(h.x,38,382)*scale,y:clamp(h.y,34,267)*stage.clientHeight/340});
    }
    const {work,x,y}=session.path;
    // A docked pet can start with the bottom of its expanded stage
    // off-screen. Keep the controls reachable before its first pursuit.
    const left=work?clamp(work[0]-x+99,99,321):99;
    const right=work?clamp(work[2]-x-99,left,321):321;
    session.hudX=clamp(session.chest.x,left,right);
    const top=work?clamp(work[1]-y+5,4,276):4;
    session.hudY=work && work[3]-y<317
      ? (top<34?top:clamp(work[3]-y-57,top,261)) : 261;
    strip.style.left=session.hudX/4.2+'%';
    strip.style.top=session.hudY/3.4+'%';
    if(lastLabel!==session.label){label.textContent=lastLabel=session.label}
    if(lastAmount!==session.catches){
      lastAmount=session.catches;
      count.textContent='抓到 '+lastAmount+' 次';
    }
    const mood=session.happy?'joy':session.angry?'anger':session.resting?'rest':'watch';
    if(strip.dataset.mood!==mood)strip.dataset.mood=mood;
    stamina.value=Math.round(100*(1-session.tired));
    anger.value=Math.round(100*session.anger);
    if(session.event!==event){
      event=session.event;
      if(session.result!=='miss'){
        state.sound.playPurr();
        const {x,y,r}=session.face;
        if(!session.reduced)state.effects.spawnHeartBubbles(x-r*.71,y-r*.52);
      }
    }
  }
  function destroy(){
    strip.hidden=true;
    strip.querySelector('button').onclick=null;
    local.destroy();
    screen?.wand(null);
  }
  return {update,destroy};
}
