// The roof is a one-dimensional, normalised projection of the visible head
// and anything parented to it. No screenshots or GPU readbacks are needed.
export function headProfile(model, clip) {
  const context = model?.api?.getWokContext?.();
  if (!context || !innerWidth || !innerHeight) return [];
  const { head, camera, THREE } = context;
  for (let parent = head; parent; parent = parent.parent) if (!parent.visible) return [];
  const box = model.canvas.getBoundingClientRect();
  // Keep the outline local to the pet viewport. The overlay places it once
  // using the native window bounds, including on secondary displays.
  const projection = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  const transform = new THREE.Matrix4();
  const point = new THREE.Vector3();
  const cols = 120;
  const roof = new Array(cols).fill(null);
  head.traverseVisible(mesh => {
    const pos = mesh.geometry?.attributes?.position;
    if (!mesh.isMesh || !pos || mesh.material?.visible === false || mesh.material?.opacity < .3) return;
    transform.multiplyMatrices(projection, mesh.matrixWorld);
    const step = Math.max(1, Math.floor(pos.count / 2000));
    for (let i = 0; i < pos.count; i += step) {
      point.fromBufferAttribute(pos, i).applyMatrix4(transform);
      const u = (point.x+1)*.5;
      if (clip && (u*420 < clip.left || u*420 > clip.right)) continue;
      const x = Math.floor((box.left + box.width*u) / innerWidth * cols);
      const y = (box.top + box.height*(1-point.y)*.5) / innerHeight;
      if (x<0 || x>=cols || y<0 || y>1) continue;
      if (roof[x]===null || y<roof[x]) roof[x]=y;
    }
  });
  // Interpolate short gaps on low-poly hat brims, leaving ear gaps open.
  let last = -1;
  for (let i=0; i<cols; i++) {
    if (roof[i]===null) continue;
    if (last>=0 && i-last<=5) {
      for(let j=last+1; j<i; j++) roof[j]=roof[last]+(roof[i]-roof[last])*(j-last)/(i-last);
    }
    last=i;
  }
  return roof;
}

export function headSpan(model) {
  const roof = headProfile(model);
  const first = roof.findIndex(y => y != null);
  if (first < 0) return null;
  let last = roof.length - 1;
  while (roof[last] == null) last--;
  return [first / roof.length, (last + 1) / roof.length];
}

export function desktopSnow(api, renderer) {
  let channel, enabled=false, busy=false, bounds, lastSync=-Infinity, lastFrame=-Infinity;
  let left, top;
  function sync() {
    if (busy || !api.snowScreen) return;
    const request=enabled;
    busy=true;
    api.snowScreen(request).then(result => { bounds=result; })
      .catch(error => { bounds=null; console.warn('飘雪窗口暂时不可用',error); })
      .finally(() => {
        busy=false;
        if (request!==enabled) sync();
      });
  }
  function configure(on) {
    if (enabled===on) return;
    enabled=on;
    if (on) channel=new BroadcastChannel('maotao.desktop.snow');
    else { channel?.close(); channel=null; bounds=null; }
    lastSync=performance.now();
    sync();
  }
  function tick(now) {
    if (!enabled || now-lastFrame<50) return;
    lastFrame=now;
    if (left!==window.screenX || top!==window.screenY || now-lastSync>1200) {
      left=window.screenX; top=window.screenY; lastSync=now;
      sync();
    }
    if (bounds) channel.postMessage({bounds, roof:headProfile(renderer.model, renderer.edgePeekClip())});
  }
  function forceSync() {
    if (!enabled) return;
    lastSync = performance.now();
    sync();
  }
  return {configure,tick,forceSync};
}
