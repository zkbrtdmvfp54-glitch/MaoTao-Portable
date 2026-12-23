import { snowOptions } from './snow-festival.js';
import { SnowField } from './snow-field.js';
import { snowPainter } from './snow-paint.js';
import { paintSnowPlay } from './snow-play.js';

// The roof is a one-dimensional, normalised projection of the visible head
// and anything parented to it. No screenshots or GPU readbacks are needed.
export function headProfile(model, clip, area) {
  const context = model?.api?.getWokContext?.();
  if (!context || !innerWidth || !innerHeight) return [];
  const { head, camera, THREE } = context;
  for (let parent = head; parent; parent = parent.parent) if (!parent.visible) return [];
  const box = model.canvas.getBoundingClientRect();
  const view=area || {left:0,top:0,width:innerWidth,height:innerHeight};
  if (!view.width || !view.height) return [];
  // Keep the outline local to the pet viewport. The overlay places it once
  // using the native window bounds, including on secondary displays.
  const projection = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  const transform = new THREE.Matrix4();
  const point = new THREE.Vector3();
  const cols = 120;
  const roof = new Array(cols).fill(null);
  head.traverseVisible(mesh => {
    // The six thin whiskers extend past the face but cannot hold a snow bank.
    if (context.whiskerGroup && mesh.parent === context.whiskerGroup) return;
    const pos = mesh.geometry?.attributes?.position;
    if (!mesh.isMesh || !pos || mesh.material?.visible === false || mesh.material?.opacity < .3) return;
    transform.multiplyMatrices(projection, mesh.matrixWorld);
    const step = Math.max(1, Math.floor(pos.count / 2000));
    for (let i = 0; i < pos.count; i += step) {
      point.fromBufferAttribute(pos, i).applyMatrix4(transform);
      const u = (point.x+1)*.5;
      if (clip && (u*420 < clip.left || u*420 > clip.right)) continue;
      const x = Math.floor((box.left - view.left + box.width*u) / view.width * cols);
      const y = (box.top - view.top + box.height*(1-point.y)*.5) / view.height;
      if (x<0 || x>=cols || y<0 || y>1) continue;
      if (roof[x]===null || y<roof[x]) roof[x]=y;
    }
  });
  // Interpolate short gaps on low-poly hat brims, leaving ear gaps open.
  let last = -1;
  for (let i=0; i<cols; i++) {
    if (roof[i]===null) continue;
    if (last>=0 && i-last<=5) {
      for(let j=last+1; j<i; j++) roof[j]=roof[last]+(roof[i]-roof[last])*(j-last)/(i-last);
    }
    last=i;
  }
  return roof;
}

export function headSpan(model) {
  const roof = headProfile(model);
  const first = roof.findIndex(y => y != null);
  if (first < 0) return null;
  let last = roof.length - 1;
  while (roof[last] == null) last--;
  return [first / roof.length, (last + 1) / roof.length];
}

// Fixed scene units keep the amount of local snow independent of window
// padding, notes, scale, and the extra clearance reserved for dragging.
export function localSnowRect(prefs, silhouette) {
  if (!prefs.snowEnabled || prefs.snowMode !== 'local') return null;
  const [width,height,top]=prefs.keyboard ? [340,294,18] : [124,262,20];
  const middle=silhouette ? (silhouette.left+silhouette.right)/2 : 210;
  const left=Math.round(Math.max(0,Math.min(420-width,middle-width/2)));
  return {left, top, right:left+width, bottom:top+height};
}

export function petSnow(api, renderer, scene) {
  const screenSnow=desktopSnow(api,renderer);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let passive=false;
  let local=null, ballKey='', capture=null;
  const control=typeof BroadcastChannel==='function'?new BroadcastChannel('maotao.desktop.snow'):null;
  if(control)control.onmessage=({data})=>{
    if(data?.kind==='clearPlay')local?.field.clearPlay();
    if(data?.kind==='launch')local?.field.festival.launch(data.event);
  };
  window.addEventListener('pagehide',()=>control?.close(),{once:true});
  // The local snow canvas is non-interactive. Add only the live hit circle to
  // the current 4px hit grid, leaving the pet silhouette and scale intact.
  function setMask(mask) {
    if(!mask)return;
    const b=!passive && local?.field.target();
    if(!b||renderer.edgePeekClip()) {
      ballKey='';
      api.setHitMask(mask);
      return;
    }
    const x=local.left+b.x;
    const y=local.top+b.y;
    // Each 4px hit cell must fit inside the visible disc, including its corners.
    const r=b.r, copy=mask.slice();
    for(let j=Math.max(0,Math.floor((y-r)/4));j<85&&j*4<=y+r;j++)
      for(let i=Math.max(0,Math.floor((x-r)/4));i<105&&i*4<=x+r;i++)
        if(Math.hypot(Math.abs(i*4+2-x)+2,Math.abs(j*4+2-y)+2)<=r)copy[j*105+i]=1;
    api.setHitMask(copy);
  }
  const target=renderer.canvas;
  const point=e=>{
    const rect=local.canvas.getBoundingClientRect();
    return [(e.clientX-rect.left)*local.width/rect.width,(e.clientY-rect.top)*local.height/rect.height];
  };
  target.addEventListener('pointerdown',e=>{
    if(passive||!local||e.button!==0||renderer.edgePeekClip()||capture!==null)return;
    const [x,y]=point(e);
    if(!local.field.press(performance.now(),x,y))return;
    capture=e.pointerId;
    target.setPointerCapture(capture);
    e.stopImmediatePropagation();
  },true);
  for(const type of ['pointermove','pointerup','pointercancel','lostpointercapture']){
    target.addEventListener(type,e=>{
      if(capture!==e.pointerId)return;
      e.stopImmediatePropagation();
      const now=performance.now();
      if(type==='pointermove') {
        if(local)local.field.pointer(...point(e),now);
        return;
      }
      local?.field.release(now,type!=='pointerup');
      capture=null;
    },true);
  }
  api.onCursor?.(({x,y})=>{
    if(passive||!local||capture!==null||renderer.state.dragging||renderer.edgePeekClip())return;
    local.field.pointer(x-local.left,y-local.top,performance.now());
  });
  function typing() {
    screenSnow.typing();
    if(!local)return;
    local.field.typing(performance.now());
    if(capture!==null && target.hasPointerCapture(capture))target.releasePointerCapture(capture);
    capture=null;
    if(ballKey)setMask(renderer.mask);
  }
  function configure(prefs, silhouette) {
    passive=Boolean(prefs.clickThrough);
    if(passive && local)typing();
    const rect=localSnowRect(prefs,silhouette);
    const options=snowOptions(prefs);
    screenSnow.configure(!!prefs.snowEnabled && !rect,options,passive);
    if (!rect) {
      local?.canvas.remove();
      local=null;
      if(ballKey)setMask(renderer.mask);
      return null;
    }
    if (!local) {
      const canvas=document.createElement('canvas');
      canvas.id='local-snow';
      canvas.setAttribute('aria-hidden','true');
      const ctx=canvas.getContext('2d');
      const field=new SnowField({shake:()=>renderer.model?.api?.shakeSnow?.()});
      local={canvas,ctx,field,painter:snowPainter(ctx,field),last:0};
      scene.append(canvas);
    }
    const {left,top,right,bottom}=rect, width=right-left, height=bottom-top;
    const dpr=Math.min(2, (devicePixelRatio||1)*(prefs.scale||1)*(prefs.keyboard?1.28:1));
    const key=[left,top,width,height,dpr,reduced.matches].join('/');
    if (key!==local.key) {
      const resize=local.width!==width || local.dpr!==dpr || local.field.reduced!==reduced.matches;
      Object.assign(local,{key,width,height,dpr,left,top});
      Object.assign(local.canvas.style,{left:left/420*100+'%',top:top/340*100+'%',
        width:width/420*100+'%',height:height/340*100+'%'});
      if (resize) {
        local.field.reduced=reduced.matches;
        local.field.setWindows([],width,height-1);
        local.painter.resize(width,height,(width===124?20:46)*(reduced.matches ? .45 : 1),dpr);
      }
    }
    local.field.festival.configure(options);
    return rect;
  }
  function tick(now) {
    screenSnow.tick(now);
    if (!local) return;
    const {field,width,height,ctx,canvas,last,painter}=local;
    if (now-last < 1000/(field.reduced?15:30)-1) return;
    const dt=last ? Math.min(.11,(now-last)/1000) : 1/30;
    local.last=now;
    const roof=headProfile(renderer.model,renderer.edgePeekClip(),canvas.getBoundingClientRect());
    field.setHead([0,0,width,height],roof);
    field.update(dt,now,width,height);
    ctx.clearRect(0,0,width,height);
    painter.paint(dt,now);
    if(!renderer.edgePeekClip())paintSnowPlay(ctx,field,now,width,height);
    const b=field.target();
    const key=!passive&&b&&!renderer.edgePeekClip()?
      [b.x,b.y,b.r].join('/'):'';
    if(key!==ballKey){ballKey=key;setMask(renderer.mask);}
  }
  return {configure,tick,setMask,typing,wand:screenSnow.wand,cannon:screenSnow.cannon};
}

export function desktopSnow(api, renderer) {
  let channel, display, previousPoint, cursorOff;
  let enabled = false, busy = false, surveying = false, positioning = false;
  let lastSync = -Infinity, lastFrame = -Infinity, lastSurvey = -Infinity, movedAt = -Infinity;
  let left, top, frames = [], frameId = 0, sentId = -1, sentAt = -Infinity, pendingBall, lastTarget = 0;
  // Snow and the feather can independently borrow the same display-wide,
  // click-through window. Opening a toy must never turn snowfall on.
  let playing=false,wandChannel=null,overlayReady=false,lastPing=-Infinity;
  const wanted=()=>enabled||playing;
  function wand(toy){
    if(!toy){
      if(!playing)return false;
      playing=false;
      wandChannel.postMessage({kind:'wandEnd'});
      wandChannel.close();wandChannel=null;
      if(!enabled){display=null;sync()}
      return false;
    }
    if(!api.snowScreen||typeof BroadcastChannel!=='function')return false;
    if(!playing){
      playing=true;
      overlayReady=false;
      lastPing=-Infinity;
      wandChannel=new BroadcastChannel('maotao.desktop.wand');
      wandChannel.onmessage=({data})=>{if(data?.kind==='wandReady')overlayReady=true};
      sync();
    }
    if(!display?.bounds)return false;
    if(!overlayReady){
      const now=performance.now();
      if(now-lastPing>120){wandChannel.postMessage({kind:'wandPing'});lastPing=now}
      return false;
    }
    if(toy.warm)return true;
    if(Number.isFinite(toy.screenX)&&Number.isFinite(toy.screenY)&&display.origin){
      const {origin,scale}=display;
      wandChannel.postMessage({kind:'wand',...toy,x:(toy.screenX-origin[0])/scale,
        y:(toy.screenY-origin[1])/scale,scale:toy.unit/scale});
      return true;
    }
    const [x,y,w,h]=display.bounds;
    const rect=renderer.canvas.getBoundingClientRect();
    const sx=w/Math.max(1,window.innerWidth),sy=h/Math.max(1,window.innerHeight);
    wandChannel.postMessage({kind:'wand',...toy,
      x:x+sx*(rect.left+toy.x*rect.width/420), y:y+sy*(rect.top+toy.y*rect.height/340),
      scale:sx*rect.width/420});
    return true;
  }
  // The cannon uses the feather's transparent, click-through surface.
  // Translate the cropped pet canvas, never assume its origin is (0,0).
  function cannon(frame){
    if(!frame)return wand(null);
    if(!playing||!overlayReady||!display?.bounds){
      wand({warm:true});
      return null;
    }
    const [left,top,w,h]=display.bounds;
    const [width,height]=display.area||[window.screen.width,window.screen.height];
    const rect=renderer.canvas.getBoundingClientRect();
    const sx=w/Math.max(1,innerWidth),sy=h/Math.max(1,innerHeight);
    const x=left+sx*rect.left,y=top+sy*rect.top;
    const scale=sx*rect.width/420;
    if(!(scale>0)||!width||!height)return null;
    if(!frame.quiet)wandChannel.postMessage({kind:'cannon',x,y,scale,frame});
    const anchor=display.origin,unit=display.scale||1;
    return {desktop:true,left:-x/scale,top:-y/scale,right:(width-x)/scale,
      bottom:((display.floor||height)-y)/scale,
      fromScreen(p){
        if(!anchor||!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite))return null;
        return {x:((p[0]-anchor[0])/unit-x)/scale,y:((p[1]-anchor[1])/unit-y)/scale};
      }};
  }
  function sync() {
    if (busy || !api.snowScreen) return;
    const request = wanted();
    busy = true;
    api.snowScreen(request).then(result => {
      if (request !== wanted()) return;
      display = Array.isArray(result) ? { bounds:result, origin:[screenX,screenY], scale:1 } : result;
    }).catch(() => { display = null; }).finally(() => {
      busy = false;
      if (request !== wanted()) sync();
    });
  }
  async function survey() {
    if (!api.snowWindows || surveying || !display) return;
    surveying = true;
    try {
      const next = await api.snowWindows();
      if (enabled && Array.isArray(next) && JSON.stringify(next) !== JSON.stringify(frames)) {
        frames = next; frameId++; movedAt=performance.now();
      }
    } catch { frames = []; frameId++; }
    finally { surveying = false; }
  }
  async function target(ball) {
    if (!api.snowBall) return;
    pendingBall = ball;
    if (positioning) return;
    positioning = true;
    try {
      while (pendingBall !== undefined) {
        const next = pendingBall;
        pendingBall = undefined;
        await api.snowBall(next);
      }
    } catch { lastTarget = 0; }
    finally { positioning = false; }
  }
  function onCursor(point) {
    if (!enabled || passive || !display || !channel || renderer.state?.dragging) return;
    if (!Number.isFinite(point.screenX) || !Number.isFinite(point.screenY)) return;
    const { origin, scale } = display;
    const x = (point.screenX - origin[0])/scale;
    const y = (point.screenY - origin[1])/scale;
    if (previousPoint?.x === x && previousPoint?.y === y) return;
    previousPoint = { x, y };
    if(performance.now()<quietUntil)return;
    channel.postMessage({kind:'pointer', x, y});
  }
  let festival, passive=false, quietUntil=0;
  function typing() {
    if(!enabled)return;
    const now=performance.now();
    // Only the suspension signal crosses the channel. Never forward keystrokes.
    if(now+1000>=quietUntil)channel?.postMessage({kind:"typing"});
    quietUntil=now+1250;
    if(lastTarget){lastTarget=0;target(null);}
  }
  function configure(on,options,through=false) {
    if(through && !passive)typing();
    passive=through;
    festival=options;
    if (enabled === on) return;
    enabled = on;
    if (enabled) {
      channel = new BroadcastChannel('maotao.desktop.snow');
      const instance = channel;
      sentId = -1;
      channel.onmessage = ({data}) => {
        if (!enabled || instance !== channel) return;
        if (data?.kind === 'shake') renderer.model?.api?.shakeSnow?.();
        if (data?.kind === 'target') {
          if(data.ball && (passive || performance.now()<quietUntil))return;
          lastTarget = data.ball ? performance.now() : 0;
          target(data.ball);
        }
      };
      Promise.resolve(api.onCursor?.(onCursor)).then(off => {
        if (typeof off !== 'function') return;
        if (enabled && instance === channel) cursorOff = off; else off();
      }).catch(() => {});
    } else {
      cursorOff?.(); cursorOff = null;
      if(playing)channel?.postMessage({kind:'stopSnow'});
      channel?.close(); channel = null;
      if(!playing)display=null;
      frames = []; frameId++; previousPoint = null;
      if (lastTarget) target(null);
      lastTarget = 0;
    }
    lastSync = performance.now();
    lastSurvey = -Infinity;
    sync();
  }
  function tick(now) {
    if (!wanted() || now-lastFrame < 50) return;
    lastFrame = now;
    if (((!playing||enabled) && (left !== window.screenX || top !== window.screenY)) || now-lastSync > 1100) {
      left = window.screenX; top = window.screenY; lastSync = now;
      sync();
    }
    if(!enabled)return;
    if (lastTarget && now - lastTarget > 1800) { lastTarget = 0; target(null); }
    if (!display) return;
    // Track moving windows more closely, returning to idle cadence once settled.
    if (now-lastSurvey >= (now-movedAt<800 ? 95 : 380)) { lastSurvey=now; survey(); }
    const { bounds, floor } = display;
    // Send the full window list on change and periodically for late-joining overlays.
    const withFrames = frameId !== sentId || now - sentAt >= 1000;
    if (withFrames) { sentId = frameId; sentAt = now; }
    channel.postMessage({kind:'profile', bounds, floor, festival, frames: withFrames ? frames : undefined, frameId,
      roof:headProfile(renderer.model, renderer.edgePeekClip())});
  }
  function forceSync() {
    if (!enabled && !playing) return;
    lastSync = performance.now();
    sync();
  }
  return {configure,tick,forceSync,typing,wand,cannon};
}
