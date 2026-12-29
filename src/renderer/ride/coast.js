/* The shore, the shops, the promenade and the road scroll independently. */
(function(host){
'use strict';
const pi=Math.PI, tau=2*pi, {sin,cos}=Math;
function fill(c,color){c.fillStyle=color;c.fill()}
function line(c,path,color,width=1){c.strokeStyle=color;c.lineWidth=width;c.stroke(path)}
function path(c,d,f,s,w=2){const p=new Path2D(d);if(f){c.fillStyle=f;c.fill(p)}if(s)line(c,p,s,w)}
function rect(c,x,y,w,h,r,f,s,b=1){
  c.beginPath();c.roundRect(x,y,w,h,r);if(f)fill(c,f);if(s){c.lineWidth=b;c.strokeStyle=s;c.stroke()}
}
function oval(c,x,y,a,b,f,angle=0){c.beginPath();c.ellipse(x,y,a,b,angle,0,tau);fill(c,f)}
function disc(c,x,y,r,f){oval(c,x,y,r,r,f)}
function gradient(c,y,Y,...colors){const p=c.createLinearGradient(0,y,0,Y);colors.forEach((v,i)=>p.addColorStop(i/(colors.length-1),v));return p}
function streak(c,x,y,X,Y,color,w=1){c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.lineWidth=w;c.strokeStyle=color;c.stroke()}
function type(c,t,x,y,px,color='#fff',outline='#143251',lw=4,align='center',weight=900){
 c.font=weight+' '+px+'px "Arial Rounded MT Bold", "Microsoft YaHei UI", "PingFang SC", sans-serif';c.textAlign=align;c.textBaseline='middle';c.lineJoin='round';
 if(outline){c.lineWidth=lw;c.strokeStyle=outline;c.strokeText(t,x,y)}c.fillStyle=color;c.fillText(t,x,y);
}
function paw(c,x,y,k,f,rot=-.14){
 c.save();c.translate(x,y);c.scale(k,k);c.rotate(rot);
 path(c,'M-9 4 Q-5 -3 -1 -3 Q4 -4 9 4 C13 10 7 12 3 10 Q0 9 -3 10 C-9 12 -13 9 -9 4',f);
 for(const s of [-1,1]){oval(c,s*4.4,-8.1,3.2,4.35,f,.15*s);oval(c,s*10.8,-2.8,2.8,3.86,f,.49*s)}
 c.restore()
}
function twinkle(c,x,y,r,f='#ffffff'){
 c.save();c.translate(x,y);c.scale(r,r);path(c,'M0 -1 Q.075 -.09 .83 0 Q.075 .09 0 1 Q-.075 .09 -.83 0 Q-.075 -.09 0 -1',f);c.restore()
}
function sheet(w,h,paint,scale=1){
 const canvas=document.createElement('canvas');canvas.width=w*scale;canvas.height=h*scale;const c=canvas.getContext('2d');c.scale(scale,scale);c.lineCap=c.lineJoin='round';paint(c);return canvas
}
const ink='#173955',cream='#fffce8';
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
function shrub(c,x,y,k,seed){
 c.save();c.translate(x,y);c.scale(k,k);
 const rand=rng(seed);
 for(let i=0;i<6;i++)oval(c,(i-2.5)*38,4,43,13+rand()*26,i%2?'#18775e':'#378842');
 for(let i=0;i<120;i++){
    const px=rand()*247-123,py=6-rand()*(13+25*Math.cos(px*.034));
    const color=py< -13?['#9bc82b','#e1e75b','#a6de50','#6fb639']:['#167861','#3d9a43','#37963a','#79bc37'];
    oval(c,px,py,3+rand()*5,10+rand()*8,color[Math.floor(rand()*4)],px/178+rand()-.5);
 }
 for(let i=0;i<27;i++){
   const x=rand()*212-106,y=3-rand()*(29+13*cos(x*.045));const sz=rand()*.7+.39;
   const col=['#ffd63d','#ff7f49','#fffdf0','#fffdf0','#ffa916'][(rand()*5)|0];
   for(let j=0;j<5;j++)oval(c,x+sz*cos(j*tau/5)*4,y+sz*sin(j*tau/5)*4,sz*3.7,sz*2.8,col,j*tau/5);
   disc(c,x,y,sz*2.8,col==='#fffdf0'?'#ef9919':'#ffec76');
 }
 c.restore()
}
function lifesaver(c,x,y,s){
 c.save();c.translate(x,y);c.scale(s,s);
 for(const [r,w,f] of [[27,17,'#32799d'],[27,14,'#fffdf3']]){
   c.beginPath();c.arc(0,0,r,0,tau);c.strokeStyle=f;c.lineWidth=w;c.stroke();
 }
 c.lineCap='butt';
 for(let j=0;j<4;j++){c.beginPath();c.arc(0,0,27,j*pi/2+.32,j*pi/2+.98);c.strokeStyle='#ff5835';c.lineWidth=14;c.stroke()}
 c.restore()
}
function tree(c,x,y,k,flip=1){
 c.save();c.translate(x,y);c.scale(k*flip,k);
 path(c,'M-16 5 Q-16 -138 61 -231 L75 -225 Q6 -112 17 5Z','#b46838','#874939',3);
 path(c,'M-14 3 Q-9 -140 63 -224 L66 -221 Q9 -120 2 3Z','#ffbd60');
 for(let i=0;i<14;i++){
  const t=i/14;streak(c,-12+73*t*t,-i*16,13+58*t*t,-i*16+4,'#98502e',3);
 }
 c.translate(66,-223);
 for(let j=0;j<9;j++){
  c.save();c.rotate(-.9+(.455*j));
  const r=.76+.17*sin(54*j);c.scale(r,j%2?r:-r);
  path(c,'M0 0 Q40 -66 137 -33 Q160 -19 173 6 Q151 -7 128 -8 L117 -18 L120 -7 L99 -8 L81 -30 L86 -8 L71 -9 L52 -20 L54 -7 Q33 -12 0 0',j%2?'#0f8370':'#59ac30');
  path(c,'M0 -1 Q79 -49 155 -13 Q96 -39 0 -1',j%2?'#79cd2d':'#cae341');
  c.restore();
 }
 disc(c,-4,1,13,'#82522f');disc(c,16,8,13,'#c57929');disc(c,11,2,9,'#ffb34a');c.restore()
}
function railArt(){
 return sheet(960,111,c=>{
  for(let i=-1;i<=6;i++){
    const x=i*160+23;
    for(const y of [31,57]){
      path(c,'M'+x+' '+y+' q80 41 160 0',null,'#297795',7);
      path(c,'M'+x+' '+(y-2)+' q80 41 160 0',null,'#d5f8fa',4);
    }
  }
  for(let i=0;i<6;i++){
    const x=i*160+23;
    rect(c,x-10,9,20,98,3,'#558db3');rect(c,x-7,9,16,97,2,'#fffce6');rect(c,x-5,19,14,10,1,'#99ddec');
    rect(c,x-14,7,28,10,3,'#387ba3');rect(c,x-12,4,26,10,3,'#effff4');rect(c,x-14,90,29,20,2,'#b9e8ec');
  }
  lifesaver(c,503,46,.92);
 },1.5)
}
function makeCoast(images){
 const rail=railArt(),trees=sheet(470,398,c=>tree(c,170,396,1),1.3);
 const flowers=[0,1,2].map(i=>sheet(288,104,c=>shrub(c,144,72,.99,353+i*72),1.5));
 const kiosks=[[0,0,686,698],[712,0,715,698],[1509,0,655,698]];
 const repeats=(W,offset,fn,extra=0)=>{for(let x=-((offset%W)+W)%W-extra;x<1281+extra;x+=W)fn(x+extra)};
 // The distant headland crosses the screen once during a long lap.
 const skyline=sheet(1664,533,c=>{
   const width=1744;
   c.drawImage(images.harbour,0,-207,width,872);
   const blend=sheet(80,533,b=>{
     b.drawImage(images.harbour,-1664,-207,width,872);
     b.globalCompositeOperation='destination-in';
     b.fillStyle=gradient(b,0,534,'#fff','#fff');
     const mask=b.createLinearGradient(0,0,80,0);mask.addColorStop(0,'#fff');mask.addColorStop(1,'#fff0');b.fillStyle=mask;b.fillRect(0,0,80,533);
   },1.35);c.drawImage(blend,0,0,80,533);
 },1.25);
 return function coast(c,d,t,site=0,intro=false){
   const sx=intro?244:244+d*.016;
   repeats(1664,sx,x=>c.drawImage(skyline,x,0,1664.5,533));
   for(let i=0;i<40;i++){
      const x=((i*559-d*.023+4666)%1320+1320)%1320;
      const f=sin(t*2.8+i*1.729);if(f>0)twinkle(c,x,415+(i*37%85),f*(i%4+2.9),'#fffdd9');
   }
   for(let i=0;i<6;i++){
      const x=(1640+82+i*72+(i%2)*32+t*20-d*.021)%1640,y=92+sin(t*.6+i)*12+45*sin(i*2.1)+i*11;
      const w=i%2?10:15,h=sin(t*3.8+i)*5;
      c.save();c.translate(x,y);c.beginPath();c.moveTo(-w,h);c.quadraticCurveTo(-6,-5,0,3);c.quadraticCurveTo(6,-5,w,h);c.strokeStyle=i%2?'#fffde8':'#24557a';c.lineWidth=i%2?2.5:3.1;c.stroke();c.restore();
   }
   // Island promenade. Each stretch of road gets its own landmark.
   const plant=(x,y,k,s)=>{c.save();c.translate(x,y);c.scale(s*k,k);c.drawImage(trees,-170,-396,470,398);c.restore()};
   const shop=(x,y,k,idx)=>{const a=kiosks[idx%3];c.drawImage(images.shops,...a,x-k*a[2]*.5,y-k*a[3],k*a[2],k*a[3])};
   if(intro){
     plant(-83,516,1.17,1);plant(1321,510,.87,-1);
   }else{
     const step=1620;
     const u=d*.446+255, i=Math.floor(u/step);
     for(let j=i;j<=i+1;j++){
       const x=j*step-u;
       plant(x+154,503,.78+(j%2)*.2,1);plant(x+101,507,.61,-1);
       shop(x+500,505,.345,site);
       if(j%2)plant(x+1080,504,.69,-1);
     }
   }
   repeats(960,d*.74+102,x=>c.drawImage(rail,x,401,960,109));
   const flower=(x,y,k,i)=>c.drawImage(flowers[i],x,y-68*k,288*k,104*k);
   repeats(1450,d*.8+44,x=>{flower(x-67,506,.85,1);flower(x+52,503,.65,2);flower(x+834,510,.45,0);flower(x+1157,511,1,2);flower(x+1326,504,.65,1)});
   rect(c,0,500,1280,220,0,gradient(c,500,720,'#a5baca','#7d99b2','#597999'));
   rect(c,0,499,1280,14,0,'#fffce6');
   rect(c,0,511,1280,15,0,'#7da4b3');
   rect(c,0,526,1280,8,0,'#507ca1');
   repeats(164,d,x=>{
     rect(c,x,502,82,10,0,'#80d5e2');rect(c,x,512,82,14,0,'#3797b4');
     streak(c,x,526,x+3,502,'#437893',1.1);
   });
   rect(c,0,529,1280,19,0,'#27567b44');
   rect(c,0,553,1280,4,0,'#f5f6dc');
   repeats(290,d,x=>{
     rect(c,x,625,146,7,1,'#fffbdf');
     for(let i=0;i<9;i++){const y=563+i*9.87;streak(c,x+i*31,y,x+i*31+(20*i+4)%46,y,i%2?'#385e782e':'#ffffff33',1.5)}
   });
   rect(c,0,653,1280,5,0,'#fcd46c');rect(c,0,664,1280,3,0,'#fff3c9');
   rect(c,0,678,1280,42,0,gradient(c,678,720,'#f9d4a1','#fac58d'));
   repeats(146,d*1.12,x=>streak(c,x,680,x+9,720,'#dfa97d',3));
   rect(c,0,675,1280,6,0,'#fffbdb');
   repeats(1320,d*1.22+110,x=>{flower(x-40,746,1.64,2);flower(x+274,748,1.13,0);flower(x+984,745,1.47,1);flower(x+1174,734,.90,2)});
 };
}
function cone(c){
 oval(c,0,1,43,7,'#15376451');
 rect(c,-36,-12,72,14,5,'#ad2822','#6a342d',2);
 rect(c,-35,-16,70,11,4,'#ff8e23');
 path(c,'M-24 -15 L-8 -71 Q-6 -77 0 -77 Q7 -77 8 -71 L24 -15 Q2 -10 -24 -15',gradient(c,-75,-14,'#ff9233','#ff6121','#ed3920'),'#b22c12',2.5);
 for(const [y,w] of [[-62,11],[-38,17]])path(c,'M-'+w+' '+y+' q'+w+' 3 '+w*2+' 0 l3 11 q-'+(w+3)+' 4 -'+(2*w+6)+' 0Z','#fffbe7');
 streak(c,-5,-69,-18,-20,'#fff6ac83',4);streak(c,6,-69,19,-20,'#c22b1852',4);
}
function crates(c){
 oval(c,0,1,61,8,'#15376452');
 for(let i=0;i<2;i++){
 c.save();c.translate(0,-i*94-47);c.rotate(i?-.027:0);
 rect(c,-49,-47,98,94,6,gradient(c,-47,47,'#ffb852','#cb6523'),'#81401e',3.5);
 for(let j=0;j<4;j++){
    rect(c,-43,-39+j*20,86,19,1,['#ae5124','#bf622c'][j%2],'#9c4618',2);
    streak(c,-41,-37+j*20,41,-37+j*20,'#e79449',2)
 }
 for (const s of [-1,1]){
   rect(c,-47,38*s-6,94,12,2,'#ffbc51','#964716',1.6);
   rect(c,39*s-6,-44,12,88,2,'#ef9d39','#964716',1.6);
   for (const j of [-1,1])disc(c,39*s,38*j,2.7,'#98562c');
 }
 path(c,'M-30 -23 Q-24 -29 -17 -29 L22 -29 Q28 -28 28 -22 L28 22 Q28 28 22 28 L-22 28 Q-29 28 -29 22Z','#ffedba','#f1772e',2);
 for(const y of [-13,4])path(c,'M-18 '+(y+6)+' l18 -12 18 12 0 10 -18 -12 -18 12Z','#ea472c');
 c.restore()
 }
}
function balloon(c,x,y,skew,color){
 c.save();c.translate(x,y);c.rotate(skew);
 path(c,'M0 34 C-40 12 -32 -34 0 -34 C32 -34 40 12 0 34 L4 40 L-4 40 Z',color,'#6e4145',2);
 oval(c,-11,-15,4.2,10,'#fffbde',.59);paw(c,4,3,.96,'#fff9cd');c.restore()
}
function banner(c,t){
 const u=sin(t*2.3)*7;
 for(const s of [-1,1]){
    streak(c,s*64,-63,s*57+u,-100,'#5d3634',2.6);
    balloon(c,s*57+u,-127+u*.32,s*.15-u*.015,s===1?'#ffb01a':'#ff6150');
 }
 rect(c,-81,-73,162,68,13,'#942729','#5e282d',2.5);
 rect(c,-79,-73,158,60,12,'#fff2cb');
 rect(c,-74,-68,148,50,8,'#e94734');
 for(let i=-1;i<=1;i++){
   c.save();c.translate(i*43,-44+sin(t*8)*3);
   path(c,'M-16 -6 L0 5 L16 -6 V5 L0 17 L-16 5Z','#fffff3');
   c.restore()
 }
 for(let i=0;i<8;i++){const x=-72+i*18;path(c,'M'+x+' -13 h18 v7 q-8 13 -18 0Z',i%2?'#ff6d36':'#fff0b9')}
}
function coin(c,x,y,t,k=1){
 c.save();c.translate(x,y);c.scale(k,k);
 const swing=.52+.48*Math.abs(cos(t*2.5));
 c.scale(swing,1);
 disc(c,0,2,20,'#bb6315');disc(c,0,0,20,'#fffbd5');disc(c,0,-.1,18,'#e18a16');disc(c,0,-1,16,gradient(c,-18,18,'#fffb7d','#ffc02b','#ff980c'));disc(c,0,-1,13,'#ffba2e');
 paw(c,0,.2,.85,'#cf7417');paw(c,0,-1.45,.83,'#fffbee');
 c.beginPath();c.arc(0,0,17,3.4,4.77);c.strokeStyle='#fffcdc';c.lineWidth=2.7;c.stroke();
 c.restore();const f=Math.max(0,sin(t*4.9));if(f>.6)twinkle(c,x+12*k,y-12*k,(f-.6)*22*k)
}
function drawItems(c,run,t){
 const {playerX,road}=run.k,ext=host.RideExtras;
 host.RideGuests.want(run.list);
 for(const o of run.list){
    if(o.type==='paw'||o.type==='item'||o.collected||o.broken)continue;
    const x=run.offset(o)+playerX;
    if(o.type==='rocket'){
       if(!o.launched)continue;
    }
    if(x< -120||x>1410)continue;
    c.save();c.translate(x,road-run.bottom(o));
    if(o.free||o.damaged)c.globalAlpha=.48;
    if(o.damaged){c.rotate(.285);c.translate(12,3)}
    if(host.RideGuests.paint(c,o,t,run)){c.restore();continue}
    else if(o.type==='cone')cone(c);
    else if(o.type==='banner')banner(c,t);
    else if(o.type==='boxes')crates(c);
    else if(o.type==='rocket')ext.rocket(c,t);
    else if(o.type==='slime'||o.type==='wing')ext.jelly(c,t,o.type==='wing');
    c.restore()
 }
 for(const o of run.list){
    if(o.collected)continue;
    if(o.type==='item'){
       const x=run.offset(o)+playerX;
       if(x>=-65&&x<=1345)ext.item(c,x,road-o.y,o.kind,t);
       continue;
    }
    if(o.type!=='paw')continue;
    const p=run.pawPosition(o),x=p.x+playerX;if(x< -35||x>1315)continue;
    if(o.prize){host.RideRewards.prize(c,o,x,road-p.y,t,run);continue}
    const mix=run.boost>0&&!o.pull?Math.max(0,1-p.x/410):0;
    const tx=x-p.x*mix*mix,ty=road-p.y+sin(t*6+o.x*.018)*3+(p.y-run.y-90)*mix*mix;
    if(o.pull)streak(c,tx,ty,tx+34*o.pull,ty-17*o.pull,'#ffeebb9c',7);
    if(run.sky)twinkle(c,tx-16,ty-14,6+3*sin(o.x+t*6),'#ffffed');
    coin(c,tx,ty,t+o.x*.0018,run.sky?1.105:1);
 }
 for(const o of run.list)if(o.type==='rocket')ext.warning(c,run,o,t);
}
function makeSprites(){
 return {coast:makeCoast({harbour:document.getElementById('harbour'),shops:document.getElementById('shops')})}
}
host.RideArt={sheet,makeSprites,rect,disc,oval,streak,paw,twinkle,gradient,coin,type,path,drawItems,ink,cream};
})(window);
