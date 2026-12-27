import {Tracker} from './tracker.js';
import {drawPlaymate,kittenLook} from './ink.js';
const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:true});
const tracker=new Tracker(matchMedia('(prefers-reduced-motion:reduce)').matches);
let prefs={},look=kittenLook(prefs),last=0,lastMotion=0,scale=1;
function setup(p){
  if(p.reusePaint && p.customCat)p.customCat.paintLayers=prefs.customCat?.paintLayers;
  prefs=p;look=kittenLook(prefs);resize();
}
function resize(){
  scale=Math.min(devicePixelRatio||1,2);
  const w=Math.round(innerWidth*scale),h=Math.round(innerHeight*scale);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
}
function sample(packet){lastMotion=performance.now();tracker.sample(packet)}
function frame(t){
  const dt=t-last,active=t-lastMotion<1150;
  if(dt>=(prefs.powerSave?32:active?10:32)){
    if(t-last>1550)tracker.reset();
    last=t;
    const state=tracker.advance(dt/1000,prefs);
    ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,innerWidth,innerHeight);
    if(canvas.dataset.action!==state.name)canvas.dataset.action=state.name;
    const cx=innerWidth/2,cy=innerHeight/2,b=state.ball;
    drawPlaymate(ctx,cx+state.x,cy+state.y,state.size,state,look,b&&{...b,x:cx+b.x,y:cy+b.y});
  }
  requestAnimationFrame(frame);
}
const tauri=window.__TAURI__;
async function open(){
  const events=tauri.webviewWindow?.getCurrentWebviewWindow?.()||tauri.event;
  await Promise.all([events.listen('cursor:prefs',e=>setup(e.payload)),
    events.listen('cursor:motion',e=>sample(e.payload))]);
  await tauri.core.invoke('cursor_kitten_ready');
}
addEventListener('resize',resize);
resize();if(tauri)open().catch(()=>{});requestAnimationFrame(frame);
