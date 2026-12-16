import { createRod, ROD_TIP } from './rod-model.js';
import { point, group, piece, mix, disposeTree } from './shapes.js';
import { dockPosition } from './pond.js';
const T=window.THREE;

// Reuse one position buffer while the fishing line changes length. A thin tube
// stays legible on high-DPI displays where WebGL lines are always one pixel wide.
function makeLine(parent,mat) {
  const count=22,coords=new Float32Array(count*4*3), indices=[];
  for(let i=1;i<count;i++)for(let j=0;j<4;j++){
    const a=i*4+j,b=i*4+(j+1)%4;
    indices.push(a,b,b-4,b-4,a-4,a);
  }
  const geometry=new T.BufferGeometry();
  const pos=new T.BufferAttribute(coords,3).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',pos);
  geometry.setAttribute('color',new T.BufferAttribute(new Float32Array(coords.length).fill(1),3));
  geometry.setIndex(indices);
  const mesh=new T.Mesh(geometry,mat);
  mesh.frustumCulled=false;
  parent.add(mesh);
  return (a,b,sag)=>{
    for(let i=0;i<count;i++) {
      const t=i/(count-1),f=t*(1-t)*sag;
      const x=mix(a.x,b.x,t)+f,y=mix(a.y,b.y,t)-f*.54,z=mix(a.z,b.z,t);
      for(let k=0;k<4;k++) {
        const u=k*Math.PI*.5;
        pos.setXYZ(i*4+k,x+Math.sin(u)*.009,y,z+Math.cos(u)*.009);
      }
    }
    pos.needsUpdate=true;
  };
}

// The fishing preview is a read-only consumer of the real desktop appearance.
// Do not let a keyboard-only workshop design bring its desk into the pond.
function appearance(p) {
  return {
    coat:p.coat || 'silvertabby', furLength:p.furLength || 'auto', furStyle:p.furStyle || 'fluffy', customCat:p.customCat || null,
    eyeColor:p.eyeColor || 'auto', eyeHighlight:p.eyeHighlight || 'sparkle',
    eyeStyle:p.eyeStyle || 'auto', showWhiskers:p.showWhiskers !== false, pawGloves:p.pawGloves || 'auto',
    accessory:p.accessory || 'none', accessoryColor:p.accessoryColor || 'auto',
    neckAccessory:p.neckAccessory || 'none', neckColor:p.neckColor || 'auto',
    powerSaveMode:Boolean(p.powerSave), previewHead:Boolean(p.previewHead)
  };
}

export function createAngler(host,parent,material,prefs,renderDiorama,activeDiorama) {
  window.CatHoodsConfig={head:true};
  let look=appearance(prefs);
  const api=window.createCat(host,{
    ...look, previewOnly:true, manualPreviewView:true, showDeskInPreview:false,
    showKeyboard:false, showMouse:false, showMug:false, gamepadMode:'off', renderDiorama, activeDiorama
  });
  if(!api)return null;
  const applyLook=()=>{
    api.setOptions({...look,followKeys:false,showKeyLabels:false,showKeyboard:false,showMouse:false,showMug:false});
    api.setPowerSaveMode(look.powerSaveMode);
  };
  applyLook();
  // Use the exact look applied to the home stage, including unsaved paint.
  // Do not read an older saved design over the currently selected cat.
  let painted, design;
  function setCat(next) {
    const value=appearance(next);
    if (painted===next.paint && design===next.design && JSON.stringify(value)===JSON.stringify(look)) return;
    if(design) api.design?.clear(api);
    if(painted) for (const slot of Object.keys(painted)) api.setLivePaintCanvas(slot,null);
    look=value;
    applyLook();
    painted=next.paint;
    design=next.design;
    if(design) api.design?.apply(api,design,true);
    if(painted) for (const [slot,layer] of Object.entries(painted)) api.setLivePaintCanvas(slot,layer);
    api.setWebBlush(next.blush);
    api.notifyActivity();
  }
  setCat(prefs);

  const {cat,head,paws,wokTargets}=api.getWokContext();
  const seat=group(parent,dockPosition(1.51));
  seat.rotation.y=-.305;
  const body=group(seat);
  body.scale.setScalar(.695);
  const tip=point(),end=point(),line=makeLine(parent,material);
  // Use the rig's existing reach targets. Both paws close around the same
  // moving handle, including on the upward strike and on the next cast.
  const left=point(-.325,.916,.991), right=point(.014,.616,.84);
  wokTargets.L=left;
  wokTargets.R=right;
  paws.L.pos.copy(left);
  paws.R.pos.copy(right);
  const gaze={x:0,y:0};
  let pole,equippedRod,strike=0,pull=0;
  api.setWokBridge(()=>{
    head.rotation.x+=-.237+gaze.y*.144-.19*strike;
    head.rotation.y+=-.092+gaze.x*.292;
    head.rotation.z+=.05*strike+pull;
  });
  function tick(t,state,cast,lift,rodId,hook,lookAt) {
    if(equippedRod!==rodId) {
      if(pole)disposeTree(pole);
      pole=createRod(seat,material,rodId);
      equippedRod=rodId;
    }
    const bite=state==='BITE';
    pole.userData.tick(t,bite);
    pull=bite?.047*Math.sin(t*14):0;
    strike=lift;
    gaze.x+=.18*(lookAt.x-gaze.x);
    gaze.y+=.18*(lookAt.y-gaze.y);
    body.position.y=lift*.071;
    const angle=.022*Math.sin(t*2.41)+pull-.675*lift+.18*cast;
    right.set(.014-.15*lift,.616+lift*.28+pull*.52,.936-.095*lift);
    pole.rotation.z=angle;
    left.set(-.328,.302,.15).applyQuaternion(pole.quaternion).add(right);
    pole.position.copy(paws.R.foot.position).multiply(cat.scale).applyQuaternion(cat.quaternion)
      .add(cat.position).multiplyScalar(body.scale.x).add(body.position);
    tip.set(...ROD_TIP).applyQuaternion(pole.quaternion).add(pole.position)
      .applyQuaternion(seat.quaternion).add(seat.position);
    end.copy(hook).y+=.277;
    line(tip,end,.29+.035*Math.sin(t*2.2)-.21*lift);
  }

  // The native animation code calculates its reach and fur in its own scene.
  // Mount just the live cat at render time, then restore that coordinate system.
  function draw(renderer,world,camera) {
    const home=cat.parent;
    body.add(cat);
    try {renderer.render(world,camera);}
    finally {home.add(cat);cat.updateMatrixWorld(true);}
  }
  return {api,body,head,seat,setCat,tick,draw};
}
