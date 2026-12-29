// One bit per cell. Keep this in sync with the desktop's fishing::hit.
// Sample only on a layout change, within the WebGL render callback, before
// the browser releases the drawing buffer. No continuous GPU readback.
const COLS = 80, ROWS = 66;
export function createHitMask(api,onReady) {
  const surface = document.createElement('canvas');
  surface.width = COLS;
  surface.height = ROWS;
  const ctx = surface.getContext('2d', {willReadFrequently:true});
  let dirty = true, previous, lastMove = -Infinity;
  const invalidate = () => { dirty = true; };
  window.addEventListener('resize',invalidate);
  document.fonts?.ready.then(invalidate);
  function send(source,ms,moving=false) {
    if (!api?.fishingMask) return;
    if (moving && ms-lastMove > 320) { lastMove = ms; dirty = true; }
    if (!dirty) return;
    dirty = false;
    const sx = COLS/innerWidth, sy = ROWS/innerHeight;
    ctx.clearRect(0,0,COLS,ROWS);
    const rect = source.getBoundingClientRect();
    ctx.drawImage(source,rect.x*sx,rect.y*sy,rect.width*sx,rect.height*sy);
    // Shaped controls such as the piano runway have transparent corners.
    // Read their cached canvas only when the layout changes.
    for (const layer of document.querySelectorAll('canvas[data-hit-shape]')) {
      if (!layer.getClientRects().length || getComputedStyle(layer).pointerEvents === 'none') continue;
      const box = layer.getBoundingClientRect();
      ctx.drawImage(layer,box.x*sx,box.y*sy,box.width*sx,box.height*sy);
    }
    for (const el of document.querySelectorAll('[data-hit]')) {
      if (!el.getClientRects().length || getComputedStyle(el).pointerEvents === 'none') continue;
      const box = el.getBoundingClientRect();
      ctx.fillRect(box.x*sx-.45,box.y*sy-.45,box.width*sx+.9,box.height*sy+.9);
    }
    const data = ctx.getImageData(0,0,COLS,ROWS).data;
    const bytes = new Uint8Array(COLS*ROWS/8);
    for (let i=0; i<COLS*ROWS; i++) {
      if (data[i*4+3] >= 24) bytes[i>>3] |= 1 << (i&7);
    }
    if (previous && bytes.every((v,i)=>v===previous[i])) return;
    previous = bytes;
    api.fishingMask(bytes).then(()=>{
      const ready=onReady;
      onReady=null;
      ready?.();
    }).catch(()=>{
      previous = undefined;
      invalidate();
    });
  }
  return {send,invalidate};
}
