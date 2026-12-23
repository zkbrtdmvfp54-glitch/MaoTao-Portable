// Native vector artwork in local 40-unit coordinates. The outer cursor rig
// supplies the Windows state, frame clock, pointer tool and absolute hotspot.
export const blueberryPalette = Object.freeze({
  fur:'#84b3ff',hi:'#c5e1ff',eye:'#254aaf',rim:'#183773',blush:'#ffac94'
});

export function drawBerryCat(g,cx,cy,r,t,pal,style,pose={}) {
  const ink=pal.rim, snow='#fffbf5', doodle=style==='doodle';
  const pen=doodle?2.15:1.42;
  const lift=Math.sin(t), wave=Math.cos(t);
  const fill=(color,edge,w)=>{
    if(color){ g.fillStyle=color; g.fill(); }
    if(edge){ g.strokeStyle=edge; g.lineWidth=w; g.stroke(); }
  };
  function oval(x,y,w,h,c,outline=false,angle=0) {
    g.beginPath();g.ellipse(x,y,w,h,angle,0,Math.PI*2);
    fill(c,outline?ink:null,pen*.83);
  }
  function path(d,color,edge=ink,w=pen) {
    const p=new Path2D(d);
    if(color){g.fillStyle=color;g.fill(p);}
    if(edge){g.strokeStyle=edge;g.lineWidth=w;g.stroke(p);}
  }
  function wash(y,y2,top,mid,bottom) {
    if(doodle)return mid;
    const gradient=g.createLinearGradient(0,y,0,y2);
    gradient.addColorStop(0,top);gradient.addColorStop(.55,mid);gradient.addColorStop(1,bottom);
    return gradient;
  }
  function spark(x,y,r,color) {
    g.save();g.translate(x,y);g.scale(r,r);
    path('M0-1 Q.22-.38 .45-.3 L1-.15 .54.26 .63.96 0 .64-.63.96-.54.26-1-.15-.45-.3Z',color,null);
    g.restore();
  }
  g.save();g.translate(cx,cy);g.scale(r/16.5,r/16.5);g.lineJoin=g.lineCap='round';
  const sky=wash(-16,8,pal.hi,pal.fur,pal===blueberryPalette?'#6597ed':pal.fur);
  // Only the face travels with the tool. Keep the existing system hotspots.
  g.translate(0,3.1+lift*.79);g.rotate((pose.tilt||0)+wave*.039);
  // Ears and cheek fur follow the nod. Keep the tuft silhouettes at 32px.
  for(const side of [-1,1]){
    g.save();g.scale(side,1);
    path('M6-12 Q10-19 16-18 Q20-17 17-5 L13-4Z',pal.hi);
    path('M10-12 Q14-17 15.6-15.5 Q16.6-14 16-8Z','#ffdfc8',null);
    g.restore();
  }
  path('M-18-4 Q-18-12-8-14 L-9-15 Q-6-15-4-14 Q-1-16 2-14 Q8-15 13-11 Q18-8 18.4-3 L20 .4 L18 0 Q21 3 18.2 4 L18.8 6 L16.3 5.4 Q13 10 5 9.5 Q0 11-7 9.2 Q-15 9-17 6 L-19.2 7 L-18.8 4 L-21 4 Q-21.5 2-18.8-.1 L-20.4 .3Z',sky);
  path('M-14 4Q-13-.5-9-.6Q-5 0-3-1.4L0-.6L3-1.4Q6-.4 10-.5Q15 0 14 4Q14 8 8 8Q1 10-5 8.6Q-13 9-14 4Z',snow,null);
  for(const side of [-1,1]){
    g.save();g.scale(side,1);
    oval(10.5,4.75,2.65,1.23,pal.blush,false,-.13);
    path('M14 .55l2.5-.65M14.7 2.65l2.1.25',null,'#3458ae',1);
    if(!doodle){oval(11.2,-8.7,1.55,.77,'#ffffff98',false,.59);oval(13.7,-6.6,.61,.69,'white');}
    g.restore();
    const ex=side*7.02+(pose.lookX||0)*.78, ey=.94+(pose.lookY||0);
    if(pose.happy||pose.blink||lift>.98){
      g.save();g.translate(ex,ey);
      path(pose.happy?'M-3.25 .2Q0-3.1 3.25 .2':'M-3.1 0Q0 1.9 3.1 .1',null,'#213771',2);
      g.restore();
    }else{
      oval(ex,ey,4.74,5.1,'#ffedcb',true);
      oval(ex-side*.25,ey,3.8,4.52,wash(-4,5,'#192e75','#385ccb','#719df6'));
      spark(ex+.76,ey-1.25,2.22+.3*wave,'#ffe68f');
      oval(ex-1.9,ey+.95,.85,.92,'white');
    }
  }
  path('M-1.4 .8 Q0 .15 1.4 .8 Q0 3.7-1.4 .8Z','#ec9277',null);
  path('M-2.1 2.65Q-1 4 .03 2.4Q1.3 4 2.1 2.65',null,'#ad605e',.78);
  // Berry fascinator, mint leaves, twinkle and a cream paper tag.
  g.save();g.translate(-1.3,-15.7);g.rotate(-.18+lift*.079);
  path('M-6 .7 C-7-6 .2-8 4-4 Q9 3 3 4.3 Q-6 5-6 .7Z',wash(-6,5,'#9bbbff','#416ee2','#273994'),'#182e73',pen*.8);
  path('M-.5-4 C-5-3-5-9-.2-6.3 C3.3-9.7 7-6 3.3-4.7 L.6-4Z','#92cf90','#345e67',1.13);
  oval(-3.25,-1.95,1.48,.98,'#f7ffff',false,-.59);
  g.translate(5,1.1);g.rotate(.09);
  path('M-2.6-2.5L2.6-2.5L2.6 2.5H-2.6Z','#fffbea','#966338',.78);
  spark(0,0,1.7,'#5589e8');g.restore();g.restore();
}
