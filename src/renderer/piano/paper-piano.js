import {drawLightCat,drawLightPaw} from '../pet/LightCat.js';
import {pianoWidthRatio} from './track.js';

const ivories=[];
for(let midi=53;midi<=84;midi++)if(![1,3,6,8,10].includes(midi%12))ivories.push(midi);
const n=ivories.length;
const keys=ivories.flatMap((m,i)=>{
 const items=[{m,i:i+.5,black:false}];
 if(ivories[i+1]===m+2)items.push({m:m+1,i:i+1,black:true});
 return items;
}).sort((a,b)=>Number(a.black)-Number(b.black));
function pianoKey(m){
 while(m<53)m+=12;
 while(m>84)m-=12;
 return keys.find(k=>k.m===m);
}
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const clamp=(x,l,h)=>Math.min(h,Math.max(l,x));

// Keep keybed, bubbles, paw targets and the hit map in one coordinate
// system. The concert keyboard still meets the two edges of the runway.
export function paperPiano(host,initial,mask,bubbles){
 const cv=document.createElement('canvas'),ctx=cv.getContext('2d');
 host.replaceChildren(cv);
 const game=document.getElementById('game');
 const state={prefs:{...initial,keyboard:true},tilt:0,lean:0,sleepBlend:0,petEnergy:0,typeEnergy:0,blink:0};
 const hands=[-1,1].map(sign=>({sign,x:210+sign*30,y:218,squashX:1,squashY:1,reach:0,at:-10000}));
 state.leftPaw=hands[0];state.rightPaw=hands[1];
 const glow=new Map();
 const H=294;
 let W=420,width=312,frame,alive=true,was=-1,moved=0,petAt=-10000,concert=false,staff=false;
 const keyX=i=>210+width*(i/n-.5);
 function slab(x,y,w,h,r,color,line,weight=1){
   ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=color;ctx.fill();
   if(line){ctx.strokeStyle=line;ctx.lineWidth=weight;ctx.stroke();}
 }
 function piano(now){
   const x=keyX(0);
   const shade=ctx.createLinearGradient(0,160,0,270);
   shade.addColorStop(0,'#55425a');shade.addColorStop(.58,'#251e39');shade.addColorStop(1,'#44334b');
   for(const end of [x+10,keyX(n)-27]){
     slab(end,251,17,37,5,'#342942','#20182f',2);
     slab(end,276,17,5,1,'#f4cf81');
   }
   slab(x-11,199,width+22,68,10,shade,'#21182e',2.4);
   slab(x-8,178,width+16,44,8,shade,'#231930',2);
   slab(x-9,181,width+18,3,1,'#f7d68d');
   slab(x-12,206,width+24,7,2,'#b76468','#f5bf81',1.6);
   slab(x-7,257,width+14,3,1,'#dfac66');
   ctx.textAlign='center';ctx.font='bold 11px Georgia,serif';ctx.fillStyle='#ffe8ae';
   ctx.fillText('✦  M A O T A O  ✦',210,199);
   for(const k of keys){
     const lit=now-(glow.get(k.m)??-10000)<158;
     const keyW=(k.black?.59:.966)*width/n,y=211+(lit?3:0),h=k.black?24:40;
     const face=lit?(k.i>n*.5?'#ffcb79':'#84e6eb'):k.black?'#352b42':'#fff9e6';
     slab(keyX(k.i)-keyW/2,y,keyW,h,2.3,k.black?'#1b1427':'#bd9e84','#352440',.85);
     slab(keyX(k.i)-keyW/2+.15,y,keyW-.3,h-(lit?1.5:4),2.3,face);
     if(k.black)slab(keyX(k.i)-keyW*.35,y+1.2,keyW*.7,1.6,1,'#ffffff44');
   }
 }
 function paint(ms){
   frame=0;
   if(document.hidden||!alive)return;
   const fresh=ms-moved<1700,dt=Math.min(.09,Math.max(0,(ms-was)*.001));
   if(was>0&&ms-was<(fresh?28:96)){wake(false);return;}
   was=ms;
   const ratio=Math.min(2,devicePixelRatio||1);
   const w=Math.round(host.clientWidth*ratio),h=Math.round(host.clientHeight*ratio);
   if(w<=0||h<=0)return;
   if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;mask.invalidate();}
   if(concert!==!game.hidden||staff!==game.classList.contains('staff')){
     concert=!game.hidden;staff=game.classList.contains('staff');bubbles.clear();mask.invalidate();
   }
   W=H*w/h;
   width=concert?W*pianoWidthRatio(staff):Math.min(323,W-32);
   ctx.setTransform(h/H,0,0,h/H,w*.5-210*h/H,0);
   ctx.clearRect(210-W*.5,0,W,H);
   state.petEnergy=clamp(1-(ms-petAt)/1100,0,1);
   state.blink=clamp(1-Math.abs(ms%5100-3000)/90,0,1);
   state.tilt=reduce.matches?0:Math.sin(ms/920)*.018+state.petEnergy*.085;
   drawLightCat(ctx,state,ms);
   piano(ms);
   for(const p of hands){
     const elapsed=Math.max(0,ms-p.at);
     const move=clamp(1-(elapsed-154)/440,0,1);
     const press=elapsed<165?Math.sin(elapsed*Math.PI/165):0;
     const target=210+p.sign*34+(clamp(p.reach,-86,86)-p.sign*34)*move;
     p.x+=(target-p.x)*(1-Math.exp(-dt*45));
     p.y=215+press*11+(1-move)*3;
     p.squashX=1+press*.1;p.squashY=1-press*.1;
     drawLightPaw(ctx,state,p);
   }
   bubbles.draw(dt,ms,concert);mask.send(cv,ms,fresh);
   wake(false);
 }
 function wake(active=true){
   if(active)moved=performance.now();
   if(!frame&&alive&&!document.hidden)frame=requestAnimationFrame(paint);
 }
 document.addEventListener('visibilitychange',wake);
 host.dataset.renderer='paper';wake();
 return {
   wake,flat:true,
   strike(m,lead=true,lane){
     const now=performance.now(),key=pianoKey(m);
     if(!key)return;
     const i=concert&&lane!=null?Math.floor(lane*n)+.5:key.i;
     const x=keyX(i)-210,index=x===0?+(hands[0].at>hands[1].at):+(x>0);
     if(!concert||lead||now-hands[index].at>=130){
       hands[index].at=now;hands[index].reach=x;
     }
     glow.set(i===key.i?key.m:ivories[Math.floor(i)],now);
     if(lead||!concert)bubbles.emit(now,{x:2*x/W,y:1-2*193/H},lead,concert);
     wake();
   },
   pick(x,y){
     const xx=x*W*.5+210,yy=H*(1-y)*.5;
     if(yy<210||yy>254||xx<keyX(0)||xx>=keyX(n))return null;
     if(yy<236){
       const black=keys.find(k=>k.black&&Math.abs(xx-keyX(k.i))<.295*width/n);
       if(black)return black.m;
     }
     return ivories[Math.floor(n*(xx-keyX(0))/width)];
   },
   move(){},reset(){},showcase(){this.pet();},
   pet(){petAt=performance.now();wake();},
   setCat(p){state.prefs={...p,keyboard:true};bubbles.setStyle(p.keyBubbleStyle);wake();},
   dispose(){alive=false;cancelAnimationFrame(frame);document.removeEventListener('visibilitychange',wake);bubbles.clear();}
 };
}
