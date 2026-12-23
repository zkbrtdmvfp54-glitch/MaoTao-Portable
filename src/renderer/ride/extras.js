/* Bonus route and encounters. Coordinates are in the same road space as coast.js. */
(function(host){
'use strict';
const {rect,disc,oval,streak,paw,twinkle,gradient,type,path,sheet}=host.RideArt;
const {clamp}=host.CoastDrive;
const {PI:pi,sin,cos}=Math,tau=2*pi;
const itemInfo={
 magnet:{light:'#ffa1a3',dark:'#da3066',edge:'#8f2743',name:'吸铁石'},
 speed:{light:'#ffec5b',dark:'#ff7e21',edge:'#a54a24',name:'加速'},
 shield:{light:'#7af7ff',dark:'#2476fb',edge:'#21539b',name:'护盾'}
};
function line(c,x,y,r,a,b,col,w){
 c.beginPath();c.arc(x,y,r,a,b);c.lineWidth=w;c.strokeStyle=col;c.stroke()
}
function halo(c,x,y,r,color){
 const light=c.createRadialGradient(x,y,0,x,y,r);
 light.addColorStop(0,color);light.addColorStop(1,'#fff0');disc(c,x,y,r,light)
}
function star(c,x,y,size,tilt){
 c.save();c.translate(x,y);c.rotate(tilt);c.scale(size/10,size/10);
 path(c,'M-2 -9Q0 -13 2 -9L4 -5 9 -4 Q13 -3 10 0L6 4 6 9 Q6 12 3 10L0 8 -5 10 Q-8 11 -7 7L-6 3 -10 0 Q-13 -4 -9 -4L-4 -5Z','#ffdc49','#bd6c25',1.8);
 oval(c,-2,-4,1.6,2.8,'#fff8c6',.4);c.restore()
}
function token(c,kind,x,y,k=1){
 const {light,dark,edge}=itemInfo[kind];
 c.save();c.translate(x,y);c.scale(k,k);
 disc(c,0,2,33,edge);disc(c,0,0,32,'#fff9db');disc(c,0,-.5,28,edge);
 disc(c,0,0,26,gradient(c,-25,24,light,dark));
 line(c,0,0,22.7,-2.62,-1.5,'#ffffff9f',3);
 if(kind==='magnet'){
   c.save();c.rotate(.47);c.translate(0,1);
   for(const [width,color] of [[14,'#922044'],[10.5,'#fff8e4'],[6,'#fb5253']]){
      c.beginPath();c.moveTo(-11,-12);c.lineTo(-11,1);c.arc(0,1,11,pi,0,true);c.lineTo(11,-12);
      c.strokeStyle=color;c.lineWidth=width;c.stroke()
   }
   for(const s of [-1,1]){
     rect(c,11*s-6,-16,12,10,2.5,'#ebfdff','#902843',1.9);
     rect(c,11*s-4,-14,8,3.5,2,'#66ccff');
   }
   path(c,'M-2 -22H5L0 -15H5L-5 -5L-2 -12H-6Z','#ffed58','#9b4635',1.25);c.restore()
 }else if(kind==='speed'){
   for(let i=0;i<3;i++)streak(c,-20-i%2*3,-8+7*i,-9-i%2*3,-8+7*i,'#fff7ac',2.6);
   path(c,'M1 -20H16L5 -5H18L-9 21L-4 5H-14Z','#fff687','#a9431e',3);
   path(c,'M3 -18H11L0 -2H11L-3 11L0 2H-10Z','#fffdeb');
 }else{
   path(c,'M0 -21Q10 -14 19 -14Q20 13 0 22Q-21 13 -19 -14Q-9 -14 0 -21Z','#fcfff1','#1761a3',2.2);
   path(c,'M0 -16Q7 -11 14 -11Q15 8 0 17Q-16 8 -14 -11Q-8 -11 0 -16Z',gradient(c,-15,16,'#47f7fb','#2864e7'));
   paw(c,0,0,.7,'#ffffed',0)
 }
 disc(c,19,-19,3,'#fffce6');c.restore()
}
function item(c,x,y,kind,t){
 const a=t*3.9+x*.0005,Y=y+sin(a)*4;
 c.save();
 halo(c,x,Y,57,itemInfo[kind].light+'bb');
 token(c,kind,x,Y,1.04+.04*cos(a));
 for(let i=0;i<3;i++){
    const v=a*.66+i*tau/3;
    twinkle(c,x+41*cos(v),Y+42*sin(v),3.8+3.2*sin(4*v),'#fff7bb')
 }
 c.restore()
}
function effects(c,x,y,t,r,front){
 const bank=r.bank,px=x-bank*7,py=y-86+bank*13,rx=102,ry=91-bank*11;
 if(!front&&r.magnet>0){
    c.save();c.translate(x+52,y-82);
    for(let i=0;i<3;i++){
       const q=(t*2.3+i/3)%1;
       c.globalAlpha=(1-q)*.83;
       line(c,0,0,50+q*67,-.56,.46,'#fe6297',3.9-1.8*q);
       line(c,0,0,54+q*67,-.51,.39,'#ffefd9',1.85);
    }
    c.restore()
 }
 if(!r.shield)return;
 c.save();c.translate(px,py);c.scale(rx/100,ry/100);
 if(!front){
    const tint=c.createRadialGradient(0,-5,46,0,0,100);
    tint.addColorStop(0,'#28faff02');tint.addColorStop(.79,'#41c7fa31');tint.addColorStop(1,'#78faffb0');
    disc(c,0,0,99,tint);
    line(c,0,0,100,0,tau,'#1475c586',4.8);
    line(c,0,0,99,0,tau,'#b6ffff',2.65)
 }else{
    const a=.16*sin(2*t);
    line(c,0,0,94,-2.91+a,-2.39+a,'#ffffffdf',3.3);
    line(c,0,0,94,-2.30+a,-2.2+a,'#fff',3);
    line(c,0,0,95,.13-a,.75-a,'#99ffff',3);
    twinkle(c,81,-53,5+2*sin(t*5),'#fff');
    twinkle(c,-70,69,4+3*cos(t*3),'#c4ffff')
 }
 c.restore()
}
function inventory(c,r){
 let x=586;
 for(const [id,value,limit] of [['magnet',r.magnet,r.k.magnetSeconds],['speed',r.boost,r.k.boostSeconds],['shield',r.shield,1]]){
   if(!value)continue;
   const color=itemInfo[id];
   c.save();c.translate(x,58);
   disc(c,0,0,30,'#123453bc');
   line(c,0,0,27,-pi/2,(-.5+2*value/limit)*pi,color.light,4);
   token(c,id,0,0,.66);
   rect(c,-23,16,46,21,10,'#173c5b',color.light,1.5);
   type(c,id==='shield'?'×1':Math.ceil(value)+'s',0,27,16,'#fffdf4',null);
   c.restore();x+=69
 }
}
function face(c,t,fly){
 const blink=(t+(fly?1.2:.36))%3.2<.11;
 for(const s of [-1,1]){
   const x=s*15;
   oval(c,x+s*8,2,7.8,4.2,'#ff90a3',.15*s);
   streak(c,x+s*6,1,x+s*5,3,'#ffc6bd',1.5);
   if(blink){path(c,'M'+(x-5)+' -3q5 -6 10 0',null,'#392954',3.1);continue}
   oval(c,x,-5,5.4,7.7,'#392548');oval(c,x,-1.3,3.2,2.9,fly?'#9565c8':'#168c98');
   disc(c,x-1.4,-8.3,2.26,'#fff');disc(c,x+1,-2.4,1.02,'#fff')
 }
 if(fly)path(c,'M-5 2 Q-1 4 5 2 Q3 12 -2 9 Q-5 8 -5 2Z','#ff7e96','#492652',2.15);
 else path(c,'M-6 2 Q-3 8 0 3 Q4 8 6 2',null,'#47284b',2.36)
}
function jelly(c,t,fly){
 const wave=sin(t*(fly?3.4:4.3)),tilt=sin(t*2.5);
 const edge=fly?'#683e9d':'#137581',high=fly?'#ffd6fd':'#cbffcf',low=fly?'#994feb':'#13c6b4';
 c.save();
 if(!fly)oval(c,0,1,46,7,'#183d5b51');
 c.translate(0,fly?-3-2.2*wave:0);
 c.scale(1-.036*wave,1+.046*wave);
 if(fly){
    for(const s of [-1,1]){
       c.save();c.translate(s*30,-28);c.scale(s*1.20,1.10);c.rotate(-.12+.5*sin(t*13.5));
       path(c,'M-2 0C8 -10 25 -26 31 -22C38 -17 28 -6 26 -5C33 -5 29 5 18 6Q21 13 7 12L-3 8Z','#fffdf4','#785aab',2.25);
       path(c,'M4 8Q25 -5 26 -16Q18 -7 12 -7L0 -1Z','#d5e8ff');
       path(c,'M10 6Q17 3 19 0',null,'#ffbb88',2);c.restore()
    }
 }
 // The two jelly bodies share a soft edge but have different silhouettes.
 const d=fly?'M-40 -24C-43 -39 -33 -64 -7 -67C16 -71 34 -58 38 -36Q44 -14 32 -6Q25 0 16 -5Q9 6 0 1Q-12 6 -19 -5Q-35 3 -40 -24Z':
  'M-44 -13C-47 -27 -37 -46 -29 -57C-20 -70 1 -76 17 -67C34 -62 38 -46 43 -31C52 -7 39 0 27 -1Q17 3 6 -1Q-5 3 -15 -1Q-42 5 -44 -13Z';
 path(c,d,gradient(c,-68,2,high,fly?'#ce90ff':'#61f5ce',low),edge,2.8);
 c.save();c.clip(new Path2D(d));
 oval(c,-2,-8,39,18,fly?'#f5b8ff9f':'#91ffdfb8');
 oval(c,14,-2,30,9,'#fff7c159');
 oval(c,-21,-48,11.5,5.4,'#ffffffdc',-.74);
 oval(c,-32,-34,3.5,2.7,'#fff9ed',-.7);
 for(const [x,y,a] of [[26,-44,3.5],[32,-36,1.9],[-33,-16,2.4],[19,-10,2.1]]){
    disc(c,x,y,a,'#fff8f786');disc(c,x-.5,y-1,a*.48,'#fffce6')
 }
 c.restore();
 c.save();c.translate(-2,-28);face(c,t,fly);c.restore();
 if(fly){
    star(c,2+tilt*2,-67,12,-.23+.09*wave);
    twinkle(c,36,-60,3.8+2.5*sin(5*t),'#fff5a8')
 }else{
    c.save();c.translate(-1,-69);c.rotate(.12*tilt);
    path(c,'M0 2Q-19 5 -19 -11Q-4 -15 1 -2Z','#8ce64a','#267744',2.1);
    path(c,'M1 0Q-1 -16 17 -18Q19 -2 1 1Z','#beef54','#267744',2.2);
    streak(c,-13,-8,0,.5,'#53a446',1.5);streak(c,2,-1,11,-11,'#63b54a',1.45);
    c.restore()
 }
 c.restore()
}
function warning(c,r,o,t){
 if(o.broken||o.passed||o.damaged||o.warnedAt==null||o.free)return;
 const y=r.k.road-o.track;
 const tip=o.w*.5,dx=r.offset(o),x=r.k.playerX+dx;
 const edge=clamp(x-tip,0,1280);
 if(edge<=0)return;
 c.save();c.translate(0,y);
 const pulse=.5+.5*sin((t-o.warnedAt)*16);
 c.globalAlpha=.7+.24*pulse;
 streak(c,0,0,edge,0,'#ff264b3d',17);
 streak(c,0,0,edge,0,'#ff1732',4.7);
 c.setLineDash([18,21]);c.lineDashOffset=230*t;
 streak(c,0,0,edge,0,'#fffdeb',1.9);c.setLineDash([]);
 if(!o.launched){
   c.globalAlpha=1;
   const secs=Math.max(0,(x-tip-1280)/(r.speed*o.factor));
   const q=1+pulse*.065;
   c.save();c.translate(1224,0);c.scale(q,q);
   disc(c,0,0,35,'#b31d47');disc(c,0,0,31,'#fff5e5');disc(c,0,0,27,'#ff4438');
   type(c,'!',0,3,44,'white',null);
   c.restore();
   rect(c,1121,-66,142,34,16,'#ba233deb','#fff9df',2);
   type(c,'导弹  '+secs.toFixed(1)+'s',1192,-49,19,'#fffbe7',null);
   for(let i=0;i<3;i++){
      c.save();c.translate(1165-i*23-pulse*5,0);
      path(c,'M5 -10 L-6 0 L5 10',null,'#fff6dc',8);
      path(c,'M5 -10 L-6 0 L5 10',null,'#f72e31',4.5);
      c.restore()
   }
 }
 c.restore()
}
function rocket(c,t){
 // The tail can flicker; the solid body stays centred on the telegraph.
 c.save();
 const plume=45+9*sin(t*49);
 c.translate(48,0);
 path(c,'M0 -14Q21 -11 36 -16L26 -9L'+plume+' 0L24 8L31 15Q9 10 0 14Z','#ff8522','#c94726',1.9);
 path(c,'M0 -8L'+(plume-11)+' 0L0 9Z','#fff18c');c.restore();
 for(const s of [-1,1]){
    c.save();c.scale(1,s);
    path(c,'M5 15Q38 45 42 29L41 9Z','#fc5362','#87294a',2.7);
    path(c,'M20 18L37 22L37 27Z','#ff9671');c.restore()
 }
 rect(c,31,-17,22,34,5,'#477494','#273856',2.6);
 for(let j=0;j<3;j++)streak(c,45,-10+j*10,51,-10+j*10,'#c3e6ee',2.8);
 path(c,'M-58 0C-48 -24 -8 -30 33 -19Q42 0 33 19C-8 30 -48 24 -58 0Z',gradient(c,-22,23,'#ffffff','#fff8dc','#f1b499'),'#782d44',2.8);
 path(c,'M-57 0Q-51 -13 -28 -20Q-19 0 -28 20Q-51 14 -57 0Z','#ff4b57','#96343e',2.2);
 oval(c,-40,-8,6,2.4,'#fff7c9',-.56);
 path(c,'M20 -21L29 -19Q37 -1 29 19L20 21Q28 0 20 -21Z','#ef4d5b');
 disc(c,-4,0,16,'#5c4159');disc(c,-4,0,13.2,'#81cffe');
 paw(c,-4,.4,.72,'#fffdf3',-.28);
 disc(c,1,-9,2.3,'#fff')
}
const cloudSheet=(size=.92)=>sheet(340,138,c=>{
 const parts=[[-4,113,36],[32,99,27],[77,84,49],[130,62,60],[177,88,50],[226,76,42],[282,104,50],[327,110,35]];
 for(let i=0;i<3;i++){
   c.fillStyle=['#a2c8fa','#dceafa','#fff9ee'][i];
   c.beginPath();
   for(const [x,y,r] of parts){
     const radius=r-i*3,cy=y-i*4;c.moveTo(x+radius,cy);c.arc(x,cy,radius,0,tau);
   }
   c.fill()
 }
},size);
function makeSky(image){
 const puffs=cloudSheet(1.3);
 const tile=sheet(960,170,c=>{
    rect(c,0,29,960,141,0,gradient(c,30,170,'#ffeb98','#fff8df','#bcf1ff','#9bb6f7'));
    for(let i=0;i<7;i++)rect(c,0,77+7*i,960,8,0,['#ff8796','#ffbd62','#ffe695','#92e39f','#67d2f6','#9c8dfd','#df9bf9'][i]);
    for(let j=0;j<10;j++){
       const x=j*96;
       for(const offset of [-960,0,960]){
         const q=x+offset,b=28+5*sin(j*7.1),s=16+(j%3)*3;
         disc(c,q,b+8,s+5,'#f3b37a');
         disc(c,q,b+6,s+5,'#fff2bf');disc(c,q,b+6,s,'#fffdf3');
         oval(c,q+42,40,43,22,'#ffce94');oval(c,q+42,37,43,21,'#fff5ce');oval(c,q+42,41,41,22,'#fffef2')
       }
    }
    rect(c,0,32,960,45,0,gradient(c,32,77,'#fffdf3','#fff','#e0efff'));
    rect(c,0,48,960,3,0,'#ffdb84');
    for(let i=0;i<8;i++){
       paw(c,120*i+36,63,.72,'#ffbc69',.28);
       streak(c,120*i+58,62,120*i+116,62,'#a2d8fb',2.3)
    }
 },1.45);
 const floating=sheet(255,171,c=>{
   for(const [x,y,r] of [[47,102,31],[144,70,63],[95,90,41],[194,92,38]]){
     disc(c,x,y,r,'#b5c6fa');disc(c,x-1,y-4,r-3,'#fff2ef');disc(c,x,y-9,r-7,'#fffbe9')
   }
   oval(c,119,91,79,29,'#fffbe9');oval(c,55,123,38,12,'#d2dcff');oval(c,97,119,55,18,'#e0eaff')
 },.8);
 return function sky(c,r,t,u){
    const d=r.dist,v=1-r.sky/r.k.skySeconds;
    c.save();
    // A curtain of clouds clears into a parallax layer. The road stays
    // on the gameplay baseline so the wheels, paws and hit tests agree.
    c.globalAlpha=clamp(u*1.6,0,1);
    c.drawImage(image,-10-138*v,-720*(1-u),1440,720);
    if(u<1){
       c.fillStyle=gradient(c,480-700*(1-u),720,'#fff0','#fff6e5','#ecf6ff');
       c.fillRect(0,0,1280,720)
    }
    for(let j=0;j<6;j++){
       const x=((j*317-d*.116+930)%1950+1950)%1950-300;
       const y=250+(j*107)%176+8*sin(t*.63+j)-210*(1-u),k=.42+(j%4)*.135;
       c.save();c.globalAlpha*=.47;c.drawImage(floating,x,y,255*k,171*k);c.restore()
    }
    for(let j=0;j<45;j++){
       const x=((j*257-d*.19)%1400+1400)%1400-60,y=95+(j*37.5%426);
       twinkle(c,x,y,Math.max(.2,(4+5*sin(t*2.76+j))*(j%2?.78:1)),'#fffde8')
    }
    for(let s=0;s<2;s++){
       const size=s?302:237,offset=d*(s?.62:.38);
       for(let x=-size-offset%size;x<1300;x+=size){
          c.drawImage(puffs,x,456+s*39+sin(x*.006)*7+95*(1-u),size+1,129);
       }
    }
    for(let x=-d%960;x<1280;x+=960)c.drawImage(tile,x,527+88*(1-u),961,170);
    for(let x=-(d*1.1)%304;x<1280;x+=304)c.drawImage(puffs,x,637+7*sin(x*.014),305,112);
    c.restore()
 }
}
function cloudBadge(c,x,y,s){
 c.save();c.translate(x,y);c.scale(s,s);
 path(c,'M-19 10C-35 8 -30 -11 -17 -9C-12 -25 10 -24 13 -9C28 -12 34 8 18 10Z','#fff9d8','#4374a8',2.5);
 path(c,'M-23 5Q6 4 22 4Q19 10 9 9H-16Q-20 9 -23 5Z','#afe8ff');
 star(c,0,-4,9,-.14);c.restore()
}
host.RideExtras={itemInfo,item,token,effects,inventory,jelly,warning,rocket,makeSky,cloudBadge,star};
})(window);
