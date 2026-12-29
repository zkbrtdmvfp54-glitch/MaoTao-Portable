import {watchPlayer} from './resource-key.js';
const playerScope=watchPlayer();
import {ticket,islands,stageCount,medals,voyageKey as voyageRoot,book,finishStage} from './pet/BubbleVoyage.js';
import {BubbleBoard,WIDTH,ORIGIN} from './pet/PawBubbles.js';
import {paintBoard,nextBall} from './pet/PawBubblesView.js';
import {cannonMotion,fitBubbleCannon} from './pet/CannonModel.js';
import {lightCannon} from './pet/LightCannon.js';
import {sceneCat} from './scene-cat.js';

const $=id=>document.getElementById(id),api=window.maotao;
const canvas=$('board'),painter=paintBoard(canvas);
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const rig={
  reduced,age:0,shot:null,sight:{x:78,y:83},muzzle:{x:0,y:0},
  step(dt){this.age+=dt}
};
let flat,game,plan,flight,cat,pose,prefs={},best=0,aim={x:142,y:165};
let paused=false,settling=false,doneAt=0,t=0,lastFrame=0,painted=-1,comboEnd=0;
let press=null,sound,frame,scale=1,dayCheck=0;
const storageKey=playerScope.key('maotao.bubbles.best.v1'),voyageKey=playerScope.key(voyageRoot);
try{best=Math.max(0,Number(localStorage.getItem(storageKey))||0)}catch{}
let progress=book();
try{progress=book(JSON.parse(localStorage.getItem(voyageKey)))}catch{}
let active=progress.selected,chapter=0,beforeAtlas=null;
function absorbProgress(){
  try{
    const other=book(JSON.parse(localStorage.getItem(voyageKey)));
    const stars=progress.stars.map((n,i)=>Math.max(n,other.stars[i]));
    progress=book({stars,selected:Math.max(progress.selected,other.selected)});
  }catch{}
}
window.addEventListener('storage',e=>{
  if(e.key===voyageKey){absorbProgress();if(beforeAtlas)showIsland();}
  if(e.key===storageKey)best=Math.max(best,Number(e.newValue)||0);
});
function writeProgress(){
  absorbProgress();
  try{localStorage.setItem(voyageKey,JSON.stringify(progress))}catch{}
}
function showIsland(){
  const [name,hint,tone]=islands[chapter];
  $('atlas').style.setProperty('--theme',tone);
  $('island').textContent='第 '+(chapter+1)+' 章 · '+name;
  $('rule').textContent=hint;
  $('earned').textContent='★ '+progress.stars.reduce((a,b)=>a+b,0)+' / '+stageCount*3;
  $('islandPrev').disabled=!chapter;$('islandNext').disabled=chapter===islands.length-1;
  const stops=Array.from({length:6},(_,i)=>{
    const n=chapter*6+i+1,stage=ticket(n).stage;
    const button=document.createElement('button');
    const locked=n>progress.open,stars=progress.stars[n-1];
    button.disabled=locked;
    if(n===active)button.setAttribute('aria-current','step');
    const label=String(n).padStart(2,'0')+'　'+stage.name;
    button.textContent=label;
    button.setAttribute('aria-label','第 '+n+' 关 '+stage.name+' '+(locked?'未解锁':stars+' 星'));
    const row=document.createElement('span');row.className='stars';row.setAttribute('aria-hidden','true');
    row.textContent='★'.repeat(stars);
    const blanks=document.createElement('i');blanks.textContent='★'.repeat(3-stars);row.append(blanks);
    const cost=document.createElement('small');cost.textContent=locked?'通过前一关':stage.gold+' 发内获三星';
    button.append(row,cost);
    button.onclick=()=>playLevel(n);
    return button;
  });
  $('stops').replaceChildren(...stops);
}
function openMap(){
  if(settling||flight||doneAt||beforeAtlas)return;
  beforeAtlas={paused,focus:document.activeElement};
  chapter=Math.floor((Math.max(1,active||progress.open)-1)/6);
  paused=true;cancelPress();cat?.api.setPreviewPaused(true);
  showIsland();$('atlas').hidden=false;
  ($('stops').querySelector('[aria-current]')||$('closeMap')).focus();
}
function closeMap(){
  if(!beforeAtlas)return;
  const state=beforeAtlas;beforeAtlas=null;
  paused=state.paused;
  $('atlas').hidden=true;
  cat?.api.setPreviewPaused(paused);
  if(paused)(state.focus?.isConnected?state.focus:$('primary')).focus();
  else canvas.focus({preventScroll:true});
}
function flip(delta){
  const n=chapter+delta;
  if(n>=0&&n<islands.length){
    chapter=n;showIsland();
    if(!$('atlas').contains(document.activeElement))$('closeMap').focus();
  }
}
function playLevel(n){
  if(n>progress.open||settling)return;
  closeMap();active=progress.selected=n;writeProgress();playAgain();
}
$('levels').onclick=$('explore').onclick=openMap;
$('closeMap').onclick=closeMap;
$('classic').onclick=()=>playLevel(0);
$('islandPrev').onclick=()=>flip(-1);$('islandNext').onclick=()=>flip(1);
function cycleFocus(e,region){
  const buttons=Array.from(region.querySelectorAll('button:not(:disabled):not([hidden])'));
  if(!buttons.length)return;
  e.preventDefault();const index=buttons.indexOf(document.activeElement);
  buttons[(index+buttons.length+(e.shiftKey?-1:1))%buttons.length].focus();
}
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
  const s=game.stage,MISSES=game.pressure;
  $('level').textContent=s?'第 '+s.n+' 关':'经典局';
  $('levels').disabled=!!flight||!!game.result;
  $('goal').textContent=!s?'本局得分':s.rescue?'金星 '+(game.startingStars-game.stars.size)+' / '+game.startingStars:'清空泡泡';
  $('stock').textContent=s?'剩 '+Math.max(0,s.limit-game.shots)+' 发': '随机挑战';
  $('best').parentElement.title='单局最佳得分';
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
  game=new BubbleBoard(undefined,ticket(active));
  showResult=null;
  $('veil').hidden=true;$('atlas').hidden=true;
  doneAt=comboEnd=0;flight=rig.shot=null;
  $('combo').textContent='';
  $('hint').textContent=game.stage?.hint||'点击发射 · 同色三颗消除';
  if(game.stage?.chapter===0)$('hint').textContent='点击发射 · 同色三颗消除';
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
  $('explore').hidden=!game||headline==='奖励还没保存'||headline==='小窗暂时打不开';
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
  const brief=game.stage?game.stage.hint+'\n'+game.stage.gold+' 发内通关获三星。':'';
  modal(game.stage?game.stage.map+' · '+game.stage.name:'休息一下','瞄准后松开发射，侧壁可反弹。\n同色连起三颗消除，悬空的也会掉落。\n累计 '+game.pressure+' 次未消除，下压一行。\n泡泡越过虚线，本局结束。'+(brief?'\n'+brief:''),api?.bubbleRound?'每天完成首局得 200 小鱼干':'试玩不计入小鱼干','继续游戏',pause,'重开本关',playAgain);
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
    if(!game.stage)return ()=>modal(game.result==='win'?'全部消除！':'本局结束',summary,message,'再来一局',playAgain,api?.closeFishing?'返回小猫':'重新试玩',exit);
    const won=game.result==='win',n=game.stage.n,again=won&&n<stageCount;
    const grade='★'.repeat(medals(game))+'☆'.repeat(3-medals(game));
    const reason=game.shots>=game.stage.limit?'炮弹用完了':'泡泡越线了';
    const caption=won?n===stageCount?'六岛通关！':'第 '+n+' 关 · '+grade:reason;
    return ()=>modal(caption,summary+'\n'+(won&&medals(game)===3?'拿到本关三颗星':game.stage.gold+' 发内过关可获三星'),message,again?'下一关':'重开本关',again?()=>playLevel(n+1):playAgain,again?'重开本关':'选关',again?playAgain:openMap);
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
    if(result.rescued)$('combo').textContent='金星 +'+result.rescued;
    else if(result.flashed.length)$('combo').textContent='焰心连爆！';
    else if(result.cracked.length)$('combo').textContent='破冰 × '+result.cracked.length;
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
    if(game.result==='win'&&game.stage){progress=finishStage(progress,game);writeProgress()}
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
    flat?.(prefs,t);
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
  if(beforeAtlas){
    if(e.code==='Tab')cycleFocus(e,$('atlas'));
    else if(e.code==='Escape'){e.preventDefault();closeMap()}
    else if(e.code==='ArrowLeft'||e.code==='ArrowRight'){e.preventDefault();flip(e.code==='ArrowLeft'?-1:1)}
    return;
  }
  if(e.code==='Escape'){
    e.preventDefault();
    if(game.result)exit();else if(!e.repeat)pause();
    return;
  }
  if(paused){
    if(e.code==='Tab'){
      cycleFocus(e,$('veil'));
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
  let state;
  try{state=await api?.getMenuState?.()}catch{}
  function recover(){
    if(flat)return;
    const actor=cat;
    cat=null;refit=null;
    try{actor?.api.setPlayPose(null);pose?.dispose?.();actor?.api.dispose?.()}catch{}
    pose=null;
    flat=lightCannon($('stage'),rig);
    flat(prefs,t);
  }
  prefs=state?.prefs||{coat:'silvertabby',accessory:'crown'};
  try{
    cat=prefs.lightRenderer?null:sceneCat($('stage'),prefs,null,null,'bubbles');
    if(cat){
      const context=cat.api.getWokContext();
      pose=cannonMotion(context,rig);
      refit=fitBubbleCannon(context,pose,$('stage'),reduced);
      cat.api.setPlayPose(pose);
      cat.api.notifyActivity();
      $('stage').querySelector('canvas')?.addEventListener('webglcontextlost',e=>{e.preventDefault();recover()},{once:true});
    }else recover();
  }catch{recover()}
  api?.onMenuState?.(next=>{if(next?.prefs){prefs=next.prefs;if(cat?.setCat(prefs))refit?.()}});
  painter.draw(game,plan,null,t,reduced);
  await api?.fishingMask?.(mask());
  if(!api?.resizeFishing){$('larger').hidden=$('smaller').hidden=true}
  checkDay();frame=requestAnimationFrame(animate);
}
start().catch(()=>modal('小窗暂时打不开','可以重试，或返回桌面小猫。','','重试',()=>location.reload(),'返回小猫',exit));
