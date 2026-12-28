// Small, on-demand viewer. The calendar is the only source of ownership.
// Keep the 3D maps for one medal only and render on interaction, never at idle.
function createPinShelf({$,go,layout,segment,state,reduced,available}){
  const B=PasturePins,canvas=$('pinCanvas'),grid=$('pinGrid'),strip=$('dayStrip');
  const pi=Math.PI,tau=pi*2,clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  const lock='<svg aria-hidden="true" viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>';
  const check='<svg aria-hidden="true"><use href="#i-yes"/></svg>';
  const hint=$('pinHint').textContent;
  let tab='vows',origin='book',list=[],at=0,fresh=false,stampKey='',ledger;
  let generation=0,render=null,frame=0,rotation=null,grip=null,queue=0;
  let yaw=0,pitch=0,zoom=1,back=false;
  function records(){
    const key=state.stamps.join('|');
    if(key!==stampKey||!ledger){stampKey=key;ledger=B.index(state.stamps)}
    return ledger;
  }
  function album(){
    const record=records(),daily=tab==='weekly';
    $('wonPins').textContent=record.count+' / '+B.vows.length;
    $('wonDaily').textContent=record.types+' / '+B.weekly.length;
    segment('bookTabs',tab);
    const collection=B[tab].map(v=>B.entry(record,v));
    grid.replaceChildren();
    collection.forEach((pin,i)=>{
      const el=document.createElement('button');
      el.className=pin.owned?'won':'';
      el.dataset.badge=pin.id;
      el.title=pin.title+' · '+pin.rule+(pin.owned?' · '+pin.date:' · 查看样章');
      const status=!pin.owned?pin.rule:daily?pin.rule.slice(0,2)+' · '+pin.quantity+' 枚':pin.date.replaceAll('-','.');
      el.setAttribute('aria-label',pin.title+'，'+(pin.owned?'已获得，'+status:pin.rule+'可获得，预览样章'));
      el.innerHTML=PastureEnamel.icon(pin,!pin.owned)+'<b>'+pin.title+'</b><small>'+status+'</small>'+
        '<span class="cornerMark">'+(pin.owned?check:lock)+'</span>';
      el.onclick=()=>show(collection,i,'book',false);
      grid.append(el);
    });
    $('bookInfo').textContent=daily?'每日一枚，按星期换款。点日历上的印章看当日款。':'点开可旋转、翻面，未获得的也能预览。';
    layout();
  }
  for(const b of $('bookTabs').querySelectorAll('button'))b.onclick=()=>{
    if(tab===b.dataset.choice)return;
    tab=b.dataset.choice;album();
    if(!reduced.matches)grid.animate([{opacity:.32,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:155,easing:'ease-out'});
  };
  function day(key,newly=false){
    const pieces=B.forDay(records(),key);
    if(pieces.length)show(pieces,0,'calendar',newly);
  }
  function show(pieces,index,from,earned){
    list=pieces;origin=from;fresh=earned;at=index;
    go('jewel');display();
  }
  function select(index){
    if(!list.length)return;
    at=(index+list.length)%list.length;display();
  }
  function cancelReveal(){clearTimeout(queue);queue=0}
  function reveal(key,valid){
    cancelReveal();
    queue=setTimeout(()=>{
      queue=0;
      if(available()&&valid())day(key,true);
    },reduced.matches?160:780);
  }
  function stop(){
    ++generation;cancelAnimationFrame(frame);
    frame=0;rotation=null;grip=null;render=null;
  }
  function leave(){
    cancelReveal();stop();
    list=[];strip.replaceChildren();$('pinFallback').replaceChildren();
    const ctx=canvas.getContext('2d');ctx.resetTransform();ctx.clearRect(0,0,canvas.width,canvas.height);
  }
  function syncControls(){
    back=Math.cos(yaw)<0;
    $('pinFlip').lastElementChild.textContent=back?'看正面':'看背面';
    $('pinReset').textContent=Math.round(zoom*100)+'%';
    $('pinLess').disabled=zoom<=.7;
    $('pinMore').disabled=zoom>=1.15;
  }
  function paint(now){
    frame=0;
    if(!render||!available()||$('jewel').hidden)return;
    if(rotation){
      const r=rotation,u=clamp((now-r.start)/r.duration,0,1);
      const factor=r.flip?u*u*(3-2*u):1-Math.pow(1-u,3);
      yaw=r.from+(r.to-r.from)*factor;
      pitch=(1-factor)*r.pitch+(r.flip?.10*Math.sin(Math.PI*u):0);
      if(u>=1){yaw=r.to%tau;pitch=0;rotation=null;syncControls()}
    }
    render(canvas,yaw,pitch,zoom,Math.max(0,now-(rotation?.start??now)),!!rotation);
    if(back!==(Math.cos(yaw)<0))syncControls();
    if(rotation)request();
  }
  function request(){
    if(render&&!frame&&available()&&!$('jewel').hidden)frame=requestAnimationFrame(paint);
  }
  function turn(target,flip=false,duration=430){
    grip=null;
    const to=target+Math.round((yaw-target)/tau)*tau;
    if(reduced.matches){rotation=null;yaw=target;pitch=0;syncControls();request();return}
    rotation={start:performance.now(),from:yaw,to,pitch,flip,duration};
    request();
  }
  function flip(){
    if(!render)return;
    const facing=rotation?.flip?Math.cos(rotation.to):Math.cos(yaw);
    turn(facing>=0?pi:0,true,570);
  }
  function reset(){
    zoom=1;syncControls();turn(0,false,365);
  }
  function scale(delta){
    zoom=clamp(Math.round((zoom+delta)*100)/100,.7,1.15);
    syncControls();request();
  }
  function orient(x,y){
    rotation=null;yaw=x%tau;pitch=clamp(y,-1.24,1.24);request();
  }
  canvas.onpointerdown=e=>{
    if(!render||e.button!==0||!e.isPrimary)return;
    rotation=null;grip={x:e.clientX,y:e.clientY,id:e.pointerId,yaw,pitch};
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    if(!grip||e.pointerId!==grip.id)return;
    const s=4.75/canvas.clientWidth;
    orient(grip.yaw+(e.clientX-grip.x)*s,grip.pitch-(e.clientY-grip.y)*s);
  };
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
    if(grip?.id===e.pointerId)grip=null;
  };
  canvas.addEventListener('wheel',e=>{
    if(!render||e.ctrlKey||!e.deltaY)return;
    e.preventDefault();scale(-Math.sign(e.deltaY)*.05);
  },{passive:false});
  canvas.ondblclick=flip;
  canvas.onkeydown=e=>{
    if(!render||e.altKey||e.metaKey||e.ctrlKey)return;
    const actions={ArrowLeft:()=>orient(yaw-.22,pitch),ArrowRight:()=>orient(yaw+.22,pitch),
      ArrowUp:()=>orient(yaw,pitch+.15),ArrowDown:()=>orient(yaw,pitch-.15),Enter:flip,' ':flip,
      Home:reset,'+':()=>scale(.1),'=':()=>scale(.1),'-':()=>scale(-.1)};
    if(Object.hasOwn(actions,e.key)){e.preventDefault();actions[e.key]()}
  };
  $('pinFlip').onclick=flip;$('pinReset').onclick=reset;
  $('pinLess').onclick=()=>scale(-.1);$('pinMore').onclick=()=>scale(.1);
  $('pinNext').onclick=()=>select(at+1);$('pinPrev').onclick=()=>select(at-1);
  $('allPins').onclick=()=>{tab=list[at].daily?'weekly':'vows';go('book')};
  function describe(pin){
    const fromDay=origin==='calendar';
    $('title').textContent=fresh?'打卡成功':fromDay?'打卡纪念':'徽章详情';
    $('pinName').textContent=pin.title;
    $('pinStory').textContent=pin.story;
    const status=fresh?'新获得':pin.owned?'已点亮':'样章';
    $('pinStatus').textContent=status+' · '+B.styles[pin.grade];
    $('pinSerial').textContent=pin.code;
    $('pinStage').dataset.grade=pin.grade;
    $('pinDate').textContent=pin.owned?pin.date.replaceAll('-','.')+'  ·  '+pin.rule:pin.rule+'后点亮';
    $('pinHint').textContent=hint;
    $('pinPrev').hidden=$('pinNext').hidden=fromDay;
    strip.hidden=!fromDay||list.length<2;
    if(!strip.hidden){
      const active=strip.contains(document.activeElement);
      strip.replaceChildren();
      list.forEach((piece,i)=>{
        const b=document.createElement('button');
        b.innerHTML=PastureEnamel.icon(piece);
        b.setAttribute('aria-label',piece.title);b.title=piece.title;
        b.setAttribute('aria-pressed',String(i===at));
        b.onclick=()=>{if(i!==at)select(i)};
        strip.append(b);
      });
      if(active)strip.children[at].focus({preventScroll:true});
    }
    $('pinCanvas').setAttribute('aria-label',pin.title+'，拖动或方向键旋转，滚轮缩放，双击或回车翻面，Home 复位');
    layout();
  }
  async function display(){
    stop();
    const current=generation,pin=list[at];
    describe(pin);
    const fallback=$('pinFallback');
    canvas.dataset.ready='waiting';canvas.style.opacity='0';
    fallback.innerHTML=PastureEnamel.icon(pin);fallback.hidden=false;
    $('pinControls').hidden=true;
    if(!reduced.matches)fallback.animate([{opacity:.1,transform:'scale(.9)'},{opacity:1,transform:'none'}],{duration:180});
    try{
      // Yield to the UI first. A fast second selection invalidates old work.
      await new Promise(r=>requestAnimationFrame(r));
      if(current!==generation)return;
      const painting=await PastureCasting.casting({...pin,art:PastureEnamel.design(pin)},devicePixelRatio>1.5?1:2);
      if(current!==generation)return;
      render=painting;zoom=1;yaw=reduced.matches?0:fresh?-.94:-.54;pitch=reduced.matches?0:-.14;
      syncControls();render(canvas,yaw,pitch,zoom,0,false);
      canvas.style.opacity='1';fallback.hidden=true;fallback.replaceChildren();
      canvas.dataset.ready='true';$('pinControls').hidden=false;
      turn(0,false,fresh?950:730);
    }catch(error){
      if(current!==generation)return;
      canvas.dataset.ready='error';
      $('pinHint').textContent='立体预览暂不可用，已显示正面图案。';
      console.warn('小牧场徽章',error);
    }
  }
  function hidden(){
    cancelReveal();grip=rotation=null;cancelAnimationFrame(frame);frame=0;
  }
  function resume(){
    if(!$('jewel').hidden)request();
    if(!$('book').hidden)segment('bookTabs',tab);
  }
  return {album,day,reveal,leave,hidden,resume,cancelReveal,back:()=>origin};
}
