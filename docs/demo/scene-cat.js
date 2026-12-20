// Each scene is a read-only consumer of the real desktop appearance.
// Do not let a keyboard-only workshop design bring its desk into the scene.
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

export function sceneCat(host,prefs,renderDiorama,activeDiorama,counterMode) {
  window.CatHoodsConfig={head:true};
  let look=appearance(prefs);
  const api=window.createCat(host,{
    ...look, counterMode, previewOnly:true, manualPreviewView:true, showDeskInPreview:false,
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
  let painted, design, blush, ready=false;
  function setCat(next) {
    const value=appearance(next);
    if (ready && blush===next.blush && painted===next.paint && design===next.design && JSON.stringify(value)===JSON.stringify(look)) return false;
    if(design) api.design?.clear(api);
    if(painted) for (const slot of Object.keys(painted)) api.setLivePaintCanvas(slot,null);
    look=value;
    applyLook();
    painted=next.paint;
    design=next.design;
    if(design) api.design?.apply(api,design,true);
    if(painted) for (const [slot,layer] of Object.entries(painted)) api.setLivePaintCanvas(slot,layer);
    blush=next.blush;ready=true;
    api.setWebBlush?.(blush);
    api.notifyActivity();
    return true;
  }
  setCat(prefs);

  const {cat}=api.getWokContext();
  // The native animation code calculates its reach and fur in its own scene.
  // Mount just the live cat at render time, then restore that coordinate system.
  function withCat(body,visit) {
    const home=cat.parent;
    body.add(cat);
    try {return visit();}
    finally {home.add(cat);cat.updateMatrixWorld(true);}
  }
  function draw(body,renderer,world,camera) {
    withCat(body,()=>renderer.render(world,camera));
  }
  return {api,setCat,draw,withCat};
}
