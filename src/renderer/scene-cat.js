import { sameConfig } from './cat-config.js';

// All scenes use the same live desktop cat, including a custom
// painted coat and wardrobe try-ons. Desk-only components stay at home.
function appearance(p) {
  return {
    coat:p.coat || 'maotao', furLength:p.furLength || 'auto', customCat:p.customCat || null,
    eyeColor:p.eyeColor || 'auto', eyeHighlight:p.eyeHighlight || 'sparkle',
    eyeStyle:p.eyeStyle || 'auto', showWhiskers:p.showWhiskers !== false, pawGloves:p.pawGloves || 'auto',
    accessory:p.accessory || 'none', accessoryColor:p.accessoryColor || 'auto',
    mouthAccessory:p.mouthAccessory || 'none',
    tailAccessory:p.tailAccessory || 'none',
    faceAccessory:p.faceAccessory || 'none',
    wingAccessory:p.wingAccessory || 'none',
    neckAccessory:p.neckAccessory || 'none', neckColor:p.neckColor || 'auto',
    powerSaveMode:Boolean(p.powerSave), previewHead:Boolean(p.previewHead)
  };
}

// Project visible accessory bounds in counter coordinates, once per outfit.
// Hidden wardrobe pieces share this rig and must not affect the framing.
export function crownHeight(cat,head,seat,pitch) {
  const T=window.THREE;
  cat.updateWorldMatrix(true,true);
  seat.updateMatrix();
  const local=new T.Matrix4().copy(cat.parent.matrixWorld).invert().premultiply(seat.matrix);
  const m=new T.Matrix4(),box=new T.Box3();
  let top=0;
  head.traverseVisible(node=>{
    const geo=node.geometry;
    if(!node.isMesh||!geo||node.material?.visible===false)return;
    if(!geo.boundingBox)geo.computeBoundingBox();
    if(!geo.boundingBox||geo.boundingBox.isEmpty())return;
    m.multiplyMatrices(local,node.matrixWorld);
    box.copy(geo.boundingBox).applyMatrix4(m);
    top=Math.max(top,box.max.y-Math.tan(pitch)*box.min.z);
  });
  return top;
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
  const design=window.MaoDesign?.bind(api,applyLook);
  function tryOn() {
    if (look.previewHead && design?.active && !design.boardOnly) {
      api.setOptions({accessory:look.accessory,accessoryColor:look.accessoryColor});
    }
  }
  tryOn();
  function setCat(next){
    const value=appearance(next);
    if(sameConfig(value,look))return false;
    look=value;
    applyLook();
    design?.refresh();
    tryOn();
    api.notifyActivity();
    return true;
  }

  const {cat}=api.getWokContext();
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
