// Type-neutral port of CatCursor-Siamese Input.swift. See LICENSE.txt.
export class CatFollower {
  constructor(){this.point=null;this.previous=0}
  advance(target,time,speed=2000,dragging=false){
    const dt=Math.min(.05,Math.max(0,time-this.previous));
    this.previous=time;
    const source=this.point;
    if(source&&!dragging&&speed<2500){
      const dx=target.x-source.x,dy=target.y-source.y;
      const distance=Math.hypot(dx,dy),travel=Math.max(300,speed)*dt;
      if(distance>travel){
        return this.point={x:source.x+dx*travel/distance,y:source.y+dy*travel/distance};
      }
    }
    return this.point={...target};
  }
}
