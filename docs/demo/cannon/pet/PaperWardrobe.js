// Companion paths for the new sets in Canvas mode. No WebGL, texture requests
// or per-frame bitmap reads. All coordinates are relative to LightCat's rig.
import {shape,oval,both,linear,local,star,heart} from './PaperInk.js';
const gold='#ffce4e',cream='#fff7e4',ink='#3c3448';
const knit={
  'knit-tide':['#19365b','#315478','#ffebad'],
  'knit-berry':['#922149','#ce4058','#ffedd4'],
  'knit-mint':['#116566','#2ca898','#ffe5a0'],
  'knit-night':['#292041','#4f4775','#ffcd6a']
};
const wings={
  'wing-bud':['#5db487','#d7ffa6','#377459'],
  'wing-choir':['#fffced','#ffe788','#d6a35b'],
  'wing-velvet':['#654184','#e291bb','#391e55'],
  'wing-starry':['#6542cb','#a1f7ff','#422476'],
  'wing-candy':['#ffbbe1','#fffccd','#ad506e'],
  'wing-pilot':['#316fb7','#e7faff','#1d417b'],
  'wing-tide':['#2dbaca','#b2fdf6','#156287'],
  'wing-crane':['#e4edf8','#db4050','#62697a'],
  angelwings:['#fefeee','#fffdda','#cfb89d'],
  snowwings:['#a2dfff','#e5ffff','#5084bc'],
  butterflywings:['#b897ed','#fff3e2','#6f49b3']
};
const lenses={
  'face-club':['#16162bf5','#afbdcd'],
  'face-amber':['#df8f461e','#70462c'],
  'face-peach':['#f7507f42','#f3577e'],
  'face-wave':['#367acb66','#67cde4'],
  'face-sun':['#ff621e6b','#ca7128'],
  'face-lavender':['#6552b059','#8b7cc0'],
  glasses:['#aeefef1e','#313344'],shades:['#201f2efa','#35323f']
};
export const coveredEars=id=>Object.hasOwn(knit,id)||id==='street-ace'||id==='street-loop'||id==='parade-hat'||id==='parade-baker';
function knitCap(c,id){
  const [dark,main,tag]=knit[id];
  const points=id==='knit-tide'||id==='knit-night';
  shape(c,'M-50 65 Q-48 20 0 20 Q48 20 50 65Z',linear(c,-47,30,47,30,dark,main,main,dark),dark,1);
  if(points)both(c,()=>{
    shape(c,'M17 28 Q35 6 40 15 Q47 23 46 46',main,dark,1.4);
    shape(c,'M24 28 Q34 17 37 20 L41 31',null,tag,1.6);
  });
  else{
    oval(c,0,17,9,8,tag);
    for(let i=0;i<11;i++){const a=i*.571;oval(c,8*Math.cos(a),17+7*Math.sin(a),2.5,2.7,i%2?tag:cream)}
  }
  both(c,()=>{
    for(let i=0;i<10;i++){
      c.beginPath();c.moveTo(i*2.7,23+i*.9);c.quadraticCurveTo(i*4.5,35,i*5.4,59);
      c.strokeStyle=dark+'99';c.lineWidth=1.1;c.stroke();
    }
  });
  if(id==='knit-night'){
    shape(c,'M-35 43L-17 34 L-6 39 L12 28 L30 38',null,tag,.8);
    for(const [x,y] of [[-35,43],[-17,34],[-6,39],[12,28],[30,38]])star(c,x,y,2.8,tag,cream);
  }else if(id==='knit-berry'){
    for(let i=-3;i<=3;i++)local(c,i*11,42+i*i*.43,0,()=>shape(c,'M0-4L3 0L0 4L-3 0Z',tag));
  }
  // The ribbed turned edge runs down both temples.
  const fold='M-50 61 Q-48 49 -43 49 Q0 43 43 49 Q49 49 51 63 Q52 68 47 67 Q0 61-47 67 Q-53 68-50 61Z';
  shape(c,fold,id==='knit-mint'?tag:dark,dark,1.3);
  for(let x=-45;x<47;x+=3.6)oval(c,x,54.8+x*x*.00185,1.23,6.8,main,x*-.004);
  shape(c,'M-45 48 Q0 42 45 48',null,tag,2.4);
  if(id==='knit-night'){
    for(let i=-8;i<=8;i++)oval(c,i*5.5,55.5+i*i*.06,1,1,i%2?tag:'#d5c4ec');
  }
  local(c,-25,56,-.04,()=>{
    shape(c,'M-8-6H8V6H-8Z',cream,tag,1);
    if(id==='knit-tide')shape(c,'M-6-4L0 1L6-4M0 1V4',null,main,1.2);
    else star(c,0,0,4,tag,dark);
  });
}
export function crown(c,id,now){
  if(Object.hasOwn(knit,id))return knitCap(c,id);
  if(id==='street-mix'){
    shape(c,'M-60 90 C-61 11 61 11 60 90',null,'#df5981',8);
    shape(c,'M-60 90 C-61 11 61 11 60 90',null,'#ffbbd3',4);
    both(c,()=>{
      oval(c,59,97,11,18,'#512c65');oval(c,63,96,11,17,'#fe96be');
      oval(c,64,96,8.6,13.5,'#93efff');oval(c,64,96,7.3,11.9,'#6b3bac');
      star(c,65,96,6,cream,'#f47195');
      shape(c,'M55 85L57 79L64 79',null,'#ffedc9',2);
    });
  }else if(id==='street-ace'||id==='street-loop'){
    const blue=id==='street-ace',base=blue?'#224276':'#ad2e3c';
    shape(c,'M-48 62 C-49 10 45 9 48 62Z',linear(c,-40,0,40,0,base,blue?'#4866a0':'#ed6371',base),ink,1);
    oval(c,0,23,5.4,2.1,base);
    both(c,()=>shape(c,'M1 25 Q25 35 21 55',null,'#fffaf687',1));
    if(blue){
      shape(c,'M-50 57Q-3 49 48 57L54 65 Q0 71-52 65Z',base,ink,1);star(c,0,43,9,cream,gold);
    }else{
      shape(c,'M-16 59Q-16 42 0 42 Q16 42 16 59Z',ink);
      shape(c,'M-49 59 Q0 57 50 59',null,base,8);
      for(let i=-2;i<=2;i++)oval(c,i*5,58,1.3,1.3,cream);
    }
  }else if(id==='parade-orrery'){
    local(c,0,42+Math.sin(now/810),-.04,()=>{
      shape(c,'M-24-10L-13-3L-11-16L-6-6L0-21L6-5L14-15L15-4L24-10L20 9Q0 15-20 9Z','#e8a11e','#985321',1);
      shape(c,'M-20 3L-11-3L-6 3L0-13L5 3L13-4L21 2L19 8Q0 12-19 8Z','#30429a',gold,1.3);
      for(const [x,y] of [[-24,-10],[-11,-16],[0,-21],[14,-15],[24,-10]])oval(c,x,y,2.3,2.4,'#ad8be9');
      shape(c,'M-19 7Q0 11 19 7',null,gold,2);
      star(c,0,1,6,'#61e9ff',cream);both(c,()=>star(c,11,3,3,gold,cream));
      c.rotate(-.23);c.beginPath();c.ellipse(0,-10,34,10,0,0,Math.PI*2);c.strokeStyle='#ffc747';c.lineWidth=1;c.stroke();
      for(const phase of [0,1.4,3.3]){
        const a=now/1510+phase;star(c,34*Math.cos(a),-10+Math.sin(a)*10,phase?2.8:5,phase===3.3?'#a0efff':gold,cream,a);
      }
    });
  }else if(id==='parade-hat'){
    both(c,s=>{
      shape(c,'M0 35C9 3 36 26 35 43 Q22 33 20 56H0Z',s===1?'#284b92':'#f45072',ink,1);
      oval(c,35,43,5,5,gold);oval(c,34,41,2,2,cream);
    });
    shape(c,'M-23 55Q0 50 23 55',null,gold,6);
    for(let x=-15;x<=15;x+=10)oval(c,x,54,1.6,1.6,'#ec405a');
  }else if(id==='parade-visor'){
    shape(c,'M-56 60Q0 51 56 60',null,'#ea463b',10);
    shape(c,'M-53 62Q0 56 53 62L48 69Q0 74-50 68Z',cream,'#c93e37',1.5);
    for(let i=-2;i<=2;i++)oval(c,i*6,60,i%2?1.5:2,2,cream);
  }else if(id==='parade-baker'){
    for(const [x,y] of [[-15,34],[16,32],[0,26]])oval(c,x,y,15,12,'#ffedc8');
    shape(c,'M-20 36L20 36L18 55H-18Z','#ffffee','#d59464',1);heart(c,0,46,.77,'#ff7884');
  }else if(id==='halo'){
    c.beginPath();c.ellipse(0,30,28,6,-.14,0,2*Math.PI);c.strokeStyle=gold;c.lineWidth=4;c.stroke();star(c,20,24,5,cream,gold);
  }else if(id==='flower'){
    for(let i=0;i<7;i++)oval(c,30+9*Math.cos(i*.898),55+9*Math.sin(i*.898),5,5,cream);
    oval(c,30,55,6,6,gold);
  }else if(id==='wizard'){
    shape(c,'M-20 46 Q-2 9 17 17L23 26L13 23L19 50Z','#4c377a',ink,1);
    oval(c,0,49,31,6,'#362850');shape(c,'M-17 42Q0 45 17 41',null,'#ff9755',5);star(c,2,37,7,gold);
  }
}
export function facewear(c,prefs){
  const id=prefs.faceAccessory;
  if(id in lenses) {
    const [glass,metal]=lenses[id],club=id==='face-club',y=101;
    shape(c,'M-6 102Q0 98 6 102',null,metal,2);
    both(c,()=>{
      shape(c,'M39 100 L58 95',null,metal,2.4);
      local(c,22,y,-.08,()=>{
        if(id==='face-peach')shape(c,'M0 16C-2 14-18 2-18-6C-18-16-6-17 0-9C7-17 18-16 18-6Q18 2 0 16Z',glass,metal,2.5);
        else if(id==='face-wave')shape(c,'M-18-10L17-12L15 7Q0 19-16 9Z',glass,metal,2);
        else{
          oval(c,0,0,18,club?11:16,glass);c.strokeStyle=metal;c.lineWidth=2;c.stroke();
        }
        shape(c,club?'M3-6L0-1 M8-6L5-1':'M5-11L1-6 M10-9L6-3',null,'#ffffff9a',2);
      });
    });
  }else if(id==='face-bandage'){
    local(c,40,114,-.24,()=>{shape(c,'M-8 0H8',null,'#d99370',10);shape(c,'M-8 0H8',null,'#ffd9b8',8);heart(c,0,0,.41,'#ff7a8d')});
  }else if(id==='face-sticker'){
    shape(c,'M31 108H36V111H40V108H45V116H41V119H35V116H31Z','#ca6fa8','#fff7e1',1);
  }else if(id==='face-freckle'){
    both(c,()=>{for(const [x,y] of [[34,116],[42,113],[44,118],[49,111]])oval(c,x,y,1.25,1.25,'#ae683a')});
  }else if(id==='face-circus'){
    both(c,s=>shape(c,'M21 117L25 122L21 129L17 122Z',s>0?'#f25862':'#559ce9',cream,.7));
    oval(c,0,114,5,5,'#f54047');oval(c,-1,112,2,1,cream);
  }else if(id==='face-comet'){
    both(c,()=>{star(c,41,111,4,'#fb87c0',cream);star(c,48,107,2.4,'#82d3ff','#6d47e9')});
  }
  // Mouth pieces featured by the sets.
  if(prefs.mouthAccessory==='toast'){
    shape(c,'M-7 127Q-12 115 0 116Q12 115 7 127V135H-7Z','#fff1bb','#b75824',1.9);oval(c,0,126,4,4,gold);
  }else if(prefs.mouthAccessory==='strawberry'){
    shape(c,'M0 135C-10 131-10 118 0 119 C10 118 9 131 0 135Z','#fa4268','#b13151',.8);
    shape(c,'M-6 122L-1 117L6 121L0 124Z','#4fad56');
    for(const x of [-4,0,4])oval(c,x,x?126:130,.7,1,cream);
  }
}
export function jewelry(c,id,now){
  if(!id||id==='none')return;
  if(id.startsWith('knit-')){
    const [shade,main,tag]=knit[id.replace('-wrap','')]||knit['knit-tide'];
    const d='M-34 132Q-9 149 34 133';
    shape(c,d,null,shade,17);shape(c,d,null,main,14);
    shape(c,'M-34 137Q-9 154 34 138M-31 129Q-8 145 32 130',null,tag,1.5);
    for(let i=-4;i<=4;i++)oval(c,i*7.8,141-i*i*.38,1.3,5,tag+'9e',-i*.055);
    star(c,8,146,6.5,tag,shade);
  }else if(id.startsWith('street-')||id==='pearl'||id==='lace'){
    const yellow=['street-gold','street-tag'].includes(id);
    const rim=yellow?'#ae5e17':'#776998',top=yellow?'#ffdd66':'#deefff';
    for(let i=-8;i<=8;i++){
      const x=i*4.3,y=155-i*i*.34;
      oval(c,x,y,3.8,3.3,rim,-i*.12);oval(c,x,y-.6,3.2,2.8,top,-i*.12);
      if(!(i%2)&&id.startsWith('street'))oval(c,x,y,.95,1,rim);
      oval(c,x-.8,y-2,1.1,.9,cream);
      if(id==='street-ice'||id==='street-id')oval(c,x,y-7,2.3,2.3,'#ad9ad7');
    }
    local(c,0,156,.07*Math.sin(now/330),()=>{
      if(id==='street-ice')heart(c,0,11,1.09,'#f855a1');
      if(id==='street-gold'||id==='street-orbit'){
        oval(c,0,10,11,11,rim);oval(c,0,9,10.4,10.4,top);oval(c,0,9,8.5,8.5,id==='street-orbit'?'#39245f':'#dc8826');
        star(c,0,9,7.3,top,cream);
      }else if(id==='street-id'||id==='street-tag'){
        local(c,3,12,.21,()=>shape(c,'M-5-8H5V8H-5Z',top,rim,2));
        local(c,-2,10,-.15,()=>{shape(c,'M-6-8H6V8H-6Z',top,rim,1.5);star(c,0,0,4,rim)});
      }else if(id==='street-tape'){
        shape(c,'M-12 3H12V18H-12Z','#a46ac3',ink,1.4);shape(c,'M-7 10H7',null,'#4c325f',6);
        both(c,()=>oval(c,6,10,1.9,1.9,cream));
      }
    });
  }else if(id==='bowtie'||id==='tie'){
    both(c,()=>shape(c,'M0 144Q22 125 22 146T0 144','#ba3545','#78263d',1));oval(c,0,144,5,5,gold);
  }
}
export function tip(c,id,width,now){
  if(!id||id==='none')return;
  const d=width*.5;
  local(c,60,-78,.1,()=>{
    const ring=width>25?6:4.8;
    shape(c,'M0-1V1',null,'#98662f',2);
    for(const i of (id==='tip-band'?[-4,4]:[0])){
      oval(c,i,0,ring,d+1.7,'#925333');
      oval(c,i,-.5,ring-.8,d+.8,linear(c,0,-d,0,d,cream,gold,'#c57e2c',gold));
    }
    if(id==='tip-bow'){
      both(c,()=>shape(c,'M0 0 C7-13 14-9 11 2Q10 10 0 0','#ff527a','#b53c5a',1));
      oval(c,0,0,3.6,3.8,'#ffedc4');
    }else if(id==='tip-ring'){
      shape(c,'M-7-5L-4-9H4L7-5L0 3Z','#55c4ee','#3253a5',1.2);shape(c,'M-6-5H6M-2-8L0 0',null,cream,1);
    }else if(id==='tip-star'){
      local(c,0,d-2,.14*Math.sin(now/250),()=>{shape(c,'M0 0V9',null,gold,2);star(c,0,12,9,gold)});
    }else if(id==='tip-bell'){
      oval(c,0,d+4,7,7,gold);shape(c,'M-5 10Q0 15 5 10',null,'#704331',1.5);
    }else if(id==='tip-pop'){
      for(let i=-1;i<=1;i++)oval(c,i*6,0,4.2,6.5,['#f15985','#71cbdf','#fbde55'][i+1]);
    }
  });
}
export function wing(c,id,t){
  if(!Object.hasOwn(wings,id))return;
  const [base,bright,edge]=wings[id];
  both(c,()=>{
    local(c,31,170,.1*Math.cos(t/395),()=>{
      if(id==='wing-velvet')shape(c,'M1 5Q14-56 56-40Q39-34 53-14Q33-21 36 3Q20-10 15 10Z',base,edge,1.6);
      else if(id==='wing-pilot'||id==='wing-crane'){
        shape(c,'M0-9L59-37L46-4L29 7L12 9Z',base,edge,1.5);
        shape(c,'M5-6L55-32L14 4Z',bright,edge,.8);
      }else if(id==='wing-starry'||id==='wing-candy'||id==='wing-tide'){
        shape(c,'M0 0C15-29 54-50 58-34Q58-13 30-7C56-11 61 8 38 14 Q16 20 0 0Z',base,edge,2);
        shape(c,'M7 1C18-17 45-32 44-24 Q35-11 7 1 M14 3Q31-5 41 4 Q32 13 14 3',bright);
        star(c,47,-31,5,cream,bright);star(c,31,9,3,cream);
      }else{
        shape(c,'M0 8Q-1-21 30-25Q54-26 56-39Q64-29 47-18Q64-16 42-2Q52 5 28 10 Q7 18 0 8Z',base,edge,1.4);
        shape(c,'M12 3Q44-5 49-29Q35-17 14-11Z',bright);
        star(c,21,-5,6.4,gold,edge);
      }
    });
  });
}
export function atmosphere(c,id,now){
  if(!id||id==='none')return;
  const pop=id==='glow-stage',rap=id==='glow-spray',winter=id==='christmas';
  const hue=(pop||id==='glow-satin')?'#ff65a9':rap?'#9b67ff':winter?'#ff8282':'#ffc85b';
  const light=(pop||id==='rain'||id==='glow-north')?'#75dfff':rap?gold:winter?'#61dca8':'#fff5b4';
  c.save();c.translate(210,0);c.lineCap=c.lineJoin='round';
  for(let i=0;i<14;i++){
    const angle=now/2600+i*2.39996,asc=(now/29+i*31)%155;
    const x=(i%2?1:-1)*(78+30*Math.cos(angle)),y=204-asc;
    c.globalAlpha=.8*Math.sin(Math.PI*asc/155);
    if(i%3===0)star(c,x,y,4+Math.sin(angle),i%2?hue:light,cream,angle);
    else oval(c,x,y,1.8,1.8,i%2?light:hue);
  }
  c.globalAlpha=1;
  both(c,s=>{
    local(c,100,105+30*s+Math.cos(now/720)*5,.15,()=>{
      const col=s===1?hue:light;
      if(pop){heart(c,0,0,1.24,col);shape(c,'M0 8V21',null,col,3);shape(c,'M-6-5L-1-2L3-6',null,cream,1.4)}
      else if(rap){oval(c,0,0,12,12,hue);shape(c,'M2-12L-8 1H0L-3 11L8-3H1Z',gold,cream,1)}
      else if(id==='letters'){shape(c,'M-10-6H10V6H-10Z',cream,'#ce8869',1.2);shape(c,'M-9-5L0 1L9-5',null,'#ce8869',1);heart(c,0,1,.4,'#ff7771')}
      else if(id==='rain'){shape(c,'M0-12Q14 8 0 9Q-14 8 0-12','#5cbffa',cream,1)}
      else if(id==='halloween'){oval(c,0,0,11,9,'#e9762a');oval(c,0,-9,2,3,'#755b41');shape(c,'M-7-1L-4-5L-2-1ZM2-1L4-5L7-1ZM-5 2Q0 9 5 2Z',ink)}
      else star(c,0,0,10,col,cream,now/1200);
    });
  });c.restore();
}
