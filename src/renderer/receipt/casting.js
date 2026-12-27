// Small orthographic 3-D renderer. The edge is an extruded mesh following
// the actual pin contour. A Canvas2D rasterizer keeps the *same* preview
// and back engraving available on machines without hardware acceleration.
import { illustration, finishNames } from './enamel.js';

const tau=Math.PI*2, clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
function createMap(size) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  const g=canvas.getContext('2d',{willReadFrequently:true});
  g.scale(size/128,size/128);
  g.lineCap='round';g.lineJoin='round';
  return g;
}
function contour(path,pitch=1.15) {
  const el=document.createElementNS('http://www.w3.org/2000/svg','path');
  el.setAttribute('d',path);
  const len=el.getTotalLength(),count=Math.ceil(len/pitch);
  const ring=Array.from({length:count},(_,i)=>{
    const {x,y}=el.getPointAtLength(i*len/count);
    return {x:x-64,y:y-64};
  });
  const area=ring.reduce((n,q,i)=>{const p=ring[(i+1)%count];return n+q.x*p.y-q.y*p.x},0);
  if(area<0)ring.reverse();
  return ring.map((p,i)=>{
    const a=ring[(i+count-1)%count],b=ring[(i+1)%count];
    const len=Math.hypot(b.x-a.x,b.y-a.y)||1;
    return {...p,nx:(b.y-a.y)/len,ny:(a.x-b.x)/len};
  });
}
function roundMagnet(x,y,r) {
  return Array.from({length:74},(_,i)=>{
    const phi=i*tau/74, nx=Math.cos(phi),ny=Math.sin(phi);
    return {x:x+r*nx,y:y+r*ny,nx,ny};
  });
}
// Offline two-channel material map. Quantized normals model a rounded
// gold wire. Only the small list of metal pixels changes during rotation.
function raisedEdges(g,mask,art){
  const n=g.canvas.width, image=g.getImageData(0,0,n,n),p=image.data;
  const relief=mask.getImageData(0,0,n,n).data,h=new Float32Array(n*n);
  const offsets=[],normals=[],tone=[];
  for(let j=0;j<h.length;j++)h[j]=relief[4*j+3]>60?relief[j*4]/255:0;
  let seed=10037+art.scene.length;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const r=Math.round(n/310),m=2*r;
  for(let row=m;row<n-m;row++)for(let k=row*n+m;k<(row+1)*n-m;k++){
    const base=k*4;
    if(p[base+3]<10)continue;
    const dx=h[k+r]-h[k-r]+.4*(h[k+m]-h[k-m]);
    const dy=h[k+r*n]-h[k-r*n]+.4*(h[k+m*n]-h[k-m*n]);
    const v=random();
    if(h[k]<.38){
      const glitter=art.grade>1&&v>(art.hero ? .936:.981)&&p[base+1]>47&&p[base+2]>p[base]*.86;
      const a=glitter?26+random()*66:random()*5-2.5-(Math.abs(dx)+Math.abs(dy))*13;
      p[base]+=a;p[base+1]+=a*.94;p[base+2]+=a*.88;
    }else{
      offsets.push(base);
      // 64 angular bands x 32 different lighting slopes.
      const phase=(Math.floor(64*(k%n*.74+row*.52)/n)+Math.floor(1.7*v))&63;
      const slope=clamp(Math.floor(16-7*dx-8*dy),0,31);
      normals.push((phase<<5)|slope);
      tone.push(h[k]>.86?1:h[k]);
    }
  }
  const color=new Uint8ClampedArray(64*32*3),indices=new Uint32Array(offsets);
  const states=new Uint16Array(normals),amount=new Float32Array(tone),base=p.slice();
  return (s,c)=>{
    for(let i=0;i<64;i++){
      const band=i*tau/64+s*3.4+c*2.1;
      const env=.48+.21*Math.cos(band*1.9)+.25*Math.sin(band*4)+.12*Math.cos(band*7.5);
      for(let a=0;a<32;a++){
        const j=(i*32+a)*3;
        const t=clamp(env+(a-16)/19+.06,0,1);
        const f=clamp((t-.71)*3.45,0,1);
        color[j]=124+t*185;color[j+1]=68+t*182+8*f;color[j+2]=24+t*82+118*f;
      }
    }
    for(let i=0;i<indices.length;i++){
      const k=indices[i],j=states[i]*3,t=amount[i];
      p[k]=base[k]+t*(color[j]-base[k]);
      p[k+1]=base[k+1]+t*(color[j+1]-base[k+1]);
      p[k+2]=base[k+2]+t*(color[j+2]-base[k+2]);
    }
    g.putImageData(image,0,0);
  };
}
function engrave(info) {
  const g=createMap(768);
  g.translate(128,0);g.scale(-1,1);
  const cut=new Path2D([info.art.cut,...info.art.holes].join(' '));
  const foil=g.createLinearGradient(0,16,112,90);
  ['#ac7446','#ffe0a1','#f6cf96','#d79a5c','#ffdf9b','#cb9458'].forEach((c,i)=>foil.addColorStop(i/5,c));
  g.fillStyle=foil;g.fill(cut,'evenodd');g.strokeStyle=foil;g.lineWidth=3.5;g.stroke(new Path2D(info.art.cut));
  g.clip(cut,'evenodd');
  g.strokeStyle='#79462466';g.lineWidth=1.7;g.stroke(cut);
  g.scale(-1,1);g.translate(-128,0);
  for(let i=0;i<510;i++){
    g.fillStyle=i%3?'#75462311':'#fffff41f';g.fillRect(0,i/4,128,.1);
  }
  const text=(value,y,size,weight=650)=>{
    g.font=weight+' '+size+'px "Microsoft YaHei UI", sans-serif';g.textAlign='center';
    g.fillStyle='#fff2bd';g.fillText(value,64,y+.46,66);
    g.fillStyle='#7f492e';g.fillText(value,64,y,66);
  };
  if(info.art.holes.length) {
    text('MAOTAO',37,4,800);
    text(info.code,73,5.4,800);
    text(info.date||'',79,4.4);
    return g.canvas;
  }
  text('M A O T A O',58,5.2,800);
  text(info.title,70,8.1,800);
  text(info.date||info.code,79,5.2);
  text(info.date?info.code:'',87,4.7);
  return g.canvas;
}
function steelDisk(){
  const g=createMap(192);
  const fill=g.createRadialGradient(39,29,9,64,64,64);
  ['#535055','#282631','#2d2c34','#76747e','#121217'].forEach((v,i)=>fill.addColorStop([0,.6,.91,.96,1][i],v));
  g.fillStyle=fill;g.beginPath();g.arc(64,64,64,0,tau);g.fill();
  g.lineWidth=1.4;g.strokeStyle='#a09baa55';
  for(let r=16;r<56;r+=7){g.beginPath();g.arc(64,64,r,0,tau);g.stroke()}
  return g.canvas;
}
const glint=(g,x,y,r)=>{
  g.save();g.translate(x,y);g.scale(r,r);
  const beam=g.createRadialGradient(0,0,0,0,0,1.8);
  beam.addColorStop(0,'#ffffe3');beam.addColorStop(.3,'#ffe6aeaa');beam.addColorStop(1,'#ffdf8a00');
  g.fillStyle=beam;g.fillRect(-2,-2,4,4);
  g.fillStyle='#fffefb';g.beginPath();g.moveTo(0,-1.8);
  for(let i=0;i<4;i++){g.quadraticCurveTo(.11,-.16,1.8,0);g.rotate(Math.PI/2)}
  g.fill();g.restore();
};
const rings=[[-5.1,1.42],[-4.5,1.93],[4.2,1.93],[5.7,1.68]];
const clampX=angle=>clamp(angle,-1.26,1.26);

export async function casting(info,quality=1) {
  const art=info.art;
  const path=new Path2D([art.cut,...art.holes].join(' '));
  const holes=art.holes.map(d=>contour(d,.72).reverse().map(p=>({...p,nx:-p.nx,ny:-p.ny})));
  const ring=contour(art.cut,quality===1?1.15:1.9);
  const fasteners=holes.length?[{x:0,y:-6,ring:roundMagnet(0,-6,8.7)}]:[-12,12].map(x=>({x,y:-19,ring:roundMagnet(x,-19,8.7)}));
  const front=createMap(quality===1?896:640);
  const mask=createMap(front.canvas.width);
  await Promise.all([front,mask].map(async (g,i)=>{
    const image=new Image();
    image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(illustration(art,false,true,i===1));
    await image.decode();
    g.drawImage(image,0,0,128,128);
  }));
  const illuminate=raisedEdges(front,mask,art);
  mask.canvas.width=1;
  const back=engrave(info),rubber=steelDisk();
  const rare=info.owned&&art.grade>=3;
  return function paint(canvas,yaw,pitch,zoom,t,play) {
    const g=canvas.getContext('2d');
    const s=canvas.width/139*zoom;
    g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,canvas.width,canvas.height);
    g.setTransform(s,0,0,s,canvas.width/2,canvas.height/2);
    const ca=Math.cos(yaw), sa=Math.sin(yaw), cb=Math.cos(pitch), sb=Math.sin(pitch);
    // R = Rx(pitch) * Ry(yaw). Camera looks down -Z.
    const xyz=(x,y,z)=>[ca*x+sa*z,sa*sb*x+cb*y-ca*sb*z, -sa*cb*x+sb*y+ca*cb*z];
    const frontFacing=ca*cb>=0;
    const shadow=g.createRadialGradient(0,0,0,0,0,1.04);
    shadow.addColorStop(0,'#48232142');shadow.addColorStop(1,'#74472600');
    g.save();g.translate(0,59);g.scale(49*(.3+.7*Math.abs(ca)),6.4);g.fillStyle=shadow;g.fillRect(-1.1,-1.1,2.2,2.2);g.restore();
    function surface(edge,planes,steel=false) {
      const layers=planes.map(([z,m])=>edge.map(p=>xyz(p.x+p.nx*m,p.y+p.ny*m,z)));
      const facets=[];
      for(let i=0;i<edge.length;i++){
        const j=(i+1)%edge.length;
        const {nx,ny}=edge[i], n=xyz(nx,ny,0);
        for(let jz=1;jz<planes.length;jz++){
          const a=layers[jz-1][i],b=layers[jz-1][j],c=layers[jz][j],d=layers[jz][i];
          const bevel=planes[jz-1][1]-planes[jz][1];
          const facing=n[2]+ca*cb*bevel;
          if(facing<-.15)continue;
          const ambient=-.36*n[0]-.63*n[1]+.42*n[2]+(frontFacing?bevel:-bevel)*.25;
          const hot=Math.pow(Math.max(0,Math.cos(8*n[0]+3*n[1]+2*n[2])),8);
          const bright=clamp(43+29*ambient+28*hot+17*Math.abs(bevel),15,93);
          const color=steel?'hsl(257,7%,'+(bright*.43)+'%)':'hsl('+(38+4*Math.sin(i*.06))+',71%,'+bright+'%)';
          facets.push({a,b,c,d,color,z:a[2]+b[2]+c[2]+d[2]});
        }
      }
      facets.sort((a,b)=>a.z-b.z);
      g.lineWidth=.32;g.lineJoin='round';
      for(const {a,b,c,d,color} of facets) {
        g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineTo(c[0],c[1]);g.lineTo(d[0],d[1]);g.closePath();
        g.strokeStyle=g.fillStyle=color;g.fill();g.stroke();
      }
    }
    function plane(z,flip,f) {
      if(Math.abs(ca*cb)<.003)return;
      const [x,y]=xyz(0,0,z),k=flip?-1:1;
      g.save();g.transform(k*ca,k*sa*sb,0,cb,x,y);
      f();g.restore();
    }
    function rear(){
      for(const a of fasteners) surface(a.ring,[[-9.7,0],[-5,0]],true);
      if(!frontFacing)plane(-9.7,false,()=>{for(const a of fasteners)g.drawImage(rubber,a.x-8.7,a.y-8.7,17.4,17.4)});
    }
    if(frontFacing)rear();
    // A solid far cap prevents gaps behind concave stamped edges.
    plane(frontFacing?-5.1:5.7,false,()=>{
      g.translate(-64,-64);g.fillStyle=g.strokeStyle='#8f5c3f';g.lineWidth=2.9;g.fill(path,'evenodd');g.stroke(new Path2D(art.cut));
    });
    surface(ring,rings);
    for(const hole of holes)surface(hole,[[-5.1,0],[5.7,0]]);
    if(!frontFacing) {
      plane(-5.1,true,()=>g.drawImage(back,-64,-64,128,128));rear();
    } else plane(5.7,false,()=>{
      illuminate(sa,sb);
      g.translate(-64,-64);g.drawImage(front.canvas,0,0,128,128);
      g.save();g.clip(path,'evenodd');
      const offset=69+sa*118+sb*88+(rare&&play?Math.min(1,t/1350)*230-128:-45);
      const shine=g.createLinearGradient(offset-28,16,offset+24,30);
      const pearl=rare?'#fffff384':'#fffde836';
      ['#fff8dc00','#fff8dc13',pearl,'#fff8dc0e','#fff7de00'].forEach((c,i)=>shine.addColorStop([0,.33,.5,.59,1][i],c));
      g.fillStyle=shine;g.fillRect(0,0,128,128);
      if(rare){
        const foil=g.createLinearGradient(44+sa*58,0,91+sa*58,128);
        ['#94fbff13','#ffedd039','#f293ff24','#b8faff11','#ffe7cf29'].forEach((c,i)=>foil.addColorStop(i/4,c));
        g.fillStyle=foil;g.fillRect(0,0,128,128);
      }
      g.restore();
      if(rare){
        for(let i=0;i<4;i++){
          const p=ring[Math.floor(ring.length*(.06+i*.256))];
          const a=play?Math.max(0,Math.sin(t/238-i*1.67+sa*5)):i===1?.69:.32;
          if(a>.1)glint(g,p.x+64,p.y+64,a*(art.grade===4?6.8:4.8));
        }
      }
    });
  };
}

const $=id=>document.getElementById(id);
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
let exit=null;
export async function inspectPin(info) {
  exit?.();
  const box=$('exhibit'),canvas=$('casting'),stage=$('gallery'), low=info.light;
  const owner=document.activeElement;
  const alive=new AbortController();
  const {signal}=alive;
  let yaw=-.23,pitch=-.09,zoom=1,down,renderer,opened=performance.now(),frame=0,move,firstPaint=true;
  const listen=(el,key,f,opt={})=>el.addEventListener(key,f,{signal,...opt});
  const paint=(time)=>{
    if(signal.aborted||!renderer)return;
    cancelAnimationFrame(frame);frame=0;
    const t=time-opened;
    const intro=!reduced()&&t>=0&&t<1600&&info.art.grade>=3&&info.owned;
    if(move){
      const f=Math.max(0,Math.min(1,(time-move.t)/move.ms));
      yaw=move.y+(move.goal-move.y)*(1-(1-f)**3);
      pitch=move.x+(move.gx-move.x)*(1-(1-f)**3);
      if(f===1)move=null;
    }
    const size=Math.floor(Math.min(low?600:1080,Math.max(264,canvas.clientWidth*Math.min(2.6,Math.max(devicePixelRatio,2)))));
    if(canvas.width!==size)canvas.width=canvas.height=size;
    renderer(canvas,yaw,pitch,zoom,t,intro||!!move||!!down);
    if(firstPaint){firstPaint=false;stage.dataset.loaded='true'}
    const back=Math.cos(yaw)<0;
    stage.dataset.back=String(back);
    $('flip-pin').textContent=back?'看正面':'看背面';
    if(move||intro)frame=requestAnimationFrame(paint);
  };
  const request=()=>{if(!frame&&renderer)frame=requestAnimationFrame(paint)};
  function animate(target,tilt,ms=490){
    if(reduced()){yaw=target;pitch=tilt;move=null;}
    else move={t:performance.now(),y:yaw,x:pitch,goal:target,gx:tilt,ms};
    request();
  }
  const face=()=>Math.round(yaw/Math.PI)*Math.PI;
  const flip=()=>animate(face()+Math.PI-.10,.045,580);
  function changeZoom(step){
    zoom=clamp(zoom+step,.72,1.10);
    $('pin-minus').disabled=zoom<=.72;$('pin-plus').disabled=zoom>=1.10;
    request();
  }
  const reset=()=>{changeZoom(1-zoom);animate(Math.round(yaw/tau)*tau,0)};
  function end(){
    if(signal.aborted)return;
    alive.abort();cancelAnimationFrame(frame);renderer=null;
    canvas.width=canvas.height=1;stage.removeAttribute('data-loaded');
    $('stand-in').replaceChildren();
    document.body.classList.remove('displaying');
    if(box.open)box.close();
    owner?.focus({preventScroll:true});exit=null;
  }
  exit=end;
  $('rotate-tip').textContent='拖动旋转 · 滚轮缩放';
  $('stand-in').innerHTML=illustration(info.art);
  box.style.setProperty('--glow',info.art.colors[2]);
  box.style.setProperty('--enamel',info.art.colors[0]);
  box.dataset.grade=info.owned?String(info.art.grade):'0';
  $('pin-number').textContent=info.code;
  $('pin-name').textContent=info.title;
  $('pin-story').textContent=info.description;
  $('pin-kind').textContent=info.owned?finishNames[info.art.grade]:info.art.grade?'待点亮':'待发现';
  $('pin-limit').textContent=info.rule;
  $('pin-date').textContent=info.date?'首次点亮  ·  '+info.date:info.state;
  $('pin-record').textContent=info.record||'';
  canvas.setAttribute('aria-label',info.title+'，拖动或使用方向键旋转，空格翻面');
  stage.dataset.back='false';
  listen($('leave-pin'),'click',end);
  listen(box,'cancel',e=>{e.preventDefault();end()});
  listen(box,'pointerdown',e=>{
    if(e.target!==box)return;
    const r=box.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)end();
  });
  listen($('flip-pin'),'click',flip);
  listen($('pin-reset'),'click',reset);
  listen($('pin-minus'),'click',()=>changeZoom(-.13));
  listen($('pin-plus'),'click',()=>changeZoom(.13));
  listen(canvas,'wheel',e=>{e.preventDefault();changeZoom(-Math.sign(e.deltaY)*.07)},{passive:false});
  listen(canvas,'keydown',e=>{
    if(e.key===' '||e.key==='Enter')flip();
    else if(e.key==='Home')reset();
    else if(e.key==='+'||e.key==='-')changeZoom(e.key==='+'?.1:-.1);
    else if(e.key==='ArrowLeft'||e.key==='ArrowRight')animate(yaw+(e.key==='ArrowLeft'?-1:1)*.38,pitch,175);
    else if(e.key==='ArrowDown'||e.key==='ArrowUp')animate(yaw,clampX(pitch+(e.key==='ArrowDown'?-1:1)*.25),175);
    else return;
    e.preventDefault();
  });
  listen(canvas,'pointerdown',e=>{
    if(e.button!==0||down)return;
    move=null;down={id:e.pointerId,start:e.clientX,y:e.clientY,ox:yaw,oy:pitch};
    canvas.setPointerCapture(e.pointerId);
  });
  listen(canvas,'pointermove',e=>{
    if(!down||down.id!==e.pointerId)return;
    const k=Math.PI*1.48/Math.max(1,canvas.clientWidth);
    yaw=down.ox+(e.clientX-down.start)*k;
    pitch=clampX(down.oy-(e.clientY-down.y)*k);
    request();
  });
  listen(canvas,'lostpointercapture',e=>{
    if(e.pointerId!==down?.id)return;
    down=null;
    if(Math.abs(Math.cos(yaw))<.14)animate(face()-.43,pitch*.54,210);
    else request();
  });
  listen(window,'resize',request);
  changeZoom(0);
  document.body.classList.add('displaying');box.showModal();canvas.focus({preventScroll:true});
  try {
    const render=await casting(info,low ? .6 : 1);
    if(signal.aborted)return;
    renderer=render;opened=performance.now();
    if(!reduced()&&!down&&Math.abs(yaw+.23)<.01) {
      yaw=-.88;pitch=-.39;animate(-.23,-.09,705);
    }
    request();
  }catch{
    stage.dataset.loaded='failed';$('rotate-tip').textContent='当前仅显示正面图案';
  }
}
