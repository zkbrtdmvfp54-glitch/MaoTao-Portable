import {cannonCanvas} from './PawBurst.js';
import {localStage} from './Cannon.js';

const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));

// Ship only the geometry used by the desktop overlay.
function visual(shot){
  const {seq,start,end,launch,impact,bend,show,zoom}=shot;
  return {seq,start,end,launch,impact,bend,show,zoom};
}

export function cannonView(stage,screen,session,onClose){
  const strip=document.getElementById('cannon-strip');
  const [fire,play,close]=strip.querySelectorAll('button');
  const status=strip.querySelector('output');
  const local=cannonCanvas(stage);
  // Opening the skill does not itself enable desktop clicks or fire the preview.
  session.demo=false;
  let waiting=null;
  function pointShot(raw){
    const point=session.space.fromScreen?.(raw);
    if(!point)return;
    // The hit mask can lag a frame when the pet is resized. Never fire at
    // the controls, including a press that is about to switch the mode off.
    const box=stage.getBoundingClientRect(),bar=strip.getBoundingClientRect();
    const x=box.left+point.x*box.width/420,y=box.top+point.y*box.height/340;
    if(x>=bar.left-1&&x<=bar.right+1&&y>=bar.top-1&&y<=bar.bottom+1)return;
    session.fireAt(point);
  }
  const clicks=Promise.resolve(session.api?.onCannonPoint?.(({token,point})=>{
    if(session.closed||token!==session.token||!session.fireworks||session.switching)return;
    if(session.space.desktop)pointShot(point);
    else waiting={point,until:performance.now()+1000};
  })).catch(()=>{});
  fire.onclick=async()=>{
    waiting=null;
    await session.toggleFireworks();
    if(!session.closed)update();
  };
  play.onclick=async()=>{
    waiting=null;
    const opened=await session.playBubbles();
    if(!session.closed){
      if(opened)onClose();
      else update();
    }
  };
  close.onclick=onClose;
  strip.hidden=false;
  let idle=false;
  function update(){
    const {shot,drag,age,reduced,trails,fireworks}=session;
    const active=Boolean(drag||shot||trails.length);
    const frame={age,reduced,quiet:!active&&idle,aim:drag?session.sight:null};
    if(shot)frame.shot=visual(shot);
    if(trails.length)frame.trails=trails.map(visual);
    idle=!active;
    const desktop=screen?.cannon?.(frame);
    if(desktop)local.hide();
    else if(!frame.quiet)local.paint({scale:stage.clientWidth/420,frame});
    const space=session.space=desktop||localStage;
    if(waiting&&space.desktop){
      if(performance.now()<waiting.until)pointShot(waiting.point);
      waiting=null;
    }
    const pad=100;
    const x=clamp(210,Math.max(pad,space.left+pad),Math.min(420-pad,space.right-pad));
    const y=space.bottom<318&&space.top<=2?6:clamp(space.bottom-60,Math.max(4,space.top+4),269);
    strip.style.left=x/4.2+'%';
    strip.style.top=y/3.4+'%';
    const label=session.label;
    if(label!==status.textContent)status.textContent=label;
    const locked=!!(session.busy||session.switching||session.start);
    if(fire.getAttribute('aria-pressed')!==String(fireworks)){
      fire.setAttribute('aria-pressed',String(fireworks));
      fire.title=fireworks?'关闭桌面烟花点射':'开启后，在桌面点击左键放烟花';
    }
    if(fire.disabled!==locked)fire.disabled=locked;
    if(play.disabled!==locked)play.disabled=locked;
  }
  function destroy(){
    session.close();
    clicks.then(off=>off?.());
    strip.hidden=true;
    fire.onclick=play.onclick=close.onclick=null;
    local.destroy();
    screen?.cannon?.(null);
  }
  return {update,destroy};
}
