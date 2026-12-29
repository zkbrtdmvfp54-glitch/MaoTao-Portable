import { cannonCanvas } from './pet/PawBurst.js';
import { wandCanvas } from './pet/Feather.js';
import { snowPainter } from './snow-paint.js';
import { paintSnowPlay } from './snow-play.js';
import { SnowField } from './snow-field.js';

const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const channel = new BroadcastChannel('maotao.desktop.snow');
const toys=new BroadcastChannel('maotao.desktop.wand');
let feather,launcher,lease;
function stopWand(){
  clearTimeout(lease);
  feather?.destroy();feather=null;
  launcher?.destroy();launcher=null;
}
toys.onmessage=({data})=>{
  if(data?.kind==='wandPing'){toys.postMessage({kind:'wandReady'});return}
  if(data?.kind==='wandEnd'){stopWand();return}
  if(data?.kind==='cannon'){
    feather?.hide();
    (launcher??=cannonCanvas(document.body)).paint(data);
  }else if(data?.kind==='wand'){
    launcher?.hide();
    (feather??=wandCanvas(document.body)).paint(data);
  }else return;
  clearTimeout(lease);
  lease=setTimeout(stopWand,1250);
};
addEventListener('pagehide',()=>{stopWand();toys.close()},{once:true});
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const field = new SnowField({shake:() => channel.postMessage({kind:'shake'})});
let running = false, latest = 0, last = 0, surfaceKey, lastBall = '', lastTarget = 0;
let windows = [], frameId = -1;
const {paint,resize:resizeLayer}=snowPainter(ctx, field);
function resize() {
  field.reduced = reduced.matches;
  surfaceKey = '';
  const count = Math.min(395, Math.max(66,innerWidth*innerHeight/6600)) * (field.reduced ? .42:1);
  resizeLayer(innerWidth,innerHeight,count,Math.min(1.5,devicePixelRatio||1));
}
resize();
addEventListener('resize',resize);
reduced.addEventListener('change',resize);
function syncTarget(now) {
  const b=field.target();
  const pos=b?[b.x,b.y,b.r]:null;
  const key = pos ? pos.join(',') : '';
  if (key !== lastBall || (key && now-lastTarget>800)) {
    channel.postMessage({kind:'target', ball:pos});
    lastTarget = now;
    lastBall = key;
  }
}
function paintBall(now) {
  syncTarget(now);
  paintSnowPlay(ctx,field,now,innerWidth,innerHeight);
}

function frame(now) {
  if (now-latest>2600) {
    ctx.clearRect(0,0,innerWidth,innerHeight);
    field.reset();
    paintBall(now); surfaceKey=''; windows=[]; frameId=-1; last=0; running=false;
    return;
  }
  requestAnimationFrame(frame);
  const fps = field.ball || field.friends.drag ? 55 : field.reduced ? 16 : 36;
  if (now-last < 1000/fps-1) return;
  const elapsed = last ? Math.min(1.25,(now-last)/1000) : 1/fps;
  const dt = Math.min(.11,elapsed);
  last = now;
  ctx.clearRect(0,0,innerWidth,innerHeight);
  // Background WebViews can throttle RAF. Keep real-time accumulation and
  // substep moving snowballs so a slow frame cannot skip a narrow ledge.
  const steps = field.ball || field.fragments.length ? Math.ceil(elapsed/.04) : 1;
  for (let i=0;i<steps;i++) field.update(elapsed/steps,now-elapsed*1000*(1-(i+1)/steps),innerWidth,innerHeight);
  paint(dt,now);
  paintBall(now);
}

channel.onmessage = ({data}) => {
  const now = performance.now();
  if (data?.kind==='stopSnow') { latest=-Infinity; return; }
  if (data?.kind==='typing') { field.typing(now); syncTarget(now); return; }
  if (data?.kind==='pointer') {
    field.pointer(data.x,data.y,now);
    if(lastBall&&!field.target())syncTarget(now);
    return;
  }
  if (data?.kind==='clearPlay') { field.clearPlay(); paintBall(now); return; }
  if (data?.kind==='launch') { field.festival.launch(data.event); return; }
  if (data?.kind==='press') { field.press(now); return; }
  if (data?.kind==='release' || data?.kind==='cancel') { field.release(now,data.kind==='cancel'); return; }
  if (!Array.isArray(data?.bounds) || !Array.isArray(data.roof)) return;
  field.setHead(data.bounds,data.roof);
  const floor = Math.max(1,Math.min(innerHeight, data.floor || innerHeight));
  if (Array.isArray(data.frames)) { windows = data.frames; frameId = data.frameId; }
  const key = [frameId,innerWidth,floor].join('/');
  if (surfaceKey!==key) {
    field.setWindows(windows,innerWidth,floor);
    surfaceKey=key;
  }
  field.festival.configure(data.festival);
  latest = now;
  if (!running) { running=true; requestAnimationFrame(frame); }
};
