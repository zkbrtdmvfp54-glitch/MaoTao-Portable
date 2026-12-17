import { clamp, disposeTree, group } from '../fishing/fishing/shapes.js';
import { food } from './food.js';
import { drink } from './cafe.js';
import { Round } from './round.js';

// The turntable and the offline atlas render the exact serving meshes.
export function serving(parent,mat,recipe,mode){
  const item=group(parent);
  if(mode==='coffee'){
    const {water,foam,art}=drink(item,mat,recipe);
    water.position.y=.561;
    foam.position.y=.565;
    art.position.y=.573;
  }else{
    const order=new Round(mode,recipe);
    order.phase=3;
    food(item,mat,recipe)(order,0);
  }
  return item;
}

// One spare WebGL context per shop, created only for a collected item.
// A still product costs no render frames when nobody is moving it.
export function turntable(mode){
  const T=window.THREE;
  const scene=new T.Scene(),mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const camera=new T.OrthographicCamera(-1,1,1,-1,.05,16);
  const coffee=mode==='coffee',focus=coffee?.363:.164;
  const canvas=document.createElement('canvas');
  canvas.className='turntable';canvas.tabIndex=0;
  const defaults=()=>{yaw=-.2;pitch=coffee?.82:.764;};
  let renderer,item,drag,yaw,pitch,raf;
  function draw(){
    raf=0;
    if(!item||!canvas.clientWidth||!canvas.clientHeight)return;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
    renderer.setSize(w,h,false);
    const half=(coffee?.788:1.007)*Math.max(1,h/w);
    camera.left=-half*w/h;camera.right=-camera.left;
    camera.bottom=-half;camera.top=half;camera.updateProjectionMatrix();
    camera.position.set(0,focus+6*Math.sin(pitch),6*Math.cos(pitch));
    camera.lookAt(0,focus,0);
    item.rotation.y=yaw;
    renderer.render(scene,camera);
  }
  function paint(){if(!raf)raf=requestAnimationFrame(draw);}
  const resize=new ResizeObserver(paint);
  function turn(dx,dy){
    yaw+=dx;pitch=clamp(pitch+dy,.088,Math.PI*.497);paint();
  }
  canvas.onpointerdown=e=>{
    if(e.button||drag)return;
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};
  };
  canvas.onpointermove=e=>{
    if(!drag||e.pointerId!==drag.id)return;
    turn((e.clientX-drag.x)*.022,(e.clientY-drag.y)*.013);
    drag.x=e.clientX;drag.y=e.clientY;
  };
  canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>{
    if(e.pointerId===drag?.id)drag=null;
  };
  canvas.ondblclick=()=>{defaults();paint();};
  canvas.onkeydown=e=>{
    const steps={ArrowLeft:[-.27,0],ArrowRight:[.27,0],ArrowUp:[0,.19],ArrowDown:[0,-.19]};
    if(e.key==='Home')canvas.ondblclick();
    else if(steps[e.key])turn(...steps[e.key]);
    else return;
    e.preventDefault();e.stopPropagation();
  };
  function close(){
    drag=null;resize.disconnect();cancelAnimationFrame(raf);raf=0;
    if(item)disposeTree(item);
    item=null;canvas.remove();renderer?.renderLists.dispose();
  }
  function show(host,recipe){
    close();
    renderer??=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
    item=serving(scene,mat,recipe,mode);
    defaults();
    canvas.setAttribute('aria-label',recipe.name+' 3D 预览，拖动或用方向键旋转，双击复位');
    host.append(canvas);resize.observe(canvas);draw();
  }
  function dispose(){close();renderer?.dispose();mat.dispose();}
  return {show,close,dispose};
}
