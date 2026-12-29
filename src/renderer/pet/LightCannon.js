import {drawLightCat,drawLightPaw} from './LightCat.js';

// Uses the actual wardrobe and shot clock. It also works during WebGL loss.
export function lightCannon(host,rig){
 const canvas=document.createElement('canvas');
 canvas.width=440;canvas.height=390;
 const c=canvas.getContext('2d');host.replaceChildren(canvas);
 const leftPaw={x:185,y:189,squashX:1,squashY:1},rightPaw={...leftPaw,x:253};
 const state={leftPaw,rightPaw,tilt:0,lean:0,sleepBlend:0,petEnergy:0,typeEnergy:0,blink:0};
 const ink='#a54b60';
 function ellipse(x,y,w,h,fill,edge,width=2){
   c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);
   c.fillStyle=fill;c.fill();
   if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke()}
 }
 function trim(x,y,w,h,r,fill){
   c.beginPath();c.roundRect(x,y,w,h,r);
   c.fillStyle=fill;c.fill();c.strokeStyle=ink;c.lineWidth=2;c.stroke();
 }
 return (prefs,now)=>{
   rig.age=now*.001;
   const elapsed=rig.age-(rig.shot?.launch??-1);
   const bump=elapsed>0&&elapsed<.26?Math.sin(elapsed*Math.PI/.26):0;
   state.prefs={...prefs,keyboard:true};state.tailPhase=now*.0014;
   state.tilt=bump*.06;state.blink=now%4063<111?1:0;
   state.lastPointer={x:rig.sight.x*.53,y:rig.sight.y};
   c.setTransform(1.42,0,0,1.42,-4,7);c.clearRect(0,-10,335,300);c.lineJoin='round';
   c.save();c.translate(-46,0);drawLightCat(c,state,now);drawLightPaw(c,state,leftPaw);
   c.save();c.translate(192+bump*4,201);c.rotate(.29+(105-rig.sight.y)*.0026);
   const shade=c.createLinearGradient(0,-36,0,36);
   shade.addColorStop(0,'#ffe9be');shade.addColorStop(.45,'#ffb6a7');shade.addColorStop(1,'#d76185');
   trim(-47,-32,95,64,30,shade);
   trim(-39,-33,10,66,5,'#ffe083');
   ellipse(-46,0,20,35,'#ffc6b4',ink);ellipse(-46,0,16,29,'#ffdf85',ink);ellipse(-48,0,13,23,'#7e415e',ink);
   ellipse(-50,-5,10,15,'#f081aa');ellipse(-53,-10,5,7,'#ffbdd1');
   ellipse(8,1,23,22,'#fff5cf',ink);ellipse(7,6,10,7,'#ee6880');
   for(let j=-1;j<=1;j++)ellipse(8+j*9,Math.abs(j)*5-9,3.8,5,'#ee6880');
   c.restore();
   trim(145,214,100,22,11,'#ce6075');
   for(const x of [166,225]){
     ellipse(x,231,19,18,'#f47e93',ink);ellipse(x,231,14,13,'#ffdd7a',ink);ellipse(x,231,7,7,'#fff3ce');
   }
   rightPaw.y=185+bump*8;drawLightPaw(c,state,rightPaw);c.restore();
 };
}
