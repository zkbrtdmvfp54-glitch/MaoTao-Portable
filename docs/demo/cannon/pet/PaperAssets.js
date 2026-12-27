// Articulated views of the shipping rig baked by scripts/render-light-cat.cjs.
// No context probes here: these parts must also work after a lost GPU process.
import { resolution, sheets } from './paper/sheets.js';
export { palettes, sheets, resolution } from './paper/sheets.js';

const cache = new Map();
export const cameraScale = 1.74;
const residentSheets = 6; // coat, desk, objects, hat, details and controller
export function paperCamera(c) {
  c.translate(210,156);
  c.scale(1/cameraScale,1/cameraScale);
  c.translate(-210,-101);
}
export function paperPoint(x,y) {
  return {x:210+(x-210)*cameraScale,y:101+(y-156)*cameraScale};
}
const naturalLong = new Set(['ragdoll', 'mainecoon', 'maotao']);
export const fluffy = p => p.furLength === 'long' || (p.furLength !== 'short' &&
  (naturalLong.has(p.coat) || (p.coat === 'custom' && !!p.customCat?.longHair)));

export function catSet(p) {
  const coat = p.coat === 'tuxedo' ? 'black' : p.coat || 'silvertabby';
  const key = coat + (fluffy(p) ? '-long' : '-short');
  return Object.hasOwn(sheets, key) ? key : null;
}

function load(name) {
  if (!name || typeof Image === 'undefined' || !Object.hasOwn(sheets, name)) return null;
  const old = cache.get(name);
  if (old) {
    if (cache.size >= residentSheets) { cache.delete(name); cache.set(name, old); }
    return old;
  }
  const image = new Image();
  const record = { image, ready:false };
  record.loaded = new Promise(resolve => {
    image.onload = () => { record.ready = image.naturalWidth > 0; resolve(record.ready); };
    // The procedural drawing path stays usable even with damaged image assets.
    image.onerror = () => resolve(false);
    image.src = new URL('./paper/' + name + '.webp', import.meta.url).href;
  });
  cache.set(name, record);
  // Keep the current keyboard, props and just a few recent coat changes.
  if (cache.size > residentSheets) cache.delete(cache.keys().next().value);
  return record;
}
export function preparePaper(p) {
  const names = [catSet(p)];
  if (Object.hasOwn(sheets.headwear,p.accessory)) names.push('headwear');
  if (Object.hasOwn(sheets.details,p.faceAccessory)||Object.hasOwn(sheets.details,p.wingAccessory)) names.push('details');
  if (p.keyboard) {
    names.push(p.numpad ? 'desk-104' : 'desk-65', 'objects');
    if (p.gamepadMode !== 'keyboard') names.push('controller');
  }
  return Promise.all(names.map(name => load(name)?.loaded));
}
export function tile(c, name, part, x,y,w,h) {
  const box = sheets[name]?.[part];
  if (!Array.isArray(box)) return false;
  const item = load(name);
  if (!item?.ready) return false;
  c.drawImage(item.image,box[0],box[1],box[2],box[3],x,y,w,h);
  return true;
}
export function catLayer(c, name, part) {
  if (!name || !Object.hasOwn(sheets[name],part)) return false;
  const [,,w,h,x,y] = sheets[name][part];
  // The native camera places the centerline at 210 and the irises at y=156.
  // Keep the LightCat neck, eyes, paw targets and existing wardrobe in register.
  const scale = cameraScale;
  return tile(c, name, part, (x-210)*scale, 101+(y-156)*scale, w*scale/resolution, h*scale/resolution);
}
