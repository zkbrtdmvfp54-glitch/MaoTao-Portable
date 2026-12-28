// Same 32×32 shape and 16,16 hotspot for CSS cursors, desktop assets and previews.
// Coordinates below are CSS pixels. Only the pose clock consumes elapsed time.
const LambPointer=(()=>{
  const colors=[
    ['#24242a','墨黑'],['#ffffff','雪白'],['#fa4144','朱红'],
    ['#ffce26','明黄'],['#25cb74','草绿'],['#3788ff','天蓝']
  ];
  const sizes=[32,48,64,80,96],key='lamb.pointer.v1';
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  const valid=(i,max)=>Number.isInteger(i)&&i>=0&&i<max;
  const prefs={color:0,size:48,bar:'walk'};
  try{
    const o=JSON.parse(localStorage.getItem(key));
    if(valid(o?.color,6))prefs.color=o.color;
    if(sizes.includes(o?.size))prefs.size=o.size;
    if(o?.bar==='hide')prefs.bar='hide';
  }catch{}
  function set(update){
    if(valid(update.color,6))prefs.color=update.color;
    if(sizes.includes(update.size))prefs.size=update.size;
    if(['hide','walk'].includes(update.bar))prefs.bar=update.bar;
    try{localStorage.setItem(key,JSON.stringify(prefs))}catch{}
  }
  function dot(c,x,y,color=prefs.color,size=prefs.size){
    const r=2.56+clamp((size-32)/64,0,1)*1.53;
    const dark='#22232e',pale='#ffffff',light=color===1||color===3||color===4;
    const disc=(R,col)=>{
      c.beginPath();c.arc(Math.floor(x)+.5,Math.floor(y)+.5,R,0,Math.PI*2);c.fillStyle=col;c.fill();
    };
    disc(r+1.9,light?pale:dark);disc(r+1,light?dark:pale);disc(r,colors[color][0]);
  }
  const lut=new Map();
  function png(color=prefs.color,size=prefs.size){
    const k=color+'-'+size;
    if(!lut.has(k)){
      const cv=document.createElement('canvas');cv.width=cv.height=32;
      dot(cv.getContext('2d'),16,16,color,size);lut.set(k,cv.toDataURL());
    }
    return lut.get(k);
  }
  function cursor(color=prefs.color,size=prefs.size){
    return 'url("'+png(color,size)+'") 16 16, crosshair';
  }
  function swatches(host,change){
    const selected=()=>{
      for(const b of host.children){
        const i=+b.dataset.pin;
        b.setAttribute('aria-pressed',String(prefs.color===i));
      }
    };
    colors.forEach(([color,name],i)=>{
      const b=document.createElement('button');
      b.type='button';b.style.setProperty('--pin-ink',color);b.title=name;
      b.setAttribute('aria-label',name+'圆点');b.dataset.pin=i;
      b.onclick=()=>{set({color:i});selected();change(i)};
      host.appendChild(b);
    });
    selected();return selected;
  }
  // The body keeps a fixed gap to the tip. At the upper edge, place it
  // below the tip. Clamping depends on this input only, never the last frame.
  function anchor(x,y,w,h,size){
    const side=Math.min(w/2,.626*size+3),top=Math.min(h*.54,.738*size+4);
    const bottom=Math.min(h-top,.606*size+3),lift=.49*size+8,drop=top+7;
    const Y=y>=top+lift?y-lift:y+drop;
    let X=x;
    const fixed=clamp(Y,top,h-bottom);
    if(Math.abs(fixed-y)<size*.45)X+=x<w*.5?side+4:-side-4;
    return [clamp(X,side,w-side),fixed];
  }
  // A compositor layer is positioned directly by the event. No transition,
  // lerp, follow queue, timeout or wait for the next pose render.
  class Sprite {
    constructor(host){
      const el=this.el=document.createElement('canvas');
      el.className='lambSprite';el.setAttribute('aria-hidden','true');
      el.style.cssText='position:absolute;left:0;top:0;right:auto;bottom:auto;pointer-events:none;will-change:transform;transform-origin:0 0;transition:none;display:none';
      this.host=host;host.appendChild(el);
      this.c=el.getContext('2d',{willReadFrequently:true});
      this.half=0;this.shown=false;this.lastStamp=-Infinity;
    }
    resize(size,w,h){
      this.size=size;this.w=w;this.h=h;
      const half=this.half=Math.ceil(Math.max(77,size*1.16));
      const ratio=Math.min(2,window.devicePixelRatio||1);
      const W=Math.ceil(2*half*ratio);
      if(this.el.width!==W||this.el.height!==W){
        this.el.width=this.el.height=W;
        this.el.style.width=this.el.style.height=(2*half)+'px';
      }
      this.c.setTransform(W/(2*half),0,0,W/(2*half),0,0);
    }
    place(x,y){
      this.x=x;this.y=y;
      this.el.style.transform='translate3d('+(x-this.half)+'px,'+(y-this.half)+'px,0)';
      if(!this.shown){this.el.style.display='block';this.shown=true}
    }
    move(x,y,stamp=0){
      if(stamp&&stamp<this.lastStamp)return false;
      if(stamp)this.lastStamp=stamp;
      this.pointerX=x;this.pointerY=y;
      this.place(...anchor(x,y,this.w,this.h,this.size));return true;
    }
    hide(){
      this.el.style.display='none';this.shown=false;this.lastStamp=-Infinity;
    }
    clear(){
      const d=this.half;this.c.clearRect(0,0,2*d,2*d);
      const L=d-this.x,T=d-this.y;
      return {c:this.c,x:d,y:d,viewport:[Math.max(1,L+3),Math.max(1,T+3),Math.min(2*d-1,L+this.w-3),Math.min(2*d-1,T+this.h-3)]};
    }
  }
  // A taskbar is a reserved strip. The simulated taskbar uses the bottom
  // edge; a window host may pass the monitor work-area edge on any side.
  function patrol(edge,w,h,size,origin,direction,elapsed){
    const vertical=edge==='left'||edge==='right';
    const margin=.64*size+4,D=vertical?h:w,run=Math.max(1,D-2*margin);
    const u=clamp(origin-margin,0,run)+Math.max(0,elapsed)*(size*1.52+32)*direction;
    const t=((u%(2*run))+2*run)%(2*run),k=t<=run?1:-1;
    const x=margin+(t<=run?t:2*run-t),sign=direction*k;
    if(vertical)return {x:edge==='left'?margin:w-margin,y:x,dir:sign};
    return {x,y:edge==='top'?.74*size+5:h-(.463*size+6),dir:sign};
  }
  return {colors,sizes,prefs,set,swatches,dot,png,cursor,anchor,Sprite,patrol};
})();
