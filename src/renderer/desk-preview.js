import { studioDesign } from './keyboard-designs.js';

// Product turntable backed by the same meshes and materials as the live desktop.
// Keep it paused so the cat animation loop cannot overwrite a product frame.
export const poses = {
  desk: [Math.PI - .31, .93], gamepad: [Math.PI - .28, 1.04],
  mouse: [-.56, .65], mug: [-.17, .24], setup: [Math.PI, .88]
};
export function setProduct(api, kind, id, p, applied = null) {
  const design = kind === 'desk' ? studioDesign(id, p) : kind === 'setup' && !applied?.nativeBoard ? applied : null;
  api.setOptions({
    keyboardStyle: design ? 'cream' : kind === 'desk' && id !== 'neon' ? id : p.keyboardStyle || 'cream',
    keyboardCustom: p.keyboardCustom || null,
    keyboardNeon: kind === 'setup' ? !design && !!p.keyboardNeon : kind === 'desk' && id === 'neon',
    mouseStyle: kind === 'mouse' ? id : p.mouseStyle || 'classic',
    mugStyle: kind === 'mug' ? id : p.mugStyle || 'auto',
    mugColor: kind === 'mug' ? 'auto' : p.mugColor || 'auto',
    showMug: p.showMug !== false, leftMouse: Boolean(p.leftMouse)
  });
  api.setKeyboardRgbMode?.(p.keyboardRgbMode || 'wave');
  api.setLayout(p.numpad ? '104' : '65');
  api.setKeyboardMaterial?.(p.keyboardMaterial || 'matte');
  if (kind === 'gamepad') api.setGamepadOptions({mode:'gamepad', style:id});
  if (design) api.design.apply(api,{...design,boardOnly:true,layout:p.numpad?'104':'65',
    leftMouse:!!p.leftMouse,mugColor:p.mugColor||'auto',mugStyle:p.mugStyle||'auto'},true);
  return design;
}

export function createTurntable(host) {
  let api, kind, yaw, pitch, zoom, drag, spinning = false, frameId, previous = 0;
  let design, signature, animated;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const spin = host.parentElement.querySelector('[data-turn="spin"]');
  const stop = () => {
    cancelAnimationFrame(frameId); frameId=0; previous=0;
    drag=null; spinning=false;
    spin?.setAttribute('aria-pressed','false');
  };
  const draw = (reuseFrame=false) => {
    if (!api || !kind || !host.clientWidth || !host.clientHeight) return;
    api.renderProduct(kind, host.clientWidth, host.clientHeight, yaw, pitch, zoom, reuseFrame);
  };
  function reset() {
    if (!kind) return;
    [yaw,pitch] = poses[kind]; zoom = 1; draw();
  }
  function animate(t) {
    frameId = 0;
    if (document.hidden || !kind || !host.clientWidth) return;
    if (t - previous >= 1000/30 - 1) {
      if (spinning && !drag) yaw += Math.min(55,t-previous)*.00034;
      previous = t;
      draw(!spinning);
    }
    if (spinning || (!reduced.matches && animated)) frameId=requestAnimationFrame(animate);
  }
  function resume() {
    if (kind && !document.hidden && !frameId) frameId=requestAnimationFrame(animate);
  }
  function open(next, id, p, applied = null) {
    const key = JSON.stringify([next,id,p.keyboardStyle,p.keyboardCustom,p.mouseStyle,p.numpad,
      p.mugStyle,p.mugColor,p.showMug,p.leftMouse,p.keyboardMaterial,p.keyboardNeon,p.keyboardRgbMode,applied]);
    if (signature === key && kind) { resume(); return; }
    const reframe = next !== kind;
    if (!api) {
      api=window.createCat(host,{previewOnly:true,previewPaused:true,accessory:'none',neckAccessory:'none'});
      if (!api) { host.textContent='暂时无法加载 3D 预览，请检查图形加速设置'; return; }
    }
    if (design) api.design.clear(api);
    design = setProduct(api,next,id,p,applied);
    signature=key; kind=next; host.dataset.product=kind;
    animated = !!design || kind === 'mug' || (kind === 'desk' && id === 'neon')
      || (kind === 'setup' && (p.keyboardNeon || p.showMug !== false));
    if (reframe) { stop(); reset(); } else draw();
    resume();
  }
  host.addEventListener('pointerdown',e=>{
    if (!kind || e.button!==0) return;
    host.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,id:e.pointerId};
  });
  host.addEventListener('pointermove',e=>{
    if (!drag || drag.id!==e.pointerId) return;
    yaw-=(e.clientX-drag.x)*.012;
    pitch=Math.max(-1.44,Math.min(1.56,pitch+(e.clientY-drag.y)*.011));
    drag.x=e.clientX; drag.y=e.clientY; draw();
  });
  host.addEventListener('lostpointercapture',()=>{drag=null});
  host.addEventListener('dblclick',reset);
  host.addEventListener('wheel',e=>{
    if (!kind || (kind==='setup' && !e.ctrlKey)) return;
    e.preventDefault();
    zoom=Math.max(.65,Math.min(1.9,zoom*Math.exp(-e.deltaY*.0015)));draw();
  },{passive:false});
  spin?.addEventListener('click',()=>{
    if (!kind) return;
    spinning=!spinning;
    spin.setAttribute('aria-pressed',String(spinning));
    resume();
  });
  host.parentElement.querySelector('[data-turn="home"]')?.addEventListener('click',reset);
  const observer = new ResizeObserver(()=>{draw();resume()});
  observer.observe(host);
  document.addEventListener('visibilitychange',resume);
  return {open,reset,close(){stop();kind=null;signature=null},destroy(){
    stop();kind=null;observer.disconnect();document.removeEventListener('visibilitychange',resume);api?.destroy?.();api=null;
  }};
}
