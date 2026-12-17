import { TAU, blend, randomSequence } from '../fishing/fishing/shapes.js';
import { arc, block, cream, rim, turn } from './craft.js';

const {sin,cos}=Math;
const fruit={
  citrus:'#ff9927',lime:'#9bc64c',grape:'#ff7863',kiwi:'#9ac345',lemon:'#ffe054',blood_orange:'#fc5536'
};
const bits={
  pearl:'#40212a',sesame:'#342833',lychee:'#fff4e7',blueberry:'#4b4077',purple:'#7e4487',
  plum:'#a31e4e',taro:'#cc9ec7',malt:'#71371c',passion:'#512e28',roast:'#ad4b11',
  watermelon:'#fa5960',pudding:'#ffd35f',pine:'#ffd455',mango:'#ffb526',peach:'#ffb99e',berry:'#e13842'
};

function fruitWheel(s,art){
  const c=fruit[art],kiwi=art==='kiwi';
  s.disc(.061,.067,-.023,.224,.224,kiwi?'#6a903c':cream,0,36);
  s.disc(.061,.071,-.023,.199,.199,c,0,36);
  for(let j=0;j<10;j++){
    const a=j*TAU/10;
    if(kiwi)s.disc(.061+.099*cos(a),.077,-.023+.099*sin(a),.021,.009,'#392820',-a);
    else s.tube([[.061,.073,-.023],[.061+.2*cos(a),.073,-.023+.2*sin(a)]],.007,cream,6);
  }
  s.disc(.061,.078,-.023,.053,.041,cream);
}

function shake(s,art){
  const drizzle={caramel:'#bb6925',strawberry:'#e95372',violet:'#694188'};
  const m=art==='matcha'?'#d6ecac':art==='violet'?'#f1ddf9':'#fff4db';
  // The spiral rests on the drink rather than spreading past the rim.
  const path=arc(92,u=>[.29*(1-u)*cos(TAU*3*u),.046+.257*u,.29*(1-u)*sin(TAU*3*u)]);
  s.tube(path,path.map((_,i)=>.111-.074*(i/(path.length-1))**3),m,10);
  if(drizzle[art])s.tube(arc(80,u=>[.329*(1-u)*cos(17*u),.126+.249*u,.329*(1-u)*sin(17*u)]),.022,drizzle[art],7);
  if(art==='cookie'||art==='penguin'){
    const p=art==='penguin';
    turn(s,0,0,[[.29,0,'#582617'],[.29,.161,'#582617'],[.353,.161,p?cream:'#6b3629'],[.353,0,p?cream:'#8d4933']],20);
    if(p){
      s.disc(0,.36,0,.132,.137,'#52332f');
      for(const k of [-1,1]){
        s.disc(k*.038,.37,.012,.062,.084,cream);
        s.disc(k*.043,.38,-.018,.012,.019,'#38222c');
      }
      s.disc(0,.38,.023,.024,.014,'#f79329');
    }else for(let j=0;j<10;j++)s.blob([.118*cos(j*2.4),.354,.092*sin(j*2.4)],.021,'#421e18',1);
  }else if(art==='vanilla'){
    for(const k of [-1,1])s.pole([.104,.072,-.05],[.22+k*.052,.438,-.125],.016,'#542d1a',.01,7);
  }else if(art==='banana'){
    for(const k of [-1,1]){
      s.disc(k*.096,.31,.015,.094,.085,'#ffdd74');
      s.disc(k*.096,.316,.015,.063,.059,'#fff4c0');
      s.disc(k*.096,.32,.015,.019,.017,'#b27734');
    }
  }else if(!drizzle[art]){
    for(let i=0;i<24;i++){
      const a=i*2.4,r=.065+i*.011;
      const tone=art==='matcha'?'#4c802f':art==='pistachio'?i%2?'#956927':'#92ad44':'#573023';
      s.blob([r*cos(a),.401-.846*r,r*sin(a)],[.038,.024,.023],tone,1,a);
    }
  }
}

export function topping(s,recipe){
  const {art,iced,category}=recipe;
  const rnd=randomSequence(art.charCodeAt(0)*73+art.length);
  if(category==='星冰乐')return shake(s,art);
  if(art==='black'||art==='crema'){
    rim(s,0,.008,0,.354,art==='crema'?.041:.012,'#cb853d',48);
    for(let j=0;j<21;j++){
      const r=.25+.099*rnd(),a=-.93+j*.076;
      s.disc(r*cos(a),.012,r*sin(a),.007+rnd()*.023,.008+rnd()*.021,'#eaba71');
    }
    return;
  }
  if(iced)for(let j=0;j<6;j++){
    const a=j*TAU/6;
    block(s,.253*cos(a),.012,.253*sin(a),.134,.069,.13,.022,blend(recipe.cream,'#e7f6ff',j%2?.61:.39));
  }
  if(fruit[art])fruitWheel(s,art);
  else if(art==='mint'||art==='coco'){
    for(const k of [-1,1]){
      s.disc(k*.09,.068,-.014,.134,.064,art==='coco'?cream:k<0?'#6db454':'#629542',-k*.61);
      s.tube([[0,.071,.047],[k*.152,.071,-.06]],.008,art==='coco'?'#b6815e':'#bce483',6);
    }
  }else if(art==='jasmine'||art==='osmanthus'){
    for(let j=0;j<6;j++){
      const r=j?.248:0,x=r*cos(j*TAU/5),z=r*sin(j*TAU/5);
      for(let i=0;i<5;i++){
        const a=i*TAU/5;
        s.disc(x+.045*cos(a),.016,z+.045*sin(a),.047,.029,art==='jasmine'?cream:'#eb9119',-a);
      }
      s.disc(x,.018,z,.022,.022,'#e86816');
    }
  }else if(bits[art]){
    const small=art==='passion'||art==='roast',n=small?42:13;
    for(let j=0;j<n;j++){
      const a=j*2.4,r=.308*Math.sqrt((j+.2)/n),x=r*cos(a),z=r*sin(a),y=iced?.057:.019;
      const c=art==='sesame'&&j%2?cream:bits[art];
      if(['taro','watermelon','pudding','pine','mango','peach'].includes(art)){
        block(s,x,y,z,.108,.065,.102,.022,j%2?c:blend(c,cream,.29));
      }else{
        const d=small?.013+.008*rnd():.049+.019*rnd();
        s.blob([x,y,z],[d,d*.92,d],c,2);
        if(!small)s.disc(x-.014,y+.92*d,z,.012,.009,cream);
        if(art==='lychee')s.disc(x+.04,.043,z+.046,.051,.023,'#e35771',a);
      }
    }
  }
}
