// Direct Canvas port of SnowTale's makeBuddyNode, makeSnowplow, makeReindeer
// and makeChristmasGiftBox. Original paths, joint origins, palettes and motion
// periods are in SpriteKit points (+y up). See SnowTale-LICENSE.txt.
// Copyright (c) 2026 Shi Yike and SnowTale Contributors.
const rgb=(r,g,b,a=1)=>'rgba('+[r,g,b].map(n=>Math.round(n*255)).join(',')+','+a+')';
const white='#fff', tau=Math.PI*2;
const red=rgb(.88,.16,.22), green=rgb(.16,.62,.34), gold=rgb(.98,.80,.26);
const dark=rgb(.12,.12,.12), cheek=rgb(1,.62,.70,.74), snow=rgb(.99,.99,.99);
const paths=new Map();
const brushes=new WeakMap();

function brush(c){
  if(brushes.has(c))return brushes.get(c);
  const b={
    dot(x,y,r,color){
      c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill();
    },
    oval(x,y,w,h,color,angle=0){
      c.beginPath();c.ellipse(x,y,w/2,h/2,angle,0,tau);c.fillStyle=color;c.fill();
    },
    rect(x,y,w,h,r,color,angle=0){
      c.save();c.translate(x,y);if(angle)c.rotate(angle);
      c.beginPath();c.roundRect(-w/2,-h/2,w,h,r);c.fillStyle=color;c.fill();c.restore();
    },
    path(d,color,stroke,lineWidth){
      if(!paths.has(d))paths.set(d,new Path2D(d));
      const path=paths.get(d);
      if(color){c.fillStyle=color;c.fill(path);}
      if(stroke){c.strokeStyle=stroke;c.lineCap='round';c.lineWidth=lineWidth;c.stroke(path);}
    }
  };
  brushes.set(c,b);
  return b;
}

// Ping-pong actions in the original SKAction.sequence use linear timing.
function swing(t,duration,a,b) {
  return a+(b-a)*(1-Math.abs(1-(t/duration)%2));
}

export const buddyNames=['小狗','企鹅','麋鹿','姜饼人','北极熊','小精灵'];

export function drawBuddy(c,kind,t,paw=0,stride=0,tilt=0) {
  const {dot,oval,rect,path}=brush(c);
  const knees=Math.sin(stride)*1.75;
  const arm=(x,y,a=paw)=>{c.save();c.translate(x,y);c.rotate(a);};
  const head=(x,y)=>{c.translate(x,y);c.rotate(tilt);};
  c.save();
  switch(kind){
    case 0: { // puppy
      const fur=rgb(.98,.98,.98),shade=rgb(.89,.92,.97),ear=rgb(.93,.81,.68);
      arm(-11,12,swing(t,.18,.28,-.22));
      oval(-2,5,9,12,shade,.45);c.restore();
      oval(-6,3+Math.max(0,knees),8,5,shade);
      oval(-1,10,22,17,fur);
      oval(6,3+Math.max(0,-knees),8,5,fur);
      arm(7,11);oval(3,-2,8,5.5,fur);c.restore();
      rect(2,17,17,5,2.5,red);rect(-4,13,4.5,9,2,green,.22);
      head(3,24);
      for(const s of [-1,1])oval(s*10.5,0,7.5,11,ear,-.24*s);
      oval(0,0,22,19,fur);
      dot(-3.5,-2.2,2.4,cheek);dot(8.5,-2.2,2.4,cheek);
      dot(.2,1.5,1.5,dark);dot(6.8,1.5,1.5,dark);oval(4,-.6,3.4,2.4,dark);
      path('M-7 8 Q-3 19 -9 20 Q3 16 7 8 Z',red);
      rect(0,8,17,4.5,2.2,fur);dot(-9.5,20,3.2,fur);
      break;
    }
    case 1: { // penguin
      const navy=rgb(.14,.21,.36),orange=rgb(.98,.58,.14);
      oval(-4,2+Math.max(0,knees),8,4,orange);
      oval(0,15,24,26,navy);oval(2,13,16,18,snow);
      oval(6,2+Math.max(0,-knees),8,4,orange);
      arm(5,15,paw+swing(t,.28,.22,-.14));oval(5,-2,7,13,navy,-.35);c.restore();
      rect(1,22,19,4.5,2.2,red);rect(-4,17,4.5,8,1.8,gold);
      head(1,29);
      oval(0,0,20,18,navy);oval(2.5,-1.5,15,12,snow);
      dot(-1.5,-2.5,2.1,cheek);dot(7.5,-2.5,2.1,cheek);
      dot(.5,1,1.4,dark);dot(6.5,1,1.4,dark);
      path('M5 -.8 L11.5 -2.2 L5 -3.8 Z',orange);dot(-9,1,4.2,red);
      break;
    }
    case 2: { // reindeer
      const caramel=rgb(.58,.34,.18),cream=rgb(.93,.82,.66),antler=rgb(.92,.78,.42);
      dot(-11,13,4.2,cream);
      oval(-6,3+Math.max(0,knees),6,6.5,dark);
      oval(-1,11,23,17,caramel);oval(1,9,13,9,cream);
      oval(6,3+Math.max(0,-knees),6,6.5,dark);
      arm(7,10);oval(3,-2,6.5,5.5,caramel);c.restore();
      rect(2,18,15,4,2,green);dot(7,15.5,3,gold);
      head(3,25);
      for(const s of [-1,1]){
        rect(s*5,12,2.8,12,1.4,antler,-s*.25);
        rect(s*7.5,14,2.2,6,1.1,antler,-s*.8);
      }
      oval(0,0,20,18,caramel);oval(5,-3,12,9,cream);
      dot(.5,2,1.5,dark);dot(6.8,2,1.5,dark);dot(9.5,-1.2,3,red);
      break;
    }
    case 3: { // gingerbread
      const cookie=rgb(.72,.43,.21);
      oval(-5,4+Math.max(0,knees),8,7,cookie);
      oval(0,12,21,19,cookie);oval(5,4+Math.max(0,-knees),8,7,cookie);
      dot(2,14,2.2,red);dot(2,8.5,2.2,green);
      arm(8,13);oval(3,0,8,5.5,cookie);rect(4.5,0,2.2,5,1,snow);c.restore();
      oval(2,19,10,5,green);dot(2,19,2,red);
      head(1,27);oval(0,0,20,18,cookie);oval(0,7.5,14,5,snow);
      dot(-2.5,-2,2.1,cheek);dot(7.5,-2,2.1,cheek);
      dot(0,1.5,1.5,snow);dot(6,1.5,1.5,snow);
      dot(.4,1.5,.8,dark);dot(6.4,1.5,.8,dark);
      path('M0 -3.2 Q3.2 -6.2 6.5 -3.2',null,snow,1.6);
      break;
    }
    case 4: { // polarBear
      const fur=rgb(.98,.99,1),shade=rgb(.85,.91,.97);
      dot(-11,12,4.5,shade);oval(-6,3.5+Math.max(0,knees),9,6.5,shade);
      oval(0,11,24,19,fur);oval(6,3.5+Math.max(0,-knees),9,6.5,fur);
      arm(8,12);oval(3,-1,8,6,fur);c.restore();
      rect(1,19,19,5,2.5,red);rect(-4,14,4.5,9,2,red,.18);
      head(2,26);
      for(const s of [-1,1]){dot(s*8.5,7.5,4.2,fur);dot(s*8.5,7.5,2.2,shade);}
      oval(0,0,22,19,fur);oval(3.5,-2.2,11,8,shade);
      dot(-3.2,-2,2.3,cheek);dot(8.5,-2,2.3,cheek);
      dot(.2,1.6,1.5,dark);dot(6.8,1.6,1.5,dark);oval(4.2,-.8,3.8,2.8,dark);
      path('M-7 7 Q0 19 7 7 Z',green);
      rect(0,7.2,15,3.8,1.8,gold);dot(0,15.5,3.2,fur);
      break;
    }
    case 5: { // elf
      const skin=rgb(.99,.85,.74),boots=rgb(.36,.20,.12);
      oval(-4.5,2.5+Math.max(0,knees),8,4.5,boots);
      path('M-10 5 L-7 20 L7 20 L10 5 Z',green);
      rect(0,11,17,3.2,1,dark);rect(1.5,11,4.5,4.2,.8,gold);
      oval(5.5,2.5+Math.max(0,-knees),8.5,4.5,boots);oval(0,19,18,6,red);
      arm(7,15);oval(2,-1,7.5,4.5,green);dot(5.5,-1,2.6,red);c.restore();
      head(.5,27);
      path('M7 -1 L13.5 3 L7 3.5 Z M-7 -1 L-13.5 3 L-7 3.5 Z',skin);
      oval(0,0,18,16.5,skin);
      dot(-2.8,-2,2,cheek);dot(6.6,-2,2,cheek);
      dot(-.6,1.2,1.4,dark);dot(5,1.2,1.4,dark);
      path('M0 -2.8 Q2.5 -5.2 5 -2.8',null,dark,1.3);
      path('M-8 6 Q-2 18 -10 19 Q4 15 8 6 Z',green);
      rect(0,6.5,17,4,2,red);dot(-10.5,19,2.7,gold);
      break;
    }
  }
  c.restore();
}

// SnowScene+Festive.swift, makeSnowplow(style:). The colours below are
// taken from the original seven-component palette of each vehicle.
const plowPaint=[
  [rgb(0.98,0.76,0.14),rgb(0.85,0.6,0.08),rgb(0.16,0.18,0.22),rgb(1,0.45,0.08),rgb(0.66,0.84,0.98),rgb(0.76,0.8,0.86),rgb(0.52,0.56,0.62)],
  [rgb(0.86,0.16,0.2),rgb(0.96,0.78,0.24),rgb(0.14,0.54,0.3),rgb(1,0.86,0.28),rgb(0.72,0.9,1),rgb(0.94,0.8,0.36),rgb(0.72,0.52,0.14)],
  [rgb(0.74,0.44,0.22),rgb(0.99,0.97,0.94),rgb(0.9,0.22,0.28),rgb(1,0.46,0.62),rgb(0.76,0.92,0.98),rgb(0.98,0.95,0.92),rgb(0.88,0.22,0.28)],
  [rgb(0.32,0.72,0.96),rgb(0.86,0.96,1),rgb(0.2,0.48,0.8),rgb(0.68,0.94,1),rgb(0.9,0.98,1),rgb(0.82,0.94,1),rgb(0.42,0.72,0.92)]
];
export const plowNames=['经典工程黄','圣诞红快车','姜饼糖果车','冰晶雪橇铲'];
export function drawPlow(c,style,t,wave=0){
  const {dot,rect,path}=brush(c);
  const [body,trim,accent,beacon,glass,blade,edge]=plowPaint[style];
  c.save();c.translate(0,swing(t,.09,0,.8));
  if(style===1){
    rect(-24,27,11,10,1.5,rgb(.14,.60,.34));rect(-24,27,2.5,10,0,trim);
    rect(-11,28,12,12,1.5,trim);rect(-11,28,2.5,12,0,body);
  }else path('M-32 24 Q-18 31 -4 24 Z','#fafafa');
  rect(-18,16,32,16,3.5,body);
  if(style===0||style===2){
    for(const x of [-27,-19,-11])rect(x,13,3.5,9,1,accent,-.38);
    if(style===2){
      rect(-18,23,32,3,1.5,trim);
      for(const x of [-26,-18,-10])dot(x,20,1.8,x===-18?'#34c759':accent);
    }
  }else if(style===1){
    rect(-18,16,32,3,1.2,trim);
    c.beginPath();c.arc(-18,16,4.5,0,tau);c.strokeStyle=accent;c.lineWidth=2.4;c.stroke();
    dot(-18,20,1.3,body);
  }else{
    rect(-18,16,32,3.5,1.5,trim);
    for(const x of [-25,-18,-11])dot(x,16,1.6,white);
  }
  rect(11,19,24,22,4.5,body);rect(11,29.2,23,3.5,1.7,trim);rect(15,22,12,10,2,glass);
  c.save();c.shadowBlur=4.5;c.shadowColor=beacon;
  c.globalAlpha*=.38*swing(t,.26,.95,.16);
  dot(12,33.5,6.5,beacon);c.restore();
  rect(12,32.5,5.5,4.2,1.5,beacon);
  rect(28,6,14,3.5,1.5,edge);
  if(style===3){
    for(const x of [-20,14])rect(x,5,3,6,1,trim);
    path('M-35 2 L24 2 Q30 2 31 8',null,trim,3.2);
  }else{
    rect(-4,7,60,5,2,rgb(.16,.18,.22));
    const tire=rgb(.12,.13,.15);
    for(const x of [-20,14]){
      dot(x,5.5,5.5,tire);dot(x,5.5,2.3,rgb(.62,.66,.72));
      rect(x,5.5,3.5,1,0,tire,-tau*t/.45);
    }
  }
  path('M32 18 Q34 7 39 .5 L35 .5 Q31 7 29 17 Z',blade,edge,.8);
  if(wave>.6){
    const w=18+wave*1.5,h=5+wave*.72;
    c.beginPath();c.moveTo(37,0);
    c.quadraticCurveTo(37+w*.15,h*.9,37+w*.45,h);
    c.quadraticCurveTo(37+w*.78,h*.65,37+w,0);c.closePath();
    c.fillStyle='rgba(252,252,252,.97)';c.strokeStyle='rgba(199,217,245,.7)';
    c.lineWidth=.6;c.fill();c.stroke();
  }
  c.restore();
}

// makeReindeer(withSanta: true). Each reindeer's legs run on a different phase.
const brown=rgb(.48,.27,.13),darkBrown=rgb(.34,.18,.09),midBrown=rgb(.41,.22,.11);
const antler=rgb(.24,.12,.06),cream=rgb(.9,.76,.56),scarlet=rgb(.88,.12,.14),brass=rgb(.96,.74,.22);
const team=[[12,-2,.82,darkBrown,.10],[34,9,.78,midBrown,.04],[84,4,.76,darkBrown,.12],[128,15,.74,brown,0]];

function deer(c,color,lead,t){
  const {dot,oval,rect,path}=brush(c);
  path('M-31 5 L-47 13 L-42 -2 Z',cream);
  for(const x of [29,41]){
    rect(x,33,3,24,1.5,antler,.12);
    rect(x-5,32,2.5,13,1.2,antler,-.85);
    rect(x+5,38,2.5,13,1.2,antler,.8);
    rect(x-5,44,2.5,13,1.2,antler,-.75);
  }
  for(const [i,x] of [-24,-9,9,24].entries()){
    const a=i%2?-.72:.72;
    c.save();c.translate(x,-10);c.rotate(swing(Math.max(0,t-i*.025),.17,a,-a));
    rect(0,-11,5,26,2,color);c.restore();
  }
  oval(-2,0,67,34,color);oval(1,-6,43,14,rgb(.76,.56,.35));
  oval(35,11,27,31,color);oval(28,24,9,14,cream);
  rect(25,4,11,22,4,scarlet,-.35);dot(31,-5,3.4,brass);
  oval(50,5,25,14,cream);dot(42,15,2.1,antler);
  if(lead){
    c.save();c.shadowColor=scarlet;c.shadowBlur=6;
    dot(63,6,8,rgb(.88,.12,.14,.28));c.restore();dot(63,6,4.4,scarlet);
  }else dot(62,6,2.8,darkBrown);
}

export function drawSleigh(c,t){
  const {dot,oval,rect,path}=brush(c);
  c.save();c.translate(0,swing(t,.45,0,5));c.rotate(swing(t,.45,.04,-.04));
  c.save();c.shadowBlur=18;c.shadowColor='#ffcc62';
  oval(-10,8,240,92,rgb(1,.84,.38,.14));c.restore();
  c.lineCap='round';c.lineWidth=1.6;c.strokeStyle=brass;c.beginPath();
  for(const [x,y,k] of team){
    c.moveTo(-46,12);c.quadraticCurveTo((x-46)*.5,y-6,x+28*k,y+8*k);
  }
  c.stroke();
  for(const [x,y,k,tone,phase] of team){
    c.save();c.translate(x,y);c.scale(k,k);deer(c,tone,x===128,t-phase);c.restore();
  }
  path('M-132 -31 C-112 -38 -64 -38 -42 -31 Q-22 -32 -24 -14',null,brass,5);
  for(const x of [-108,-52])rect(x,-23,4,18,2,brass);
  oval(-102,18,34,34,rgb(.56,.36,.18));
  for(const [x,y,w,h,color,ribbon] of [[-108,31,15,14,rgb(.12,.48,.25),brass],[-94,29,14,16,cream,scarlet]]){
    rect(x,y,w,h,2,color);rect(x,y,4,h,0,ribbon);rect(x,y,w,4,0,ribbon);
  }
  path('M-130 12 Q-88 4 -44 10 Q-36 -8 -34 -19 L-116 -19 Q-129 -4 -130 12 Z',scarlet);
  rect(-124,22,11,56,5.5,rgb(.66,.08,.1),-.14);
  oval(-86,-12,78,18,'#00000047');
  c.save();c.translate(-66,20);
  oval(-1,-2,32,30,scarlet);rect(4,-2,5.5,24,2.5,white);oval(0,10,24,8,white);
  rect(-1,-6,28,5.5,2,'#1a1a1a');rect(4,-6,7.5,6.5,1.2,brass);
  dot(1,16,10.5,rgb(.99,.82,.72));
  for(const x of [2.5,8.5])dot(x,14,2.6,rgb(.88,.12,.14,.45));
  oval(3,7,22,18,white);oval(5,2,14,11,white);oval(6,12,13,5,white);
  for(const x of [2,7.5])oval(x,21,4.5,2,white);
  for(const x of [2.8,7.5])dot(x,18.5,1.4,'#242424');
  dot(7.8,15.2,2.4,scarlet);
  path('M-9 21 L11 21 Q-2 38 -16 31 Z',scarlet);rect(1,21,22,6,3,white);dot(-16,31,4,white);
  rect(15,4,17,6.5,3,scarlet);dot(24,4,3.8,white);
  c.translate(-4,8);c.rotate(swing(t,.42,.25,-.18));
  rect(-6,6,15,6,3,scarlet);dot(-13,11,3.5,white);c.restore();
  rect(-86,9,86,5.5,2.8,brass);rect(-84,10.5,68,2.5,1.2,rgb(1,.94,.72,.85));
  c.restore();
}

const presents=[
  [18,16,rgb(.86,.14,.18),rgb(.94,.22,.24),rgb(.98,.8,.24),white],
  [21,15,rgb(.11,.50,.28),rgb(.16,.58,.34),rgb(.9,.18,.22),rgb(.98,.86,.4)],
  [16,19,rgb(.96,.76,.28),rgb(1,.84,.38),rgb(.84,.12,.18),white],
  [20,18,rgb(.96,.95,.92),rgb(.90,.16,.22),rgb(.14,.56,.32),rgb(.90,.16,.22)]
];
export function drawGift(c,style){
  const [w,h,box,lid,ribbon,color]=presents[style];
  const {dot,rect,oval}=brush(c);
  c.save();c.translate(0,h*.5);
  c.strokeStyle='#00000029';c.lineWidth=.6;
  rect(0,0,w,h,2.5,box);c.stroke();
  rect(0,h*.5-1.8,w+2.4,4.5,1.5,lid);c.stroke();
  c.save();c.globalAlpha*=.75;
  for(const s of [-1,1])dot(w*.26*s,-h*.14,1.4,color);
  c.restore();
  rect(0,0,3.6,h+2.4,0,ribbon);rect(0,-1,w+1.8,3.2,0,ribbon);
  for(const s of [-1,1]){
    oval(s*3.5,h*.5+2.6,6.5,4.2,ribbon,-s*.35);c.lineWidth=.5;c.strokeStyle='#ffffff59';c.stroke();
  }
  dot(0,h*.5+1.8,2,ribbon);c.restore();
}

// SnowScene+Buddies.swift, makeMiniPrizeNode(kind:).
export function drawPrize(c,kind){
  const {dot,rect,oval,path}=brush(c);
  const scarlet=rgb(.90,.16,.22), brass=rgb(.98,.80,.24), brown=rgb(.62,.38,.20);
  dot(0,0,12,rgb(1,.88,.42,.34));
  switch(kind){
    case 0:
      dot(0,1,5.8,brown);
      for(const sign of [-1,1]){
        dot(sign*4.6,6.2,2.3,brown);
        dot(sign*2,2.4,1,dark);
      }
      oval(0,-5.2,7,3.2,scarlet);
      break;
    case 1:
      path('M-1 -7 V4 A3.2 3.2 0 0 0 5.4 4',null,white,3.4);
      for(const y of [-4,0,4])rect(-1,y,3.6,1.8,.6,scarlet);
      break;
    case 2:
      c.beginPath();
      for(let i=0;i<10;i++){
        const a=i*Math.PI/5-Math.PI/2,r=i%2?3.6:8.2;
        c.lineTo(Math.cos(a)*r,-Math.sin(a)*r);
      }
      c.closePath();c.fillStyle=brass;c.fill();
      break;
    default:
      dot(0,-5.2,2,scarlet);
      path('M-6 -4 Q-5 5 0 6 Q5 5 6 -4 Z',brass);
      oval(0,6.2,7,3,scarlet);
  }
}

export function drawChute(c,age){
  const {dot,path}=brush(c);
  const k=age<.14?.15+.93*age/.14:Math.max(1,1.08-.8*(age-.14));
  c.save();c.scale(k,k);
  path('M0 18 L-19 38 M0 18 L-7.5 38 M0 18 L7.5 38 M0 18 L19 38',null,rgb(.96,.96,.96,.72),1);
  const trim=rgb(.98,.82,.3);
  path('M-22 38 Q0 66 22 38 Q16.5 41 11 38 Q5.5 41 0 38 Q-5.5 41 -11 38 Q-16.5 41 -22 38 Z',
    rgb(.88,.16,.22,.96),trim,1.2);
  path('M-8.5 38.5 Q0 65 8.5 38.5 Z',rgb(.98,.96,.92,.96));
  dot(0,53,2.6,trim);c.restore();
}
