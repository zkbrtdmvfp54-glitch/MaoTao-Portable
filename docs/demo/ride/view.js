(function(host){
'use strict';
const {makeSprites,rect,disc,oval,streak,paw,twinkle,gradient,coin,type,path,drawItems,ink,cream}=host.RideArt;
const {clamp}=host.CoastDrive;
const extra=host.RideExtras;
const touch=host.matchMedia('(pointer:coarse)').matches;
const {sin,cos,abs,PI:pi}=Math;
const toStep=t=>{const n=clamp(t,0,1);return n*n*(3-2*n)};
const inout=(a,b,u)=>a+(b-a)*u;
function heart(c,x,y,size,filled){
 c.save();c.translate(x,y);c.scale(size/32,size/32);
 const d='M0 13 C-25 -4 -14 -21 0 -10 C14 -21 25 -4 0 13Z';
 path(c,d,filled?'#ff5650':'#53738b',filled?'#fff4de':'#8cacbf',2.8);
 if(filled)oval(c,-8,-7,3.3,1.8,'#fff8db',-.5);
 c.restore()
}
function bolt(c,x,y,k,col='#ffcd28'){
 c.save();c.translate(x,y);c.scale(k,k);path(c,'M-1 -20 H13 L5 -4 H16 L-9 22 L-4 4 H-15Z',col,'#fff8c9',3.5);c.restore()
}
const titles={cone:['跳过路锥','空格'],banner:['按住压弯','↓'],boxes:['连跳两次','空格 × 2'],
   slime:['跳过果冻','空格'],wing:['压弯躲开','↓'],rocket:['跳过导弹','空格']};
for(const [id,[kind,name]] of Object.entries(host.CoastDrive.critters))titles[id]=[name,titles[kind][1]];
for(const [id,config] of Object.entries(host.CoastDrive.traps))titles[id]=[config.label,titles[config.type][1]];
const sourcePt=new THREE.Vector3();
function view(canvas,rider){
 const c=canvas.getContext('2d',{alpha:true,desynchronized:false});
 const {coast}=makeSprites(),sky=extra.makeSky(document.getElementById('sky'));
 const drawRoute=host.RideDistricts.create(coast);
 const logo=document.getElementById('logo');
 const ambient=matchMedia('(prefers-reduced-motion: reduce)').matches?.45:1;
 const particles=[];
 let notice='',noticeAt=0,noticeLen=0,landAt=-7,injured=-7,headlight=-3,bonusAt=-5,bonus=0,celebrate=-1;

 function reset(){particles.length=0;notice='';landAt=injured=bonusAt=-6;celebrate=-1}
 function message(label,time,duration){notice=label;noticeAt=time;noticeLen=duration}
 function burst(x,y,n,shade,scale=1){
    const count=Math.round(n*ambient);
    for(let j=0;j<count;j++){
       const a=pi*2*(.565+.47*j/count),speed=(95+Math.random()*264)*scale;
       particles.push({x,y,vx:cos(a)*speed-85,vy:sin(a)*speed-45,d:.29+Math.random()*.34,age:0,col:shade[j%shade.length],r:scale*(4+Math.random()*10),fl:Math.random()<.47})
    }
 }
 function effect(kind,d,r){
   const t=r.time,{playerX:x,road:y}=r.k;
   if(kind==='jump'){burst(x-40,y-d.y-3,d.stage===1?8:14,d.stage===1?['#fffcea','#bee5ff']:['#ffea52','#fffbe4','#3ffbff'],1)}
   if(kind==='bank')burst(x-48,y-3,5,['#fff8e2','#bceaff'],.52);
   if(kind==='land'){landAt=t;burst(x-58,y-3,8,['#e5fcff','#fff4cc'],.68)}
   if(kind==='coin'){burst(x+d.x,y-d.y,5,['#ffce2a','#fff9b9'],.65)}
   if(kind==='item'){
     const color=extra.itemInfo[d.kind];
     burst(x+d.x,y-d.y,12,[color.light,'#fffde3',color.dark],.83);
     if(d.kind!=='speed')message(d.spare?'已有护盾  +50':d.kind==='shield'?'护盾 · 抵挡一次碰撞':'吸铁石 · 自动收集',t,1.12)
   }
   if(kind==='block'){
     burst(x,y-r.y-87,22,['#8feaff','#edffff','#5185ff'],1.24);
     message('护盾挡住了！',t,1.16)
   }
   if(kind==='sky'){
     celebrate=t+.24;message(d.mode.name,t,1.28);
     burst(x,y-r.y-56,19,['#ffce64','#fffefd','#f4a2fa'],1.15)
   }
   if(kind==='return')message(d.mode.name+'  +'+d.points+' 分',t,1.46);
   if(kind==='prize'){
     burst(x+d.x,y-d.y,9,['#fff5ab','#ffe664','#e49afa','#76ffff'],.85);
     if(d.prize==='star'&&d.combo>=2)message('接星 ×'+d.combo+'    +'+d.points,t,.51);
   }
   if(kind==='perfect'){celebrate=t+.32;message('全收集！  +'+d.points,t,.86)}
   if(kind==='boost'){burst(x,y-r.y-76,22,['#bafffb','#fff777','#fff'],1.68);celebrate=t+.24;message('海风冲刺！',t,1.16)}
   if(kind==='burst'){burst(x+d.x,y-d.y-60,21,['#ff9163','#ffdf73','#ffffff'],1.13)}
   if(kind==='hit'){injured=t;notice='';burst(x+d.x,y-d.y-53,19,['#fc5e3f','#fffdae','#ffe942'],1.21)}
   if(kind==='teach'&&!r.prompts().length){message(d.guest||d.type,t,1.3)}
   if(kind==='area'&&!(titles[notice]&&t-noticeAt<noticeLen))message(d.name+'   /   第 '+d.lap+' 圈',t,1.65);
   if(kind==='clear'){bonusAt=t;bonus=d.count}
 }
 function update(dt){
   for(let i=particles.length-1;i>=0;i--){
      const p=particles[i];p.age+=dt;if(p.age>p.d){particles.splice(i,1);continue}
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=704*dt;
   }
 }
 function sprite(o,cx,bottom,w,angle=0,flip=1){
   const h=w*rider.tall/rider.span;
   c.save();c.translate(cx,bottom-h*.43);c.rotate(angle);c.scale(flip,1);
   const source=o.source||rider.draw(o.t,o);
   // Draw the beam from the projected optical axis, including during a jump.
   const pt=rider.flat?null:rider.kit.lamp.getWorldPosition(sourcePt).project(rider.cam);
   const sx=pt?pt.x*w*.5:(rider.lamp.x-.5)*w;
   const sy=pt?(.93-rider.ground-pt.y*.5)*h:(rider.lamp.y+.43-rider.ground)*h;
   c.save();c.translate(sx,sy);c.rotate(.057+.104*(o.bank||0));
   const len=w*(o.desktop?.279:.36+.095*(o.boost||0)-.114*(o.bank||0));
   const lf=c.createLinearGradient(0,0,len,0);
   lf.addColorStop(0,'rgba(255,242,157,.47)');lf.addColorStop(.33,'rgba(255,246,178,.28)');lf.addColorStop(1,'rgba(255,247,192,0)');
   const ry=.037*w;
   c.beginPath();c.moveTo(0,-ry);c.lineTo(len,-ry-len*.18);c.lineTo(len,ry+len*.22);c.lineTo(0,ry);c.closePath();
   c.fillStyle=lf;c.fill();c.restore();
   c.drawImage(source,-w/2,h*(.43-rider.ground),w,h);
   const glow=c.createRadialGradient(sx,sy,0,sx,sy,w*.089);
   glow.addColorStop(0,'rgba(255,251,183,.52)');glow.addColorStop(.5,'rgba(255,211,91,.19)');glow.addColorStop(1,'rgba(255,245,158,0)');
   disc(c,sx,sy,w*.089,glow);
   c.restore();
 }
 function shadow(x,y,w,altitude=0){
   c.save();c.globalAlpha=.96-clamp(altitude/420,0,.74);
   oval(c,x,y,w*.382,w*.036,'#07325323');oval(c,x,y+.5,w*.337,w*.024,'#092a4650');
   if(altitude<8)for(const dx of [-.215,.244])oval(c,x+w*dx,y+dx*w*.012,w*.079,w*.012,'#0e223e96');
   c.restore()
 }
 // Project the actual tread shoulders. As the heading changes their screen
 // positions no longer match the fixed offsets used on the title screen.
 const roadPts=[new THREE.Vector3(),new THREE.Vector3()];
 function contactShadow(x,y,w,alt,bank,t){
   if(rider.flat){shadow(x,y,w,alt);return}
   const h=w*rider.tall/rider.span,{axles,contacts}=rider.kit;
   for(let i=0;i<2;i++){
      const p=roadPts[i].copy(contacts[i]).applyMatrix4(axles.matrixWorld).project(rider.cam);
      p.x=x+p.x*w*.5;p.y=y+(.5-rider.ground-p.y*.5)*h;
   }
   const [front,rear]=roadPts,mid=(front.x+rear.x)*.5,rx=(front.x-rear.x)*.5+w*.152;
   c.save();c.globalAlpha=.96-clamp(alt/420,0,.74);
   oval(c,mid,y,rx,w*.036,'#07325323');oval(c,mid,y+.5,rx*.88,w*.024,'#092a4650');
   if(alt<8){
      for(const p of roadPts)oval(c,p.x,p.y+1,w*.079,w*.012,'#0e223e96');
      if(bank>.04){
         c.translate(rear.x,rear.y+1);
         c.globalAlpha=ambient*bank;
         const fade=c.createLinearGradient(-139,0,0,0);
         fade.addColorStop(0,'#e7fbff00');fade.addColorStop(.65,'#dcfcffe2');fade.addColorStop(1,'#fffcec');
         c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-70,1,-142,-14*bank);
         c.quadraticCurveTo(-78,-4,0,-3);c.fillStyle=fade;c.fill();
         for(let i=0;i<3;i++){
            const k=(t*3.6+i*.3333)%1;
            c.globalAlpha=ambient*bank*(1-k);
            streak(c,-11-110*k,-3-12*k*k,-18-122*k,-4-14*k*k,'#fff9d9',2.1-k);
         }
      }
   }
   c.restore()
 }
 function menu(t,best){
    const d=163*sin(t*.54);
    coast(c,d,t,0,true);
    const w=531,x=302+4*sin(t*1.7),y=588;
    shadow(x,y,w);
    for(let i=0;i<9;i++){
       const p=t*2.4+i*.72,a=p%1;oval(c,x-144-109*a,573-a*19+7*sin(i*6.95),11*a+2,7*a+1,'rgba(253,254,233,'+(.72*(1-a))+')')
    }
    sprite({t,spin:t*2.75,wide:1,look:.05+.12*sin(t),turn:.055*sin(t*.79)},x,y,w);
    c.save();c.translate(804,183+3.6*sin(t*2.1));c.rotate(-.047);c.drawImage(logo,-303,-102,606,203);c.restore();
    for(let i=0;i<4;i++)twinkle(c,[561,705,1034,949][i],[116,57,273,92][i],(10+sin(t*3+i*1.77)*7),'#fffecf');
    c.save();c.translate(804,317);c.rotate(-.031);
    const label='六 站 环 游';
    rect(c,-130,-25,260,50,24,'#124a68ea','#fff9dc',3.7);
    paw(c,-98,0,.93,'#ffda57');paw(c,98,0,.93,'#ffda57',.2);
    type(c,label,0,1,28,'#ffffff',null);
    c.restore();
    if(best>0){rect(c,701,503,207,44,22,'#153956d9');type(c,'最远 '+best+' 米',804,526,24,'#fffbe9',null)}
    type(c,touch?'点屏幕跳跃   ·   连点二段跳':'空格跳跃   ·   连按二段跳   ·   按住 ↓ 压弯',813,617,touch?29:24,'#fffcea','#26435b',5);
 }
 function hud(r,t){
   const left=31,z=r.boost>0,k=r.k,bar=z?r.boost/r.k.boostSeconds:r.energy/r.chargeGoal;
   c.save();c.translate(left,27);
   rect(c,0,4,240,72,25,'#1139596c');
   rect(c,0,0,240,72,25,'#113858e6','#fffcec',3.5);
   for(let i=0;i<3;i++)heart(c,30+i*34,36,30,i<r.lives);
   streak(c,121,15,121,56,'#9fc5d0',2);
   type(c,''+r.metres,204,38,Math.min(32,Math.floor(119/String(r.metres).length)),'#fffef8',null,0,'right');
   type(c,'m',218,43,20,'#b8edf2',null);
   c.save();c.translate(265,0);
   rect(c,0,4,244,63,28,'#164266ef','#fffde8',3);
   coin(c,32,34,.019,1.095);
   type(c,''+r.coins,61,35,Math.min(26,Math.floor(82/String(r.coins).length)),'#ffde5f',null,0,'left');
   rect(c,124,22,101,24,10,'#081f36','#327294',2);
   if(bar>.01)rect(c,127,25,Math.max(4,95*bar),18,7,z?'#fff676':gradient(c,22,47,'#afff97','#21dac1'));
   bolt(c,124,33,.81,z?'#ff7a16':'#ffd22d');
   c.restore();
   if(t-injured<.34){c.globalAlpha=(.34-t+injured)*1.3;rect(c,0,0,115,72,21,'#ff4333');c.globalAlpha=1}
   c.restore();
   c.save();c.translate(38,129);
   if(!r.sky){
      const progress=(r.metres%r.k.section)/r.k.section;
      rect(c,-4,18,223,10,5,'#193d62ad');
      rect(c,-1,20,Math.max(6,217*progress),6,3,'#ffdc53');
      type(c,'×'+(r.speed/r.k.speed).toFixed(1),171,1,20,'#ffefaa','#16436e',4,'left');
   }
   type(c,r.area,0,0,24,'#fffcd9','#16436e',5,'left');
   type(c,r.sky?r.skyTag:r.challenge||'第 '+r.lap+' 圈',r.sky?140:90,1,20,r.sky?'#ffe269':'#fffeee','#16436e',4.5,'left',700);
   c.restore();
   extra.inventory(c,r);
   if(r.sky){
      c.save();c.translate(931,99);
      rect(c,-134,-17,192,34,17,'#384088dc','#fff6d8',2.3);
      rect(c,-125,-11,Math.max(1,176*r.sky/k.skySeconds),22,11,'#7cc7f991');
      extra.cloudBadge(c,-116,3,.76);
      type(c,Math.ceil(r.sky)+' 秒  ·  +'+r.bonusPoints, -20,1,20,'#fffdee','#363979',3);
      c.restore()
   }else{
      c.save();c.translate(986,98);
      const label='奖励还差 '+Math.max(0,r.nextSky-r.score)+' 分';
      rect(c,-204,-16,204,32,16,'#134566da','#c2edff',1.6);
      extra.cloudBadge(c,-184,3,.74);type(c,label,-86,1,18,'#fffbd8',null);
      c.restore()
   }
   type(c,r.score.toLocaleString('zh-CN')+' 分',980,57,30,cream,'#184570',5,'right');
   const hasPrompt=!r.sky&&r.prompts().length>0;
   if(notice&&t-noticeAt<noticeLen&&!hasPrompt&&!(r.trial&&r.time===0)){
      const next=titles[notice],s=clamp((t-noticeAt)*12,.1,1),fade=clamp((noticeLen-t+noticeAt)*8,0,1);
      c.save();c.globalAlpha=fade;c.translate(646,160);c.scale(.86+.14*s,.86+.14*s);
      if(next){
         rect(c,-158,-32,316,64,32,'#fff8e9','#163e55',3);
         rect(c,-148,-23,119,46,23,'#164368');
         const hint=touch?({'↓':'按住左侧','空格':'轻点','空格 × 2':'连点两次'})[next[1]]:next[1];
         type(c,hint||next[1],-89,0,24,'#ffefb2',null);type(c,next[0],55,1,29,'#153953',null);
      }else if(r.sky&&notice===r.skyTitle){
         const zoom=1+.045*sin((t-noticeAt)*pi*2);
         c.scale(zoom,zoom);c.rotate(-.035);
         extra.star(c,-168,0,18,-.18);extra.star(c,168,0,18,.18);
         type(c,notice,0,4,52,'#d56733','#423980',10);
         type(c,notice,0,0,52,'#fff577','#753f9d',6);
         type(c,r.bonus.goal,0,50,23,'#fff9e6','#4e498e',5);
      }else{type(c,notice,0,0,34,'#fffbd8','#0f5672',7)}
      c.restore()
   }
   if(hasPrompt)host.RideHazards.prompt(c,r,t);
   const b=(t-bonusAt);
   if(b<.8&&bonus>1){
     c.save();c.globalAlpha=clamp((.8-b)*4,0,1);type(c,bonus+' 连过',r.k.playerX+95,k.road-r.y-179-35*b,25,'#fff28c','#743926',5);c.restore();
   }
 }
 function gameplay(r,t,state,progress){
   const k=r.k,x=k.playerX,rd=k.road;
   const trauma=clamp(1-(t-injured)/.36,0,1),impact=clamp(1-(t-landAt)/.22,0,1),alt=r.y;
   const go=r.boost>0,spd=r.speed/k.speed;
   const s=state==='ready'?toStep(progress):1;
   const px=s*x+(1-s)*(-170),w=210;
   c.save();if(trauma>0)c.translate(6*cos(t*109)*trauma*ambient,5*sin(t*87)*trauma*ambient);
   const skyFade=r.sky?toStep(Math.min(r.trial?k.skySeconds:k.skySeconds-r.sky,r.sky)/.64):0;
   if(skyFade<1)drawRoute(c,r,r.dist+(s-1)*280,t,ambient);
   if(r.sky){
     if(r.bonus.id==='cloud')sky(c,r,t,skyFade);
     else host.RideRewards.sky(c,r,t,skyFade);
   }
   drawItems(c,r,t);
   if(go){
     c.save();c.globalAlpha=ambient;
     for(let i=0;i<27;i++){
        const a=(t*2.6+i*.339)%1,xx=1370-1560*a,yy=67+((i*226.77)%547);
        streak(c,xx,yy,xx+35+7*(i%12),yy-1,i%2?'#ffffcfba':'#aefffde0',1+i%3);
     }
     for(let j=0;j<3;j++){
       const grad=c.createLinearGradient(0,0,px+22,0);grad.addColorStop(0,'#ffffff00');grad.addColorStop(1,['#81ffff','#fcffcc','#ffb62b'][j]);
       streak(c,-5,rd-alt-66+j*15,px-45,rd-alt-65+j*15,grad,14);
     }
     c.restore()
   }
   const pose={t,spin:r.dist/24+progress*4.3,fall:clamp(-r.vy/800,-1,1),bank:r.bank,boost:go?1:0,land:impact,cheer:celebrate>t||trauma>.36};
   pose.source=rider.draw(t,pose);
   contactShadow(px-16*trauma,rd,w,alt,r.bank,t);
   extra.effects(c,px-16*trauma,rd-alt,t,r,false);
   for(const p of particles){
      c.save();c.globalAlpha=1-p.age/p.d;const radius=p.r*(1-p.age/p.d*.52);
      if(p.fl)twinkle(c,p.x,p.y,radius,p.col);else disc(c,p.x,p.y,radius*.66,p.col);c.restore()
   }
   c.save();if(r.hit>0&&state==='play'&&cos(r.hit*31)<-.4)c.globalAlpha=.62;
   const pitch=r.air?clamp(-.00024*r.vy,-.177,.135):0;
   const slope=pitch-trauma*.23+impact*.045*(r.bankHeld?0:1-r.bank);
   sprite(pose,px-16*trauma,rd-alt,w,slope);
   extra.effects(c,px-16*trauma,rd-alt,t,r,true);
   c.restore();
   if(go)for(let i=0;i<4;i++)twinkle(c,px+cos(t*6+i*pi/2)*107,rd-alt-78+sin(t*6+i*pi/2)*91,10+4*sin(t*12+i),'#fff699');
   c.restore();
   hud(r,t);
   if(state==='ready'){
     c.save();c.globalAlpha=clamp((1-progress)*7,0,1);c.translate(681,254);
     const size=.78+.26*toStep(progress*2.6);
     c.scale(size,size);c.rotate(-.043);c.drawImage(logo,-243,-81,486,162);
     type(c,(r.trial&&!r.sky?'练习  '+r.metres+' 米  ·  '+(r.speed/k.speed).toFixed(1)+' 倍速':r.area+'  ·  准备出发'),0,135,34,'#fffbe8','#143a58',7);c.restore()
   }
 }
 function frame(w,h,desk=false){
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h);
    if(desk)c.scale(w/244,h/226);else c.scale(w/1280,h/720);
    c.lineJoin=c.lineCap='round';c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 }
 function desk(t,dir,moving,shown,hover){
    const x=122,wd=215;
    oval(c,x,213,87,7,'#12243b38');
    sprite({t,desktop:true,wide:.35,turn:sin(t*.66)*.032,look:hover?-.2:.2,spin:moving,cheer:headlight>t},x,213,wd,0,dir);
    if(shown||hover){
       const yy=15+1.4*sin(3*t);
       rect(c,55,yy-11,136,25,13,'#fff7dc','#3d2d29',1.8);
       type(c,'点我去兜风！',123,yy+2,13.7,'#503727',null);
       path(c,'M117 '+(yy+14)+'l5 5 5 -5','#fff7dc','#40302a',1.8)
    }
    if(hover){
      disc(c,222,19,12,'#233345e6');
      streak(c,218,15,226,23,cream,2.15);streak(c,226,15,218,23,cream,2.15)
    }
 }
 return {frame,reset,menu,gameplay,desk,effect,update,particles,setRider:next=>{rider=next}}
}
host.rideView=view
})(window);
