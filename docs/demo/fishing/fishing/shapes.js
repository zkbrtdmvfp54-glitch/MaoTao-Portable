// Small batches of vertex-coloured geometry. One static mesh per prop group keeps
// the diorama inexpensive even when the ground is covered in flowers and leaves.
const T = window.THREE;
const primitives = new Map();
const swatches = new Map();
export const TAU = Math.PI * 2;
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const mix = (a, b, t) => a + (b - a) * t;
export const point = (x=0, y=0, z=0) => new T.Vector3(x, y, z);
export function randomSequence(seed) {
  let n = seed >>> 0;
  return () => ((n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296);
}
export function group(parent, pos = [0,0,0]) {
  const g = new T.Group();
  g.position.set(...pos);
  parent.add(g);
  return g;
}
function primitive(id, build) {
  if (!primitives.has(id)) primitives.set(id, build());
  return primitives.get(id);
}
function color(value) {
  if (value.isColor) return value;
  if (!swatches.has(value)) swatches.set(value, new T.Color(value));
  return swatches.get(value);
}
export function blend(a, b, t) { return color(a).clone().lerp(color(b), t); }
export function ring(x, y, z, rx, rz, sides = 12, angle = 0) {
  return Array.from({length: sides}, (_,i) => {
    const a = i * TAU / sides + angle;
    return [x + Math.cos(a)*rx, y, z + Math.sin(a)*rz];
  });
}
export function starPoints(x,y,z,r,n=5,inner=.52) {
  return Array.from({length:n*2}, (_,i)=>{
    const a=Math.PI/2+i*Math.PI/n, d=i%2 ? r*inner : r;
    return [x+Math.cos(a)*d,y+Math.sin(a)*d,z];
  });
}

// Baked two-tone sunlight keeps the soft, illustrated look when the island rotates.
// Shapes with a hand-painted colour (water, windows, eyes) can opt out of lighting.
export class Shapes {
  constructor() {
    this.vertices = [];
    this.colors = [];
    this.v = point();
    this.n = point();
    this.matrix = new T.Matrix4();
    this.rotation = new T.Quaternion();
    this.normals = new T.Matrix3();
  }
  vertex(p, c, light=1) {
    this.vertices.push(p[0], p[1], p[2]);
    this.tint(c, light);
  }
  tint(c, k) {
    const {r,g,b} = color(c);
    this.colors.push(r*k, g*(k*.93+.07), b*(k*.74+.26));
  }
  tri(a,b,c,tone,k=1) {
    this.vertex(a,tone,k); this.vertex(b,tone,k); this.vertex(c,tone,k);
  }
  quad(a,b,c,d,tone,k=1) {
    this.tri(a,b,c,tone,k); this.tri(a,c,d,tone,k);
  }
  gradient(a,b,c,ca,cb,cc) {
    this.vertex(a,ca); this.vertex(b,cb); this.vertex(c,cc);
  }
  fan(center, edge, tone, shaded=0) {
    for (let i=0;i<edge.length;i++) {
      this.tri(center,edge[i],edge[(i+1)%edge.length],tone,1-shaded*(i%3)*.5);
    }
  }
  // Bridge corresponding loops. Optional per-side colour for stone strata.
  band(lower, upper, tone, shade=0) {
    for (let i=0;i<lower.length;i++) {
      const j=(i+1)%lower.length;
      const k=1-shade*(.46+.38*Math.cos(i*TAU/lower.length)+.08*(i%3));
      this.quad(lower[i],lower[j],upper[j],upper[i],Array.isArray(tone) ? tone[i%tone.length] : tone,k);
    }
  }
  add(geo, pos, scale, tone, orientation=0, light=1) {
    const q=this.rotation;
    if (orientation?.isQuaternion) q.copy(orientation);
    else if (Array.isArray(orientation)) q.setFromEuler(new T.Euler(...orientation,'YXZ'));
    else q.setFromAxisAngle(point(0,1,0),orientation);
    this.matrix.compose(point(...pos),q,point(...scale));
    this.normals.getNormalMatrix(this.matrix);
    const {position,normal}=geo.attributes, index=geo.index;
    for (let i=0,count=index?.count || position.count;i<count;i++) {
      const j=index ? index.getX(i) : i;
      const p=this.v.fromBufferAttribute(position,j).applyMatrix4(this.matrix);
      this.vertices.push(p.x,p.y,p.z);
      let k=1;
      if (light) {
        const n=this.n.fromBufferAttribute(normal,j).applyMatrix3(this.normals).normalize();
        const sun=-.46*n.x+.8*n.y+.36*n.z;
        // Fish use flat bands instead of the islands' diffuse lighting.
        if (this.cel) {
          const side=-.32*n.x+.84*n.y+.18*Math.abs(n.z);
          k=1+light*(side<-.39?-.34:side<-.07?-.14:side>.81?.067:0);
        } else k=1+light*(-.145+.135*sun+.057*n.y+(sun>.43?.034:0));
      }
      this.tint(tone,k);
    }
  }
  box(pos, size, tone, rot=0, light=1) {
    this.add(primitive('box',()=>new T.BoxGeometry()),pos,size,tone,rot,light);
  }
  // detail -1 uses smooth normals for the cat. All scenery remains faceted.
  blob(pos, size, tone, detail=0, rot=0, light=1) {
    const geo=primitive('blob'+detail,()=>detail<0 ? new T.SphereGeometry(1,20,14) : new T.IcosahedronGeometry(1,detail));
    this.add(geo,pos,typeof size==='number'?[size,size,size]:size,tone,rot,light);
  }
  disc(x,y,z,rx,rz,tone,angle=0,sides=18) {
    const pts=ring(0,y,0,rx,rz,sides);
    const sn=Math.sin(angle), cs=Math.cos(angle);
    for(const p of pts) {
      const u=p[0], v=p[2];
      p[0]=x+u*cs+v*sn; p[2]=z+v*cs-u*sn;
    }
    this.fan([x,y,z],pts,tone);
  }
  pole(start,end,r,tone,top=r,sides=8,light=1) {
    const a=point(...start), b=point(...end), axis=b.clone().sub(a);
    const h=axis.length();
    if(h<.00001) return;
    const q=new T.Quaternion().setFromUnitVectors(point(0,1,0),axis.normalize());
    const ratio=top/r;
    const geo=primitive('pole'+sides+':'+ratio.toFixed(3),()=>new T.CylinderGeometry(ratio,1,1,sides));
    this.add(geo,a.lerp(b,.5).toArray(),[r,h,r],tone,q,light);
  }
  // A continuous tapered path with shared rings, used for tails and ropes.
  tube(path, radius, tones, sides=8) {
    let normal=point(0,0,1), previous;
    for(let i=0;i<path.length;i++) {
      const p=point(...path[i]);
      const axis=point(...path[Math.min(i+1,path.length-1)]).sub(point(...path[Math.max(i-1,0)])).normalize();
      if(Math.abs(normal.dot(axis))>.98) normal=point(1,0,0);
      const other=point().crossVectors(axis,normal).normalize();
      normal=point().crossVectors(other,axis).normalize();
      const r=Array.isArray(radius)?radius[i]:radius;
      const next=Array.from({length:sides},(_,j)=>{
        const a=j*TAU/sides;
        return p.clone().addScaledVector(normal,r*Math.cos(a)).addScaledVector(other,r*Math.sin(a)).toArray();
      });
      const tone=Array.isArray(tones)?tones[i % tones.length]:tones;
      if(previous) this.band(previous,next,tone,.15);
      else this.fan(path[i],next,tone);
      if(i===path.length-1)this.fan(path[i],next,tone);
      previous=next;
    }
  }
  geometry() {
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(this.vertices,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(this.colors,3));
    return geometry;
  }
  build(parent, material, pos=[0,0,0]) {
    const mesh=new T.Mesh(this.geometry(),material);
    mesh.position.set(...pos);
    parent.add(mesh);
    return mesh;
  }
}
export function piece(parent, material, build, pos) {
  const shape=new Shapes();
  build(shape);
  return shape.build(parent,material,pos);
}

// Reuse one geometry and draw call for an entire shoal, snow flurry or wake.
export function instances(parent, material, count, build) {
  const shape=new Shapes();
  build(shape);
  const mesh=new T.InstancedMesh(shape.geometry(),material,count);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled=false;
  parent.add(mesh);
  const item=new T.Object3D();
  return function update(each) {
    for(let i=0;i<count;i++) {
      each(item,i);
      item.updateMatrix();
      mesh.setMatrixAt(i,item.matrix);
    }
    mesh.instanceMatrix.needsUpdate=true;
  };
}

export function disposeTree(root) {
  const geos=new Set();
  const owned=new Set();
  root.traverse(n=>{
    if(n.isInstancedMesh)n.dispose?.();
    if(n.geometry)geos.add(n.geometry);
    if(n.material?.userData.islandOwned)owned.add(n.material);
  });
  owned.forEach(m=>m.dispose());
  geos.forEach(geo=>geo.dispose());
  root.parent?.remove(root);
}
