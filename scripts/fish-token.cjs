// Baked 3D flipbook. Even small, always-open panels need no extra WebGL context.
module.exports = function renderFish() {
  const T = window.THREE, size=112, frames=32;
  const gl = new T.WebGLRenderer({alpha:true,antialias:true});
  gl.setSize(size,size);
  const scene=new T.Scene(), cam=new T.OrthographicCamera(-1.36,1.36,1.36,-1.36,.1,10);
  cam.position.set(0,.08,5);cam.lookAt(0,0,0);
  const token=new T.Group(), spin=new T.Group();
  scene.add(token);token.add(spin);token.rotation.z=-.16;
  const palette=new Map();
  function mat(c) {
    if (!palette.has(c)) palette.set(c,new T.MeshBasicMaterial({color:c,side:T.DoubleSide}));
    return palette.get(c);
  }
  function layer(shape,z,depth,fill,edge,bevel=.02) {
    const geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:bevel>0,bevelThickness:bevel,
      bevelSize:bevel,bevelSegments:2,curveSegments:22});
    const m=new T.Mesh(geo,[mat(fill),mat(edge)]);
    m.position.z=z;
    spin.add(m);
  }
  function disk(x,y,z,w,h,c) {
    const m=new T.Mesh(new T.CircleGeometry(1,40),mat(c));m.scale.set(w,h,1);
    m.position.set(x,y,z);spin.add(m);
  }
  const fin=new T.Shape();
  fin.moveTo(-.53,.54);fin.bezierCurveTo(-.12,1.13,.52,.99,.42,.51);fin.lineTo(.08,.22);
  layer(fin,-.105,.21,'#79ddfd','#145587',.049);
  const tail=new T.Shape();
  tail.moveTo(.46,.1);tail.bezierCurveTo(.84,.57,1.38,.74,1.13,.07);
  tail.quadraticCurveTo(1.09,0,1.13,-.07);
  tail.bezierCurveTo(1.35,-.7,.82,-.55,.46,-.1);
  layer(tail,-.105,.21,'#ffc448','#a95521',.061);
  const body=new T.Shape();
  body.moveTo(-1.13,.08);body.bezierCurveTo(-1.04,.76,.10,1.03,.69,.19);
  body.quadraticCurveTo(.86,.03,.68,-.19);body.bezierCurveTo(.22,-.91,-.94,-.86,-1.13,-.09);
  body.lineTo(-1.13,.08);
  layer(body,-.186,.372,'#60d4ff','#155284',.075);
  const belly=new T.Shape();
  belly.moveTo(-1.117,-.06);belly.bezierCurveTo(-.45,-.44,.17,-.33,.72,.01);
  belly.bezierCurveTo(.33,-.80,-.85,-.91,-1.117,-.06);
  const wing=new T.Shape();
  wing.moveTo(-.24,.1);wing.bezierCurveTo(.15,.24,.49,.08,.27,-.30);
  wing.bezierCurveTo(.06,-.64,-.28,-.25,-.24,.1);
  for (const side of [-1,1]) {
    layer(belly,side*.263-.002,.004,'#218ee0','#218ee0',0);
    layer(wing,side>0?.267:-.365,.098,'#2ca7ec','#186cbd',.026);
    disk(-.687,.108,side*.268,.217,.233,'#fbfdff');
    disk(-.725,.106,side*.273,.143,.166,'#113451');
    disk(-.765,.176,side*.279,.048,.046,'#fffdf6');
    disk(-.64,-.173,side*.278,.103,.047,'#ff9988');
    disk(-.27,.509,side*.27,.26,.062,'#b7f4ff');
    disk(.15,.426,side*.272,.064,.056,'#d1f7ff');
    disk(.019,-.025,side*.391,.118,.044,'#89e0fc');
    disk(1.012,.283,side*.176,.074,.113,'#ffeca1');
  }
  const sprite=document.createElement('canvas');sprite.width=size*frames;sprite.height=size;
  const ctx=sprite.getContext('2d');
  for(let i=0;i<frames;i++){
    spin.rotation.set(-.14,.36+i*Math.PI*2/frames,0);
    gl.render(scene,cam);ctx.drawImage(gl.domElement,i*size,0);
  }
  gl.dispose();
  return sprite.toDataURL('image/webp',.975).split(',')[1];
};
