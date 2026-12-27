(function(host){
'use strict';
const {path,rect,disc,streak,oval,gradient,type,twinkle}=host.RideArt;
const {sprite}=host.RideGuests;
const {sin,cos,PI}=Math;
function lamp(c,x,y,t,r=7,col='#ff4126'){
  const pulse=.5+.5*cos(t*17);
  const g=c.createRadialGradient(x,y,r*.38,x,y,r*3.25);
  g.addColorStop(0,col+'ef');g.addColorStop(1,col+'00');
  c.save();c.globalAlpha*=.28+.72*pulse;disc(c,x,y,r*3.25,g);disc(c,x,y,r*.82,col);
  disc(c,x-r*.16,y-r*.18,r*.42,'#fff2af');c.restore();
}
function flame(c,t){
  const w=106+13*sin(36*t);
  c.save();c.translate(46,0);
  path(c,'M0 -13Q22 -16 38 -12L32 -6L'+(w-38)+' 0L30 6L43 15Q22 11 0 14Z','#ff7a12','#c53924',2);
  path(c,'M0 -9L'+(w-57)+' 0L0 9Z','#fff288');
  oval(c,7,0,13,6,'#fffff5');c.restore();
}
function roll(c,offset,rotation,t){
   c.save();c.translate(offset,-44);
   c.rotate(rotation);sprite(c,'roller',0);c.restore();
   const shine=sin(t*4.1);
   oval(c,offset-17,-69,7,2,'#ffffffc0',-.54);
   if(shine>.15)twinkle(c,offset-26,-73,7*shine,'#fffedb');
   for(let i=0;i<3;i++){
     const k=(t*2.8+i/3)%1;
     c.save();c.globalAlpha*=1-k;
     oval(c,offset+19+44*k,-6-8*k,4+7*k,3+2*k,'#fff5db');
     c.restore();
   }
}
function paint(c,o,t,r){
  const u=r.trapState(o),hit=r.trapClock(o);
  c.save();
  switch(o.trap){
   case 'roller':
   case 'twins':{
      const spin=r.offset(o)/45;
      if(o.trap==='twins'){
        roll(c,-49,spin,t);roll(c,49,spin+1,t+.21);
      }else roll(c,0,spin,t);
      break;
   }
   case 'spring':{
      c.save();c.beginPath();c.rect(-76,-160,152,144);c.clip();
      const overshoot=hit<.66?Math.max(0,1-(.66-hit)*5.8)*sin((.66-hit)*19)*9:0;
      const y=86-u*103-overshoot;
      if(y<-6){
        for(let j=0;j<3;j++)oval(c,0,-17-j*4,16,4,j%2?'#ffb92e':'#823759');
      }
      sprite(c,'spring',0,0,y);c.restore();
      sprite(c,'plate',0);
      for(const s of [-1,1])lamp(c,48*s,-22,t,4.5);
      if(u<.22){
        for(let j=0;j<2;j++){
          c.save();c.globalAlpha*=1-u/.22;c.translate(0,-52-j*21+sin(t*17)*4);
          path(c,'M-13 4L0 -5L13 4',null,'#772135',8);
          path(c,'M-13 4L0 -5L13 4',null,'#fff398',5);c.restore();
        }
      }
      break;
   }
   case 'gate':{
      // Transparent landing marks anticipate the exact lowest edge.
      if(u<1){
        const end=134*(1-u);c.save();
        c.setLineDash([9,10]);
        for(const s of [-1,1])streak(c,s*83,-50,s*83,end,'#fffdea',4);
        c.setLineDash([]);rect(c,-88,end-5,176,6,3,'#ff5d44ad');c.restore();
      }
      for(const s of [-1,1]){
         const x=s*78,y=-98-134*u;
         streak(c,x,-76,x,y,'#342a51',12);streak(c,x-1.6,-76,x-1.6,y,'#cfdaec',4.8);
         rect(c,x-17,y-12,34,28,8,'#534274','#302350',2);
         const w=21+17*Math.abs(cos(t*22));
         oval(c,x,y-14,w,4,'#413659');oval(c,x-4,y-15,w*.65,1.8,'#a2f1ff');
      }
      sprite(c,'gate',0);
      for(const s of [-1,1])lamp(c,s*79,-85,t,8);
      break;
   }
   case 'amp':{
      const pulse=.5+.5*sin(t*20),z=u*93;
      sprite(c,'amp',0,0,-z);
      sprite(c,'amp',0);
      for(const y of [-43,-z-43]){
        if(y< -43&&u<.99)continue;
        const x=-10;
        c.save();c.globalAlpha*=pulse*.64;c.strokeStyle='#ffaf6f';c.lineWidth=3;
        c.beginPath();c.arc(x,y,25,0,2*PI);c.stroke();c.restore();
      }
      for(const s of [-1,1])for(let i=0;i<2;i++){
        c.save();c.translate(s*(61+i*11+pulse*4),-47-z*.76);c.scale(s,1);
        c.beginPath();c.strokeStyle=i?'#ff62b0':'#ffe376';c.lineWidth=4.6;c.lineCap='round';c.globalAlpha*=.5+.47*pulse;
        c.arc(-21,0,22+i*3,-.69,.69);c.stroke();c.restore();
      }
      break;
   }
  }
  c.restore();return true;
}
function prompt(c,r,t){
  const [next,follow]=r.prompts();
  if(!next)return;
  const {o,eta,action}=next;
  const cues={jump:['空格',.38,'#ffce5c'],double:['空格 ×2',.62,'#ff95c0'],bank:['按住 ↓',.42,'#66efe4']};
  // Show the launch and the second tap as two beats. Only switch after
  // an actual jump, not while a previous obstacle is still being cleared.
  const second=action==='double'&&r.air===1&&eta<.76&&(r.vy>0||eta<.33);
  const cue=second?['再跳',.33,'#ff95c0']:o.brakePair?['急落 ↓',.53,'#66efe4']:cues[action];
  const remaining=Math.max(0,eta-cue[1]),strike=remaining<=.069;
  const k=Math.max(0,1-remaining/((second?.69:1.33)-cue[1]));
  const a=Math.min(1,(1.33-eta)*11,Math.max(0,(eta+.058)*20));
  const labels={slime:'薄荷芽',wing:'独角兽',boxes:'叠箱',banner:'低空横幅',cone:'路锥',rocket:'导弹'};
  const name=o.trap?host.CoastDrive.traps[o.trap].label:
    (o.guest?host.CoastDrive.critters[o.guest][1]:labels[o.type]);
  c.save();c.translate(633,157);
  if(follow){
    const label=follow.o.brakePair?'急落 ↓':cues[follow.action][0];
    c.save();c.translate(226,0);c.globalAlpha*=Math.min(1,(1.74-follow.eta)*10);
    rect(c,-70,-21,141,42,18,'#182748e0','#e4effeaa',1.7);
    type(c,'接',-48,1,18,'#e9e3dd',null);
    type(c,label,14,1,20,cues[follow.action][2],null);
    c.restore();
  }
  c.globalAlpha*=a;
  rect(c,-149,-34,298,70,26,'#182748ed',strike?cue[2]:'#fff9e5',3);
  rect(c,-139,-24,110,39,17,strike?cue[2]:'#e4efff');
  type(c,cue[0],-84,-4,22,'#192942',null);
  type(c,name,54,-4,name.length>5?21:24,'#fff8ea',null);
  rect(c,-125,21,250,5,2.5,'#8091af');
  if(k>.01)rect(c,-125,21,250*k,5,2.5,cue[2]);
  if(strike)twinkle(c,-142,-24,8+3*sin(t*23),cue[2]);
  c.restore();
}
host.RideHazards={paint,prompt,flame};
})(window);
