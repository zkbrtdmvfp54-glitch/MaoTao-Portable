import {watchPlayer} from './resource-key.js';
watchPlayer();
import { decorate } from './desk-ui.js';
import { createHitMask } from './fishing/hit-mask.js';
import { readResidents,FISHING_KEY } from './fishing/residents.js';
import { sceneControls } from './scene-controls.js';

const $=id=>document.getElementById(id);
const api=window.maotao,host=$('view');
const mask=createHitMask(api,wake);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const pointer={x:0,y:0},tank={};
let preview=false,stage,renderer,pixel,grab,tipTimer,last=0,activeUntil=0,spinning=false,done=false,raf;
decorate();
function wake(){
  activeUntil=performance.now()+2800;
  if(document.body.classList.contains('quiet')){
    document.body.classList.remove('quiet');
    mask.invalidate();
  }
}
function tip(message){
  clearTimeout(tipTimer);
  $('tip').hidden=false;
  $('tip').textContent=message;
  tipTimer=setTimeout(()=>{$('tip').hidden=true;},2300);
}
function refresh(){
  let raw;
  try{raw=localStorage.getItem(FISHING_KEY);}catch{}
  Object.assign(tank,readResidents(raw,preview,tank.aquarium));
  $('title').textContent=tank.demo?(preview?'远洋预览':'初始展示'):'我的鱼缸 · '+tank.aquarium.length;
  $('sample').textContent=preview?'我的鱼缸':'远洋预览';
  $('sample').setAttribute('aria-pressed',String(preview));
  $('feed').disabled=!tank.aquarium.length;
  if(!tank.aquarium.length)tip('点「布展」把鱼篓里的鱼放进来');
  mask.invalidate();
}
function close(){api?.closeFishing?api.closeFishing():window.close();}
const controls=sceneControls(api,mask,{
  readSize:()=>Math.max(60,Math.min(160,Math.round(innerWidth*100/536))),
  writeSize(n,actual=n){$('scale').value=n;$('size').textContent=actual+'%';},
  close,onWake:wake
});
function size(){
  if(!renderer)return;
  renderer.setPixelRatio(Math.min(2,Math.max(1.25,devicePixelRatio||1)));
  renderer.setSize(innerWidth,innerHeight,false);
  mask.invalidate();
}
function feed(){
  if(!tank.aquarium.length)return;
  if(stage)stage.feed();
  else pixel?.spawnFood(320,53);
}
$('feed').onclick=feed;
$('turn').onclick=()=>{
  spinning=!spinning;
  $('turn').setAttribute('aria-pressed',String(spinning));
  if(!spinning)stage?.reset();
};
$('sample').onclick=()=>{preview=!preview;refresh();if(preview)tip('远洋预览 · 不计入图鉴或鱼篓');};
$('manage').onclick=()=>{
  localStorage.setItem('maotao.showTank',String(Date.now()));
  api?.openFishing?.();
};
addEventListener('storage',e=>{if(e.key===FISHING_KEY||e.key===null)refresh();});
addEventListener('resize',size);
addEventListener('keydown',e=>{
  wake();
  if(e.key==='Escape')close();
  if(e.key===' '&&e.target===host){e.preventDefault();feed();}
});
addEventListener('pointermove',e=>{
  wake();
  pointer.x=e.clientX/innerWidth*2-1;
  pointer.y=e.clientY/innerHeight*2-1;
  if(!grab||grab.id!==e.pointerId)return;
  const dx=e.clientX-grab.x;
  if(grab.turn) {
    stage?.rotate(dx*.009);
    grab.x=e.clientX;
    mask.invalidate();
  } else if(Math.hypot(dx,e.clientY-grab.y)>5) {
    grab=null;
    controls.move();
  }
});
host.onpointerdown=e=>{
  if(e.button!==0||grab)return;
  grab={id:e.pointerId,x:e.clientX,y:e.clientY,turn:e.shiftKey};
  host.setPointerCapture(e.pointerId);
};
host.onpointerup=e=>{
  if(!grab||grab.id!==e.pointerId)return;
  const tap=!grab.turn;
  grab=null;
  if(!tap)return;
  let fish;
  if(stage)fish=stage.tap(e.clientX/innerWidth*2-1,e.clientY/innerHeight*2-1);
  else if(pixel){
    const rect=pixel.canvas.getBoundingClientRect();
    const x=640*(e.clientX-rect.x)/rect.width,y=360*(e.clientY-rect.y)/rect.height;
    fish=pixel.pickAquariumFish(x,y)?.fish;
    if(!fish)pixel.spawnFood(x,y);
  }
  if(fish)tip(fish.name+(fish.weightKg?' · '+fish.weightKg.toFixed(2)+' kg':''));
};
host.ondblclick=()=>{
  spinning=false;
  $('turn').setAttribute('aria-pressed','false');
  stage?.reset();mask.invalidate();
};
host.onlostpointercapture=host.onpointercancel=()=>{grab=null;};

function animate(now) {
  if(document.hidden||done)return;
  raf=requestAnimationFrame(animate);
  const awake=now<activeUntil||controls.held||grab;
  const wait=awake?1000/45:reduced.matches?125:1000/24;
  if(now-last<wait-.45)return;
  const dt=Math.min(.135,(now-last)/1000);
  last=now;
  if(!awake&&!document.querySelector('button:focus-visible,input:focus-visible')&&!document.body.classList.contains('quiet')){
    document.body.classList.add('quiet');
    mask.invalidate();
  }
  if(stage) {
    if(spinning)stage.rotate(Math.cos(now*.00058)*.51*dt);
    const moving=stage.render(renderer,dt,{center:.5,height:1,space:1},pointer,reduced.matches);
    mask.send(renderer.domElement,now,moving||spinning);
  } else if(pixel) {
    pixel.update(dt);pixel.render();
    mask.send(pixel.canvas,now);
  }
}
async function fallback(){
  if(pixel||done)return;
  stage?.dispose();stage=null;
  renderer?.dispose();renderer=null;
  const {StudioPixelRenderer}=await import('./fishing/aquarium.js');
  const canvas=document.createElement('canvas');
  canvas.width=640;canvas.height=360;
  host.replaceChildren(canvas);
  host.classList.add('flat');
  pixel=new StudioPixelRenderer(canvas,tank);
  pixel.viewMode='aquarium';
  $('turn').hidden=true;
  mask.invalidate();
}
async function start(){
  refresh();
  try {
    const {createExhibit}=await import('./fishing/exhibit.js');
    renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
    size();
    host.append(renderer.domElement);
    stage=createExhibit(tank);
    renderer.domElement.addEventListener('webglcontextlost',fallback,{once:true});
  }catch{await fallback();}
  wake();
  raf=requestAnimationFrame(animate);
}
document.addEventListener('visibilitychange',()=>{
  cancelAnimationFrame(raf);
  if(!document.hidden){refresh();wake();raf=requestAnimationFrame(animate);}
});
window.addEventListener('pagehide',()=>{
  done=true;cancelAnimationFrame(raf);stage?.dispose();renderer?.dispose();
});
start();
