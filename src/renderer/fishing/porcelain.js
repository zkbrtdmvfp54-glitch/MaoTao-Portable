// The catalogue, display tank and sprite baker share one lighting model.
// Smooth geometric normals across duplicated vertices but retain the sharp
// boundaries of the painted markings. Work once per mesh, never per frame.
const T=window.THREE;
export function finishSkin(g) {
  g.traverse(node=>{
    if(!node.geometry)return;
    const geometry=node.geometry;
    const p=geometry.attributes.position.array;
    const map=new Map(), normals=new Float32Array(p.length);
    const a=new T.Vector3(),b=a.clone(),c=a.clone(),v=a.clone();
    const keys=new Float64Array(p.length/3);
    for(let i=0;i<p.length;i+=9) {
      a.fromArray(p,i);
      b.fromArray(p,i+3).sub(a);
      c.fromArray(p,i+6).sub(a);
      v.crossVectors(b,c).normalize();
      for(let j=i;j<i+9;j+=3) {
        const key=(Math.round(p[j]*16384)*32768+Math.round(p[j+1]*16384))*32768+Math.round(p[j+2]*16384);
        keys[j/3]=key;
        const old=map.get(key);
        if(!old)map.set(key,v.clone());
        else old.addScaledVector(v,old.dot(v)<0?-1:1);
      }
    }
    for(const n of map.values())n.normalize();
    for(let j=0;j<p.length;j+=3)map.get(keys[j/3]).toArray(normals,j);
    geometry.setAttribute('normal',new T.BufferAttribute(normals,3));
  });
}

export function fishMaterial() {
  const m=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  m.userData.skin=true;
  m.onBeforeCompile=shader=>{
    const varyings='varying vec3 coatNormal; varying vec3 bodyPoint;\n';
    shader.vertexShader=varyings+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n coatNormal=normalMatrix*normal; bodyPoint=position;');
    shader.fragmentShader=varyings+shader.fragmentShader.replace('#include <color_fragment>',[
      '#include <color_fragment>',
      'vec3 n=coatNormal/max(0.0001,length(coatNormal));',
      'n *= n.z < 0.0 ? -1.0 : 1.0;',
      'float facing=abs(n.z);',
      'float sky=dot(n,vec3(-.285,.878,.385));',
      'vec3 pigment=diffuseColor.rgb;',
      'float lightness=dot(pigment,vec3(.3,.58,.12));',
      'pigment=mix(pigment,vec3(lightness),.177);',
      'vec3 p=bodyPoint*vec3(49.,66.,43.);',
      'float fleck=sin(p.x+.7*sin(p.y))*sin(p.y+.4*cos(p.z))*cos(.68*p.z+p.x);',
      'pigment=pigment*(.893+.179*sky+.035*fleck)+vec3(.047,.034,.035);',
      'float gleam=smoothstep(.76,1.0,sky);',
      'pigment+=vec3(.096,.093,.073)*gleam;',
      'float line=1.0-smoothstep(.061,.31,facing);',
      'diffuseColor.rgb=mix(pigment,vec3(.19,.14,.142)+.21*pigment,.75*line);'
    ].join('\n'));
  };
  return m;
}
