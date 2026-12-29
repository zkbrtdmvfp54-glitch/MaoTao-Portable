// SnowTale's buddy reactions, mittens, tosses and group celebration adapted
// for MaoTao's two-ball snowmen. See SnowTale-LICENSE.txt. All distances are
// canvas CSS pixels. The same simulation drives the desktop and local views.
export const HALF_SPAN=1.58, RISE=4.45;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const times={born:.68,wave:1.22,spin:.76,squash:.59,toss:.84,cheer:.84,unwrap:.78,hit:.55,land:.36};
const gravity=920;

function act(m,action,dir=m.dir) {
  m.action=action;
  m.time=0;
  m.dir=dir;
}

export class SnowFriends {
  constructor(field) {
    this.field=field;
    this.buddies=[];
    this.clear();
  }

  clear() {
    if(this.drag)this.release(0,true);
    this.drag=null;
    this.shots=[];
    this.sparkles=[];
    this.fireworks=[];
    this.nextGame=12;
    this.cast=[...this.buddies,...this.field.snowmen];
  }

  add(next) {
    const f=this.field;
    let style=Math.floor(f.random()*12);
    if(f.snowmen.at(-1)?.style===style)style=(style+1)%12;
    f.snowmen=f.snowmen.filter(m=>Math.abs(m.top-next.top)>m.r*3.55||Math.abs(m.x-next.x)>m.r+next.r);
    if(f.snowmen.length>=8)f.snowmen.shift();
    const m={...next,style,age:0,y:next.top,vy:0,vx:0,dir:1,reaction:0,taps:0,lastTap:-Infinity};
    act(m,'born');
    f.snowmen.push(m);
    this.cast=[...this.buddies,...f.snowmen];
    this.burst(m,6);
  }

  // Spawn only changed counts. Existing dolls keep their location, pose and
  // throw state when a preference is saved or a different toy is added.
  configure(counts) {
    const floor=this.field.rows[0];
    if(!floor)return;
    const {width,top}=floor;
    const r=Math.min(15,top/RISE,width<180?6.9:width<480?9.5:15);
    const capacity=Math.min(18,Math.floor(width/(r*3.3)));
    const next=[];
    for(let n=0;n<3&&next.length<capacity;n++){
      for(let kind=0;kind<6&&next.length<capacity;kind++){
        if(!(counts[kind]>n))continue;
        const id=kind+6*n;
        let m=this.buddies.find(a=>a.id===id);
        if(!m){
          const fraction=[.22,.77,.12,.86,.36,.53][kind]+n*.14;
          let x=clamp(width*(fraction%1),1.6*r,width-1.6*r);
          // Prefer the original spawn point, otherwise the widest free gap.
          const occupied=[...next,...this.field.snowmen].filter(b=>b.top===top);
          if(occupied.some(b=>Math.abs(b.x-x)<(b.r+r)*1.53)){
            const points=[0,...occupied.map(b=>b.x).sort((a,b)=>a-b),width];
            let best=0;
            for(let i=1;i<points.length;i++){
              const gap=points[i]-points[i-1];
              if(gap>best){best=gap;x=points[i]-.5*gap;}
            }
          }
          const sign=[1,-1,1,-1,1,-1][kind]*(n%2?-1:1);
          m={id,kind,r,x,y:top,top,dir:sign,age:0,time:0,vy:0,vx:0,
            reaction:0,taps:0,lastTap:-Infinity,stride:0,walk:sign,
            speed:([46,38,48,44,40,52][kind]-4+9*this.field.random())*(r/15),
            pause:0,turnIn:2+this.field.random()*5};
          act(m,'born');
        }
        if(m.r!==r){m.speed*=r/m.r;m.r=r;}
        m.x=clamp(m.x,HALF_SPAN*r,width-HALF_SPAN*r);
        next.push(m);
      }
    }
    this.buddies=next;
    this.cast=[...next,...this.field.snowmen];
    if(this.drag&&!this.cast.includes(this.drag.target.m))this.drag=null;
    this.shots=this.shots.filter(s=>this.cast.includes(s.source)&&(!s.target||this.cast.includes(s.target)));
    if(!this.cast.length){this.sparkles=[];this.fireworks=[];}
  }

  stroll(m,dt,now) {
    const f=this.field,p=f.cursor;
    if(m.kind==null||f.reduced||f.ball?.phase==='held')return;
    if(p&&now-p.now<1200&&Math.hypot(m.x-p.x,m.y-m.r*1.5-p.y)<m.r*2.2)return;
    const ledge=f.rows.find(r=>r.top===m.top&&m.x>=r.left&&m.x<=r.right);
    if(!ledge)return;
    const left=ledge.left+HALF_SPAN*m.r,right=ledge.right-HALF_SPAN*m.r;
    if(right-left<m.r*.55)return;
    const gift=f.festival.findGift(m,ledge);
    if(gift!=null){
      m.walk=gift>=m.x?1:-1;
      m.pause=0;
      m.turnIn=2;
    }else if(m.pause>0){m.pause-=dt;return;}
    const dx=m.speed*Math.min(dt,.16)*(gift!=null?1.65:1);
    m.stride+=dx/m.r*3.8;
    m.x+=m.walk*dx;
    m.turnIn-=dt;
    if(m.x<left||m.x>right||m.turnIn<=0){
      m.x=clamp(m.x,left,right);
      m.walk*=-1;
      m.turnIn=2+f.random()*6;
      m.pause=.3+f.random()*1.9;
      if(f.random()<.34)act(m,'wave',m.walk);
    }
    m.dir=m.walk;
  }

  // SnowScene+Buddies.swift, stepBuddies. Greet on meeting and head
  // apart. Never push a user's snowman or interrupt pointer capture.
  greet(){
    const held=this.drag?.target.m;
    for(const a of this.buddies){
      if(a===held||a.falling)continue;
      for(const b of this.cast){
        if(a===b||b===held||b.falling||b.top!==a.top)continue;
        const direction=b.x>=a.x?1:-1;
        const gap=Math.abs(a.x-b.x);
        const span=1.17*(a.r+b.r);
        if(gap>=span)continue;
        const row=this.field.rows.find(r=>r.top===a.top&&r.left<=a.x&&r.right>=a.x);
        if(!row||b.x<row.left||b.x>row.right||row.width<HALF_SPAN*2*a.r)continue;
        const push=(span-gap)*(b.kind==null?1:.61);
        a.x=clamp(a.x-direction*push,row.left+HALF_SPAN*a.r,row.right-HALF_SPAN*a.r);
        a.walk=-direction;
        if(b.kind!=null)b.walk=direction;
        if(a.action||b.action||a.age<(a.peerAfter||0)||b.age<(b.peerAfter||0))continue;
        a.peerAfter=a.age+10+6*this.field.random();
        b.peerAfter=b.age+10+6*this.field.random();
        this.burst(a,5);this.burst(b,4);
        act(a,'cheer',direction);act(b,'cheer',-direction);
      }
    }
  }

  // The active hit area is just a single small circle on the head or
  // belly, never the full overlay. Keep it still throughout pointer capture.
  target(x,y) {
    if(this.drag)return this.drag.target;
    const group=this.cast;
    for(let i=group.length-1;i>=0;i--){
      const m=group[i];
      if(m.falling || Math.abs(m.x-x)>m.r*1.18)continue;
      const cy=m.y-m.r*(y<m.y-1.4*m.r?2.18:.82);
      const r=clamp(m.r*1.1,5,23);
      if(Math.hypot(x-m.x,y-cy)<=r)return {m,x:m.x,y:cy,r};
    }
    return null;
  }

  press(target,x,y,now) {
    const {m}=target;
    this.drag={target,x,y,fromX:m.x,fromY:m.y,down:now,moved:now,active:false};
  }

  move(x,y,now) {
    const d=this.drag, m=d.target.m;
    if(!d.active&&Math.hypot(x-d.x,y-d.y)<4)return;
    if(!d.active){
      d.active=true;
      m.action=null;
      m.taps=0;
    }
    const {width,top}=this.field.rows[0];
    const nx=clamp(d.fromX+x-d.x,HALF_SPAN*m.r,width-HALF_SPAN*m.r);
    const ny=clamp(d.fromY+y-d.y,RISE*m.r,top);
    const dt=Math.max(.016,(now-d.moved)/1000);
    m.vx=clamp((nx-m.x)/dt,-780,780);
    m.vy=clamp((ny-m.y)/dt,-740,740);
    m.x=nx; m.y=ny; d.moved=now;
  }

  release(now,cancel) {
    const d=this.drag, m=d.target.m;
    this.drag=null;
    if(!cancel&&!d.active){
      this.tap(m,now);
      return;
    }
    if(cancel){m.x=d.fromX;m.y=d.fromY;}
    const carry=cancel?0:clamp(1-(now-d.moved)/115,0,1);
    m.vx*=.56*carry;
    m.vy*=.55*carry;
    m.top=this.support(m,m.y);
    m.falling=true;
    m.thrown=d.active&&!cancel;
    m.chute=0;
  }

  support(m,y) {
    let top=this.field.rows[0].top;
    for(const row of this.field.rows){
      if(row.top<top&&row.top>=y-2&&row.top>=m.r*RISE&&
         m.x>=row.left+m.r && m.x<=row.right-m.r)top=row.top;
    }
    return top;
  }

  settle(width,floor) {
    const held=this.drag;
    for(const m of this.cast){
      m.r=Math.min(m.r,width/(2*HALF_SPAN),floor/RISE);
      m.x=clamp(m.x,HALF_SPAN*m.r,width-HALF_SPAN*m.r);
      m.y=Math.min(floor,m.y);
      if(held?.target.m===m&&held.active)continue;
      m.top=this.support(m,m.y);
      if(m.y!==m.top&&!m.falling){
        m.falling=true;
        m.action=null;
      }
    }
  }

  burst(m,n,hearts=true) {
    if(this.field.reduced)return;
    const rnd=this.field.random;
    for(let i=0;i<n&&this.sparkles.length<64;i++) {
      const a=(i+rnd())*Math.PI*2/n;
      this.sparkles.push({x:m.x,y:m.y-m.r*1.94,age:0,life:.52+rnd()*.52,
        vx:Math.cos(a)*m.r*(2.7+rnd()*2),vy:m.r*(Math.sin(a)*3.8-2.8),
        r:clamp(m.r*(.16+rnd()*.19),2,7),angle:a,heart:hearts&&i%3===0});
    }
  }

  peer(m) {
    let best,dist=Infinity;
    for(const other of this.cast){
      if(m===other||other.falling||other===this.drag?.target.m)continue;
      const d=Math.hypot(m.x-other.x,m.y-other.y);
      if(d>m.r+other.r&&d<dist&&d<515){best=other;dist=d;}
    }
    return best;
  }

  tap(m,now) {
    if(now-m.lastTap>2000)m.taps=0;
    m.lastTap=now;
    if(++m.taps===3){
      m.taps=0;
      if(!this.field.reduced){
        this.fireworks.length=0;
        const random=this.field.random,scale=m.r/15;
        for(let i=0;i<18;i++){
          const angle=i*Math.PI/9+random()*.2-.1, dist=(42+random()*34)*scale;
          this.fireworks.push({age:0,x:m.x,y:m.y-52*scale,dx:Math.cos(angle)*dist,
            dy:Math.sin(angle)*dist-10*scale,r:(2.2+1.6*random())*scale,color:i%4});
        }
      }
      for(const other of this.cast){
        if(other.falling)continue;
        act(other,'cheer');
        this.burst(other,other===m?18:8);
      }
      return;
    }
    const action=['spin','squash','toss'][m.reaction++%3];
    const dir=Math.sign((this.peer(m)?.x??this.field.rows[0].width/2)-m.x)||1;
    act(m,action,dir);
    if(action==='spin')this.burst(m,9);
    if(action==='squash'&&!this.field.reduced)this.field.burst(m.x,m.y,12,86);
  }

  // A mitten's little projectile is decorative. It can never replace a
  // player's ball, change powder depth, or create a native input window.
  toss(m) {
    const target=this.peer(m);
    const x=m.x+m.dir*m.r, y=m.y-1.68*m.r;
    const right=this.field.rows[0].width;
    const tx=target?.x??clamp(x+m.dir*m.r*7,5,right-5);
    const ty=target?target.y-1.92*target.r:m.y;
    const life=clamp(.34+Math.abs(tx-x)*.0014,.4,.91);
    if(this.shots.length<8)this.shots.push({x,y,tx,ty,source:m,target,life,age:0,
      arc:Math.min(78,Math.min(y,ty)-4,life*92),r:Math.max(2.5,m.r*.23)});
  }

  impact(m) {
    if(m.falling||this.drag?.target.m===m)return;
    act(m,'hit');
    this.burst(m,6,false);
  }

  // Segment test: a fast throw should not tunnel through a tiny snowman.
  collide(ball,x0,y0) {
    const dx=ball.x-x0,dy=ball.y-y0;
    for(const m of this.cast) {
      const x=m.x-x0, y=m.y-1.8*m.r-y0;
      const t=clamp((x*dx+y*dy)/(dx*dx+dy*dy||1),0,1);
      if(Math.hypot(x-t*dx,y-t*dy)>ball.r+m.r*1.32)continue;
      this.impact(m);
      return true;
    }
    return false;
  }

  step(dt,now,width) {
    const f=this.field,d=this.drag;
    if(d&&now-d.down>14000)this.release(now,true);
    for(const m of this.cast){
      m.age+=dt;
      if(this.drag?.target.m===m)continue;
      if(m.falling){
        // Limit the step on background WebViews and test the first ledge
        // crossed on the way down, even after a window disappears.
        for(let left=Math.min(dt,1.5);left>0&&m.falling;left-=.025){
          const h=Math.min(.025,left), side=HALF_SPAN*m.r;
          m.x+=m.vx*h;
          if(m.x<side||m.x>width-side){
            m.x=clamp(m.x,side,width-side); m.vx*=-.55;
          }
          m.vy+=gravity*h;
          m.top=this.support(m,m.y);
          if(!f.reduced&&m.thrown&&(m.chute||m.vy>130&&m.top-m.y>m.r*6&&m.y>m.r*5.5)){
            m.chute=(m.chute||0)+h;
            m.vy=Math.min(94,m.vy);
            m.vx*=1-h*2;
            m.x=clamp(m.x+Math.sin(m.chute*4)*24*h,side,width-side);
          }
          m.y+=m.vy*h;
          if(m.y<RISE*m.r){m.y=RISE*m.r;m.vy=Math.abs(m.vy)*.36;}
          if(m.y>=m.top&&m.vy>=0){
            if(m.vy>145&&!f.reduced)f.burst(m.x,m.top-2,10,Math.min(96,m.vy*.22));
            m.y=m.top; m.vx=m.vy=0; m.falling=m.thrown=false; m.chute=0;
            act(m,'land');
          }
        }
        continue;
      }
      const prev=m.time;
      m.time+=dt;
      if(m.action==='toss'&&prev<.36&&m.time>=.36&&!f.reduced)this.toss(m);
      if(m.action&&m.time>=times[m.action])m.action=null;
      if(!m.action)this.stroll(m,dt,now);
      if(!m.action&&!f.reduced&&f.cursor&&now-f.cursor.now<450&&
         Math.hypot(f.cursor.x-m.x,f.cursor.y-m.y+2*m.r)<m.r*3.6&&m.age>=(m.nextWave||0)){
        m.nextWave=m.age+5;
        act(m,'wave',f.cursor.x>=m.x?1:-1);
      }
    }
    if(!f.reduced&&this.buddies.length)this.greet();
    if(!f.reduced&&this.cast.length>1&&(this.nextGame-=dt)<=0){
      this.nextGame=14+f.random()*13;
      const a=this.cast[Math.floor(f.random()*this.cast.length)];
      const b=this.peer(a);
      if(b&&!b.action&&!a.falling&&!a.action&&!d&&!f.ball)act(a,'toss',b.x<a.x?-1:1);
    }
    for(let i=this.shots.length-1;i>=0;i--){
      const s=this.shots[i];
      s.age+=dt;
      if(s.age<s.life&&!f.reduced)continue;
      this.shots.splice(i,1);
      if(!f.reduced){
        f.burst(s.tx,s.ty,6,54);
        if(s.target&&Math.hypot(s.target.x-s.tx,s.target.y-s.target.r*1.92-s.ty)<s.target.r*1.5)
          this.impact(s.target);
      }
    }
    for(let i=this.sparkles.length-1;i>=0;i--){
      const p=this.sparkles[i];
      p.age+=dt;
      if(p.age>=p.life||f.reduced)this.sparkles.splice(i,1);
      else{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=88*dt;}
    }
    for(let i=this.fireworks.length-1;i>=0;i--){
      if((this.fireworks[i].age+=dt)>.65||f.reduced)this.fireworks.splice(i,1);
    }
  }
}
