const BASE = new URL('/assets/pet/', location.href);

function loadImage(path) {
  const image = new Image();
  const ready = new Promise((resolve, reject) => {
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('无法打开本地宠物图层'));
  });
  image.src = new URL(path, BASE);
  return ready;
}

export async function loadAssets() {
  const response = await fetch(new URL('manifest.json', BASE));
  if (!response.ok) throw new Error('无法打开宠物素材清单');
  const manifest = await response.json();
  // Only pivots and bounds come from the original manifest. Both renderers
  // now use the current rig, so do not fetch the retired desk bitmaps.
  const layers = manifest.layers;
  const states = {};
  await Promise.all(Object.entries(manifest.states).map(async ([key, value]) => {
    states[key] = { ...value, images: await Promise.all(value.frames.map(loadImage)) };
  }));
  return { ...manifest, layers, states };
}
