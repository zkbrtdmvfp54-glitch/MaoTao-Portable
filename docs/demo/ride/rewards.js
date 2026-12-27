/* Three non-lethal reward courses complement the double-paw cloud road.
   Prize positions come from Ride itself. Nothing here moves a hit target. */
(function(host){
'use strict';
const {sheet,disc,oval,path,twinkle,rect,gradient,streak,type,paw}=host.RideArt;
const {star}=host.RideExtras;
const {PI,sin,cos}=Math;
const atlas=new Map();
const wrap=(x,w)=>((x%w)+w)%w;
function ring(c,x,y,w,h,stroke,width,angle=0,start=0,end=2*PI){
  c.beginPath();c.ellipse(x,y,w,h,angle,start,end);c.lineWidth=width;c.strokeStyle=stroke;c.stroke()
}
function light(c,x,y,r,tint){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,tint);g.addColorStop(1,'#ffffff00');
  disc(c,x,y,r,g);
}
function cloud(c,x,y,s,col){
  c.save();c.translate(x,y);c.scale(s,s);
  path(c,'M-117 0 C-125 -22 -109 -33 -87 -33 Q-82 -60 -45 -51 C-31 -101 50 -89 49 -41 Q93 -50 91 -26 C134 -27 136 14 107 14 H-99Q-116 14 -117 0Z',col);
  c.restore();
}
// Draw the aurora once on the cached plate. Each narrow column samples a
// continuous curve, with a soft lower edge instead of stepped flat strips.
function aurora(c){
  const hues=['#7ff7ea','#9acaff','#bea5ff'];
  for(let band=0;band<3;band++){
    const hue=hues[band];
    const lightStrip=sheet(1,186,g=>{
       const wash=g.createLinearGradient(0,0,0,186);
       wash.addColorStop(0,hue+'00');wash.addColorStop(.48,hue+'10');
       wash.addColorStop(.85,hue+'36');wash.addColorStop(.92,hue+'49');wash.addColorStop(1,hue+'00');
       g.fillStyle=wash;g.fillRect(0,0,1,186);
    });
    c.save();
    for(let x=0;x<1280;x++){
       const f=x*.0093+band*.89;
       const base=384-97*band-x*(.119-band*.024)+sin(f)*46+sin(f*1.93-.7)*11;
       const h=166+cos(f*1.08)*37+sin(f*2.6)*7;
       c.globalAlpha=.73+.11*sin(x*.036+band)+.058*sin(x*.21);
       c.drawImage(lightStrip,x,base-h,1,h);
    }
    c.restore();
  }
  const stars=[[82,206],[145,172],[212,183],[262,154],[304,204],[363,176],[385,128]];
  c.save();
  for(let j=0;j<stars.length;j++){
    const [x,y]=stars[j];
    if(j)streak(c,...stars[j-1],x,y,'#ffeaca3b',1.55);
    disc(c,x,y,3,'#fff6e2ca');light(c,x,y,11,'#fff0bb61');
  }
  c.restore();
}
function skyPlate(id){
  if(atlas.has(id))return atlas.get(id);
  const art=sheet(1280,720,c=>{
    const night=id==='shower',rings=id==='rings';
    rect(c,0,0,1280,720,0,night?gradient(c,0,597,'#12143e','#533881','#c178a6'):
       rings?gradient(c,0,632,'#f8868c','#ffc38a','#ffecc2','#f8ad96'):gradient(c,0,535,'#291b62','#863aa9','#ff7d98'));
    if(rings){
      light(c,898,255,277,'#fffb9aca');disc(c,898,255,100,'#fff6ce');
      c.save();c.translate(960,883);
      for(let i=0;i<5;i++)ring(c,0,0,810-i*23,760-i*23,['#fd625b66','#ffcc5666','#fdf68866','#9fffd666','#85c5ee66'][i],23);
      c.restore();
      for(let i=0;i<14;i++)cloud(c,(i*389)%1480-80,238+(i*71)%215,.42+((i*31)%64)*.014,'#fff9e869');
    }else if(night){
      aurora(c);
      light(c,912,205,196,'#ffe3899a');
      path(c,'M934 117 A85 85 0 1 0 994 247 C923 266 873 179 934 117Z','#ffeba5','#ffd47c',3);
      for(let j=0;j<145;j++){
         const x=(j*359.72)%1280,y=(j*149.87)%416;
         disc(c,x,y,.55+j%4*.41,'#fff9e6a5')
      }
      for(let j=0;j<9;j++)cloud(c,j*169,520+42*sin(j*2),1.47,'#643b87');
    }else{
      c.save();c.translate(844,274);
      light(c,0,0,224,'#ff59c599');disc(c,0,0,123,gradient(c,-126,125,'#fff89d','#ff737a'));
      for(let i=0;i<8;i++)rect(c,-135,4+i*15,270,3+i*.85,0,'#aa49a3');c.restore();
      for(let i=0;i<28;i++){
        const x=i*49,h=110+118*(1+sin(i*33.85))*.92,y=540-h;
        rect(c,x,y,52,h,4,gradient(c,y,530,'#55307f','#24205b'),'#f080dd88',2);
        for(let j=1;j<4;j++)for(let k=0;k<h-30;k+=19)if(sin(k+i*41+j*4)>.25)
          rect(c,x+j*12-3,y+14+k,6,9,1,k%3?'#ff86e17a':'#70e4fa8e');
      }
    }
    const road=rings?['#e5715b','#ff996c','#df685b']:night?['#563986','#6653a7','#382962']:['#21144f','#482875','#26144f'];
    rect(c,0,528,1280,192,0,gradient(c,528,720,...road));
    for(const y of [534,644,654])streak(c,0,y,1280,y,rings?'#fff0b6':night?'#acd7ff':'#ff6ad9',y===534?6:3);
    if(!rings)for(let j=-10;j<=10;j++)streak(c,640+j*119,538,640+j*198,720,'#efc6ff38',1.5);
  },1);
  atlas.set(id,art);return art;
}
function sky(c,r,t,fade){
  const id=r.bonus.id,d=r.skyTime*r.rewardSpeed;
  c.save();c.globalAlpha=fade;c.drawImage(skyPlate(id),0,0,1280,720);
  if(id==='slide'){
    for(let i=0;i<56;i++){
      const x=wrap(i*25-d*.16,1400)-50;
      const h=(10+44*(.5+.5*sin(i*31.27+4*t)))*(1.08+.36*cos(t*15));
      rect(c,x,518-h,14,h,5,gradient(c,518-h,518,'#44ffed94','#ac56fca8'));
    }
  }else{
    for(let j=0;j<14;j++){
      const x=wrap(j*153-d*(j<7?.22:.51),1960)-261;
      cloud(c,x,456+sin(44*j+t*.46)*22+(j<7?0:67),j<7?1.06:1.69,
        id==='rings'?(j<7?'#ffe5d5':'#fff5de'):(j<7?'#8062af':'#ad89d4'));
    }
  }
  for(let j=0;j<40;j++){
    const x=wrap(j*191.7-d*.26,1360)-40;
    twinkle(c,x,78+wrap(j*97,373),4.2+3.9*sin(t*3.1+j),id==='slide'?'#fee3ff9a':'#fff8d3cd');
  }
  for(let i=0;i<10;i++)rect(c,wrap(i*146-d,1460)-120,614,85,6,3,id==='slide'?'#5bf8efad':'#fff1c396');
  if(id==='shower'){
    for(let j=0;j<7;j++){
      const x=wrap(192*j-t*199,1632)-73,y=85+wrap(j*157+t*53,200);
      streak(c,x,y,x+79,y-18,'#ffebde4d',2);disc(c,x,y,2.18,'#fff4ce');
    }
    for(let j=0;j<10;j++)cloud(c,wrap(188*j-d*.8,1880)-266,760+13*sin(j*3.2+t),1.24,'#b4b4ef');
  }
  if(id==='rings'){
    for(let j=0;j<10;j++)cloud(c,wrap(178*j-d*.95,1780)-238,767+7*sin(j*6+t),1.45,'#fff4e1');
  }
  c.restore();
}
function prize(c,o,x,y,t,r){
  c.save();c.translate(x,y);c.lineJoin=c.lineCap='round';
  if(o.missed)c.globalAlpha*=.3;
  const pulse=Math.sin(8*t+o.eta);
  if(o.prize==='ring'){
    const w=37+3*pulse,h=78;
    light(c,0,0,91,'#ffeb79bd');
    for(const [tint,weight] of [['#983c3890',19],['#fff6d2',16],['#f7a719',11],['#ffdd48',6]]){
      ring(c,0,0,w,h,tint,weight,.115);
    }
    ring(c,0,-1,w,h,'#fffeb0',4,.115,3.21,4.68);
    star(c,7,-76,17,.08*pulse);twinkle(c,-29,-48,8.5+3*pulse,'#ffffed');
    paw(c,0,2,1.51,'#a34a2a');paw(c,0,0,1.41,'#fffabe');
    if(o.y>310)type(c,'×2',0,-34,18,'#fffbed','#a95611',3);
  }else if(o.prize==='star'){
    const target=y-(r.k.road-o.y);
    if(!o.missed&&target<-30){
       c.save();c.globalAlpha*=.52;
       c.setLineDash([5,8]);streak(c,0,16,0,-target-8,'#ffdfbb80',2.3);
       oval(c,0,-target,20,5,'#fff3aa61');c.restore();
    }
    for(let i=-1;i<=1;i++)streak(c,-2+i*7,-8,34+i*11,-50-16*(i===0),'#ffe28780',8);
    light(c,0,0,57,'#ffc746ee');star(c,0,0,22+1.6*pulse,.28*sin(t*6+o.eta));
    twinkle(c,19,-12,6,'#fffff0');
  }else{
    const low=o.prize==='low',tint=low?'#3fe4ff':'#ff65bd',outline=low?'#06498b':'#a32567';
    light(c,0,0,43,low?'#64fffa92':'#ff9bfe8b');
    disc(c,0,0,21.5,'#fffbea');disc(c,0,0,19,outline);
    disc(c,0,-1.7,16,tint);
    c.scale(1,low?1:-1);
    path(c,'M-9 -4L0 4L9 -4',null,outline,6.5);path(c,'M-9 -5L0 3L9 -5',null,'#fffef6',4.8);
  }
  c.restore();
}
host.RideRewards={sky,prize};
})(window);
