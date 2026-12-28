// 同一套关节供 Windows 动态指针和三维试戴使用。所有时序均以秒计。
const LambLife=(()=>{
  const {PI,cos,sin,min,max,abs,hypot}=Math;
  const {clamp,ease,inOut}=K1;
  const {path,oval,daisy}=LambField;
  const actions={
    graze:['吃青草',4.15,'低头吃草'],chase:['追蝴蝶',4.36,'在追蝴蝶'],
    stretch:['伸懒腰',3.12,'伸个懒腰'],fluff:['抖抖毛',1.96,'抖一抖'],
    nap:['打个盹',5.62,'睡着了'],cuddle:['摸摸头',2.45,'蹭蹭你的手'],
    jump:['蹦一下',1.47,'开心跳跳'],baa:['咩一声',1.1,'咩～'],
    idle:['站立',Infinity,'自由活动']
  };
  const ids=Object.keys(actions).slice(0,-1);
  const auto=['graze','chase','fluff','stretch','graze','jump','nap'];
  const base=SpringPrint.pose('idle',.28);
  function state(id,t,clock,aim=[0,0],quiet=false){
    const between=(a,b,c,d)=>inOut(t,a,b,c,d),rise=(a,b)=>ease((t-a)/(b-a));
    const a=clamp(aim[0],-1,1),b=clamp(aim[1],-1,1);
    const calm=quiet&&id==='idle';
    const m={...base,time:clock,rotor:.72*clock,phase:0,head:a*.40,gy:b*.7,gx:a,
      blink:calm?0:inOut(clock%4.75,1.64,1.73,1.77,1.87),reduced:calm,
      flick:0,earWave:0,bow:0,wag:0,reach:0,leap:0,nibble:0};
    let yaw=.09*a,dx=0,dy=0,hop=0,grain=0;
    if(id==='graze'){
      const dip=between(.19,.91,1.37,2.09),want=between(0,.55,2.43,3.94);
      grain=between(1.04,1.21,3.06,3.56);
      const chew=.5-.5*cos(PI*4.55*(t-1.02));
      yaw+=want*.335;m.head=(1-want)*m.head+want*.174;
      m.gy=dip;m.gx=.55*want;
      m.bow=.393*dip-.086*between(1.6,2.26,2.62,3.52)+grain*.046*chew;
      m.lie=.285*dip;m.reach=3.94*dip;
      m.nibble=grain*(.23+.59*chew);
      m.flick=-1.96*dip+grain*chew*2.39;m.wag=sin(t*8)*want*.234;
      m.purr=.98*between(2.35,2.62,3.19,3.54);
      m.blink=max(m.blink,between(.91,1.06,1.34,1.6));
      dx=.024*want;
    }else if(id==='chase'){
      const look=between(0,.45,3.65,4.3),sweep=sin(1.63*t-.14);
      const land=between(1.88,2.52,2.84,3.32);
      const target=look*(1-land)*sweep;
      yaw+=.346*target;m.head=(1-look)*m.head+.5*target;
      m.gx=target;m.gy=-.81*look*(1-land);
      m.bow=-.19*look*(1-land)+.068*land;
      m.earWave=1.77*target;m.flick=1.6*look+3.9*between(2.89,3.05,3.24,3.61);
      m.blink=max(m.blink,between(2.78,2.88,3.02,3.23));
      m.swatR=.65*between(.81,1.09,1.31,1.74);
      hop=.055*between(2.96,3.13,3.16,3.42);
      dx=.061*target;
    }else if(id==='stretch'){
      const bow=between(.02,.91,1.64,2.38),up=between(1.91,2.52,2.61,3.11);
      yaw+=.485*bow;m.stretch=bow;m.lie=.513*bow;
      m.reach=13.83*bow;m.bow=.118*bow-.263*up;
      m.purr=between(.41,.76,1.8,2.41);
      m.flick=-1.84*bow+2.41*up;m.nibble=.98*between(1.72,2.19,2.44,2.69);
      m.leap=1.66*up;dx=-.047*bow;m.wag=.33*bow;
    }else if(id==='fluff'){
      const pulse=between(.06,.27,1.26,1.87),r=t*23.33;
      yaw+=sin(r)*.128*pulse;m.head=m.head*(1-pulse)+sin(r-.57)*.374*pulse;
      m.earWave=4.65*pulse*cos(r+1.14);m.wag=.314*pulse*sin(r-1.16);
      m.flick=2.15*pulse*cos(.5*r);m.bow=.067*pulse*sin(.5*r);
      m.purr=pulse;m.leap=1.24*pulse*cos(r);dx=.013*pulse*sin(r+.71);
    }else if(id==='nap'){
      const rest=between(.08,.93,4.68,5.5),breath=sin((t-.74)*3.4);
      yaw+=.185*rest;m.head=m.head*(1-rest)-.05*rest;
      m.lie=rest;m.gy=rest;m.bow=rest*(-.079+.036*breath);
      m.blink=max(m.blink,between(.16,.74,4.57,5.07));m.leap=.71*breath*rest;
      m.flick=.73*breath*rest+2.9*between(4.75,4.9,5,5.5);
      m.earWave=2.7*between(2.25,2.32,2.38,2.65);
      dy=.024*rest;
    }else if(id==='cuddle'){
      const u=between(.02,.3,1.77,2.42),rub=sin(t*5.73);
      m.head=m.head*(1-u)+u*(.22*rub+.29*a);
      m.bow=-.203*u;m.purr=u;m.lie=.16*u*(1-rub);
      m.wag=.284*sin(t*12)*u;m.flick=1.64*u;m.earWave=2.05*rub*u;
      yaw+=u*(.127*a+.09*rub);dx=.019*rub*u;
    }else if(id==='jump'){
      const arc=(s,d)=>{const u=clamp((t-s)/d);return 4*u*(1-u)};
      const push=between(0,.14,.15,.264),land=between(.648,.77,.78,.899),bump=between(1.1,1.166,1.2,1.45);
      hop=.132*arc(.225,.503)+.063*arc(.83,.309);
      m.lie=.46*push+.37*land+.22*bump;m.purr=between(.19,.39,1.14,1.39);
      m.flick=4.15*(push+land+bump)-25*hop;m.bow=-1.25*hop;
      m.swatL=hop*5.3;m.swatR=hop*5.3;
      yaw+=.117*sin(t*6)*between(0,.35,1.1,1.46);
    }else if(id==='baa'){
      const call=between(.005,.19,.7,1.058);
      m.meow=call;m.bleat=call;m.flick=.93*call;m.wag=.17*sin(t*9)*call;
      m.head*=1-call;m.gy*=1-call;yaw-=.08*call;
    }
    return {id,m,yaw,t,clock,hop,dx,dy:dy-hop,grain};
  }
  // A rosette of soft, folded leaves. The crease, curved edges, pale tip
  // and the attached shadow use one bend, both here and at the lips.
  const leafInk=[
    ['#418767','#65b276','#93d081'],['#4c9d61','#8ace62','#bce878'],
    ['#5aaf57','#ace45f','#d5f480'],['#357f60','#58ab6f','#9adb7b']
  ];
  function blade(c,dir,height,width,tone,bend,dew=false){
    const [deep,light,glint]=leafInk[tone];
    c.save();c.rotate(dir);c.scale(width,height);
    const tip=bend;
    c.beginPath();
    c.moveTo(0,.035);
    c.bezierCurveTo(-.42,-.08,-1.26+tip*.4,-.54,-.88+tip,-.849);
    c.bezierCurveTo(-.62+tip,-1.07,.34+tip,-1.059,.75+tip,-.894);
    c.bezierCurveTo(1.36+tip,-.66,.878+tip*.26,-.176,0,.035);
    c.fillStyle=deep;c.fill();
    c.beginPath();c.moveTo(.06,-.074);
    c.bezierCurveTo(-.13+tip*.25,-.342,-.73+tip,-.794,tip+.15,-.813);
    c.bezierCurveTo(tip+.83,-.85,tip+.49,-.455,.06,-.074);
    c.fillStyle=glint;c.fill();
    c.beginPath();c.moveTo(.16,-.103);
    c.bezierCurveTo(-.55,-.302,tip-1.323,-.671,tip-.778,-.897);
    c.bezierCurveTo(-.41+tip,-1.076,.49+tip,-1.026,.784+tip,-.872);
    c.bezierCurveTo(1.171+tip,-.667,.776+tip*.4,-.304,.16,-.103);
    c.fillStyle=light;c.fill();
    c.beginPath();c.moveTo(-.08,-.175);
    c.bezierCurveTo(-.538,-.36,-.64+tip,-.682,-.157+tip,-.815);
    c.bezierCurveTo(-.277+tip,-.651,tip*.46-.105,-.374,-.08,-.175);
    c.fillStyle=glint;c.fill();
    if(dew){oval(c,tip-.42,-.838,.15,.044,'#edffaada',.05)}
    c.restore();
  }
  function grass(c,x,y,r,angle=0,full=1,wind=0,held=false){
    if(full<.008)return;
    c.save();c.translate(x,y);c.rotate(angle);
    const k=r/54;
    c.scale(k*(.6+.4*full),k*full);
    // Low side shoots have a different inclination from the central leaves.
    blade(c,-1.17+wind*.05,33,9.76,0,-.22);
    blade(c,1.04+wind*.05,36,10.63,3,.37);
    blade(c,-.612+wind*.092,48,11.93,1,.02,true);
    blade(c,.38+wind*.12,54,12.12,0,.32);
    blade(c,-.086+wind*.145,47,10.87,2,.37,true);
    blade(c,.883+wind*.1,35,8.89,1,.29);
    blade(c,-.928+wind*.064,31,9.16,1,-.18);
    blade(c,.22+wind*.073,23.4,7.8,1,-.06);
    if(!held){
      c.save();c.translate(-16,-2);c.rotate(-.39+.09*wind);
      path(c,'M0 0Q-3 -9 0 -16','#4e9260',2.1);
      daisy(c,0,-16,6.48);c.restore();
    }
    c.restore();
  }
  function heart(c,x,y,r,rot=0){
    c.save();c.translate(x,y);c.rotate(rot);c.scale(r,r);
    path(c,'M0 .87C-1.54 -.12 -1.02 -1.34 -.31 -.88Q-.06 -.74 0 -.52C.77 -1.67 1.85 -.37 0 .87Z','#fb766c');
    oval(c,-.48,-.62,.17,.099,'#ffd7bf',-.63);c.restore();
  }
  function moth(c,x,y,r,seconds,bank=0){
    c.save();c.translate(x,y);c.rotate(bank);c.scale(r/22,r/22);
    path(c,'M0 -3Q0 -11 -7 -14M0 -3Q0 -11 7 -14','#704b3b',1.34);
    for(const side of [-1,1]){
      c.save();c.scale(side*(.736+.267*cos(seconds*19.44)),1);
      path(c,'M0 2 C2 -8 17 -22 21 -13 C26 -6 17 2 12 3 C20 6 18 17 9 15 Q2 14 0 2Z','#f68947');
      path(c,'M2 0 C10 -12 17 -17 19 -12 C22 -5 11 0 2 0Z M3 4Q13 1 14 8Q12 16 7 11Z','#ffd560');
      oval(c,14,-9,2.5,2.8,'#fff7c3');oval(c,10,8,1.5,1.5,'#fff4b8');c.restore();
    }
    oval(c,0,1,2.6,8,'#784f37');oval(c,0,-5,3.1,3.1,'#64432e');
    c.restore();
  }
  function bite(c,x,y,r,t){
    const shrink=1-.243*ease((t-1.76)/.17)-.268*ease((t-2.29)/.17)-.233*ease((t-2.78)/.16)-.256*ease((t-3.18)/.18);
    if(shrink<=.004)return;
    c.save();c.translate(x,y);c.rotate(.46+.117*cos(t*14.3)-.37*ease((t-1.23)/.52));c.scale(r*shrink,r*min(1,shrink*2.1));
    path(c,'M0 0Q.16 .124 .366 .15','#458558',.068);
    c.translate(.18,.087);
    blade(c,2.307,.543,.156,0,-.11);
    blade(c,1.42,.847,.184,1,.25,true);
    blade(c,1.955,.567,.131,2,-.146);
    c.restore();
  }
  function love(c,x,y,z,t,offset){
    for(let i=0;i<3;i++){
      const d=clamp((t-offset-i*.37)/.96);
      if(d<=0||d>=1)continue;
      c.save();c.globalAlpha=1-ease((d-.56)/.44);
      const s=i%2?-1:1;
      heart(c,x+s*z*(.38+.135*d+.026*i),y-z*(.064+.282*d),z*(.028+.009*i)*sin(d*PI)**.49,.32*s);
      c.restore();
    }
  }
  // The returned landmarks are in scene pixels and include pitch, gait and leap.
  function render(c,x,y,z,a,id,view,props={}){
    const {m,t,clock,yaw}=a,action=a.id,sz=z/90,field=props.field;
    const cx=x+z*a.dx,cy=y+z*a.dy,floor=y+.426*z;
    if(field)SpringPrint.shadow(c,cx,floor,z*(.425-a.hop*.69),.063*z,1.31-4.51*a.hop);
    const s=SpringWear.draw(c,cx,cy,z,m,yaw,id,{viewport:view,live:props.live||0,pitch:props.pitch??0},!!props.rim);
    const point=p=>[cx+p[0]*sz,cy+(p[1]+s.yShift)*sz];
    const nose=point(s.nose),mouth=point(s.faceAt(s.lipX,s.lipY+(z>110?1.24:2.7)));
    const pad=field?Math.min(.375*z,field.w*.23):0;
    const start=field?[max(26,field.w*.5-min(field.w*.352,.779*z)),floor-.021*z]:null;
    let butterfly=null;
    if(field){
      const r=clamp(z*.156,36,79);
      if(props.drag)grass(c,props.drag[0],props.drag[1]+.63*r,r,.21,.99,sin(clock*7.53),true);
      else if(action!=='graze'||t>2.43){
        const g=action==='graze'?ease((t-2.43)/1.2):1;
        oval(c,start[0],start[1],.57*r,.084*r,'#507e5044');
        grass(c,start[0],start[1],r,.032*sin(2.2*clock),g,sin(clock*2.45));
      }
      if(action==='graze'&&t<1.73){
        const from=props.feed||start;
        const d=ease(t/.706);
        const gx=(1-d)*from[0]+d*mouth[0],gy=(1-d)*from[1]+d*floor-.069*z*sin(d*PI);
        const n=1-.416*ease((t-.54)/.394)-.238*ease((t-1.016)/.36)-.346*ease((t-1.37)/.36);
        grass(c,gx,gy,r,-.126*d,n,sin(clock*5.11),d>.19);
      }
    }
    if(!field&&action==='graze'&&t<1.7){
      const progress=inOut(t,0,.36,1.04,1.68),r=clamp(z*.248,10.5,44);
      grass(c,x+.21*z,y+.44*z,r,-.1,progress*(1-.33*ease((t-.55)/.39)),sin(t*4),true);
    }
    if(action==='graze'){
      if(t>1.073&&t<3.44)bite(c,...mouth,max(z*.113,field?0:6.35),t);
      for(let i=0;i<5;i++){
        const d=clamp((t-1.57-.31*i)/.54);
        if(d>0&&d<1)oval(c,mouth[0]+z*(.026+(.09+.028*sin(i))*d),mouth[1]+z*(.125*d*d-.044*sin(d*PI)),z*.008*sin(PI*d),z*.004,'#62913d',i+4*d);
      }
      love(c,cx,cy,z,t,2.51);
    }else if(action==='cuddle'){love(c,cx,cy,z,t,.13)}
    else if(action==='nap'){
      for(let j=0;j<3;j++){
        const d=((t+.524*j)%1.58)/1.58,g=inOut(t,.47,1.12,4.31,4.96)*sin(d*PI);
        if(g<.02)continue;
        const r=z*(.019+d*.021);
        c.save();c.globalAlpha=g;c.translate(cx+z*(.313+.152*d+.039*sin(PI*2*d)),cy-z*(.031+.421*d));c.rotate(-.19+.34*d);c.scale(r,r);
        path(c,'M-.75 -.84H.74L-.76 .74H.81','#43698b',.42);c.restore();
      }
    }else if(action==='fluff'||action==='jump'){
      for(let j=0;j<8;j++){
        const jumping=action==='jump';
        const d=clamp((t-(jumping?(j<4?.15:.763):.154+j*.132))/.694);
        if(d<=0||d>=1)continue;
        const k=j%2?-1:1,u=sin(d*PI);
        const X=x+z*k*((jumping?.16:.315)+.217*d+.038*sin(j)),Y=jumping?floor-z*(.073+.027*sin(j))*u:y-z*(.218*sin(j*5)+.22*d);
        oval(c,X,Y,z*.017*u,z*.014*u,'#fffef4');
        oval(c,X+z*.029*k,Y-z*.022,z*.008*u,z*.009*u,'#fffef4');
      }
    }
    if(action==='chase'||field){
      const u=action==='chase'?t:0;
      const extent=field?min(field.w*.342,z*.713):z*.525;
      const idleX=x+extent+z*.023*sin(1.28*clock),idleY=y-z*(.194+.039*cos(2.05*clock));
      const arrive=inOut(u,0,.86,3.57,4.32),land=inOut(u,1.87,2.43,2.98,3.54);
      let bx=idleX+(x+sin(u*1.67)*extent*.82-idleX)*arrive;
      let by=idleY+(-.135*z-.073*z*sin(u*4.98))*arrive;
      const r=field?clamp(z*.057,13,31):max(4.35,z*.079);
      bx+=(nose[0]-bx)*land;by+=(nose[1]-.41*r-by)*land;
      butterfly=[bx,by];
      moth(c,bx,by,r,clock,-.27+.32*arrive+.3*sin(clock*3.22));
    }
    const bounds=s.bounds.map((v,i)=>i%2?cy+(v+s.yShift)*sz:cx+v*sz);
    return {nose,mouth,center:[cx,cy],start,butterfly,size:z,s,bounds,pad};
  }
  function layout(w,h,id){
    const cap=id&&id!=='none',z=min(w*.824,h*(cap?.685:.784));
    return {w,h,z,x:w*.5,y:h*.838-z*.425};
  }
  const svg={
    graze:'<path fill="#449563" d="M24 41Q7 32 6 13Q22 19 24 41Z"/><path fill="#77b64c" d="M23 41Q11 18 27 4Q36 21 23 41Z"/><path fill="#33825a" d="M24 41Q25 21 43 16Q40 37 24 41Z"/><path stroke="#bdde6e" stroke-width="2" d="M24 36Q23 22 26 13"/>',
    chase:'<path fill="#f38f48" d="M24 25C5-11 -6 24 11 26C1 34 14 48 24 30C34 48 47 34 37 26C54 24 43-11 24 25Z"/><path fill="#ffcf62" d="M19 22C9 20 6 10 13 13ZM29 22C39 20 42 10 35 13ZM21 29Q14 39 13 31Q13 27 21 29M27 29Q34 39 35 31Q35 27 27 29"/><path stroke="#744739" stroke-width="3.5" d="M24 19V33"/><path stroke="#744739" stroke-width="1.6" d="M24 20Q24 13 19 11M24 20Q24 13 29 11"/>',
    stretch:'<g stroke="#ec9d3f" stroke-width="3.4"><path d="M24 4v5m0 30v5M4 24h5m30 0h5M10 10l4 4m20 20 4 4m0-28-4 4M14 34l-4 4"/></g><circle cx="24" cy="24" r="12" fill="#ffc75a"/><path d="M16 24q2-5 5 0m6 0q3-5 5 0m-11 4q3 4 6 0" stroke="#795138" stroke-width="1.9"/>',
    fluff:'<path fill="#8bbfd6" d="M12 34C-4 32 0 18 8 16Q11 5 21 9Q32 1 38 15C50 17 50 33 38 35Q29 45 20 36Q16 39 12 34Z"/><path stroke="#f4fcff" stroke-width="3.3" d="M10 20h13a4 4 0 1 0-4-4M7 26h25a4 4 0 1 1-4 4"/><circle fill="#6caac6" cx="40" cy="7" r="3"/>',
    nap:'<path fill="#8982cf" d="M29 5C1-1 -5 40 23 43Q39 44 44 27Q16 35 29 5Z"/><path fill="#ffbc4c" d="M37 6Q38 13 44 14Q38 15 37 21Q36 15 30 14Q36 13 37 6Z"/><path stroke="#fff9fa" stroke-width="2.3" d="M11 25q2 4 5 0m3 1q2 4 5 0"/>',
    cuddle:'<path fill="#f27c85" d="M24 42C-11 20 7-6 24 13C41-6 59 20 24 42Z"/><path stroke="#ffdad4" stroke-width="3.7" d="M11 19q0-5 5-6"/>',
    jump:'<path d="M9 40q-3-30 15-30t15 30" stroke-width="3.4" stroke="#73b1a6" stroke-dasharray="3 6"/><path fill="#eb8871" d="M12 29Q24 8 36 29Q37 32 33 32L24 25L15 32Q11 33 12 29Z"/><ellipse fill="#78c3ad" cx="24" cy="40" rx="7" ry="2"/>',
    baa:'<path fill="#77a9e7" d="M6 34C-9 4 40-7 45 19Q49 40 22 38L10 44Q6 46 7 41Z"/><g fill="#fff"><circle cx="15" cy="22" r="2.7"/><circle cx="24" cy="22" r="2.7"/><circle cx="33" cy="22" r="2.7"/></g>'};
  const icon=id=>'<svg viewBox="0 0 48 48" style="stroke:none" aria-hidden="true">'+svg[id]+'</svg>';
  return {actions,ids,auto,state,render,layout,icon,grass};
})();
