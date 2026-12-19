import {CannonSession} from './Cannon.js';
import {cannonMotion} from './CannonModel.js';
import {cannonCanvas} from './PawBurst.js';
import {cannonSound} from './cannon-sound.js';
import {duration} from './FireworkPatterns.js';
import {paintVillage} from './village.js';

const $=id=>document.getElementById(id);
const bridge=window.frameElement?.maotaoFishing;
const aim=$('aim'),fire=$('fire'),sound=$('sound'),model=$('model');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let context,muted=true,running=false,requested=!bridge,api,rig,pose,animation,last;
let x,y,scale,width,height,pointer=null,waiting=false;
const clips=new Map();
const audio={
  playCannon(kind){
    if(muted||!running||context?.state!=='running')return;
    if(!clips.has(kind)){
      const pcm=cannonSound(kind,context.sampleRate);
      const buffer=context.createBuffer(1,pcm.length,context.sampleRate);
      buffer.copyToChannel(pcm,0);
      clips.set(kind,buffer);
    }
    const source=context.createBufferSource();
    source.buffer=clips.get(kind);
    source.connect(context.destination);
    source.start();
  }
};
// There is deliberately no OS bridge in a web preview. Only sky coordinates
// enter this session, including when the page is opened outside the dialog.
const session = new CannonSession(null,reduced,audio);
const bursts=[cannonCanvas($('effects')),cannonCanvas($('effects'))];
let layer=0,afterglow=null;
function point(localX,localY){
  return {x:(localX-x)/scale,y:(localY-y)/scale};
}
function layout(){
  width=innerWidth;height=innerHeight;
  if(!width||!height)return;
  const ground=height-(height<=400?52:84);
  scale=Math.min(width*1.05/420,ground*.65/340);
  x=(width-420*scale)/2;y=ground-315*scale;
  Object.assign(model.style,{left:x+'px',top:y+'px',width:420*scale+'px',height:340*scale+'px'});
  session.space={left:-x/scale,top:-y/scale,right:(width-x)/scale,bottom:(height-y)/scale,desktop:true};
  // An old flight's end can be far outside the sky after a rotation.
  if(session.shot)session.shot.end=session.inside(session.shot.end,20);
  if(session.demo)session.sight=session.freeTarget();
  paintVillage($('village'),width,height,ground,scale);
}
session.freeTarget=()=>{
  const spread=Math.min(width*.29,height*.395);
  const side=session.serial%2?-1:1;
  return point(width*.5+side*spread*(.76+Math.random()*.22),
    Math.min(height*.273,width*.53)+Math.random()*height*.055);
};
function paint(){
  const {age,shot,drag,sight}=session;
  if(afterglow){
    if(age-afterglow.impact>duration(reduced,afterglow.show)){
      afterglow=null;
      bursts[1-layer].hide();
    }else bursts[1-layer].paint({x,y,scale,frame:{age,shot:afterglow,reduced}});
  }
  bursts[layer].paint({x,y,scale,frame:{age,shot,aim:drag?sight:null,reduced}});
  if(waiting&&(!shot||shot.applied)){
    waiting=false;
    if(ready())session.fire();
  }
}
function flatFrame(t){
  if(!running)return;
  session.step((t-last)/1000);
  last=t;
  paint();
  animation=requestAnimationFrame(flatFrame);
}
function prepare(){
  layout();
  try{
    api=window.createCat?.(model,{
      coat:'silvertabby',eyeHighlight:'sparkle',accessory:'none',neckAccessory:'none',
      showKeyboard:false,showMug:false,showMouse:false,gamepadMode:'off',
      previewOnly:true,previewPaused:true,manualPreviewView:true,idleFpsThrottle:false,
      activeDiorama:()=>Boolean(session.shot||session.drag||afterglow),
      renderDiorama(renderer){
        renderer.render(rig.scene,rig.camera);
        paint();
      }
    });
    if(api){
      rig=api.getCatContext();
      // Offset the projection itself so the cat, barrel and launch point
      // stay aligned through recoil, including the highest tip of each ear.
      rig.camera.zoom=.9;
      rig.camera.setViewOffset(420,340,0,-48,420,340);
      pose=cannonMotion(rig,session);
      api.setPlayPose(pose);
    }
  }catch(err){
    console.warn('果冻爪炮已切换插画预览',err);
    api?.dispose?.();
    api=null;
  }
  if(!api){
    const picture=new Image();
    picture.src='../../skills-art/cannon.webp';
    picture.alt='';
    model.replaceChildren(picture);
    session.muzzle={x:302,y:201};
  }
}
function cancel(){
  pointer=null;
  session.release(false);
}
function visible(){
  const on=requested&&!document.hidden;
  if(on===running)return;
  running=on;
  if(on){
    layout();
    if(!muted)context?.resume().catch(()=>{});
    if(!api){
      last=performance.now();
      animation=requestAnimationFrame(flatFrame);
    }
  }else{
    waiting=false;
    cancel();
    context?.suspend().catch(()=>{});
    cancelAnimationFrame(animation);
  }
  api?.setPreviewPaused(!on);
}
// Let the sparks finish falling while the cat aims its next shot.
function ready(){
  if(!running||pointer!==null)return false;
  if(session.shot?.applied){
    afterglow=session.shot;
    layer=1-layer;
    bursts[layer].hide();
    session.shot=null;
  }
  return !session.shot||session.shot.demo;
}
function pulse(){
  if(!running||pointer!==null)return;
  if(ready())session.fire();
  else waiting=true;
}
aim.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary||!ready())return;
  if(!session.begin(point(e.clientX,e.clientY)))return;
  pointer=e.pointerId;
  aim.setPointerCapture(pointer);
});
aim.addEventListener('pointermove',e=>{
  if(e.pointerId===pointer)session.move(point(e.clientX,e.clientY));
});
aim.addEventListener('pointerup',e=>{
  if(e.pointerId!==pointer)return;
  pointer=null;
  const inside=e.clientX>=0&&e.clientX<=width&&e.clientY>=0&&e.clientY<=height;
  if(!inside){cancel();return;}
  session.move(point(e.clientX,e.clientY));
  if(session.drag)session.release(true);
  else{
    session.release(false);
    session.fire(session.inside(point(e.clientX,e.clientY),13));
  }
});
aim.addEventListener('lostpointercapture',e=>{if(pointer===e.pointerId)cancel()});
fire.onclick=pulse;
sound.hidden=!window.AudioContext;
sound.onclick=async()=>{
  try{
    context??=new AudioContext();
    if(muted)await context.resume();
    else await context.suspend();
    muted=!muted;
    sound.setAttribute('aria-pressed',String(!muted));
    sound.title=muted?'开启音效':'关闭音效';
  }catch{sound.disabled=true;sound.title='浏览器不支持音效';}
};
window.addEventListener('keydown',e=>{
  if(e.key==='Escape'){bridge?.leave();return;}
  if(e.isComposing||e.altKey||e.ctrlKey||e.metaKey||e.target.closest('button'))return;
  if(e.code==='Space'||e.key==='Enter'){
    e.preventDefault();
    if(!e.repeat)pulse();
  }
});
window.addEventListener('resize',()=>{if(running)layout()});
window.addEventListener('blur',cancel);
for(const event of ['dragover','drop'])window.addEventListener(event,e=>e.preventDefault());
document.addEventListener('visibilitychange',visible);
try{
  prepare();
  if(bridge)bridge.connect({setVisible(on){requested=on;visible()},pulse});
  else visible();
}catch(err){
  console.error(err);
  bridge?.error();
}
