import {BubbleBoard,MISSES,WIDTH,ORIGIN} from './pet/PawBubbles.js';
import {paintBoard,nextBall} from './pet/PawBubblesView.js';
import {cannonMotion,fitBubbleCannon} from './pet/CannonModel.js';
import {sceneCat} from './scene-cat.js';

const $=id=>document.getElementById(id),api=window.maotao;
const canvas=$('board'),painter=paintBoard(canvas);
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const rig={
  reduced,age:0,shot:null,sight:{x:78,y:83},muzzle:{x:0,y:0},
  step(dt){this.age+=dt}
};
let game,plan,flight,cat,pose,prefs={},best=0,aim={x:142,y:165};
let paused=false,settling=false,doneAt=0,t=0,lastFrame=0,painted=-1,comboEnd=0;
let press=null,sound,frame,scale=1,dayCheck=0;
const storageKey='maotao.bubbles.best.v1';
try{best=Math.max(0,Number(localStorage.getItem(storageKey))||0)}catch{}
function size(){
  scale=Math.min(innerWidth/536,innerHeight/446);
  $('arcade').style.setProperty('--scale',scale);
  const d=Math.min(3,Math.max(1.5,devicePixelRatio*scale));
  canvas.width=Math.round(WIDTH*d);canvas.height=Math.round(374*d);
  $('larger').disabled=scale>=1.597;
  $('smaller').disabled=scale<=.603;
  painted=-1;
}
size();addEventListener('resize',size);
function playTone(hz,delay=0,duration=.136){
  if(prefs.sound===false||!window.AudioContext||prefs.volume===0)return;
  try{
    sound??=new AudioContext();
    if(sound.state==='suspended')sound.resume().catch(()=>{});
    const start=sound.currentTime+delay,o=sound.createOscillator(),g=sound.createGain();
    o.frequency.setValueAtTime(hz*.72,start);
    o.frequency.exponentialRampToValueAtTime(hz,start+.042);
    g.gain.setValueAtTime(.0001,start);
    g.gain.exponentialRampToValueAtTime(.085*(prefs.volume??.7),start+.013);
    g.gain.exponentialRampToValueAtTime(.0001,start+duration);
    o.connect(g);g.connect(sound.destination);o.start(start);o.stop(start+duration+.01);
  }catch{/* Audio is optional. */}
}
function aimAt(x,y){
  aim={x,y};
  plan=game.trace(x,y);
  rig.sight={x:-92+x*.934,y:Math.max(0,y*.85-34)};
  painted=-1;
}
function aimEvent(e){
  const box=canvas.getBoundingClientRect();
  aimAt((e.clientX-box.left)*WIDTH/box.width,(e.clientY-box.top)*374/box.height);
}
function meter(){
  $('score').textContent=game.score;
  $('cleared').textContent=game.cleared;
  $('best').textContent=Math.max(best,game.score);
  const lastTry=game.misses===MISSES-1;
  $('warning').textContent=lastTry?'再空一发下压':'还可失误';
  $('warning').parentElement.classList.toggle('warn',lastTry);
  $('dots').replaceChildren(...Array.from({length:MISSES},(_,i)=>{
    const lamp=document.createElement('i');
    lamp.classList.toggle('on',i<MISSES-game.misses);return lamp;
  }));
  $('swap').disabled=!!(flight||game.result||paused);
  nextBall($('reserve'),game.next);
}
function prize(claimed){
  $('daily').textContent=!api?.bubbleRound?'试玩模式':claimed?'今日已领 200':'每日首局 +200';
  $('daily').parentElement.classList.toggle('done',claimed);
}
async function checkDay(){
  const active=game;
  try{
    const status=await api?.bubbleRound?.('status');
    if(active===game&&!game.result)prize(status?.claimed);
  }catch{if(!game.result)$('daily').textContent='奖励待同步'}
}
function cancelPress(){
  if(press===null)return;
  const id=press;
  press=null;
  if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
  api?.fishingHold?.(false);
}
function begin(){
  cancelPress();
  game=new BubbleBoard();
  doneAt=comboEnd=0;flight=rig.shot=null;
  $('veil').hidden=true;$('combo').textContent='';
  $('hint').textContent='点击发射 · 同色三颗消除';
  paused=false;painted=-1;
  painter.reset();aimAt(144,134);meter();
  canvas.focus({preventScroll:true});
}
function exit(){
  if(settling)return;
  cancelPress();
  if(api?.closeFishing)api.closeFishing();
  else playAgain();
}
function modal(headline,detail,reward,yes,action,no,other){
  paused=true;cancelPress();
  $('headline').textContent=headline;$('detail').textContent=detail;$('reward').textContent=reward;
  $('primary').textContent=yes;$('primary').onclick=action;
  $('secondary').textContent=no;$('secondary').onclick=other;
  $('veil').hidden=false;
  $('primary').focus();
  cat?.api.setPreviewPaused(true);
}
function playAgain(){
  if(settling)return;
  cat?.api.setPreviewPaused(false);
  begin();checkDay();
}
function pause(){
  if(game.result||settling)return;
  if(paused){
    paused=false;$('veil').hidden=true;cat?.api.setPreviewPaused(false);
    canvas.focus({preventScroll:true});meter();return;
  }
  modal('休息一下','瞄准后松开发射，侧壁可反弹。\n同色连起三颗会消除，悬空的也会掉落。\n累计 '+MISSES+' 次未消除，下压一行。\n泡泡越过虚线，本局结束。',api?.bubbleRound?'打完每天第一局，得 200 小鱼干':'试玩不计入小鱼干','继续游戏',pause,'重新开局',playAgain);
}
async function settle(){
  if(settling)return;
  // Begin the claim at the last impact, before the result animation. Repeating
  // the request after a lost reply is safe in both native settings stores.
  settling=true;$('exit').disabled=true;
  try{
    const data=await api?.bubbleRound?.(game.result,game.shots);
    prize(data?.claimed);
    const summary='消除 '+game.cleared+' 颗  ·  发射 '+game.shots+' 次  ·  '+game.score+' 分';
    const message=!data?'试玩不计入小鱼干':data.award?'今日首局 +'+data.award+' 小鱼干':'今天的 200 小鱼干已领取';
    return ()=>modal(game.result==='win'?'全部消除！':'本局结束',summary,message,'再来一局',playAgain,api?.closeFishing?'返回小猫':'重新试玩',exit);
  }catch{
    return ()=>modal('奖励还没保存','本局已结束，可以重试结算。','同一天只会发放一次','重试结算',async()=>{const show=await settle();show?.()},'返回小猫',exit);
  }finally{
    settling=false;$('exit').disabled=false;
  }
}
function launch(){
  if(paused||flight||game.result||!plan)return;
  flight={plan,d:0};
  rig.shot={launch:rig.age+.025,end:rig.sight,impact:Infinity};
  cat?.api.notifyActivity();
  painter.launch(t);meter();playTone(426);
}
function swap(){
  if(paused||flight||game.result)return;
  game.swap();aimAt(aim.x,aim.y);meter();playTone(522);playTone(664,.058);
}
let showResult;
function land(){
  const {plan:shot}=flight;
  const result=game.land(shot);
  flight=null;
  painter.effects(result,shot,t,reduced);
  if(result.popped.length){
    rig.shot.impact=rig.age;
    const pitch=531+Math.min(5,game.combo)*52;
    playTone(pitch);playTone(pitch*1.25,.066);
    if(result.fallen.length)playTone(pitch*1.5,.13);
    $('combo').textContent=game.combo>1?game.combo+' 连消！':result.fallen.length?'掉落 '+result.fallen.length+' 颗':'';
    comboEnd=t+560;
    $('hint').textContent=game.combo%3===0?'三连消 · 延缓下压':result.fallen.length?'漂亮！悬空的也掉下来了':'再来一发，试试连消';
  }else{
    rig.shot=null;
    playTone(result.pushed?189:284);
    $('hint').textContent=result.pushed?'下压一行 · 当心虚线':'试试换球，或借墙反弹';
  }
  meter();aimAt(aim.x,aim.y);
  if(game.result){
    if(game.score>best){
      best=game.score;
      try{localStorage.setItem(storageKey,String(best))}catch{}
    }
    if(game.result==='win')for(let i=0;i<4;i++)playTone([660,784,988,1320][i],.15+.088*i,.24);
    doneAt=t+(reduced?120:670);
    showResult=settle();
  }
}
function animate(now){
  frame=requestAnimationFrame(animate);
  const dt=Math.min(70,now-lastFrame);lastFrame=now;
  if(paused||document.hidden)return;
  if(now-dayCheck>45000&&!game.result){dayCheck=now;checkDay()}
  t+=dt;
  if(flight){
    flight.d=Math.min(flight.plan.total,flight.d+dt*(reduced?2.25:.97));
    if(flight.d>=flight.plan.total)land();
  }
  if(comboEnd&&t>=comboEnd){comboEnd=0;$('combo').textContent=''}
  if(painted<0||flight||game.result||t-painted>=38){
    painter.draw(game,plan,flight,t,reduced);
    painted=t;
  }
  if(doneAt&&t>=doneAt){
    doneAt=0;
    showResult.then(show=>show?.());
  }
}
canvas.onpointerdown=e=>{
  if(paused||game.result||flight||press!==null)return;
  if(e.button===2){swap();return}
  if(e.button!==0)return;
  canvas.focus({preventScroll:true});
  canvas.setPointerCapture(e.pointerId);press=e.pointerId;aimEvent(e);
  api?.fishingHold?.(true);
};
canvas.onpointermove=e=>{
  if(paused||game.result||flight||press!==null&&press!==e.pointerId)return;
  aimEvent(e);
};
function release(e){
  if(press!==e.pointerId)return;
  cancelPress();
  if(e.type!=='pointerup'||paused)return;
  aimEvent(e);
  if(aim.x>=0&&aim.x<=WIDTH&&aim.y>=0)launch();
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=release;
document.oncontextmenu=e=>e.preventDefault();
$('handle').onpointerdown=e=>{
  if(e.target.closest('button')||e.button!==0)return;
  e.currentTarget.setPointerCapture(e.pointerId);
  api?.dragFishing?.();
};
$('handle').onlostpointercapture=()=>api?.endDragFishing?.();
function zoom(step){
  const percent=Math.max(60,Math.min(160,Math.round(scale*10)*10+step));
  api?.resizeFishing?.(percent)?.catch(()=>$('hint').textContent='当前屏幕不支持这个尺寸');
}
$('smaller').onclick=()=>zoom(-10);$('larger').onclick=()=>zoom(10);
$('pause').onclick=pause;$('exit').onclick=exit;$('swap').onclick=()=>{swap();canvas.focus({preventScroll:true})};
addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.code==='Escape'){
    e.preventDefault();
    if(game.result)exit();else if(!e.repeat)pause();
    return;
  }
  if(paused){
    if(e.code==='Tab'){
      e.preventDefault();
      (document.activeElement===$('primary')?$('secondary'):$('primary')).focus();
    }else if(e.code==='KeyP'&&!e.repeat&&!game.result)pause();
    return;
  }
  if(game.result)return;
  if(e.code==='ArrowLeft'||e.code==='ArrowRight'){
    e.preventDefault();if(flight)return;
    const a=Math.max(-1.14,Math.min(1.14,Math.atan2(aim.x-150,Math.max(1,ORIGIN.y-aim.y))+(e.code==='ArrowLeft'?-1:1)*(e.shiftKey?.009:.04)));
    aimAt(150+Math.tan(a)*180,ORIGIN.y-180);
  }
  if(e.repeat)return;
  if(e.code==='Space'&&e.target.tagName!=='BUTTON'&&press===null){e.preventDefault();launch()}
  if(e.code==='KeyX')swap();
  if(e.code==='KeyP')pause();
});
function cleanup(){
  cancelPress();
  cancelAnimationFrame(frame);
  cat?.api.setPlayPose(null);pose?.dispose?.();cat?.api.dispose?.();
  sound?.close?.().catch(()=>{});
}
addEventListener('pagehide',cleanup,{once:true});
addEventListener('blur',cancelPress);
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelPress()});
function mask(){
  // Keep the transparent corners pass-through. The mask uses the same 80×66
  // grid and device-independent surface as the other desktop activities.
  const bits=new Uint8Array(80*66/8);
  for(let i=0;i<80*66;i++){
    const x=Math.abs((i%80+.5)*536/80-268),y=Math.abs((Math.floor(i/80)+.5)*446/66-223);
    if(Math.hypot(Math.max(0,x-232),Math.max(0,y-187))<31)bits[i>>3]|=1<<(i&7);
  }
  return bits;
}
async function start(){
  begin();
  let refit;
  const state=await api?.getMenuState?.();
  prefs=state?.prefs||{coat:'silvertabby',accessory:'crown'};
  try{
    cat=sceneCat($('stage'),prefs,null,null,'bubbles');
    if(cat){
      const context=cat.api.getWokContext();
      pose=cannonMotion(context,rig);
      refit=fitBubbleCannon(context,pose,$('stage'),reduced);
      cat.api.setPlayPose(pose);
      cat.api.notifyActivity();
    }
  }catch{
    $('stage').textContent='猫咪正在休息';
    $('stage').classList.add('resting');
  }
  api?.onMenuState?.(next=>{if(next?.prefs){prefs=next.prefs;if(cat?.setCat(prefs))refit?.()}});
  painter.draw(game,plan,null,t,reduced);
  await api?.fishingMask?.(mask());
  if(!api?.resizeFishing){$('larger').hidden=$('smaller').hidden=true}
  checkDay();frame=requestAnimationFrame(animate);
}
start().catch(()=>modal('小窗暂时打不开','可以重试，或返回桌面小猫。','','重试',()=>location.reload(),'返回小猫',exit));
