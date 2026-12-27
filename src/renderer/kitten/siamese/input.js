// Type-neutral port of CatCursor-Siamese Input.swift. See LICENSE.txt.
export class DragGestureState {
  constructor(){this.origin=null;this.start=0;this.dragging=false}
  sample(point,down,time) {
    if(!down){this.origin=null;this.dragging=false;return false}
    if(this.origin){
      const d=Math.hypot(point.x-this.origin.x,point.y-this.origin.y),elapsed=time-this.start;
      if(elapsed>=.22||(elapsed>=.14&&d>=4)||d>=12)this.dragging=true;
    }else{this.origin={...point};this.start=time}
    return this.dragging;
  }
}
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
