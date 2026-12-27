// Only fixed drawing commands enter the path cache. Transforms animate the pieces.
const paths = new Map();
function path(d) {
  let p = paths.get(d);
  if (!p) { p = new Path2D(d); paths.set(d,p); }
  return p;
}
function shape(c, d, color, edge, width = 1) {
  const p = path(d);
  if (color) { c.fillStyle = color; c.fill(p); }
  if (edge) { c.lineWidth = width; c.strokeStyle = edge; c.stroke(p); }
}
function oval(c,x,y,w,h,fill,rot=0) {
  c.beginPath(); c.ellipse(x,y,w,h,rot,0,2*Math.PI); c.fillStyle=fill; c.fill();
}
function both(c,draw) {
  for (const s of [-1,1]) { c.save(); c.scale(s,1); draw(s); c.restore(); }
}
function linear(c, x1,y1,x2,y2, ...stops) {
  const g = c.createLinearGradient(x1,y1,x2,y2);
  stops.forEach((color,i)=>g.addColorStop(i/(stops.length-1),color));
  return g;
}
function local(c,x,y,angle,draw){
  c.save();c.translate(x,y);if(angle)c.rotate(angle);draw();c.restore();
}
function star(c,x,y,size,fill,edge='#ab6732',angle=0){
  local(c,x,y,angle,()=>{
    const k=size/10;c.scale(k,k);
    shape(c,'M-2.1-8Q0-11.6 2.1-8L4-4L8.1-3.6Q12-3 9 0L6 2.6L6.7 7Q7 10.6 3.7 9L0 7L-4.2 9Q-7.6 10.6-6.8 6.7L-6 2.6L-9 0Q-12-3-8-3.8L-4-4Z',fill,edge,1);
    oval(c,-1,-4,1.1,1.7,'#fffaddce',.3);
  });
}
function heart(c,x,y,k,base){
  local(c,x,y,0,()=>{
    c.scale(k,k);
    shape(c,'M0 8C-4 4-10 1-9-4C-8-9-3-10 0-6C3-10 8-9 9-4C10 1 4 4 0 8Z',base,'#ac4a72',1.2);
    oval(c,-5,-4,1.45,2,'#fff6e6',.5);
  });
}
export {path,shape,oval,both,linear,local,star,heart};
