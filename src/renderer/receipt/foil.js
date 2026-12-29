// The ink is a separate layer. All coordinates, including the export pass,
// use the same 600 × 880 die as paper.js.
const W=600,H=880;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const finishes={
  N:{strength:.42,colors:['#ffcf94','#fffde2','#b5eee5','#ffc7b5']},
  R:{strength:.78,colors:['#7cbdf5','#f2ffff','#b9c7ef','#defeff','#699cd3']},
  SR:{strength:.95,colors:['#8753ed','#42dfff','#54f4bc','#ffed62','#fa7dc2','#9580ff']},
  SSR:{strength:1,colors:['#ff5588','#ffb347','#fff8a3','#95fbe5','#ff92b2','#df64ee']},
  UR:{strength:1,colors:['#62eefe','#a085ff','#fa64ec','#ffb957','#f4ff83','#41ffd9','#63c7ff']}
};
function star(c,x,y,r){
  c.save();c.translate(x,y);
  c.beginPath();c.moveTo(0,-r);
  for(let i=0;i<4;i++){c.quadraticCurveTo(r*.1,-r*.1,r,0);c.rotate(Math.PI/2)}
  c.fill();c.restore();
}
// Embossed marks pick up more light than the text stock. Build this plate
// just once per edition, even when the user edits the note or stats refresh.
function emboss(rank){
  const plate=document.createElement('canvas');
  plate.width=W;plate.height=H;
  const c=plate.getContext('2d'),special=rank!=='N';
  const fill=(opacity,x,y,w,h)=>{c.fillStyle='rgba(255,255,255,'+opacity+')';c.fillRect(x,y,w,h)};
  fill(.13,0,0,W,H);
  if(special){
    fill(.28,20,20,560,232);
    fill(.26,259,21,317,222);
    // Clear varnish on the cat, leaving its face free of the bright band.
    c.globalCompositeOperation='destination-out';
    c.fillStyle='#000b';c.beginPath();c.ellipse(409,147,94,79,.08,0,2*Math.PI);c.fill();
    c.globalCompositeOperation='source-over';
    c.strokeStyle='#fff';c.lineWidth=18;
    c.beginPath();c.roundRect(8,8,584,864,24);c.stroke();
    c.strokeStyle='#ffffffa0';c.lineWidth=2;
    c.beginPath();c.roundRect(21,20,558,229,17);c.stroke();
    for(const y of [375,479,756]){
      c.beginPath();c.moveTo(24,y);c.lineTo(576,y);c.stroke();
    }
    c.save();
    c.beginPath();c.roundRect(21,21,558,837,18);c.clip();
    for(let i=0;i<28;i++){
      c.strokeStyle=i%6?'#ffffff4d':'#ffffff8a';c.lineWidth=i%6?1:2;
      c.beginPath();c.moveTo(-24,423+i*3);
      c.bezierCurveTo(140,226+i*3,396,457-i*6,626,180+i*1.8);c.stroke();
    }
    for(const side of [0,600]){
      for(let i=0;i<18;i++){
        c.beginPath();c.ellipse(side,674,32+i*3.4,196,-.24,0,Math.PI*2);
        c.strokeStyle='#ffffff4f';c.lineWidth=1;c.stroke();
      }
    }
    c.restore();
    fill(.38,457,827,110,31);
  }else{
    c.fillStyle='#fff';c.beginPath();c.arc(58,58,24,0,2*Math.PI);c.fill();
    fill(.25,32,119,536,123);
    fill(.68,380,140,170,81);
    fill(.60,454,823,110,28);
  }
  return plate;
}
function shine(c,plate,source,rank,x,y,power){
  const {colors,strength}=finishes[rank],special=rank!=='N';
  const angle=-.47+.26*y+.12*x;
  const shift=x*332+y*143;
  const centre=305+shift;
  c.save();c.scale(c.canvas.width/W,c.canvas.height/H);c.clearRect(0,0,W,H);
  c.save();
  c.translate(centre,388);c.rotate(-angle);
  // Alternating spectral fans and narrow white specular ridges.
  const width=rank==='R'?226:302;
  for(let band=-2;band<=2;band++){
    const mid=band*width*1.25;
    const spectral=c.createLinearGradient(mid-width*.55,0,mid+width*.55,0);
    spectral.addColorStop(0,colors[0]+'00');
    colors.forEach((tone,i)=>spectral.addColorStop(.10+.8*i/(colors.length-1),tone));
    spectral.addColorStop(1,colors.at(-1)+'00');
    c.globalAlpha=strength*(.25+.48*power)*(band===0?1:.66);
    c.fillStyle=spectral;c.fillRect(mid-width*.55,-1050,width*1.1,2100);
    c.globalAlpha=strength*(.36+power*.44);
    const sheen=c.createLinearGradient(mid-64,0,mid+74,0);
    for(const [p,a] of [[0,'00'],[.36,'55'],[.45,'c8'],[.50,'ff'],[.56,'88'],[.62,'41'],[1,'00']]){
      sheen.addColorStop(p,'#ffffff'+a);
    }
    c.fillStyle=sheen;c.fillRect(mid-64,-1050,138,2100);
    c.fillStyle='#ffffffa8';
    for(const i of [-96,-92,-89,-18,31,36])c.fillRect(mid+i,-1050,1.25,2100);
  }
  c.restore();
  const px=300+x*286,py=392+y*369;
  const beam=c.createRadialGradient(px,py,1,px,py,310);
  beam.addColorStop(0,'#fffef7d9');beam.addColorStop(.35,'#fff9de66');beam.addColorStop(1,'#f3faff00');
  c.fillStyle=beam;c.globalAlpha=strength*(.14+.71*power);c.fillRect(0,0,W,H);
  c.globalAlpha=1;c.globalCompositeOperation='destination-in';c.drawImage(plate,0,0);
  c.globalCompositeOperation='source-over';
  // Fixed glitter positions with different facet normals. A point only
  // lights up when the moving reflection crosses its local angle.
  const count=rank==='UR'?480:rank==='R'?190:special?315:64;
  for(let i=1;i<=count;i++){
    const u=(i*231.717)%W;
    const v=(i*i*73.2681)%H;
    const rim=u<31||u>569||v<28||v>851;
    const art=v<244&&u>248&&Math.hypot(u-409,v-147)>91;
    if(!rim&&!art&&u>60&&u<545&&v>246)continue;
    if(!art&&!rim&&v<244)continue;
    const t=Math.cos(i*44.317+x*5.2+y*3.17+v*.004);
    if(t<.48)continue;
    const reflection=(t-.48)/.52;
    c.fillStyle=i%3?'#ffffff':colors[i%colors.length];
    c.globalAlpha=reflection*strength*(.46+.54*power);
    const r=(i%13===0?11:i%4===0?5:2.7)*(.3+.7*reflection);
    if(r>3)star(c,u,v,r);
    else c.fillRect(u,v,r,r);
  }
  c.globalAlpha=1;c.globalCompositeOperation='destination-in';
  c.drawImage(source,0,0,W,H);c.restore();
}

export function cardFoil(frame,sheet,media){
  const card=sheet.parentElement,film=frame.querySelector('#co-foil');
  const c=film.getContext('2d');
  let plate,rank='',raf=0,last=0,sweep=0,hover=false;
  let x=0,y=0,power=0,tx=0,ty=0;
  function draw(){
    if(!rank)return;
    const tilt=rank==='N'?6:11;
    card.style.transform=media.matches?'none':
      'rotateX('+(-y*tilt*.77)+'deg) rotateY('+(x*tilt)+'deg) scale('+(1-power*.028)+')';
    shine(c,plate,sheet,rank,x,y,power);
  }
  function stop(){
    cancelAnimationFrame(raf);raf=last=sweep=0;
    x=y=power=tx=ty=0;hover=false;
    card.style.transform='';
  }
  function wake(){
    if(!raf&&!media.matches&&rank&&!document.hidden)raf=requestAnimationFrame(tick);
  }
  function tick(now){
    raf=0;
    if(document.hidden||!frame.getClientRects().length||media.matches){stop();draw();return}
    const k=1-Math.exp(-Math.min(50,now-(last||now-16))/(hover?46:76));
    last=now;
    let light=hover?1:0;
    if(sweep){
      const t=clamp((now-sweep)/1430,0,1);
      if(t<1){
        const a=Math.sin(t*Math.PI);
        tx=-Math.sin(2*t*Math.PI)*.87;ty=-.52*a;
        light=a;
      }else sweep=tx=ty=0;
    }
    x+=(tx-x)*k;y+=(ty-y)*k;power+=(light-power)*k;
    const done=!sweep&&Math.abs(x-tx)+Math.abs(y-ty)+Math.abs(light-power)<.002;
    if(done){x=tx;y=ty;power=light;last=0}
    draw();
    if(!done)wake();
  }
  function move(e){
    if(!rank||media.matches||!e.isPrimary)return;
    const b=frame.getBoundingClientRect();
    if(!b.width||!b.height)return;
    sweep=0;hover=true;
    const zoom=e.target.id==='co-hours' ? .18 : 1;
    tx=clamp(2*(e.clientX-b.left)/b.width-1,-1,1)*zoom;
    ty=clamp(2*(e.clientY-b.top)/b.height-1,-1,1)*zoom;
    wake();
  }
  function leave(){
    if(!hover)return;
    hover=false;tx=ty=0;wake();
  }
  frame.addEventListener('pointermove',move);
  frame.addEventListener('pointerdown',move);
  frame.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')leave()});
  frame.addEventListener('pointerleave',leave);
  frame.addEventListener('pointercancel',leave);
  window.addEventListener('blur',leave);
  media.addEventListener('change',()=>{stop();draw()});
  return {
    stop,
    set(next){
      if(next===rank)return;
      stop();rank=next;film.hidden=!rank;
      plate=rank?emboss(rank):null;
      draw();
    },
    reveal(){
      if(!rank||media.matches||hover)return;
      sweep=performance.now();wake();
    },
    png(){
      if(!rank)return sheet.toDataURL('image/png');
      // A still print with the light deliberately offset from the counters.
      const out=document.createElement('canvas'),gloss=document.createElement('canvas');
      out.width=gloss.width=sheet.width;out.height=gloss.height=sheet.height;
      shine(gloss.getContext('2d'),plate,sheet,rank,.42,-.42,.69);
      const ink=out.getContext('2d');
      ink.drawImage(sheet,0,0);ink.drawImage(gloss,0,0);
      return out.toDataURL('image/png');
    }
  };
}
