import { sceneReminders } from './skills/reminders.js';

// Pointer capture keeps the same surface active when a stroke or a slider
// crosses transparent pixels. The host still forwards all untouched pixels.
export function sceneControls(api,mask,{readSize,writeSize,close,onWake=()=>{}}) {
  sceneReminders();
  let request,active=false,grab=null,moving=false,n=readSize();
  const clamp=x=>Math.max(60,Math.min(160,Math.round(x)));
  async function resize(x) {
    request=clamp(x);
    n=request;
    writeSize(n);
    if(active)return;
    active=true;
    try {
      while(request!=null){
        const current=request;
        request=null;
        const actual=await api?.resizeFishing?.(current);
        if(request==null)writeSize(current,actual??current);
        mask.invalidate();
      }
    } catch {
      n=readSize();
      writeSize(n);
    } finally {active=false;}
  }
  function hold(event) {
    if(event.button!==0||grab!=null)return;
    grab=event.pointerId;
    api?.fishingHold?.(true);
    onWake();
  }
  function release(event) {
    if(grab==null||event?.pointerId!=null&&event.pointerId!==grab)return;
    if(moving)api?.endDragFishing?.();
    moving=false;
    grab=null;
    api?.fishingHold?.(false);
    onWake();
  }
  function move() {
    if(moving||grab==null)return;
    if(api?.endDragFishing)moving=true;
    else release();
    api?.dragFishing?.();
  }
  window.addEventListener('pointerdown',hold,true);
  for(const type of ['pointerup','pointercancel','blur','pagehide'])window.addEventListener(type,release,true);
  window.addEventListener('contextmenu',e=>{e.preventDefault();api?.openMenu?.();});
  window.addEventListener('wheel',e=>{
    if(!e.ctrlKey)return;
    e.preventDefault();resize(n+Math.sign(-e.deltaY)*5);
  },{passive:false});
  document.getElementById('close').onclick=close;
  const handle=document.getElementById('move');
  if(handle)handle.onpointerdown=e=>{
    if(e.button!==0)return;
    if(api?.endDragFishing)handle.setPointerCapture(e.pointerId);
    move();
  };
  const input=document.getElementById('scale');
  input.oninput=()=>resize(input.valueAsNumber);
  document.getElementById('minus').onclick=()=>resize(n-10);
  document.getElementById('plus').onclick=()=>resize(n+10);
  writeSize(n);
  return {resize,move,get held(){return grab!=null;},get percent(){return n;}};
}
