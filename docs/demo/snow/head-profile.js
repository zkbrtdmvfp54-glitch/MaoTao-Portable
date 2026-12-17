export function headProfile(model, clip, area) {
  const context = model?.api?.getWokContext?.();
  if (!context || !innerWidth || !innerHeight) return [];
  const { head, camera, THREE } = context;
  for (let parent = head; parent; parent = parent.parent) if (!parent.visible) return [];
  const box = model.canvas.getBoundingClientRect();
  const view=area || {left:0,top:0,width:innerWidth,height:innerHeight};
  if (!view.width || !view.height) return [];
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
      const x = Math.floor((box.left - view.left + box.width*u) / view.width * cols);
      const y = (box.top - view.top + box.height*(1-point.y)*.5) / view.height;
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
