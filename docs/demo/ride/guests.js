/* Rigged in Blender, composited on the same 2D surface on every graphics path. */
(function(host){
'use strict';
const source=new URL('art/cast/',document.currentScript.src),book=host.RideCast;
const animation={mochi:.69,taffy:.65,acorn:.6,bolt:.575,mint:.76,puff:.68,
  lantern:.84,bat:.53,comet:.6,fairy:.71,stack:1.17,dolls:1.29};
const cache=new Map();
const retain=n=>{
 while(cache.size>n)cache.delete(cache.keys().next().value);
};
const rows=Object.keys(book);
let pinned=false;
function image(id){
  if(!book[id])return null;
  let item=cache.get(id);
  if(item){cache.delete(id);cache.set(id,item);return item}
  const art=new Image();
  item={art,complete:false};
  art.decoding='async';art.src=new URL(id+'.webp',source).href;
  item.ready=art.decode().then(()=>{
     const [w,h,,n,cols]=book[id];
     if(art.naturalWidth!==w*2*cols||art.naturalHeight!==h*2*Math.ceil(n/cols))throw Error('Wrong dimensions');
     item.complete=true;return true;
  }).catch(()=>false);
  cache.set(id,item);
  if(!pinned)retain(7);
  return item;
}
function key(o){
  return o.trap==='twins'?'roller':o.trap||o.guest||({slime:'mint',wing:'fairy',boxes:'boxes',rocket:'rocket',cone:'cone',banner:'banner'})[o.type];
}
function sprite(c,id,phase,x=0,y=0,ratio=1){
  const item=image(id);
  if(!item?.complete)return false;
  const [w,h,base,n,cols]=book[id],f=Math.min(n-1,Math.floor((phase-Math.floor(phase))*n));
  c.drawImage(item.art,(f%cols)*w*2,Math.floor(f/cols)*h*2,w*2,h*2,
    x-w*.5*ratio,y-(h-base)*ratio,w*ratio,h*ratio);
  return true;
}
function shadow(c,x,y,rad,depth,opacity){
  c.save();c.translate(x,y);c.scale(rad,depth);c.globalAlpha*=opacity;
  const g=c.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,'#291738');g.addColorStop(.44,'#301b3ed0');g.addColorStop(1,'#301b3800');
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}
function cast(c,id,t,offset=0,x=0,y=0,ratio=1){
  const phase=t/(animation[id]||1)+offset;
  return sprite(c,id,phase,x,y,ratio);
}
function paint(c,o,t,run){
  const id=key(o);
  if(!image(id)?.complete)return false;
  const phase=(o.i||0)*.313;
  const ground=run.bottom(o);
  shadow(c,0,ground+2,o.w*(ground?.49:.57),ground?6:8,ground?.23:.5);
  if(o.trap)return host.RideHazards.paint(c,o,t,run);
  if(id==='rocket')host.RideHazards.flame(c,t);
  const ratio=o.type==='slime'?1.076:o.type==='wing'?1.075:1;
  if(o.type==='banner'&&!o.trap)c.rotate(.021*Math.sin(t*2.9+phase));
  return cast(c,id,t,phase,0,0,ratio);
}
function want(list){
   // Queue only the next few encounters. Do not allocate one decoded atlas
   // for every character when a low-memory laptop starts a race.
   for(const o of list)if(o.hitW&&!o.passed&&!o.broken){image(key(o));if(o.trap==='spring')image('plate')}
}
function prepare(ids=rows){
  if(ids===rows)pinned=true;
  return Promise.all(ids.map(key=>image(key)?.ready));
}
host.RideGuests={paint,shadow,prepare,sprite,cast,want,book};
})(window);
