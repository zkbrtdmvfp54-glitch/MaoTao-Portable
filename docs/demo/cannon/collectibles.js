// Small clay figures for the desk and the pet. Local +Z is the front.
// Build only the equipped model. Bake the enamel and silhouette colours into
// the vertices so that each finished piece costs just one opaque draw call.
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
  ghostlamp: {name:'幽灵提灯',color:'#ac99df',figure:true}
});
const bags = Object.freeze(['bag-bear','bag-teddy','bag-redpanda','bag-bun','bag-penguin','bag-shiba']);
const treats = Object.freeze(['lolly','candy','carrot','toast','strawberry','dango','heartpop','cookie','prawn','onigiri']);
const cream='#fff5db', snow='#fffdfa', ink='#472f39', blush='#fa9087', honey='#ffc054', mint='#55bb8b';
const tau = Math.PI*2;

function clay(T) {
  const root = new T.Group();
  const unit = new T.SphereGeometry(1,40,26);
  const dot = new T.SphereGeometry(1,16,12);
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
  function ring(p,c,x,y,z,r,thick,tilt=0,a=0) {
    const part=shape(p,new T.TorusGeometry(r,thick,9,40),c,x,y,z,a);
    part.rotation.x=tilt;
    return part;
  }
  function relief(p,c,path,x,y,z,depth,bevel=.03,a=0,edge=0) {
    const geo=new T.ExtrudeGeometry(path,{depth,steps:1,curveSegments:12,
      bevelEnabled:bevel>0,bevelSegments:4,bevelSize:bevel,bevelThickness:bevel});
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
  function finish(name,scale=1) {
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
      mat.getNormalMatrix(obj.matrixWorld);
      base.set(c);border.copy(base).multiplyScalar(.46).lerp(new T.Color('#654153'),.26);
      for(let i=0;i<count;i++) {
        pos.fromBufferAttribute(position,i).applyMatrix4(obj.matrixWorld);
        n.fromBufferAttribute(normal,i).applyMatrix3(mat).normalize();
        if(tint)base.fromBufferAttribute(tint,i);
        const bright=n.dot(light);
        const k=.78+.059*tone(-.67,-.28,bright)+.065*tone(-.26,-.17,bright)+.076*tone(-.18,.55,bright)+.02*tone(.53,.71,bright);
        color.copy(base).multiplyScalar(k);
        color.r+=.044*(1-tone(-.46,.2,bright));
        color.b+=.046*(1-tone(-.46,.2,bright));
        color.lerp(glint,.098*tone(.84,.975,bright));
        xyz.push(pos.x,pos.y,pos.z);
        rgb.push(color.r,color.g,color.b);
        if(edge) {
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
    geo.setIndex(idx);
    geo.computeBoundingSphere();
    const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true}));
    mesh.scale.setScalar(scale);
    mesh.name=name;
    return mesh;
  }
  return {root,group,blob,tube,ring,relief,pill,star,eyes,leaf,cherry,loft,sweep,curve,rouge,gem,gleam,blossom,jellyEye,smooth,mix,berry,finish};
}

function makeFigure(T,id) {
  if(!Object.hasOwn(desk,id)) return null;
  const {root:p,group,blob,tube,ring,relief,pill,star,eyes,leaf,cherry,loft,sweep,curve,rouge,gem,gleam,blossom,jellyEye,smooth,mix,berry,finish}=clay(T);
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
    tide(p,1.078,.632,whitePearl);
    const boat=group(p,-.093,.397,0,-.084);
    boat.scale.setScalar(1.689);
    loft(boat,'#dd5543',[[0,-.061,0,.045,.017],[0,-.047,0,.297,.153],[0,.034,0,.388,.181],
      [0,.125,0,.474,.19],[0,.147,0,.48,.19],[0,.153,0,.031,.024]],{
      edge:.014,round:.694,paint(q,a,v){return q.y>.098?cream:q.y<-.012?'#b93643':'#fc5e4f'}});
    for(const k of [-1,0,1]) {
      blob(boat,'#fbd17d',k*.197,.059,k?.174:.19,.047,.047,.028);
      blob(boat,'#253665',k*.197,.059,k?.193:.208,.033,.033,.017);
    }
    curve(boat,'#965133',[[.06,.14,0],[.06,.845,0]],.022,.008);
    blob(boat,'#ffb437',.06,.854,0,.043);
    for(const k of pair) {
      const a=new T.Shape(); const H=k<0?.498:.377, span=k*.35;
      a.moveTo(0,0);a.quadraticCurveTo(k*.027,H*.372,0,H);
      a.bezierCurveTo(span*.452,H*.856,span*1.06,H*.457,span,.048);
      a.quadraticCurveTo(span*.554,-.025,0,0);
      relief(boat,k<0?'#fffce4':'#ffcc51',a,k<0?.012:.113,.185,0,.028,.016,0,.009);
    }
    star(boat,'#ff9146',-.125,.35,.037,.083,-.14);
    const flag=new T.Shape();flag.moveTo(0,0);flag.quadraticCurveTo(.153,.055,.278,-.03);
    flag.lineTo(.163,-.05);flag.lineTo(.202,-.142);flag.quadraticCurveTo(.083,-.103,0,-.128);flag.closePath();
    relief(boat,'#fa5056',flag,.075,.812,0,.023,.011,.057,.006);
    drop(p,-.967,.721,.028,.12,.56);drop(p,-1.016,.506,.09,.074,1.14);
    star(p,'#ffcb48',.754,1.311,.01,.149,-.373);
    star(p,'#ffcb48',-.813,1.182,.01,.093,.16);
    const wave=group(p,0,0,.157);
    for(const k of pair)for(let j=0;j<4;j++){
      blob(wave,whitePearl,k*(.471+j*.135),.248+.039*Math.sin(j*4),.163-.071*j,.121-(j%2)*.042);
    }
    sweep(wave,'#41c9dc',[[-.568,.219,.181,.001,.094],[-.383,.24,.186,.102,.136],
      [.006,.221,.147,.121,.172],[.431,.289,.179,.139,.188],[.704,.454,.099,.147,.161],
      [.938,.58,.049,.087,.17],[.944,.548,.081,0]],.011,{paint:(_,a,v)=>mix('#4cc2ee','#b9ffed',v)});
    for(const [x,y,z,r] of [[.624,.374,.221,.102],[.773,.513,.134,.138],[.914,.55,.184,.119],[.548,.368,.23,.059]])blob(wave,whitePearl,x,y,z,r);
    star(wave,'#ffb93d',.429,.309,.368,.125,-.37);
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
    // A porcelain night-light on a celestial lacquer base.
    const violet='#52468e', gold='#ffbf4a';
    loft(p,violet,[[0,.017,0,0],[0,.022,0,.684],[0,.068,0,.783],
      [0,.204,0,.78],[0,.239,0,.71],[0,.241,0,.02]],{
      edge:.014,paint:(q,a,v)=>mix('#362953','#9d80f5',smooth(.03,.676,v))});
    ring(p,gold,0,.059,0,.765,.025,Math.PI/2);
    ring(p,gold,0,.212,0,.757,.028,Math.PI/2);
    ring(p,'#ffe89f',0,.246,0,.582,.017,Math.PI/2);
    blob(p,'#b99afd',0,.244,0,.578,.013,.578);
    for(let j=0;j<18;j++){
      const a=tau*j/18,x=.777*Math.sin(a),z=.777*Math.cos(a);
      if(j%2) blob(p,cream,x,.139,z,.017);
      else star(p,'#ffde70',x,.138,z,.048,0).rotation.y=a;
    }
    // Bell skirt with a folded hem and a turned-up wisp.
    const b=group(p,-.012,1.105,0,-.129);
    loft(b,'#dfd6ff',[[0,-.485,0,.002],[0,-.587,0,.402],[0,-.583,0,.685,.543],
      [0,-.374,0,.584,.471],[0,.086,0,.623,.494],[0,.396,0,.548,.419],[0,.593,0,.397,.319],
      [.025,.709,0,.192,.16],[.111,.776,0,.103,.071],[.122,.852,0,.022,.014],[.099,.867,0,0]],{
      cols:108,rings:72,edge:.014,warp(q,a,v){
        const drape=(1-smooth(.24,.444,v))*smooth(0,.18,v);
        q.y-=drape*(.088*Math.cos(7*a)+.032*Math.cos(a*3+1));
        const fold=1+drape*.079*Math.cos(7*a+.2);
        q.z*=fold;q.x*=fold;q.x+=drape*.057;
      },
      paint(q,a,v){
        const skirt=mix('#8364dc','#dfd5ff',smooth(.126,.441,v));
        return mix(skirt,whitePearl,smooth(.416,.733,v));
      }
    });
    for(const k of pair){
      const eye=group(b,k*.261,.163,.458,-k*.073);eye.rotation.y=k*.305;
      blob(eye,ink,0,0,0,.065,.086,.039);
      blob(eye,snow,-.015,.024,.033,.021);
      rouge(b,k*.369,.026,.41,.094,k*.47,'#fa90ba');
      blob(b,violet,k*.275,.336,.363,.056,.018,.034,-k*.22);
      sweep(b,'#e5cdff',[[k*.461,.061,.186,0],[k*.482,.013,.243,.112],[k*.457,-.088,.349,.151,.129],
        [k*.344,-.194,.482,.119],[k*.29,-.182,.529,.085],[k*.274,-.148,.562,.01]],.011);
    }
    blob(b,'#533366',0,.069,.491,.047,.064,.024);
    blob(b,'#f794bf',0,.044,.51,.022,.018,.009);
    const center=group(b,0,-.236,.585,.16);
    star(center,'#ffae34',0,-.046,0,.338,.05);
    star(center,'#ffe16a',0,-.042,.049,.271,.05);
    for(const k of pair) {
      const hand=group(center,k*.25,-.036,.049,k*-.62);
      blob(hand,'#f1e8ff',0,0,0,.099,.078,.079,0,.008);
    }
    const halo=group(b,0,.886,0,.094);
    halo.rotation.x=.15;
    ring(halo,'#ffbd41',0,.066,0,.39,.043,Math.PI/2);
    ring(halo,'#fff3b6',0,.091,0,.399,.021,Math.PI/2);
    star(halo,cream,.048,.067,.414,.085,.04);
    for(const k of pair){
      const orbit=group(p,k*.798,1.09+k*.309,0,k*.356);
      star(orbit,'#ffbd38',0,0,0,k===1?.176:.144,.167);
      blob(orbit,'#ffe07e',k*.079,.238,0,.043);
      blob(orbit,'#d394f2',k*.092,-.222,0,.036);
    }
    for(const k of pair) {
      const cloud=group(p,.487*k,.277,-.174);
      for(const [x,y,r] of [[-.177,0,.091],[0,.03,.138],[.114,.007,.092],[.226,-.015,.07]])
        blob(cloud,'#efe8ff',x,y,0,r,r*.794,r);
    }
  } else if(id==='musicbox') {
    const sky='#92b5fb', gold='#f7b74e';
    loft(p,sky,[[0,.005,0,0],[0,.013,0,.611],[0,.065,0,.717],[0,.148,0,.675],[0,.332,0,.621],
      [0,.381,0,.687],[0,.437,0,.615],[0,.423,0,0]],{edge:.012,paint:(q,a,v)=>mix('#7756c1',sky,smooth(.16,.78,v))});
    ring(p,gold,0,.107,0,.692,.028,Math.PI/2);
    ring(p,'#ffe379',0,.387,0,.668,.023,Math.PI/2);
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
    const charm=group(p,0,1.143,0,.126);
    star(charm,'#ffbf38',0,0,0,.614);
    star(charm,'#ffe178',0,.012,.093,.521);
    for(const k of pair){
      blob(charm,ink,.138*k,.009,.236,.035,.047,.02);
      blob(charm,blush,k*.204,-.061,.237,.052,.028,.013);
      star(p,'#ffaf40',k*.681,1.152+.312*k,.016,.141,-.31*k);
    }
    curve(charm,ink,[[-.043,-.028,.244],[0,-.061,.246],[.043,-.028,.244]],.014);
    const note=group(p,-.463,1.661,0,-.293);
    blob(note,'#ef72a1',-.084,0,0,.102,.068,.06,.09,.01);
    curve(note,'#ef72a1',[[0,0,0],[0,.22,0],[.068,.181,0],[.156,.169,0]],.03);
    for(const [x,y] of [[-.641,1.287],[.491,1.661],[.727,.996]])blob(p,'#ffae68',x,y,0,.035);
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
      const e=group(b,k*.229,-.014,.587);
      e.rotation.y=k*.366;
      blob(e,ink,0,0,0,.051,.068,.036);
      blob(e,snow,-.015,.025,.033,.016);
      rouge(b,k*.341,-.081,.557,.087,k*.554,'#ff9794');
      curve(b,'#7f4136',[[0,-.054,.644],[.049*k,-.097,.649],[.097*k,-.067,.635]],.012);
    }
    blob(b,'#f89089',0,-.038,.636,.038,.023,.019);
    gleam(b,.176,.37,.515,.047,-1.33,cream);
    for(const k of pair)star(p,'#ffcb48',.771*k,1.012+k*.191,.076,k>0?.119:.078,.326*k);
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
      const f=group(b,.239*k,-.177,.579);
      f.rotation.y=k*.316;
      blob(f,ink,0,0,0,.057,.074,.036);
      blob(f,snow,-.016,.023,.029,.015);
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
  const model=finish('figure:'+id,id==='moonbun'?.304:.296);
  model.rotation.x=-.07;
  return model;
}

// Each little shoulder bag is one stitched pouch on the neckwear rig.
// The strap is fitted to the pet's actual chest and coat, and may be dyed.
function makePouch(T,id) {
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
  const color=id==='bag-bun'?'#d18e72':id==='bag-penguin'?'#405879':'#955538';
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
        const r=.026*Math.cos(a),n=.026*Math.sin(a),v=points[j];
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
const skies=Object.freeze(['letters','rain','shoal','orbit','medusa','melody']);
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
  const ink='#5e475c', pale='#fffbea', glow='#ffdc72', sea='#4a9fbf';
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
  function orbit(i,t) {
    const big=i===0;
    const fill=big?'#ff9d69':'#9a99ed', band=big?'#fff5b2':'#7fd0f4';
    dot(0,0,13,big?'#ffe5a4':'#ede6ff');
    dot(0,0,11.4,fill);
    path('M-10 -5 Q-2 -1 10 -5 L11 0 Q0 5 -11 -1Z',big?'#ffcd83':'#bfb4ff');
    path('M11 -2 C31 2 10 7 -1 7 C-19 7 -29 1 -11 -2',null,band,3.6);
    dot(-4,-6,2.4,pale,1.5,-.57);
    dot(20*cos(t*2),11*sin(t*2),2.3,band);
  }
  function jelly(i,t){
    const c=i===0?'#f3a7ce':'#86dcef', rim=i===0?'#ffe2df':'#d9f6ff';
    for(let n=-1;n<=1;n++){
      const tip=sin(4*t+n)*2.6;
      g.beginPath();g.moveTo(n*5,1);g.bezierCurveTo(n*6,9,n*6+tip*2,9,n*5+tip,14-(n?4:0));
      g.strokeStyle=rim;g.lineWidth=2.8;g.stroke();
    }
    g.scale(1+.065*sin(t*4),1-.074*sin(t*4));
    path('M-12 3 C-15 -17 15 -17 12 3 Q8 7 4 4 Q0 7 -4 4 Q-8 7 -12 3Z',c,rim,1.6);
    dot(-5,-6,2.4,pale,1.43,-.51);
    for(const k of [-1,1]){dot(k*4,-.8,1.25,ink,1.65);dot(k*7,1,1.73,'#ff90a4',.97)}
  }
  function rain(i,t){
    for(let n=0;n<3;n++){
      const v=(t*.744+n*.34)%1;
      g.save();g.globalAlpha*=sin(v*Math.PI);
      dot(-8+8*n-5*v,6+32*v,1.52,n===1?'#ffe06d':'#7dd8fc',3.2,.29);
      g.restore();
    }
    path('M-9 6 Q-21 -1 -10 -6 C-9 -16 5 -16 7 -8 C18 -9 19 5 9 6Z','#e8fbff','#72b9e0',1.57);
    path('M-8 2 Q-5 5 -2 2 M3 2 Q6 5 9 1',null,'#7095b7',1.69);
    dot(-5,-6,3,snow,1.4,-.41);
  }
  function letters(i,t) {
    g.save();g.setLineDash([3,5]);
    path('M-6 2 C-18 4 -17 16 -27 14 S-44 4 -43 20',null,'#87c6e2',1.74);
    g.restore();
    if(i){
      path('M-12 -7 H12 V8 H-12Z',pale,'#e49a6c',1.6);
      path('M-12 -7 L0 2 L12 -7',null,'#e49a6c',1.7);
      dot(0,1,2.64,'#ed696e');
    }else{
      path('M-16 -5 L16 -10 L-2 12 L-5 3Z','#f7fdff','#639dc2');
      path('M-5 3 L16 -10 L-1 6 L-2 12Z','#a6d9e9');
      path('M-5 3 L-8 9 L0 6Z','#6db6d3');
    }
  }
  function shoal(i,t) {
    const c=i?'#ffa630':'#ff6746';
    g.save();g.scale(1,.54);g.globalAlpha*=.54;
    for(const r of [22,27]){g.beginPath();g.arc(0,7,r+.88*sin(t),.17,Math.PI*1.22);g.strokeStyle='#82dff6';g.lineWidth=2.35;g.stroke()}
    g.restore();
    g.save();g.rotate(.34*sin(5*t));path('M-7 1 Q-14 -10 -21 -6 Q-20 -2 -15 0 Q-20 1 -21 7 Q-13 9 -7 1',c,pale,1.3);g.restore();
    path('M-12 0 Q-3 -10 8 -7 Q20 0 9 6 Q-3 9 -12 0Z',snow,'#f4ab70',1.4);
    dot(5,-2,4.85,c,4.24);dot(-5,1,3.6,c,3.9);dot(10,-1,1.37,ink);
    path('M0 2 Q-5 9 0 11 L6 4Z',c);
  }
  function melody(i,t) {
    if(i) {
      dot(0,0,13,'#ffb1c1');dot(0,0,11,'#563f6c');dot(0,0,8,'#78608c');
      dot(0,0,6.35,'#473760');dot(0,0,4.4,'#f894ac');dot(0,0,1.37,pale);
      g.rotate(t*1.83);
      path('M-9 -2 Q-7 -8 -1 -9 M9 1 Q7 7 1 9',null,'#ecd3ff',1.12);
    }else {
      path('M-7 4 V-9 L10 -12 V2',null,'#a27bd7',3.72);
      dot(-10,4,5.57,'#ba85dc',4.16,-.5);dot(7,2,5.57,'#ed85a8',4.16,-.5);
      dot(-11,3,1.51,pale,1.04);
    }
  }
  const draw={letters,shoal,rain,orbit,medusa:jelly,melody}[id];
  const colors={letters:[sea,glow],shoal:['#78d4dc','#ffc363'],rain:['#8ccaea',pale],
    orbit:[glow,'#cfa6ff'],medusa:['#94eef7','#ffb6db'],melody:['#e492bd','#a58ad6']}[id];
  function frame(ms,w,h,dpr,cx,cy,r,reduced,power,visible,kick=0) {
    if(!visible||!w||!h) {
      if(active)g.clearRect(0,0,canvas.width,canvas.height);
      active=false;return;
    }
    const res=Math.min(2,dpr,920/Math.max(w,h)), W=Math.round(w*res),H=Math.round(h*res);
    const key=W+'-'+H+'-'+Math.round(cx)+'-'+Math.round(cy)+'-'+Math.round(r);
    if(active && (reduced?key===priorKey:ms>=previous&&ms-previous<(power?82:33)))return;
    priorKey=key;previous=ms;active=true;
    if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
    g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,H);g.scale(res,res);
    g.lineCap=g.lineJoin='round';
    const t=reduced?.31:ms*.001, scale=Math.min(w*.274,h*.281,Math.max(29,r));
    const side=Math.min(scale*1.52,w*.39);
    const unit=scale*.0119;
    for(let i=0;i<2;i++){
      const sign=i?1:-1, phase=t+i*2.88;
      const horizontal=side+scale*.086*sin(phase*1.23);
      const x=Math.min(w-scale*.231,Math.max(scale*.231,cx+sign*horizontal));
      const y=Math.max(.21*scale,Math.min(h-.63*scale,cy+scale*((i===0?-.376:.504)+.32*cos(phase*1.47))));
      paint(x,y,unit*(i?.86:1.029)*(1+(reduced?0:kick*.146)),.18*sin(phase*1.18)-.28*sign,()=>{
        if(i && (id==='letters'||id==='shoal'))g.scale(-1,1);
        draw(i,phase);
      });
      for(let j=0;j<5;j++){
        const q=(t*.162+j*.216+i*.052)%1;
        const dx=sign*(horizontal+scale*.128*cos(phase*1.484+j*7.35));
        const px=Math.min(w-6,Math.max(6,cx+dx)),py=cy+scale*((id==='rain'?q:1-q)*2.35-.91);
        if(Math.hypot(px-x,py-y)<scale*.224)continue;
        g.globalAlpha=.32+.68*sin(q*Math.PI);
        if(j%2)dot(px,py,unit*(2.515+sin(j*2+phase)),colors[i]);
        else wink(px,py,unit*(4.073+1.79*cos(phase*2.4+j)),colors[(i+j/2)%2]);
        g.globalAlpha=1;
      }
    }
  }
  return {frame,destroy(){canvas.remove();canvas.width=canvas.height=1}};
}

scope.MaoCollectibles=Object.freeze({clay,desk,bags,treats,makeFigure,makeBag,makeTreat,makeAtmosphere});
})(window);
