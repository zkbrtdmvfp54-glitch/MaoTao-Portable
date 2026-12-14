// This window only covers a settled snowball. The large snow canvas stays click-through.
const button = document.querySelector('button');
const snow = new BroadcastChannel('maotao.desktop.snow');
let pointer = null;
button.addEventListener('pointerdown', event => {
  if (event.button !== 0 || pointer !== null) return;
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
