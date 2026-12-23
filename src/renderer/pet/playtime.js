import {activities,PlaySession,idleReady,isChase} from './PlaySession.js';
import {WandSession,wandMotion} from './Wand.js';
import {wandView} from './Feather.js';
import {CannonSession} from './Cannon.js';
import {cannonMotion} from './CannonModel.js';
import {cannonView} from './CannonView.js';
import {playMotion} from './PlayMotion.js';

// Owned only by the live pet. The wardrobe, fishery, kitchen and preview
// renderers never start idle scenes or listen for desktop pointer input.
export function createPlaytime(state,canvas,layoutChanged,refreshMask,wardrobe,applyOutfit,screen) {
  const model=state.model,api=model?.api;
  if(!api?.setPlayPose)return null;
  const stage=model.host;
  const prompt=document.getElementById('play-prompt');
  const bubble=document.getElementById('knit-bubble');
  const hint=prompt.querySelector('span'),fill=prompt.querySelector('i');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let session=null,pose=null,pointer=null,enabled=true,wandUI=null,cannonUI=null;
  function aim(point,tap=false){
    if(cannonUI&&(pointer!==null||session.fireworks))session.move(point);
    if(wandUI){
      const local=session.path.local(point);
      const top=session.hudY??261;
      if(local.y>=top-2 && local.y<=top+56 && Math.abs(local.x-(session.hudX??session.chest.x))<98 && !session.path.goal){
        // Reaching for the close button must never trigger a new pounce.
        session.engaged=session.eager=false;
        session.charge=0;
        return;
      }
      session.move(point,tap);
    }
  }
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
    if(cannonUI){cannonUI.update();return}
    if(wandUI){if(!session.path.returning)wandUI.update(session);return}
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
    const wand=type==='wand',cannon=type==='cannon';
    if(cannon&&cannonUI){stop();return true}
    if(wand && wandUI){returnHome();return true}
    if(!wand && !cannon && !activities.includes(type))return false;
    const garment=type==='knit'?wardrobe.plan(allowHat()):null;
    if(type==='knit'&&!garment)return false;
    if(state.dragging||state.edgePeek)return true;
    if(session)stop();
    hideBubble();
    if(!automatic)state.wake();
    state.clearPaws();
    model.clearInput();
    session=cannon?new CannonSession(window.maotao,reduce.matches,state.sound):
      wand?new WandSession(reduce.matches,window.maotao):new PlaySession(type,automatic);
    if(isChase(type)){
      nextChase=type==='mouse'?'butterfly':'mouse';
      if(automatic)chasesBeforeKnit=Math.max(0,chasesBeforeKnit-1);
    }else if(type==='knit'){
      session.garment=garment;
      knitRevision=wardrobe.revision;
      chasesBeforeKnit=1+Math.floor(Math.random()*2);
    }
    const rig=api.getWokContext();
    if(cannon){
      pose=cannonMotion(rig,session);
      cannonUI=cannonView(stage,screen,session,stop);
    }else if(wand){
      pose=wandMotion(rig,session);
      wandUI=wandView(stage,screen,state,returnHome);
      session.path.connect();
    }else pose=playMotion(rig,session,reduce.matches);
    api.setPlayPose(pose);
    stage.dataset.play=type;
    prompt.hidden=wand||cannon||!session.care;
    lastProgress=-1;lastMask=performance.now();rewarded=false;
    updatePrompt();
    layoutChanged();
    return true;
  }
  function returnHome(){
    if(!wandUI)return stop();
    if(session.path.returning)return;
    wandUI.destroy();
    session.returnHome();
    refreshMask();
  }
  function stop(){
    if(!session)return;
    const held=pointer;pointer=null;
    if(held!==null&&canvas.hasPointerCapture(held))canvas.releasePointerCapture(held);
    if(cannonUI){
      cannonUI.destroy();cannonUI=null;
      state.lastActivity=performance.now();
    }
    canvas.style.cursor='';
    prompt.hidden=true;
    if(wandUI){
      if(!session.path.returning)wandUI.destroy();wandUI=null;
      state.lastActivity=performance.now();
    }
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
    if(wandUI && !session.path.returning && session.age-session.lastMove>=45)returnHome();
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
    if(wandUI){
      aim(point,true);
      state.wake();
      return true;
    }
    if(!session.care){stop();return false;}
    if(cannonUI&&session.fireworks){
      session.fireAt(point);
      state.wake();
      return true;
    }
    if(pointer!==null)return true;
    if(cannonUI?session.begin(point):session.start(point)){
      canvas.setPointerCapture(event.pointerId);
      pointer=event.pointerId;
      canvas.style.cursor='grabbing';
      state.wake();
    }
    return true;
  }
  function move(event,point){
    if(!session?.care)return false;
    if(wandUI){aim(point);return true;}
    if(cannonUI&&session.fireworks){session.move(point);canvas.style.cursor='crosshair';return true;}
    if(event.pointerId===pointer)session.move(point);
    else canvas.style.cursor='grab';
    return true;
  }
  function up(event,clicked){
    if(pointer!==event.pointerId)return false;
    session?.release(clicked&&(!cannonUI||session.drag));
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
    start,stop,returnHome,tick,down,move,up,input,destroy,aim,
    get wand(){return Boolean(wandUI);},
    get tool(){return Boolean(wandUI||cannonUI);},
    get active(){return Boolean(session);},
    get drinking(){return session?.type==='drink';},
    get care(){return Boolean(session?.care);},
    get bounds(){
      if(!session)return null;
      if(wandUI||cannonUI)return {left:4,top:3,right:416,bottom:337};
      if(session.type==='knit'||session.type==='drink')return {left:106,top:48,right:311,bottom:295};
      return {left:session.care?104:76,top:58,right:session.care?316:344,bottom:session.care?299:272};
    }
  };
}
