// Only six-digit sRGB values can be inserted into a cursor or its inline SVG.
export const pointerPresets = [
  ['#18181b','墨黑'], ['#ff6582','蜜桃'], ['#faa32b','杏黄'],
  ['#26b79a','薄荷'], ['#4087f6','海蓝'], ['#a276ed','鸢尾']
];
export function pointerColor(value) {
  return typeof value==='string' && /^#[a-f0-9]{6}$/i.test(value) ? value.toLowerCase() : 'auto';
}
export function pointerFill(value, pack='follow') {
  const code=pointerColor(value);
  return code==='auto' ? (pack==='classic'?'#e58e42':'#18181b') : code;
}
export function pointerRim(color) {
  const value=parseInt(pointerFill(color).slice(1),16);
  const y=((value>>16)*299 + ((value>>8)&255)*587 + (value&255)*114)/1000;
  return y>152 ? '#30283b' : '#ffffff';
}
function dot(color,size) {
  const fill=pointerFill(color), s=Math.min(96,Math.max(32,Number(size)||48));
  // A small pointer must leave enough room to see the wool under the dot.
  return {fill, rim:pointerRim(fill),radius:Math.min(4.55,1.2+.041*s),stroke:s<44?1.35:1.6};
}
export function dotCSS(color,size) {
  const {fill,rim,radius,stroke}=dot(color,size);
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19"><circle cx="9.5" cy="9.5" r="'+radius+'" fill="'+fill+'" stroke="'+rim+'" stroke-width="'+stroke+'"/></svg>';
  return 'url("data:image/svg+xml,'+encodeURIComponent(svg)+'") 9 9, crosshair';
}

// Replays, the preview cursor and the Windows .cur share pixel centres.
export function drawHotspot(c,x,y,opacity=1,color='auto',size=48) {
  const {fill,rim,radius,stroke}=dot(color,size);
  c.save();c.globalAlpha*=opacity;
  c.beginPath();c.arc(Math.floor(x)+.5,Math.floor(y)+.5,radius,0,Math.PI*2);
  c.fillStyle=fill;c.fill();c.strokeStyle=rim;c.lineWidth=stroke;c.stroke();
  c.restore();
}
