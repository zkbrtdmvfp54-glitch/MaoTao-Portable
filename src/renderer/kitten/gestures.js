// Work with relative pointer deltas before the cat's pursuit, edge limits or
// speed preference smooth them out. Do not retain any screen coordinates.
export class PointerTurns {
  constructor(){this.reset()}
  reset(){
    this.steps=[];this.x=this.y=0;this.last=-10;this.at=-10;
    this.legX=this.legY=0;this.reversals=[];this.petted=false;
  }
  sample(dx,dy,time){
    if(!Number.isFinite(dx+dy+time)||Math.hypot(dx,dy)>560){this.reset();return ''}
    if(!dx&&!dy)return '';
    if(time-this.last>.24||time<this.last)this.reset();
    this.last=time;
    this.x+=dx;this.y+=dy;
    if(Math.hypot(this.x,this.y)<5||time-this.at<.007)return '';
    const x=this.x,y=this.y;
    this.x=this.y=0;this.at=time;
    const steps=this.steps;
    steps.push({x,y,d:Math.hypot(x,y),time});
    while(steps.length>240||time-steps[0].time>2.1)steps.shift();

    // The signed area enclosed by a short path and its closing chord detects
    // a real loop in either direction. A straight return or a noisy zig-zag
    // has very little enclosed area even if it ends exactly where it started.
    let u=0,v=0,length=0,area=0;
    for(let i=steps.length-1;i>=0;i--){
      const a=steps[i],dt=time-a.time;
      area+=u*a.y-v*a.x;u+=a.x;v+=a.y;length+=a.d;
      if(length<122||dt<.10||dt*119>length||steps.length-i<6)continue;
      const squared=length*length;
      if(u*u+v*v<.0324*squared&&Math.abs(area)>.102*squared){
        this.reset();return 'dizzy';
      }
    }

    // Count strokes, not individual direction flips in a few jittery pixels.
    const previous=Math.hypot(this.legX,this.legY);
    const reverse=previous>=18&&x*this.legX+y*this.legY<-.48*previous*Math.hypot(x,y);
    if(reverse){
      this.legX=x;this.legY=y;
      this.reversals.push(time);
    }else{
      this.legX+=x;this.legY+=y;
    }
    while(this.reversals.length&&time-this.reversals[0]>1.16)this.reversals.shift();
    if(this.reversals.length>=5){this.reset();return 'dizzy'}
    if(this.reversals.length>=3&&!this.petted){this.petted=true;return 'purr'}
    if(this.reversals.length<2)this.petted=false;
    return '';
  }
}
