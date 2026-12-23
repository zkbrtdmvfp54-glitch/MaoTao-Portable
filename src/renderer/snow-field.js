import { SnowFestival } from './snow-festival.js';
import { SnowFriends, HALF_SPAN, RISE } from './snow-friends.js';

// Snow depths are measured in display CSS pixels, independent of native DPI.
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const STEP = 5;
export const HOLD_MS = 320;

// Frames arrive in front-to-back order. Split lower ledges where another
// window covers them. A maximised window can occlude without collecting snow.
export function visibleLedges(frames, width, floor, cornerInset = 2) {
  const front = [], lines = [];
  for (const rect of frames) {
    if (!Array.isArray(rect) || rect.length !== 4 || !rect.every(Number.isFinite)) continue;
    const [x, y, r, b] = rect;
    if (r <= 0 || b <= 0 || x >= width || y >= floor || r <= x || b <= y) continue;
    let spans = [[Math.max(0, x), Math.min(width, r)]];
    if (y > 4 && y < floor - 6) {
      for (const [left, top, right, bottom] of front) {
        if (top > y || bottom <= y - 3) continue;
        const next = [];
        for (const [a, z] of spans) {
          if (a < left) next.push([a, Math.min(z, left)]);
          if (z > right) next.push([Math.max(a, right), z]);
        }
        spans = next;
        if (!spans.length) break;
      }
      // Only the original window ends can be rounded. Cuts made by an
      // overlapping window or monitor boundary need no extra corner margin.
      const margin = Math.min(cornerInset, (r-x)*.2);
      for (const [a, z] of spans) {
        const left=Math.max(a+2, x+margin), right=Math.min(z-2, r-margin);
        if (right-left>=22) lines.push([left,right,y]);
      }
    }
    front.push(rect);
    if (front.length >= 96 || lines.length >= 56) break;
  }
  return [[0, width, floor], ...lines];
}

// Stable, smoothly interpolated noise. Repainting the snow or updating the
// window list must not make its surface shimmer or grow a repeating scallop.
function drift(x, interval, seed) {
  const t=x/interval, i=Math.floor(t), f=t-i, k=f*f*(3-2*f);
  const random=n=>{
    const a=Math.sin(n*127.1+seed)*43758.5453;
    return a-Math.floor(a);
  };
  return random(i)*(1-k)+random(i+1)*k;
}

function bank(left, right, top, floor, old) {
  const n = Math.max(2, Math.ceil((right - left) / STEP));
  const step = (right - left) / n;
  if (old && old.left===left && old.right===right && old.top===top) return old;
  const depth = new Float32Array(n);
  const cap=new Float32Array(n), rate=new Float32Array(n);
  for (let i=0; i<n; i++) {
    const x=(i+.5)*step;
    const edge=floor ? 1 : Math.min(1,Math.min(x,right-left-x)/17);
    const taper=edge*edge*(3-2*edge);
    const wind=.55*drift(x,86,7)+.31*drift(x,29,19)+.14*drift(x,9,47);
    cap[i]=taper*(floor ? 6+15*wind : 3+8*wind);
    rate[i]=taper*(.24+.61*wind+.10*drift(x,18,23));
    if (!old) continue;
    // Keep overlapping portions when another window covers part of an edge.
    const at = Math.abs(old.width - (right - left)) <= 3
      ? i : Math.floor((left + (i + .5) * step - old.left) / old.step);
    depth[i] = Math.min(cap[i],old.depth[at] || 0);
  }
  return { left, right, top, width:right - left, floor, depth, step, cap, rate, dirty:true };
}

function deposit(row, at, amount, limit) {
  const n = row.length;
  for (let i = Math.max(0, at - 3); i <= Math.min(n - 1, at + 3); i++) {
    const distance = Math.abs(i - at);
    row[i] = Math.min(typeof limit==='number'?limit:limit[i], row[i] + amount * (1 - distance / 4));
  }
}

export class SnowField {
  constructor({ shake, random = Math.random, reduced = false } = {}) {
    this.random = random;
    this.shake = shake;
    this.reduced = reduced;
    this.rows = [];
    this.head = { surface:[], depth:[], age:0 };
    this.fragments = [];
    this.ball = null;
    this.base = null;
    this.snowmen = [];
    this.friends = new SnowFriends(this);
    this.festival = new SnowFestival(this);
    this.quietUntil = 0;
    this.cursor = null;
    this.nextShake = 0;
  }

  setWindows(frames, width, floor) {
    const old = this.rows;
    const changed = visibleLedges(frames, width, floor, 16);
    this.rows = changed.map(([left,right,y], i) => {
      const prev = i === 0 ? old[0] : old.find(row => !row.floor &&
        ((Math.abs(row.top - y) < 2 && left < row.right && right > row.left) ||
         (Math.abs(row.width - (right - left)) < 3 && Math.abs(row.left - left) + Math.abs(row.top - y) < 240)));
      return bank(left, right, y, i === 0, prev);
    });
    // A ledge can disappear at any time. Drop the held-together figure
    // onto the next real support instead of leaving it floating in air.
    if(old.length && old[0].width!==width){
      for(const m of this.friends.cast){
        if(this.friends.drag?.target.m!==m)m.x*=width/old[0].width;
      }
    }
    this.friends.settle(width,floor);
    if(this.base&&!this.resettle(this.base)) {
      this.burst(this.base.x,this.base.y,9,60);
      this.base=null;
    }
    const b = this.ball;
    if (b?.phase === 'ready' && b.row) {
      if(!this.resettle(b)) { b.phase = 'flying'; b.vx = 0; b.vy = 0; }
    }
  }

  resettle(b) {
    const row=this.rows.find(r=>r.left<=b.x && b.x<=r.right && Math.abs(r.top-b.row.top)<3);
    if(!row)return false;
    b.row=row;
    b.r=Math.min(b.r,row.width/2);
    b.x=clamp(b.x,row.left+b.r,row.right-b.r);
    b.y=row.top-b.r;
    return true;
  }

  clearPlay() {
    this.ball=this.base=this.cursor=null;
    this.snowmen.length=0;
    this.friends.clear();
  }

  // Losing the owner must leave the desktop completely transparent.
  // Clearing player-built snow in the menu keeps configured buddies.
  reset() {
    this.friends.buddies.length=0;
    this.festival.reset();
    this.clearPlay();
    this.rows=[];
    this.fragments.length=0;
    this.releaseAt=this.nextShake=0;
    this.setHead([0,0,0,0],[]);
  }

  // Only one native mouse target is needed. Hovering either of the two
  // resting balls selects it, a captured ball never changes underneath a drag.
  selectAt(x,y) {
    if(this.ball?.phase!=='ready'||!this.base)return;
    const b=this.base;
    if(Math.hypot(x-b.x,y-b.y)<=b.r && Math.hypot(x-this.ball.x,y-this.ball.y)>this.ball.r){
      this.base=this.ball;
      this.ball=b;
    }
  }

  preview() {
    const b=this.ball, a=this.base;
    if(!a||!b||b.phase!=='held'||b.moved-b.down<HOLD_MS)return null;
    const width=this.rows[0].width;
    const r=Math.min(Math.max(10,a.r,b.r),a.row.width/2,a.row.top/RISE,width/(2*HALF_SPAN));
    const head=Math.min(r*.826,Math.max(r*.629,Math.min(a.r,b.r)));
    if(r<6 || Math.abs(a.x-b.x)>r+9 || b.y>a.y+5 || b.y<a.row.top-2*r-2*head-15)return null;
    const left=Math.max(a.row.left+r,HALF_SPAN*r),right=Math.min(a.row.right-r,width-HALF_SPAN*r);
    if(right<left)return null;
    return {x:clamp(a.x,left,right),top:a.row.top,r,head};
  }

  makeSnowman(next) {
    this.friends.add(next);
    this.burst(next.x,next.top-2*next.r,this.reduced?4:18,89);
    this.ball=this.base=null;
  }

  setHead(bounds, roof) {
    const [x,y,w,h] = bounds;
    const first = roof.findIndex(Number.isFinite);
    if (first < 0) { this.head = { surface:[], depth:[], age:0 }; return; }
    let end = roof.length;
    while (!Number.isFinite(roof[end - 1])) end--;
    const n = end - first;
    const previous = this.head;
    const depth = new Float32Array(n);
    const surface = [];
    for (let i = 0; i < n; i++) {
      const z = roof[first + i];
      surface.push(Number.isFinite(z) ? y + z * h : null);
      if (surface[i] !== null) depth[i] = previous.depth[Math.floor((i + .5) / n * previous.depth.length)] || 0;
    }
    this.head = {left:x + w * first / roof.length, step:w / roof.length, surface, depth, age:previous.age};
  }

  hit(x, before, after, size) {
    const h = this.head;
    const bin = Math.floor((x - h.left) / h.step);
    if (h.surface[bin] != null) {
      const y = h.surface[bin] - h.depth[bin];
      if (before <= y && after >= y) {
        deposit(h.depth, bin, size * .67, 9);
        return true;
      }
    }
    for (const row of this.rows) {
      if (x < row.left || x >= row.right || before > row.top || after < row.top - 22) continue;
      const at = Math.floor((x - row.left) / row.step);
      const y = row.top - row.depth[at];
      if (before <= y && after >= y) {
        deposit(row.depth, at, .48 * size, row.cap);
        row.dirty=true;
        return true;
      }
    }
    return false;
  }

  // A key press relinquishes the pointer without clearing the snow. A fresh
  // movement after the quiet period is needed to re-arm the target.
  typing(now) {
    this.quietUntil = now + 1250;
    if(this.cursor)this.suspendedPoint=this.cursor;
    this.cursor = null;
    if (this.friends.drag || this.ball?.phase==='held') this.release(now,true);
  }

  pointer(x, y, now) {
    if(!Number.isFinite(x) || !Number.isFinite(y))return;
    if(now < this.quietUntil){this.suspendedPoint={x,y};return;}
    // Cursor polls can repeat the last position after the timeout. Wait for
    // actual movement before letting the snow take the pointer back.
    if(this.suspendedPoint?.x===x && this.suspendedPoint.y===y)return;
    this.suspendedPoint=null;
    const prev = this.cursor;
    this.cursor = {x, y, now};
    if(this.friends.drag){this.friends.move(x,y,now);return;}
    this.selectAt(x,y);
    const b = this.ball;
    if (b?.phase === 'held') {
      if (now - b.down >= HOLD_MS) this.aim(x, y, now);
      return;
    }
    if ((b && b.phase !== 'ready') || !prev || now - prev.now > 420) return;
    if(this.friends.cast.length&&this.friends.target(x,y)&&(!b||b.parked))return;
    const dx = x - prev.x;
    if (Math.abs(dx) < 1.6 || Math.abs(dx) > 165 || Math.abs(dx) < Math.abs(y - prev.y) * .8) return;
    // The ball and its small input window stay above the title bar / taskbar.
    const row = this.rows.find(r => x > r.left && x < r.right && y <= r.top && y >= r.top - (r.floor ? 23 : 17) && Math.abs(prev.y - r.top + 4) < 23);
    if (!row || row.top < 14) return;
    const rolling = b && !b.parked && row === b.row && Math.abs(b.x - prev.x) <= b.r + 20;
    const lo = Math.max(0, Math.floor((Math.min(prev.x,x) - row.left - 5) / row.step));
    const hi = Math.min(row.depth.length - 1, Math.floor((Math.max(prev.x,x) - row.left + 5) / row.step));
    let picked = 0;
    for (let i = lo; i <= hi; i++) picked += row.depth[i] * row.step;
    if (!rolling && picked < 8) return;
    if(b&&!rolling) {
      if(b.row===row&&Math.abs(x-b.x)<b.r+14)return;
      if(this.base?.row===row&&Math.abs(x-this.base.x)<this.base.r+14)return;
      if(this.base)this.burst(this.base.x,this.base.y,7,38);
      this.burst(x,row.top-3,this.reduced?1:4,32);
      this.base=b;
      b.parked=true;
      b.age=0;
    }
    for (let i = lo; i <= hi; i++) row.depth[i] *= .07;
    row.dirty = row.rolled = true;
    const r = Math.min(21, row.width/2, row.top/2, Math.sqrt((rolling ? b.r ** 2 : 42) + picked * .28));
    let cx = clamp(x, row.left + r, row.right - r);
    if(this.base?.row===row) {
      const gap=this.base.r+r+1;
      const sign=Math.sign((rolling?b.x:cx)-this.base.x)||1;
      cx=clamp(this.base.x+sign*Math.max(gap,sign*(cx-this.base.x)),row.left+r,row.right-r);
    }
    this.ball = {x:cx, y:row.top - r, r, row, phase:'ready', age:0, turn:(rolling ? b.turn : 0) + dx / r};
  }

  // Share the single, bounded input target between balls and a snowman
  // under the pointer. A drag never moves this window out of capture.
  target() {
    const b=this.ball;
    if(b?.phase==='held')return {x:b.homeX,y:b.homeY,r:b.r};
    if(this.friends.drag)return this.friends.drag.target;
    const p=this.cursor;
    if (!p) return null;
    if (b?.phase==='ready' && Math.hypot(p.x-b.x,p.y-b.y)<=b.r) return b;
    return this.friends.target(p.x,p.y);
  }

  press(now,x,y) {
    if(now<this.quietUntil||this.friends.drag||this.ball?.phase==='held')return false;
    if(Number.isFinite(x)&&Number.isFinite(y)){
      this.suspendedPoint=null;
      this.cursor={x,y,now};
      this.selectAt(x,y);
    }
    const hit=this.target();
    if(!hit)return false;
    if(hit.m)this.friends.press(hit,this.cursor.x,this.cursor.y,now);
    else Object.assign(hit,{phase:'held',down:now,homeX:hit.x,homeY:hit.y,vx:0,vy:0,moved:now});
    return true;
  }

  aim(x, y, now) {
    const b = this.ball;
    if(b?.phase!=='held')return;
    const dt = Math.max(.012, (now - b.moved) / 1000);
    b.vx = (x - b.x) / dt; b.vy = (y - b.y) / dt;
    b.x = x; b.y = y; b.moved = now;
  }

  release(now, cancel = false) {
    if(this.friends.drag){this.friends.release(now,cancel);return;}
    const b = this.ball;
    if (b?.phase !== 'held') return;
    if (cancel || now - b.down < HOLD_MS) {
      Object.assign(b, {x:b.homeX, y:b.homeY, phase:'ready', age:0,parked:!cancel});
      if(!this.resettle(b)){b.phase='flying';b.vx=b.vy=0;}
      return;
    }
    const snap=this.preview();
    if(snap){this.makeSnowman(snap);return;}
    const recent = now - b.moved < 115;
    const dx = b.x - b.homeX, dy = b.y - b.homeY;
    b.vx = clamp(dx*2.6 + (recent ? b.vx*.46 : 0), -950, 950);
    b.vy = clamp(dy*2.7 + (recent ? b.vy*.44 : 0) - 335, -1000, -160);
    if (Math.abs(b.vx) < 35) b.vx = Math.cos(b.turn) * 145;
    b.phase = 'flying'; b.age = 0;
  }

  burst(x, y, n, power) {
    for (let i=0; i<n && this.fragments.length<110; i++) {
      this.fragments.push({x,y,vx:(this.random()-.5)*power*2.6,vy:-(.1+this.random())*power,
        age:0,life:.42+this.random()*.66,r:1+this.random()*2.4});
    }
  }

  update(dt, now, width, height) {
    const friends=this.friends;
    if(friends.cast.length||friends.shots.length||friends.sparkles.length||friends.fireworks.length)
      friends.step(dt,now,width);
    this.festival.step(dt,width);
    const h = this.head;
    if (h.depth.length) {
      h.age += dt;
      let snow = 0, count = 0;
      for (let i=0; i<h.depth.length; i++) {
        if (h.surface[i] == null) continue;
        // Fine powder fills the gaps between visible flakes.
        h.depth[i] = Math.min(9, h.depth[i] + dt * (.29 + .09 * Math.sin(i * .59)));
        snow += h.depth[i]; count++;
      }
      if (!this.releaseAt && h.age > 8 && snow > count * 4.7 && now >= this.nextShake) {
        this.shake?.();
        this.nextShake = now + 9500;
        this.releaseAt = now + 145;
      }
      if (this.releaseAt && now >= this.releaseAt) {
        for (let i=0; i<h.depth.length; i += Math.max(1,Math.ceil(h.depth.length / 34))) {
          if (h.surface[i] != null) this.burst(h.left + i*h.step, h.surface[i] - h.depth[i], 1, this.reduced ? 56 : 140);
        }
        h.depth.fill(0); h.age = 0; this.releaseAt = 0;
      }
    }
    for (const row of this.rows) {
      for (let i=0;i<row.depth.length;i++) {
        if (row.depth[i]>=row.cap[i]) continue;
        row.depth[i] = Math.min(row.cap[i], row.depth[i]+dt*row.rate[i]);
        row.dirty=true;
      }
    }
    for (let i=this.fragments.length-1;i>=0;i--) {
      const f=this.fragments[i];
      f.age+=dt; f.vy+=440*dt; f.x+=f.vx*dt; f.y+=f.vy*dt;
      if (f.age>=f.life || f.y>height+5) this.fragments.splice(i,1);
    }
    if(!this.ball&&this.base){this.ball=this.base;this.base=null;}
    const b=this.ball;
    if (!b) return;
    b.age+=dt;
    if(b.phase==='held'&&now-b.down>=HOLD_MS&&b.moved===b.down&&this.cursor?.now>b.down) {
      this.aim(this.cursor.x,this.cursor.y,now);
    }
    if (b.phase==='held' && now-b.down>14000) this.release(now,true);
    if (b.phase==='ready' && b.age>(this.base||b.parked?75:40)) { this.burst(b.x,b.y,8,56); this.ball=null; }
    if (b.phase!=='flying') return;
    const x=b.x,y=b.y;
    b.vy+=830*dt;
    b.x+=b.vx*dt; b.y+=b.vy*dt; b.turn+=b.vx*dt/b.r;
    if (b.x<b.r || b.x>width-b.r) { b.x=clamp(b.x,b.r,width-b.r); b.vx*=-.64; }
    if (b.y<b.r) { b.y=b.r; b.vy=Math.abs(b.vy)*.42; }
    if (this.friends.collide(b,x,y) || (b.vy>0 && this.hit(b.x,y+b.r,b.y+b.r,b.r)) || b.y+b.r>=height || b.age>4) {
      this.burst(b.x,b.y,Math.ceil(b.r*1.8),175);
      this.ball=null;
    }
  }
}
