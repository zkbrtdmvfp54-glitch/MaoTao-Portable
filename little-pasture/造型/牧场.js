// The pointer sprite and the full-size play canvas share poses, never coordinates.
function createPasture({$,audio,clip,reduced,S,surface,pressed,iconButton,purse}){
  const field=$('playfield'),actor=$('playSheep'),bar=$('mockBar'),menu=$('barMenu');
  const P=LambPointer,L=LambLife,opts=P.prefs;
  const circles=new LambTumble.Tracker();
  let fallTime=Infinity,bodyRig=new LambRun.Rig();
  const trail=new LambRun.Path();
  const sprite=new P.Sprite(field),follow=()=>mode==='follow';
  let mode='',frame,scene,landmarks,raf=0,last=0,clock=.42,action='idle',age=0;
  let automatic=false,paused=false,auto=!reduced.matches,due=4.4,cycle=0,drag=null,aim=[0,0],target=[0,0],feed;
  let zone='rest',patrol,kinetics,prev=null,angle=0,dtX=0,dtY=0,lastPose=0,restAge=0;
  let earnedIdle='',motion,kicked=false,nowPlay=0,boundary=null,geomDirty=true;
  const clamp=K1.clamp;
  function label(str){
    if($('fieldStatus').textContent!==str)$('fieldStatus').textContent=str;
  }
  function tools(){
    iconButton('fieldPause',paused?'播放动作':'暂停动作',paused?'play':'pause',paused);
    iconButton('fieldMute',clip.muted?'开启声音':'静音',clip.muted?'off':'on',clip.muted);
    const use=$('barMusic').querySelector('use'),glyph=clip.muted?'#i-off':'#i-on';
    if(use.getAttribute('href')!==glyph)use.setAttribute('href',glyph);
    $('barMusic').setAttribute('aria-pressed',String(!clip.muted));
    $('autoplay').setAttribute('aria-pressed',String(auto));
    $('autoplay').hidden=follow();
    pressed('games','game',action);
    $('dressNow').querySelector('span').textContent=S.id==='none'?'去换装':'换件饰品';
    $('pasturePage').dataset.item=S.id;
    $('pasturePage').dataset.action=action;
    $('pasturePage').dataset.zone=zone;
    $('pasturePage').dataset.mode=opts.bar;
    if(S.auto!==auto){S.auto=auto;window.dispatchEvent(new Event('lambsettings'))}
    if(follow()){
      if(zone==='bar')label(opts.bar==='hide'?'已收起 · 离开任务栏即出现':'在任务栏上方跑动');
      else if(zone==='track')label(fallTime<LambTumble.duration?'转晕啦':'正在随行');
      else label('把鼠标移入这里');
    }else label(paused?'已暂停':L.actions[action][2]);
  }
  function start(id,fromPoint=null,idle=false){
    if(!L.actions[id]||mode!=='play')return;
    audio.stop('play');paused=false;action=id;age=0;feed=fromPoint;automatic=idle;
    if(id==='baa')audio.play('play');
    due=4.8+Math.random()*3.65;
    last=performance.now();tools();paintLife();wake();
  }
  function paintLife(){
    if(!frame||mode!=='play')return;
    const {c,w,h}=frame,{x,y,z}=scene;
    c.clearRect(0,0,w,h);
    const pose=L.state(action,age,clock,aim,reduced.matches);
    landmarks=L.render(c,x,y,z,pose,S.id,[6,8,w-6,h-8],{field:scene,feed,
      drag:drag?.kind==='grass'?drag.point:null,live:paused||reduced.matches&&action==='idle'?0:1});
    actor.dataset.nose=landmarks.nose.map(Math.round).join(',');
    actor.dataset.grass=landmarks.start.map(Math.round).join(',');
    actor.dataset.butterfly=landmarks.butterfly.map(Math.round).join(',');
    actor.dataset.bubble=landmarks.s.bubble?.text||'';
  }
  function advanceLife(dt){
    if(!paused){
      clock+=dt;
      age=action==='baa'?audio.at('play',age+dt):age+dt;
      if(age>=L.actions[action][1]){
        purse.earn(action,automatic);
        action='idle';age=0;feed=null;tools();
      }
      if(action==='idle'&&auto&&age>due&&!drag&&!$('rewards').open){
        start(L.auto[cycle++%L.auto.length],null,true);return;
      }
      const k=1-Math.exp(-dt*12);
      for(let i=0;i<2;i++)aim[i]+=k*(target[i]-aim[i]);
    }
    paintLife();
  }
  function resetMotion(){
    circles.reset();trail.reset();bodyRig=new LambRun.Rig();fallTime=Infinity;
    kinetics=new KittenMotion({reduced:reduced.matches});
    motion=kinetics.step(0,opts.size);angle=0;prev=null;dtX=dtY=0;
    restAge=0;kicked=false;nowPlay=0;lastPose=0;
  }
  function closeMenu(){
    menu.hidden=true;
    for(const b of [$('barStart'),$('barPet')])b.setAttribute('aria-expanded','false');
  }
  function time(){
    const t=new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false});
    if($('barTime').textContent!==t)$('barTime').textContent=t;
  }
  function refreshOptions(){
    field.style.cursor=follow()?P.cursor():'default';
    pressed('petSizes','pixels',opts.size);
    pressed('barOptions','bar',opts.bar);pressed('barMenu','bar',opts.bar);
    syncPins();tools();
  }
  function paintFollow(dt=0){
    if(!follow()||!scene||!sprite.shown)return;
    const {size}=opts,{w,h}=scene;
    if(paused)dt=0;
    restAge+=dt;clock+=dt;
    if(zone==='bar'){
      if(opts.bar==='hide')return;
      patrol.age+=dt;
      const p=P.patrol('bottom',w,h,size,patrol.x,patrol.dir,patrol.age);
      sprite.place(p.x,p.y);angle=p.dir*1.287;
    }
    if(dtX||dtY){kinetics.move(dtX,dtY,Math.max(.008,dt));dtX=dtY=0}
    motion=kinetics.step(dt,size);
    let pitch=0;
    if(zone==='track'){
      if(!paused)trail.place(sprite,sprite.pointerX,sprite.pointerY,0,reduced.matches);
      const body=bodyRig.update(clock,trail.bearing,trail.activity,trail.energy,trail.step,reduced.matches);
      if(motion.name==='roll'){body.m.tuck=motion.tuck;body.m.roll=motion.roll}
      body.m.swatL=motion.swatL;body.m.swatR=motion.swatR;
      motion=body.m;angle=body.yaw;pitch=body.pitch;
    }
    else if(zone==='rest')angle=.26;
    motion.rotor=clock*(motion.pace>0?5:.6);
    if(kicked){
      nowPlay=audio.at('follow',nowPlay+dt);
      if(nowPlay>=1.1){kicked=false;audio.stop('follow')}
      else{
        const call=L.state('baa',nowPlay,clock);
        motion={...call.m,rotor:motion.rotor};angle=sprite.x>w/2?-.19:.19;
      }
    }
    const {c,x,y,viewport}=sprite.clear();
    const idle=zone==='track'&&auto&&restAge>3.3&&!reduced.matches&&!kicked&&!kinetics.held;
    let shape;
    if(zone==='track'&&fallTime<LambTumble.duration){
      shape=LambTumble.render(c,x,y,size,fallTime,S.id,viewport,{centered:true,facing:angle});
      restAge=0;fallTime+=dt;
      if(fallTime>=LambTumble.duration)tools();
    }else if(idle){
      const t=(restAge-3.3)%25,index=t<8?0:t<14?1:2;
      const id=['graze','stretch','nap'][index],elapsed=t-[0,8,14][index];
      const key=Math.floor((restAge-3.3)/25)+'-'+index;
      if(elapsed>=L.actions[id][1]&&key!==earnedIdle){purse.earn(id,true);earnedIdle=key}
      const a=L.state(elapsed<L.actions[id][1]?id:'idle',elapsed,clock);
      shape=L.render(c,x,y,size,a,S.id,viewport,{rim:true,live:1}).s;
    }else shape=SpringWear.draw(c,x,y,size,motion,angle,S.id,{viewport,live:1,pitch},true);
    sprite.el.dataset.bubble=shape.bubble?.text||'';
  }
  function enterBar(x){
    if(!follow()||!scene)return;
    if(zone!=='bar'){
      audio.stop('follow');resetMotion();
      zone='bar';patrol={x:x??scene.w/2,dir:x>scene.w*.5?-1:1,age:0};
      if(!reduced.matches)kinetics.use('run',true);
    }
    if(opts.bar==='hide')sprite.hide();
    else{
      if(!sprite.shown)sprite.place(patrol.x,scene.h-.5*opts.size);
      paintFollow(0);
    }
    tools();wake();
  }
  function outside(){
    if(!follow()||!scene)return;
    closeMenu();audio.stop('follow');sprite.hide();zone='rest';resetMotion();
    sprite.place(scene.w*.5,scene.h*.51);paintFollow(0);tools();wake();
  }
  function shutdown(){
    mode='';cancelAnimationFrame(raf);raf=0;
    sprite.hide();audio.stop('play');audio.stop('follow');drag=null;closeMenu();frame=scene=landmarks=null;
  }
  function geometry(){
    if(!mode)return;
    const bg=surface($('country'),2);if(!bg)return;
    const {w,h}=bg;
    LambField.paint(bg.c,w,h,follow());
    scene=L.layout(w,h,S.id);
    boundary=field.getBoundingClientRect();geomDirty=false;
    if(follow()){
      sprite.resize(opts.size,w,h);
      if(zone==='bar')enterBar(patrol?.x);
      else if(zone==='track'&&prev){trail.place(sprite,prev.x,prev.y,0,reduced.matches);paintFollow(0)}
      else outside();
    }else{frame=surface(actor,1.75);paintLife()}
  }
  function show(page){
    shutdown();mode=page;auto=auto&&!reduced.matches;
    paused=false;action='idle';age=0;zone='rest';aim=[0,0];target=[0,0];
    $('pasturePage').dataset.view=mode;
    bar.hidden=$('followOptions').hidden=$('hintFollow').hidden=!follow();
    actor.hidden=$('games').hidden=$('hintPlay').hidden=follow();
    field.setAttribute('aria-label',follow()?'鼠标随行试玩，可用下方模拟任务栏测试避让':'小羊的牧场，轻点鼻子、额头和肚子，或用下方按钮触发动作');
    last=performance.now();refreshOptions();geometry();time();wake();
  }
  function wake(){if(mode&&!raf&&!document.hidden)raf=requestAnimationFrame(tick)}
  function tick(now){
    raf=0;if(!mode||document.hidden)return;
    const sleepy=follow()?zone==='rest'||zone==='bar'&&opts.bar==='hide':action==='idle'&&reduced.matches&&!auto;
    if(paused||sleepy)return;
    wake();
    const dt=(now-last)/1000;
    if(dt<.0068||(!follow()&&action==='idle'&&!drag&&dt<.029&&Math.hypot(target[0]-aim[0],target[1]-aim[1])<.01))return;
    last=now;
    if(follow()){
      if(now-lastPose>10000){time();lastPose=now}
      paintFollow(Math.min(dt,.078));
    }else advanceLife(Math.min(dt,.078));
  }
  // Update the compositor transform on the input callback. Motion is used only
  // for joints. Once in the taskbar, never route button events to the sheep.
  function local(e){
    if(geomDirty||!boundary){boundary=field.getBoundingClientRect();geomDirty=false}
    return [e.clientX-boundary.left,e.clientY-boundary.top];
  }
  function track(e){
    if(!follow()||!scene||!e.isPrimary&&e.pointerType==='touch')return;
    const [x,y]=local(e);
    if(y>=scene.h){enterBar(x);return}
    if(x<0||x>scene.w||y<0)return;
    const fresh=zone!=='track';
    if(fresh){
      closeMenu();resetMotion();zone='track';last=performance.now();tools();
    }
    if(!trail.place(sprite,x,y,e.timeStamp,reduced.matches))return;
    if(prev){
      const dx=x-prev.x,dy=y-prev.y;
      if(Math.abs(dx)+Math.abs(dy)>.08){dtX+=dx;dtY+=dy;restAge=0}
    }
    if(paused||reduced.matches||e.buttons&&e.pointerType!=='touch')circles.reset();
    else if(circles.move(x,y,e.timeStamp/1000)){
      audio.stop('follow');kicked=false;fallTime=0;restAge=0;tools();
    }
    if(restAge===0)earnedIdle='';
    prev={x,y};
    if(fresh)paintFollow(0);
    wake();
  }
  function hit(p){
    if(!landmarks)return 'empty';
    const {nose,center,start,butterfly,size:z}=landmarks;
    const near=(pt,r,dy=0)=>Math.hypot(p[0]-pt[0],p[1]-pt[1]+dy)<r;
    if(near(start,Math.max(27,z*.105),z*.061))return 'grass';
    if(near(butterfly,Math.max(24,z*.091)))return 'chase';
    if(near(nose,Math.max(15,z*.052)))return 'baa';
    if(near(center,z*(S.id==='none'?.423:.526)))return p[1]<nose[1]+z*.014?'cuddle':'jump';
    return 'empty';
  }
  field.addEventListener('pointerrawupdate',e=>{if(zone==='track')track(e,true)},{passive:true});
  field.onpointerenter=e=>{geomDirty=true;if(follow())track(e)};
  field.onpointermove=e=>{
    if(!mode||!scene)return;
    if(follow()){track(e);return}
    const p=local(e);
    target=[clamp((p[0]-scene.x)/(.37*scene.w),-1,1),clamp((p[1]-scene.y)/(.46*scene.h),-1,1)];
    if(drag&&e.pointerId===drag.id){
      drag.point=p;
      if(Math.hypot(p[0]-drag.origin[0],p[1]-drag.origin[1])>6)drag.moved=true;
      if(drag.kind==='grass'){field.style.cursor='grabbing';if(paused||reduced.matches)paintLife()}
      else if(drag.kind==='cuddle'&&action!=='cuddle'&&drag.moved)start('cuddle');
    }else{
      const over=hit(p);field.style.cursor=over==='empty'?'default':over==='grass'?'grab':'pointer';
    }
  };
  field.onpointerdown=e=>{
    if(!mode||drag)return;
    if(follow()){
      track(e);if(zone!=='track')return;
      if(e.pointerType==='touch'&&field.hasPointerCapture(e.pointerId))field.releasePointerCapture(e.pointerId);
      circles.reset();kinetics.press(e.button);restAge=0;wake();return;
    }
    if(e.button!==0)return;
    const p=local(e),kind=hit(p);
    drag={id:e.pointerId,origin:p,point:p,kind,moved:false};
    field.setPointerCapture(e.pointerId);
    if(kind==='grass'&&action!=='idle')start('idle');
  };
  field.onpointerup=e=>{
    if(follow()){if(zone==='track')kinetics.release(e.button);return}
    if(!drag||e.pointerId!==drag.id)return;
    const record=drag,p=local(e);drag=null;field.style.cursor='default';
    if(record.kind==='grass'){
      const {mouth,center,size}=landmarks;
      if(!record.moved||Math.hypot(p[0]-mouth[0],p[1]-mouth[1])<size*.208||Math.hypot(p[0]-center[0],p[1]-center[1])<size*.365)
        start('graze',record.moved?p:null);
      else paintLife();
    }else if(record.kind!=='empty'){
      if(record.kind==='cuddle'&&record.moved&&action==='cuddle')return;
      start(record.kind);
    }
  };
  field.onpointerleave=e=>{
    if(follow()){
      if(e.relatedTarget instanceof Node&&bar.contains(e.relatedTarget)){enterBar(e.clientX-bar.getBoundingClientRect().left);return}
      if(zone!=='bar')outside();
    }else if(!drag)target=[0,0];
  };
  field.onpointercancel=()=>{drag=null;if(follow())outside();else paintLife()};
  field.onlostpointercapture=()=>{if(drag){drag=null;paintLife()}};
  field.oncontextmenu=e=>{if(follow())e.preventDefault()};
  field.onwheel=e=>{
    if(!follow()||e.ctrlKey)return;
    e.preventDefault();track(e);
    if(zone==='track'){circles.reset();kinetics.wheel(-Math.sign(e.deltaY));restAge=0;wake()}
  };
  field.ondblclick=e=>{
    if(follow()&&zone==='track'){
      paused=false;nowPlay=0;kicked=true;restAge=0;audio.play('follow');tools();wake();
    }
  };
  field.onkeydown=e=>{
    if(e.key===' '||e.key==='Enter'){
      e.preventDefault();
      if(follow())$('fieldPause').click();else start('cuddle');
    }
  };
  bar.onpointerenter=e=>enterBar(e.clientX-bar.getBoundingClientRect().left);
  bar.onpointermove=e=>{if(zone!=='bar')enterBar(e.clientX-bar.getBoundingClientRect().left)};
  bar.onpointerleave=e=>{if((!(e.relatedTarget instanceof Node)||!field.contains(e.relatedTarget))&&menu.hidden)outside()};
  bar.onpointerdown=e=>{if(zone!=='bar'&&!menu.contains(e.target))enterBar(e.clientX-bar.getBoundingClientRect().left)};
  bar.onkeydown=e=>{if(e.key==='Escape')closeMenu()};
  bar.onfocusin=()=>{if(zone!=='bar')enterBar(scene.w*.5)};
  for(const b of [$('barStart'),$('barPet')]){
    b.onclick=()=>{
      const opening=b.getAttribute('aria-expanded')!=='true';closeMenu();
      if(opening){menu.hidden=false;b.setAttribute('aria-expanded','true');enterBar(scene.w*.5)}
    };
  }
  $('barFiles').onclick=()=>{
    closeMenu();const b=$('barFiles'),open=b.getAttribute('aria-pressed')!=='true';
    b.setAttribute('aria-pressed',String(open));b.title=open?'合上文件夹':'打开文件夹';
  };
  $('barMusic').onclick=()=>{closeMenu();$('fieldMute').click()};
  document.addEventListener('pointerdown',e=>{if(!bar.contains(e.target))closeMenu()},{passive:true});
  for(const id of L.ids){
    const b=document.createElement('button');b.dataset.game=id;
    b.innerHTML=L.icon(id)+'<span>'+L.actions[id][0]+'</span>';b.onclick=()=>start(id);
    $('games').appendChild(b);
  }
  function change(update){
    P.set(update);refreshOptions();
    if(follow()&&scene){
      sprite.resize(opts.size,scene.w,scene.h);
      if(zone==='bar')enterBar(patrol?.x);
      else if(zone==='track'&&prev){trail.place(sprite,prev.x,prev.y,0,reduced.matches);paintFollow(0)}
      else if(zone==='rest')paintFollow(0);
    }
    window.dispatchEvent(new Event('lambsettings'));
  }
  const syncPins=P.swatches($('pins'),i=>change({color:i}));
  for(const size of P.sizes){
    const b=document.createElement('button');b.dataset.pixels=size;
    b.textContent=size;b.setAttribute('aria-label',size+' 像素');b.onclick=()=>change({size});
    $('petSizes').appendChild(b);
  }
  document.querySelectorAll('button[data-bar]').forEach(b=>b.onclick=()=>{
    change({bar:b.dataset.bar});closeMenu();
  });
  $('fieldMute').onclick=()=>{clip.muted=!clip.muted;tools()};
  $('fieldPause').onclick=()=>{
    paused=!paused;last=performance.now();
    if(paused)audio.stop();
    else if(action==='baa')audio.play('play',age);
    else if(kicked)audio.play('follow',nowPlay);
    tools();wake();
  };
  $('autoplay').onclick=()=>{auto=!auto;if(auto){age=action==='idle'?0:age;due=3.45}tools();wake()};
  reduced.addEventListener('change',e=>{if(e.matches)auto=false;if(mode){tools();geometry();wake()}});
  window.addEventListener('scroll',()=>{geomDirty=true},{passive:true,capture:true});
  window.addEventListener('blur',()=>{if(follow())outside()});
  document.addEventListener('visibilitychange',()=>{
    if(!mode)return;
    if(document.hidden){audio.stop();cancelAnimationFrame(raf);raf=0;drag=null;if(action==='baa')action='idle'}
    else {last=performance.now();if(follow())outside();tools();wake()}
  });
  return {show,shutdown,geometry,change,refreshOptions,start};
}
