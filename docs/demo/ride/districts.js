/* Painted parallax stages. Each repeat is a continuous strip. There are at most
 * two districts resident, even on an unbounded run. Artwork has an RNG stream
 * independent from gameplay and does not sample the system clock. */
(function(host){
'use strict';
const {sheet,rect,disc,oval,streak,paw,twinkle,gradient,path}=host.RideArt;
const {sin,cos,PI}=Math,tau=PI*2;
const palette={
 // sky, haze, horizon, far ridge, middle, foreground, road, curb, curb shade, lane
 3:['#72c8ef','#c8edfa','#fff2d5','#ada4cc','#7489af','#8f547b','#aa7890','#f38391','#bb4d62','#ffebaa'],
 4:['#f79bbc','#ffdbb7','#fff5cd','#ee947e','#c26e7d','#855264','#a96665','#7edecd','#3aa79c','#ffc878'],
 5:['#274579','#399eab','#cff7bc','#39868f','#216872','#254657','#416171','#85d7ac','#469e89','#fffbaa'],
 6:['#182c61','#5377c8','#ffc9b7','#878ada','#668cca','#263e72','#5773ab','#8de6f8','#4eaccd','#fff0b6'],
 7:['#251955','#8f55b5','#ffa197','#714ca5','#543a94','#271f52','#464178','#ff87b6','#bc468b','#53e8ea']
};
const wrap=(x,w)=>((x%w)+w)%w;
const seed=n=>()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296};
function at(c,x,y,s,fn){c.save();c.translate(x,y);c.scale(s,s);fn();c.restore()}
function haze(c,x,y,r,col){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');disc(c,x,y,r,g);
}
function cloud(c,x,y,s,shade){
 at(c,x,y,s,()=>{
   path(c,'M-113 0 Q-106 -15 -72 -13 Q-56 -51 -23 -33 C-15 -97 70 -83 66 -28 Q104 -32 119 0Z',shade);
   rect(c,-138,5,131,5,3,shade);rect(c,19,6,130,3,2,shade);
 });
}
function hills(c,w,y,h,f,cycles){
 c.beginPath();c.moveTo(0,520);
 for(let i=0;i<=240;i++){const x=i/240,a=tau*x;
   c.lineTo(w*x,y-h*(.55+.31*sin(cycles*a+.37)+.18*sin(a*(cycles+2)+1)+.06*cos(a*3)));
 }
 c.lineTo(w,520);c.closePath();c.fillStyle=f;c.fill();
}
function mountain(c,x,y,s,dark,lit,top){
 at(c,x,y,s,()=>{
  path(c,'M-286 0 Q-198 -18 -118 -84 L-75 -116 L-20 -177 Q-12 -186 -7 -182 L3 -185 L19 -176 L64 -133 Q159 -28 269 0Z',dark);
  path(c,'M-288 0 L-120 -84 L-20 -177 L-6 -180 L-17 -141 L-48 -104 L-59 -78 L-124 -42 L-100 -59 L-172 -24Z',lit);
  path(c,'M-93 -102 L-19 -179 Q-15 -185 -8 -183 L3 -185 L19 -177 L79 -115 L39 -137 L52 -112 L8 -148 L14 -121 L-10 -144 L-48 -104 L-39 -131 L-73 -109 L-68 -117Z',top);
 });
}
function candy(c,x,y,s,col){
 at(c,x,y,s,()=>{
  rect(c,-6,-142,12,147,5,'#fff4cd','#b57068',3);
  disc(c,0,-143,57,'#fffbdb');disc(c,0,-143,51,col);
  c.beginPath();for(let j=0;j<126;j++){
    const a=j*.108,r=2+.388*j;c.lineTo(r*cos(a),-143+r*sin(a));
  }
  c.lineWidth=11;c.strokeStyle='#fff3cb';c.stroke();
  oval(c,-22,-176,13,6,'#ffffffaf',-.5);disc(c,-34,-159,3.7,'#ffffffba');
 });
}
function pine(c,x,y,s,snow,night=false){
 at(c,x,y,s,()=>{
  rect(c,-7,-80,14,86,4,night?'#29284b':'#484656');
  for(let j=0;j<3;j++)at(c,0,-25-43*j,1-j*.174,()=>{
    path(c,'M-57 0 Q-26 -29 -9 -85 Q0 -100 9 -85 Q26 -30 57 0 Q26 22 -57 0',night?'#213360':'#357d81');
    path(c,'M-50 -6 Q-22 -36 -6 -88 L-3 -19 L-20 -28 L-15 -12 L-39 -18Z',night?'#4f6ca1':'#57b99b');
    if(snow){
      path(c,'M-54 -12 Q-28 -34 -7 -90 Q0 -105 7 -90 Q28 -34 54 -12 Q47 6 26 -10 Q23 4 4 -8 Q-6 5 -18 -9 Q-24 3 -43 -9 Q-64 -3 -54 -12Z','#9ac9f5');
      path(c,'M-52 -18 Q-28 -41 -7 -90 Q0 -105 7 -90 Q24 -52 39 -32 Q28 -20 11 -31 Q8 -18 -7 -26 Q-16 -11 -34 -23 Q-42 -12 -52 -18Z','#eaffff');
    }
  });
 });
}
function skyline(c,id,w,rand){
 const a=palette[id],night=id>4;
 rect(c,0,0,w,513,0,gradient(c,0,421,a[0],a[1],a[2]));
 if(night){
   for(let i=0;i<155;i++){
     const x=rand()*w,y=rand()*287,r=rand()*1.46;
     if(i%14===0)twinkle(c,x,y,r*4+3,'#fff9dc');
     else disc(c,x,y,r,'#fffcd9bf');
   }
   if(id===6){
     c.save();c.globalCompositeOperation='screen';
     for(let i=0;i<w;i+=2){
       const y=86+29*sin(i*.018)+53*sin(i*.0065)-12*cos(i*.027);
       const g=gradient(c,y-102,y,'#5ffec800','#60ebb736','#82fdd376','#76ffef0c');
       rect(c,i,y-102,2,102,0,g);
     }
     c.restore();
   }
 }
 const mx=id===6?784:921,my=id===7?212:153,r=id===7?99:id===4?79:56;
 haze(c,mx,my,r*2.9,'#fff1a986');disc(c,mx,my,r,gradient(c,my-r,my+r,'#fffee2','#ffe6a6',id===7?'#ff868e':'#fff3c6'));
 if(id===7)for(let i=0;i<6;i++)rect(c,mx-r,my+11+i*15,r*2,2+i,0,'#a853aa');
 if(id===6||id===5)for(const [dx,dy,k] of [[31,4,8],[15,15,12],[-39,-18,5]])disc(c,mx+dx,my+dy,k,'#fff7ce');
 if(id<6)for(let j=0;j<6;j++)cloud(c,106+j*224,72+rand()*173,.51+rand()*.71,id===5?'#acf7eb24':'#fffdf2a0');
 if(id===3){
   mountain(c,734,384,1.26,'#818fd0','#9fb7e5','#fffdf5');
   mountain(c,185,359,.65,'#9baadb','#b8c6ef','#fffdf5');
 }
 if(id===6){
   for(let j=0;j<4;j++)mountain(c,76+j*395,372,.87+rand()*.52,'#534f9b','#8ca2e6','#e7f4ff');
 }
 hills(c,w,421,108,a[3],3);
 hills(c,w,459,100,a[4],5);
}
function blossom(c,x,y,s,rand){
 at(c,x,y,s,()=>{
  const branch='#69465c';
  path(c,'M-21 0 Q-7 -74 -27 -114 L-93 -162 L-35 -132 L-61 -172 L-40 -155 L-7 -109 L18 -184 L14 -128 L68 -195 L61 -167 L90 -178 L41 -136 L13 -97 L12 -20 L29 0',branch);
  path(c,'M-16 -8 L-16 -93 L-5 -73 L-7 -24Z','#93647b');
  for(const [X,Y,R] of [[-71,-170,58],[45,-193,67],[-3,-160,52],[-31,-218,57],[94,-153,45]]){
    for(let n=0;n<23;n++){
      const a=n*2.4,r=R*Math.sqrt(n/24),k=R*(.3+.14*rand());
      disc(c,X+r*sin(a),Y+r*cos(a),k,'#ce6383');
    }
    disc(c,X,Y-8,R*1.12,'#f296a7');
    for(let n=0;n<55;n++){
      const a=n*2.4,r=R*Math.sqrt(n/52),k=R*(.11+.235*rand());
      disc(c,X+r*sin(a),Y-17+r*cos(a),k,n%4?'#ffb6c2':'#ffd1cb');
    }
    for(let j=0;j<38;j++)oval(c,X+R*(rand()*1.6-.78),Y+R*(rand()*1.55-1.15),2+rand()*2,2,'#fff4de',rand()*tau);
  }
 });
}
function shrine(c,x,y,s){
 at(c,x,y,s,()=>{
  for(const side of [-1,1]){
    rect(c,side*111-11,-212,22,218,1,'#c44140','#682e40',3);rect(c,side*111-8,-207,6,182,1,'#fa8350');
    rect(c,side*111-17,-38,34,42,3,'#364060');rect(c,side*111-15,-44,30,9,3,'#ffbe58');
    streak(c,side*67,-166,side*67,-143,'#693f44',4);
    oval(c,side*67,-126,17,24,'#ff6b4c');oval(c,side*67,-126,11,21,'#ffa154');
    rect(c,side*67-9,-151,18,6,2,'#53304a');rect(c,side*67-9,-106,18,7,2,'#53304a');
    paw(c,side*67,-124,.72,'#fff8d2',0);
  }
  rect(c,-147,-184,294,16,2,'#aa3142','#612b3e',3);rect(c,-146,-183,292,6,0,'#f47447');
  path(c,'M-166 -230 Q0 -202 166 -230 L150 -208 Q0 -182 -150 -208Z','#ea5a45','#7b3645',4);
  path(c,'M-179 -246 Q0 -215 179 -246 L166 -229 Q0 -201 -166 -229Z','#374160','#4a3453',4);
  rect(c,-17,-215,34,50,5,'#363757','#ffbf61',5);
  paw(c,0,-189,.87,'#ffdfa1',0);
 });
}
function bakehouse(c,x,y,s){
 at(c,x,y,s,()=>{
  const ink='#834057';
  rect(c,-123,-172,246,186,20,'#e5975a',ink,6);
  for(let j=0;j<10;j++){
   rect(c,-118,-163+j*15,236,5,2,'#b95a4142');
   for(let i=0;i<8;i++)disc(c,-99+i*28,-151+j*15,1.7,'#92443873');
  }
  for(const sign of [-1,1]){
   const X=sign*82;
   rect(c,X-27,-107,54,73,21,'#fce6be',ink,4);rect(c,X-22,-101,44,59,17,'#5ba2b5');
   streak(c,X,-102,X,-40,'#fff2cc',5);streak(c,X-24,-69,X+24,-69,'#fff2cc',5);
   rect(c,X-32,-42,64,11,4,'#ff95ae',ink,3);
  }
  rect(c,-32,-85,64,107,28,'#9f4048',ink,5);disc(c,19,-43,5,'#ffe295');
  path(c,'M-148 -128 Q-142 -200 -76 -220 Q-65 -264 6 -258 Q65 -263 71 -219 Q141 -196 148 -128Z','#ee6a82',ink,6);
  path(c,'M-143 -145 Q-110 -228 -57 -211 Q-13 -266 51 -224 L91 -204 Q125 -186 133 -157 Q115 -135 95 -173 Q75 -188 63 -159 Q46 -134 24 -176 Q7 -201 -9 -170 Q-23 -117 -54 -167 Q-77 -185 -90 -164 Q-112 -133 -143 -145Z','#fff0c6','#d97265',3);
  for(let i=-4;i<5;i++){
    const a=i*29;
    rect(c,a-14,-145,30,33,10,i%2?'#f35863':'#ffffd9',ink,2);
  }
  disc(c,0,-248,31,'#ce3651');disc(c,-6,-254,25,'#ff6261');oval(c,-12,-265,9,5,'#fff4e6',-.5);
  path(c,'M-1 -267 Q6 -303 37 -307',null,'#4f6d51',6);
  oval(c,19,-289,19,8,'#86c763',.47);paw(c,0,-107,1.48,'#fff2d7',.04);
 });
}
function fungus(c,x,y,s,blue){
 at(c,x,y,s,()=>{
   const top=blue?'#4be0ea':'#ff8b82',shade=blue?'#285bbc':'#af4677';
   haze(c,0,-114,164,blue?'#5fefef9c':'#ffcfa452');
   path(c,'M-29 0 Q-7 -68 -31 -138 H18 Q8 -56 40 0',gradient(c,-139,0,'#8b6fa3','#bbcfcc','#579293'),'#234e67',4);
   path(c,'M-98 -120 C-71 -211 -18 -218 0 -218 C35 -218 85 -188 98 -120 Q81 -86 0 -94 Q-83 -86 -98 -120Z',gradient(c,-212,-112,top,shade),'#324174',5);
   oval(c,0,-116,94,21,'#6e558c');oval(c,0,-120,95,17,'#ffe4a5');
   for(let i=-6;i<=6;i++)streak(c,i*7,-132,i*14,-110-4*Math.abs(i),'#ffb37e',3);
   for(const [dx,dy,R] of [[-58,-162,13],[-18,-185,16],[19,-160,11],[55,-176,7],[-33,-149,5],[67,-150,5]])oval(c,dx,dy,R,R*.72,'#ffe4bb',dx*.01);
   path(c,'M-29 -108 Q4 -126 23 -102 Q20 -80 25 -74 Q-4 -63 -22 -73Z','#e0e7bd');
   paw(c,1,-88,.92,'#78b4ae',.15);
 });
}
function hut(c,x,y,s){
 at(c,x,y,s,()=>{
   const ink='#3f3562';
   rect(c,-92,-139,184,152,7,'#ab5561',ink,5);
   for(let i=0;i<7;i++)rect(c,-90,-120+i*18,180,4,2,'#6a345f68');
   rect(c,41,-195,24,68,2,'#cb736a',ink,5);
   rect(c,35,-202,37,15,6,'#f0ffff',ink,3);
   path(c,'M-110 -128 L0 -218 L110 -128Z','#744264',ink,5);
   path(c,'M-119 -136 L-9 -231 Q0 -237 11 -230 L117 -137 Q122 -120 104 -119 L0 -198 L-105 -119 Q-121 -118 -119 -136Z','#afcaff',ink,4);
   path(c,'M-116 -139 L-8 -231 Q0 -236 11 -229 L115 -139 Q100 -127 73 -152 Q53 -147 51 -171 Q30 -162 21 -192 L-3 -212 L-60 -165 Q-62 -142 -76 -146 Q-99 -123 -116 -139Z','#f4feff');
   for(const dx of [-54,54]){
     rect(c,dx-22,-99,44,52,5,'#ffe486',ink,5);streak(c,dx,-98,dx,-47,ink,4);streak(c,dx-22,-75,dx+22,-75,ink,4);
     rect(c,dx-26,-50,52,10,5,'#faffff');
     haze(c,dx,-70,55,'#ffe27d89');
   }
   rect(c,-18,-72,36,80,6,'#503459',ink,4);paw(c,0,-48,.79,'#fac97c',0);
   disc(c,0,-148,21,ink);disc(c,0,-148,15,'#ffda87');twinkle(c,0,-148,15,'#ffffff');
 });
}
function block(c,x,y,w,h,rand,back){
 const base=back?'#583a94':'#35265e',right=back?'#774b9c':'#4a387e';
 rect(c,x,y-h,w,h,3,base);rect(c,x+w*.61,y-h,w*.39,h,2,right);
 const lit=rand()>.5?'#89dae8':'#ffad94';
 if(rand()>.52){rect(c,x+4,y-h-14,w*.46,14,1,right);streak(c,x+14,y-h-14,x+14,y-h-40,base,2);disc(c,x+14,y-h-40,2.4,'#ffaab3')}
 for(let j=0;j<h-20;j+=16)for(let i=6;i<w-9;i+=13){
  if(rand()>.55)rect(c,x+i,y-h+9+j,7,4,1,rand()>.75?lit:'#db9bd346');
 }
}
function sign(c,x,y,s){
 at(c,x,y,s,()=>{
  const ink='#332354';
  for(const k of [-1,1])rect(c,k*74-6,-142,12,159,1,ink);
  rect(c,-127,-223,254,131,25,ink,'#f178bb',6);
  rect(c,-119,-215,238,115,18,'#62408e','#faedce',2);
  at(c,-50,-151,1,()=>{
    const line='#7ff3ef';
    path(c,'M-41 -9 L-36 -48 L-11 -29 Q0 -32 9 -29 L36 -48 L43 -13 Q48 29 1 29 Q-48 28 -41 -9Z',ink,line,5);
    for(const k of [-1,1])oval(c,k*19,-3,5,10,'#fffaca');
    path(c,'M-9 11 Q-5 16 0 10 Q6 16 9 11',null,'#ff9bc7',3);
  });
  for(const xx of [25,59])path(c,'M'+xx+' -183 l24 24 -24 24',null,'#f9df75',10);
  twinkle(c,102,-211,21,'#fffbe7');twinkle(c,-90,-102,12,'#fffbe7');
 });
}
function background(c,id,w,rand){
 const a=palette[id];
 if(id===3){
    for(let j=0;j<7;j++)pine(c,96+j*238,432,.6+rand()*.5,false);
    shrine(c,464,422,.77);shrine(c,573,425,.57);
    blossom(c,1190,438,.89,rand);blossom(c,1370,447,.7,rand);
 }else if(id===4){
    for(let j=0;j<8;j++){
      const x=68+j*203,y=182+rand()*154;
      rect(c,x-48,y,96,260,48,j%2?'#f18683':'#9bdacc','#fff4ce',5);
      oval(c,x-19,y+29,19,9,'#fff7d4a8',-.64);
      for(let k=0;k<4;k++)disc(c,x+rand()*50-25,y+53+rand()*90,4,'#fff1b5');
    }
    candy(c,316,471,1.44,'#f1546c');candy(c,1235,430,1.21,'#73c7ca');
 }else if(id===5){
    for(let i=0;i<20;i++)pine(c,41+i*82,430,1.2+rand()*1.2,false);
    for(let i=0;i<8;i++)fungus(c,100+i*196,440,.3+rand()*.6,i%2);
 }else if(id===6){
    for(let j=0;j<18;j++)pine(c,31+j*90,444,.55+rand()*.58,true,true);
    hut(c,448,422,.81);hut(c,691,421,.56);hut(c,1125,443,.68);
    for(let i=0;i<2;i++){
      const x=820*i;
      path(c,'M'+x+' 156 q410 149 820 0',null,'#514880',3);
      rect(c,x-4,154,8,294,2,'#635389');
      const f=i?.36:.72,y=156+298*f*(1-f);
      at(c,x+f*820,y,1,()=>{
       rect(c,-3,-2,6,29,2,'#433e68');rect(c,-39,23,78,54,14,'#e46160','#343766',4);
       rect(c,-34,30,68,24,10,'#ffefbc');streak(c,0,29,0,56,'#6e4c69',4);paw(c,0,65,.55,'#fff3da');
      });
    }
 }else{
    for(let i=0;i<24;i++)block(c,i*69,462,73,122+rand()*188,rand,true);
    for(let i=0;i<16;i++)block(c,i*103,485,107,99+rand()*167,rand,false);
    at(c,391,432,1,()=>{
      for(const flip of [-1,1])streak(c,0,-283,34*flip,12,'#422f69',17);
      streak(c,0,-384,0,-267,'#472e72',7);disc(c,0,-382,6,'#fff3df');
      rect(c,-39,-266,78,57,21,'#392368','#f08dc7',5);rect(c,-54,-240,108,11,5,'#75dcf2');
    });
 }
 hills(c,w,472,60,id===6?'#cddffb':a[4],6);
}
// Atmospheric perspective is baked once into the distant strip. A gauzy
// edge light separates the warm landmarks from the collectable coins.
function finish(c,id,w,rand,near){
 c.save();c.globalCompositeOperation='source-atop';
 const hazeColor=palette[id][2];
 if(!near)rect(c,0,0,w,506,0,gradient(c,110,457,hazeColor+'08',hazeColor+'30',hazeColor+'5a'));
 else {
   rect(c,0,0,w,504,0,gradient(c,111,502,'#fff9ce28','#fff1cc00',palette[id][5]+'4f'));
   for(let j=0;j<1200;j++){
     const x=rand()*w,y=rand()*421+67;
     oval(c,x,y,rand()*1.54,.8,j%2?'#ffffed3b':'#38254229',rand()*PI);
   }
 }
 c.restore();
}
function streets(c,id,w,rand){
 const a=palette[id];
 if(id===3){
   shrine(c,557,494,1.03);
   for(const [x,k] of [[130,.88],[256,1.12],[858,.83],[1258,1.26],[1418,.91]])blossom(c,x,502,k,rand);
 }else if(id===4){
   for(const [x,k] of [[134,1.37],[266,.78],[632,1.16],[1114,1.53],[1191,.89],[1456,1.15]])candy(c,x,507,k,k>1.3?'#f56183':'#64d0c8');
   bakehouse(c,843,489,1.04);
 }else if(id===5){
   for(const x of [100,1037,1494]){
     at(c,x,456,1,()=>{
       path(c,'M-76 36 Q-19 -71 -35 -241 L-86 -306 L-16 -270 L10 -477 L49 -477 L32 -296 L110 -387 L102 -351 L25 -222 Q19 -100 67 26Z','#194764');
       path(c,'M-37 -48 Q-3 -108 -17 -231 L0 -188 L9 -277 Q19 -173 5 -80 L18 -117 L-6 -20Z','#276075');
       for(let j=0;j<20;j++)oval(c,-47+rand()*116,-430+rand()*57,38,17,j%2?'#276e79':'#235570',rand());
     });
   }
   for(const [x,s] of [[190,.96],[316,.54],[726,1.07],[887,.52],[1242,.89],[1383,.53]])fungus(c,x,500,s,x%3!==0);
 }else if(id===6){
   hut(c,345,486,1.04);hut(c,1194,489,.95);
   for(let i=0;i<14;i++)if(![2,3,10].includes(i))pine(c,71+i*113,497,i%3?1.07:.87+rand()*.785,true,true);
 }else{
   for(let i=0;i<4;i++){
     const x=205+i*410;
     streak(c,x-4,183,x-4,488,'#382b64',9);
     streak(c,x,181,x,478,'#e978be',4);
     rect(c,x-69,166,88,16,6,'#503675','#f7a3c8',4);
     rect(c,x-65,177,71,7,3,'#fffbd7');haze(c,x-36,189,53,'#fdf08d5c');
     c.save();c.globalAlpha=.12;path(c,'M'+(x-66)+' 184h74l83 249h-231Z','#fffbd3');c.restore();
   }
   sign(c,841,470,1);
 }
 hills(c,w,509,41,id===6?'#e5fcff':a[5],11);
 for(let j=0;j<63;j++){
   // Ground silhouettes repeat on the near strip.
   const x=30+j*25.5,y=490+rand()*10;
   if(id===7){rect(c,x,y-23,11,5,2,j%3?'#ed719b':'#40e5ff');continue}
   for(let k=-1;k<=1;k++)oval(c,x+k*7,y-9,7,13+rand()*13,id===6?'#c8e4ff':j%2?a[4]:a[5],.66*k);
   if(j%3===0)for(let k=0;k<5;k++)disc(c,x+sin(k*tau/5)*4,y-24+cos(k*tau/5)*4,4.3,id===5?'#8be6dc':j%2?'#ffc3d9':'#ffd695');
 }
}
function road(c,d,t,id){
 const a=palette[id],side=id===6?'#caeaff':id===5?'#578389':id===3?'#eca2a2':id===4?'#ffa684':'#594499';
 for(let x=-wrap(.84*d,171)-171;x<1282;x+=171){
   const post=id===6?'#5a5680':a[5];
   rect(c,x,445,172,11,2,post);rect(c,x,444,172,4,1,a[7]);
   rect(c,x+6,437,15,76,4,post);rect(c,x+7,440,6,61,3,a[8]);
   if(id===6)rect(c,x,433,27,12,6,'#ecfbff');
   else if(id===7||id===5){disc(c,x+13,429,8,a[9]);haze(c,x+13,429,23,a[9]+'99')}
 }
 rect(c,0,500,1280,220,0,gradient(c,500,689,a[5],a[6],a[6],a[5]));
 rect(c,0,499,1280,28,0,'#fff6d6');rect(c,0,511,1280,16,0,id===7?'#807cb4':'#ecc4ac');
 for(let x=-wrap(d,155);x<1282;x+=155){
   rect(c,x,500,78,11,0,a[7]);rect(c,x,511,78,16,0,a[8]);streak(c,x-1,500,x+1,528,'#34234266',1.3);
   if(id!==7)for(let i=0;i<6;i++)streak(c,x+i*24,568+7*i,x+i*24+17,567+7*i,'#fff5e31e',1.7);
 }
 rect(c,0,527,1280,8,0,'#32244955');rect(c,0,550,1280,4,0,'#fffbd1');
 for(let x=-wrap(d,272);x<1282;x+=272)rect(c,x,621,141,7,2,id===7?'#5be8ed':'#fff7c9');
 rect(c,0,650,1280,6,0,a[9]);rect(c,0,663,1280,3,0,a[9]);rect(c,0,679,1280,41,0,side);
 for(let x=-wrap(1.14*d,148);x<1282;x+=148)streak(c,x,679,x+13,720,a[5]+'88',3);
 rect(c,0,676,1280,6,0,'#fff6dc');
 if(id===7){
   for(let x=-wrap(1.2*d,300);x<1280;x+=300){
     for(let i=0;i<3;i++)path(c,'M'+(x+i*26)+' 687 l18 14 -18 14',null,i===0?'#ff82bb':'#66f6ff',6);
   }
 }else for(let x=-wrap(1.21*d,813);x<1280;x+=813)for(let i=0;i<3;i++){
   oval(c,x+i*31,727-3*i,23,32,id===6?'#efffff':i===1?a[4]:a[5],i*.74-.58);
   if(id!==6){disc(c,x+33*i,707,10,a[9]);disc(c,x+33*i-2,706,5,'#ff978c')}
 }
}
function floaters(c,d,t,id){
 for(let i=0;i<36;i++){
    const x=wrap(383*i-d*(.12+i%5*.048)+sin(t*1.7+i)*14,1325)-21;
    const y=wrap(149*i+t*(id===5?8:31+i%9)+cos(t*.8+i)*7,434)-10;
    if(id===5){
      const k=.55+.45*sin(t*2+i*4.1);
      disc(c,x,y,9,'#ddff9924');disc(c,x,y,4*k,'#faffaf');
    }
    if(id===3)oval(c,x,y,2.8,5.7,i%3?'#ffdeea':'#fff9fc',t*1.42+i);
    if(id===6)disc(c,x,y,1+i%4,'#f7fdfff0');
    if(id===4&&i%2===0)twinkle(c,x,y,4*(1+sin(i+t*3)),'#fffce7');
    if(id===7&&i%7===0)streak(c,x,y*.63,x-37,y*.63+13,'#ffe7efc5',1.85);
 }
}
function create(coast){
 const stages=new Map(),W=1640;
 function layer(id){
   if(stages.has(id))return stages.get(id);
   const rng=seed(3227+id*437);
   const b={sky:sheet(1280,514,c=>skyline(c,id,1280,rng)),
     far:sheet(W,508,c=>{background(c,id,W,rng);finish(c,id,W,rng,false)}),
     close:sheet(W,508,c=>{streets(c,id,W,rng);finish(c,id,W,rng,true)})};
   if(stages.size>=2){
     const first=stages.keys().next().value;
     for(const image of Object.values(stages.get(first)))image.width=1;
     stages.delete(first);
   }
   stages.set(id,b);return b;
 }
 function paint(c,id,d,t){
   if(id<3)return coast(c,d,t,id);
   const b=layer(id);
   c.drawImage(b.sky,0,0);
   for(const [img,k] of [[b.far,.092],[b.close,.407]]){
     const x=-wrap(d*k,W);
     c.drawImage(img,x,0,W+.4,508);c.drawImage(img,x+W,0,W+.4,508);
   }
   floaters(c,d,t,id);road(c,d,t,id);
 }
 // Reveal along the road. Clipping the crossfade at the moving meridian
 // avoids double images behind the rider. Obstacles never get faded.
 return function(c,r,d,t,ambient=1){
   const D=r.k.section*r.k.metre;
   const f=Math.min(1,Math.max(0,(r.dist-r.segment*D)/555));
   if(r.segment&&f<1&&ambient>.5){
     paint(c,r.region(r.segment-1),d,t);
     const x=1280*(1-f*f*(3-2*f));
     c.save();c.beginPath();c.rect(x,-11,1301,750);c.clip();paint(c,r.site,d,t);c.restore();
     const g=c.createLinearGradient(x-54,0,x+54,0);
     g.addColorStop(0,'#fff7d400');g.addColorStop(.5,'#fffee988');g.addColorStop(1,'#fff7d400');
     rect(c,x-54,0,108,720,0,g);
   }else paint(c,r.site,d,t);
 };
}
host.RideDistricts={create};
})(window);
