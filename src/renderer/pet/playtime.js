import {activities,PlaySession,idleReady} from './PlaySession.js';
import {playMotion} from './PlayMotion.js';

// Owned only by the live pet. The wardrobe, fishery, kitchen and preview
// renderers never start idle scenes or listen for desktop pointer input.
export function createPlaytime(state,canvas,layoutChanged,refreshMask) {
  const model=state.model,api=model?.api;
  if(!api?.setPlayPose)return null;
  const stage=model.host;
  const prompt=document.getElementById('play-prompt');
  const hint=prompt.querySelector('span'),fill=prompt.querySelector('i');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let session=null,pose=null,pointer=null,enabled=true;
  let nextChase=Math.random()<.5?'mouse':'butterfly';
  let due=performance.now()+24000+Math.random()*14000;
  let lastMask=0,lastProgress=-1,rewarded=false;
  function preference(){
    try{enabled=localStorage.getItem('maotao.idlePlay')!=='off';}catch{}
    if(!enabled&&session?.automatic)stop();
  }
  preference();
  const storage=e=>{if(e.key==='maotao.idlePlay'||e.key===null)preference();};
  window.addEventListener('storage',storage);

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
    if(state.dragging||state.edgePeek)return true;
    if(session)stop();
    if(!automatic)state.wake();
    state.clearPaws();
    model.clearInput();
    session=new PlaySession(type,automatic);
    if(!session.care)nextChase=type==='mouse'?'butterfly':'mouse';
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
    if(!session){
      if(enabled&&!reduce.matches&&idleReady(state,now,due))start(nextChase,true);
      return;
    }
    if(session.expired||state.sleeping||state.dragging||state.edgePeek||model.isSleeping()||
       model.isHandoverActive()||session.automatic&&(state.standbyMode||state.focusMode||reduce.matches)){
      stop();return;
    }
    updatePrompt();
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
    if(!mouse)stop();
    return mouse;
  }
  function destroy(){
    window.removeEventListener('storage',storage);
    stop();
  }
  prompt.querySelector('button').onclick=stop;
  return {
    start,stop,tick,down,move,up,input,destroy,
    get active(){return Boolean(session);},
    get care(){return Boolean(session?.care);},
    get bounds(){
      if(!session)return null;
      return {left:session.care?104:76,top:58,right:session.care?316:344,bottom:session.care?299:272};
    }
  };
}
