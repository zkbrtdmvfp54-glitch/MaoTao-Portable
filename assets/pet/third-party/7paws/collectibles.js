// Small clay figures for the desk and the pet. Local +Z is the front.
// Merge each collectible into one mesh. The desk pieces retain their normals
// for the same view-dependent cel lighting in the shop and on the desktop.
(function (scope) {
'use strict';
const desk = Object.freeze({
  moonbun: {name:'月亮兔子',color:'#ffd466',figure:true},
  puddingcat: {name:'焦糖猫布丁',color:'#ffbf6c',figure:true},
  berrycream: {name:'草莓布丁',color:'#ff96ae',figure:true},
  gelato: {name:'薄荷甜筒',color:'#75ceda',figure:true},
  cloudcocoa: {name:'云朵热可可',color:'#80cbe3',figure:true},
  fairyhouse: {name:'莓果蘑菇屋',color:'#f78563',figure:true},
  musicbox: {name:'星愿音乐盒',color:'#97a3ff',figure:true},
  sail: {name:'逐星帆船',color:'#5bc7ec',figure:true},
  ghostlamp: {name:'幽灵提灯',color:'#ac99df',figure:true},
  wishpine: {name:'糖霜圣诞树',color:'#43bba1',figure:true},
  pumpkin: {name:'魔法南瓜灯',color:'#ff933d',figure:true},
  macaron: {name:'云朵马卡龙',color:'#ffe69f',figure:true,bakery:true},
  pretzel: {name:'可可碱水包',color:'#ba673d',figure:true,bakery:true},
  pinebun: {name:'黄油菠萝包',color:'#ffb84c',figure:true,bakery:true},
  flan: {name:'晚安焦糖布丁',color:'#ffd579',figure:true,bakery:true},
  souffle: {name:'莓莓舒芙蕾',color:'#f89989',figure:true,bakery:true},
  canele: {name:'爱心可露丽',color:'#a7563a',figure:true,bakery:true}
});
const bags = Object.freeze(['bag-bear','bag-teddy','bag-redpanda','bag-bun','bag-penguin','bag-shiba','bag-lamb','bag-chefmouse']);
const treats = Object.freeze(['lolly','candy','carrot','toast','strawberry','dango','heartpop','cookie','prawn','onigiri']);
const cream='#fff5db', snow='#fffdfa', ink='#472f39', blush='#fa9087', honey='#ffc054', mint='#55bb8b';
const tau = Math.PI*2;

// Light follows the camera. Keep the palette in the same colour space as
// the rest of the pet. The reversed silhouette shell has zero normals.
function enamel(T,bakery,rotor) {
  return new T.ShaderMaterial({
    defines:rotor?{MUSIC_STAR:1}:bakery?{PASTRY:1}:{},
    uniforms:rotor?{starPhase:{value:new T.Vector2(1,0)}}:{},
    vertexColors:true,
    vertexShader:`
      varying vec3 pigment;
      varying vec3 facing;
      #ifdef MUSIC_STAR
        attribute float spindle;
        uniform vec2 starPhase;
      #endif
      void main(){
        pigment=color;
        vec3 p=position, n=normal;
        #ifdef MUSIC_STAR
          if(spindle>.5){
            mat2 yaw=mat2(starPhase.x,-starPhase.y,starPhase.y,starPhase.x);
            p.xz=yaw*p.xz;
            n.xz=yaw*n.xz;
          }
        #endif
        facing=normalMatrix*n;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 pigment;
      varying vec3 facing;
      void main(){
        vec3 c=pigment;
        if(dot(facing,facing)>.00001){
          vec3 n=normalize(facing);
          float key=dot(n,vec3(-.445,.695,.565));
          float value=max(c.r,max(c.g,c.b));
          #ifdef PASTRY
          // Soft crust, butter-coloured reflected light and a short sugar glint.
          float shade=.32*(1.-smoothstep(-.4,.62,key))+.3*(1.-smoothstep(.04,.20,key));
          c*=mix(vec3(1.),vec3(.86,.68,.57),shade);
          c=mix(c,vec3(1.,.91,.62),value*.15*smoothstep(.45,.98,key));
          c=mix(c,vec3(1.,.79,.51),value*.26*(1.-smoothstep(.1,.45,n.z)));
          float sheen=dot(n,vec3(-.3,.472,.829));
          c=mix(c,vec3(1.,.993,.84),value*(.12*smoothstep(.94,.994,sheen)+.31*smoothstep(.988,.995,sheen)));
          #else
          float shadow=1.-smoothstep(.04,.155,key);
          float occlusion=1.-smoothstep(-.57,-.41,key);
          float terminator=.14*(1.-smoothstep(-.41,.46,key))+.20*shadow+.105*occlusion;
          vec3 shade=c*vec3(.69,.53,.76)+vec3(.038,.011,.069)*value;
          c=mix(c,shade,terminator*1.9);
          c=mix(c,vec3(1.,.941,.776),value*.085*smoothstep(.48,.84,key));
          float rim=1.-smoothstep(.08,.4,n.z);
          c=mix(c,vec3(1.,.812,.67),rim*.34*value*smoothstep(-.45,.50,n.x-n.y));
          float sheen=dot(n,vec3(-.265,.505,.821));
          float light=.125*smoothstep(.895,.986,sheen)+.31*smoothstep(.980,.989,sheen);
          c=mix(c,vec3(1.,.99,.919),light*value);
          #endif
        }
        gl_FragColor=vec4(c,1.);
        #include <encodings_fragment>
      }`
  });
}

// Clip the front skin at the carving. The rind, wall and recessed light use
// separate normals so a turn reveals the depth of each opening.
function carveLantern(T,geo) {
  const p=geo.attributes.position,paint=geo.attributes.tint;
  // Round off the carve's corners without losing the silhouette of the teeth.
  const soften=loop=>loop.flatMap(([x,y],i)=>{
    const [u,v]=loop[(i+1)%loop.length];
    return [[.8*x+.2*u,.8*y+.2*v],[.2*x+.8*u,.2*y+.8*v]];
  });
  const eye=soften([[.127,.041],[.273,.309],[.368,.353],[.519,.101],[.504,.026],[.245,.016]]);
  const cuts=[eye,eye.map(([x,y])=>[-x,y]),
    soften([[-.089,-.079],[0,.041],[.089,-.079],[.041,-.115],[-.041,-.115]]),
    soften([[-.498,-.097],[-.43,-.144],[-.258,-.176],[-.245,-.281],[-.135,-.292],
      [-.127,-.195],[.127,-.195],[.135,-.292],[.245,-.281],[.258,-.176],[.43,-.144],
      [.498,-.097],[.455,-.229],[.344,-.354],[.16,-.435],[.069,-.444],[.063,-.354],
      [-.061,-.354],[-.07,-.444],[-.16,-.435],[-.344,-.354],[-.455,-.229]])];
  function distance(x,y,z) {
    if(z<.28||Math.abs(x)>.69||y>.47||y<-.53)return 1;
    let sq=1,inside=false;
    for(const loop of cuts){
      for(let i=0,j=loop.length-1;i<loop.length;j=i++){
        const [u,v]=loop[j],[a,b]=loop[i],dx=a-u,dy=b-v;
        if((v>y)!==(b>y)&&x<u+(y-v)*dx/dy)inside=!inside;
        const t=Math.min(1,Math.max(0,((x-u)*dx+(y-v)*dy)/(dx*dx+dy*dy)));
        sq=Math.min(sq,(x-u-t*dx)**2+(y-v-t*dy)**2);
      }
    }
    return (inside?-1:1)*Math.sqrt(sq);
  }
  const skin=new T.Color('#a8391c'),rim=new T.Color('#7a271d'),flesh=new T.Color('#ff9f12');
  const xyz=[],rgb=[],tri=[],lit=[],edges=new Map();
  function add(x,y,z,c,light=false){
    const n=xyz.length/3;
    xyz.push(x,y,z);rgb.push(c.r,c.g,c.b);
    if(light)lit.push(n);
    return n;
  }
  const depth=.141;
  function candle(x,y,z){
    const f=Math.min(1,Math.abs(x)*.59+Math.abs(y)*.72);
    return add(x,y,z-depth,{r:1,g:.993-f*.3,b:.522-f*.551},true);
  }
  const dist=new Float32Array(p.count),color=new T.Color();
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),d=dist[i]=distance(x,y,z);
    if(d<0)candle(x,y,z);
    else add(x,y,z,color.fromBufferAttribute(paint,i).lerp(skin,.91*Math.max(0,1-d/.024)));
  }
  function edge(i,j){
    if(j<i)[i,j]=[j,i];
    const key=i*p.count+j;
    if(edges.has(key))return edges.get(key);
    const u=dist[i]/(dist[i]-dist[j]);
    const mix=attr=>attr.call(p,i)*(1-u)+attr.call(p,j)*u;
    const x=mix(p.getX),y=mix(p.getY),z=mix(p.getZ);
    const cut=[add(x,y,z,skin),add(x,y,z,rim),add(x,y,z-depth,flesh),candle(x,y,z)];
    edges.set(key,cut);return cut;
  }
  const idx=geo.index.array;
  for(let k=0;k<idx.length;k+=3){
    const a=idx[k],b=idx[k+1],c=idx[k+2];
    if((dist[a]<0)===(dist[b]<0)&&(dist[a]<0)===(dist[c]<0)){
      tri.push(a,b,c);continue;
    }
    let from,to;
    const outer=[],inner=[];
    for(let j=0;j<3;j++){
      const v=idx[k+j],w=idx[k+(j+1)%3],inside=dist[v]<0;
      (inside?inner:outer).push(v);
      if(inside===(dist[w]<0))continue;
      const e=edge(v,w);
      outer.push(e[0]);inner.push(e[3]);
      if(inside)to=e;else from=e;
    }
    for(const face of [outer,inner]){
      tri.push(face[0],face[1],face[2]);
      if(face.length===4)tri.push(face[0],face[2],face[3]);
    }
    tri.push(to[1],from[1],from[2],to[1],from[2],to[2]);
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('tint',new T.Float32BufferAttribute(rgb,3));
  geo.setIndex(tri);geo.deleteAttribute('normal');geo.computeVertexNormals();
  for(const index of lit)geo.attributes.normal.setXYZ(index,0,0,0);
}

function clay(T,porcelain=false) {
  const bakery=porcelain==='bakery';
  const root = new T.Group();
  const unit = porcelain?new T.SphereGeometry(1,30,20):new T.SphereGeometry(1,40,26);
  const dot = porcelain?new T.SphereGeometry(1,14,9):new T.SphereGeometry(1,16,12);
  const xyz = [], rgb = [], idx = [];
  function place(parent, obj, x,y,z, roll=0) {
    obj.position.set(x,y,z);
    obj.rotation.z=roll;
    parent.add(obj);
    return obj;
  }
  const group=(p,x=0,y=0,z=0,a=0)=>place(p,new T.Group(),x,y,z,a);
  function shape(p,geo,c,x,y,z,a,edge) {
    const part=group(p,x,y,z,a);
    part.userData={geo,c,edge};
    return part;
  }
  function blob(p,c,x,y,z,w,h=w,d=w,a=0,edge=0) {
    const part=shape(p,Math.max(w,h,d)<.13?dot:unit,c,x,y,z,a,edge);
    part.scale.set(w,h,d);
    return part;
  }
  function tube(p,c,points,r,edge=0,closed=false) {
    const path=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)),closed);
    const geo=new T.TubeGeometry(path,Math.max(10,points.length*2),r,8,closed);
    return shape(p,geo,c,0,0,0,0,edge);
  }
  function ring(p,c,x,y,z,r,thick,tilt=0,a=0,segments=40) {
    const part=shape(p,new T.TorusGeometry(r,thick,9,segments),c,x,y,z,a);
    part.rotation.x=tilt;
    return part;
  }
  function relief(p,c,path,x,y,z,depth,bevel=.03,a=0,edge=0) {
    const geo=new T.ExtrudeGeometry(path,{depth,steps:1,curveSegments:porcelain&&depth<.055?5:12,
      bevelEnabled:bevel>0,bevelSegments:porcelain?2:4,bevelSize:bevel,bevelThickness:bevel});
    geo.translate(0,0,-depth/2);
    return shape(p,geo,c,x,y,z,a,edge);
  }
  function pill(p,c,x,y,z,w,h,d,r,edge=0) {
    const s=new T.Shape(), b=Math.min(r*.58,d*.34), a=w-b, v=h-b, t=r-b;
    s.moveTo(-a+t,-v);s.lineTo(a-t,-v);
    s.quadraticCurveTo(a,-v,a,-v+t);s.lineTo(a,v-t);s.quadraticCurveTo(a,v,a-t,v);
    s.lineTo(-a+t,v);s.quadraticCurveTo(-a,v,-a,v-t);s.lineTo(-a,-v+t);
    s.quadraticCurveTo(-a,-v,-a+t,-v);
    return relief(p,c,s,x,y,z,2*(d-b),b,0,edge);
  }
  function star(p,c,x,y,z,r,a=0) {
    const outline=[];
    for(let j=0;j<10;j++) {
      const u=j*Math.PI/5, v=r*(j%2 ? .386:1.01);
      outline.push([Math.sin(u)*v, Math.cos(u)*v]);
    }
    const s=new T.Shape();
    const mid=(a,b)=>[(a[0]+b[0])*.5,(a[1]+b[1])*.5];
    s.moveTo(...mid(outline[9],outline[0]));
    outline.forEach((v,i)=>s.quadraticCurveTo(...v,...mid(v,outline[(i+1)%10])));
    return relief(p,c,s,x,y,z,r*.23,r*.145,a,.007);
  }
  function eyes(p,w,h,d,{cx=.365,cy=.02,size=.088,flush=true,sleep=false,shine=true}={}) {
    for(const s of [-1,1]) {
      const x=w*cx*s, y=h*cy, z=d*Math.sqrt(1-cx*cx-cy*cy);
      if(sleep) {
        tube(p,ink,[[x-size,y,z-.023],[x,y-.034,z+.007],[x+size,y,z-.023]],size*.21);
      } else {
        blob(p,ink,x,y,z,size,size*1.16,size*.62);
        if(shine) blob(p,snow,x-size*.24,y+size*.44,z+size*.52,size*.28);
      }
      if(flush) {
        const px=(cx+.155)*s,py=cy-.2;
        const cheek=blob(p,blush,w*px,h*py,d*Math.sqrt(Math.max(.01,1-px*px-py*py)),size*1.37,size*.69,.026);
        cheek.rotation.y=s*.43;cheek.rotation.x=.18;
      }
    }
  }
  function leaf(p,x,y,z,a,size,c=mint) {
    const stem=group(p,x,y,z,a);
    blob(stem,c,0,size*.46,0,size*.30,size*.56,size*.18,0,.012);
    blob(stem,'#c6eb83',0,size*.41,size*.169,size*.045,size*.26,.012);
    return stem;
  }
  function berry(p,x,y,z,r,roll=0) {
    const b=group(p,x,y,z,roll);
    b.scale.setScalar(r);
    loft(b,'#f5576a',[[0,-.98,0,0],[0,-.8,0,.41],[0,-.235,0,.764],[0,.361,0,.873],[0,.708,0,.654],[0,.813,0,0]],{
      cols:36,rings:24,edge:.038*r,paint:(q,a,v)=>mix('#ff8c8b','#ed3659',smooth(.215,.8,v))
    });
    for(let i=0;i<5;i++){
      const k=group(b,0,.789,0);
      k.rotation.y=tau*i/5;
      blob(k,i%2?'#67b662':'#91cb5a',0,0,.334,.207,.113,.395).rotation.x=.245;
    }
    blob(b,'#73af43',.049,.882,0,.105,.224,.098,-.421);
    for(let j=0;j<3;j++)for(let i=0;i<7;i++){
      const a=tau*(i+(j%2)*.5)/7+.16,k=group(b);
      k.rotation.y=a;
      blob(k,'#ffe89c',0,.403-j*.412,[.862,.848,.682][j],.066,.103,.047).rotation.x=.38*j;
    }
    blob(b,'#ffdacf',-.412,.478,.676,.106,.198,.069,-.58);
    return b;
  }
  function cherry(p,x,y,z,s=.17) {
    blob(p,'#e94752',x,y,z,s,s*.94,s,0,.012);
    tube(p,'#77563e',[[x,y+s*.75,z],[x+s*.23,y+s*1.5,z],[x+s*.6,y+s*1.97,z]],s*.1);
    blob(p,'#fff2cf',x-s*.41,y+s*.39,z+s*.8,s*.2,s*.27,s*.08,-.6);
  }
  // A lathed or swept, hand-shaped surface. Sections are [x,y,z,rx,rz].
  // Shape and paint can vary over the same continuous surface (cream caps,
  // coat markings, sea foam) so there is no seam at colour changes.
  const clamp=x=>Math.min(1,Math.max(0,x));
  const smooth=(a,b,t)=>{const k=clamp((t-a)/(b-a));return k*k*(3-2*k)};
  const palette = new Map();
  function toneOf(hex) {
    if(typeof hex!=='string')return hex;
    if(!palette.has(hex))palette.set(hex,new T.Color(hex));
    return palette.get(hex);
  }
  const mix=(a,b,t)=>toneOf(a).clone().lerp(toneOf(b),clamp(t));
  function loft(p,base,rows,opt={}) {
    const cols=opt.cols||48, rings=opt.rings||Math.max(12,rows.length*4);
    const coord=[],indices=[],paint=[];
    const path=new T.CatmullRomCurve3(rows.map(a=>new T.Vector3(a[0],a[1],a[2])),false,'catmullrom',.46);
    const section=new T.CatmullRomCurve3(rows.map(a=>new T.Vector3(a[3],a[4]??a[3],0)),false,'catmullrom',.46);
    const pow=(x,k)=>Math.sign(x)*Math.abs(x)**k;
    for(let i=0;i<=rings;i++){
      const v=i/rings, at=path.getPoint(v), radii=section.getPoint(v);
      const axis=opt.sweep?path.getTangent(v):null;
      const tilt=axis?Math.atan2(-axis.x,axis.y):0;
      for(let j=0;j<cols;j++){
        const a=tau*j/cols;
        const w=pow(Math.sin(a),opt.round||1)*Math.max(0.00002,radii.x);
        const d=pow(Math.cos(a),opt.round||1)*Math.max(0.00002,radii.y);
        const loc=new T.Vector3(at.x+Math.cos(tilt)*w,at.y+Math.sin(tilt)*w,at.z+d);
        if(opt.warp)opt.warp(loc,a,v);
        coord.push(loc.x,loc.y,loc.z);
        if(opt.paint){
          const c=toneOf(opt.paint(loc,a,v));
          paint.push(c.r,c.g,c.b);
        }
        if(i){
          const k=(i-1)*cols+j, n=(i-1)*cols+(j+1)%cols;
          indices.push(k,n,n+cols,k,n+cols,k+cols);
        }
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(coord,3));
    if(paint.length)geo.setAttribute('tint',new T.Float32BufferAttribute(paint,3));
    geo.setIndex(indices);geo.computeVertexNormals();
    return shape(p,geo,base,0,0,0,0,opt.edge);
  }
  const sweep=(p,col,rows,edge=.012,options={})=>loft(p,col,rows,{sweep:true,cols:22,rings:36,edge,...options});
  function curve(p,col,points,r,edge=0){
    tube(p,col,points,r,edge);
    for(const i of [0,points.length-1])blob(p,col,...points[i],r);
  }
  function jellyEye(p,x,y,z,r,s=1,col='#6f414a',tilt=.13) {
    const e=group(p,x,y,z,-s*.086);e.rotation.y=s*tilt;
    blob(e,'#432839',0,0,-.012,r*1.035,r*1.14,r*.53);
    blob(e,'#261a31',0,0,.002,r*.915,r*1.038,r*.473);
    blob(e,col,0,-r*.54,r*.382,r*.695,r*.389,r*.135);
    blob(e,'#fff8eb',-r*.29,r*.385,r*.422,r*.33,r*.337,r*.125);
    blob(e,'#fffbf3',.36*r,-.205*r,.48*r,r*.139);
  }
  function rouge(p,x,y,z,w,tilt=0,pink='#ff8984'){
    const b=group(p,x,y,z);
    b.rotation.y=tilt;
    blob(b,pink,0,0,0,w,w*.47,w*.202);
    for(let i=0;i<2;i++)blob(b,'#ffdad1',(i-.5)*w*.439,0,w*.193,w*.053,w*.224,w*.035,-.27);
  }
  function gleam(p,x,y,z,w,a=-.6,col='#fffdf2') {
    const b=group(p,x,y,z,a);
    blob(b,col,0,0,0,.27*w,w,w*.19);
    blob(b,col,0,1.48*w,0,w*.233);
  }
  function gem(p,c,x,y,z,r,a=0) {
    const shape2=new T.Shape();
    for(let j=0;j<10;j++){
      const u=j*Math.PI/5, r0=r*(j%2?.42:.849);
      const px=Math.sin(u)*r0,py=Math.cos(u)*r0;
      if(j===0)shape2.moveTo(px,py);else shape2.lineTo(px,py);
    }
    shape2.closePath();
    const panel=group(p,x,y,z,a);
    relief(panel,c,shape2,0,0,0,.19*r,.14*r,0,.02*r);
    blob(panel,cream,-.14*r,.31*r,.25*r,.084*r,.155*r,.022*r,-.41);
    return panel;
  }
  function blossom(p,x,y,z,r,petals=cream) {
    for(let j=0;j<5;j++){
      const a=j*tau/5;
      blob(p,petals,x+Math.sin(a)*r*.526,y+Math.cos(a)*r*.526,z,r*.384,r*.487,r*.25,-a,.007);
    }
    blob(p,'#ffad21',x,y,z+.25*r,r*.395,r*.397,r*.26);
    blob(p,'#fff5ad',x-.1*r,y+.161*r,z+.485*r,r*.108);
  }
  // Smooth normals on rounded surfaces and a narrow, cool three-tone band
  // under each volume keep the colours readable on a 180 px desktop pet.
  function finish(name,scale=1,rotor=null) {
    const normals=porcelain?[]:null;
    // Mark the star and its face before merging. One uniform then drives a
    // rigid rotation around local Y without moving the clouds or the plinth.
    const spindle=rotor?[]:null;
    if(rotor)rotor.traverse(part=>{part.userData.spindle=1});
    root.updateMatrixWorld(true);
    const pos=new T.Vector3(), n=new T.Vector3(), mat=new T.Matrix3();
    const light=new T.Vector3(-.37,.75,.55).normalize();
    const base=new T.Color(), color=new T.Color(), border=new T.Color(), glint=new T.Color(1,.98,.92);
    const tone=(a,b,t)=>Math.max(0,Math.min(1,(t-a)/(b-a)));
    root.traverse(obj=>{
      const {geo,c,edge}=obj.userData;
      if(!geo)return;
      const {position,normal,tint}=geo.attributes, vertex=geo.index;
      const off=xyz.length/3, count=position.count;
      if(spindle)for(let j=0;j<count*(edge?2:1);j++)spindle.push(obj.userData.spindle||0);
      mat.getNormalMatrix(obj.matrixWorld);
      base.set(c);border.copy(base).multiplyScalar(.46).lerp(new T.Color('#654153'),.26);
      if(bakery)border.set('#602c22').lerp(base,.362);
      for(let i=0;i<count;i++) {
        pos.fromBufferAttribute(position,i).applyMatrix4(obj.matrixWorld);
        n.fromBufferAttribute(normal,i).applyMatrix3(mat).normalize();
        if(tint)base.fromBufferAttribute(tint,i);
        if(porcelain){
          if(obj.userData.print)normals.push(0,0,0);
          else normals.push(n.x,n.y,n.z);
          color.copy(base);
        }else{
          const bright=n.dot(light);
          const k=.78+.059*tone(-.67,-.28,bright)+.065*tone(-.26,-.17,bright)+.076*tone(-.18,.55,bright)+.02*tone(.53,.71,bright);
          color.copy(base).multiplyScalar(k);
          color.r+=.044*(1-tone(-.46,.2,bright));
          color.b+=.046*(1-tone(-.46,.2,bright));
          color.lerp(glint,.098*tone(.84,.975,bright));
        }
        xyz.push(pos.x,pos.y,pos.z);
        rgb.push(color.r,color.g,color.b);
        if(edge) {
          if(porcelain)normals.push(0,0,0);
          pos.addScaledVector(n,edge);
          xyz.push(pos.x,pos.y,pos.z);rgb.push(border.r,border.g,border.b);
        }
      }
      const index=i=>off+(vertex?vertex.getX(i):i)*(edge?2:1);
      for(let j=0;j<(vertex?vertex.count:count);j+=3) {
        const a=index(j),b=index(j+1),c0=index(j+2);
        idx.push(a,b,c0);
        if(edge)idx.push(c0+1,b+1,a+1);
      }
      if(geo!==unit && geo!==dot)geo.dispose();
    });
    unit.dispose();dot.dispose();
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    if(porcelain)geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    if(spindle)geo.setAttribute('spindle',new T.Uint8BufferAttribute(spindle,1));
    geo.setIndex(idx);
    geo.computeBoundingSphere();
    const mesh=new T.Mesh(geo,porcelain?enamel(T,bakery,rotor):new T.MeshBasicMaterial({vertexColors:true}));
    mesh.scale.setScalar(scale);
    mesh.name=name;
    return mesh;
  }
  return {root,group,blob,tube,ring,relief,pill,star,eyes,leaf,cherry,loft,sweep,curve,rouge,gem,gleam,blossom,jellyEye,smooth,mix,berry,finish};
}

// The bakery series uses opaque rolled dough, piped cream and cocoa
// linework. The decoration follows each pastry around the turntable.
function makePastry(T,id) {
  const {root:p,group,blob,curve,ring,tube,loft,sweep,rouge,gleam,finish,mix,smooth,berry,relief,leaf}=clay(T,'bakery');
  const pair=[-1,1],milk='#fff8de',ivory='#fffdf1',cocoa='#603329',tea='#a35030',honey='#ffce6d';
  function ear(b,k,x,y,z,w,h,c,inside){
    const e=group(b,k*x,y,z,-.146*k);
    loft(e,c,[[0,-h*.38,0,w*.77,w*.57],[0,0,0,w,w*.69],[k*w*.097,h*.426,0,w*.725,w*.562],
      [k*w*.19,h*.847,0,w*.373,w*.324],[k*w*.194,h,0,0]],{cols:26,rings:15,edge:Math.min(.018,.09*w)});
    if(inside)blob(e,inside,k*.024,h*.314,.52*w,.522*w,.396*h,w*.18,-.14*k).rotation.x=-.33;
    return e;
  }
  function dotEye(b,x,y,z,r,k,light,tilt=.23){
    const e=group(b,k*x,y,z);e.rotation.y=k*tilt;
    if(light)blob(e,light,0,0,0,r*1.238,r*1.301,r*.348);
    blob(e,'#603122',-k*.063*r,.041*r,.157*r,r*.836,r*.958,r*.38);
    blob(e,ivory,-.301*r,.361*r,.497*r,r*.202,r*.209,r*.096);
  }
  function sleepy(b,x,y,z,size,k,tilt=.2,angle=0,c=cocoa){
    const a=group(b,k*x,y,z,k*angle);a.rotation.y=k*tilt;
    curve(a,c,[[-size,0,0],[0,-.019*size,.007],[size,.075*size,0]],.227*size);
  }
  function squint(b,x,y,z,r,k,c=cocoa){
    const e=group(b,k*x,y,z);e.rotation.y=k*.23;
    curve(e,c,[[.89*k*r,.626*r,-.006],[-.67*k*r,0,0],[.85*k*r,-.54*r,-.003]],r*.217);
  }
  function snout(b,x,y,z,r,c=cocoa){
    blob(b,c,x,y,z,r,.659*r,.391*r);
    blob(b,c,x,y-.315*r,z,.591*r,.537*r,.363*r);
  }
  function glossy(b,x,y,z,w,tilt=0,roll=-.21){
    const a=group(b,x,y,z,roll);a.rotation.y=tilt;
    blob(a,ivory,0,0,0,w,w*.344,.018);
    blob(a,ivory,1.57*w,.077*w,-.003,.23*w);
  }
  function littleLoaf(root,k,look){
    const h=group(root);
    h.rotation.y=k*tau/5;
    const b=group(h,0,.669,.632,k*.047);
    loft(b,milk,[[0,-.294,0,0],[0,-.274,0,.275,.218],[0,-.194,0,.414,.312],
      [0,.025,0,.382,.294],[0,.173,0,.289,.238],[0,.205,0,.019]],{
      edge:.018,cols:32,rings:20,round:.881,paint:(q,t,v)=>mix('#ffcf92',ivory,smooth(.23,.514,v))
    });
    for(const s of pair){
      ear(b,s,.261,.091,.046,.121,.194,milk,'#f9af93');
      if(s===look)squint(b,.147,-.043,.301,.061,s,'#b26836');
      else dotEye(b,.147,-.056,.291,.08,s,'#ffdd8b');
      blob(b,'#ffa194',s*.251,-.141,.26,.044,.017,.008,-s*.21);
    }
    snout(b,0,-.119,.313,.036,'#ee8981');
  }
  function custard(b,x,y,z,size,roll=0){
    const g=group(b,x,y,z,roll);g.scale.setScalar(size);
    loft(g,ivory,[[0,-.14,0,0],[0,0,0,.76],[0,.28,0,1],[0,.55,0,.87],[-.13,.82,0,.62],
      [-.15,1,0,.4],[.009,1.176,0,.222],[.237,1.269,0,0]],{
      cols:48,rings:31,edge:.06*size,
      warp(q,a,v){const d=1+.095*Math.cos(6*a+v*9);q.x*=d;q.z*=d;},
      paint:(q,a,v)=>mix('#ffdfac',ivory,smooth(.15,.66,v))
    });
  }
  if(id==='macaron'){
    // Two flower-shaped shells with an airy ruffled foot. Five different
    // little milk fillings wrap around the centre, including the back.
    for(const k of pair){
      const b=group(p,0,k>0?.892:.442,0);
      b.rotation.x=k>0?.128:Math.PI;
      loft(b,honey,[[0,0,0,0],[0,.004,0,.669],[0,.033,0,.849],[0,.11,0,.88],
        [0,.156,0,.952],[0,.281,0,.953],[0,.424,0,.809],[0,.502,0,.519],[0,.531,0,0]],{
        cols:84,rings:39,edge:.019,
        warp(q,a,v){
          const k=1+(.091-.023*v)*Math.cos(6*a)+.012*Math.sin(41*a)*Math.exp(-(((v-.293)*13)**2));
          q.x*=k;q.z*=k;q.y*=b.position.y<.6?.822:1;
        },
        paint:(q,t,v)=>mix(mix('#ffcf72','#e39443',smooth(.179,.409,v)),mix('#ffc35b','#fff0a6',smooth(.53,.844,v)),smooth(.393,.505,v))
      });
      for(let j=0;j<21;j++){
        const a=tau*(j+.14)/21,r=.887*(1+.09*Math.cos(6*a));
        blob(b,'#ffc66f',Math.sin(a)*r,.069,Math.cos(a)*r,.052,.044,.051);
      }
      if(k>0){
        const stamp=group(b,0,.475,.393,.097);stamp.rotation.x=-1.032;
        blob(stamp,'#df8b3e',0,-.026,-.017,.139,.102,.032);
        blob(stamp,'#f2b351',0,-.043,.006,.151,.092,.037);
        for(const side of pair){
          blob(stamp,'#edaf4f',.073*side,.143,.034,.047,.068,.029,-.28*side);
          blob(stamp,'#edaf4f',.181*side,.061,.011,.044,.056,.026,-.42*side);
        }
        for(const s of pair)glossy(b,s*.44,.333,.782,.075,.54*s,s*.48);
      }
    }
    for(let i=-2;i<=2;i++)littleLoaf(p,i,i===0?0:Math.sign(i));
  }else if(id==='pretzel'){
    // The split is a soft, irregular, star-shaped crease in the glossy crust.
    const b=group(p,0,.51,0);b.rotation.x=.584;
    const crease=a=>.091*Math.cos(a*5)-.037*Math.cos(a*10);
    loft(b,tea,[[0,-.47,0,0],[0,-.43,0,.53],[0,-.282,0,.863],[0,.006,0,1.005],[0,.315,0,.938],
      [0,.473,0,.786],[0,.494,0,.694],[0,.417,0,.661],[0,.258,0,.485],[0,.215,0,0]],{
      edge:.019,cols:80,rings:49,
      warp(q,a,v){
        const d=1-crease(a)*smooth(.35,.66,v);
        q.x*=d;q.z*=d;q.y+=.72*crease(a)*smooth(.35,.65,v)*smooth(1,.87,v);
      },paint(q,a,v){
        return mix(mix(mix('#ffdb86','#cc6838',smooth(.174,.366,v)),'#99422c',smooth(.32,.69,v)),milk,smooth(.687,.759,v));
      }
    });
    for(let j=0;j<16;j++){
      const g=group(b);g.rotation.y=j*2.401;
      const u=(j%3)*.077;
      blob(g,ivory,0,.122+u,1.003-u*.32,.029,.014,.017,j*.57);
    }
    const kitten=group(b,0,.536,0,.047);kitten.rotation.x=-.317;
    for(const s of pair)ear(kitten,s,.332,.132,.024,.128,.32,'#654036','#f5bc91');
    blob(kitten,'#69433b',0,0,0,.495,.399,.388,0,.021);
    for(const s of pair){
      squint(kitten,.208,.019,.358,.108,s,'#ffdc74');
      const f=group(b,.302*s,.508,.458,-.19*s);f.rotation.x=.39;
      blob(f,'#764635',0,0,0,.162,.156,.168,0,.019);
      for(const k of pair)blob(f,'#995846',.052*k,-.06,.147,.012,.044,.011,.032*k);
    }
    snout(kitten,0,-.063,.387,.057,'#d4a18b');
    glossy(b,-.794,.346,.473,.084,-.92,.55);
  }else if(id==='pinebun'){
    // Score both diagonals in the dome, so the toasted edge catches light.
    function cut(q){
      const u=(q.x+.691*q.z)*6.85,v=(q.x-.691*q.z)*6.85;
      return Math.exp(-Math.pow(Math.min(Math.abs(Math.cos(u)),Math.abs(Math.cos(v)))*4.48,2))*smooth(.488,1.1,q.y);
    }
    loft(p,honey,[[0,.017,0,0],[0,.024,0,.557,.529],[0,.132,0,.854,.714],[0,.373,0,.991,.791],
      [0,.667,0,.946,.739],[0,.935,0,.803,.609],[0,1.109,0,.592,.451],[0,1.221,0,.353,.272],[0,1.276,0,0]],{
      cols:132,rings:70,edge:.021,round:.914,
      warp(q){const m=cut(q);q.y-=.035*m;q.x*=1-.018*m;q.z*=1-.021*m;},
      paint:q=>mix(mix('#fff2a9','#f79940',smooth(.261,.974,q.y)),'#ac5422',cut(q)*.84)
    });
    for(const k of pair){
      ear(p,k,.474,1.016,.011,.242,.377,'#ffdb6c','#fff4a9');
      dotEye(p,.342,.551,.736,.158,k,milk,.28);
      rouge(p,k*.544,.373,.685,.086,.414*k);
    }
    snout(p,0,.408,.801,.066);
    curve(p,cocoa,[[0,.324,.799],[0,.303,.788],[.012,.283,.788]],.015);
    glossy(p,-.337,1.013,.499,.082,-.256,.398);
    glossy(p,.244,1.082,.431,.046,.32,-.23);
  }else if(id==='flan'){
    // Ceramic rim, a shallow caramel pool, and two little paws in the custard.
    loft(p,ivory,[[0,0,0,0],[0,.014,0,.639],[0,.104,0,1.011],[0,.173,0,1.062],[0,.179,0,1.019],[0,.13,0,.9],[0,.09,0,0]],{edge:.016});
    ring(p,'#f5ae72',0,.168,0,.999,.015,Math.PI/2);
    loft(p,tea,[[0,.088,0,0],[0,.129,0,.91],[0,.159,0,.877],[0,.152,0,0]],{cols:59,edge:.008,
      warp(q,a){const k=1+.035*Math.sin(7*a)+.02*Math.cos(11*a);q.x*=k;q.z*=k;}});
    const b=group(p,0,.152,0);
    loft(b,honey,[[0,0,0,0],[0,.006,0,.551],[0,.102,0,.743],[0,.246,0,.754],[0,.515,0,.655],
      [0,.716,0,.691],[0,.964,0,.636],[0,1.137,0,.471],[0,1.191,0,0]],{
      cols:58,rings:40,edge:.019,round:.943,paint:q=>mix(mix('#efa33f','#ffe987',smooth(.008,.186,q.y)),'#ffda65',smooth(.753,1.1,q.y))});
    for(const k of pair){
      ear(b,k,.379,.991,-.013,.199,.35,'#e09241','#ffc666');
      const f=group(b,.293*k,.308,.633,.31*k);f.rotation.y=.32*k;
      blob(f,'#ffe482',0,0,0,.149,.197,.106,0,.012);
      sleepy(b,.309,.772,.62,.12,k,.44,-.086);
      rouge(b,.432*k,.627,.532,.078,.675*k);
    }
    snout(b,0,.7,.7,.055,'#ba6c34');
    glossy(b,.46,.448,.518,.064,.76,.75);
    const drips=a=>.057*Math.cos(6*a+.2)+.142*Math.pow(.5+.5*Math.cos(5*a-.84),7);
    loft(b,'#bd5726',[[0,1.061,0,0],[0,1.045,0,.546],[0,1.054,0,.616],[0,1.14,0,.559],[0,1.23,0,.342],[0,1.242,0,0]],{
      cols:92,rings:31,edge:.014,warp(q,a,v){
        const d=drips(a)*(1-smooth(.36,.604,v));q.y-=d;
        q.x*=1+.73*d;q.z*=1+.73*d;
      },paint:(q,a,v)=>mix('#aa4828','#e47335',smooth(.37,.82,v))});
    const bow=group(b,.243,1.269,.289,-.205);
    for(const k of pair)blob(bow,'#c75b29',k*.129,.026,0,.119,.117,.092,k*.26,.009);
    blob(bow,'#f08640',0,0,.059,.078,.084,.076,0,.007);
    glossy(bow,.153,.08,.078,.029);
  }else if(id==='souffle'){
    for(let i=0;i<=1;i++){
      const b=group(p,i?.026:-.037,.259+i*.48,0,i?-.032:.027);b.rotation.y=i?-.084:.141;
      loft(b,honey,[[0,-.235,0,0],[0,-.224,0,.657],[0,-.146,0,.848],[0,.066,0,.908],[0,.213,0,.843],[0,.294,0,.64],[0,.31,0,0]],{
        cols:48,rings:28,round:.922,edge:.017,
        paint:(q,a,v)=>mix(mix('#cb6637','#ffe798',smooth(.178,.468,v)),'#ed9f42',smooth(.562,.875,v))});
      for(const k of pair){
        ear(b,k,.428,.154,.719,.141,.199,'#ffc461','#ff9474');
        if(i)sleepy(b,.228,.014,.898,.094,k,.19,.308);
        else dotEye(b,.217,-.006,.892,.065,k,ivory);
        rouge(b,k*.382,-.054,.839,.055,k*.382);
      }
      curve(b,cocoa,[[-.112,-.067,.904],[-.061,-.083,.916],[0,-.054,.916],[.061,-.083,.916],[.112,-.067,.904]],.015);
      if(!i)for(let j=0;j<3;j++)blob(b,milk,.421+j*.128,-.093+(j%2)*.071,.822-j*.07,.047,.031,.031,.34,.008);
    }
    const cap=group(p,.027,1.007,0,-.033);
    loft(cap,ivory,[[0,-.018,0,0],[0,-.021,0,.63],[0,-.031,0,.773],[0,.076,0,.733],[0,.129,0,.431],[0,.108,0,0]],{
      cols:84,rings:28,edge:.013,
      warp(q,a,v){
        const k=(.5+.5*Math.sin(7*a-.55))**3*(1-smooth(.4,.803,v));
        q.y-=.099*k;q.x*=1+.078*k;q.z*=1+.078*k;
      }});
    for(const a of [-.909,1.88,-2.652]){
      const g=group(cap);g.rotation.y=a;
      sweep(g,ivory,[[0,-.973,.935,0],[-.056,-.953,.94,.084],[-.073,-.79,.958,.063],[-.027,-.531,.89,.046],
        [.012,-.326,.914,.062],[0,-.171,.906,.082],[0,-.01,.809,.103],[0,.059,.639,.099]],.012);
      blob(g,ivory,0,-.969,.967,.161,.059,.128,0,.012);
    }
    berry(cap,-.137,.346,-.092,.367,.242);
    for(const k of pair){
      const a=group(cap,.166+.169*k,.235,.251-.094*k,-.19*k);
      blob(a,'#506cbe',0,0,0,.178,.16,.172,0,.012);
      const top=group(a,.012,.109,.118);top.rotation.x=-.711;
      for(let j=0;j<5;j++)blob(top,'#364378',.036*Math.cos(tau*j/5),.036*Math.sin(tau*j/5),0,.036,.024,.012,tau*j/5);
      glossy(a,-.086,.082,.121,.031,-.33,.416);
    }
  }else if(id==='canele'){
    // A whole fluted canelé in front of a peach-coloured cut centre.
    const half=group(p,.462,0,-.223);half.rotation.y=.171;
    const b=group(p,-.338,0,.14);b.rotation.y=-.147;
    function cake(g,whole){
      loft(g,tea,[[0,.019,0,0],[0,.025,0,.467],[0,.127,0,.541],[0,.48,0,.513],
        [0,.899,0,.45],[0,1.04,0,.391],[0,1.073,0,.261],[0,.981,0,0]],{
        cols:100,rings:39,edge:.019,
        warp(q,a,v){
          const k=1+.082*Math.cos(10*a+.223)*smooth(.018,.238,v);
          q.x*=k;q.z*=k;
          if(!whole&&q.z>.127)q.z=.127+Math.min(.027,(q.z-.127)*.14);
        },
        paint(q,a,v){
          const groove=(1-Math.cos(10*a+.223))*.5;
          return mix(mix('#cc7040','#994129',smooth(.338,1.034,q.y)),'#723021',groove*(.37+.4*groove));
        }
      });
    }
    cake(b,true);cake(half,false);
    loft(half,'#ffd581',[[0,.054,.16,0,0],[0,.071,.16,.371,.052],[0,.119,.16,.474,.079],
      [0,.491,.16,.445,.099],[0,.859,.16,.356,.092],[0,.962,.16,.271,.066],[0,.975,.156,0,0]],{edge:.011,round:.569,paint:q=>mix('#ffb662','#ffdf8c',smooth(.073,.586,q.y))});
    for(const k of pair){
      ear(half,k,.24,.878,.16,.114,.163,'#ffd979','#f2a451');
      dotEye(half,.181,.569,.269,.099,k,ivory,.086);
      for(let j=0;j<7;j++){
        const x=.061+(.17+.09*Math.sin(j*8))*(j%2?.67:1);
        blob(half,j%2?'#ffb755':'#ffe8ab',k*x,.154+(j%3)*.094+(j%2)*.033,.25,.017+.01*(j%2),.021,.012);
      }
    }
    snout(half,0,.482,.255,.041,'#d68c44');
    custard(half,0,1.033,.003,.345,-.211);
    sweep(half,ivory,[[.037,.731,.232,0],[.017,.781,.244,.061, .042],[-.043,.951,.213,.048],[0,1.098,.127,.139]],.011);
    custard(b,0,1.021,0,.327,.02);
    const heart=new T.Shape();heart.moveTo(0,-.167);
    heart.bezierCurveTo(.048,-.144,.253,.009,.165,.132);
    heart.bezierCurveTo(.107,.215,.036,.163,0,.119);
    heart.bezierCurveTo(-.036,.163,-.107,.215,-.165,.132);
    heart.bezierCurveTo(-.253,.009,-.048,-.144,0,-.167);
    relief(b,'#a74832',heart,0,1.42,.119,.106,.033,-.205,.012);
    glossy(b,-.113,1.516,.206,.033,.05,.492);
    for(let i=0;i<10;i++){
      const a=group(b);a.rotation.y=tau*i/10-.0223;
      blob(a,'#ef9d6a',0,.981,.454,.025,.044,.022,-.322);
    }
  }
  const model=finish('figure:'+id,.359);
  model.rotation.set(-.022,id==='canele'?-.058:.063,0);
  return model;
}

function makeFigure(T,id) {
  if(!Object.hasOwn(desk,id)) return null;
  if(desk[id].bakery)return makePastry(T,id);
  let rotor=null;
  const {root:p,group,blob,tube,ring,relief,pill,star,eyes,leaf,cherry,loft,sweep,curve,rouge,gem,gleam,blossom,smooth,mix,berry,finish}=clay(T,id!=='moonbun');
  const pair=[-1,1];
  function tide(p,rx,rz,foam) {
    const pool=group(p);
    pool.scale.set(rx,1,rz);
    loft(pool,'#379bc3',[[0,.011,0,0],[0,.013,0,.83],[0,.054,0,.975],[0,.108,0,1],[0,.19,0,.957],[0,.226,0,.76],[0,.24,0,0]],{
      edge:.012,cols:86,rings:28,
      warp(q,a,v){
        const ripple=.044*Math.sin(5*a+.46)+.029*Math.cos(8*a-.47);
        q.x*=1+ripple;q.z*=1+ripple;q.y+=(ripple*.86+.024*Math.sin(3*a-.31))*Math.sin(v*Math.PI);
      },paint(q,a,v){
        const blue=mix('#387dba','#7dedee',smooth(.04,.196,q.y));
        return mix(blue,foam,smooth(.49,.69,v)*smooth(.31,.82,Math.sin(5*a+1.02)+.13*Math.cos(6*a)));
      }
    });
    for(const [x,y,z,a] of [[-.52,.215,.705,-.11],[.11,.23,.9,.11],[.52,.201,.72,.16]]){
      const r=group(pool,x,y,z,a);
      r.rotation.y=x*.95;
      blob(r,foam,0,0,0,.131,.016,.024);
      blob(r,foam,.182,0,0,.036,.016,.024);
    }
    return pool;
  }
  function drop(p,x,y,z,r,a) {
    const bead=group(p,x,y,z,a);
    bead.scale.setScalar(r);
    loft(bead,'#4bbde8',[[0,-.97,0,0],[0,-.71,0,.31],[0,.094,0,.667],[0,.575,0,.544],[0,.775,0,.01]],{
      paint:(_,a,v)=>mix('#3387de','#a5fbff',v),edge:.074*r,cols:20
    });
    blob(bead,whitePearl,-.18,.326,.561,.133,.207,.059,-.513);
  }
  const whitePearl='#f9fff9';
  // Match the pet's coloured iris, dark pupil and simple round catchlights.
  // Print them on the curved face so the scene light can't tint the ink.
  function buttonEye(parent,x,y,z,r,k,iris,tilt,pitch=0){
    const eye=group(parent,x,y,z,-k*.034);
    eye.rotation.y=k*tilt;eye.rotation.x=pitch;
    function patch(c,u,v,d,rx,ry,rz){
      blob(eye,c,u*r,v*r,d*r,rx*r,ry*r,rz*r).userData.print=true;
    }
    patch(iris,0,0,0,1,1.078,.32);
    patch('#0e0c13',-.027*k,.002,.193,.694,.786,.196);
    patch('#fffefc',-.235,.264,.363,.189,.186,.063);
    patch('#fffefc',.229,-.237,.362,.094,.104,.046);
  }
  function smileEye(parent,x,y,z,r,k,tilt){
    const eye=group(parent,x,y,z,-k*.095);
    eye.rotation.y=k*tilt;
    curve(eye,'#38222c',[[-r,0,0],[-.464*r,.469*r,.003],[0,.557*r,.003],
      [.464*r,.469*r,.003],[r,0,0]],.223*r);
  }
  // A soft star with two domed faces and a round seam. Revolve around the
  // front axis so the outline is still plump at the ends of a turntable.
  function cushion(parent,x,y,z,r,a=0,light='#fff09a',dark='#ff9d32'){
    const panel=group(parent,x,y,z,a);
    panel.scale.setScalar(r);
    const form=group(panel);form.rotation.x=-Math.PI/2;
    loft(form,dark,[[0,-.405,0,0],[0,-.38,0,.28],[0,-.29,0,.566],[0,-.163,0,.744],[0,0,0,.796],
      [0,.163,0,.744],[0,.29,0,.566],[0,.38,0,.28],[0,.405,0,0]],{
      cols:r>.64?140:r>.24?70:40,rings:r>.64?40:r>.24?27:14,edge:.025*r,
      warp(q,t){
        const k=Math.hypot(q.x,q.z)/.796;
        const wave=1+(.207*Math.cos(5*t)-.012*Math.cos(10*t)-.016*Math.cos(15*t))*k;
        q.x*=wave;q.z*=wave;
      },
      paint:(q,t,v)=>mix(dark,light,smooth(.01,.275,Math.abs(q.y)+.118*q.z))
    });
    return panel;
  }
  function grin(b,x,y,z,r,col='#663443'){
    curve(b,col,[[x-r,y+.15*r,z-.052*r],[x-.56*r,y-.27*r,z],[x,y-.43*r,z+.021*r],
      [x+.56*r,y-.27*r,z],[x+r,y+.15*r,z-.052*r]],.23*r);
  }
  function trim(parent,c,x,y,z,r,thick,depth=1){
    const band=ring(parent,c,x,y,z,r,thick,Math.PI/2);
    band.scale.y=depth;
    return band;
  }
  function glint(p,x,y,z,r,roll=0,c='#fff9c8'){
    const b=group(p,x,y,z,roll);
    blob(b,c,0,0,0,r*.232,r,.164*r);
    blob(b,c,0,0,0,r*.8,r*.237,.172*r);
  }

  if(id==='moonbun') {
    // The rabbit's paws overlap the near edge of the moon.
    const s=new T.Shape();
    s.moveTo(-1.02,.11);
    s.bezierCurveTo(-.83,-.69,.52,-.89,.99,.09);
    s.bezierCurveTo(1.03,.19,.978,.27,.863,.197);
    s.bezierCurveTo(.34,-.19,-.51,-.08,-.893,.235);
    s.bezierCurveTo(-.985,.313,-1.044,.249,-1.02,.11);
    relief(p,'#ffcb55',s,0,.88,0,.27,.082,.06,.016);
    tube(p,'#ffe88e',[[-.87,1.0,.21],[-.75,.80,.22],[-.51,.62,.22]],.024);
    tube(p,'#c98535',[[.34,.34,0],[.34,.196,0]],.019);
    star(p,'#ffae39',.34,.12,0,.18,.09);
    for(const [x,y,r] of [[-.478,.98,.065],[-.602,.841,.044],[.578,.914,.073]])star(p,cream,x,y,.226,r,.21);
    const bun=group(p,.0,1.16,.07,.13);
    blob(bun,cream,0,-.23,0,.336,.38,.265,0,.018);
    for(const k of pair) {
      const ear=group(bun,k*.17,.405,-.035,k===1?-.23:.13);
      blob(ear,snow,0,.216,0,.142,k===1?.367:.427,.12,0,.016);
      blob(ear,'#ffa9b8',0,.227,.084,.08,k===1?.27:.30,.041);
      blob(bun,snow,k*.213,-.398,.256,.116,.129,.142,k*.25,.013);
    }
    blob(bun,snow,0,.066,0,.47,.414,.36,0,.019);
    eyes(bun,.47,.414,.36,{cy:.075,size:.052,cx:.40});
    blob(bun,'#985455',0,-.013,.357,.041,.029,.019);
    blob(bun,'#ff9e38',.04,-.251,.351,.102,.173,.111,-.42,.01);
    leaf(bun,.09,-.105,.354,-1.2,.112);
    for(const k of pair)blob(bun,snow,k*.158,-.20,.34,.101,.115,.099,k*-.71,.013);
    star(p,'#ffd971',.77,1.39,0,.146,.2);
  } else if(id==='cloudcocoa') {
    // A sleepy cloud on the surface of a cup of hot chocolate.
    const china='#70c4de', b=group(p,-.072,.573,0,.023);
    loft(b,china,[[0,-.528,0,0],[0,-.523,0,.41],[0,-.447,0,.443],[0,-.33,0,.591],[0,-.043,0,.711],
      [0,.329,0,.741],[0,.412,0,.731],[0,.43,0,.672],[0,.368,0,.65],[0,.334,0,.02]],{
      edge:.014,paint:(q,a,v)=>mix('#52acde','#a0e8e2',smooth(.22,.656,v))
    });
    ring(b,'#ffeeca',0,.405,0,.7,.045,Math.PI/2);
    ring(b,'#f1a03d',0,-.502,0,.406,.042,Math.PI/2);
    ring(b,china,.708,.021,0,.292,.084).scale.y=.874;
    blob(b,'#865139',0,.363,0,.678,.029,.678);
    for(const k of pair){
      star(b,cream,.334*k,-.03,.632,.083,.43*k).rotation.y=k*.48;
      star(p,'#ffc754',.858*k,1.425+.181*k,0,.146,.364*k);
    }
    star(b,honey,0,.029,.741,.19,-.112);
    for(const [x,y,z,w,a] of [[-.408,.542,.034,.24,.281],[.36,.601,0,.294,-.043],[-.052,.686,-.026,.399,.079]]){
      blob(b,snow,x,y,z,w,.961*w,.956*w,a,.012);
    }
    blob(b,snow,-.02,.528,.038,.496,.237,.399);
    for(const k of pair){
      const f=group(b,k*.153-.02,.638,.386,-k*.221);
      f.rotation.y=k*.226;
      curve(f,ink,[[-.069,.014,0],[0,-.027,.006],[.065,.016,0]],.016);
      blob(b,blush,k*.253-.025,.55,.381,.061,.029,.017).rotation.y=k*.486;
    }
    blob(b,'#72424c',-.023,.575,.439,.023,.03,.012);
    const cinnamon=group(b,.383,.392,-.26,-.372);
    for(const x of [-.059,.077]){
      curve(cinnamon,'#c47039',[[x,0,0],[x,.648+x,0]],.063,.01);
      curve(cinnamon,'#8c4022',[[x-.015,.012,.065],[x-.015,.638+x,.065]],.01);
    }
    for(const [x,y,r] of [[-.397,1.084,.078],[-.289,1.246,.112],[-.148,1.389,.05]])blob(b,snow,x,y,0,r,r*.981,r,0,.007);
  } else if(id==='sail') {
    tide(p,1.084,.776,whitePearl);
    const boat=group(p,-.051,.257,0,-.073);
    boat.rotation.y=.175;
    // The bow and stern turn up. A second, inset gunwale follows the decking.
    function bow(q){q.y+=.132*q.x*q.x;}
    loft(boat,'#f95c56',[[0,-.092,0,0],[0,-.059,0,.432,.275],[0,.044,0,.653,.417],
      [0,.243,0,.786,.479],[0,.34,0,.85,.486],[0,.374,0,.836,.479],[0,.405,0,.709,.38],
      [0,.402,0,.019,.008]],{
      edge:.015,cols:68,rings:46,round:.887,warp:bow,
      paint:(q,t,v)=>{
        const hull=mix('#b92c4b','#ff6758',smooth(.12,.388,v));
        return mix(hull,'#ffefcb',smooth(.492,.524,v));
      }
    });
    const rail=[];
    for(let j=0;j<48;j++){
      const a=tau*j/48,x=.855*Math.cos(a);
      rail.push([x,.346+.132*x*x,.489*Math.sin(a)]);
    }
    tube(boat,'#ffbb52',rail,.021,0,true);
    for(const side of pair){
      const face=group(boat);face.rotation.y=side<0?Math.PI:0;
      for(const k of [-1,0,1]){
        const port=group(face,k*.406,k?.204:.188,k?.407:.462);
        port.rotation.y=k*.352;
        port.rotation.x=.193;
        blob(port,'#eca344',0,0,.012,.109,.109,.045);
        ring(port,'#ffdf8a',0,0,.046,.087,.015);
        blob(port,'#273964',0,0,.05,.078,.077,.033);
        blob(port,'#5ebff9',0,-.033,.077,.055,.03,.012);
        blob(port,snow,-.027,.021,.081,.017);
      }
      // Water curls on both sides of the boat.
      const wave=group(p);wave.rotation.y=side<0?Math.PI:0;
      sweep(wave,'#48bfda',[[-.62,.162,.428,.001],[-.379,.202,.475,.085,.127],[.056,.192,.51,.104,.103],
        [.496,.223,.434,.125,.157],[.776,.367,.33,.126,.142],[.936,.566,.234,.117,.143],
        [.951,.661,.201,.09],[.864,.712,.199,.044],[.814,.686,.209,0]],.009,
        {rings:49,paint:(_,a,v)=>mix('#399be0','#90ffee',smooth(.32,.754,v))});
      for(const [x,y,z,r] of [[-.58,.236,.401,.084],[-.464,.209,.443,.055],[.639,.321,.462,.056],
        [.772,.432,.432,.091],[.899,.561,.34,.115],[.965,.664,.298,.093],[.885,.707,.203,.08]]){
        blob(wave,whitePearl,x,y,z,r);
      }
      cushion(wave,.473,.266,.558,.13,-.215);
    }
    // Two billowing, padded sails with distinct front, back and luff.
    curve(boat,'#995037',[[.027,.341,0],[.056,1.734,0]],.047,.009);
    blob(boat,'#ffae2f',.056,1.78,0,.082,.082,.078,0,.009);
    loft(boat,'#fff7df',[[-.298,.451,.039,0],[-.36,.477,.041,.303,.155],[-.392,.558,.053,.373,.225],
      [-.377,.757,.074,.365,.252],[-.32,1.033,.063,.311,.217],[-.209,1.292,.032,.209,.152],
      [-.075,1.488,.005,.086,.081],[-.003,1.55,.001,.008,.019],[.002,1.546,0,0]],{
      cols:54,rings:45,edge:.012,
      paint:(q,a,v)=>mix('#ffce95','#fffbea',smooth(.119,.255,v))
    });
    for(const k of pair){
      smileEye(boat,-.36+k*.135,.87,.303,.062,k,k<0?.362:.283);
      rouge(boat,-.36+k*.213,.796,.274,.061,k*.52);
    }
    grin(boat,-.361,.823,.327,.041);
    loft(boat,'#ffb227',[[.356,.442,.006,0],[.414,.466,.037,.255,.104],[.438,.526,.075,.31,.183],
      [.387,.744,.127,.298,.212],[.304,.97,.103,.215,.159],[.152,1.213,.02,.075,.071],
      [.093,1.263,0,0]],{
      edge:.013,cols:54,rings:42,paint:(q,a,v)=>mix('#fb8034','#ffe367',smooth(.23,.56,v))
    });
    cushion(boat,.37,.755,.344,.17,-.195,'#fffceb','#ffc05a');
    cushion(boat,-.378,.853,-.163,.177,.16,'#ffe999','#ff8d23');
    const pennant=group(boat,.051,1.756,0);
    loft(pennant,'#ee4756',[[.143,-.238,0,0],[.191,-.223,-.027,.176,.035],
      [.261,-.113,-.024,.246,.049],[.176,-.003,.006,.161,.039],[.16,.014,0,0]],{
      edge:.009,warp(q){q.z-=.08*Math.sin(11*q.x);q.y+=.039*Math.sin(7*q.x);}
    });
    glint(pennant,.182,-.072,-.028,.075,.1,snow);
    for(const k of pair){
      cushion(p,.858*k,1.205+.237*k,0,.118+.029*k,.266*k);
      drop(p,k*.966,.839+k*.013,.035,.084,k*.73);
      glint(p,.844*k,1.405+.264*k,.027,.063,k*.13,'#ffb430');
    }
  } else if(id==='fairyhouse') {
    // A gingerbread cottage with a mushroom cap for a roof.
    const brick='#de8f49', coffee='#8f4731';
    blob(p,'#70c39b',0,.111,0,.908,.118,.74,0,.013);
    loft(p,'#ffe5b4',[[0,.171,0,.026],[0,.184,0,.572],[0,.302,0,.612],[0,.686,0,.591],[0,1.055,0,.46],[0,1.056,0,.001]],{
      edge:.015,paint:(q,a,v)=>mix('#ffc36e','#fff3c7',smooth(.123,.447,v))
    });
    const canopy=group(p,.003,1.078,0,-.069);
    loft(canopy,'#ed5b48',[[0,-.122,0,.019],[0,-.143,0,.571],[0,-.066,0,.857],[0,.091,0,.864],
      [0,.264,0,.723],[0,.525,0,.463],[.017,.63,0,.239],[.023,.648,0,0]],{
      edge:.016,cols:80,warp(q,a,v){q.y-=Math.cos(9*a)*.037*(1-smooth(.283,.6,v))},
      paint:(q,a,v)=>mix(cream,mix('#fa5552','#ff9676',smooth(.343,.907,v)),smooth(.236,.373,v))
    });
    for(let i=0;i<10;i++){
      const a=i*tau/10+.026,w=i%2?.074:.115;
      const spot=group(canopy,0,0,0);
      spot.rotation.y=a;
      blob(spot,cream,0,i%2?.149:.246,i%2?.829:.749,w,w,.018).rotation.x=-.656;
      if(!(i%2))blob(spot,cream,.143,.432,.549,.051,.079,.027,.036).rotation.x=-.72;
    }
    leaf(canopy,0,.63,0,-1.11,.311);
    leaf(canopy,0,.621,0,.668,.258,'#95cd52');
    const door=group(p,0,.454,.61);
    for(const [r,d,z,c] of [[.237,.228,-.008,coffee],[.199,.202,.045,brick]]){
      const s=new T.Shape();s.moveTo(-r,-d);s.lineTo(-r,.034);
      s.bezierCurveTo(-r,.339,r,.339,r,.034);s.lineTo(r,-d);s.closePath();
      relief(door,c,s,0,0,z,.064,.026);
    }
    star(door,'#fff0a3',0,.088,.115,.115,.138);
    blob(door,'#ffdf68',.129,-.088,.115,.031);
    for(const k of pair){
      const win=group(p,.426*k,.657,.409);
      win.rotation.y=k*.791;
      blob(win,'#ffe25f',0,0,0,.133,.133,.055);
      ring(win,coffee,0,0,.02,.123,.026);
      tube(win,brick,[[-.114,0,.056],[.114,0,.056]],.011);
      tube(win,brick,[[0,-.117,.056],[0,.117,.056]],.011);
      for(let i=0;i<3;i++)blob(p,'#82c970',(.441+i*.13)*k,.201+i%2*.087,.383-.035*i,.128,.125,.169);
      blossom(p,.542*k,.283,.547,.108,k>0?'#fff9dd':'#ffb0bb');
    }
  } else if(id==='puddingcat') {
    // Warm custard with a sauce cap. The wavy coating is an actual skin
    // with a rolled edge and an independent drip length for each azimuth.
    loft(p,'#faf5e7',[[0,.001,0,.031],[0,.008,0,.638],[0,.091,0,.984],[0,.155,0,1.026],
      [0,.174,0,.934],[0,.122,0,.839],[0,.121,0,.009]],{
      edge:.013,cols:120,warp(q,a){const k=1+.013*Math.cos(a*18);q.x*=k;q.z*=k},
      paint:(q,a,v)=>mix('#ac8aaf',cream,smooth(.12,.489,v))
    });
    ring(p,'#f7bb50',0,.168,0,.996,.016,Math.PI/2);
    blob(p,'#b95d26',0,.142,0,.859,.037,.859,0,.008);
    const b=group(p,-.012,.748,.021);
    sweep(b,'#ffad3e',[[.348,-.241,-.123,.128],[.678,-.157,-.163,.162],
      [.823,.05,-.23,.118],[.795,.164,-.22,.108],[.762,.229,-.214,.086],[.734,.266,-.209,.062],[.702,.286,-.20,0]],.013,
      {paint:(_,a,v)=>Math.sin(v*17)<-.39?'#c45d2a':'#ffae32'});
    for(const k of pair){
      const ear=group(b,k*.434,.242,.077,-k*.384);
      loft(ear,'#e98424',[[0,-.07,0,.209,.113],[0,.102,0,.197,.136],[0,.283,0,.124,.1],[0,.373,0,.056,.051],[0,.39,0,0]],{edge:.014});
      loft(ear,'#ff9580',[[0,.035,.12,.113,.032],[0,.181,.099,.094,.037],[0,.292,.076,0]]);
    }
    loft(b,'#ffc55e',[[0,-.592,0,0],[0,-.577,0,.605,.495],[0,-.479,0,.732,.63],
      [0,-.271,0,.713,.615],[0,.023,0,.632,.567],[0,.35,0,.552,.482],[0,.391,0,.167,.131],[0,.391,0,0]],{
      round:.845,edge:.016,rings:48,paint(q,a,v){
        const c=mix('#ff9f24','#ffeb8b',smooth(-.581,-.062,q.y));
        return mix(c,'#f29030',smooth(.03,.314,q.y));
      }
    });
    loft(b,'#cb5b1c',[[0,.24,0,.559,.485],[0,.219,0,.597,.524],[0,.258,0,.609,.536],
      [0,.359,0,.572,.505],[0,.416,0,.44,.392],[0,.42,0,.001,.001]],{
      round:.845,cols:136,edge:.009,warp(q,a,v){
        const u=Math.sin(a);
        const drip=.197*Math.exp(-((u+.54)**2)/.012)+.048*Math.cos(7*a)+.073*Math.exp(-((u-.692)**2)/.021);
        const cut=drip*(1-smooth(.25,.55,v));
        q.y-=cut;q.z*=1+cut*.446;q.x*=1+cut*.460;
      },paint(q,a,v){return mix('#a73e22','#f58624',smooth(.164,.68,v))}
    });
    const face=group(b,0,-.146,.573);
    for(const k of pair) {
      const eye=group(face,k*.304,.053,-.046,k*.192);eye.rotation.y=k*.32;
      curve(eye,'#652e23',[[-.098,-.019,.018],[-.05,.029,.034],[0,.045,.044],[.056,.027,.033],[.093,-.027,.018]],.022);
      rouge(face,k*.39,-.039,-.045,.085,k*.44,'#ff9074');
      for(const j of [0,1])curve(face,'#ad5127',[[k*.493,.064-j*.083,-.116],[k*.6,.081-j*.091,-.182]],.012);
      curve(face,'#692d20',[[0,0,.046],[k*.024,-.039,.049],[k*.086,-.051,.043],[k*.117,-.023,.034]],.014);
      const foot=group(b,k*.393,-.479,.551,k*-.196);
      blob(foot,'#ffe596',0,0,0,.138,.109,.144,0,.01);
      for(const i of pair)blob(foot,'#e98d3a',.038*i,-.021,.135,.009,.036,.008);
    }
    blob(face,'#89402d',0,.018,.039,.046,.032,.029);
    gleam(b,.221,.323,.509,.074,-1.46,'#ffd694');
    // A piped cream spiral with a tapered peak.
    const icing=[];
    for(let j=0;j<=92;j++){
      const v=j/92,a=5.11*Math.PI*v,s=.283*(1-v);
      icing.push(new T.Vector3(Math.cos(a)*s,.474+.362*v+.104*v**8,Math.sin(a)*s));
    }
    const creamPath=new T.CatmullRomCurve3(icing);
    const creamGeo=new T.TubeGeometry(creamPath,104,.123,20,false);
    const pos=creamGeo.attributes.position;
    const pivot=new T.Vector3(),vec=new T.Vector3();
    for(let j=0;j<=104;j++){
      const v=j/104;
      creamPath.getPointAt(v,pivot);
      for(let a=0;a<=20;a++){
        const i=21*j+a;
        vec.fromBufferAttribute(pos,i).sub(pivot).multiplyScalar((1-.31*v-.688*v**10)*(1+.083*Math.cos(a*tau/4))).add(pivot);
        pos.setXYZ(i,vec.x,vec.y,vec.z);
      }
    }
    creamGeo.computeVertexNormals();
    group(b).userData={geo:creamGeo,c:'#fffcdf',edge:.005};
    cherry(b,-.171,.91,.042,.164);
    leaf(b,.164,.72,.023,-.74,.315,'#5dae58');
    leaf(b,.147,.647,.044,-1.412,.344,'#84cb51');
    for(const k of pair)for(let j=0;j<3;j++) {
      const a=k*(.644+.215*j);
      blob(p,j%2?'#ffe59a':'#ec5960',.79*Math.sin(a),.194,.79*Math.cos(a),.051,.042,.052);
    }
  } else if(id==='ghostlamp') {
    // A hovering little lantern nested in a ring of clouds.
    const gold='#ffb53e', vanilla='#ffe9a1';
    loft(p,'#8264de',[[0,.019,0,0],[0,.021,0,.605],[0,.052,0,.732],[0,.129,0,.78],
      [0,.205,0,.724],[0,.231,0,.59],[0,.242,0,0]],{
      edge:.012,paint:(q,a,v)=>mix('#564b9f','#af91fc',smooth(.218,.759,v))});
    trim(p,gold,0,.058,0,.728,.029);
    trim(p,vanilla,0,.208,0,.711,.019);
    for(let i=0;i<18;i++){
      const a=i*tau/18,b=group(p,.774*Math.sin(a),.133,.774*Math.cos(a));
      b.rotation.y=a;
      if(i%3===0)star(b,'#ffe08d',0,.002,0,.056,.06);
      else blob(b,'#fff1cb',0,0,0,.016);
    }
    for(let i=0;i<10;i++){
      const a=i*tau/10+.22,r=.144+.054*Math.sin(i*7.833);
      blob(p,i%2?'#e2dbff':'#fff6fe',.5*Math.sin(a),.257,.492*Math.cos(a),r*1.31,r*.88,r*1.141);
    }
    const b=group(p,-.018,1.144,0,-.081);
    loft(b,'#cac0ff',[[0,-.477,0,.001],[0,-.522,0,.377,.328],[0,-.54,0,.63,.492],
      [0,-.448,0,.705,.565],[0,-.285,0,.67,.563],[0,.031,0,.697,.597],
      [0,.276,0,.656,.559],[0,.477,0,.549,.463],[0,.624,0,.357,.305],[.016,.692,0,.168,.144],
      [.076,.746,0,.079,.071],[.155,.787,0,.044,.041],[.169,.815,0,0]],{
      cols:96,rings:66,edge:.014,
      warp(q,a,v){
        const hem=(1-smooth(.218,.438,v))*smooth(.004,.2,v);
        const fold=.5+.5*Math.cos(6*a+.09);
        q.y-=hem*(.042+.176*fold+.023*Math.sin(3*a));
        q.x+=hem*(.085+.112*q.x*fold);q.z+=hem*.106*q.z*fold;
      },
      paint(q){
        const skirt=mix('#8060d9','#d2bcff',smooth(-.633,-.179,q.y));
        return mix(skirt,'#fff6ff',smooth(-.243,.48,q.y));
      }
    });
    const lamp=group(b,.04,-.295,.584,.09);
    cushion(lamp,0,0,0,.404,-.14,'#ffe86c','#ff8f25');
    glint(lamp,-.069,.101,.159,.051,.115,snow);
    blob(lamp,'#fff6bc',.075,.033,.161,.016);
    for(const k of pair){
      buttonEye(b,k*.257,.172,.546,.117,k,'#9277d7',.395,-.109);
      rouge(b,k*.409,.061,.491,.106,k*.52,'#ff91b2');
      const arm=group(b,.468*k,-.265,.577,-k*.677);
      blob(arm,'#dac6ff',.012*k,.04,-.062,.143,.245,.16);
      blob(arm,'#fff7ff',-.019*k,-.095,.044,.134,.164,.155,0,.008);
      const w=.833*k,v=1.117+k*.234;
      cushion(p,w,v,0,k>0?.165:.115,k*.21,'#ffec79','#ffa83b');
      glint(p,w+k*.022,v+.261,.019,k<0?.092:.06,.18*k,'#ffb649');
      blob(p,k>0?'#f692bb':'#b39bfa',w+.049*k,v-.213,0,.037);
    }
    grin(b,0,.103,.603,.066,'#583658');
    gleam(b,-.296,.499,.392,.072,-.82);
    const halo=group(b,-.031,.895,.003,.208);
    halo.rotation.x=.17;
    trim(halo,gold,0,0,0,.419,.049);
    trim(halo,'#ffefac',0,.023,.001,.443,.018);
    cushion(halo,.219,.004,.375,.096,-.12);
    glint(halo,-.298,.048,.326,.048,-.2,snow);
  } else if(id==='musicbox') {
    const sky='#92b5fb', gold='#f7b74e';
    loft(p,sky,[[0,.005,0,0],[0,.005,0,.53],[0,.015,0,.658],[0,.06,0,.708],[0,.107,0,.694],
      [0,.158,0,.659],[0,.308,0,.637],[0,.352,0,.654],[0,.384,0,.679],
      [0,.424,0,.661],[0,.437,0,.55],[0,.437,0,0]],{cols:100,rings:52,edge:.009,
        paint:q=>mix('#7756c1',sky,smooth(.074,.438,q.y))});
    ring(p,gold,0,.107,0,.696,.026,Math.PI/2,0,100);
    ring(p,'#ffe379',0,.381,0,.683,.022,Math.PI/2,0,100);
    for(let j=0;j<14;j++){
      const a=tau*j/14;
      const jewel=group(p,.654*Math.sin(a),.244,.654*Math.cos(a));
      jewel.rotation.y=a;
      if(j%2)blob(jewel,cream,0,0,0,.031);
      else star(jewel,'#ffdd76',0,0,0,.084);
    }
    const clouds=group(p,0,.564,-.022);
    for(const [x,y,z,w] of [[-.421,.036,.044,.199],[-.172,.152,-.106,.293],[.236,.115,-.05,.26],[.461,0,.033,.154],
      [.014,.042,.239,.235],[.223,-.026,.321,.142],[-.285,.019,.248,.194]])blob(clouds,snow,x,y,z,w,w*.823,w*.923,0,.006);
    rotor=cushion(p,0,1.151,0,.744,.124,'#ffe675','#ff9324');
    // The charm is two sided. The cheeks, eyes and highlights turn with it.
    for(const side of [0,Math.PI]){
      const face=group(rotor);
      face.rotation.y=side;
      for(const k of pair){
        smileEye(face,.235*k,.081,.39,.078,k,.189);
        rouge(face,.357*k,-.043,.359,.09,k*.287,'#ff8d78');
      }
      grin(face,0,.046,.408,.065);
      gleam(face,-.161,.407,.31,.062,-.56,snow);
    }
    for(const k of pair){
      cushion(p,k*.779,1.184+.37*k,.014,.12,-.32*k);
      glint(p,k*.717,1.342+.39*k,.05,.046,k*.18,'#fca343');
      blob(p,k>0?'#ff8ba9':'#df9aff',k*.827,1.04-.013*k,.014,.03);
    }
    // One rounded stem with a tapered quaver flag. Leave air between the
    // tip and the rotating charm, including when viewed from either side.
    const note=group(p,-.531,1.667,.036,-.192),pink='#f36299';
    blob(note,pink,-.071,.006,0,.101,.073,.069,.395,.007);
    gleam(note,-.109,.037,.052,.021,-.65,snow);
    loft(note,pink,[[0,-.013,0,0],[0,.005,0,.028],[0,.091,0,.027],
      [0,.207,0,.029],[0,.241,0,.031],[0,.26,0,.021],[0,.267,0,0]],{cols:20,edge:.005});
    sweep(note,pink,[[0,.234,0,.029],[.024,.22,0,.04],[.07,.203,0,.043],
      [.114,.182,0,.033],[.14,.147,0,.022],[.147,.119,0,.011],[.146,.11,0,0]],.005);
    for(const [x,y] of [[-.799,1.244],[.478,1.688],[.703,.946]])blob(p,'#ffae68',x,y,0,.033);
  } else if(id==='berrycream') {
    // Strawberry custard resting on a little daisy saucer.
    const sauce='#ff7187';
    loft(p,'#94bcb5',[[0,.008,0,0],[0,.013,0,.579],[0,.091,0,.859],[0,.161,0,.931],[0,.204,0,.914],[0,.163,0,.817],[0,.118,0,0]],{
      cols:120,rings:30,edge:.012,warp(q,a,v){
        const petal=(1-Math.cos(10*a))*.033*smooth(.18,.52,v);
        q.x*=1-petal;q.z*=1-petal;q.y-=.381*petal;
      },paint:(q,a,v)=>mix('#7ed3c0','#e7fff4',smooth(.33,.72,v))
    });
    blob(p,'#f6908b',0,.162,0,.777,.045,.777);
    const b=group(p,0,.738,0);
    loft(b,'#f9ae92',[[0,-.562,0,0],[0,-.552,0,.535],[0,-.462,0,.68],[0,-.306,0,.693],
      [0,.248,0,.558],[0,.403,0,.498],[0,.448,0,.408],[0,.44,0,0]],{
      edge:.016,cols:96,rings:48,
      warp(q,a) {const r=1+.034*Math.cos(a*10)*smooth(-.168,-.4,q.y);q.x*=r;q.z*=r},
      paint(q,a,v){
        const skirt=mix('#ff87a1','#ffb6b9',smooth(-.54,-.362,q.y));
        return mix(skirt,'#fff2c7',smooth(-.318,-.289,q.y+.024*Math.cos(6*a)));
      }
    });
    loft(b,sauce,[[0,.318,0,.483],[0,.257,0,.566],[0,.319,0,.571],[0,.444,0,.497],[0,.456,0,.381],[0,.452,0,0]],{
      edge:.009,cols:96,warp(q,a,v){
        const drop=(1-smooth(.16,.59,v))*(.054+.056*Math.cos(8*a+.66)+.103*Math.exp(-((Math.sin(a)+.54)**2)*65));
        q.y-=drop;q.x*=1+drop*.386;q.z*=1+drop*.386;
      },paint:(q,a,v)=>mix('#fa5774','#ffadc4',smooth(.18,.687,v))
    });
    for(let i=0;i<9;i++){
      const a=tau*i/9;
      blob(b,'#fffbea',.284*Math.sin(a),.48,.283*Math.cos(a),.139,.106,.135,0,.005);
    }
    blob(b,cream,0,.494,0,.293,.179,.293);
    berry(b,-.063,.789,.042,.34,.262);
    leaf(b,.164,.541,.026,-.84,.321,'#95c252');
    blossom(b,.231,.564,.202,.114);
    for(const k of pair) {
      buttonEye(b,k*.229,-.014,.593,.083,k,'#cd8858',.366,-.151);
      rouge(b,k*.341,-.081,.557,.087,k*.554,'#ff9794');
      curve(b,'#7f4136',[[0,-.054,.644],[.049*k,-.097,.649],[.097*k,-.067,.635]],.012);
    }
    blob(b,'#f89089',0,-.038,.636,.038,.023,.019);
    gleam(b,.176,.37,.515,.047,-1.33,cream);
    for(const k of pair)star(p,'#ffcb48',.771*k,1.012+k*.191,.076,k>0?.119:.078,.326*k);
  } else if(id==='wishpine') {
    const red='#e9434e',gold='#ffbd3c',frost='#f3ffff';
    loft(p,red,[[0,.007,0,0],[0,.008,0,.299],[0,.042,0,.364],[0,.346,0,.414],
      [0,.38,0,.421],[0,.41,0,0]],{edge:.012,paint:(q,t,v)=>mix('#c63051','#ff6255',v)});
    trim(p,'#ffce67',0,.067,0,.363,.021);
    trim(p,'#b63848',0,.315,0,.407,.026);
    for(const k of pair){
      blob(p,gold,.115*k,.184,.405,.115,.082,.071,.35*k,.007);
      blob(p,'#ffe581',.087*k,.208,.47,.071,.018,.012,.32*k);
    }
    blob(p,'#ffcc5e',0,.175,.465,.067,.079,.055,0,.006);
    // Each tier has its own lobes, dipped snow and a full ring of ornaments.
    function tier(y,r,h,n,phase,base,tip){
      const b=group(p,0,y,0);
      loft(b,base,[[0,0,0,0],[0,.011,0,.56],[0,.064,0,.913],[0,.184,0,.959],
        [0,.299,0,.856],[0,.453,0,.608],[0,.689,0,.341],[0,.939,0,.144],[0,1,0,0]],{
        cols:84,rings:48,edge:.014,
        warp(q,a,v){
          const fold=.5+.5*Math.cos(a*n+phase);
          const spread=smooth(.004,.296,v)*(1-smooth(.37,.829,v));
          const d=(1+.074*fold*spread)*r;
          q.x*=d;q.z*=d;q.y=(q.y-.127*fold*spread)*h;
        },
        paint:(q,a,v)=>{
          const bough=mix(base,tip,smooth(.256,.66,v));
          // The frosting follows the wavy silhouette around the whole tree.
          const length=.343+.019*Math.sin(2*n*a)+.014*Math.cos(3*a);
          return mix(bough,frost,smooth(.247,.278,v)*(1-smooth(length,length+.017,v)));
        }
      });
      return b;
    }
    tier(.39,.817,.937,9,.2,'#108673','#67e09e');
    tier(.868,.675,.857,8,Math.PI,'#179571','#85e89c');
    tier(1.341,.526,.753,7,.517,'#23a379','#9aea91');
    for(const [count,y,r,h,phase] of [[12,.391,.817,.937,.14],[10,.868,.675,.857,.46],[8,1.336,.526,.753,.33]]){
      const cord=[];
      for(let j=0;j<count*4;j++){
        const a=tau*j/(count*4)+phase,dip=.5+.5*Math.cos(a*count/2);
        const y0=y+h*(.418-.126*dip),radius=r*(.667+.179*dip);
        const x=Math.sin(a)*radius,z=Math.cos(a)*radius;
        cord.push([x,y0,z]);
        if(j%4===0){
          const j0=j/4,s=count===8?.052:.073;
          blob(p,[red,'#ffe279','#fe8499','#ffc437'][j0%4],x,y0-.028,z,s,s,s,0,.006);
          blob(p,'#fff6df',x+s*.67*Math.sin(a-.365),y0+s*.29,z+s*.67*Math.cos(a-.365),s*.24);
        }
      }
      tube(p,'#ffdd7c',cord,.014,0,true);
    }
    for(const k of pair){
      const spark=group(p,k*.728,1.45+k*.106,0,k*.14);
      glint(spark,0,0,0,.117,0,gold);
      blob(spark,'#ffca61',k*.106,.132,.024,.033);
    }
    const topper=cushion(p,0,2.008,0,.322,-.104,'#ffeb73','#ff8628');
    glint(topper,-.15,.28,.385,.158,-.161,snow);
    for(const k of pair){
      glint(p,k*.387,2.033+.107*k,.016,.069,-.09,gold);
      // Small wrapped presents tuck under the lower branches.
      const parcel=group(p,.594*k,.14,.178);
      parcel.rotation.y=-.288*k;
      const base=k>0?'#fc6772':'#7ac3ee',ribbon=k>0?'#ffde8e':'#fff3c2';
      loft(parcel,base,[[0,-.136,0,0],[0,-.133,0,.156],[0,-.105,0,.176],[0,.091,0,.176],
        [0,.127,0,.163],[0,.136,0,0]],{round:.236,cols:28,rings:18,edge:.009});
      for(let j=0;j<2;j++){
        const strip=group(parcel); strip.rotation.y=j*Math.PI/2;
        loft(strip,ribbon,[[0,-.135,0,.038,.175],[0,-.108,0,.038,.188],[0,.018,0,.038,.2],
          [0,.107,0,.038,.19],[0,.141,0,.038,.167],[0,.144,0,.038,.001]],{round:.23,rings:18,cols:16});
      }
      for(const side of pair)blob(parcel,ribbon,side*.064,.155,0,.077,.039,.047,side*.46);
      blob(parcel,ribbon,0,.149,0,.04);
    }
  } else if(id==='pumpkin') {
    // A plump jack-o'-lantern with broad flutes and a short curled stem.
    const b=group(p,0,.718,0,-.04);
    const shell=loft(b,'#f47917',[[0,-.59,0,0],[0,-.637,0,.372,.308],[0,-.576,0,.68,.55],
      [0,-.494,0,.826,.662],[0,-.39,0,.924,.751],[0,-.274,0,.981,.81],
      [0,-.16,0,1.01,.845],[0,-.051,0,1.016,.857],[0,.055,0,1.013,.853],
      [0,.18,0,.996,.83],[0,.306,0,.945,.778],[0,.417,0,.875,.715],
      [0,.526,0,.733,.6],[0,.592,0,.56,.488],[0,.6,0,.352,.305],
      [0,.536,0,.147,.124],[0,.512,0,.001]],{
      edge:.014,cols:182,rings:98,
      warp(q,a,v){
        const fold=.5+.5*Math.cos(7*a);
        const lump=(fold-.29)*(.104+.177*q.y*q.y);
        q.x*=1+lump;q.z*=1+lump;
        q.y+=q.y*(fold-.29)*.209*smooth(.007,.118,v)*(1-smooth(.839,.99,v));
      },
      paint(q,a,v){
        const shell=mix('#ff681f','#ffbd35',smooth(.16,.79,v));
        return mix(shell,'#dd4e1a',(.5-.5*Math.cos(a*7))**2*.371);
      }
    });
    carveLantern(T,shell.userData.geo);
    sweep(b,'#875129',[[0,.502,0,.158,.162],[0,.591,0,.182,.175],[-.028,.687,0,.143],
      [-.113,.795,0,.115],[-.103,.922,0,.103],[.017,.99,-.015,.089],[.131,.947,0,.069],
      [.147,.881,0,.047],[.109,.847,0,.023],[.087,.859,0,0]],.012,{
      cols:28,rings:38,warp(q,a,v){q.z*=1+.053*Math.sin(a*4+v*3);},
      paint:(q,a,v)=>mix('#9b5834','#d59345',.52+.39*Math.cos(a*4+v*3))
    });
    for(const k of pair){
      const sprig=group(b,.026*k,.626,.099,k<0?.943:-1.21);
      sprig.rotation.x=.184;
      const len=k<0?.454:.564;
      blob(sprig,k<0?'#92cc4c':'#6bc652',0,len*.451,.013,.147,len*.551,.094,0,.012);
      curve(sprig,'#dcfa79',[[0,.015,.063],[-.016,len*.451,.107],[0,len*.839,.071]],.014);
      const cheek=group(b,.63*k,-.069,.693);
      cheek.rotation.y=.279*k;
      blob(cheek,'#ff7959',0,0,0,.093,.042,.015);
      for(const dx of [-.024,.021])blob(cheek,'#ffd295',dx,0,.015,.006,.019,.005,-.27);
      const spark=group(b,k*1.018,.679+.047*k,.01);
      glint(spark,0,0,0,.091,.137*k,'#ffb32b');
      blob(spark,'#ffce53',-.091*k,.136,.011,.027);
    }
  } else if(id==='gelato') {
    // Waffle cup. Diagonal lattice follows the taper of the biscuit.
    const wafer='#d07c36', custard='#ffcb77';
    loft(p,wafer,[[0,0,0,0],[0,.009,0,.376],[0,.056,0,.431],[0,.504,0,.626],[0,.548,0,.595],[0,.553,0,0]],{
      edge:.014,paint:(q,a,v)=>mix('#c36d35','#fcbf63',v)
    });
    for(const k of pair) for(let j=0;j<12;j++) {
      const arc=[];
      for(let s=0;s<=9;s++){
        const t=s/9, a=tau*j/12+k*t*.816, r=.437+.178*t;
        arc.push([Math.sin(a)*r,.069+.415*t,r*Math.cos(a)]);
      }
      tube(p,custard,arc,.0165);
    }
    ring(p,wafer,0,.054,0,.424,.036,Math.PI/2);
    ring(p,'#954934',0,.503,0,.613,.061,Math.PI/2);
    ring(p,'#ffcb77',0,.488,0,.665,.013,Math.PI/2);
    const b=group(p,0,.999,0,-.095);
    blob(b,'#78d5bd',0,-.161,0,.694,.529,.624,0,.014);
    for(const k of pair){
      if(k<0)buttonEye(b,.239*k,-.177,.584,.093,k,'#379bd5',.316,.012);
      else smileEye(b,.239,-.196,.591,.083,k,.316);
      blob(b,blush,k*.338,-.269,.54,.086,.039,.022,-k*.12);
    }
    curve(b,ink,[[-.069,-.227,.621],[0,-.275,.616],[.07,-.227,.622]],.016);
    for(let i=0;i<8;i++){
      const a=tau*i/8;
      if(Math.cos(a)>.64)continue;
      blob(b,'#9e543f',.623*Math.sin(a),-.183,.562*Math.cos(a),.074,.048,.055,-a*.881);
    }
    const scoop=group(b,.008,.336,-.012,.176);
    scoop.scale.set(1.126,1.193,1.205);
    loft(scoop,'#ff7d9c',[[0,-.149,0,0],[0,-.172,0,.495,.434],[0,-.117,0,.565,.47],[0,-.049,0,.536,.451],[0,.114,0,.48,.406],[0,.247,0,.329,.272],[0,.316,0,0]],{
      edge:.015,cols:92,rings:41,warp(q,a,v) {
        const drip=.5+.5*Math.sin(a*9+.864*Math.cos(a*3));
        const w=Math.sin(Math.PI*smooth(0,.69,v));
        q.y-=w*(.03+.135*(.771+.439*Math.sin(a*2))*drip**2);
        q.x*=1+drip*w*.08;q.z*=1+drip*w*.08;
      },
      paint:(q,a,v)=>mix(mix('#ffafbd','#ff7799',smooth(.2,.517,v)),cream,smooth(.08,.347,q.y))
    });
    const bisc=group(scoop,.193,.082,-.127,-.543);
    loft(bisc,'#b36a38',[[0,0,0,0],[0,.059,0,.075],[0,.526,0,.075],[0,.542,0,.061],[0,.54,0,0]],{
      edge:.01,cols:32,rings:64,
      warp(q,a,v){
        const r=Math.hypot(q.x,q.z), angle=a-q.y*15;
        q.x=Math.sin(angle)*r;q.z=Math.cos(angle)*r;
      },
      paint(q,a,v){return v>.774?'#9a4d34':mix('#ab5036',cream,smooth(-.2,.2,Math.cos(a*2+.138)))}
    });
    for(const [x,y,z,a,c] of [[-.366,.014,.328,.592,cream],[-.18,.102,.391,-.846,'#dd4964'],[.13,.004,.451,-.441,'#2ba6ad'],
        [.324,.068,.321,-.392,snow],[.016,.184,.365,.682,honey],[.337,-.058,.351,1.065,honey],[-.071,-.045,.456,-1.32,cream]]){
      blob(scoop,c,x,y,z,.017,.052,.019,a,.003);
    }
    cherry(scoop,-.114,.387,0,.139);
    leaf(scoop,-.108,.448,.006,1.194,.221,'#6ec38a');
    star(p,'#ffdb54',-.593,.531,.309,.136,.16);
    star(p,'#ffc54e',-.808,1.357,.021,.106,-.198);
    star(p,'#ffc54e',.802,1.14,.036,.076,.31);
  }
  // The normal desk view shows only a few dozen pixels. Present a little
  // of the side as well as the front, preserving clearance for both paws.
  const model=finish('figure:'+id,id==='moonbun'?.304:.347,rotor);
  if(id==='moonbun')model.rotation.x=-.07;
  else model.rotation.set(-.065,id==='sail'?.036:.157,0);
  return model;
}

// A six-second revolution eases past each face. Advance by visible time
// only, so an offscreen or sleeping music box never jumps when it returns.
function turnMusicStar(model,now,reduced=false) {
  const phase=model?.material?.uniforms?.starPhase?.value;
  if(!phase)return;
  const state=model.userData;
  const dt=now-(state.turnAt??now);
  state.turnAt=now;
  if(reduced){state.angle=0;phase.set(1,0);return}
  if(dt<=0||dt>500)return;
  state.angle=((state.angle||0)+dt*tau/6000)%tau;
  const angle=state.angle-.27*Math.sin(2*state.angle);
  phase.set(Math.cos(angle),Math.sin(angle));
}

// Each little shoulder bag is one stitched pouch on the neckwear rig.
// The strap is fitted to the pet's actual chest and coat, and may be dyed.
// Small cross-body bags, including their backs and gussets. Low scallops
// give the lamb its fleece silhouette without a separate alpha/fur pass.
function makePlushPouch(T,id){
  const {root:p,group,blob,tube,ring,relief,curve,loft,sweep,mix,smooth,finish}=clay(T,'bakery');
  const lamb=id==='bag-lamb',wool='#fff9e9',fur=lamb?wool:'#ffd2c3';
  const lining=lamb?'#efbe87':'#cb8473',metal='#f2b44b',thread='#ab6355',eye='#60352d';
  const pair=[-1,1];
  function stitch(b,x,y,z,w,a=0,color=thread,r=.019){
    const h=group(b,x,y,z,a);
    curve(h,color,[[-w,0,-.004],[0,.003,.002],[w,0,-.004]],r);
  }
  loft(p,fur,[[0,-.639,0,0],[0,-.615,0,.51,.188],[0,-.485,0,.742,.302],[0,-.18,0,.839,.35],
    [0,.151,0,.768,.324],[0,.384,0,.602,.257],[0,.485,0,.36,.164],[0,.5,0,0]],{
    cols:64,rings:26,round:.708,edge:.02,
    paint:(q,a,v)=>mix(lining,fur,smooth(.06,.393,v))
  });
  const zip=[];
  for(let i=0;i<=28;i++){
    const t=i/28*Math.PI;
    zip.push([-.672*Math.cos(t),-.217+.636*Math.sin(t),-.188-.046*Math.sin(2*t)**2]);
  }
  tube(p,lining,zip,.042,.009);
  tube(p,'#ffdf93',zip.map(([x,y,z])=>[x,y,z-.034]),.016);
  ring(p,metal,.677,-.227,-.241,.057,.015);
  blob(p,metal,.675,-.346,-.241,.043,.086,.027,0,.009);
  for(const k of pair){
    ring(p,metal,k*.684,.441,-.058,.097,.025);
    blob(p,lining,k*.661,.324,-.047,.066,.092,.059,-k*.37,.008);
  }
  if(lamb){
    // Match the rolled wool fringe with a soft inset, stitched muzzle.
    for(const k of pair){
      const h=group(p,k*.347,.37,.008,-k*.174);
      loft(h,'#ffca57',[[0,-.16,0,0],[0,-.061,0,.232,.156],[0,.131,0,.197,.145],
        [0,.367,0,.118,.104],[0,.437,0,.063,.068],[0,.451,0,0]],{
        cols:28,rings:32,edge:.017,paint(q,a,v){
          return mix('#ffdb73','#f49d4b',smooth(.54,.84,Math.cos(q.y*46+.41*Math.sin(a)))*smooth(.05,.155,q.y)*smooth(.411,.322,q.y));
        }});
      sweep(p,'#ffc6b1',[[.77*k,.098,0,0],[.803*k,-.041,.023,.138,.099],[.922*k,-.163,.053,.16,.081],
        [1.036*k,-.174,.073,.104,.068],[1.138*k,-.126,.112,0]],.017);
      curve(p,'#df8571',[[.841*k,-.089,.138],[.924*k,-.157,.15],[.992*k,-.177,.146]],.019);
    }
    for(let j=0;j<28;j++){
      const a=j*tau/28,r=.124+.019*Math.sin(3.51*j);
      blob(p,wool,.755*Math.sin(a),-.087+.49*Math.cos(a),.154,r,r*.89,r*1.06,0,.008);
    }
    loft(p,'#ffdfc7',[[0,-.552,.243,0],[0,-.51,.272,.43,.074],[0,-.313,.27,.696,.126],
      [0,-.036,.27,.676,.135],[0,.18,.274,.53,.099],[0,.233,.254,0]],{
      edge:.009,cols:44,rings:22,round:.69,paint:(q,a,v)=>mix('#ffbea9','#ffe5cf',smooth(.08,.5,v))});
    for(let i=-2;i<=2;i++){
      const x=i*.246,y=.36-.047*i*i;
      const b=group(p,x,y,.303-.016*i*i,-i*.372);
      blob(b,wool,0,0,0,.202,.203,.134,0,.012);
      const curl=[];
      for(let j=0;j<14;j++){
        const a=j*.407,t=.116-j*.006;
        curl.push([t*Math.sin(a),t*Math.cos(a),.12-.026*Math.cos(j*.21)]);
      }
      tube(b,'#ffe8c4',curl,.017);
    }
    for(const k of pair){
      const h=group(p,.237*k,-.127,.417,-k*.049);h.rotation.y=.157*k;
      blob(h,'#fffdf6',0,0,0,.194,.193,.043,0,.007);
      blob(h,'#3ba9ce',-k*.031,-.003,.037,.125,.137,.026);
      blob(h,'#fffef8',-k*.031-.046,.042,.065,.042,.044,.013);
      blob(p,'#ff9289',.463*k,-.288,.383,.119,.08,.021,-k*.38);
    }
    blob(p,'#ea403e',0,-.149,.46,.111,.082,.054,0,.009);
    blob(p,'#ff9f94',-.034,-.112,.505,.027,.014,.006,.35);
    curve(p,'#b94444',[[-.046,-.268,.412],[-.026,-.329,.41],[.019,-.334,.409],[.048,-.275,.41]],.018);
  }else{
    for(const k of pair){
      blob(p,fur,k*.626,.258,.014,.338,.349,.209,-k*.29,.02);
      const e=group(p,k*.62,.296,.209,-k*.147);e.rotation.y=.077*k;
      blob(e,'#ffbcae',0,0,-.019,.203,.205,.028);
      if(k<0){
        stitch(e,0,0,.022,.094,.716);
        stitch(e,0,0,.023,.094,-.777);
      }else{
        const shape=new T.Shape();
        shape.moveTo(0,.154);
        shape.quadraticCurveTo(.025,.031,.122,0);
        shape.quadraticCurveTo(.025,-.038,0,-.151);
        shape.quadraticCurveTo(-.025,-.038,-.122,0);
        shape.quadraticCurveTo(-.025,.031,0,.154);
        relief(e,thread,shape,0,0,.004,.02,.026,.01);
        relief(e,'#ffe486',shape,0,0,.044,.02,.001,.01);
      }
      const h=group(p,k*.263,-.136,.356);h.rotation.y=k*.146;
      blob(h,eye,0,0,0,.073,.109,.03);
      blob(h,'#ffd9c8',-.022,.046,.025,.013,.015,.007);
      blob(p,'#ff9e91',.49*k,-.301,.342,.116,.07,.019);
      stitch(p,k*.487,-.179,.358,.043,-k*.03);
      stitch(p,k*.488,-.261,.357,.041,-k*.269);
    }
    curve(p,eye,[[-.041,-.227,.353],[0,-.175,.365],[.041,-.227,.353]],.022);
    const cap=group(p,.06,.324,.242,-.091);
    loft(cap,wool,[[0,-.224,0,0],[0,-.212,0,.226,.093],[0,-.16,0,.306,.124],[0,.117,0,.32,.142],[0,.14,0,0]],{
      edge:.012,round:.661,cols:32,paint:q=>mix('#ffdfba',wool,smooth(-.23,-.012,q.y))});
    for(const k of pair){
      blob(cap,wool,.245*k,.134,.021,.212,.166,.159,0,.011);
      stitch(cap,k*.094,-.061,.139,.049,1.57,'#bf896e',.018);
    }
    blob(cap,wool,0,.214,.037,.216,.207,.166,0,.009);
  }
  return finish('pouch:'+id,lamb?.351:.374);
}
function makePouch(T,id) {
  if(id==='bag-lamb'||id==='bag-chefmouse')return makePlushPouch(T,id);
  const {root:p,group,blob,tube,ring,relief,pill,star,eyes,leaf,cherry,loft,sweep,curve,rouge,gem,gleam,blossom,jellyEye,smooth,mix,berry,finish}=clay(T);
  const pair=[-1,1], bear=id==='bag-bear', dog=id==='bag-teddy', panda=id==='bag-redpanda',
    bun=id==='bag-bun', penguin=id==='bag-penguin', shiba=id==='bag-shiba';
  const fur=dog?'#c77e40':bear?'#db985a':panda?'#e6652d':bun?'#fff5df':penguin?'#415678':'#ec9a43';
  const lining=dog?'#834322':bear?'#925031':panda?'#942e25':bun?'#ed919c':penguin?'#273356':'#bb4d1f';
  const metal='#fbaf36';
  const accent=bun?'#ff9fa9':penguin?'#71d8d1':'#ffc867';
  const top=[0,.671,0,0];
  // A rounded gusset, piping, a zip running around the back and two D-rings.
  loft(p,lining,[[0,-.693,0,.024],[0,-.644,0,.548,.181],[0,-.441,0,.805,.323],[0,-.039,0,.879,.351],[0,.343,0,.754,.303],[0,.52,0,.593,.244],top],{
    edge:.024,round:.746,paint:(q,a,v)=>mix(lining,fur,smooth(.09,.496,v))
  });
  const zip=[];
  for(let i=-18;i<=18;i++){
    const a=i*.09;
    const x=.858*Math.sin(a),y=.647*Math.cos(a)-.018;
    zip.push([x,y,-.032]);
    if(i%2===0)blob(p,metal,x*1.016,y*1.043,-.032,.029,.024,.048,-a);
  }
  tube(p,lining,zip,.037,.008);
  for(const k of pair) {
    ring(p,metal,k*.721,.435,-.029,.117,.031);
    const tab=group(p,.67*k,.33,-.081,-k*.647);
    pill(tab,lining,0,0,0,.093,.15,.064,.047,.011);
    if(bear){
      blob(p,fur,k*.584,.425,.034,.264,.242,.156,k*.069,.024);
      blob(p,lining,k*.584,.438,.18,.14,.128,.059);
    } else if(bun){
      const ear=group(p,k*.351,.392,.041,-k*(k>0?.387:.176));
      blob(ear,fur,0,.231,0,.176,k>0?.378:.475,.139,0,.022);
      blob(ear,'#f89ca8',0,.251,.112,.097,k>0?.227:.302,.056);
    } else if(panda||shiba) {
      const ear=group(p,.48*k,.355,.049,-k*.384);
      loft(ear,panda?cream:fur,[[0,-.148,0,.296,.139],[0,.033,0,.275,.173],[0,.279,0,.193,.144],[0,.425,0,.096,.081],[0,.48,0,0]],{edge:.024});
      blob(ear,panda?'#883432':'#f68059',0,.187,.136,.128,.192,.065);
    } else if(penguin){
      const fin=group(p,k*.75,-.216,.096,k*.458);
      blob(fin,fur,0,0,0,.143,.263,.133,0,.025);
    }
  }
  if(dog) {
    // A wide cut-out fleece fringe. Built into the silhouette so that the
    // curls remain readable in a 36-pixel desktop view.
    const coffee='#873d23', toffee='#d58949', biscuit='#edab63';
    for(const k of pair) {
      const ear=group(p,k*.777,.104,.107,k*.194);
      blob(ear,coffee,0,-.034,0,.276,.444,.183,0,.024);
      for(let j=0;j<7;j++) {
        const a=tau*j/7;
        blob(ear,j%2?'#aa572a':'#ab542c',.153*Math.sin(a),-.063+.29*Math.cos(a),.047,.156,.17,.152,0,.012);
      }
      blob(ear,'#ae572c',0,-.064,.15,.204,.334,.112);
      const curl=group(ear,k*.073,-.168,.255,.21);
      curve(curl,'#843819',[[-k*.069,.023,.005],[k*.026,.066,0],[k*.095,0,0],[k*.055,-.083,0],[-k*.059,-.103,0]],.02);
    }
    const perruque=group(p,0,.349,.169);
    blob(perruque,toffee,0,.029,0,.717,.41,.228);
    for(let j=-3;j<=3;j++) {
      const x=j*.188,y=.291-.031*j*j;
      blob(perruque,j%2?toffee:'#e49955',x,y,.013,.211,.196,.216,0,.015);
    }
    for(const [x,y,z,r] of [[-.46,.056,.105,.24],[-.137,.132,.159,.264],[.194,.099,.193,.217],[.454,.085,.091,.217]]){
      blob(perruque,biscuit,x,y,z,r*1.077,r*.968,r*.944,0,.012);
    }
    curve(perruque,'#bd7136',[[-.269,.014,.387],[-.172,-.039,.421],[-.066,.033,.413],[-.117,.119,.43],[-.199,.105,.423]],.022);
    curve(perruque,'#ffd38b',[[.137,.219,.361],[.219,.227,.367],[.29,.17,.345]],.026);
    for(const k of pair) {
      const cheek=group(p,k*.49,-.237,.281,.167*k);
      blob(cheek,toffee,0,0,0,.299,.236,.155);
      blob(cheek,toffee,-k*.152,-.161,-.034,.266,.213,.138);
      blob(cheek,'#ff9181',0,.055,.151,.115,.066,.027);
      const e=group(p,.333*k,.012,.436);e.rotation.y=k*.239;
      blob(e,'#3b221f',0,0,0,.102,.128,.056);
      blob(e,'#713425',0,-.058,.042,.062,.044,.016);
      blob(e,snow,-.034,.049,.044,.038);
      blob(e,cream,.042,-.031,.056,.015);
    }
    const muzzle=group(p,0,-.198,.464);
    blob(muzzle,'#ffcb89',0,-.043,.008,.374,.235,.102);
    for(const k of pair)blob(muzzle,'#ffda98',k*.14,.012,.031,.196,.181,.108);
    blob(muzzle,'#eb6568',.017,-.179,.154,.088,.108,.029,0,.01);
    for(const k of pair)curve(muzzle,'#632e24',[[0,-.006,.157],[k*.031,-.063,.168],[k*.103,-.087,.158],[k*.153,-.033,.149]],.02);
    blob(muzzle,'#48272a',0,.063,.149,.123,.084,.048);
    blob(muzzle,'#a66956',-.031,.087,.192,.042,.017,.012);
    for(const k of pair)blob(p,'#eb5250',k*.145,-.536,.344,.164,.11,.077,k*.294,.017);
    blob(p,'#ffc149',0,-.521,.418,.088);
    ring(p,metal,.862,-.382,.175,.072,.021);
    star(p,metal,.897,-.509,.181,.138,.214);
    return finish('pouch:'+id,.369);
  }
  const pad=group(p,0,0,.143);
  if(penguin){
    for(const k of pair)blob(pad,snow,k*.248,-.03,.168,.387,.409,.191,.15*k);
    blob(pad,snow,0,-.25,.118,.591,.336,.207);
    blob(pad,'#d8fcf9',0,.468,-.074,.712,.226,.349,0,.023);
    blob(pad,accent,0,.35,.017,.761,.099,.34,0,.012);
    blob(pad,snow,.16,.713,-.06,.176,.156,.136,0,.017);
  } else {
    loft(pad,fur,[[0,-.637,0,0],[0,-.561,0,.468,.154],[0,-.337,0,.704,.261],[0,.026,0,.767,.296],
      [0,.313,0,.669,.248],[0,.503,0,.491,.118],[0,.591,0,.009]],{
      cols:64,rings:34,round:.881,edge:.017,paint(q,a,v){
        if(shiba)return mix(fur,cream,smooth(-.121,-.192,q.y+.062*Math.cos(7*q.x)));
        if(panda){
          const stripe=Math.exp(-((Math.abs(q.x)-.435+.23*q.y)**2)*62);
          return mix(fur,cream,smooth(-.043,-.106,q.y+.194-.394*stripe));
        }
        return mix(lining,fur,smooth(0,.292,v));
      }
    });
    if(!bun){
      blob(pad,cream,0,-.173,.272,.276,.211,.069);
      for(const k of pair)blob(pad,cream,k*.103,-.157,.294,.141,.134,.064);
    }
  }
  const face=group(pad,0,-.046,penguin?.36:.29);
  for(const k of pair){
    const e=group(face,k*.31,.065,-.024,-k*.07);e.rotation.y=k*.19;
    blob(e,ink,0,0,0,.063,.084,.057);
    blob(e,snow,-.014,.029,.051,.022);
    const blush=blob(face,'#fa8c84',k*.439,-.056,-.053,.087,.041,.029);
    blush.rotation.y=k*.267;
    if(panda||shiba)blob(face,cream,k*.319,.228,-.061,.099,.047,.038,k*-.177);
    if(!penguin){
      curve(face,ink,[[0,-.087,.072],[k*.056,-.142,.074],[k*.133,-.106,.062]],.015);
    }
  }
  if(penguin)blob(face,'#ffa931',0,-.02,.006,.119,.071,.059,0,.013);
  else if(bun)blob(face,'#e88188',0,-.061,.069,.062,.039,.037);
  else blob(face,'#603332',0,-.05,.076,.094,.067,.042);
  if(bun)blossom(p,.464,.444,.291,.157,'#ff9aae');
  if(panda||shiba)leaf(p,.126,.509,.14,-1.038,.339,'#6cad55');
  if(bear)star(p,'#ffbc38',.46,.392,.264,.159,-.26);
  ring(p,metal,.857,-.086,.04,.082,.022);
  star(p,metal,.861,-.222,.105,.15,.16);
  return finish('pouch:'+id,.379);
}
function makeBag(T,id,section) {
  if(!bags.includes(id))return null;
  const root=new T.Group(), pouch=makePouch(T,id);
  const cord=id==='bag-lamb'||id==='bag-chefmouse'?.036:.026;
  const color=id==='bag-lamb'?'#fff3d9':id==='bag-chefmouse'?'#eeab9b':id==='bag-bun'?'#d18e72':id==='bag-penguin'?'#405879':'#955538';
  const mat=new T.MeshBasicMaterial({color});
  const strap=new T.Mesh(new T.BufferGeometry(),mat);
  root.name='satchel:'+id;
  strap.name='strap';
  root.add(strap,pouch);
  const length=68,rings=8;
  const points=Array.from({length:length+1},()=>new T.Vector3());
  const radial=new T.Vector3(), tangent=new T.Vector3(), normal=new T.Vector3(), axis=new T.Vector3();
  const indices=[],coords=new T.BufferAttribute(new Float32Array((length+1)*rings*3),3);
  for(let j=0;j<length;j++)for(let i=0;i<rings;i++){
    const a=j*rings+i,b=j*rings+(i+1)%rings;
    indices.push(a,b,a+rings,b,b+rings,a+rings);
  }
  strap.frustumCulled=false;
  strap.geometry.setAttribute('position',coords);
  strap.geometry.setIndex(indices);
  mat.side=T.DoubleSide;
  const restingSize=pouch.scale.x;
  let key=null;
  // The satchel hangs in gravity even when the cat tips forward. Resample
  // its sling on the moving coat, without remaking a TubeGeometry per frame.
  function refit(body,fluff,walk=0,pitch=0,arch=0,contact) {
    const next=[body,fluff,walk,pitch,arch].join('/');
    if(key===next)return;
    key=next;
    const pad=.047+fluff;
    const x=section(.838).x*.834+fluff*.71;
    pouch.position.set(x+walk*(.242+.415*fluff),.808+.274*walk,.392+fluff*.731-walk*(.595+fluff*.63+.299*arch));
    pouch.rotation.set(-.113-pitch,.376+.911*walk,-.104);
    pouch.scale.setScalar(restingSize*(1+.084*walk));
    pouch.updateMatrix();
    points[0].set(.675,.487,-.052).applyMatrix4(pouch.matrix);
    points[length].set(-.675,.487,-.052).applyMatrix4(pouch.matrix);
    for(let j=1;j<length;j++) {
      const a=1.392+(j-1)*(Math.PI*2+.383-1.392)/(length-2);
      const y=1.467-.477*Math.sin(a)-.16*Math.cos(a);
      if(contact&&walk>0)contact(points[j],y,a,pad);
      else{
        const {x,z,center}=section(y);
        points[j].set((x+pad)*Math.sin(a),y,center+(z+pad)*Math.cos(a));
      }
    }
    axis.set(0,0,1);
    for(let j=0;j<=length;j++){
      tangent.copy(points[Math.min(j+1,length)]).sub(points[Math.max(0,j-1)]).normalize();
      radial.crossVectors(tangent,axis).normalize();
      if(radial.lengthSq()<.001)radial.set(0,1,0);
      normal.crossVectors(radial,tangent).normalize();
      axis.copy(normal);
      for(let i=0;i<rings;i++){
        const a=i*Math.PI*2/rings;
        const r=cord*Math.cos(a),n=cord*Math.sin(a),v=points[j];
        coords.setXYZ(j*rings+i,v.x+r*radial.x+n*normal.x,v.y+r*radial.y+n*normal.y,v.z+r*radial.z+n*normal.z);
      }
    }
    coords.needsUpdate=true;
    strap.geometry.boundingSphere=strap.geometry.boundingBox=null;
  }
  root.userData={color,refit,mat,pouch};
  return root;
}

function makeTreat(T,id) {
  if(!treats.includes(id))return null;
  const {root:p,group,blob,tube,ring,relief,pill,star,eyes,leaf,cherry,loft,sweep,curve,rouge,gem,gleam,blossom,jellyEye,smooth,mix,berry,finish}=clay(T);
  const pink='#ff7086',red='#e9435e', brown='#80422c';
  const stick=(x,y,z=0)=>tube(p,cream,[[.18,-.52,0],[x,y,z]],.068,.015);
  const pair=[-1,1];
  const face=(b,x,y,z,r,mode=0)=>{
    const f=group(b,x,y,z);
    f.scale.setScalar(r);
    for(const k of pair) {
      if(mode===1||mode===2&&k===1)curve(f,ink,[[k*.099,-.005,.012],[k*.162,.047,0],[k*.22,.005,-.016]],.019);
      else {
        blob(f,ink,k*.163,0,0,.039,.051,.032);
        blob(f,snow,k*.163-.011,.021,.031,.012);
      }
      blob(f,'#ff8683',k*.228,-.072,-.025,.061,.03,.019);
    }
    curve(f,ink,[[-.036,-.039,.03],[0,-.061,.032],[.039,-.039,.03]],.014);
  };
  function ribbon(b,x,y,z,c,roll=0) {
    const bow=group(b,x,y,z,roll);
    for(const k of pair) {
      blob(bow,c,k*.146,.027,0,.151,.119,.084,k*.28,.013);
      blob(bow,'#fffbeb',k*.17,.07,.079,.059,.018,.016,k*.28);
    }
    blob(bow,honey,0,0,.039,.081,.083,.067,0,.008);
  }
  if(id==='lolly') {
    stick(1.48,-1.83,.09);
    const pop=group(p,.213,-.521,.022);
    blob(pop,red,0,0,0,.715,.715,.264,0,.024);
    blob(pop,'#ff757f',0,0,.085,.669,.669,.207);
    const swirl=[];
    for(let i=0;i<=68;i++) {
      const a=i/68*4.36*Math.PI+.645,r=.584*i/68;
      swirl.push([r*Math.cos(a),r*Math.sin(a),.105+.207*Math.sqrt(1-(r/.669)**2)]);
    }
    tube(pop,'#fff2ce',swirl,.071);
    blob(pop,snow,-.418,.331,.253,.056,.155,.025,-.671);
    blob(pop,snow,-.26,.474,.253,.043);
    pop.rotation.y=-.154;

  } else if(id==='heartpop') {
    stick(1.28,-1.91,.055);
    const s=new T.Shape();
    s.moveTo(0,-.572);s.bezierCurveTo(-.064,-.571,-.671,-.071,-.655,.261);
    s.bezierCurveTo(-.627,.654,-.226,.672,0,.388);
    s.bezierCurveTo(.242,.659,.614,.665,.655,.261);
    s.bezierCurveTo(.677,-.049,.071,-.571,0,-.572);
    const pop=group(p,.186,-.533,.096,.169);pop.rotation.y=-.191;
    relief(pop,'#df3961',s,0,0,0,.12,.112,0,.017);
    const candy=relief(pop,'#ff7694',s,0,.029,.133,.081,.077);
    candy.scale.set(.906,.903,1);
    const core=relief(pop,'#ffcbce',s,0,.034,.221,.022,.046);
    core.scale.set(.646,.666,1);
    star(pop,'#ffc34b',0,.067,.292,.314,-.194);
    gleam(pop,-.392,.374,.235,.103,-.846);
    ribbon(p,.744,-1.307,.162,'#60c5ba',.521);
  } else if(id==='candy') {
    const b=group(p,.088,-.412,.093,-.204);
    const teal='#2bafc2', aqua='#64e8db';
    for(const k of pair) {
      const tail=group(b,k*.539,0,0,-k*Math.PI/2);
      loft(tail,teal,[[0,0,0,.073],[0,.152,0,.177,.137],[0,.367,0,.336,.193],[0,.422,0,.336,.17],[0,.428,0,0]],{
        cols:42,edge:.013,warp(q,a,v){
          const f=Math.sin(5*a+.61*v);
          q.y+=smooth(.32,.75,v)*f*.051;q.z*=1+.24*f;
        },paint:(q,a,v)=>mix('#31b2c6','#93eee5',.5+.49*Math.sin(5*a+.61*v))
      });
      ring(tail,'#f6ae41',0,.046,0,.115,.043,Math.PI/2);
    }
    loft(b,'#35abbd',[[0,-.487,0,0],[0,-.423,0,.331,.187],[0,-.252,0,.511,.338],[0,0,0,.582,.397],
      [0,.251,0,.512,.333],[0,.412,0,.375,.219],[0,.482,0,0]],{
      cols:90,rings:36,edge:.021,warp(q,a,v){
        const w=a-q.y*.897;
        const x=Math.hypot(q.x,q.z/.678);
        q.x=Math.sin(w)*x;q.z=Math.cos(w)*x*.678;
      },paint:(q,a)=>mix(aqua,snow,smooth(.02,.287,Math.cos(a*8)))
    });
    star(b,'#ffbf3a',.172,-.059,.387,.223,-.035);
    gleam(b,-.339,.186,.324,.085,-.532);
  } else if(id==='carrot') {
    const b=group(p,.341,-.585,.12,.758);
    sweep(b,'#ed7628',[[.167,-.93,0,0],[.164,-.8,0,.111],[.034,-.401,0,.245],[0,.019,0,.389],[0,.286,0,.418],
      [0,.495,0,.323],[0,.582,0,.129],[0,.59,0,0]],.017,{cols:38,
      paint:(q,a,v)=>mix('#ff7c28','#ffc450',smooth(.113,.87,v))});
    for(const k of [-1,0,1]) {
      const stem=group(b,0,.539,0,k*.741);
      blob(stem,k?'#50af65':'#8dce62',0,.176,0,.127,k?.227:.269,.124,0,.013);
      blob(stem,'#cbeb81',-.028,.268,.106,.025,.089,.017,-.264);
    }
    const cheeks=group(b,.055,.177,.389,-.551);
    face(cheeks,0,0,0,.921);
    curve(b,'#e4611d',[[.183,-.208,.244],[.279,-.189,.149],[.319,-.15,.081]],.034);
    curve(b,'#df681f',[[-.134,-.321,.201],[-.047,-.358,.243],[.046,-.37,.246]],.027);
    gleam(b,-.259,.341,.311,.071,-.345,'#ffed9a');
  } else if(id==='toast') {
    const b=group(p,.127,-.536,.073,-.124);b.rotation.y=-.289;
    const bread=new T.Shape();
    bread.moveTo(-.399,-.518);bread.quadraticCurveTo(-.53,-.518,-.53,-.401);
    bread.lineTo(-.53,.142);
    bread.bezierCurveTo(-.832,.399,-.436,.788,0,.549);
    bread.bezierCurveTo(.445,.769,.869,.386,.53,.142);
    bread.lineTo(.53,-.401);bread.quadraticCurveTo(.53,-.518,.399,-.518);bread.closePath();
    relief(b,'#be5e2c',bread,0,0,0,.218,.093,0,.02);
    const crust=relief(b,'#ffae49',bread,0,0,.148,.081,.064);
    crust.scale.set(.956,.956,1);
    const crumb=relief(b,'#ffedbc',bread,0,.009,.207,.025,.047);
    crumb.scale.set(.849,.829,1);
    blob(b,'#f39028',-.066,.262,.267,.321,.118,.048,-.316);
    blob(b,'#ec8927',.16,.162,.274,.057,.126,.028,.21);
    pill(b,'#ffc82b',-.06,.283,.324,.199,.124,.044,.047).rotation.z=-.317;
    gleam(b,-.147,.322,.368,.052,-1.899);
    face(b,0,-.146,.282,1.279,2);
    for(const [x,y] of [[-.338,.228],[.334,.331],[.374,.193],[-.251,-.327],[.347,-.294]])blob(b,'#eeb05f',x,y,.271,.022);
  } else if(id==='strawberry') {
    const b=group(p,0,-.075,.081,1.015);
    curve(b,'#e09754',[[0,.106,0],[0,-1.931,0]],.087,.012);
    curve(b,pink,[[0,-.44,0],[0,-1.924,0]],.127,.012);
    const frosting=[];
    for(let i=0;i<52;i++){
      const a=i*.466;
      frosting.push([.13*Math.sin(a),-.486-.021*i,.13*Math.cos(a)]);
    }
    tube(b,cream,frosting,.041);
    berry(b,.023,-1.943,.095,.421,-.58);
  } else if(id==='dango') {
    const b=group(p,.034,-.019,.083,.879);
    curve(b,'#be7939',[[0,.071,0],[0,-2.422,0]],.056,.012);
    ['#ff95aa','#fff5d4','#96cc67'].forEach((c,j)=>{
      const y=-.324-j*.679, sweet=group(b,0,y,0,-.693+j*.026);
      blob(sweet,c,0,0,0,.39,.37,.378,0,.016);
      face(sweet,0,.009,.355,.854,j);
      gleam(sweet,-.134,.227,.262,.06,-.904);
    });
    leaf(b,-.056,-1.919,-.055,1.44,.356,'#4da567');
  } else if(id==='cookie') {
    const b=group(p,.148,-.537,.026,-.181);
    b.rotation.y=-.3;
    const biscuit=(r,depth,c,y,edge)=>loft(b,c,[[0,-depth,0,0],[0,-depth,0,r*.885],[0,-depth*.61,0,r],[0,depth*.613,0,r],[0,depth,0,.875*r],[0,depth,0,0]],{
      edge,cols:144,rings:22,warp(q,a,v){const t=.939+.069*Math.cos(a*12);q.x*=t;q.z*=t}
    }).rotation.x=Math.PI/2;
    biscuit(.721,.183,'#c57135',0,.021);
    biscuit(.644,.207,'#ffcb6e',0,.005);
    for(let i=0;i<12;i++){
      const a=tau*i/12;
      blob(b,'#a94b2e',.534*Math.sin(a),.534*Math.cos(a),.218,.024,.028,.009);
    }
    for(let i=-1;i<2;i++) {
      const toe=group(b,.266*i,.297-.116*Math.abs(i),.229,-i*.494);
      blob(toe,'#863d2d',0,0,0,.093,.132,.055,0,.009);
      blob(toe,'#c7815f',-.022,.041,.05,.018,.036,.009);
    }
    const s=new T.Shape();
    s.moveTo(-.27,-.077);s.bezierCurveTo(-.174,.074,-.081,.201,0,.195);
    s.bezierCurveTo(.137,.177,.174,.075,.27,-.077);
    s.quadraticCurveTo(.313,-.226,.086,-.181);
    s.bezierCurveTo(-.08,-.123,-.309,-.277,-.27,-.077);
    relief(b,'#853e2e',s,0,-.166,.236,.049,.04,0,.009);
    gleam(b,-.115,-.145,.301,.064,-.391,'#c8885f');
  } else if(id==='prawn') {
    const b=group(p,0,-.034,.086,1.041);
    const crumbs='#ffcb50';
    sweep(b,'#ef8422',[[.03,.079,0,0],[0,.008,0,.21],[-.04,-.189,0,.332],[-.01,-.717,0,.36],
      [.065,-1.133,0,.299],[.176,-1.422,0,.157],[.192,-1.532,0,0]],.021,{
      cols:40,rings:34,warp(q,a,v){
        const r=1+.045*Math.cos(7*a+5*v)*Math.cos(v*24);
        q.x*=r;q.z*=r;
      },paint:(q,a,v)=>mix('#ed8021',crumbs,smooth(-.16,.244,q.z))
    });
    for(const k of pair) {
      const tail=group(b,.162,-1.352,.003,k*.533+.288);
      loft(tail,'#e74b2d',[[0,-.544,0,0],[0,-.514,0,.103,.053],[0,-.417,0,.142,.084],
        [0,-.198,0,.114,.084],[0,0,0,.049],[0,.04,0,0]],{edge:.013,paint:(q,a,v)=>mix('#ff694c','#ee4628',v)});
      blob(tail,'#ffb47d',.024,-.346,.083,.024,.141,.01,-.109);
    }
    for(let j=0;j<19;j++) {
      const y=-.123-j*.061,x=.248*(j%2?1:-1)+.062*Math.cos(7*j)+.079*y*y;
      blob(b,j%4?'#ffbd33':'#ef8a1d',x,y,.14,.069,.071,.086,.62);
    }
    const mayo=[[.186,-.284,.27],[-.134,-.38,.341],[-.19,-.474,.327],[.187,-.612,.312],
      [.207,-.679,.323],[-.135,-.768,.333],[-.146,-.85,.331],[.218,-.982,.286]];
    curve(b,'#fff4cb',mayo,.043);
  } else if(id==='onigiri') {
    const b=group(p,.067,-.574,.061,-.165);
    b.rotation.y=-.20;
    const s=new T.Shape();
    s.moveTo(-.584,-.113);s.lineTo(-.226,.427);
    s.bezierCurveTo(-.119,.579,.108,.617,.238,.421);s.lineTo(.592,-.127);
    s.quadraticCurveTo(.804,-.506,.391,-.506);s.lineTo(-.413,-.506);
    s.quadraticCurveTo(-.823,-.478,-.584,-.113);
    relief(b,'#fffdf5',s,0,0,0,.226,.118,0,.024);
    pill(b,'#254a46',0,-.407,.007,.244,.235,.262,.053,.01);
    for(let i=0;i<3;i++)blob(b,'#548166',-.15+.071*i,-.428,.274,i===2?.008:.018,.132+.015*Math.cos(2*i),.013);
    face(b,0,.054,.244,1.263);
    for(const [x,y,a] of [[-.224,.31,.6],[.248,.277,-.376],[.15,.405,.76],[-.073,.367,-.78]]){
      blob(b,'#885937',x,y,.239,.019,.043,.012,a);
    }
    blossom(b,.221,-.337,.272,.122,'#ff8e9c');
  }
  const model=finish('mouth:'+id,id==='lolly'?.219:.245);
  model.rotation.x=-.146;model.position.z=.016;
  return model;
}

// Lightweight cel-painted companions to the 3D scene. The overlay is never a
// pointer target and is not part of the native pet hit mask or the snow layer.
const skies=Object.freeze(['letters','rain','shoal','orbit','medusa','melody','halloween','springfest','christmas','glow-carnival','glow-spray','glow-orchid','glow-pearl','glow-crown','glow-satin','glow-bakery','glow-north','glow-stage','glow-photo','glow-flag','glow-book']);
function makeAtmosphere(host,id) {
  if(!skies.includes(id))return null;
  const canvas=document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  canvas.className='maotao-aura';
  canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;filter:none;z-index:1';
  const g=canvas.getContext('2d');
  if(!g)return null;
  host.appendChild(canvas);
  let previous=-1, priorKey='', active=false;
  const pathCache=new Map();
  const ink='#5e475c', pale='#fffbea';
  const {cos,sin}=Math;
  function path(d,c,line,w=1.65) {
    if(!pathCache.has(d))pathCache.set(d,new Path2D(d));
    const p=pathCache.get(d);
    if(c){g.fillStyle=c;g.fill(p)}
    if(line){g.strokeStyle=line;g.lineWidth=w;g.stroke(p)}
  }
  function dot(x,y,r,c,h=r,a=0) {
    g.fillStyle=c;g.beginPath();g.ellipse(x,y,r,h,a,0,tau);g.fill();
  }
  const paint=(x,y,s,angle,draw)=>{
    g.save();g.translate(x,y);g.rotate(angle);g.scale(s,s);
    draw();g.restore();
  };
  function wink(x,y,r,c){
    paint(x,y,r,0,()=>path('M0 -1.3 Q.12 -.2 .94 0 Q.14 .12 0 1.3 Q-.16 .12 -.94 0 Q-.19 -.14 0 -1.3',c));
  }
  // Draw each miniature in a 40-unit box. Only static artwork goes through
  // pathCache; animated curves are stroked directly on the current frame.
  function tint(y1,y2,...colors){
    const grad=g.createLinearGradient(0,y1,0,y2);
    colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c));
    return grad;
  }
  function halo(x,y,r,c,alpha=.38){
    const grad=g.createRadialGradient(x,y,0,x,y,r);
    grad.addColorStop(0,c+'ef');grad.addColorStop(.42,c+'88');grad.addColorStop(1,c+'00');
    g.save();g.globalAlpha*=alpha;dot(x,y,r,grad);g.restore();
  }
  function enamelPath(d,base,outline,edge=1.4){
    path(d,null,'#ffffffe8',edge+2.9);path(d,base,outline,edge);
  }
  function pen(c,w){
    g.strokeStyle=c;g.lineWidth=w;g.stroke();
  }
  function oval(x,y,rx,ry,c,w,from=0,to=tau){
    g.beginPath();g.ellipse(x,y,rx,ry,0,from,to);pen(c,w);
  }
  function starlet(x,y,size,a=0,light='#fff693',dark='#ffac2a'){
    paint(x,y,size/10,a,()=>{
      path('M-2 -8 Q0 -12 2 -8 L4 -5 L8 -4 Q12 -3 9 0 L6 3 L6.6 7 Q7 11 3.4 9 L0 7 L-4 9 Q-8 11 -7 6 L-6 3 L-9 0 Q-12 -3 -8 -4 L-4 -5Z',
        tint(-8,8,light,dark),'#d9842c',1.1);
      dot(-2.4,-3.2,1.3,'#fff8d5',1.8,.49);
    });
  }
  function bubble(x,y,r){
    dot(x,y,r,tint(y-r,y+r,'#efffffcc','#a7eeffa1','#67d5f2c8'));
    oval(x,y,r,r,'#6fc4e3',.8);dot(x-r*.31,y-r*.32,r*.239,'#fff');
  }
  function tinyEye(x,y,r,iris){
    dot(x,y,r,iris,1.05*r);
    dot(x,y,.719*r,'#0b0b0b',.745*r);
    dot(x-.223*r,y-.26*r,.207*r,snow);
    dot(x+.277*r,y+.252*r,.101*r,snow);
  }
  function face(y,w){
    for(const k of [-1,1]){
      tinyEye(w*k,y,2.86,'#8156bb');
      dot((w+2.88)*k,y+3.04,1.98,'#ff8493',1.01);
    }
    paint(0,y+.68,.9,0,()=>path('M-1.6 0 Q0 2.7 1.6 0',null,ink,1.4));
  }
  function bow(x,y,s,a=0){
    paint(x,y,s,a,()=>{
      path('M0 0 Q-8 9 -10 4 Q-13 -10 -6 -6 L0 -2 Q11 -10 10 -3 Q12 10 0 0Z',
        tint(-6,5,'#ff9c85','#ff4459','#c32c49'),'#9a374e',1.14);
      dot(0,-.33,3.22,'#ed3554');dot(-.58,-1.52,1.39,'#ffb298');
    });
  }
  function heart(x,y,r){
    paint(x,y,r/8,0,()=>{
      path('M0 7 C-16 -3 -5 -11 0 -5 C5 -11 16 -3 0 7Z',tint(-7,6,'#ff8b91','#e82c5e'),'#d63659',1.18);
      dot(-4,-3,1.3,'#fff6e1',1.74,.6);
    });
  }
  function letters(i,t){
    if(i){
      paint(0,0,1,.14*sin(t*1.9),()=>{
        for(const k of [-1,1]){
          g.save();g.scale(k,1);g.translate(11,-1);g.rotate(.45*sin(5*t));
          enamelPath('M0 -1 Q15 -15 13 -6 Q12 -1 7 0 Q10 6 0 6Z','#fff7db','#df9a61');
          g.restore();
        }
        enamelPath('M-14 -9 Q-14 -11 -11 -11 H11 Q14 -11 14 -8 V8 Q14 11 11 11 H-11 Q-14 11 -14 8Z',
          tint(-10,10,'#fff8cd','#ffbc83'),'#c15d53');
        path('M-13 10 L0 -1 L13 10 M-13 -10 L0 2 L13 -10','#fff6d9','#e28771',1.25);
        heart(0,1,6.2);
      });
    }else{
      g.save();g.lineDashOffset=-t*18;g.setLineDash([3,4]);
      path('M-7 5 C-15 19 -29 14 -27 7 C-25 -2 -11 5 -23 13 L-32 17',null,'#508bd5',1.58);
      g.restore();
      enamelPath('M-19 -8 L22 -13 L-7 16 L-9 5Z',tint(-12,13,'#fff','#a8e4ff'),'#3973be');
      path('M-19 -8 L22 -13 L-8 4Z',snow,'#5088d9',1.08);
      path('M-7 16 L-3 5 L22 -13Z','#3677ca','#3770c4');
      path('M-3 5 L22 -13 L8 14Z',tint(-13,8,'#fff','#e2f7ff'),'#467fce',1.46);
      heart(7,-2,3.43);
    }
  }
  function shoal(i,t){
    const warm=i?'#ffab13':'#fb4837',dark=i?'#cf6423':'#cf3842',blue='#4eccde';
    const swell=(t*.67)%1;
    g.save();g.translate(0,7);g.rotate(.09*sin(2*t));
    dot(0,1,21,'#60e3ef4f',7.5);
    oval(0,0,21,7.3,blue,1.57,.04,3.3);
    oval(0,0,17,5,'#fff',1.74,1,5.49);
    g.globalAlpha*=1-swell;
    oval(0,0,20+swell*9,7+swell*4,blue,1.4,.53,2.9);
    oval(0,0,22+swell*9,8+swell*4,blue,1.32,3.48,5.68);
    g.restore();
    paint(0,-2,1,.22*sin(t*3.3),()=>{
      paint(-8,1,1,.52*sin(t*4.4),()=>{
        enamelPath('M0 0 C-4 -8 -10 -10 -15 -8 Q-14 -3 -8 0 Q-15 3 -14 8 Q-5 10 0 0Z',tint(-9,9,'#fff6b5',warm,'#fff7af'),dark,1);
      });
      path('M-2 -5 Q-1 -15 7 -11 L8 -6',warm,dark,1.06);
      enamelPath('M-12 0 C-1 -15 20 -10 19 -1 C18 8 4 14 -12 0Z',
        tint(-9,9,'#fffde6','#fffdf2','#ffbe87'),dark,1.26);
      path('M-11 0 Q-6 -5 -3 -5 Q-5 1 -2 6 Q-7 4 -11 0 M1 -7 Q9 -11 13 -7 Q11 -4 9 -2 Q2 -1 1 -7Z',warm);
      paint(1,4,1,.37*sin(t*4.4+.9),()=>path('M-1 -2 Q-12 7 -4 8 Q3 8 4 1Z',warm,dark,1.1));
      dot(13,-1,1.83,ink,1.98);dot(12.54,-1.75,.68,snow);
      dot(5,-5,2.37,'#fff3bd',.86,-.16);dot(12,2.7,1.72,'#ff8a78',.98);
    });
    bubble(19,-10-3*sin(2*t),2.66);bubble(23,-15-2*sin(2*t),1.26);
  }
  function rain(i,t){
    const stroke=i?'#8273c9':'#408dce';
    for(let n=0;n<3;n++){
      const q=(t*.924+n*.32)%1;
      const x=(n-1)*10-2*q;
      paint(x,3+17*q,.89+.165*sin(q*Math.PI),-.14,()=>{
        path('M0 -4 Q5 2 1 3 Q-4 4 -2 0Z',i?'#9585fb':'#52caff',stroke,1.03);
        dot(-.74,.42,.62,snow);
      });
      if(q>.69)oval(x,21,1+12*(q-.69),1.22,'#8acfe4',1.01);
    }
    paint(0,-5,1,.07*sin(t*2),()=>{
      enamelPath('M-13 9 C-22 9 -23 -5 -14 -6 C-12 -19 6 -18 8 -9 C14 -11 16 -7 16 -4 C25 1 18 10 13 9Z',
        tint(-13,10,'#fff','#f6fcff',i?'#c2adfb':'#82e2ff'),stroke);
      path('M-10 -7 Q-8 -12 -3 -12',null,'#fff',2.29);
      path('M-8 -1 Q-6 3 -4 -1 M4 -1 Q6 3 8 -1',null,ink,1.73);
      dot(0,2,1.17,ink,1.3);
      for(const k of [-1,1])dot(9*k,2,2.66,blush,1.22);
      starlet(12,-9,5.99,.26);
    });
  }
  function orbit(i,t){
    const ring=i?'#ffd35c':'#b289f7';
    const shade=i?'#6856bf':'#dd703f';
    paint(0,0,1,.26*sin(.98*t)-.436,()=>{
      halo(0,0,23,i?'#c082fe':'#ffc66c',.71);
      oval(0,0,23,6.9,ring,3.59,Math.PI,tau);
      dot(0,0,15.24,snow);
      const c=tint(-13,13,...(i?['#eeb3ff','#847cff','#6247b2']:['#ffef85','#ff9359','#e45459']));
      dot(0,0,13.77,c);oval(0,0,13.67,13.67,shade,1.23);
      g.save();g.beginPath();g.arc(0,0,13.2,0,tau);g.clip();
      g.rotate(.081*sin(t));path('M-17 -7 Q0 -2 17 -6 M-12 9 Q0 13 13 8',null,'#ffefbdc9',2.98);
      path('M-15 -3 Q0 0 15 -3',null,'#fff0cdba',1.17);
      dot(-3,-9,3.63,'#fff8d5',1.5,-.42);
      g.restore();
      oval(0,0,23,6.9,'#fff6ed',5.58,0,Math.PI);
      oval(0,0,23,6.9,ring,3.54,0,Math.PI);
      const x=22*cos(t*1.38),y=6.9*sin(t*1.38);
      if(y>0||Math.abs(x)>15){
        dot(x,y,3.5,snow);dot(x,y,2.76,i?'#ff8b53':'#8956e8');
      }
    });
    starlet(13,13+2*cos(t*2),4.27,.4*sin(t));
  }
  function medusa(i,t){
    const a=i?'#29b7dc':'#ec68a6',b=i?'#81ecff':'#ffadcf',s=sin(t*3);
    for(let j=-2;j<=2;j++){
      const x=j*5.49,y=16+3*cos(t*2+j)-Math.abs(j)*1.4;
      g.beginPath();g.moveTo(x,0);
      g.bezierCurveTo(x+5*sin(t*3+j),7,x-6*sin(t*3+j),11,x+3*sin(t*3.1+j),y);
      pen('#fffffff0',4.69);pen(j%2?a:b,j%2?1.9:2.62);
      dot(x+3*sin(t*3.1+j),y,1.5,a);
    }
    g.save();g.scale(1+.076*s,1-.083*s);
    enamelPath('M-17 0 C-18 -24 17 -24 17 0 Q17 8 10 4 Q5 9 0 4 Q-6 9 -10 4 Q-18 8 -17 0Z',
      tint(-18,8,i?'#e6edff':'#fffbc1',b,a),i?'#4984bd':'#cf549a');
    path('M-12 -7 Q-10 -12 -5 -12',null,'#fff',2.7);
    dot(-2,-13,1.07,'#fff');face(-3,5.32);
    g.restore();
    bubble(-15,-15+3*s,2.86);bubble(16,-10-2*cos(3.1*t),1.9);
  }
  function note(x,y,r,a,c){
    paint(x,y,r/10,a,()=>{
      enamelPath('M-2 2 V-10 Q4 -8 8 -5 V-1 L1 -4 V6 Q1 11 -6 10 Q-13 8 -8 3 Q-6 1 -2 2Z',c,'#7c487d',1.43);
      dot(-6,5,1.4,'#fff7dc',.85,-.47);
    });
  }
  function melody(i,t){
    if(!i){
      for(let j=0;j<3;j++){
        const y=j*4+5;
        g.beginPath();g.moveTo(-24,y);g.bezierCurveTo(-9,14+j*3,9,6+j*4+sin(t*2)*6,23,y-5);pen('#d3a2ea',1.02);
      }
      paint(0,-2,1,-.117+.18*sin(t*2.83),()=>{
        enamelPath('M-11 4 V-12 L13 -16 V6 C13 15 -1 15 1 8 C2 5 7 3 9 4 V-7 L-7 -4 V9 C-8 18 -22 18 -20 10 Q-19 5 -11 4Z',
          tint(-16,13,'#a367fc','#ec69cf','#ff7e98'),'#8d44ac');
        path('M-8 -9 L10 -12',null,'#ffd7f8',1.42);
        dot(-15,9,2.1,snow,1,-.42);dot(6,8,1.92,snow,1,-.42);
      });
      note(18,-4,6.8,.29,'#ffc154');
    }else{
      dot(0,0,19.4,snow);
      dot(0,0,17.8,tint(-18,18,'#85609a','#442e5b','#282c58'));
      for(let n=10;n<17;n+=3)oval(0,0,n,n,'#ae94c7',.68);
      paint(0,0,1,t*1.135,()=>path('M-16 -7 Q-13 -14 -8 -15 L8 15 Q15 14 16 7Z','#fff7e26b'));
      dot(0,0,8.59,'#ffdab3');dot(0,0,7.57,'#ff668e');dot(0,0,2.6,ink);dot(0,0,1.32,pale);
      note(16,-11+sin(2*t)*4,8.6,.23,'#ff829c');
    }
  }
  function halloween(i,t){
    if(i){
      paint(0,0,1,.14*cos(2*t),()=>{
        enamelPath('M-15 -1 C-17 -22 11 -26 15 -6 C15 3 16 9 20 10 Q21 16 12 13 Q7 20 0 14 Q-7 20 -11 13 Q-21 18 -16 9Z',
          tint(-16,15,'#fffef5','#f6ebff','#b69aff'),'#7354b7',1.49);
        for(const k of [-1,1]){
          tinyEye(6.46*k,-3.9,3.68,'#9868ea');
          dot(10*k,.57,2.83,'#fe8aab',1.5);
          dot(12*k,6+sin(4*t+k)*2,3.97,snow,3.19,-k*.42);
        }
        dot(0,.15,1.76,'#523766',2.25);
        starlet(-10,-14,6,-.23);
      });
      return;
    }
    const flame=.5+.5*sin(4.63*t);
    halo(0,2,31,'#ffa224',.53+.33*flame);
    enamelPath('M-3 -9 Q-4 -18 4 -20 L6 -17 Q1 -14 2 -8Z','#9c572c','#84401e');
    path('M1 -11 Q-4 -19 -12 -18 Q-11 -9 1 -11Z','#8ed255','#578636',1.2);
    enamelPath('M0 -10 C5 -14 10 -12 12 -10 C19 -9 21 -1 19 7 C18 14 12 17 7 16 Q0 19 -6 16 C-18 18 -23 0 -16 -7 Q-10 -15 0 -10Z',
      tint(-12,17,'#ffcf47','#ff932a','#e75121'),'#a64b39');
    path('M-7 -11 Q-17 2 -7 16 M7 -11 Q17 2 7 16',null,'#d4482069',1.31);
    dot(-11,-7,1.51,'#fff0c1',2.17,.87);
    const light=tint(-7,11,'#ffdc46','#fff9a8',flame>.46?'#ffed69':'#ffda4f');
    path('M-12 1 L-8 -6 L-3 1Z M12 1 L8 -6 L3 1Z M-2 4 L0 1 L2 4Z M-12 5 L-5 7 V9 H-3 V7 H3 V9 H5 V7 L12 5 Q9 12 2 13 L2 11 H-1 V13 Q-10 12 -12 5Z',
      light,'#783221',1.29);
    g.save();g.globalAlpha*=.36+.52*flame;
    dot(-7.7,-1.19,1.23,'#fffacf');dot(7.7,-1.19,1.23,'#fffacf');
    g.restore();
  }
  function lantern(i,t){
    if(i){
      paint(0,0,1,.157*sin(2*t),()=>{
        enamelPath('M-13 -15 Q-13 -18 -10 -18 H10 Q13 -18 13 -14 V15 Q13 18 9 18 H-10 Q-13 18 -13 15Z',
          tint(-18,17,'#ffb34f','#f72f34','#cb1740'),'#b9383e');
        path('M-12 -11 L0 -2 L12 -11 L12 -16 H-12Z','#ee3028','#ffd67a',1.55);
        path('M-9 11 V14 H-6 M6 14 H9 V11',null,'#ffdd73',1.47);
        dot(0,1,7.73,'#fff7bd');dot(0,1,6.78,'#ffac1d');
        path('M-2 -1 H2 V3 H-2Z','#c34f2a');
        wink(8,-5,3.76,pale);
      });
      return;
    }
    halo(0,-3,30,'#ff8522',.72);
    paint(0,0,1,.097*sin(t*2.75),()=>{
      paint(0,10,1,.34*sin(t*3.11),()=>{
        path('M-2 4 Q-3 11 -5 14 Q0 16 5 14 Q3 13 2 4Z','#e93939','#b62a43',1);
        dot(0,4,3,'#ffcf4a');dot(-.7,3,.79,pale);
      });
      enamelPath('M-8 -15 C-21 -12 -22 6 -8 10 L8 10 C22 6 21 -12 8 -15Z',
        tint(-14,10,'#ff6249','#ff2e21','#c60f32'),'#b3293c');
      path('M-5 -14 C-13 -11 -14 6 -5 10 M5 -14 C13 -11 14 6 5 10',null,'#ffba49',1.37);
      path('M-8 -18 H8 V-14 H-8Z M-9 9 H9 V12 H-9Z',tint(-17,12,'#ffc33f','#fff79e','#ffaf28'),'#c66626',1);
      path('M0 -10 L7 -3 L0 5 L-7 -3Z','#ffd755','#fff2b7',1);
      path('M0 -7 L3 -3 L0 1 L-3 -3Z','#e6312a');
      g.save();g.globalAlpha*=.49+.26*sin(4*t);dot(-11,-8,2.07,pale,3.58,.52);g.restore();
    });
  }
  function christmas(i,t){
    if(i){
      for(const k of [-1,1]){
        paint(k*8.56,1,.925,-k*.43+.17*sin(4.12*t),()=>{
          dot(0,11.66,4.42,'#ce6627');dot(0,11.42,3.28,'#ffb01c');
          enamelPath('M-7 -4 C-7 -14 7 -14 7 -4 Q7 4 11 7 Q13 12 0 11 Q-13 12 -11 7 Q-7 4 -7 -4Z',
            tint(-10,11,'#ffef86','#ffbd36','#e98627'),'#c66523');
          path('M-10 7 Q0 9 10 7',null,'#fff1a0',2.2);
          dot(-3,-3,1.6,'#fffae8',3.2,.17);
        });
      }
      bow(0,-10,1.32,-.11);
      return;
    }
    path('M-4 9 H4 V18 H-4Z','#ac4834','#874535');
    for(let j=0;j<3;j++)paint(0,6-8.2*j,1-.138*j,0,()=>{
      enamelPath('M0 -16 Q-8 -6 -17 3 Q-20 9 -10 8 Q-5 12 0 8 Q4 12 10 8 Q21 9 17 3 Q9 -5 0 -16Z',
        tint(-8,9,'#8be588','#2ec18e','#217c70'),'#1a735f',1.2);
      path('M-15 3 Q-10 8 -6 5 Q0 10 6 5 Q10 9 15 4',null,snow,2.37);
      dot(-7,1.67,2.31,'#ed3246');dot(6,1.11,2.12,'#ffda37');
      dot(-7.66,.94,.68,pale);
      g.save();g.globalAlpha*=.5+.49*cos(t*4+j*2);
      wink(1,.33,3.3,pale);g.restore();
    });
    starlet(0,-19,6.77,.136*sin(t*2.3));
  }
  function fireworks(x,y,r,q,col){
    paint(x,y,r*(.2+.8*Math.sin(q*1.56)),.13,()=>{
      g.globalAlpha*=Math.max(0,1-q*q);
      for(let m=0;m<10;m++){
        g.rotate(tau/10);
        g.beginPath();g.moveTo(.24+.48*q,0);g.lineTo(m%2===0?1:.86,.063);
        pen(m%2===0?col:'#ffac24',.106);
      }
    });
  }
  // Hand-painted centrepieces. A small change of pose follows keyboard taps.
  function carnival(i,t) {
    const sign=i?-1:1;
    g.scale(sign,1);
    for(let j=0;j<8;j++){
      const a=-1.74+.252*j;
      const r=14+7*(.5+.5*sin(t*2.77+j*1.936));
      paint(3+cos(a)*r,-1+sin(a)*r,.9,t*1.6+j,()=>{
        path('M-2 -3L2 -3L2 3L-2 3Z',['#f9516c','#fcad29','#58c5f7','#b372ff'][j%4],pale,.85);
      });
    }
    enamelPath('M-18 18L-8 -7L8 6L-15 20Q-19 21-18 18Z',tint(-6,18,'#ffe17e','#ff804b','#e2345c'),'#b53650');
    path('M-12 4 Q-9 10 -2 11M-15 12Q-14 15-10 15',null,'#fff5b7',3.6);
    dot(0,0,11,'#864486',4.7,.68);
    paint(5,-6,.86,.31*sin(t*3.1),()=>starlet(0,0,10.2,0));
    path('M3 0 C19 -7 22 9 13 6 C8 4 20 -2 21 14',null,'#ea4385',2.3);
  }
  function spray(i,t) {
    paint(0,0,1.04+.085*sin(t*4.6),.29*sin(t*1.7),()=>{
      for(let k=0;k<16;k++){
        const a=k*tau/16,r=14+4*sin(t*2.4+k*1.749);
        dot(cos(a)*r,sin(a)*r,2.45+k%4,k%2?'#64eedd':'#bc79ff',2.32,a);
      }
      enamelPath('M-14 2Q-17 -17-4 -12L2 -20L8 -10Q24 -11 14 6L8 11V19Q5 24 3 19V12L-7 11V16Q-11 22-12 16Z',tint(-19,20,'#b877f4','#38338a','#4e225d'),'#211a40');
      enamelPath('M4 -14L-10 1H-3L-6 13L10 -3H3L9 -14Z',tint(-15,12,'#fff194','#ffb922','#f86248'),'#ff6f40',1.2);
    });
    wink(-14,-16,4.2,'#fff1ac');
  }
  function floret(x,y,r,angle,col){
    paint(x,y,r,angle,()=>{
      for(let j=0;j<5;j++){
        g.rotate(tau/5);
        path('M0 0Q-.64 -.55-.32-.96Q0-1.15.32-.96Q.5-.47 0 0',col,pale,.11);
      }
      dot(0,0,.3,'#ffc344');dot(-.074,-.1,.122,pale);
    });
  }
  function orchid(i,t) {
    paint(-2,1,.96,.22*sin(t*1.7),()=>{
      path('M-12 -18 Q7 -6 -3 18 M-6 -10 Q12 -16 15 -8',null,'#598b77',1.64);
      for(let m=0;m<4;m++){
        dot(-7+3*m,-15,3,m%2?'#579380':'#96daa2',7,m%2?1.1:-.9);
        floret(-5+2*m+3*sin(m*1.9+t),-8+7*m,8.35-m,t*.32+m,m%2?'#ae68ed':'#d5aaff');
      }
      floret(10,-10,7,t*.34,'#e0acff');
    });
    halo(12,9,13,'#ffde48',1);
    dot(12,9,3.5,'#ffe164');wink(12,9,3.8,pale);
  }
  function shell(i,t){
    const rim='#5b77b2';
    paint(0,1,1.05,.163*sin(t*1.36),()=>{
      enamelPath('M-7 13 Q-27 0-16-6 Q-17-14-9-13 Q-5-21 0-18 Q8-21 11-13 Q19-12 17-5 Q26 3 7 13Z',tint(-16,13,'#faf3ff','#93e7fe','#687ac6'),rim);
      for(let m=-2;m<=2;m++)paint(0,6,.96,m*.397,()=>path('M0 5Q-2-12 0-21',null,'#ffffffa0',1));
      enamelPath('M-18 5 Q0 9 18 5 Q18 17 0 17 Q-17 16 -18 5Z',tint(6,17,'#effeff','#aaaff3','#7a76c9'),rim);
      paint(0,1+2.1*cos(t*2),1,0,()=>{
        const pearl=g.createRadialGradient(-3,-4,1,-2,-2,10);
        ['#fffefd','#fff1c9','#ffbbe4','#e09df0','#8f75ce'].forEach((c,n)=>pearl.addColorStop(n*.25,c));
        dot(0,0,9.5,pearl);wink(-3,-4,3.45,'#fff');
      });
      bubble(14,-16,4.3);bubble(21,-11,2.37);
    });
  }
  function corona(i,t) {
    paint(0,0,1,t*.31,()=>{
      for(let j=0;j<12;j++){
        g.rotate(tau/12);wink(0,-14.6,3.7+1.44*sin(j*1.566+t*2.9),j%2?'#f5a337':'#ffca52');
      }
    });
    dot(0,0,11,'#fff3c2');dot(0,0,10.1,'#ec8525');dot(0,0,8.26,tint(-8,8,'#fffdbc','#ffd331','#ff8847'));
    wink(0,0,8.4,'#fffde1');
    for(let k=0;k<3;k++)dot(17.4*cos(t+k*2.095),17.4*sin(t+k*2.095),2.34,'#ffad39');
  }
  function satin(i,t){
    const col=tint(-15,17,'#ffbcb8','#f95f82','#d23867');
    for(let j=-1;j<=1;j+=2){
      paint(0,-2,1,.06*cos(t*3),()=>{
        g.scale(j,1);
        enamelPath('M0 -3 C14 -14 11 8 19 8 L14 11L15 16Q7 18 0 -3Z',col,'#c9486d');
        enamelPath('M0 -2 C15 -20 20 -12 17 1Q14 9 0 -2Z',col,'#c9486d');
        path('M7-5Q12 -10 14 -7',null,'#ffdbcb',1.9);
      });
    }
    floret(0,-4,6.5,t*.24,'#fff6e1');
    floret(-11,13,4.16,t*.31,'#ff9fc1');
  }
  function bakery(i,t){
    paint(0,0,.96,t*.56,()=>{
      dot(0,0,17.8,pale);
      for(let j=0;j<12;j++){
        const a=j*tau/12;dot(cos(a)*12.5,sin(a)*12.5,5.08,'#b16431');
        dot(cos(a)*12.1,sin(a)*12.1-1,4.1,'#f8be63');
      }
      dot(0,-1,13.45,tint(-11,9,'#ffe299','#ffa344'));
      for(let m=0;m<9;m++){
        const a=m*tau/9;dot(11.9*cos(a),-1+11.9*sin(a),1,'#a05627');
      }
    });
    if(i){
      heart(0,0,8.8);
    }else{
      for(let j=-1;j<=1;j++)dot(j*5,-6+Math.abs(j)*2,2.25,'#9b422b',2.9,j*.654);
      path('M-6 5 Q0-6 6 5 Q8 10 0 8 Q-8 10 -6 5Z','#91472d');
    }
    wink(-13,-11,4.23,'#fff');
  }
  function stage(i,t,kick){
    const light=i?'#83f6ff':'#ffb7ed',deep=i?'#3755b8':'#bc347a',tone=i?'#5d8fee':'#ff5b9e';
    g.scale(i?-1:1,1);
    paint(0,2,1,-.33+.23*sin(t*3.66)+.26*kick,()=>{
      const ha='M0 4C-6 1-18-6-15-14C-14-21-5-23 0-17C6-23 15-21 16-14C19-5 7 1 0 4Z';
      const arm='M-3 2H3L2 21Q0 24-2 21Z';
      const k=kick+.36*(1+sin(t*3.66));
      halo(0,-9,26+4*k,light,.78);
      enamelPath(arm,tint(3,22,light,'#ffe7ff','#b999f9'),deep,1.6);
      path('M-.6 8V18',null,'#fff',1.55);
      enamelPath(ha,tint(-20,5,light,tone,deep),deep,1.51);
      paint(.3,-2,.72,0,()=>path(ha,null,light,2.24));
      path('M-11 -13 Q-10 -17 -7 -17',null,'#fff',2.3);
      wink(.5,-10,6.61+1.15*k,pale);
      path('M-4 3 Q0 4 4 3 V6 H-4Z','#ffe684',deep,1.27);
      wink(13,-16,3.8+k,'#fffffa');
    });
    g.save();
    const x=20;
    for(let j=0;j<3;j++){
      const d=x+4*j;
      const a=4.55+3*sin(j*1.4+t*5.1)+kick*4.54;
      g.beginPath();g.moveTo(d,4-a);g.lineTo(d,4+a);pen('#ffffffc7',3.3);pen(j===1?deep:tone,2.12);
    }
    g.restore();
  }
  function photo(i,t) {
    if(i){
      paint(0,-1,.98,.235+.148*cos(t*1.266),()=>{
        enamelPath('M-15 -16H15V20H-15Z','#fff8df','#64548c');
        path('M-11 -12H11V11H-11Z',tint(-12,12,'#84dffc','#ffd3a3','#f78580'));
        dot(3,-4,5.74,'#ffed91');
        path('M-11 6Q-5 1 4 6L11 3V11H-11Z','#45bfc5');
        path('M-11 9Q-6 4 1 9L11 6V11H-11Z','#5c8df6');
        heart(7,15,2.68);
      });
    }else{
      enamelPath('M-16 -11H-7L-3 -16H6L9 -11H17Q21 -11 21 -7V11Q21 15 17 15H-16Q-20 15-20 11V-7Q-20-11-16-11Z',
        tint(-12,16,'#ffeeab','#f7af46','#f47255'),'#995446');
      path('M-20 -4H21V8H-20Z','#fff5dd');
      dot(0,2,10.32,'#633753');dot(0,2,8.8,'#f8ffff');
      dot(0,2,6.9,tint(-4,10,'#377cc9','#3f2863'));dot(-1.45,.19,2.35,'#a7e6ff');
      dot(15,-7,1.96,'#f5384c');
      const flash=Math.pow((1+sin(t*3.62))*.5,6);
      halo(-13,-10,14+9*flash,'#fff7d1',.62+.36*flash);wink(-13,-10,3.7+9*flash,'#fff');
    }
  }
  function flag(i,t) {
    g.scale(i?-1:1,1);
    paint(0,0,1,-.23-.083*sin(t*2.89),()=>{
      path('M-10 20V-19',null,'#fff',5.7);path('M-10 20V-19',null,'#28417a',2.5);
      dot(-10,-20,2.77,'#ff9f27');
      path('M-9 -16H19V4H-9Z','#fff','#28354a',1.76);
      g.fillStyle='#262849';
      for(let y=0;y<3;y++)for(let x=0;x<4;x++)if((x+y)%2===0)g.fillRect(-9+x*7,-16+y*6.65,7,6.65);
      path('M-3 7H17L13 11H-6Z','#ff5435',pale,1.12);
      path('M-4 13H11L7 17H-7Z','#ffbb40',pale,1.12);
    });
    starlet(-20,7,5,t*.7);
  }
  function chapters(i,t){
    const turn=(1+sin(t*2.23))*.5;
    paint(0,1,1,i?.24:-.26,()=>{
      enamelPath('M-19 -11Q-10-15 0-9Q10-15 19-11V14Q10 11 0 16Q-10 11-19 14Z',
        tint(-11,16,'#fb9d60','#b74937'),'#682d33');
      path('M-17 -14Q-8-17 0-10Q7-17 17-14V10Q8 7 0 13Q-10 7-17 10Z',pale,'#9c633f',1.12);
      path('M0 -9V11 M-13 -7L-5 -5 M-13 -2L-5 0M5 3L14 0',null,'#c78754',1.64);
      paint(.2,-1,1,0,()=>{
        g.scale(2*turn-1,1);
        path('M0 -10Q6-18 14-17V5Q4 5 0 13Z','#fff7dc','#e3b384',1.43);
      });
      path('M-12 8L-8 9V18L-10 16L-12 18Z','#ea4067');
    });
    starlet(11,-15,5.7,-.27);
  }
  function north(i,t){
    paint(0,0,1,.135*sin(t*1.81),()=>{
      for(let k=0;k<14;k++){
        const x=-15+k*2.26,y=6*sin(t*1.56+.33*k);
        const grad=tint(y-12,y+11,'#a5fadd00','#80fff9b9','#7387fc','#966bff1a');
        dot(x,y,2.15,8+2*cos(k*.431+t),grad,.105);
      }
      path('M-18 14L-8-3L-4 3L2 -5L15 14Z',tint(-3,14,'#e0fff7','#7896fc','#5651bb'),pale,1.2);
      path('M-10 2L-8-3L-4 3L2-5L7 2L1 0L0 4L-4 1L-7 4Z','#fff');
      starlet(10,-10,6.45,t*.41);
    });
  }
  function particle(j,t,i){
    if(id.startsWith('glow-')){
      if(id==='glow-stage'){
        if(j%3===0)note(0,0,6.46,.17*cos(t+j),colors[i]);
        else if(j%3===1)wink(0,0,5.3+1.13*sin(t*4+j),colors[1-i]);
        else starlet(0,0,4.48,t*.62);
        return;
      }
      if(j%3===0){
        if(id==='glow-orchid'||id==='glow-satin')floret(0,0,5.77,.73*t+j,colors[j%2]);
        else if(id==='glow-pearl')bubble(0,0,j===0?5.4:3.88);
        else if(id==='glow-bakery'||id==='glow-crown')starlet(0,0,5.25,t*.51);
        else if(id==='glow-spray'||id==='glow-carnival')paint(0,0,1,t*2+j,()=>path('M-3 -5 H3V5H-3Z',j%2?'#ffde49':colors[i],pale,.91));
        else wink(0,0,5.54,colors[j%2]);
      }else if(j%3===1)wink(0,0,4.4+sin(t*2.7+j)*1.1,colors[(j+i)%2]);
      else dot(0,0,1.9,colors[j%2]);
      return;
    }
    if(id==='christmas' && j%2===0){
      for(let n=0;n<3;n++){
        g.rotate(Math.PI/3);
        path('M0 -6 V6 M-2 -5 L0 -3 L2 -5 M-2 5 L0 3 L2 5',null,'#52c7e9',2.12);
        path('M0 -6 V6',null,'#f5ffff',1.1);
      }
    }else if(id==='springfest' && j===2){
      for(let n=0;n<5;n++){g.rotate(tau/5);dot(0,-3,2.22,'#ff6b66',2.68);}
      dot(0,0,1.83,'#fff192');
    }else if(id==='letters'&&j%3===0)heart(0,0,4.59);
    else if((id==='shoal'||id==='medusa')&&j%2===0)bubble(0,0,j%3?2.74:3.84);
    else if(id==='melody'&&j%3===0)note(0,0,6.22,.29,colors[i]);
    else if(id==='halloween'&&j===3){
      g.scale(1,.91+.29*sin(t*6.4));
      path('M0 -2 Q4 -6 9 -4 Q6 -3 7 1 Q2 0 0 4 Q-2 0 -7 1 Q-6 -3 -9 -4 Q-4 -6 0 -2Z','#7044a4',pale,.96);
    }
    else if(j%4===0)starlet(0,0,5.51,.33*sin(t+j));
    else if(j%2===0)dot(0,0,2.27,colors[1-i]);
    else wink(0,0,4.45+1.04*cos(t*3+j),colors[(i+(j>>1))%2]);
  }
  const [draw,...colors]={
    'glow-stage':[stage,'#ff57ac','#439eff'],'glow-photo':[photo,'#ff8e45','#32c8f8'],
    'glow-flag':[flag,'#fa3d44','#ffb638'],'glow-book':[chapters,'#f9aa54','#db6551'],
    letters:[letters,'#519ade','#ff7692'],shoal:[shoal,'#39c9dd','#ffac42'],
    rain:[rain,'#64b7f4','#b498f6'],orbit:[orbit,'#ffac40','#ac85ff'],
    'glow-carnival':[carnival,'#ff547d','#7e8fff'],'glow-spray':[spray,'#d168ff','#46efd7'],
    'glow-orchid':[orchid,'#bc77fe','#ffcb5d'],'glow-pearl':[shell,'#49caed','#cb8af3'],
    'glow-crown':[corona,'#ffb625','#ff8847'],'glow-satin':[satin,'#fa82af','#f7a363'],
    'glow-bakery':[bakery,'#ff9451','#fc6989'],'glow-north':[north,'#509eff','#40ebbf'],
    medusa:[medusa,'#f18fc8','#38c8dd'],melody:[melody,'#b579ed','#fe709a'],
    halloween:[halloween,'#ff9827','#965ce3'],springfest:[lantern,'#ffb12a','#f64746'],
    christmas:[christmas,'#41b892','#ffac31']
  }[id];
  const falling=id==='rain'||id==='christmas'||id==='glow-carnival'||id==='glow-satin';
  const bound=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
  function frame(ms,w,h,dpr,cx,cy,r,reduced,power,visible,kick=0) {
    if(!visible||!w||!h) {
      if(active){
        g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,canvas.width,canvas.height);
      }
      active=false;return;
    }
    const res=Math.min(2,Math.max(power?1:1.5,dpr),960/Math.max(w,h));
    const W=Math.max(1,Math.round(w*res)),H=Math.max(1,Math.round(h*res));
    const key=reduced?[W,H,Math.round(cx),Math.round(cy),Math.round(r)].join('-'):'';
    if(active && priorKey===key && canvas.width===W && canvas.height===H &&
       (reduced||ms>=previous&&ms-previous<(power?82:33)))return;
    priorKey=key;previous=ms;active=true;
    if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
    g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,H);g.scale(W/w,H/h);
    g.lineCap=g.lineJoin='round';
    const t=reduced?.71:ms*.001,pulse=reduced?0:bound(kick,0,1);
    const scale=Math.min(w*.254,h*.253,Math.max(22,r)),unit=scale*.0216;
    for(let i=0;i<2;i++){
      const sign=i?1:-1, phase=t+i*2.769;
      const side=Math.min(scale*(1.659+.122*sin(phase*1.34)),w*.394);
      // Preserve the face even if the cat is close to a window edge.
      const room=i?w-cx:cx;
      const size=Math.min(unit*(i?.887:1)*(1+pulse*.114),Math.max(0,room-scale*1.02)/55);
      if(size<unit*.39)continue;
      const x=bound(cx+sign*side,27*size,w-27*size);
      const y=bound(cy+scale*((i?.558:-.39)+.23*cos(phase*1.47)-.084*pulse),27*size,h-27*size);
      halo(x,y,size*(38+pulse*6),colors[i],.38+.115*sin(phase*2)+pulse*.228);
      if(id==='springfest'){
        const q=(t*.67+.254+i*.472)%1;
        fireworks(x-sign*.387*scale,y+(i?-1:1)*.84*scale,.328*scale,q,colors[i]);
      }
      for(let j=0;j<7;j++){
        const q=(t*(.149+.012*(j%3))+j*.147+i*.052)%1;
        const dx=sign*(side+scale*(.316*cos(phase*1.09+j*7.27)-.382*Math.abs(2*q-1)**3));
        const px=bound(cx+dx,unit*8,w-unit*8);
        const py=cy+scale*((falling?q:1-q)*2.867-1.237);
        if(Math.hypot(px-x,py-y)<size*23||py<0||py>h)continue;
        g.globalAlpha=Math.min(1,2.5*sin(q*Math.PI))*(.818+.18*sin(t*2.834+j));
        paint(px,py,unit*(.792+.23*sin(phase*2.32+j)+.24*pulse),.28*sin(phase+j),()=>particle(j,t,i));
      }
      g.globalAlpha=1;
      paint(x,y,size,.105*sin(phase*1.63)-.086*sign,()=>{
        if(i && id==='shoal')g.scale(-1,1);
        draw(i,phase,pulse);
        if(pulse>.049){
          g.globalAlpha=pulse;
          for(let j=0;j<4;j++){
            const a=j*tau/4+phase*.44,b=36-12*pulse;
            wink(b*cos(a),b*sin(a),3.9,colors[j%2]);
          }
        }
      });
    }
  }
  return {frame,destroy(){canvas.remove();canvas.width=canvas.height=1}};
}

scope.MaoCollectibles=Object.freeze({clay,desk,bags,treats,makeFigure,turnMusicStar,makeBag,makeTreat,makeAtmosphere});
})(window);
