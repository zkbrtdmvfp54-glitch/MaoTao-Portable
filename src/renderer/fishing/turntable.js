import { clamp, disposeTree, group, point } from './shapes.js';
import { createRod } from './rod-model.js';
import { catchModel } from './catch.js';
import { SPECIES_IDS } from '../fishing-catalog.js';
import { fishMaterial } from './porcelain.js';

const T=window.THREE;
export function thumbnail(node,fish) {
  const i=SPECIES_IDS.indexOf(fish.speciesId);
  node.style.backgroundImage=`url("wardrobe-assets/fishing-${fish.variant||'normal'}.webp")`;
  const rows=Math.ceil(SPECIES_IDS.length/14);
  node.style.backgroundSize=`1400% ${rows*100}%`;
  node.style.backgroundPosition=`${(i%14)*100/13}% ${Math.floor(i/14)*100/(rows-1)}%`;
}

// Both the asset baker and the live turntable use this stage. Nothing here
// can change wardrobe, inventory or ownership while previewing a model.
export function productStage() {
  const scene=new T.Scene(), pivot=group(scene);
  const camera=new T.OrthographicCamera(-1,1,1,-1,.04,32);
  camera.position.z=6;
  const material=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true});
  const skin=fishMaterial();
  let model,rod,centered,fit;
  function clear() {
    if(centered)disposeTree(centered);
    model=centered=null;
  }
  function set(item) {
    clear();
    rod=!item.speciesId;
    centered=group(pivot);
    const mount=group(centered);
    model=rod?createRod(mount,material,item.id):catchModel(mount,skin,item);
    if (rod) mount.rotation.set(.014,-.235,.174);
    else {
      mount.rotation.x=model.userData.bank||.06;
      model.userData.swim(.23);
    }
    const box=new T.Box3().setFromObject(mount);
    fit=box.getSize(point());
    centered.position.copy(box.getCenter(point())).multiplyScalar(-1);
  }
  function render(renderer,width,height,t,yaw=0,pitch=0,zoom=1) {
    if(!model || !width || !height)return;
    const ratio=width/height;
    const span=rod?Math.max(1.84,2.83/ratio):Math.max(.79,fit.y*1.22,Math.max(fit.x,fit.z)*1.14/ratio,fit.z*.96);
    camera.top=span/2;
    camera.bottom=-camera.top;
    camera.right=ratio*camera.top;
    camera.left=-camera.right;
    camera.zoom=zoom;
    camera.updateProjectionMatrix();
    pivot.rotation.set(pitch,yaw,0,'YXZ');
    if(rod)model.userData.tick(t);
    else model.userData.swim(t);
    renderer.render(scene,camera);
  }
  return {set,render,clear,dispose(){clear();skin.dispose();material.dispose();}};
}

export function createViewer(host,spin,home) {
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let stage,renderer,drag,signature='',frame=0,last=0,stamp=0,turn=false,visible=true;
  let yaw=0,pitch=0,zoom=1;
  function stop() {cancelAnimationFrame(frame);frame=0;}
  function setTurn(flag) {
    turn=flag;
    spin?.setAttribute('aria-pressed',String(flag));
    requestDraw();
  }
  function reset() {
    if (!signature) return;
    yaw=pitch=0;zoom=1;
    setTurn(false);
  }
  function draw(now) {
    frame=0;
    if (!renderer||!signature||!visible||document.hidden)return;
    const width=host.clientWidth,height=host.clientHeight;
    if (!width||!height)return;
    if (drag || now-last>=31 || reduced.matches) {
      const dt=Math.min(.066,Math.max(0,(now-last)*.001));
      last=now;
      if(turn && !drag)yaw+=dt*.68;
      if(!reduced.matches)stamp+=dt;
      const ratio=Math.min(2,devicePixelRatio||1);
      if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);
      if (renderer.domElement.width!==Math.floor(width*ratio)||renderer.domElement.height!==Math.floor(height*ratio))
        renderer.setSize(width,height,false);
      stage.render(renderer,width,height,stamp,yaw,pitch,zoom);
    }
    if(turn||!reduced.matches)requestDraw();
  }
  function requestDraw(){
    if (signature && !frame && renderer && visible && !document.hidden)frame=requestAnimationFrame(draw);
  }
  function open(item) {
    const id=item.speciesId?item.speciesId+':'+item.variant:'rod:'+item.id;
    if(signature===id){requestDraw();return;}
    signature=id;
    if(!renderer) {
      try {
        renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
        stage=productStage();
        renderer.domElement.style.cssText='display:block;width:100%;height:100%';
        host.replaceChildren(renderer.domElement);
      } catch {
        if (item.speciesId)thumbnail(host,item);
        else host.style.backgroundImage=`url("wardrobe-assets/rod-${item.id}.webp")`;
        host.classList.add('flat-art');
        return;
      }
    }
    stage.set(item);
    reset();
    requestDraw();
  }
  function close() {
    stop();
    if(!signature)return;
    signature='';drag=null;turn=false;
    stage?.clear();
    spin?.setAttribute('aria-pressed','false');
  }
  const seen=new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible)requestDraw();else stop();});
  seen.observe(host);
  const size=new ResizeObserver(requestDraw);
  size.observe(host);
  document.addEventListener('visibilitychange',requestDraw);
  host.addEventListener('pointerdown',e=>{
    if(!signature||e.button!==0)return;
    setTurn(false);
    drag={x:e.clientX,y:e.clientY,id:e.pointerId};
    host.setPointerCapture(e.pointerId);
  });
  host.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    yaw+=(e.clientX-drag.x)*.017;
    pitch=clamp(pitch+(e.clientY-drag.y)*.015,-1.36,1.36);
    drag.x=e.clientX;drag.y=e.clientY;
    requestDraw();
  });
  host.addEventListener('lostpointercapture',()=>{drag=null;});
  host.addEventListener('wheel',e=>{
    if(!signature||!renderer)return;
    if(host.closest('#sheet') && !e.ctrlKey)return;
    e.preventDefault();
    zoom=clamp(zoom*Math.exp(-e.deltaY*.0014),.65,1.61);
    requestDraw();
  },{passive:false});
  host.addEventListener('dblclick',reset);
  home?.addEventListener('click',reset);
  spin?.addEventListener('click',()=>{if(signature)setTurn(!turn);});
  window.addEventListener('pagehide',()=>{
    close();size.disconnect();seen.disconnect();stage?.dispose();renderer?.dispose();
  },{once:true});
  return {open,close};
}
