import { TAU, piece, blend, point, randomSequence, starPoints, instances } from './shapes.js';

const T=window.THREE;
const palettes={
  lagoon:['#83f3e4','#2275ac','#32bac7','#ffd88d','#965222','#ec9a49','#ff7860','#fda030'],
  moon:['#6451b7','#102254','#443b99','#b8abfc','#333160','#6b5faf','#e580eb','#5ad7fa'],
  forest:['#9beabd','#174552','#228884','#dbbb7b','#533730','#a26e46','#b8df47','#64d890']
};
function loop(y,w,d,r=.44) {
  const pts=[];
  for(let k=0;k<4;k++) {
    const x=(k===0||k===3?1:-1)*(w-r),z=(k<2?1:-1)*(d-r);
    for(let i=0;i<=6;i++) {
      const a=(k+i/6)*Math.PI/2;
      pts.push([x+Math.cos(a)*r,y,z+Math.sin(a)*r]);
    }
  }
  return pts;
}
function translucent(opacity) {
  const m=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity,depthWrite:false});
  m.userData.islandOwned=true;
  return m;
}
function coral(s,x,z,h,c,lean) {
  const end=[x+lean*.12,h-1.81,z];
  const trunk=[[x,-1.92,z],[x,-1.71+h*.22,z],[x-lean*.04,-1.78+h*.67,z+.071],end];
  s.tube(trunk,[.114,.102,.079,.064],c);
  s.blob(end,.067,c,1);
  for(let i=0;i<4;i++) {
    const side=i%2?1:-1, y=-1.76+h*(.2+i*.138),u=x+side*(.22+.073*Math.cos(i)),v=y+h*(.24+i*.01);
    const tip=[u+.04*side,v,z+.067];
    s.tube([[x,y,z+.03],[u,y+.106,z+.038],tip],[.087,.069,.055],c);
    s.blob(tip,.057,c,1);
  }
}
function kelp(s,x,z,h,c) {
  const curve=Array.from({length:9},(_,i)=>[x+.103*Math.sin(i*.891+x),-1.9+i*h/8,z+.092*Math.cos(i*.73)]);
  s.tube(curve,.024,c);
  for(let i=1;i<=8;i++) {
    const side=i%2?1:-1,pt=curve[i];
    s.blob([pt[0]+side*.07,pt[1]+.13,pt[2]],[.072,.208,.048],
      blend(c,'#cdff93',i*.048),1,[.04,0,-side*.52]);
  }
}

function features(s,theme,rnd,p) {
  if(theme==='moon') {
    // A crescent carved between two connected arcs. Leave the interior open.
    const pt=(a,inner)=>[2.04+Math.cos(a)*.68-(inner?.35*Math.sin((a-.75)/4.78*Math.PI):0),.92+Math.sin(a)*.68,-1.21];
    for(let i=0;i<32;i++) {
      const a=.75+i*4.78/32,b=a+4.78/32;
      s.quad(pt(a,false),pt(b,false),pt(b,true),pt(a,true),'#ffde83');
    }
    for(let i=0;i<21;i++) {
      const x=(rnd()-.5)*7.01,y=rnd()*2.6-.88;
      if(Math.abs(x-2)<.72&&y>.25) continue;
      const r=.025+rnd()*.086;
      s.fan([x,y,-1.28],starPoints(x,y,-1.3,r,4,.37),'#fffab1');
    }
    // Little fluted ruins with a golden arch.
    for(const x of [-2.94,-1.69]) {
      s.pole([x,-1.94,-.78],[x,-.44,-.78],.19,'#a5baf2',.145,8);
      for(const y of [-1.7,-.48]) s.box([x,y,-.78],[.494,.143,.49],'#ffcf77');
    }
    const arc=Array.from({length:22},(_,i)=>[-2.315+.625*Math.cos(Math.PI*i/21),-.45+.7*Math.sin(Math.PI*i/21),-.78]);
    s.tube(arc,.16,'#b5cfff');
    s.blob([-2.315,.235,-.574],[.168,.23,.142],'#ffc444',0);
  } else if(theme==='forest') {
    const branch=[[-3.5,-1.83,.26],[-2.56,-1.46,-.03],[-2.21,-.65,-.59],[-1.44,-.37,-.89],[-1.09,.12,-.78]];
    s.tube(branch,[.48,.38,.255,.17,.045],'#71442d');
    s.tube([branch[2],[-2.52,-.13,-.43],[-2.55,.5,-.5]],[.176,.135,.035],'#915733');
    for(let i=1;i<4;i++) {
      const [x,y,z]=branch[i];
      s.blob([x,y+.14,z],[.42,.164,.39],'#6dbe38',1);
      for(let j=-1;j<=1;j++) {
        const u=x+j*.138;
        s.pole([u,y+.19,z],[u,y+.46,z],.041,'#fff2c2',.028);
        s.blob([u,y+.45,z],[.13,.098,.112],j?'#ff7c50':'#ffbb39',1);
      }
    }
  } else {
    // Pearl, open shell and sea fans in the bright reef.
    for(let i=-4;i<=4;i++) {
      const a=i*.29;
      s.blob([-2.55+.32*Math.sin(a),-1.21+.29*Math.cos(a),.21],[.152,.425,.081],
        i%2?'#ff887c':'#ffa698',1,[-.41,0,-a]);
    }
    s.blob([-2.55,-1.51,.5],[.71,.154,.407],'#ff976a',1);
    s.blob([-2.55,-1.28,.56],.245,'#ffeaff',-1);
    s.blob([-2.62,-1.16,.75],.06,'#ffffff',1,0,0);
  }
  for (const side of [-1,1]) {
    for(let i=0;i<5;i++) {
      const h=1.08+rnd()*1.72,x=side*(2.86+rnd()*.754);
      kelp(s,x,-1+i*.23,h,theme==='moon'?'#4c75de':i%2?'#209d78':'#45bf6e');
    }
    for(let i=0;i<4;i++) {
      const x=side*(2.86+rnd()*.76);
      s.blob([x,-1.74,.07+i*.135],[.54,rnd()*.56+.214,.423],i%2?'#576593':'#518c9c',0);
    }
    coral(s,side*3.33,.84,1.25,p[6],side);
    coral(s,side*2.91,.96,.895,p[7],-side);
    kelp(s,side*2.08,.66,.625,theme==='moon'?'#5cdaf6':'#10ac8e');
  }
}

// The glass, rear wall, light shafts and surface each catch different light.
// Fish stay on their own material, so dimming the water keeps markings legible.
function tankWater(theme,clock) {
  const p=palettes[theme].slice();
  if(clock===0) {
    p[0]=blend(p[0],'#3d66d0',.88);
    p[1]=blend(p[1],'#080e39',.96);
    p[2]='#485dbc';
    p[3]=blend(p[3],'#514d8a',.79);
  } else if(clock===1) {
    p[0]=blend(p[0],'#ff9564',.86);
    p[1]=blend(p[1],'#6a387c',.81);
    p[2]='#ca7585';
    p[3]=blend(p[3],'#e08856',.48);
  }
  return p;
}
export function buildTank(parent,mat,theme,clock=2) {
  const rnd=randomSequence(5389);
  const p=tankWater(theme,clock), lower=-2.07,top=2.14;
  const night=clock===0,dusk=clock===1;
  const reflection=night?'#a7ebff':dusk?'#fff1ae':'#e2ffff';
  const [sky,deep,swim,sand,wood,edge]=p;
  const a=loop(lower,4,1.5),b=loop(top,4,1.5),c=loop(top+.161,4,1.5);
  piece(parent,mat,s=>{
    // Stepped plinth with a brass pinstripe and enamel nameplate.
    const bands=[[-2.57,3.93,1.45,wood],[-2.49,4.16,1.63,wood],[-2.41,4.18,1.66,edge],
      [-2.34,4.18,1.66,wood],[-2.19,4.18,1.66,edge],[-2.13,4.23,1.69,'#ffdb8e'],[-2.06,4.13,1.63,edge],[-2.03,4,1.5,edge]];
    let last;
    for(const [y,w,d,tone] of bands) {
      const next=loop(y,w,d);
      if(last)s.band(last,next,tone,.12);
      else s.fan([0,y,0],next,tone);
      last=next;
    }
    s.fan([0,-2.03,0],last,wood);
    for(const x of [-3.34,3.34])s.blob([x,-2.54,.92],[.351,.172,.32],wood,1);
    s.box([0,-2.3,1.693],[1.192,.428,.077],'#ffcf61');
    s.box([0,-2.3,1.736],[1.093,.34,.046],wood);
    for(const x of [-.448,.448])s.blob([x,-2.3,1.76],.044,'#ffeda2',1);
    s.blob([-.03,-2.3,1.77],[.18,.096,.036],'#ffcf61',1);
    s.tri([.086,-2.3,1.78],[.218,-2.41,1.78],[.218,-2.19,1.78],'#ffcf61');
    s.blob([-.123,-2.27,1.80],.023,wood);
    // Rear gradient is geometry in the tank, not a screen-space backdrop.
    for(let i=14;i<27;i++) {
      const j=i+1;
      s.gradient(a[i],a[j],b[j],deep,deep,sky);
      s.gradient(a[i],b[j],b[i],deep,sky,sky);
    }
    const bed=loop(-1.81,4,1.5);
    s.band(a,bed,blend(sand,wood,.32),.1);
    s.fan([0,-1.89,0],bed,sand);
    for(let i=0;i<73;i++) {
      const x=(rnd()-.5)*7.36,z=(rnd()-.5)*2.6,r=.032+rnd()*.088;
      s.blob([x,-1.842,z],[r*1.32,r*.75,r],[sand,edge,'#ffeed2',swim][i%4],0);
    }
    features(s,theme,rnd,p);
    for(const x of [-1.74,1.37,2.2]) {
      const pts=starPoints(0,0,0,.21,5,.45).map(([u,v])=>[x+u,-1.798,.997+v]);
      s.fan([x,-1.70,.997],pts,x<0?'#fa8054':'#ffc54a',.16);
    }
    // Double glass lip, highlights and the meniscus.
    s.tube([...c,c[0]],.045,reflection);
    s.tube([...b,b[0]],.027,blend(sky,'#fff',.55));
    for(const i of [0,5,8,13,15,26]) s.tube([a[i],c[i]],.015,i>13?sky:'#d6ffff');
    for(const side of [-1,1]) {
      s.pole([side*3.708,.426,1.489],[side*3.708,1.73,1.489],.025,'#f5ffff');
      s.pole([side*3.708,.027,1.489],[side*3.708,.25,1.489],.025,'#edffff');
    }
  });
  piece(parent,translucent(.14),s=>{
    s.band(a,b,swim);
    s.band(b,c,reflection);
    const slope=night?-.4:dusk?-1.41:.81;
    for(const x of [-2,-1.37,1.25,1.89]) {
      s.quad([x,2.12,-1.37],[x+.27,2.12,-1.37],[x+slope+.69,-1.72,-1.37],[x+slope,-1.72,-1.37],reflection);
    }
  });
  if(night) {
    const sparkle=randomSequence(216);
    piece(parent,mat,s=>{
      for(let i=0;i<28;i++) {
        const x=6.32*(sparkle()-.5), y=2.38*sparkle()-.59;
        const r=.022+.058*sparkle();
        s.fan([x,y,-1.29],starPoints(x,y,-1.3,r,4,.36),i%3?'#94faff':'#ffe28d');
      }
    });
  }
  piece(parent,translucent(.59),s=>s.fan([0,top,0],b,sky));
  const bubbles=instances(parent,mat,30,s=>{
    const path=Array.from({length:17},(_,i)=>[Math.cos(TAU*i/16),Math.sin(TAU*i/16),0]);
    s.tube(path,.079,blend(sky,'#f7ffff',.6),5);
    s.blob([-.436,.559,0],.19,'#ffffff',0);
  });
  const sheen=instances(parent,mat,22,s=>s.disc(0,0,0,dusk?.408:.295,.042,reflection,0,10));
  const spots=Array.from({length:22},()=>[rnd()*6.6-3.3,rnd()*2.36-1.18]);
  return t=>{
    bubbles((o,i)=>{
      const age=(i*.317+t*(.104+.016*(i%6)))%1;
      const x=i%3===0?-.94:i%3===1?2.51:-2.86;
      o.position.set(x+.264*Math.cos(i*7.11+t*.77),-1.68+age*3.68,-.85+(i%4)*.46);
      o.scale.setScalar((.029+.012*(i%4))*Math.min(1,age*8,(1-age)*8));
    });
    sheen((o,i)=>{
      const [x,z]=spots[i];
      o.position.set(x+.104*Math.sin(t+i),top+.009,z);
      o.scale.setScalar(.5+.5*Math.sin(t*(night?1:1.77)+i*2.4));
    });
  };
}
