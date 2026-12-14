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
    // The six thin whiskers extend past the face but cannot hold a snow bank.
    if (context.whiskerGroup && mesh.parent === context.whiskerGroup) return;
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
  let channel, display, previousPoint, cursorOff;
  let enabled = false, busy = false, surveying = false, positioning = false;
  let lastSync = -Infinity, lastFrame = -Infinity, lastSurvey = -Infinity;
  let left, top, frames = [], frameId = 0, sentId = -1, sentAt = -Infinity, pendingBall, lastTarget = 0;
  function sync() {
    if (busy || !api.snowScreen) return;
    const request = enabled;
    busy = true;
    api.snowScreen(request).then(result => {
      if (request !== enabled) return;
      display = Array.isArray(result) ? { bounds:result, origin:[screenX,screenY], scale:1 } : result;
    }).catch(() => { display = null; }).finally(() => {
      busy = false;
      if (request !== enabled) sync();
    });
  }
  async function survey() {
    if (!api.snowWindows || surveying || !display) return;
    surveying = true;
    try {
      const next = await api.snowWindows();
      if (enabled && Array.isArray(next) && JSON.stringify(next) !== JSON.stringify(frames)) {
        frames = next; frameId++;
      }
    } catch { frames = []; frameId++; }
    finally { surveying = false; }
  }
  async function target(ball) {
    if (!api.snowBall) return;
    pendingBall = ball;
    if (positioning) return;
    positioning = true;
    try {
      while (pendingBall !== undefined) {
        const next = pendingBall;
        pendingBall = undefined;
        await api.snowBall(next);
      }
    } catch { lastTarget = 0; }
    finally { positioning = false; }
  }
  function onCursor(point) {
    if (!enabled || !display || !channel || renderer.state?.dragging) return;
    if (!Number.isFinite(point.screenX) || !Number.isFinite(point.screenY)) return;
    const { origin, scale } = display;
    const x = (point.screenX - origin[0])/scale;
    const y = (point.screenY - origin[1])/scale;
    if (previousPoint?.x === x && previousPoint?.y === y) return;
    previousPoint = { x, y };
    channel.postMessage({kind:'pointer', x, y});
  }
  function configure(on) {
    if (enabled === on) return;
    enabled = on;
    if (enabled) {
      channel = new BroadcastChannel('maotao.desktop.snow');
      const instance = channel;
      sentId = -1;
      channel.onmessage = ({data}) => {
        if (!enabled || instance !== channel) return;
        if (data?.kind === 'shake') renderer.model?.api?.shakeSnow?.();
        if (data?.kind === 'target') {
          lastTarget = data.ball ? performance.now() : 0;
          target(data.ball);
        }
      };
      Promise.resolve(api.onCursor?.(onCursor)).then(off => {
        if (typeof off !== 'function') return;
        if (enabled && instance === channel) cursorOff = off; else off();
      }).catch(() => {});
    } else {
      cursorOff?.(); cursorOff = null;
      channel?.close(); channel = null; display = null;
      frames = []; frameId++; previousPoint = null;
      if (lastTarget) target(null);
      lastTarget = 0;
    }
    lastSync = performance.now();
    lastSurvey = -Infinity;
    sync();
  }
  function tick(now) {
    if (!enabled || now-lastFrame < 50) return;
    lastFrame = now;
    if (left !== window.screenX || top !== window.screenY || now-lastSync > 1100) {
      left = window.screenX; top = window.screenY; lastSync = now;
      sync();
    }
    if (lastTarget && now - lastTarget > 1800) { lastTarget = 0; target(null); }
    if (!display) return;
    if (now - lastSurvey > 380) { lastSurvey = now; survey(); }
    const { bounds, floor } = display;
    // Send the full window list on change and periodically for late-joining overlays.
    const withFrames = frameId !== sentId || now - sentAt >= 1000;
    if (withFrames) { sentId = frameId; sentAt = now; }
    channel.postMessage({kind:'profile', bounds, floor, frames: withFrames ? frames : undefined, frameId,
      roof:headProfile(renderer.model, renderer.edgePeekClip())});
  }
  function forceSync() {
    if (!enabled) return;
    lastSync = performance.now();
    sync();
  }
  return {configure,tick,forceSync};
}
