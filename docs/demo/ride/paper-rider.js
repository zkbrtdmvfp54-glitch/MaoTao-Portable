/* Articulated Canvas rider for machines without a usable WebGL context.
 * Both renderers use the same tyre positions, jump, bank and collision clock. */
(function(host){
'use strict';
const {path,gradient,rect,disc,oval,streak,paw}=host.RideArt;
const fur='#251f2b',cream='#fff9e8',edge='#2b2033',orange='#ff9242',red='#ed532c';
function make(size){
 const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
 const api={flat:true,renderer:{domElement:canvas},ground:.942,span:480,tall:480,resize,draw,lamp:{x:0,y:0}};
 function resize(n){canvas.width=canvas.height=n}
 resize(size);
 function wheel(x,t){
   c.save();c.translate(x,397);c.rotate(t);
   for(const [r,col] of [[55,edge],[51,'#443b49'],[36,edge],[32,'#eee6e0'],[26,'#b17847'],[19,cream],[12,edge],[8,'#b86e38']])disc(c,0,0,r,col);
   for(let i=0;i<5;i++){c.rotate(Math.PI*.4);disc(c,22,0,2.4,cream)}
   c.restore();
 }
 function eye(x,y,blink,gaze){
   if(blink){path(c,'M'+(x-13)+' '+y+'q11 -17 25 0',null,fur,5.6);return}
   oval(c,x,y,19,23,'#f2a936');oval(c,x+gaze,y,11.5,14,fur);
   disc(c,x-3+gaze,y-6,4,cream);disc(c,x+5+gaze,y+4,2.2,cream);
 }
 function cat(t,o){
   const k=o.bank||0,q=Math.sin(t*6),breath=Math.cos(t*2.6);
   c.save();c.translate(184,313);c.scale(1,1-.224*k-.035*(o.land||0));
   c.rotate(.08*k);
   path(c,'M-9 -40 Q-32 -97 13 -130 L48 -114 Q42 -46 16 -26 Q-7 -13 -9 -40Z',fur);
   path(c,'M12 -117 Q10 -74 37 -70 L44 -85 L55 -119Z',cream);
   path(c,'M-4 -55 Q-49 '+(-64+q*10)+' -75 -80 Q-99 '+(-91+q*9)+' -112 '+(-99+q*11),null,fur,19);
   path(c,'M-2 -44 Q-1 -23 32 -22 Q58 -23 49 29',null,fur,41);
   rect(c,29,11,47,23,12,cream,edge,3.5);
   path(c,'M16 -101 Q46 -101 76 -89',null,fur,33);
   rect(c,62,-103,36,31,15,cream,edge,3);
   path(c,'M-10 -122 Q-44 '+(-157+q*5)+' -68 '+(-141+q*6)+'L-40 -123 L-63 -105Q-49 -103 -13 -107Z',red,edge,3);
   rect(c,-26,-129,91,28,14,'#d83d29',edge,3.2);
   c.save();c.translate(30+13*k,-178+breath*2);c.rotate(.05*q+.074*k+(o.turn||0));
   oval(c,0,0,85,68,fur);
   path(c,'M-69 34Q-42 23 -11 14Q23 -7 31 -54Q42 -21 77 -12Q94 3 65 39Q19 86 -41 55Q-67 43 -69 34Z',cream,edge,2.6);
   path(c,'M-81 0Q-79 -77 -13 -73Q66 -79 79 -16Q16 -58 -81 0Z',gradient(c,-77,-7,'#fff9e5','#ffe7b6'),fur,4);
   path(c,'M-25 -71 Q11 -81 35 -30 L20 -33 Q12 -54 -25 -71',orange);
   path(c,'M-69 -27 Q-56 -108 -33 -79 L-12 -54Z M28 -61 Q57 -89 67 -30Z',fur);
   path(c,'M-47 -47 Q-48 -76 -34 -69 L-23 -55Z M47 -53 L57 -40L45 -41Z','#8f5a50');
   path(c,'M-87 -6Q33 -68 89 -9Q14 -37 -75 3Z',orange,edge,3.5);
   const blink=o.cheer||Math.sin(1.63*t)>.997;
   eye(7,5,blink,4);eye(64,6,blink,3);oval(c,40,21,4,3,'#df735b');
   for(let i=-1;i<=1;i++){
     streak(c,-8,26,-70,26+8*i,fur,1.7);streak(c,68,26,102,26+9*i,fur,1.7);
   }
   c.restore();c.restore();
 }
 function draw(t,o={}){
   const bank=o.bank||0;
   c.setTransform(canvas.width/480,0,0,canvas.height/480,0,0);
   c.clearRect(0,0,480,480);c.lineJoin=c.lineCap='round';
   wheel(129,o.spin||0);wheel(357,o.spin||0);
   path(c,'M325 320 L357 399',null,edge,19);path(c,'M325 320L357 399',null,'#df9851',12);
   path(c,'M292 366 Q334 283 420 360 Q438 387 402 375 Q357 330 297 373Z',orange,edge,3.7);
   path(c,'M54 395 Q44 305 125 302 H196 Q243 303 230 353 H262 Q286 348 289 263 Q296 238 321 247 L348 292 Q360 315 337 317 Q304 315 294 388 Q291 410 253 410 H76 Q56 410 54 395Z',gradient(c,264,398,'#fff5cd','#ffe8c1','#edc183'),edge,4.3);
   path(c,'M64 383 Q68 318 138 317 Q193 317 202 362',null,'#fff3ce',10);
   paw(c,137,360,1.67,orange,0);rect(c,69,287,153,21,11,'#4c3b36',edge,4);
   rect(c,45,254,86,43,12,'#bd6a33',edge,4);rect(c,46,252,84,21,10,'#fbac55',edge,3.6);
   for(const x of [66,99])rect(c,x,252,10,44,3,'#7b3b2d',edge,2.5);
   cat(t,o);
   const x=338-bank*8,y=264+4*bank;
   streak(c,275,230,x,y,edge,10);streak(c,275,230,x,y,orange,4);
   streak(c,302,243,331,209,edge,5);oval(c,334,203,14,18,edge,.6);oval(c,334,203,11,15,'#fec267',.6);
   oval(c,x,y,21,25,edge);oval(c,x,y,17,22,'#ef9f42');oval(c,x+5,y,11,18,'#fff9cf');
   api.lamp.x=x/480;api.lamp.y=y/480;
   return canvas;
 }
 return api;
}
host.makePaperRider=make;
})(window);
