// All collision calculations are in board units. The dotted preview and the
// travelling paw use the exact same polyline, even when a wall is banked.
export const RADIUS=15, WIDTH=300, ROW=Math.sqrt(3)*RADIUS;
export const ORIGIN=Object.freeze({x:150,y:338}), LIMIT=301, MISSES=5;
const COLS=10;
const point=(x,y)=>({x,y});
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const row=id=>Math.floor(id/COLS);
const column=id=>id%COLS;
const key=(x,y)=>y*COLS+x;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));

export class BubbleBoard {
  constructor(random=Math.random,ticket=null){
    this.random=ticket?.random??random;
    this.stage=ticket?.stage;
    this.pressure=this.stage?.pressure??MISSES;
    this.grid=ticket?.grid??new Map();
    this.stars=ticket?.stars??new Set();
    this.ice=ticket?.ice??new Set();
    this.flares=ticket?.flares??new Set();
    this.startingStars=this.stars.size;
    this.phase=this.combo=this.shots=this.score=this.misses=this.cleared=0;
    this.result='';
    if(!ticket)for(let y=0;y<5;y++)this.fillRow(y);
    this.current=this.nextColor();
    this.next=this.nextColor(this.current);
  }
  offset(y){return (y+this.phase)&1}
  pos(id){
    const y=row(id);
    return point((1+this.offset(y)+2*column(id))*RADIUS,RADIUS+ROW*y);
  }
  neighbors(id){
    const y=row(id),x=column(id),d=this.offset(y);
    const out=[];
    for(const [a,b] of [[x-1,y],[x+1,y],[x+d-1,y-1],[x+d,y-1],[x+d-1,y+1],[x+d,y+1]]){
      if(a>=0&&b>=0&&a<COLS-this.offset(b))out.push(key(a,b));
    }
    return out;
  }
  fillRow(y){
    // Short runs give the first round obvious targets. Avoid one enormous
    // random colour spanning an entire edge.
    let prev=-1;
    const count=this.stage?.colors||4;
    for(let x=0;x<COLS-this.offset(y);){
      const color=(prev+1+Math.floor(this.random()*(prev===-1?count:count-1)))%count;
      const n=this.random()<.22?1:2+Math.floor(this.random()*2);
      for(let i=0;i<n&&x<COLS-this.offset(y);i++,x++)this.grid.set(key(x,y),color);
      prev=color;
    }
  }
  nextColor(avoid=-1){
    let colors=[...new Set(this.grid.values())];
    if(this.stage){
      // Favour colours a player can actually reach. Only draw from the
      // remaining lattice, including when a top row was added by pressure.
      const exposed=new Set();
      for(const [i,tint] of this.grid)if(this.neighbors(i).some(n=>n>i&&!this.grid.has(n)))exposed.add(tint);
      if(exposed.size&&this.random()<.92)colors=[...exposed];
    }
    if(colors.length>1&&colors.includes(avoid)&&this.random()<.78)colors.splice(colors.indexOf(avoid),1);
    return colors[Math.floor(this.random()*colors.length)]??0;
  }
  swap(){
    if(!this.result)[this.current,this.next]=[this.next,this.current];
  }
  // Cast a swept circle against the ceiling, two side rails and the board.
  // Line segments are exact, so frame drops can't skip a contact.
  trace(x,y){
    if(this.result||!Number.isFinite(x)||!Number.isFinite(y)||y>=ORIGIN.y)return null;
    const angle=clamp(Math.atan2(x-ORIGIN.x,ORIGIN.y-y),-1.14,1.14);
    let vx=Math.sin(angle),vy=-Math.cos(angle);
    const line=[ORIGIN],lens=[];
    let total=0;
    for(let bounce=0;bounce<6;bounce++){
      const from=line.at(-1);
      const side=Math.abs(vx)<1e-8?Infinity:((vx>0?WIDTH-RADIUS:RADIUS)-from.x)/vx;
      const top=(RADIUS-from.y)/vy;
      let first=Math.min(side,top),touch=-1;
      for(const id of this.grid.keys()){
        const p=this.pos(id),a=p.x-from.x,b=p.y-from.y,along=a*vx+b*vy;
        if(along<=0)continue;
        const offset=a*vy-b*vx;
        const sq=4*RADIUS*RADIUS-offset*offset;
        if(sq<=0)continue;
        const entry=along-Math.sqrt(sq);
        if(entry>=-.001&&entry<first){first=Math.max(0,entry);touch=id;}
      }
      const hit=point(from.x+vx*first,from.y+vy*first);
      line.push(hit);total+=first;lens.push(total);
      if(touch===-1&&side<top){vx=-vx;continue}
      const candidates=touch===-1?Array.from({length:COLS-this.offset(0)},(_,k)=>k):this.neighbors(touch);
      let best=Infinity,cell=-1;
      for(const id of candidates){
        if(this.grid.has(id))continue;
        const d=dist(hit,this.pos(id));
        if(d<best){best=d;cell=id}
      }
      if(cell<0)return null;
      const end=this.pos(cell);
      total+=dist(end,hit);line.push(end);lens.push(total);
      return {line,lens,total,cell,color:this.current};
    }
    return null;
  }
  // The same flood search finds a colour group and, after a pop, the
  // remaining bubbles supported by the top row (irrespective of colour).
  flood(seeds,match){
    const seen=new Set(seeds);
    for(const id of seen)for(const near of this.neighbors(id)){
      if(!seen.has(near)&&this.grid.has(near)&&(match===undefined||match===this.grid.get(near)))seen.add(near);
    }
    return seen;
  }
  land(plan){
    if(this.result||!plan||this.grid.has(plan.cell)||plan.color!==this.current)return null;
    const popped=[],fallen=[],cracked=[],flashed=[];
    const before=this.stars.size;
    const take=(id,list)=>{
      list.push({...this.pos(id),color:this.grid.get(id)});
      this.grid.delete(id);
      this.ice.delete(id);this.stars.delete(id);this.flares.delete(id);
    };
    let pushed=false;
    this.grid.set(plan.cell,this.current);
    this.shots++;
    const group=this.flood([plan.cell],this.current);
    if(group.size>=3){
      // Every flare fires once. Expand the blast before damaging ice so
      // hitting the same protected bubble twice in one volley is still one hit.
      for(const id of group)if(this.flares.has(id)){
        flashed.push(this.pos(id));
        for(const other of this.neighbors(id))if(this.grid.has(other))group.add(other);
      }
      for(const id of group){
        if(this.ice.delete(id)){cracked.push(this.pos(id));continue}
        take(id,popped);
      }
      const anchored=this.flood([...this.grid.keys()].filter(id=>row(id)===0));
      for(const id of this.grid.keys())if(!anchored.has(id))take(id,fallen);
      this.score+=cracked.length*15+flashed.length*35+(before-this.stars.size)*50;
      this.combo++;
      this.cleared+=popped.length+fallen.length;
      this.score+=(popped.length*10+fallen.length*20)*Math.min(this.combo,5);
      if(this.combo%3===0)this.misses=Math.max(0,this.misses-1);
    }else{
      this.combo=0;
      if(++this.misses>=this.pressure){
        this.misses=0;
        this.grid=new Map([...this.grid].map(([id,color])=>[id+COLS,color]));
        for(const k of ['stars','ice','flares'])this[k]=new Set([...this[k]].map(id=>id+COLS));
        this.phase^=1;this.fillRow(0);pushed=true;
      }
    }
    if(!this.grid.size||(this.stage?.rescue&&!this.stars.size))this.result='win';
    else if(this.stage&&this.shots>=this.stage.limit)this.result='out';
    else if([...this.grid.keys()].some(id=>this.pos(id).y+RADIUS>LIMIT))this.result='out';
    else{
      this.current=[...this.grid.values()].includes(this.next)?this.next:this.nextColor();
      this.next=this.nextColor(this.current);
    }
    return {popped,fallen,pushed,flashed,cracked,rescued:before-this.stars.size,result:this.result};
  }
}

export function along(plan,distance){
  const {line,lens}=plan;
  for(let i=0;i<lens.length;i++)if(distance<lens[i]){
    const a=line[i],b=line[i+1],d=lens[i]-(lens[i-1]||0);
    const f=1-(lens[i]-distance)/Math.max(d,.00001);
    return point(a.x+f*(b.x-a.x),a.y+f*(b.y-a.y));
  }
  return line.at(-1);
}
