// 背景只在尺寸、缩放或视图变化时重绘。远景、近景和小羊互相独立。
const LambField=(()=>{
  const {PI,sin,cos,min,max}=Math;
  function oval(c,x,y,rx,ry,color,a=0){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,a,0,PI*2);c.fill();
  }
  function path(c,d,color,stroke=0){
    const p=new Path2D(d);
    if(stroke){c.strokeStyle=color;c.lineWidth=stroke;c.lineCap='round';c.lineJoin='round';c.stroke(p)}
    else{c.fillStyle=color;c.fill(p)}
  }
  function daisy(c,x,y,r,gold=false){
    c.save();c.translate(x,y);c.rotate(x*.2);
    for(let j=0;j<6;j++){c.rotate(PI/3);oval(c,0,-.67*r,.353*r,.54*r,gold?'#ffe474':'#fffdf1')}
    oval(c,0,0,r*.42,r*.42,gold?'#ee9944':'#ffc551');c.restore();
  }
  function tree(c,x,y,z,alt=false){
    c.save();c.translate(x,y);c.scale(z,z);
    oval(c,8,0,31,4,'#529a782d');
    path(c,'M-4 -22 L-3 0 Q0 2 4 0 L4 -25Z','#936e57');
    path(c,'M-4 -10 C-27 -10 -27 -36 -19 -45 C-20 -61 -9 -79 2 -78 C19 -76 21 -56 23 -42 C37 -16 13 -7 -4 -10Z',alt?'#448d71':'#548f61');
    path(c,'M-13 -20 Q-32 -26 -19 -47 C-20 -65 -7 -80 3 -78 Q14 -75 16 -63 Q19 -49 12 -46 Q19 -29 6 -25 Q-1 -18 -13 -20Z',alt?'#60a982':'#83af5c');
    oval(c,-8,-52,3,6,'#b4d980',.41);oval(c,0,-60,2.1,3.4,'#b4d980',-.2);c.restore();
  }
  function barn(c,x,y,z){
    c.save();c.translate(x,y);c.scale(z,z);c.lineJoin='round';
    oval(c,-1,0,63,6,'#537e5240');
    path(c,'M-50 0V-38L-20 -69 10 -40V0Z','#ffebba');
    path(c,'M10 -38H55V0H10Z','#e5b776');
    path(c,'M-19 -69H23L41 -57 59 -35H8L-6 -55Z','#cd583e');
    path(c,'M-21 -69H23L41 -57H-5Z','#ee8060');
    path(c,'M-54 -36L-38 -58 -20 -70 -3 -58 13 -36','#a54634',7);
    path(c,'M-54 -35L-38 -57 -20 -69 -3 -57 13 -35','#fff6d8',3);
    path(c,'M-35 0V-24H-6V0Z','#ae644b');
    path(c,'M-35 0V-24H-6V0M-35 -24L-6 0M-35 0L-6 -24','#fff9df',2.3);
    oval(c,-20,-42,6.4,6.4,'#fff7d6');oval(c,-20,-42,4.2,4.2,'#786c55');
    for(const i of [19,38]){c.fillStyle='#fff7d6';c.fillRect(i,-24,11,13);c.fillStyle='#788776';c.fillRect(i+2,-22,7,9)}
    c.restore();
  }
  function fence(c,x,y,z,side){
    c.save();c.translate(x,y);c.scale(side*z,z);
    const beam='#f7dfae';
    for(const k of [-22,-9]){
      path(c,'M-7 '+k+'L245 '+(k-37),beam,7);
      path(c,'M-7 '+(k-3)+'L245 '+(k-40),'#fff5d7',2);
    }
    for(let i=0;i<=5;i++){
      c.save();c.translate(i*47,-7*i);c.rotate((i%3-1)*.05);
      path(c,'M-5 1V-27Q-5 -30 0 -34Q5 -30 5 -27V1Z','#ffedc8');
      path(c,'M2 -32L5 -27V1H2Z','#dcbc84');oval(c,-.7,-21,1.35,1.35,'#d6a56f');
      c.restore();
    }c.restore();
  }
  function paint(c,w,h,follow=false){
    c.save();
    const z=min(w/950,h/483),k=min(w/685,h/455),mobile=w<561;
    const sky=c.createLinearGradient(0,0,0,h*.69);
    sky.addColorStop(0,'#a7dce6');sky.addColorStop(1,'#fffae0');c.fillStyle=sky;c.fillRect(0,0,w,h);
    function cloud(x,y,s){
      c.save();c.translate(w*x,h*y);c.scale(s*z,s*z);
      path(c,'M-69 8 Q-71 -7 -53 -9 Q-45 -31 -23 -24 C-4 -65 45 -56 49 -23 Q71 -24 80 -6 C96 -5 102 9 89 10H-60Q-68 10 -69 8Z','#fffef2d1');
      path(c,'M48 18H98M106 18H116','#fffef296',4);c.restore();
    }
    oval(c,w*.793,h*.184,30*z,30*z,'#fff4c2');
    cloud(.175,.226,.91);cloud(.825,.238,.77);cloud(.577,.115,.36);cloud(.01,.39,.48);
    c.save();c.scale(w/1000,h/500);
    path(c,'M0 252 Q65 240 132 212 Q208 175 304 231 Q440 313 579 232 Q696 165 782 204 Q936 265 1000 210 V500 H0Z','#88bca2');
    path(c,'M0 204 Q130 192 339 292 Q419 336 602 266 Q820 168 1000 216 V500 H0Z','#b4d482');
    path(c,'M310 307 Q710 209 1000 196 V500H310Z','#9bc775');
    c.restore();
    tree(c,w*.783,h*.496,z*.65,true);tree(c,w*.743,h*.5,z*.43);
    barn(c,w*.844,h*.479,z*.87);tree(c,w*.926,h*.466,z*.82);tree(c,w*.96,h*.47,z*.57,true);
    c.save();c.scale(w/1000,h/500);
    path(c,'M0 250 C190 183 521 351 735 290 Q924 230 1000 242 V500H0Z','#c9df88');
    path(c,'M0 329 C402 286 795 297 1000 246 V500H0Z','#a8d087');
    path(c,'M0 313 Q265 269 600 327 Q860 361 1000 298 V500H0Z','#b8d988');
    c.restore();
    tree(c,w*.058,h*.579,z*1.55,true);tree(c,w*.133,h*.568,z*.94);tree(c,w*.172,h*.565,z*.55,true);
    fence(c,w*.201,h*.628,z*.91,-1);fence(c,w*.808,h*.637,z*.94,1);
    const green=c.createLinearGradient(0,h*.58,0,h);green.addColorStop(0,'#c5e58e');green.addColorStop(1,'#94cc83');
    c.beginPath();c.moveTo(0,h*.67);c.quadraticCurveTo(.52*w,h*.481,w,h*.678);c.lineTo(w,h);c.lineTo(0,h);c.fillStyle=green;c.fill();
    let seed=29;
    const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
    const u=max(.69,k);
    for(let i=0;i<(mobile?73:185);i++){
      const x=rng(),y=.63+rng()*.39;
      if(x>.27&&x<.73&&y<.917)continue;
      const a=x*w,b=y*h,s=(.25+1.8*(y-.53))*u;
      if(i%3===0){
        oval(c,a-2*s,b,1.7*s,4*s,'#609e5f65',-.65);
        oval(c,a+2*s,b-1*s,1.8*s,5*s,'#609e5f65',.54);
      }else oval(c,a,b,(2+6*rng())*s,1.6*s,i%2?'#7cb6797a':'#d9ef9999');
    }
    for(const [x,y,r] of [[.054,.766,4.3],[.104,.836,5.7],[.22,.98,7],[.27,.74,3],[.678,.945,4],[.806,.779,4],[.933,.827,6],[.96,.802,4],[.856,.955,8],[.029,.937,9],[.127,.96,5],[.751,.74,3]]){
      if(mobile&&((x<.12&&y<.9)||x>.9&&y<.9))continue;
      daisy(c,x*w,y*h,r*u,x>.92||x===.22||x===.678||x===.054);
    }
    if(follow){c.fillStyle='#e9f6f330';c.fillRect(0,0,w,h)}
    c.restore();
  }
  return {path,oval,daisy,paint};
})();
