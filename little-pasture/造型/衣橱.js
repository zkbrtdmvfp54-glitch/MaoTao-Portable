(()=>{
  const $=id=>document.getElementById(id);
  const hero=$('sheep'),clip=$('voice'),gallery=$('gallery');
  const {pose,colors,names,shadow}=SpringPrint;
  const {items}=SpringWear,deg=Math.PI/180;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const params=new URLSearchParams(location.search),first=items.find(v=>v.id===params.get('item'))||items[0];
  const landing=params.get('view')||document.body.dataset.entry;
  const S={id:landing==='wardrobe'||params.has('item')?first.id:'none',pitch:0,zoom:1,spin:false,prev:first.id,angle:0,act:'idle',still:reduced.matches,color:0,age:.45,base:'idle'};
  const bare={name:'原版小羊',note:'摘下饰品看看原来的样子。选一件新饰品，就能重新戴上。'};
  const current=()=>items.find(v=>v.id===S.id)||bare;
  let clock,m,rotorAngle=-.27,prevFrame=0,msgTimer,drag,refresh=0;
  let galleryColor=-1;
  function say(txt){
    $('message').textContent=txt;$('message').hidden=false;
    clearTimeout(msgTimer);msgTimer=setTimeout(()=>$('message').hidden=true,2000);
  }
  const audio=new LambVoice(clip,()=>say('声音暂时无法播放，仍可看小羊咩叫。'));
  const purse=createPurse({$,S,say,reduced});
  S.worn=purse.equipped;
  if(landing!=='wardrobe'||purse.equipped!=='none'&&!params.has('item'))S.id=S.worn;
  const symbol=name=>'<svg aria-hidden="true"><use href="#i-'+name+'"/></svg>';
  function surface(el,quality=1.6){
    const {width:w,height:h}=el.getBoundingClientRect();if(!w||!h)return null;
    const p=Math.min(quality,Math.max(1,window.devicePixelRatio||1));
    const W=Math.round(w*p),H=Math.round(h*p);
    if(el.width!==W||el.height!==H){el.width=W;el.height=H}
    const c=el.getContext('2d',{willReadFrequently:true});
    c.setTransform(W/w,0,0,H/h,0,0);c.clearRect(0,0,w,h);
    return {c,w,h};
  }
  function pressed(parent,key,value){
    for(const b of $(parent).querySelectorAll('button')){
      b.setAttribute('aria-pressed',String(b.dataset[key]===String(value)));
    }
  }
  function iconButton(id,label,name,on){
    const b=$(id);b.title=label;b.setAttribute('aria-label',label);b.setAttribute('aria-pressed',String(on));
    b.querySelector('use').setAttribute('href','#i-'+name);
  }
  const touchPoints=new Map();
  let pinch=null,lastInput=-100,dirty=false,orbitFrame=0,restoreFrame=0,zoomTo=1;
  const clamp=K1.clamp;
  const wrap=a=>((a+180)%360+360)%360-180;
  const titleMap={play:'动作预览',follow:'指针预览',wardrobe:'新春衣橱'};
  let pageMode='wardrobe',farm;
  const selection=document.createElement('div');
  selection.id='selection';selection.setAttribute('aria-hidden','true');$('views').prepend(selection);
  function moveSelection(animate=false){
    const b=$('views').querySelector('[aria-pressed=true]');if(!b)return;
    selection.style.transition=animate&&!reduced.matches?'transform .29s cubic-bezier(.19,.89,.3,1.075),width .27s ease':'none';
    selection.style.transform='translateX('+b.offsetLeft+'px)';selection.style.width=b.offsetWidth+'px';
  }
  let loaded=false,preview=purse.equipped==='none'?first.id:purse.equipped;
  function switchView(page){
    if(!Object.hasOwn(titleMap,page))page='play';
    if(loaded&&pageMode==='wardrobe'&&page!=='wardrobe')preview=S.id;
    if(pageMode!==page){
      $('reward').hidden=true;
      audio.stop();if(S.act==='meow')loadMotion(S.base);
      farm.shutdown();S.spin=false;
    }
    pageMode=page;document.body.dataset.view=page;document.title=page==='wardrobe'?'小羊的新春衣橱':titleMap[page];
    $('pageName').textContent=titleMap[page];
    const studio=page==='wardrobe';
    $('studioActions').hidden=$('closetPage').hidden=!studio;
    $('fieldTools').hidden=$('pasturePage').hidden=studio;
    pressed('views','view',page);moveSelection(loaded);
    if(loaded&&!reduced.matches){
      const pane=$(studio?'closetPage':'pasturePage');
      pane.getAnimations().forEach(a=>a.cancel());
      pane.animate([{opacity:.48,transform:'none'},{opacity:1,transform:'none'}],{duration:200,easing:'cubic-bezier(.2,.8,.24,1)'});
    }
    if(studio&&loaded)S.id=preview;
    if(!studio)S.id=purse.equipped;
    loaded=true;
    if(studio){
      prevFrame=orbitFrame=performance.now();
      backdrop();choose(S.id,false);icons();
    }else farm.show(page);
    window.scrollTo(0,0);
  }
  function viewTools(){
    const z=Math.round(100*S.zoom);
    $('homeView').textContent=z+'%';$('zoomOut').disabled=z<=65;$('zoomIn').disabled=z>=165;
    $('spin').setAttribute('aria-pressed',String(S.spin));
    hero.dataset.pitch=String(Math.round(S.pitch));hero.dataset.zoom=String(z);
    hero.dataset.angle=String(Math.round(S.angle));
    pressed('angles','angle',Math.abs(Math.round(S.angle)));
    hero.setAttribute('aria-label',current().name+'，水平 '+Math.round(S.angle)+' 度，俯仰 '+Math.round(S.pitch)+' 度，缩放 '+z+'%。拖动或用方向键旋转，双击复位。');
  }
  function interacted(){
    lastInput=performance.now();dirty=true;
    clearTimeout(restoreFrame);
    restoreFrame=setTimeout(()=>{if(pageMode==='wardrobe'&&!S.spin&&!drag){dirty=true}},147);
  }
  function zoom(value){
    zoomTo=clamp(value,.65,1.65);
    if(reduced.matches)S.zoom=zoomTo;
    viewTools();interacted();
  }
  function resetView(){
    S.spin=false;S.pitch=0;S.angle=0;zoomTo=S.zoom=1;
    controls();viewTools();interacted();draw();
  }
  function orbitEvents(){
    $('homeView').onclick=resetView;hero.ondblclick=resetView;
    $('spin').onclick=()=>{S.spin=!S.spin;orbitFrame=performance.now();interacted();viewTools()};
    $('zoomOut').onclick=()=>zoom(zoomTo-.1);$('zoomIn').onclick=()=>zoom(zoomTo+.1);
    hero.addEventListener('wheel',e=>{
      e.preventDefault();zoom(zoomTo*Math.exp(-clamp(e.deltaY*(e.deltaMode?14:1),-200,200)*.00115));
    },{passive:false});
    const gap=()=>{
      const [a,b]=Array.from(touchPoints.values());
      return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y));
    };
    function begin(point){
      drag={...point,a:S.angle,p:S.pitch};hero.classList.add('grab');
    }
    hero.onpointerdown=e=>{
      if(e.button!==0||touchPoints.size>=2)return;
      S.spin=false;viewTools();hero.setPointerCapture(e.pointerId);
      const p={x:e.clientX,y:e.clientY};
      touchPoints.set(e.pointerId,p);begin(p);
      if(touchPoints.size===2)pinch={span:gap(),z:zoomTo};
    };
    hero.onpointermove=e=>{
      if(!touchPoints.has(e.pointerId)||!drag)return;
      touchPoints.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(pinch){zoom(pinch.z*gap()/pinch.span);return}
      S.angle=wrap(drag.a+(e.clientX-drag.x)*350/hero.clientWidth);
      S.pitch=clamp(drag.p+(e.clientY-drag.y)*98/hero.clientHeight,-29,41);
      interacted();viewTools();
    };
    const release=e=>{
      if(!touchPoints.delete(e.pointerId))return;
      pinch=null;
      if(touchPoints.size===1)begin([...touchPoints.values()][0]);
      else{hero.classList.remove('grab');drag=null}
      interacted();viewTools();
    };
    hero.onpointerup=hero.onlostpointercapture=hero.onpointercancel=release;
    hero.onkeydown=e=>{
      const delta=e.shiftKey?1:10;
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault();rotate(S.angle+(e.key==='ArrowLeft'?-1:1)*delta);
      }else if(e.key==='ArrowUp'||e.key==='ArrowDown'){
        e.preventDefault();S.spin=false;S.pitch=clamp(S.pitch+(e.key==='ArrowUp'?1:-1)*delta,-29,41);viewTools();interacted();
      }else if(e.key===' '){e.preventDefault();pause()}
      else if(e.key==='Home'){e.preventDefault();resetView()}
      else if(e.key==='+'||e.key==='='){e.preventDefault();zoom(zoomTo+.1)}
      else if(e.key==='-'){e.preventDefault();zoom(zoomTo-.1)}
    };
  }
  function controls(){
    iconButton('pause',S.still?'播放':'暂停',S.still?'play':'pause',S.still);
    iconButton('mute',clip.muted?'开启声音':'静音',clip.muted?'off':'on',clip.muted);
    pressed('acts','act',S.act);pressed('angles','angle',Math.abs(S.angle));
    const a=S.angle,view=a===0?'正面':Math.abs(a)===180?'背面':Math.abs(a)===90?'侧面':'斜侧';
    hero.setAttribute('aria-label',current().name+'，'+view+' '+a+' 度。拖动或用左右方向键转身。');
    viewTools();hero.dataset.item=S.id;hero.dataset.action=S.act;hero.dataset.color=S.id==='shishi'?SpringWear.recipes[SpringWear.tone].name:'';
  }
  function loadMotion(id,age=0){
    S.act=id;S.age=age;
    clock=new KittenMotion({stationary:true});
    clock.use(id,true);m=clock.step(0);
    for(let j=0,n=Math.ceil(60*age);j<n;j++)m=clock.step(age/n);
    prevFrame=performance.now();
  }
  function draw(){
    if(pageMode!=='wardrobe')return;
    dirty=false;
    const busy=!!drag||S.spin||performance.now()-lastInput<140;
    const frame=surface(hero,1.65);if(!frame)return;
    const {c,w,h}=frame;
    const small=h<421,top=small?38:48,bottom=small?55:70;
    const space=h-top-bottom;
    const size=Math.min(w*.935,space*.851)*S.zoom;
    const x=w*.5,y=top+space*.5+size*(.097-.132*m.tuck);
    const floor=top+space*.5+size*.523;
    shadow(c,x,floor,size*.356,size*.049,1-.33*m.tuck);
    m.rotor=rotorAngle;
    const shape=SpringWear.draw(c,x,y,size,m,S.angle*deg,S.id,{pitch:S.pitch*deg,live:busy?2:S.still?0:1,viewport:[8,top+4,w-8,h-bottom]},S.color>1);
    hero.dataset.bubble=shape.bubble?.text||'';
    hero.dataset.bounds=shape.bounds.map((v,i)=>Math.round((i%2?y:x)+(v+(i%2?shape.yShift:0))*size/90)).join(',');
  }
  function minis(){
    const group=$('sizes');
    group.classList.toggle('mobile',group.clientWidth<450);
    const m=pose('idle',.61);
    const turn=S.id==='plum'?29:S.id==='lantern'?0:S.id==='coffee'?11:16;
    for(const el of group.querySelectorAll('canvas')){
      const {c,w,h}=surface(el,3),size=Number(el.dataset.size);
      SpringWear.draw(c,w/2,h-size*.483-2,size,m,turn*deg,S.id,{},S.color>1);
    }
  }
  function icons(){
    for(const el of $('rack').querySelectorAll('canvas')){
      const target=surface(el,3);
      if(!target)continue;
      const {c,w,h}=target;
      SpringWear.icon(c,el.parentElement.dataset.item,w,h);
    }
  }
  function backdrop(){
    const {c,w,h}=surface($('wall'),2);
    SpringPrint.pattern(c,w,h,S.color);
    document.documentElement.style.setProperty('--stage',colors[S.color]);
    $('sizes').dataset.paper=S.color;
    pressed('palette','color',S.color);
  }
  function choose(id,commit=true){
    if(id==='rotor'&&S.id!==id)rotorAngle=-.27;
    S.id=id;
    const info=current();if(id!=='none')S.prev=id;
    purse.select(id,commit);S.worn=purse.equipped;
    $('name').textContent=info.name;
    $('dyes').hidden=S.id!=='shishi';
    $('note').textContent=info.note;
    $('remove').querySelector('span').textContent=S.id==='none'?'戴回饰品':purse.owned(S.id)?'取下饰品':'结束试戴';
    pressed('rack','item',S.id);controls();draw();minis();
  }
  function act(id){
    audio.stop();
    if(!['roll','meow'].includes(id))S.base=id;
    S.still=false;loadMotion(id);
    if(id==='meow')audio.play('try');
    controls();draw();
  }
  function pause(){
    if(S.spin){S.spin=false;interacted();if(S.still){viewTools();return}}
    S.still=!S.still;prevFrame=performance.now();
    if(S.still)audio.stop();else if(S.act==='meow')audio.play('try',S.age);
    controls();draw();
  }
  function rotate(a){
    S.spin=false;S.angle=Math.round(a);while(S.angle>180)S.angle-=360;while(S.angle< -180)S.angle+=360;
    controls();draw();
  }
  function tick(now){
    requestAnimationFrame(tick);
    if(pageMode!=='wardrobe'||gallery.open||document.hidden)return;
    const elapsed=clamp((now-orbitFrame)*.001,0,.06);orbitFrame=now;
    if(S.spin){S.angle=wrap(S.angle+elapsed*31);dirty=true}
    if(Math.abs(zoomTo-S.zoom)>.0001){
      S.zoom+=(zoomTo-S.zoom)*(1-Math.exp(-elapsed*24));
      if(Math.abs(zoomTo-S.zoom)<.002)S.zoom=zoomTo;
      dirty=true;
    }
    if(dirty)viewTools();
    const raw=(now-prevFrame)*.001;
    if(S.still||raw<.007||(S.act==='idle'&&!dirty&&raw<.026)){if(dirty)draw();return}
    prevFrame=now;
    const old=S.age;
    if(S.id==='rotor')rotorAngle=(rotorAngle+Math.min(.078,raw)*(.52+6.23*m.pace+1.2*m.meow))%(Math.PI*2);
    const ahead=old+Math.min(.078,raw);
    const t=S.act==='meow'?audio.at('try',ahead):ahead;
    const once=S.act==='meow'||S.act==='roll';
    if(once&&t>=moves[S.act][1]-.0001){
      audio.stop();loadMotion(S.base,.05);S.still=reduced.matches;controls();
    }else{
      const diff=t-old;
      if(diff<-.0001)loadMotion(S.act,t);
      else if(diff>0){
        const n=Math.ceil(diff/.04);
        for(let i=0;i<n;i++)m=clock.step(diff/n);
        S.age=t;
      }
    }
    draw();
  }
  function save(canvas,name){
    canvas.toBlob(blob=>{
      if(!blob){say('这次导出没有完成，请重试。');return}
      const url=URL.createObjectURL(blob),link=document.createElement('a');
      link.href=url;link.download=name+'.png';document.body.append(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),30000);
    },'image/png');
  }
  function setup(){
    for(const [index,dye] of SpringWear.recipes.entries()){
      const btn=document.createElement('button');
      btn.dataset.tone=index;btn.setAttribute('aria-label',dye.name+'狮帽');btn.title=dye.name;
      btn.style.setProperty('--swatch',index===1?'linear-gradient(135deg,#fffae8 44%,#4a6796 45%)':dye.base);
      btn.onclick=()=>{
        SpringWear.recolor(index);purse.write();pressed('dyes','tone',index);
        const {c,w,h}=surface($('rack').querySelector('[data-item="shishi"] canvas'),3);
        SpringWear.icon(c,'shishi',w,h);
        galleryColor=-1;draw();minis();controls();
      };
      $('dyes').append(btn);
    }
    pressed('dyes','tone',SpringWear.tone);
    for(const item of items){
      const btn=document.createElement('button');
      btn.dataset.item=item.id;btn.innerHTML='<span class="price" aria-hidden="true"></span><canvas aria-hidden="true" width="112" height="100"></canvas><span>'+item.name+'</span>'+symbol('yes');
      btn.onclick=()=>choose(item.id);$('rack').append(btn);
    }
    for(const [i,color] of colors.entries()){
      const btn=document.createElement('button');btn.title=names[i]+'背景';btn.setAttribute('aria-label',btn.title);
      btn.style.setProperty('--tone',color);btn.dataset.color=i;btn.innerHTML=symbol('yes');
      btn.onclick=()=>{S.color=i;backdrop();minis();draw()};$('palette').append(btn);
    }
    for(const size of [32,48,64,80,96]){
      const f=document.createElement('figure');
      f.innerHTML='<canvas aria-hidden="true" data-size="'+size+'"></canvas><figcaption>'+size+' px</figcaption>';
      $('sizes').append(f);
    }
    for(const b of $('acts').children)b.onclick=()=>act(b.dataset.act);
    for(const b of $('angles').children)b.onclick=()=>rotate(+b.dataset.angle);
    $('pause').onclick=pause;
    $('mute').onclick=()=>{clip.muted=!clip.muted;controls()};
    $('remove').onclick=()=>choose(S.id==='none'?S.prev:purse.owned(S.id)?'none':purse.equipped);
    const feed=()=>{
      if($('rewards').open)$('rewards').close();
      switchView('play');farm.start('graze');
    };
    $('purchase').onclick=()=>{
      if($('purchase').dataset.mode==='earn'){feed();return}
      if(purse.purchase()){S.worn=purse.equipped;choose(S.worn)}
    };
    $('goFeed').onclick=feed;
    purse.setup();
    $('export').onclick=()=>save(SpringPrint.cutout(S.id,m,S.angle*deg,1536,S.pitch*deg),'小羊-'+current().name+(S.id==='shishi'?'-'+SpringWear.recipes[SpringWear.tone].name:''));
    $('showAll').onclick=()=>{
      if(galleryColor!==S.color){
        SpringPrint.album($('album'),1.5,S.color);galleryColor=S.color;
      }
      if(S.act==='meow'){audio.stop();loadMotion(S.base);controls();draw()}
      gallery.showModal();
    };
    $('saveAlbum').onclick=()=>save($('album'),'小羊的新春合影');
    $('close').onclick=()=>gallery.close();
    gallery.addEventListener('click',e=>{if(e.target===gallery){
      const b=gallery.getBoundingClientRect();
      if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)gallery.close();
    }});
    gallery.addEventListener('close',()=>{prevFrame=performance.now()});
    orbitEvents();
    farm=createPasture({$,audio,clip,reduced,S,surface,pressed,iconButton,purse});
    for(const b of $('views').querySelectorAll('button'))b.onclick=()=>{if(pageMode!==b.dataset.view)switchView(b.dataset.view)};
    $('dressNow').onclick=()=>switchView('wardrobe');
    const redraw=()=>{moveSelection();if(pageMode!=='wardrobe'){farm.geometry();return}backdrop();icons();minis();draw()};
    window.addEventListener('resize',()=>{cancelAnimationFrame(refresh);refresh=requestAnimationFrame(redraw)});
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden&&S.act==='meow'){audio.stop();loadMotion(S.base);controls()}
      if(!document.hidden){prevFrame=performance.now();draw()}
    });
    reduced.addEventListener('change',e=>{if(e.matches&&!S.still)pause()});
    loadMotion('idle',.45);switchView(landing);
    if(document.fonts&&document.fonts.status==='loading')document.fonts.ready.then(redraw);
    requestAnimationFrame(tick);
  }
  setup();
})();
