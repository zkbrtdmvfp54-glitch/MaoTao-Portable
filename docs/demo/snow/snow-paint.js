// One renderer for the pet-sized layer and the separate desktop overlay.
export function snowPainter(ctx, field) {
  const particles = [];
  let width, height;
  function reset(f, initial = false) {
    f.x = Math.random() * width;
    f.y = initial ? Math.random() * height : -9;
    f.r = .9 + Math.random()**2 * 2.45;
    f.phase = Math.random() * 6.28;
    f.speed = 24 + f.r * 18;
  }
  function resize(w, h, count, dpr) {
    width=w; height=h;
    ctx.canvas.width=Math.round(width*dpr);
    ctx.canvas.height=Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    particles.length=0;
    for (let i=0; i<count; i++) {
      const f={};
      reset(f,true);
      particles.push(f);
    }
  }
  function dot(x,y,r,alpha) {
    ctx.globalAlpha = alpha;
    ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
  }

  // Reuse the stable contours after snow has settled. Rolling carves the
  // bank immediately, while slow accumulation needs just a few updates a second.
  const contours=new WeakMap();
  function driftPaths(row,now) {
    const old=contours.get(row);
    if (old && (!row.dirty || (!row.rolled && now-old.time<110))) return old;
    const {step,left,depth,top,floor}=row;
    const body=new Path2D(), crest=new Path2D(), glow=new Path2D();
    const contact=new Path2D(), crystals=new Path2D(), hollows=new Path2D();
    const tint=ctx.createLinearGradient(0,top-(floor?15:9),0,top+1);
    tint.addColorStop(0,'#ffffff');
    tint.addColorStop(.45,'#f5faff');
    tint.addColorStop(.8,'#daeaf9');
    tint.addColorStop(1,'#a7c4db');
    for (let i=0;i<depth.length;) {
      if (depth[i]<.25) { i++; continue; }
      const start=i;
      while (i<depth.length && depth[i]>=.25) i++;
      const x0=left+start*step, x1=left+i*step;
      const y0=top-(floor && start===0 ? depth[start] : 0);
      const y1=top-(floor && i===depth.length ? depth[i-1] : 0);
      body.moveTo(x0,top+.55); body.lineTo(x0,y0);
      crest.moveTo(x0,y0); glow.moveTo(x0,y0);
      contact.moveTo(x0,top+.65); contact.lineTo(x1,top+.65);
      for(let j=start;j<i;j++) {
        const x=left+(j+.5)*step, y=top-depth[j];
        const ny=j+1<i ? top-(depth[j]+depth[j+1])*.5 : y1;
        body.quadraticCurveTo(x,y,x+step*.5,ny);
        crest.quadraticCurveTo(x,y,x+step*.5,ny);
        const lift=Math.min(3,depth[j]*(.15+.08*Math.sin(j*.37)));
        glow.quadraticCurveTo(x,y+lift,x+step*.5,ny+lift);
        if (depth[j]<2.8) continue;
        // A fixed grain pattern stays still as the bank grows beneath it.
        const seed=Math.imul(j+101,0x45d9f3b)>>>0;
        const cx=x+(((seed>>>12)&15)/15-.5)*step*.76;
        const cy=top-depth[j]*(.25+.5*((seed>>>7)&31)/31);
        const r=.32+(seed&15)/24, grain=seed&64 ? crystals : hollows;
        grain.moveTo(cx+r,cy); grain.arc(cx,cy,r,0,Math.PI*2);
      }
      body.lineTo(x1,top+.55);
      body.closePath();
    }
    const paths={body,crest,glow,contact,crystals,hollows,tint,time:now};
    contours.set(row,paths);
    row.dirty=row.rolled=false;
    return paths;
  }
  function paintDrift(row,now) {
    const {body,crest,glow,contact,crystals,hollows,tint}=driftPaths(row,now);
    ctx.save();
    ctx.globalAlpha=1;
    ctx.lineJoin='round';
    ctx.lineWidth=1.8;
    ctx.strokeStyle='rgba(42,78,110,.28)';
    ctx.stroke(contact);
    ctx.fillStyle=tint; ctx.fill(body);
    ctx.lineWidth=1.2;
    ctx.strokeStyle='rgba(160,193,221,.55)';
    ctx.stroke(crest);
    ctx.clip(body);
    ctx.lineWidth=2.8; ctx.strokeStyle='rgba(255,255,255,.72)'; ctx.stroke(glow);
    ctx.fillStyle='rgba(93,140,178,.19)'; ctx.fill(hollows);
    ctx.fillStyle='rgba(255,255,255,.92)'; ctx.fill(crystals);
    ctx.lineWidth=1.65; ctx.strokeStyle='#fff'; ctx.stroke(crest);
    ctx.restore();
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
  function paint(dt,now) {
    ctx.fillStyle='#fcfdff';
    for (const f of particles) {
      const before = f.y;
      f.y += f.speed * dt * (field.reduced ? .52:1);
      f.x += Math.sin(f.phase+now*.0009)*dt*14;
      if (f.x<0) f.x+=width;
      if (f.x>width) f.x-=width;
      if (field.hit(f.x,before+f.r,f.y+f.r,f.r) || f.y>height+5) { reset(f); continue; }
      dot(f.x,f.y,f.r,.28+.18*f.r);
    }
    for (const row of field.rows) paintDrift(row,now);
    if (field.head.depth.length) paintBank(field.head);
    for (const f of field.fragments) dot(f.x,f.y,f.r,1-f.age/f.life);
  }
  return {resize, paint, dot};
}
