import {BubbleBoard,MISSES,WIDTH,ORIGIN} from './PawBubbles.js';
import {paintBoard,nextBall} from './PawBubblesView.js';
import {cannonMotion,fitBubbleCannon} from './CannonModel.js?v=222';
import {sceneCat} from '../scene-cat.js?v=222';

const $=id=>document.getElementById(id);
const bridge=window.frameElement?.maotaoFishing;
let visible=false,muted=true,refit;
const canvas=$('board'),painter=paintBoard(canvas);
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const rig={
  reduced,age:0,shot:null,sight:{x:78,y:83},muzzle:{x:0,y:0},
  step(dt){this.age+=dt}
};
let game,plan,flight,cat,pose,best=0,aim={x:142,y:165};
let paused=false,doneAt=0,t=0,lastFrame=0,painted=-1,comboEnd=0;
let press=null,sound,frame,scale=1;
const storageKey='maotao.bubbles.best.v1';
try{best=Math.max(0,Number(localStorage.getItem(storageKey))||0)}catch{}
function size(){
  if(!innerWidth||!innerHeight)return;
  const stacked=innerWidth/innerHeight<.86;
  $('arcade').classList.toggle('stacked',stacked);
  scale=stacked?Math.min(innerWidth/342,innerHeight/595):Math.min(innerWidth/536,innerHeight/446);
  $('arcade').style.setProperty('--scale',scale);
  const d=Math.min(3,Math.max(1.5,devicePixelRatio*scale));
  canvas.width=Math.round(WIDTH*d);canvas.height=Math.round(374*d);
  painted=-1;
}
size();addEventListener('resize',size);
function playTone(hz,delay=0,duration=.136){
  if(!visible||muted||!window.AudioContext)return;
  try{
    sound??=new AudioContext();
    if(sound.state==='suspended')sound.resume().catch(()=>{});
    const start=sound.currentTime+delay,o=sound.createOscillator(),g=sound.createGain();
    o.frequency.setValueAtTime(hz*.72,start);
    o.frequency.exponentialRampToValueAtTime(hz,start+.042);
    g.gain.setValueAtTime(.0001,start);
    g.gain.exponentialRampToValueAtTime(.06,start+.013);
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
function cancelPress(){
  if(press===null)return;
  const id=press;
  press=null;
  if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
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
  cancelPress();
  if(bridge?.switchCannon)bridge.switchCannon();
  else location.replace('index.html?v=222');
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
  cat?.api.setPreviewPaused(false);
  begin();
}
function pause(){
  if(game.result)return;
  if(paused){
    paused=false;$('veil').hidden=true;cat?.api.setPreviewPaused(false);
    canvas.focus({preventScroll:true});meter();return;
  }
  modal('休息一下','瞄准后松开发射，侧壁可反弹。\n同色连起三颗会消除，悬空的也会掉落。\n累计 '+MISSES+' 次未消除，下压一行。\n泡泡越过虚线，本局结束。','网页试玩不计入小鱼干','继续游戏',pause,'重新开局',playAgain);
}
function results(){
  const summary='消除 '+game.cleared+' 颗  ·  发射 '+game.shots+' 次  ·  '+game.score+' 分';
  modal(game.result==='win'?'全部消除！':'本局结束',summary,'网页试玩不计入小鱼干','再来一局',playAgain,'放烟花',exit);
}
function launch(){
  if(!visible||paused||flight||game.result||!plan)return;
  flight={plan,d:0};
  rig.shot={launch:rig.age+.025,end:rig.sight,impact:Infinity};
  cat?.api.notifyActivity();
  painter.launch(t);meter();playTone(426);
}
function swap(){
  if(paused||flight||game.result)return;
  game.swap();aimAt(aim.x,aim.y);meter();playTone(522);playTone(664,.058);
}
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
  }
}
function animate(now){
  if(!visible)return;
  frame=requestAnimationFrame(animate);
  const dt=Math.min(70,now-lastFrame);lastFrame=now;
  if(paused||document.hidden)return;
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
    results();
  }
}
canvas.onpointerdown=e=>{
  if(paused||game.result||flight||press!==null)return;
  if(e.button===2){swap();return}
  if(e.button!==0)return;
  canvas.focus({preventScroll:true});
  canvas.setPointerCapture(e.pointerId);press=e.pointerId;aimEvent(e);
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
canvas.oncontextmenu=e=>e.preventDefault();
$('audio').hidden=!window.AudioContext;
$('audio').onclick=()=>{
  muted=!muted;
  $('audio').setAttribute('aria-pressed',String(!muted));
  $('audio').title=muted?'开启音效':'关闭音效';
  if(muted)sound?.suspend().catch(()=>{});else playTone(664);
};
$('pause').onclick=pause;$('exit').onclick=exit;$('swap').onclick=()=>{swap();canvas.focus({preventScroll:true})};
addEventListener('keydown',e=>{
  if(!visible||e.isComposing||e.ctrlKey||e.altKey||e.metaKey)return;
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

// The host keeps scene frames mounted. Stop rendering and cancel a held shot
// while another scene is on top, then resume the same board when we return.
function attachCat(prefs){
  try{
    cat=sceneCat($('stage'),prefs,null,null,'bubbles');
    if(!cat)throw Error('WebGL unavailable');
    const context=cat.api.getWokContext();
    pose=cannonMotion(context,rig);
    refit=fitBubbleCannon(context,pose,$('stage'),reduced);
    cat.api.setPlayPose(pose);
    cat.api.notifyActivity();
  }catch{
    cat?.api.dispose?.();cat=null;
    const img=new Image();
    img.src='../../skills-art/cannon.webp';
    img.alt='';
    $('stage').replaceChildren(img);
  }
}
function setVisible(on){
  if(visible===on)return;
  visible=on;
  if(!on){
    cancelPress();
    cancelAnimationFrame(frame);
    cat?.api.setPreviewPaused(true);
    sound?.suspend().catch(()=>{});
    return;
  }
  size();
  const prefs=bridge?.look?.()||{coat:'silvertabby',accessory:'crown'};
  if(!game){
    begin();
    attachCat(prefs);
  }else if(cat?.setCat(prefs))refit?.();
  cat?.api.setPreviewPaused(paused);
  if(!muted)sound?.resume().catch(()=>{});
  lastFrame=performance.now();
  frame=requestAnimationFrame(animate);
}
if(bridge)bridge.connect({setVisible});
else{
  document.addEventListener('visibilitychange',()=>setVisible(!document.hidden));
  setVisible(!document.hidden);
}
