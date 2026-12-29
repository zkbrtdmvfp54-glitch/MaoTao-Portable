/* Interaction stays local to this window, regardless of document focus. */
import {watchPlayer} from '../resource-key.js';
const playerScope=watchPlayer();
(function(){
'use strict';
const $=id=>document.getElementById(id);
const game=$('game'),canvas=$('screen'),electron=window.maotao?.rideCruise?window.maotao:null;
const native=!!(electron||window.__TAURI__?.core?.invoke);
// Local review links start directly in a late segment or reward round.
 // They never enter the personal-best path or the native desktop scene.
const local=!native&&location.hostname==='127.0.0.1';
const trial=local?new URLSearchParams(location.search).get('trial'):'';
const testMetres=['900','3000','5500','9000','12500','18000'].includes(trial)?Number(trial):0;
const testBonus=window.CoastDrive.bonuses.find(mode=>mode.id===trial);
const practice=testMetres>0||!!testBonus;
function testStart(){
  if(!practice)return;
  if(testBonus){
     const visit=[1,2,3,4].find(n=>window.CoastDrive.bonusOrder(ride.seed,n)===testBonus);
     ride.visits=visit-1;ride.ascend();
     ride.nextSky=ride.score+3500;
  }else{
     ride.list=[];ride.dist=testMetres*ride.k.metre;ride.segment=Math.floor(ride.metres/ride.k.section);
     ride.n=50;ride.speed=ride.baseSpeed(ride.dist);
     ride.next=ride.dist+ride.speed*2.44;ride.nextSky=ride.score+5650;
     ride.introduced=new Set(Object.keys(window.CoastDrive.traps));
     ride.populate();
  }
  ride.trial=true;
}
async function invoke(id,arg){
 if(!electron)return window.__TAURI__.core.invoke(id,arg);
 switch(id){
    case 'ride_cruise':return electron.rideCruise(arg.mask,arg.held);
    case 'ride_layout':return electron.rideLayout(arg.racing);
    case 'ride_present':return; // The first valid mask presents an Electron scene.
    case 'menu_get_state':return electron.getMenuState();
    case 'pet_open_menu':return electron.openMenu();
    case 'fishing_drag':return electron.dragFishing();
    case 'close_fishing':return electron.closeFishing();
    default:throw Error('未知骑行操作');
 }
}
const {Ride,clamp}=window.CoastDrive;
const buttons={
  sound:'<path d="M3 9h4l6-5v16l-6-5H3z" fill="currentColor"/><path d="M16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14"/>',
  mute:'<path d="M3 9h4l6-5v16l-6-5H3z" fill="currentColor"/><path d="m17 9 5 6m0-6-5 6"/>',
  pause:'<rect x="5" y="4" width="5" height="16" rx="1.4" fill="currentColor"/><rect x="14" y="4" width="5" height="16" rx="1.4" fill="currentColor"/>',
  home:'<path d="M2 11 12 2l10 9 M5 10v10h5v-6h4v6h5V10"/>',
  trophy:'<path d="M6 4h12v6a6 6 0 0 1-12 0z M6 6H2q0 6 5 6m11-6h4q0 6-5 6m-5 4v5m-5 0h10"/>',
  exit:'<path d="m5 5 14 14M5 19 19 5" />',arrow:'<path d="m5 5 6 7-6 7M14 5l6 7-6 7" stroke-width="3.4"/>',
  jumpArrows:'<path d="M3 12l9-8 9 8m-18 8 9-8 9 8" stroke-width="3.5"/>',
  flag:'<path d="M4 2v20M4 3h16v12H4z" fill="#fffde9" stroke="#482820"/><path d="M4 3h4v4H4zM12 3h4v4h-4zM8 7h4v4H8zm8 0h4v4h-4zM4 11h4v4H4zm8 0h4v4h-4z" stroke="none" fill="#472c24"/>'
};
const svg=id=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.35" aria-hidden="true">'+buttons[id]+'</svg>';
for(const id of ['sound','pause','exit','home'])$(id).innerHTML=svg(id);
for(const cl of ['flag','arrow','jumpArrows'])document.querySelector('.'+cl).innerHTML=svg(cl);
const savePath=key=>key==='distance'?playerScope.key('maotao.ride.'+key):'maotao.ride.'+key;
function read(key){try{return Math.max(0,Number(localStorage.getItem(savePath(key)))||0)}catch{return 0}}
function save(key,v){try{localStorage.setItem(savePath(key),String(v))}catch{}}
let best=Math.floor(read('distance')),silent=!!read('silent'),audio;
window.addEventListener('storage',e=>{if(e.key===savePath('distance'))best=Math.max(best,Math.floor(read('distance')))});
function unlock(){
 if(silent)return;
 try{audio=audio||new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});
 if(audio.state==='suspended')audio.resume().catch(()=>{})}catch{}
}
function note(a,b,duration,v=.044,wave='sine',offset=0){
 if(masterMute||silent||!audio||audio.state!=='running')return;
 const t=audio.currentTime+offset,o=audio.createOscillator(),g=audio.createGain();
 o.type=wave;o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+duration);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+duration);
 o.connect(g).connect(audio.destination);o.start(t);o.stop(t+duration+.02);
}
function soundIcon(){
 if(masterMute){
   $('sound').innerHTML=svg('mute');
   $('sound').setAttribute('aria-label','桌宠总音效已关闭');
   $('sound').title='桌宠总音效已关闭';
   $('sound').disabled=true;
   return;
 }
 $('sound').disabled=false;
 $('sound').innerHTML=svg(silent?'mute':'sound');$('sound').setAttribute('aria-label',silent?'开启音效':'关闭音效');
 $('sound').title=(silent?'开启音效':'关闭音效')+' · M'
}
function soundToggle(){silent=!silent;save('silent',silent?1:0);soundIcon();if(!silent){unlock();note(620,790,.14)}}
function sfx(k,d){
 if(k==='jump')note(d.stage===1?330:470,d.stage===1?720:925,.19,.052,'triangle');
 if(k==='land')note(175,60,.087,.045,'triangle');
 if(k==='bank')note(285,116,.21,.033,'triangle');
 if(k==='coin'){const f=[784,880,988,1174,1319,1568][d.count%6];note(f,f*1.03,.134,.032);note(f*1.5,f*1.45,.088,.013)}
 if(k==='item'&&d.kind!=='speed'){
    const pitch=d.kind==='shield'?620:480;
    note(pitch,pitch*1.25,.14,.045);note(pitch*1.5,pitch*1.85,.18,.038,'sine',.075)
 }
 if(k==='block'){note(960,510,.18,.048);note(1319,740,.33,.036,'triangle',.045)}
 if(k==='warning')for(const t of [0,.22,.44])note(681,893,.121,.029,'triangle',t);
 if(k==='launch')note(590,95,.4,.042,'triangle');
 if(k==='prize')note(749+Math.min(7,d.combo)*37,1130,.103,.027);
 if(k==='perfect')note(1121,1796,.36,.036);
 if(k==='sky')for(let i=0;i<5;i++)note([523,659,784,1046,1318][i],[533,669,794,1056,1328][i],.48,.048,'sine',i*.084);
 if(k==='return')for(let i=0;i<3;i++)note(1175-i*196,1184-i*196,.28,.038,'sine',i*.074);
 if(k==='boost')for(let i=0;i<4;i++)note(392*1.22**i,693*1.25**i,.24,.059,'triangle',i*.072);
 if(k==='burst')note(362,80,.154,.047,'triangle');
 if(k==='hit'){note(183,62,.3,.077,'triangle');note(260,100,.25,.056,'triangle',.085)}
 if(k==='end')for(let i=0;i<3;i++)note([523,440,329][i],[505,430,291][i],.31,.043,'sine',.17*i+.18);
}
let masterMute=false;
function applyPrefs(snapshot){
 const prefs=snapshot?.prefs;
 if(!prefs)return;
 masterMute=prefs.sound===false;
 if(prefs.lightRenderer&&rider&&!rider.flat)paperRide();
 if(prefs.standbyMode)pause();
 soundIcon();
}
let mode='loading',rider,view,ride,clock=0,elapsed=0,remaining=0,prev=0,screenChanged=true,dirty=true,tripSeed=crypto.getRandomValues(new Uint32Array(1))[0],since=0;
let hover=false,dir=1,turnCount=0,mouseDown=null,cruising=false,screenBusy=false,first=false;
const heldLowKeys=new Set();let keyLow=false,ptrLow=new Set(),effectTime=0,pausedFrom='play';
const low=() => keyLow||ptrLow.size>0;
function event(name,d){
 view.effect(name,d,ride);sfx(name,d);
 if(name==='item')$('announce').textContent='拾到'+RideExtras.itemInfo[d.kind].name;
 if(name==='warning')$('announce').textContent='导弹即将沿红线飞过，按空格跳跃';
 if(name==='sky')$('announce').textContent='进入'+d.mode.name+'，'+d.mode.goal;
 if(name==='teach'&&window.CoastDrive.traps[d.guest])$('announce').textContent=window.CoastDrive.traps[d.guest].label;
 if(name==='block')$('announce').textContent='护盾挡住了一次碰撞';
 if(name==='end'){
    first=!practice&&ride.metres>best;
    if(first){best=ride.metres;save('distance',best)}
    setMode('finish')
 }
}
function clearInput(){
 heldLowKeys.clear();keyLow=false;ptrLow.clear();ride?.setBank(false);
 $('low').classList.remove('pressed');$('up').classList.remove('pressed')
}
function setMode(next){
 clearInput();mode=next;game.dataset.state=next;since=0;remaining=0;dirty=true;
 if(next==='pause'||next==='end'){
   const lost=next==='end';
   $('medal').innerHTML=svg(lost?'trophy':'pause');
   $('heading').textContent=lost?(first?'刷新最远纪录！':'兜风结束'):'休息一下';
   $('stats').innerHTML=[[ride.metres+' 米','行驶距离'],[ride.coins,'猫爪'],[ride.score,'得分']].map(([a,b])=>'<div><b>'+a+'</b>'+b+'</div>').join('');
   $('report').textContent=lost?(practice?'练习局 · 不计入纪录':'最远 '+best+' 米')+'  ·  连续通过 '+ride.recordChain+' 个障碍':(ride.sky?ride.skyTitle+' · '+ride.bonus.goal+' · 剩余 '+Math.ceil(ride.sky)+' 秒':'空格跳跃，连按二段跳，按住 ↓ 急落压弯');
   $('itinerary').replaceChildren(...ride.ticket.map((_,i)=>{
      const stop=document.createElement('li'),j=ride.segment%6,site=ride.region(ride.segment-j+i);
      stop.textContent=window.CoastDrive.courses[site];
      if(i===j)stop.setAttribute('aria-current','step');
      stop.classList.toggle('done',i<j);
      return stop;
   }));
   $('again').textContent=lost?'换条新路':'继续跑';
   $('retry').hidden=!lost;
   $('again').focus({preventScroll:true});
 }
}
function step(dt){
 clock+=dt;since+=dt;
 if(mode==='ready'){
    elapsed+=dt;
    if(elapsed>=1.35){elapsed=1.35;setMode('play');screenChanged=true;note(725,970,.19)}
 }else if(mode==='play'){
    remaining+=dt;
    while(remaining>=ride.k.dt-1e-9&&!ride.result){remaining-=ride.k.dt;ride.tick()}
    view.update(dt);
 }else if(mode==='finish'){
    view.update(dt);
    if(since>.52)setMode('end')
 }
}
function draw(){
 if(screenChanged){
    screenChanged=false;
    const size=mode==='ride'?440:mode==='menu'?1180:590;
    if(rider.renderer.domElement.width!==size)rider.resize(size);
 }
 if(mode==='ride'){
    view.frame(488,452,true);view.desk(clock,dir,turnCount,since<4.6,hover);
 }else{
    const w=clamp(Math.round(game.clientWidth*devicePixelRatio/16)*16,960,1920);
    view.frame(w,Math.round(w*9/16));
    if(mode==='menu')view.menu(clock,practice?0:best);
    else view.gameplay(ride,ride.time,mode,clamp(elapsed/1.35,0,1));
 }
 dirty=false;
}
let rideTickAt=0;
function animate(stamp){
 requestAnimationFrame(animate);
 if(!view||document.hidden||screenBusy){prev=0;return}
 if(!dirty&&['pause','end'].includes(mode)){prev=0;return}
 if(!dirty&&prev&&((mode==='ride'||mode==='menu')&&stamp-prev<30))return;
 const dt=prev?Math.min(.075,Math.max(0,(stamp-prev)/1000)):0;prev=stamp;
 step(dt);draw();
 if(mode==='ride'&&!cruising&&stamp-rideTickAt>=28){rideTickAt=stamp;cruise()}
}
const hitSurface=document.createElement('canvas');hitSurface.width=160;hitSurface.height=132;
const hitCanvas=hitSurface.getContext('2d',{willReadFrequently:true});hitCanvas.globalCompositeOperation='copy';
async function cruise(){
 if(!native||mode!=='ride'||screenBusy)return;
 cruising=true;
 try{
    // The shared 80 x 66 hit mask follows the rendered silhouette, including hint and close button.
    hitCanvas.drawImage(canvas,0,0,160,132);
    const p=hitCanvas.getImageData(0,0,160,132).data;
    const mask=new Uint8Array(660);
    for(let y=0;y<132;y++)for(let x=0;x<160;x++)if(p[4*(160*y+x)+3]>53){
        const cell=(y>>1)*80+(x>>1);mask[cell>>3]|=1<<(cell%8);
    }
    const [next,delta,over]=await invoke('ride_cruise',{mask:Array.from(mask),held:!!mouseDown});
    if(mode==='ride'){dir=next;turnCount+=Math.abs(delta)/24;hover=over}
 }catch(e){if(mode==='ride')console.warn('cruise',String(e))}
 finally{cruising=false}
}
async function screen(stage){
 if(!native)return;
 screenBusy=true;
 try{
   await invoke('ride_layout',{racing:stage});
   document.documentElement.classList.toggle('racing',stage);
   screenChanged=true;hover=false;prev=0;mouseDown=null
 }catch(e){exit();throw e}finally{screenBusy=false}
}
async function start(replay=false){
 if(screenBusy||mode==='loading')return;
 unlock();note(520,680,.123);note(775,961,.152,.041,'sine',.135);
 if(native&&mode==='ride')await screen(true);
 let seed=ride.seed;
 if(!replay){
   const old=ride.ticket[0],same=id=>id===old||id<3&&old<3;
   seed=tripSeed++>>>0;
   for(let i=0;i<10&&same(window.CoastDrive.routeFor(seed)[0]);i++)seed=tripSeed++>>>0;
 }
 ride.start(seed);view.reset();testStart();elapsed=0;prev=0;setMode('ready');screenChanged=true;draw();if(native)await invoke('ride_present').catch(e=>{console.warn(e);exit()});
}
async function home(){
 if(screenBusy)return;
 if(native)await screen(false);
 screenChanged=true;setMode(native?'ride':'menu');prev=0;draw();if(native)await cruise();if(native)await invoke('ride_present').catch(e=>{console.warn(e);exit()});
}
function pause(){
 if(mode!=='play'&&mode!=='ready')return;
 pausedFrom=mode;const acc=remaining;setMode('pause');remaining=acc;
}
function resume(){
 if(mode!=='pause')return;
 unlock();const acc=remaining;setMode(pausedFrom);remaining=acc;prev=0;note(540,730,.14);
}
function press(){
 if(mode==='menu'||mode==='end'){start();return}
 if(mode==='pause'){resume();return}
 if(mode==='ready'){elapsed=1.35;setMode('play');screenChanged=true;return}
 if(mode==='play'&&ride.jump()){
    dirty=true;$('up').classList.add('pressed');clearTimeout(effectTime);
    effectTime=setTimeout(()=>$('up').classList.remove('pressed'),118)
 }
}
function pushLow(){
 if(mode==='play'){ride.setBank(low());$('low').classList.toggle('pressed',low());dirty=true}
}
function exit(){if(native)invoke('close_fishing').catch(console.warn)}
function bind(){
 $('retry').onclick=()=>{if(mode==='end')start(true)};
 $('go').onclick=()=>start();$('again').onclick=()=>mode==='end'?start():resume();
 $('pause').onclick=pause;$('back').onclick=home;
 $('exit').onclick=exit;$('sound').onclick=soundToggle;
 $('home').onclick=home;
 const backText=native?'桌面兜风':'返回首页';
 $('back').textContent=backText;$('home').title=backText+' · 结束本局';$('home').setAttribute('aria-label',$('home').title);
 $('up').addEventListener('pointerdown',e=>{if(e.button===0){e.preventDefault();unlock();press()}});
 $('up').onclick=e=>{if(e.detail===0)press()};
 $('low').onpointerdown=e=>{
    if(e.button!==0)return;
    e.preventDefault();unlock();$('low').setPointerCapture(e.pointerId);ptrLow.add(e.pointerId);pushLow()
 };
 for(const event of ['pointercancel','pointerup','lostpointercapture'])$('low').addEventListener(event,e=>{ptrLow.delete(e.pointerId);pushLow()});
 let dragging=null;
 function beginDrag(e){
   if(electron){
     e.currentTarget.setPointerCapture(e.pointerId);
     dragging=e.pointerId;
   }
   invoke('fishing_drag').catch(console.warn);
 }
 if(electron){
   const stop=e=>{
     if(dragging===null||(e.pointerId!=null&&dragging!==e.pointerId))return;
     dragging=null;electron.endDragFishing();
   };
   for(const ev of ['pointerup','pointercancel','lostpointercapture','blur'])window.addEventListener(ev,stop);
 }
 $('drag').onpointerdown=e=>{if(native&&e.button===0)beginDrag(e)};
 canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    e.preventDefault();unlock();
    if(mode==='ride'){
      if((e.offsetX/game.clientWidth)>.828&&(e.offsetY/game.clientHeight)<.17&&hover){exit();return}
      canvas.setPointerCapture(e.pointerId);mouseDown={x:e.screenX,y:e.screenY,id:e.pointerId};return
    }
    if(mode==='menu'||mode==='play'||mode==='ready')press()
 });
 canvas.addEventListener('pointermove',e=>{
   if(mode!=='ride'||!mouseDown||mouseDown.id!==e.pointerId)return;
   if(Math.hypot(e.screenX-mouseDown.x,e.screenY-mouseDown.y)>5){
      mouseDown=null;if(!electron)canvas.releasePointerCapture(e.pointerId);beginDrag(e)
   }
 });
 canvas.addEventListener('pointerup',e=>{
   if(mode==='ride'&&mouseDown?.id===e.pointerId){mouseDown=null;start()}
 });
 for(const ev of ['pointercancel','lostpointercapture'])canvas.addEventListener(ev,()=>{mouseDown=null});
 canvas.oncontextmenu=e=>{e.preventDefault();if(native&&mode==='ride')invoke('pet_open_menu').catch(console.warn)};
 window.addEventListener('keydown',e=>{
   if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing||mode==='loading')return;
   if(mode==='ride'){if(e.code==='Escape')exit();return}
   if(!['KeyS','KeyW','ArrowDown','ArrowUp','Space','Escape','Enter','KeyM','KeyP','KeyR'].includes(e.code))return;
   if(e.code==='Enter'&&document.activeElement?.tagName==='BUTTON')return;
   e.preventDefault();if(e.repeat)return;unlock();
   if(e.code==='Escape'||e.code==='KeyP'){mode==='pause'?resume():pause()}
   else if(e.code==='KeyM')soundToggle();
   else if(e.code==='KeyR'){if(mode==='end')start(true)}
   else if(e.code==='ArrowDown'||e.code==='KeyS'){heldLowKeys.add(e.code);keyLow=true;pushLow()}
   else press()
 });
 window.addEventListener('keyup',e=>{if(e.code==='ArrowDown'||e.code==='KeyS'){heldLowKeys.delete(e.code);keyLow=heldLowKeys.size>0;pushLow()}});
 function lost(){mouseDown=null;clearInput();pause();prev=0}
 window.addEventListener('blur',lost);
 window.addEventListener('resize',()=>{dirty=true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)lost();else{prev=0;dirty=true}});
}
function paperRide(){
 if(rider?.flat)return;
 const previous=rider?.renderer;
 rider=window.makePaperRider(native?440:590);
 game.dataset.graphics='light';
 if(view){view.setRider(rider);screenChanged=true;dirty=true}
 previous?.dispose?.();
}
async function init(){
 if(local&&new URLSearchParams(location.search).has('gallery')){
   const {showGallery}=await import('./cast-preview.js');
   return showGallery();
 }
 if(practice){
    $('go').querySelector('span:nth-child(2)').textContent=testBonus?testBonus.name:'挑战 '+testMetres+' 米';
    document.title='跑酷练习 · '+(testBonus?.name||testMetres+' 米');
 }
 soundIcon();bind();
 await Promise.all([window.RideGuests.prepare(native?['mint','mochi','puff']:undefined),
   ...['harbour','shops','sky','logo'].map(id=>$(id).decode())]);
 const prefs=native?await invoke('menu_get_state').catch(()=>null):null;
 if(prefs?.prefs?.lightRenderer)paperRide();
 else try{
   if(typeof WebGLRenderingContext==='undefined'&&typeof WebGL2RenderingContext==='undefined')paperRide();
   else rider=window.makeRider(native?440:1036);
 }catch{paperRide()}
 if(prefs)applyPrefs(prefs);
 view=window.rideView(canvas,rider);
 ride=new Ride({},event);
 setMode(native?'ride':'menu');draw();
 if(native){
    await cruise();draw();await invoke('ride_present');
    if(electron)electron.onMenuState(applyPrefs);
    const events=window.__TAURI__?.event;
    if(events?.listen)await events.listen('menu:state',e=>applyPrefs(e.payload)).catch(console.warn);
    if(!prefs)invoke('menu_get_state').then(applyPrefs).catch(console.warn);
 }
 if(!rider.flat)rider.renderer.domElement.addEventListener('webglcontextlost',e=>{
   e.preventDefault();pause();paperRide();draw()
 },{once:true});
 requestAnimationFrame(animate);
}
init().catch(e=>{
   console.error(e);
   $('load').textContent='跑酷场景加载失败，请重新打开。';game.dataset.state='loading';
   if(native)exit();
});
})();
