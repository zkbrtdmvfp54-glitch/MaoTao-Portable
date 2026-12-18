import {activities,PlaySession,idleReady,isChase} from './PlaySession.js';
import {playMotion} from './PlayMotion.js';

// Owned only by the live pet. The wardrobe, fishery, kitchen and preview
// renderers never start idle scenes or listen for desktop pointer input.
export function createPlaytime(state,canvas,layoutChanged,refreshMask,wardrobe,applyOutfit) {
  const model=state.model,api=model?.api;
  if(!api?.setPlayPose)return null;
  const stage=model.host;
  const prompt=document.getElementById('play-prompt');
  const bubble=document.getElementById('knit-bubble');
  const hint=prompt.querySelector('span'),fill=prompt.querySelector('i');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let session=null,pose=null,pointer=null,enabled=true;
  let nextChase=Math.random()<.5?'mouse':'butterfly';
  let chasesBeforeKnit=Math.floor(Math.random()*2);
  let knitRevision=0,bubbleTimer=0;
  let due=performance.now()+24000+Math.random()*14000;
  let lastMask=0,lastProgress=-1,rewarded=false;
  function preference(){
    try{enabled=localStorage.getItem('maotao.idlePlay')!=='off';}catch{}
    if(!enabled&&session?.automatic)stop();
  }
  preference();
  const storage=e=>{if(e.key==='maotao.idlePlay'||e.key===null)preference();};
  window.addEventListener('storage',storage);

  function allowHat(){
    const look=model.createdLook;
    return !look?.active||look.boardOnly||look.data?.nativeHat===true;
  }
  function canKnit(){
    return wardrobe.options(allowHat()).some(group=>group.length);
  }
  function hideBubble(){
    clearTimeout(bubbleTimer);
    if(bubble.hidden)return;
    bubble.hidden=true;
    layoutChanged();
  }
  function finishKnit(){
    if(!wardrobe.dress(session.garment,allowHat()))return;
    applyOutfit();
    bubble.querySelector('span').textContent='织好啦！'+session.garment.name;
    bubble.hidden=false;
    bubbleTimer=setTimeout(hideBubble,3800);
    layoutChanged();
    state.sound.playPurr();
    const [x,y]=model.headTop()||[210,92];
    if(!reduce.matches)state.effects.spawnHeartBubbles(x-55,y+41);
  }

  function updatePrompt(){
    if(!session.care)return;
    if(hint.textContent!==session.hint)hint.textContent=session.hint;
    const value=Math.round(session.progress*100);
    if(lastProgress!==value){
      lastProgress=value;
      fill.style.transform='scaleX('+(value/100)+')';
      fill.setAttribute('aria-valuenow',value);
    }
  }
  function start(type,automatic=false){
    if(type==='chase')type=nextChase;
    if(!activities.includes(type))return false;
    const garment=type==='knit'?wardrobe.plan(allowHat()):null;
    if(type==='knit'&&!garment)return false;
    if(state.dragging||state.edgePeek)return true;
    if(session)stop();
    hideBubble();
    if(!automatic)state.wake();
    state.clearPaws();
    model.clearInput();
    session=new PlaySession(type,automatic);
    if(isChase(type)){
      nextChase=type==='mouse'?'butterfly':'mouse';
      if(automatic)chasesBeforeKnit=Math.max(0,chasesBeforeKnit-1);
    }else if(type==='knit'){
      session.garment=garment;
      knitRevision=wardrobe.revision;
      chasesBeforeKnit=1+Math.floor(Math.random()*2);
    }
    pose=playMotion(api.getWokContext(),session,reduce.matches);
    api.setPlayPose(pose);
    stage.dataset.play=type;
    prompt.hidden=!session.care;
    lastProgress=-1;lastMask=performance.now();rewarded=false;
    updatePrompt();
    layoutChanged();
    return true;
  }
  function stop(){
    if(!session)return;
    if(pointer!==null&&canvas.hasPointerCapture(pointer))canvas.releasePointerCapture(pointer);
    pointer=null;
    canvas.style.cursor='';
    prompt.hidden=true;
    delete stage.dataset.play;
    api.setPlayPose(null);
    pose.dispose();pose=null;session=null;
    due=performance.now()+73000+Math.random()*62000;
    layoutChanged();
  }
  function tick(now){
    if(!bubble.hidden&&(wardrobe.tryingOn||knitRevision!==wardrobe.revision||state.sleeping||state.edgePeek)){
      hideBubble();
    }
    if(!session){
      if(enabled&&!reduce.matches&&idleReady(state,now,due)&&!wardrobe.tryingOn){
        start(!chasesBeforeKnit&&canKnit()?'knit':nextChase,true);
      }
      return;
    }
    if(session.expired||state.sleeping||state.dragging||state.edgePeek||model.isSleeping()||
       model.isHandoverActive()||session.automatic&&(state.standbyMode||state.focusMode||reduce.matches)||
       session.type==='knit'&&(wardrobe.tryingOn||knitRevision!==wardrobe.revision||
         (!rewarded&&!wardrobe.available(session.garment,allowHat())))){
      stop();return;
    }
    updatePrompt();
    if(session.type==='knit'&&session.finished&&!rewarded){
      rewarded=true;
      finishKnit();
    }
    if(session.care&&session.finished&&!rewarded){
      rewarded=true;
      state.sound.playPurr();
      const [x,y]=model.headTop()||[210,92];
      if(!reduce.matches)state.effects.spawnHeartBubbles(x,y);
    }
    // Sample the changing silhouette, never a solid rectangle over the desktop.
    if(now-lastMask>(state.prefs.powerSave?220:132)){
      lastMask=now;refreshMask();
    }
  }
  function down(event,point){
    if(!session)return false;
    if(!session.care){stop();return false;}
    if(session.start(point)){
      canvas.setPointerCapture(event.pointerId);
      pointer=event.pointerId;
      canvas.style.cursor='grabbing';
      state.wake();
    }
    return true;
  }
  function move(event,point){
    if(!session?.care)return false;
    if(event.pointerId===pointer)session.move(point);
    else canvas.style.cursor='grab';
    return true;
  }
  function up(event,clicked){
    if(pointer!==event.pointerId)return false;
    session?.release(clicked);
    pointer=null;canvas.style.cursor='grab';
    return true;
  }
  function input(mouse){
    if(!session)return false;
    if(session.care)return true;
    if(mouse&&session.type!=='knit')return true;
    stop();
    return false;
  }
  function destroy(){
    window.removeEventListener('storage',storage);
    clearTimeout(bubbleTimer);
    stop();
  }
  prompt.querySelector('button').onclick=stop;
  return {
    start,stop,tick,down,move,up,input,destroy,
    get active(){return Boolean(session);},
    get drinking(){return session?.type==='drink';},
    get care(){return Boolean(session?.care);},
    get bounds(){
      if(!session)return null;
      if(session.type==='knit'||session.type==='drink')return {left:106,top:48,right:311,bottom:295};
      return {left:session.care?104:76,top:58,right:session.care?316:344,bottom:session.care?299:272};
    }
  };
}
