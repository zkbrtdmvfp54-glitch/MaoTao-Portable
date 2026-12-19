import { SnowField } from './snow-field.js?v=220w';
import { snowPainter } from './snow-paint.js';
import { paintSnowPlay } from './snow-play.js?v=220w2';
import { headProfile } from './head-profile.js';
import { winterControls } from './winter-controls.js?v=220w';
import { buddyNames } from './snowtale-art.js';

// Keep the full-screen WebGL flakes. The foreground shares its two banks,
// snowballs, snowmen, vehicles and toys with the desktop snow simulation.
export function mountHomeSnow(api, viewport, dock, notify, atlas) {
  const model = {api, canvas:viewport.querySelector('#pet-stage canvas')};
  const rig = api?.getWokContext();
  const center = rig && new rig.THREE.Vector3();
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const layer = document.createElement('canvas');
  layer.className = 'home-snow';
  layer.setAttribute('aria-hidden','true');
  const ctx = layer.getContext('2d');
  const controls = document.createElement('div');
  controls.className = 'snow-input';
  const ledges = ['floor','shelf'].map(name => {
    const strip = document.createElement('div');
    strip.className = 'snow-ledge snow-'+name;
    strip.title = '左右滑动滚雪球，长按拖到另一颗上堆雪人';
    controls.append(strip);
    return strip;
  });
  const targets = new Map();
  const controller = new AbortController();
  const listen = (el, name, handler) => el.addEventListener(name, handler, {signal:controller.signal});
  const field = new SnowField({reduced:motion.matches, shake:() => api?.shakeSnow()});
  const painter = snowPainter(ctx, field);
  const configure = winterControls(field, controller.signal);
  const tuned = new WeakSet();
  let width, height, paintedRoof, lastRide, pointer = null, dirty = true;
  let last = 0, lastHead = 0, dpr = 0, fallbackFrame = 0;

  function end(cancel) {
    if (pointer !== null && controls.hasPointerCapture(pointer)) controls.releasePointerCapture(pointer);
    pointer = null;
    const held = field.ball?.phase === 'held';
    const before = field.snowmen.at(-1);
    field.release(performance.now(), cancel);
    if (!cancel && held) {
      if (field.snowmen.at(-1) !== before) notify?.('雪人堆好啦！连点三下试试');
      else if (field.ball?.parked) notify?.(field.base ? '长按一颗雪球，叠到另一颗上' : '去旁边滚第二颗雪球吧');
    }
    field.cursor = null;
    controls.classList.remove('holding');
  }

  function layout() {
    const box = viewport.getBoundingClientRect();
    const bar = dock.getBoundingClientRect();
    if (!box.width || !box.height || !bar.width) return;
    const w = Math.round(box.width), h = Math.round(box.height);
    const left = Math.round(bar.left-box.left), right = Math.round(bar.right-box.left);
    const top = Math.round(bar.top-box.top)+1;
    dirty = false;
    lastRide = null;
    end(true);
    width = w;
    height = h;
    dpr = window.devicePixelRatio || 1;
    field.reduced = motion.matches;
    const count = field.reduced ? 0 : Math.min(96, Math.max(16, Math.round(width*height/(api ? 21000 : 7300))));
    painter.resize(w,h,count,Math.min(2,dpr,Math.sqrt(4400000/(w*h))));
    // The full-width bottom edge and the rounded control bar are independent
    // supports. A toy leaving the bar lands on the snow below.
    field.setWindows([[left-7,top,right+7,top+bar.height]],w,h);
    ledges.forEach((strip,i) => {
      const row = field.rows[i];
      strip.hidden = !row;
      if (!row) return;
      if (!tuned.has(row)) {
        for (let j=0; j<row.rate.length; j++) row.rate[j] *= row.floor ? 1.65 : 1.9;
        tuned.add(row);
      }
      Object.assign(strip.style, {left:row.left+'px',width:row.width+'px',top:row.top+'px'});
    });
    configure();
    lastHead = 0;
  }

  function projectHead(now) {
    if (!rig || !model.canvas || (now-lastHead < 50 && !field.releaseAt)) return;
    lastHead = now;
    const box = viewport.getBoundingClientRect();
    center.setFromMatrixPosition(rig.head.matrixWorld).project(rig.camera);
    const span = Math.min(width,Math.max(240,height*.72));
    const x = (center.x+1)*.5*width - span*.5;
    const area = {left:box.left+x, top:box.top, width:span, height};
    const outline = api.isHandoverActive() ? [] : headProfile(model,null,area);
    field.setHead([x,.9,span,height],outline);
    // Mask vertical faces only when painting so turning the head does not
    // discard the ear tips' accumulated snow and delay the shake.
    const {surface,step} = field.head;
    paintedRoof = surface.map((y,i) => {
      if (y == null) return null;
      const left = surface[i-1] ?? Infinity, right = surface[i+1] ?? Infinity;
      const slope = Math.min(Math.abs(y-left),Math.abs(y-right));
      return slope > Math.min(5,step) && Math.min(left,right) < y ? null : y;
    });
  }

  // Only the snow line and the actual moving figures take pointer input.
  // The rest of the hero stays available for the cat, links and scrolling.
  function syncTargets() {
    const group = field.friends.cast;
    for (const [m,button] of targets) if (!group.includes(m)) {
      button.remove();
      targets.delete(m);
    }
    for (const m of group) {
      let button = targets.get(m);
      if (!button) {
        button = document.createElement('button');
        button.type = 'button';
        button.className = 'snow-friend';
        button.title = (buddyNames[m.kind] || '雪人')+' · 点按互动，拖动抛起，连点三次庆祝';
        button.setAttribute('aria-label',button.title);
        button.onclick = e => {
          if (e.detail===0 && !m.falling) field.friends.tap(m,performance.now());
        };
        controls.append(button);
        targets.set(m,button);
      }
      const r = m.r;
      button.hidden = Boolean(m.falling);
      button.style.width = (2.45*r)+'px';
      button.style.height = (3.36*r)+'px';
      button.style.transform = 'translate('+(m.x-1.225*r)+'px,'+(m.y-3.36*r)+'px)';
    }
    ledges.forEach((el,i) => {
      const row = field.rows[i];
      if (!row) return;
      let reach = row.floor ? 23 : 18;
      for (const b of [field.ball,field.base]) {
        if (b?.row===row && b.phase!=='flying') reach = Math.max(reach,Math.ceil(2*b.r+5));
      }
      if (el.style.height!==reach+'px') el.style.height = reach+'px';
    });
  }

  function placeSleigh() {
    const ride = field.festival.flight;
    if (!ride || ride === lastRide) return;
    lastRide = ride;
    // A phone's download buttons occupy most of the top half. Fly just
    // under them, clear of the fixed header even if the hero is scrolled.
    const top = viewport.getBoundingClientRect().top;
    const nav = document.querySelector('.nav-wrap')?.getBoundingClientRect().bottom || 0;
    const copy = width < 750 ? document.querySelector('.hero .platform-line')?.getBoundingClientRect().bottom : 0;
    const clear = Math.max(nav + 52*ride.scale + 8, (copy || 0) + 38*ride.scale + 6);
    ride.y = Math.max(ride.y, Math.min(clear-top, dock.offsetTop - 65));
  }

  function tick(now) {
    if (dirty || window.devicePixelRatio !== dpr) layout();
    if (!field.rows.length || now-last < 1000/(field.ball || field.friends.drag ? 60 : field.reduced ? 15 : 36)-1) return;
    const dt = last ? Math.min(.11,(now-last)/1000) : 1/30;
    last = now;
    projectHead(now);
    const steps = field.ball || field.fragments.length ? Math.ceil(dt/.035) : 1;
    for(let i=0;i<steps;i++)field.update(dt/steps,now-dt*1000*(1-(i+1)/steps),width,height);
    placeSleigh();
    ctx.clearRect(0,0,width,height);
    const surface = field.head.surface;
    if (paintedRoof) field.head.surface = paintedRoof;
    try { painter.paint(dt,now); }
    finally { field.head.surface = surface; }
    paintSnowPlay(ctx,field,now,width,height,atlas);
    syncTargets();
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
  listen(controls,'pointerdown',event=>{
    if (pointer !== null || event.button !== 0 || !event.isPrimary) return;
    event.preventDefault();
    pointer = event.pointerId;
    controls.setPointerCapture(pointer);
    const [x,y] = point(event);
    const now = performance.now();
    const buddy = event.target.classList.contains('snow-friend') &&
      field.friends.cast.find(m => targets.get(m)===event.target);
    if (buddy && !buddy.falling) {
      field.cursor = {x,y,now};
      field.friends.press({m:buddy,x,y,r:buddy.r},x,y,now);
    } else {
      field.selectAt(x,y);
      const b = field.ball;
      const touch = event.pointerType==='touch' && b?.phase==='ready' && Math.hypot(x-b.x,y-b.y)<b.r+10;
      field.press(now,touch?b.x:x,touch?b.y:y);
    }
    if (field.friends.drag || field.ball?.phase==='held') controls.classList.add('holding');
  });
  listen(controls,'pointermove',move);
  listen(controls,'pointerleave',()=>{ if (pointer===null) field.cursor=null; });
  listen(controls,'pointerup',event=>{
    if (pointer!==event.pointerId) return;
    if (field.ball?.phase==='held' || field.friends.drag?.active) move(event);
    end(false);
  });
  for(const name of ['pointercancel','lostpointercapture']) listen(controls,name,event=>{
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
  viewport.append(layer,controls);
  layout();
  // Without WebGL the page still has its static cat and both snow banks.
  if (!api) {
    function frame(now) {
      if (viewport.getBoundingClientRect().bottom>0) tick(now);
      fallbackFrame = requestAnimationFrame(frame);
    }
    fallbackFrame = requestAnimationFrame(frame);
  }
  return {tick, remove(){
    end(true);
    cancelAnimationFrame(fallbackFrame);
    observer.disconnect();
    controller.abort();
    layer.remove();
    controls.remove();
  }};
}
