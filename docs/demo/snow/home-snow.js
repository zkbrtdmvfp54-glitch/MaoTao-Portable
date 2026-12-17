import { SnowField } from './snow-field.js';
import { snowPainter } from './snow-paint.js';
import { paintSnowPlay } from './snow-play.js';
import { headProfile } from './head-profile.js';

// Keep the full-screen WebGL storm. This small foreground pass is for flakes
// that touch the cat or the control shelf, plus the desktop snowball game.
export function mountHomeSnow(api, viewport, dock) {
  const model = {api, canvas:viewport.querySelector('#pet-stage canvas')};
  const {head,camera,THREE} = api.getWokContext();
  const center = new THREE.Vector3();
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const layer = document.createElement('canvas');
  layer.className = 'home-snow';
  layer.setAttribute('aria-hidden','true');
  const ctx = layer.getContext('2d');
  const ledge = document.createElement('div');
  ledge.className = 'snow-ledge';
  ledge.title = '左右滑动滚雪球，长按拖到另一颗上堆雪人';
  const hint = viewport.querySelector('.stage-hint');
  const originalHint = hint.textContent;
  const controller = new AbortController();
  const listen = (el, name, handler) => el.addEventListener(name, handler, {signal:controller.signal});
  const field = new SnowField({reduced:motion.matches, shake:() => api.shakeSnow()});
  const painter = snowPainter(ctx, field);
  let width, height, shelf, paintedRoof, pointer = null, dirty = true;
  let last = 0, lastHead = 0, lastMessage, reachPx = 20, dpr = 0;

  function end(cancel) {
    if (pointer !== null && ledge.hasPointerCapture(pointer)) ledge.releasePointerCapture(pointer);
    pointer = null;
    field.release(performance.now(), cancel);
    field.cursor = null;
    ledge.classList.remove('holding');
  }

  function layout() {
    const box = viewport.getBoundingClientRect();
    const bar = dock.getBoundingClientRect();
    if (!box.width || !box.height || !bar.width) return;
    const w = Math.round(box.width), h = Math.round(box.height);
    const left = Math.round(bar.left-box.left), right = Math.round(bar.right-box.left);
    const top = Math.round(bar.top-box.top)+1;
    dirty = false;
    end(true);
    if (w !== width || h !== height) field.clearPlay();
    width = w;
    height = h;
    dpr = window.devicePixelRatio || 1;
    field.reduced = motion.matches;
    const count = field.reduced ? 0 : Math.min(96, Math.max(16, Math.round(width*height/21000)));
    painter.resize(w,h,count,Math.min(2,dpr,Math.sqrt(4400000/(w*h))));
    // Only the rounded top edge catches snow. The field's virtual ground
    // is beyond the canvas so no blanket is painted over the hint below.
    field.setWindows([[left-7,top,right+7,top+bar.height]],w,h+36);
    shelf = field.rows[1];
    if (!shelf) return;
    for(let i=0; i<shelf.rate.length; i++) shelf.rate[i]*=1.9;
    Object.assign(ledge.style, {left:shelf.left+'px',width:shelf.width+'px',top:shelf.top+'px'});
    lastHead = 0;
  }

  function projectHead(now) {
    if (now-lastHead < 50 && !field.releaseAt) return;
    lastHead = now;
    // Sample only the region around the moving head. The desktop's 120
    // columns then still resolve crown points on a very wide monitor.
    const box = viewport.getBoundingClientRect();
    center.setFromMatrixPosition(head.matrixWorld).project(camera);
    const span = Math.min(width,Math.max(240,height*.72));
    const x = (center.x+1)*.5*width - span*.5;
    const area = {left:box.left+x, top:box.top, width:span, height};
    const outline = api.isHandoverActive() ? [] : headProfile(model,null,area);
    // A vertical edge cannot hold snow. Keep the ear tips and crown points,
    // and seat the snow just inside the projected fur to avoid detached dots.
    field.setHead([x,.9,span,height],outline);
    // Mask only the paint. Discarding bins in the physical profile every time
    // the ears move would also discard their accumulated snow and delay shaking.
    const {surface,step} = field.head;
    paintedRoof = surface.map((y,i) => {
      if (y == null) return null;
      const left = surface[i-1] ?? Infinity, right = surface[i+1] ?? Infinity;
      const slope = Math.min(Math.abs(y-left),Math.abs(y-right));
      return slope > Math.min(5,step) && Math.min(left,right) < y ? null : y;
    });
  }

  function instructions() {
    const b = field.ball;
    const message = field.snowmen.length && !b ? '雪人堆好啦！还可以继续滚雪球'
      : field.base ? '长按一颗雪球，拖到另一颗上方松手'
      : b ? '轻点放好，再去旁边滚第二颗'
      : '沿控制条上方的积雪左右滑动，滚两颗雪球堆雪人';
    if (lastMessage !== message) {
      lastMessage = message;
      hint.textContent = message;
    }
    const ready = b && b.phase !== 'flying';
    const reach = ready ? Math.ceil(2*Math.max(b.r,field.base?.r||0)+5) : 20;
    if (reachPx !== reach) { reachPx = reach; ledge.style.height = reach+'px'; }
  }

  function tick(now) {
    if (dirty || window.devicePixelRatio !== dpr) layout();
    if (!shelf || now-last < 1000/(field.ball ? 60 : field.reduced ? 15 : 30)-1) return;
    const dt = last ? Math.min(.11,(now-last)/1000) : 1/30;
    last = now;
    projectHead(now);
    const steps = field.ball || field.fragments.length ? Math.ceil(dt/.035) : 1;
    for(let i=0;i<steps;i++)field.update(dt/steps,now-dt*1000*(1-(i+1)/steps),width,height);
    ctx.clearRect(0,0,width,height);
    const surface = field.head.surface;
    if (paintedRoof) field.head.surface = paintedRoof;
    try { painter.paint(dt,now); }
    finally { field.head.surface = surface; }
    paintSnowPlay(ctx,field,now,width,height);
    instructions();
  }

  function point(event) {
    const rect = layer.getBoundingClientRect();
    return [event.clientX-rect.left,event.clientY-rect.top];
  }
  function move(event) {
    if (pointer !== null && pointer !== event.pointerId) return;
    const [x,y] = point(event);
    field.pointer(x,y,performance.now());
  }
  listen(ledge,'pointerdown',event=>{
    if (pointer !== null || event.button !== 0 || !event.isPrimary) return;
    event.preventDefault();
    pointer = event.pointerId;
    ledge.setPointerCapture(pointer);
    const [x,y] = point(event);
    const now = performance.now();
    field.selectAt(x,y);
    field.cursor = {x,y,now};
    const b = field.ball;
    if (b?.phase==='ready' && Math.hypot(x-b.x,y-b.y) < b.r + (event.pointerType==='touch'?10:5)) {
      field.press(now);
      ledge.classList.add('holding');
    }
  });
  listen(ledge,'pointermove',move);
  listen(ledge,'pointerleave',()=>{ if (pointer===null) field.cursor=null; });
  listen(ledge,'pointerup',event=>{
    if (pointer!==event.pointerId) return;
    if (field.ball?.phase==='held') move(event);
    end(false);
  });
  for(const name of ['pointercancel','lostpointercapture']) listen(ledge,name,event=>{
    if (pointer===event.pointerId) end(true);
  });
  listen(window,'blur',()=>end(true));
  listen(document,'visibilitychange',()=>{last=0; if(document.hidden)end(true)});
  const invalidate = () => {dirty=true};
  const observer = new ResizeObserver(invalidate);
  observer.observe(viewport);
  observer.observe(dock);
  listen(window,'resize',invalidate);
  listen(motion,'change',invalidate);
  viewport.append(layer,ledge);
  layout();
  instructions();
  return {tick, remove(){
    end(true);
    observer.disconnect();
    controller.abort();
    layer.remove();
    ledge.remove();
    hint.textContent=originalHint;
  }};
}
