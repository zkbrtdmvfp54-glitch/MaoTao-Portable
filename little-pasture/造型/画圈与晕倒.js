// 画圈用最近不到一秒的坐标，单位为逻辑像素和秒。与桌面端/画圈手势.cs 同步。
// 不累计总路程。直线猛甩、拖拽、往返摆动和缓慢绕圈都不能触发。
const LambTumble=(()=>{
  const {PI,sin,cos,min,max,abs,hypot,atan2}=Math;
  const {ease,inOut}=K1;
  const duration=3.4;
  class Tracker {
    constructor(){this.points=[];this.until=0}
    reset(){this.points.length=0}
    move(x,y,now){
      if(now<this.until)return false;
      const p=this.points,prev=p.at(-1);
      if(prev){
        const dt=now-prev.t;
        if(dt<.007)return false;
        if(dt>.18)this.reset();
        else if(hypot(x-prev.x,y-prev.y)<2.5)return false;
      }
      while(p.length&&now-p[0].t>.94)p.shift();
      p.push({x,y,t:now});
      let left=x,right=x,top=y,bottom=y;
      // 尝试不同起点，允许入圈之前有一小段直线。
      for(let i=p.length-2;i>=0;i--){
        const v=p[i];
        left=min(left,v.x);right=max(right,v.x);top=min(top,v.y);bottom=max(bottom,v.y);
        const w=right-left,h=bottom-top;
        if(p.length-i<8||min(w,h)<38||min(w,h)<max(w,h)*.42)continue;
        if(hypot((x-v.x)/w,(y-v.y)/h)>.37)continue;
        let sweep=0,travel=0,u=0,q=0;
        for(let j=i;j<p.length;j++){
          const a=(2*p[j].x-left-right)/w,b=(2*p[j].y-top-bottom)/h;
          const r2=a*a+b*b;
          if(r2<.17||r2>1.94){sweep=0;break}
          if(j>i){
            const d=atan2(u*b-q*a,u*a+q*b);
            if(abs(d)>1.68){sweep=0;break}
            travel+=abs(d);sweep+=d;
          }
          u=a;q=b;
        }
        if(abs(sweep)>=1.79*PI&&abs(sweep)>=.83*travel){
          this.reset();this.until=now+duration+1.05;
          return true;
        }
      }
      return false;
    }
  }
  // 围绕脊柱侧翻，先踉跄，再仰倒、交替蹬腿，最后撑起来。
  // 姿态直接参与关节、毛团、脸和配饰的空间投影，脚和帽子都保留深度。
  // Fade out before the body tips past the side. Bring the item back only
  // once the hooves are down and the head is upright again.
  const topOpacity=t=>1-inOut(t,.055,.435,2.98,3.34);
  function pose(t){
    const m=LambLife.state('idle',0,t).m;
    const out=ease((t-.24)/.52),up=ease((t-2.35)/.61),f=out-up;
    const wobble=inOut(t,.04,.17,.3,.46);
    const bounce=max(0,t-.75),rebound=max(0,t-2.95);
    const sprawl=inOut(t,.43,.74,2.38,2.72);
    m.tip=PI*f-.255*wobble+.22*sin(15*bounce)*Math.exp(-3.65*bounce)
        -.146*sin(19*rebound)*Math.exp(-8*rebound);
    m.roll=sprawl*(.039+.044*sin(t*6.7));
    m.splay=sprawl;
    m.topOpacity=topOpacity(t);
    m.dizzy=inOut(t,.02,.165,2.58,2.99);
    m.head=.45*wobble-.078*sprawl*sin(t*7.94);
    m.flick=-3.9*sprawl+sin(12*t)*m.dizzy*1.75;
    m.earWave=sin(t*14)*m.dizzy*1.9;
    m.blink=inOut(t,2.84,2.93,2.995,3.09);
    m.purr=inOut(t,2.88,3,3.04,3.18)*.8;
    m.wag=.17*m.dizzy*sin(t*9);
    m.rotor=t*4.86;
    const yaw=.45*sin(f*2*PI)+.36*sin(t*13)*wobble+.067*sin(t*6.1)*sprawl;
    const lift=.241*ease((f-.31)/.68)+.044*sin(f*PI)**2+.026*inOut(t,2.79,2.93,2.96,3.08);
    return {m,yaw,lift};
  }
  function render(c,x,y,z,t,id,view,options={}){
    const {m,yaw,lift}=pose(t);
    // 指针靠近顶边时羊在热点下方，翻身只需轻微上移，避开点击圆点。
    const cy=y-z*lift*(options.centered?.23:options.below?.146:1),live=options.live??1;
    const align=(options.facing||0)*(1-inOut(t,0,.235,2.94,duration));
    const s=SpringWear.draw(c,x,cy,z,m,yaw+align,id,{viewport:view,live},options.rim??true);
    // 一小圈轻快的金色光点只出现在仰躺阶段。
    const show=inOut(t,.69,.93,2.18,2.52);
    if(show>0){
      c.save();c.translate(x,cy-.566*z);c.scale(z/90,z/90);
      c.globalAlpha*=show;c.lineCap='round';
      for(let i=0;i<3;i++){
        const a=t*5.25+i*(2*PI/3);
        c.beginPath();c.ellipse(0,0,25,5.1,-.09,a-.98,a-.24);
        c.strokeStyle='#ffbc36';c.lineWidth=1.65;c.stroke();
        const X=cos(a)*25,Y=sin(a)*5.1-.09*X;
        c.beginPath();c.arc(X,Y,2.41+.68*sin(a),0,2*PI);
        c.lineWidth=1.5;c.strokeStyle='#fff9df';c.stroke();
        c.fillStyle=i===1?'#ff915b':'#ffbf2e';c.fill();
      }
      c.restore();
    }
    return s;
  }
  return {duration,Tracker,topOpacity,pose,render};
})();
