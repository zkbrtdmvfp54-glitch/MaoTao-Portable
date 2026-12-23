// A single small window follows a snowball or the hovered figure. Only the
// overlay simulation owns the target, so a captured drag stays in one window.
const button = document.querySelector('button');
const snow = new BroadcastChannel('maotao.desktop.snow');
let pointer = null;
button.addEventListener('pointerdown', event => {
  if (event.button !== 0 || pointer !== null) return;
  const {left,top,width,height}=button.getBoundingClientRect();
  if(Math.hypot(event.clientX-left-width/2,event.clientY-top-height/2)>Math.min(width,height)/2)return;
  event.preventDefault();
  pointer = event.pointerId;
  button.setPointerCapture(pointer);
  snow.postMessage({ kind: 'press' });
});
function finish(event) {
  if (pointer === null || event.pointerId !== pointer) return;
  pointer = null;
  snow.postMessage({ kind: event.type === 'pointerup' ? 'release' : 'cancel' });
}
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(type, finish);
window.addEventListener('pagehide', () => snow.close());
