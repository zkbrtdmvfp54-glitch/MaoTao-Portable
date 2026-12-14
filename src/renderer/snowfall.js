import { SnowField, HOLD_MS } from './snow-field.js';

const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const channel = new BroadcastChannel('maotao.desktop.snow');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const particles = [], field = new SnowField({shake:() => channel.postMessage({kind:'shake'})});
let running = false, latest = 0, last = 0, surfaceKey, lastBall = '', lastTarget = 0;
let windows = [], frameId = -1;
function reset(f, initial = false) {
  f.x = Math.random() * innerWidth;
  f.y = initial ? Math.random() * innerHeight : -9;
  f.r = .9 + Math.random()**2 * 2.45;
  f.phase = Math.random() * 6.28;
  f.speed = 24 + f.r * 18;
}
function resize() {
  const dpr = Math.min(1.5, devicePixelRatio || 1);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  particles.length = 0;
  field.reduced = reduced.matches;
  surfaceKey = '';
  const count = Math.min(395, Math.max(66,innerWidth*innerHeight/6600)) * (field.reduced ? .42:1);
  for (let i = 0; i < count; i++) { const f = {}; reset(f,true); particles.push(f); }
}
resize();
addEventListener('resize',resize);
reduced.addEventListener('change',resize);
function dot(x,y,r,alpha) {
  ctx.globalAlpha = alpha;
  ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
}

function paintBank(row) {
  const {step, left, depth, surface, top} = row;
  const at = i => surface ? surface[i] : top;
  ctx.beginPath();
  for (let i=0; i<depth.length;) {
    if (at(i) == null || depth[i] < .16) { i++; continue; }
    const first = i;
    ctx.moveTo(left + first*step, at(first)+.5);
    for (; i<depth.length && at(i)!=null && depth[i]>=.16; i++) {
      const x = left + (i+.5)*step;
      const d = depth[i];
      ctx.quadraticCurveTo(x-step*.27, at(i)-d-.32, x, at(i)-d);
      if (surface && Math.abs(at(i+1)-at(i)) > 6) { i++; break; }
    }
    for (let j=i-1; j>=first; j--) ctx.lineTo(left + (j+1)*step, at(j)+.55);
    ctx.closePath();
  }
  ctx.globalAlpha=.86;
  ctx.lineWidth=1.35;
  ctx.strokeStyle='#9ec4e1';
  ctx.stroke();
  ctx.fillStyle='#f6fbff';
  ctx.fill();
  ctx.fillStyle='#fff';
  for (let i=0; i<depth.length; i+=2) {
    if (at(i) == null || depth[i]<1.45) continue;
    dot(left + (i+.5)*step, at(i) - depth[i] * .72, Math.min(depth[i]*.4,2.7),.95);
  }
}

function paintBall(now) {
  const b = field.ball;
  const active = b && b.phase !== 'flying';
  const pos = active ? (b.phase==='held' ? [b.homeX,b.homeY,b.r] : [b.x,b.y,b.r]) : null;
  const key = pos ? pos.map(Math.round).join(',') : '';
  if (key !== lastBall || (key && now-lastTarget>800)) {
    channel.postMessage({kind:'target', ball:pos});
    lastTarget = now;
    lastBall = key;
  }
  if (!b) return;
  ctx.save();
  ctx.translate(b.x,b.y);
  const progress = b.phase==='held' ? Math.min(1,(now-b.down)/HOLD_MS) : 0;
  const r = b.r*(1+.07*progress);
  ctx.fillStyle='#99bedc'; dot(0,1,r+1,.88);
  ctx.fillStyle='#d6effe'; dot(0,0,r,1);
  ctx.fillStyle='#fff'; dot(-r*.1,-r*.14,r*.84,1);
  ctx.rotate(b.turn);
  ctx.fillStyle='#bbd6e8';
  for (let i=0; i<5; i++) dot(Math.cos(i*1.3)*r*.57,Math.sin(i*1.3)*r*.55,.9,.77);
  ctx.rotate(-b.turn);
  ctx.globalAlpha=1;
  if (progress) {
    ctx.strokeStyle=progress===1?'#ffa844':'#4c97d8'; ctx.lineWidth=2.5;
    ctx.beginPath(); ctx.arc(0,0,r+3,-Math.PI/2,-Math.PI/2+progress*Math.PI*2); ctx.stroke();
  }
  if (b.phase==='ready' && b.age>1 && b.age<5) {
    ctx.translate(Math.max(57,Math.min(innerWidth-57,b.x))-b.x,b.y>64 ? -r-24 : r+24);
    ctx.fillStyle='rgba(34,47,63,.85)';
    ctx.beginPath(); ctx.roundRect(-53,-12,106,24,12); ctx.fill();
    ctx.fillStyle='#fff'; ctx.font='12px system-ui'; ctx.textAlign='center';
    ctx.fillText('长按拖动，松手抛',0,4);
  }
  ctx.restore();
}

function frame(now) {
  if (now-latest>2600) {
    ctx.clearRect(0,0,innerWidth,innerHeight);
    field.ball=null; field.rows=[]; field.fragments.length=0;
    field.setHead([0,0,0,0],[]);
    paintBall(now); surfaceKey=''; running=false;
    return;
  }
  requestAnimationFrame(frame);
  const fps = field.ball ? 55 : field.reduced ? 16 : 36;
  if (now-last < 1000/fps-1) return;
  const elapsed = last ? Math.min(1.25,(now-last)/1000) : 1/fps;
  const dt = Math.min(.11,elapsed);
  last = now;
  ctx.clearRect(0,0,innerWidth,innerHeight);
  // Background WebViews can throttle RAF. Keep real-time accumulation and
  // substep moving snowballs so a slow frame cannot skip a narrow ledge.
  const steps = field.ball || field.fragments.length ? Math.ceil(elapsed/.04) : 1;
  for (let i=0;i<steps;i++) field.update(elapsed/steps,now-elapsed*1000*(1-(i+1)/steps),innerWidth,innerHeight);
  ctx.fillStyle='#fcfdff';
  for (const f of particles) {
    const before = f.y;
    f.y += f.speed * dt * (field.reduced ? .52:1);
    f.x += Math.sin(f.phase+now*.0009)*dt*14;
    if (f.x<0) f.x+=innerWidth;
    if (f.x>innerWidth) f.x-=innerWidth;
    if (field.hit(f.x,before+f.r,f.y+f.r,f.r) || f.y>innerHeight+5) { reset(f); continue; }
    dot(f.x,f.y,f.r,.28+.18*f.r);
  }
  for (const row of field.rows) paintBank(row);
  if (field.head.depth.length) paintBank(field.head);
  for (const f of field.fragments) dot(f.x,f.y,f.r,1-f.age/f.life);
  paintBall(now);
}

channel.onmessage = ({data}) => {
  const now = performance.now();
  if (data?.kind==='pointer') { field.pointer(data.x,data.y,now); return; }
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
  latest = now;
  if (!running) { running=true; requestAnimationFrame(frame); }
};
