// 试戴台与合影共用年画纹样。图案只画在桌面背景，透明导出不携带纹样。
const SpringPrint=(()=>{
  const {PI,cos,sin,min,max}=Math;
  const names=['青瓷','雾蓝','夜色','米白'];
  const colors=['#548789','#859fb6','#353541','#eee8db'];
  const yaw=[7,-19,17,12,-18,28,0,10,-17];
  const pi=PI/180;
  function pose(id,age,reduced=false){
    const k=new KittenMotion({stationary:true,reduced});
    k.use(id,true);
    let m=k.step(0);
    for(let i=0,n=Math.ceil(age*60);i<n;i++)m=k.step(age/n);
    return m;
  }
  function circle(c,x,y,r,ink){
    c.fillStyle=ink;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill();
  }
  function flower(c,x,y,r,a=0,color='#ee5947'){
    c.save();c.translate(x,y);c.rotate(a);
    for(let i=0;i<5;i++){c.rotate(PI*.4);circle(c,0,-r*.59,r*.434,color)}
    circle(c,0,0,r*.259,'#ffdf81');
    for(let j=0;j<5;j++){c.rotate(PI*.4);circle(c,0,-r*.427,r*.055,'#fff1b7')}
    c.restore();
  }
  function cloud(c,x,y,k,ink){
    c.save();c.translate(x,y);c.scale(k,Math.abs(k));c.fillStyle=ink;
    c.fill(new Path2D('M-14 21 C-20 10 -23 -5 -11 -16 C-2 -25 10 -27 20 -20 C31 -43 65 -48 84 -25 C103 -33 121 -23 124 -8 C140 -9 145 10 135 15 C129 20 120 17 120 10 C120 5 126 3 129 7 C128 2 123 0 118 4 C111 9 116 21 127 21 H-14Z'));
    c.lineCap='round';c.strokeStyle=ink;c.lineWidth=4;c.beginPath();c.moveTo(-3,30);c.lineTo(78,30);
    c.moveTo(91,30);c.lineTo(112,30);c.stroke();c.restore();
  }
  function petal(c,x,y,r,a,color){
    c.save();c.translate(x,y);c.rotate(a);c.scale(.66*r,r);
    c.beginPath();c.moveTo(0,1);c.bezierCurveTo(-1.54,-.3,-.84,-1.47,0,-.89);
    c.bezierCurveTo(.88,-1.31,1.49,-.53,0,1);c.closePath();c.fillStyle=color;c.fill();c.restore();
  }
  function pattern(c,w,h,color,gallery=false){
    const dim=color===3,scale=min(w/580,h/500),q=dim?'rgba(129,98,57,.085)':'rgba(255,253,227,.108)';
    c.fillStyle=colors[color];c.fillRect(0,0,w,h);
    const gold=dim?'#d99845':'#ffda88',ivory=dim?'#c67c55':'#ffebbc';
    if(gallery){
      for(const [x,y,s] of [[-.014,.128,1.66],[1.001,.186,-1.46],[-.02,.582,1.14],[1.013,.61,-1.47],[.2,.968,1.22],[.77,.971,-.91]]){
        cloud(c,x*w,y*h,s,q);
      }
      for(const [u,v,r] of [[.128,.057,7],[.83,.072,5],[.944,.057,8],[.062,.041,4],[.027,.448,6],[.963,.496,7],[.421,.972,5],[.854,.942,5]]){
        petal(c,w*u,h*v,r,u*8,ivory);
      }
    }else{
      for(const [x,y,s] of [[-.048,.295,.97],[1.04,.183,-.98],[-.045,.796,.774],[1.029,.684,-1.14]]){
        cloud(c,x*w,y*h,s*scale,q);
      }
      for(const [x,y,r,a] of [[.179,.145,5.8,.86],[.851,.305,5.3,.63],[.89,.814,6.4,-1.04],[.12,.636,5.8,-.86]]){
        petal(c,x*w,y*h,r*scale,a,ivory);
      }
      for(const [x,y,r] of [[.126,.434,2.3],[.232,.094,2.41],[.823,.858,2.4],[.914,.381,2.73],[.128,.682,1.86],[.891,.77,1.72]]){
        circle(c,x*w,y*h,r*scale,gold);
      }
      flower(c,w*.117,h*.465,10.47*scale,.38,dim?'#e98271':'#fca48b');
      flower(c,w*.875,h*.792,9.86*scale,-.25,dim?'#d86250':'#ffab87');
    }
  }
  function shadow(c,x,y,w,h,fade=1){
    c.save();c.translate(x,y);c.scale(w,h);c.globalAlpha*=fade;
    const grad=c.createRadialGradient(0,0,.13,0,0,1);
    grad.addColorStop(0,'rgba(21,39,47,.21)');grad.addColorStop(1,'rgba(26,34,43,0)');
    c.fillStyle=grad;c.fillRect(-1,-1,2,2);c.restore();
  }
  function album(canvas,scale=1.5,color=0){
    const w=1200,h=1200,dark=color===3,ink=dark?'#60402d':'#fff7e4',gold=dark?'#cd8031':'#fdda88';
    canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
    const c=canvas.getContext('2d',{willReadFrequently:true});
    c.scale(scale,scale);pattern(c,w,h,color,true);
    c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';
    c.font='900 51px "Noto Serif SC","STKaiti","KaiTi","Microsoft YaHei",serif';
    c.fillText('小羊的新春衣橱',w/2,72);
    for(const sign of [-1,1]){
      const X=w/2+sign*238;
      c.strokeStyle=gold;c.lineWidth=2.2;c.lineCap='round';
      c.beginPath();c.moveTo(X+sign*34,72);c.lineTo(X+sign*110,72);c.stroke();
      circle(c,X+sign*122,72,3.6,gold);
      flower(c,X,71,20,.09*sign,'#ee5544');
      petal(c,X+sign*21,47,7,sign*.79,gold);
      petal(c,X+sign*20,93,5,-sign*.92,ink);
    }
    c.font='630 26px "Noto Sans SC","Microsoft YaHei",sans-serif';
    for(const [i,item] of SpringWear.items.entries()){
      const x=218+i%3*382,base=119+Math.floor(i/3)*351;
      const size=241,Y=base+173;
      const m=pose('idle',.28+i*.113);
      shadow(c,x,Y+size*.419,size*.356,size*.041,.83);
      SpringWear.draw(c,x,Y,size,m,yaw[i]*pi,item.id,{ear:1});
      c.fillStyle=ink;c.fillText(item.name,x,base+309);
    }
    return canvas;
  }
  function cutout(id,m,angle,res=1536,pitch=0){
    const output=document.createElement('canvas');output.width=output.height=res;
    const c=output.getContext('2d',{willReadFrequently:true});
    // Fit every rolling pose from its actual projected bounds. Leave the same
    // scale across normal poses so switching outfits never resizes the lamb.
    const fit={...SpringWear.fitFor(id),pitch},s=Sheep.rig(m,angle,fit),model=SpringWear.get(id,0);
    let [l,t,r,b]=s.bounds;
    if(model){
      const B=WearPaint.bounds(model,[...s.joints.axes,SoftMesh.zero],SpringWear.motion(m,s));
      l=min(l,B[0]);t=min(t,B[1]);r=max(r,B[2]);b=max(b,B[3]);
    }
    const unit=res/max(111,r-l+12,b-t+12);
    const x=res/2-(l+r)*unit/2,y=res/2-((t+b)*.5+s.yShift)*unit;
    SpringWear.draw(c,x,y,90*unit,m,angle,id,{pitch,viewport:[res*.032,res*.032,res*.968,res*.968]});
    return output;
  }
  return {pose,pattern,album,cutout,shadow,colors,names,yaw};
})();
