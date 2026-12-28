// A page-only pointer. The browser owns the round hit point and click target.
// Position the transparent, non-interactive canvas in each input event. Only
// joint animation and painting depend on requestAnimationFrame.
export function createTrial({root,model,motion,status,piece,readAction,onChange,onDizzy,onCall}) {
  const {pointer,life,wardrobe,Kinetics,tumble,run}=model;
  if(!pointer?.png||!pointer?.Sprite||!tumble?.Tracker)return;
  const $=selector=>root.querySelector(selector);
  const toggle=$('#lp-try'),leave=$('#lp-leave'),stage=$('#lp-practice');
  const title=stage.querySelector('strong'),hint=stage.querySelector('span');
  const intro=$('.lp-copy p'),copy=intro.textContent;
  const pins=$('#lp-pins'),smaller=$('#lp-minus'),larger=$('#lp-plus');
  const output=$('#lp-sizes output'),page=document.documentElement;
  const original=$('#lp-original');
  const circles=new tumble.Tracker(),trail=new run.Path();
  let rig,keepOriginal=true;
  let active=false,index=2,color=0,events,sprite,dot,motionRig,touch=false;
  let touchDown=null;
  let tick=0,lastPaint=0,lastMove=0,dx=0,dy=0,fall=-Infinity,dirty=false;
  const size=()=>pointer.sizes[index];

  function guidance(dizzy=false) {
    const caption=dizzy?'转晕啦！':motion.matches?'试着移动小羊':'快速画一圈';
    if(title.textContent!==caption)title.textContent=caption;
    hint.textContent=dizzy?'让它躺一小会儿':motion.matches?'圆点就是点击位置':'试试能不能转晕小羊';
    intro.textContent=motion.matches
      ? '已减少动态效果。移动小羊试试，圆点就是点击位置。'
      : touch ? '在草地上拖动小羊，轻点抬蹄，双击咩叫。可以随时换装、调大小。'
      : '在网页里移动鼠标，单击抬蹄，滚轮翻身。按 Esc 退出体验。';
  }
  function request() {
    if(active&&sprite.shown&&!tick&&!document.hidden)tick=requestAnimationFrame(paint);
  }
  function changeSetting(){
    if(!active)return;
    original.setAttribute('aria-pressed',String(keepOriginal));
    for(const [i,b] of Array.from(pins.children).entries())b.setAttribute('aria-pressed',String(!keepOriginal&&i===color));
    smaller.disabled=index===0;
    larger.disabled=index===pointer.sizes.length-1;
    output.value=size()+' px';
    page.classList.toggle('lp-dot',!keepOriginal);
    if(keepOriginal)page.style.removeProperty('--lp-tip');
    else page.style.setProperty('--lp-tip',pointer.cursor(color,size()));
    dot.src=keepOriginal?'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><path d="M16 16L17 30L21 26L24 31L27 29L24 24L30 23Z" stroke="white" stroke-linejoin="round" stroke-width="2" fill="#222"/></svg>'):pointer.png(color,size());
    const x=sprite.pointerX,y=sprite.pointerY;
    sprite.el.dataset.size=size();
    sprite.resize(size(),innerWidth,innerHeight);
    if(sprite.shown)place(x,y,0);
    dirty=true;request();
  }
  function place(x,y,stamp){
    if(!trail.place(sprite,x,y,stamp,motion.matches))return false;
    if(touch)dot.style.transform='translate3d('+(x-16)+'px,'+(y-16)+'px,0)';
    dot.hidden=!touch;
    if(!page.classList.contains('lp-cursor'))page.classList.add('lp-cursor');
    return true;
  }
  function hide() {
    circles.reset();trail.reset();dx=dy=0;lastPaint=0;fall=-Infinity;
    touchDown=null;motionRig.clear();sprite.hide();dot.hidden=true;
    page.classList.remove('lp-cursor');
    cancelAnimationFrame(tick);tick=0;
  }
  function track(e) {
    if(e.isPrimary===false)return;
    const finger=e.pointerType==='touch';
    if(finger&&!stage.contains(e.target))return;
    if(finger!==touch){touch=finger;guidance(Number.isFinite(fall));circles.reset();}
    const x=e.clientX,y=e.clientY,oldX=sprite.pointerX,oldY=sprite.pointerY,shown=sprite.shown;
    if(!place(x,y,e.timeStamp))return;
    if(shown&&!trail.locked){dx+=x-oldX;dy+=y-oldY;}
    if(touchDown&&Math.hypot(x-touchDown.x,y-touchDown.y)>8)touchDown=null;
    if(dx||dy||!shown)lastMove=performance.now();
    if(trail.locked||motion.matches||(!touch&&e.buttons))circles.reset();
    else if(circles.move(x,y,e.timeStamp/1000)){
      fall=performance.now();trail.hold();circles.reset();motionRig.clear();dx=dy=0;onDizzy();guidance(true);
      status.textContent='小羊转晕了，四脚朝天！';
    }
    request();
  }
  function press(e){
    if(e.isPrimary===false)return;
    if(e.pointerType==='touch'){
      if(!stage.contains(e.target))return;
      stage.setPointerCapture(e.pointerId);
      touchDown={x:e.clientX,y:e.clientY};
    }
    circles.reset();track(e);
    if(!sprite.shown)return;
    if(!trail.locked&&e.pointerType!=='touch')motionRig.press(e.button);
    lastMove=performance.now();
    request();
  }
  function release(e){
    if(e.isPrimary===false)return;
    if(e.pointerType==='touch'&&!stage.contains(e.target))return;
    if(!trail.locked&&touchDown&&e.type==='pointerup')motionRig.press(0);
    touchDown=null;motionRig.release(e.button);lastMove=performance.now();circles.reset();request();
  }
  function wheel(e){
    if(trail.locked||!sprite.shown||motion.matches||e.ctrlKey||!e.deltaY)return;
    circles.reset();
    motionRig.wheel(-Math.sign(e.deltaY));lastMove=performance.now();request();
  }
  function paint(now){
    tick=0;
    if(!active||!sprite.shown||document.hidden)return;
    const t=(now-fall)/1000,id=piece(),selected=readAction(now);
    const spinning=t<tumble.duration&&!motion.matches;
    const waiting=(now-lastMove)/1000;
    const resting=waiting>1.56&&!spinning&&!selected;
    const interval=resting?48:14;
    if(!dirty&&now-lastPaint<interval)return request();
    dirty=false;
    const dt=lastPaint?Math.min(.08,Math.max(.001,(now-lastPaint)/1000)):1/60;
    lastPaint=now;
    if(dx||dy){motionRig.move(dx,dy,dt);dx=dy=0;}
    const z=size(),m=motionRig.step(dt,z);
    trail.place(sprite,sprite.pointerX,sprite.pointerY,0,motion.matches);
    const running=rig.update(now/1000,trail.bearing,trail.activity,trail.energy,trail.step,motion.matches);
    const {c,x,y,viewport}=sprite.clear();
    let name=m.name;
    if(!spinning&&Number.isFinite(fall)){
      trail.release(performance.now()/1000);motionRig.clear();dx=dy=0;
      fall=-Infinity;guidance();lastMove=now;place(sprite.pointerX,sprite.pointerY,0);
    }
    if(spinning){
      name='dizzy';
      tumble.render(c,x,y,z,Math.max(0,t),id,viewport,{centered:true,facing:running.yaw});
    }else if(selected||(!motion.matches&&waiting>=3.6&&waiting<3.6+life.actions.graze[1]&&!motionRig.held)){
      name=selected?.id||'graze';
      const age=selected?.age??waiting-3.6;
      const pose=life.state(name,age,now/1000,[0,0],motion.matches);
      life.render(c,x,y,z,pose,id,viewport,{rim:true,live:1});
    }else{
      if(motion.matches){
        name='idle';
        const pose=life.state('idle',0,0,[0,0],true);
        wardrobe.draw(c,x,y,z,pose.m,0,id,{viewport,live:1},true);
      }else{
        const {m:body,yaw,pitch}=running;
        if(m.name==='roll'){
          body.roll=m.roll;body.tuck=m.tuck;
        }else if(['left','right','both'].includes(m.name)){
          body.swatL=m.swatL;body.swatR=m.swatR;body.purr=.56*Math.max(m.swatL,m.swatR);
        }else name=body.name;
        wardrobe.draw(c,x,y,z,body,yaw,id,{viewport,live:1,pitch},true);
      }
    }
    const state=sprite.el.dataset;
    if(state.motion!==name)state.motion=name;
    if(state.item!==id)state.item=id;
    if(!motion.matches)request();
  }
  function center() {
    const box=stage.getBoundingClientRect();
    // Rest on the right of the practice loop, clear of its caption and the
    // settings. Keep the same position when a tall hat is selected.
    const x=box.left+box.width*.5+Math.min(box.width*.286,box.height*.31);
    const y=Math.max(45,Math.min(innerHeight-20,box.top+box.height*.48));
    place(x,y,0);lastMove=performance.now();request();
  }
  // Phones have no hover point. If the user has scrolled down to a tray,
  // bring the practice field into view when they explicitly pick an item.
  function present() {
    if(!active||!touch)return;
    const box=stage.getBoundingClientRect();
    if(box.top<40||box.bottom>innerHeight-8){
      const top=Math.max(62,Math.min(120,(innerHeight-box.height-242)*.5));
      const offscreen=box.bottom<62||box.top>innerHeight;
      window.scrollBy({top:box.top-top,behavior:offscreen||motion.matches?'instant':'smooth'});
      if(offscreen||!sprite.shown)center();
    }
  }
  function refresh() {
    if(!active)return;
    if(touch&&sprite.shown){
      const rect=stage.getBoundingClientRect();
      if(sprite.pointerX<rect.left||sprite.pointerX>rect.right||sprite.pointerY<rect.top||sprite.pointerY>rect.bottom)center();
    }
    dirty=true;request();
  }
  function exit() {
    if(!active)return;
    active=false;
    events?.abort();
    hide();sprite.el.remove();dot.remove();sprite=dot=motionRig=events=null;
    page.style.removeProperty('--lp-tip');
    page.classList.remove('lp-dot');
    root.classList.remove('lp-trial');
    toggle.setAttribute('aria-pressed','false');
    toggle.querySelector('span').textContent='体验指针';
    intro.textContent=copy;
    $('#lp-independent').hidden=$('#pasture-lamb').hidden=false;
    stage.hidden=$('#lp-tuning').hidden=leave.hidden=true;
    onChange(false);
    status.textContent='已退出指针体验';
  }
  function enter(event) {
    active=true;lastPaint=0;fall=-Infinity;
    touch=event.pointerType==='touch'||(!event.pointerType&&matchMedia('(pointer:coarse)').matches);
    trail.reset();rig=new run.Rig();
    motionRig=new Kinetics({reduced:motion.matches});
    sprite=new pointer.Sprite(document.body);
    sprite.el.classList.add('lp-pointer');
    sprite.el.style.position='fixed';
    sprite.el.style.zIndex='2147483645';
    dot=document.createElement('img');
    dot.alt='';dot.className='lp-pointer';dot.hidden=true;
    dot.style.cssText='pointer-events:none;position:fixed;left:0;top:0;width:32px;height:32px;z-index:2147483646;transition:none';
    document.body.append(dot);
    root.classList.add('lp-trial');
    toggle.setAttribute('aria-pressed','true');
    toggle.querySelector('span').textContent='退出体验';
    $('#lp-independent').hidden=$('#pasture-lamb').hidden=true;
    stage.hidden=$('#lp-tuning').hidden=false;
    guidance();changeSetting();onChange(true);
    events=new AbortController();
    const listen=(node,name,fn,capture=false)=>node.addEventListener(name,fn,{capture,signal:events.signal,passive:true});
    listen(window,'pointerrawupdate',track,true);
    listen(window,'pointermove',track,true);
    listen(window,'pointerdown',press,true);
    listen(window,'pointerup',release,true);
    listen(window,'pointercancel',e=>{if(e.pointerType!=='touch')hide();else release(e);},true);
    listen(window,'pointerout',e=>{if(!e.relatedTarget&&e.pointerType!=='touch'&&!trail.locked)hide();},true);
    listen(window,'blur',hide);
    listen(window,'wheel',wheel,true);
    listen(stage,'dblclick',onCall);
    listen(window,'resize',()=>{changeSetting();if(touch)center();});
    listen(window,'pagehide',exit);
    listen(document,'visibilitychange',()=>{if(document.hidden)exit();});
    listen(motion,'change',exit);
    listen(window,'click',e=>{if(e.target.closest?.('a[href]:not([href^="#"])'))exit();},true);
    window.addEventListener('keydown',e=>{
      if(e.key!=='Escape')return;
      e.stopPropagation();e.preventDefault();
      exit();toggle.focus({preventScroll:true});
    },{capture:true,signal:events.signal});
    const inView=()=>{
      const r=toggle.getBoundingClientRect();
      leave.hidden=r.top>60&&r.bottom<=innerHeight;
      if(touch){
        const box=stage.getBoundingClientRect();
        if(box.bottom<0||box.top>=innerHeight){if(sprite.shown)hide();}
        else if(!sprite.shown||sprite.pointerY<box.top||sprite.pointerY>box.bottom)center();
      }
    };
    inView();listen(window,'scroll',inView);listen(window,'resize',inView);
    if(touch||event.detail===0)center();
    else{place(event.clientX,event.clientY,0);lastMove=performance.now();request();}
    status.textContent='已开启网页指针体验。'+intro.textContent;
  }
  pointer.colors.forEach(([ink,name],i)=>{
    const pin=document.createElement('button');
    pin.type='button';pin.title=name;pin.setAttribute('aria-label',name+'圆点');
    pin.style.setProperty('--pin',ink);
    pin.addEventListener('click',()=>{color=i;keepOriginal=false;changeSetting();});
    pins.append(pin);
  });
  original.addEventListener('click',()=>{keepOriginal=true;changeSetting();});
  smaller.addEventListener('click',()=>{index=Math.max(0,index-1);changeSetting();});
  larger.addEventListener('click',()=>{index=Math.min(pointer.sizes.length-1,index+1);changeSetting();});
  leave.addEventListener('click',exit);
  toggle.addEventListener('click',e=>{
    if(active){exit();return;}
    try{enter(e);}catch(err){
      if(sprite&&dot&&motionRig)exit();
      active=false;toggle.hidden=true;
      status.textContent='指针体验暂不可用，仍可试戴和下载。';
      console.warn('Little Pasture trial unavailable',err);
    }
  });
  toggle.hidden=false;
  return {get active(){return active;},exit,refresh,present,
    play(){if(active){lastMove=performance.now();guidance(trail.locked);present();refresh();}}
  };
}
