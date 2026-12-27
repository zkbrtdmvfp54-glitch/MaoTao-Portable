/* MaoTao • four knits. Shared between the desk, wardrobe, and the little
 * dioramas. All units are local to the head or the chest joint. */
(function(){
'use strict';
const sets={
  tide:['#315277','#193451','#fbefcc','#fc875d'],
  berry:['#bc2547','#87223c','#fff2dd','#7fb799'],
  mint:['#219373','#106157','#f9edcc','#feb74c'],
  night:['#39354e','#282343','#c5b7f0','#ffce60']
};
const tau=2*Math.PI;
function weave(T,mode) {
  const fold=mode==='fold',map=document.createElement('canvas');
  map.width=768;map.height=fold?128:256;
  const g=map.getContext('2d'),h=map.height,w=fold?24:16;
  g.fillStyle='#ece8ec';g.fillRect(0,0,map.width,h);g.lineCap='round';
  for(let x=0;x<map.width;x+=w) {
    const base=g.createLinearGradient(x,0,x+w,0);
    for(const [i,k] of [[0,fold?164:199],[.15,217],[.34,254],[.78,234],[1,fold?164:199]])base.addColorStop(i,'rgb('+[k,k,k].join(',')+')');
    g.fillStyle=base;g.fillRect(x,0,w,h);
    for(let y=-16;y<h+16;y+=16){
      for(const off of [-1,1]){
        const p=x+w*.5;
        for(const [dy,size,color] of [[1,w*.355,'rgba(50,38,63,.44)'],[0,w*.294,'rgba(252,252,252,.98)'],[-1,w*.131,'#fff']]){
          g.beginPath();g.moveTo(p+off*1.4,y+14+dy);g.quadraticCurveTo(p+off*w*.33,y+10+dy,p+off*w*.25,y+3+dy);
          g.lineWidth=size;g.strokeStyle=color;g.stroke();
        }
      }
    }
  }
  const tex=new T.CanvasTexture(map);tex.anisotropy=2;return tex;
}
// Designs follow the knitted surface, including its profile, deformation and
// shadows. A separate thread colour keeps the embroidery intact when dyed.
function embroidery(T,garment,key) {
  const map=document.createElement('canvas');map.width=1024;map.height=256;
  const g=map.getContext('2d');
  g.lineCap=g.lineJoin='round';
  const cream='#fff1cf',honey='#ffcd73';
  function thread(p,c,w){
    for(const [dy,size,color] of [[3,w+2,'#39274355'],[0,w,c],[-1,w*.32,'#ffffff73']]){
      g.save();g.translate(0,dy);g.strokeStyle=color;g.lineWidth=size;g.stroke(p);g.restore();
    }
  }
  function dot(x,y,r,c){
    g.fillStyle=c;g.beginPath();g.ellipse(x,y,r,r,0,0,tau);g.fill();
  }
  const across=(n,fn)=>{
    for(let j=-1;j<=n+1;j++){
      g.save();g.translate(j*1024/n,0);fn(j);g.restore();
    }
  };
  if(key==='berry'){
    thread(new Path2D('M0 121H1024M0 202H1024'),cream,5);
    across(12,()=>{
      const p=new Path2D('M-22 161H22 M0 132V190 M-16 142L16 180 M16 142L-16 180 M-23 154L-16 161 -23 168 M23 154L16 161 23 168');
      thread(p,cream,6);
      thread(new Path2D('M42 142L53 161 42 180 31 161Z'),cream,5);
      dot(0,161,6,'#ffc97a');
      dot(24,188,3.6,cream);dot(-24,134,3.6,cream);
      dot(42,98,3.5,cream);
    });
  } else if(key==='mint'){
    thread(new Path2D('M0 184H1024M0 201H1024'),'#113f55',10);
    thread(new Path2D('M0 190H1024'),cream,4);
    across(16,()=>{thread(new Path2D('M-31 160Q-16 169 0 143Q16 169 31 160'),cream,5);dot(0,128,4.5,honey)});
  } else if(key==='tide'){
    thread(new Path2D('M0 194H1024M0 179H1024'),cream,5);
    across(16,()=>{
      thread(new Path2D('M0 70C-39 93 31 126 0 157 M0 70C39 93 -31 126 0 157'),'#96c8eb',6);
      thread(new Path2D('M0 92C-6 100 -4 119 10 127'),'#baddfa',6.5);
      thread(new Path2D('M30 100L30 157'),'#75a9d0',4);
      dot(30,81,4,honey);
    });
  }else{
    // Asymmetric constellation with gold thread and little pearl knots.
    for(const [x,y,r] of [[0,165,19],[79,113,11],[151,171,15],[231,140,22],[322,124,12],[378,166,17],[452,140,12],[509,98,20],[588,165,26],[657,139,10],[719,102,16],[801,175,14],[875,112,20],[960,174,16],[1024,165,19]]){
      g.save();g.translate(x,y);g.scale(r/16,r/16);g.fillStyle=honey;
      const p=new Path2D('M0 -22Q3 -3 16 0Q3 3 0 22Q-3 3 -16 0Q-3 -3 0 -22Z');g.fill(p);
      thread(p,'#ffde7f',3);dot(0,0,3.5,'#fff9de');g.restore();
      dot(x+33,149+28*Math.sin(x*1.07),3.7,cream);
      dot(x-29,88+7*Math.sin(x),3,cream);
    }
    thread(new Path2D('M389 171L452 140L509 98L588 165L657 139L719 102'),'#f6cf76',2);
  }
  const tex=new T.CanvasTexture(map);tex.anisotropy=4;
  const threadMat=new T.MeshBasicMaterial({map:tex,vertexColors:true,alphaTest:.45,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
  const detail=new T.Mesh(garment.geometry,threadMat);
  detail.renderOrder=1;garment.add(detail);
}
function make(T,id,bind) {
  if(id.startsWith('parade-'))return window.MaoCouture.headdress(T,id,bind);
  if(id.startsWith('street-')){
    const piece=window.MaoStreet.make(T,id,bind);
    return piece?.userData.lapel?wrapOnShoulders(T,piece):piece;
  }
  const neck=id.endsWith('-wrap');
  const key=id.slice(5).replace('-wrap','');
  const tailored=id.startsWith('buddy-');
  if(tailored&&!neck)return window.MaoAnimals.tailored(T,id,false);
  const palette=tailored ? window.MaoAnimals.colors[window.MaoAnimals.studio.indexOf(id.replace('-wrap',''))]:sets[key];
  if(!palette)return;
  const [tone,shadow,ivory,accent]=palette;
  const group=new T.Group();
  group.name='postcard-'+id;
  const mats=new Map(),maps=new Map();
  const vec=(x,y,z)=>new T.Vector3(x,y,z);
  function fabric(hex,knit=false,vertex=false,shade=0) {
    const tag=[hex,knit,vertex,shade].join('/');
    if(mats.has(tag))return mats.get(tag);
    if(knit&&!maps.has(knit))maps.set(knit,weave(T,knit));
    const mat=new T.MeshBasicMaterial({color:hex,vertexColors:vertex,side:T.DoubleSide,map:maps.get(knit)||null});
    if(hex===tone||hex===shadow)bind(id,mat,hex,hex===shadow ? .24:shade,neck?'neck':'head');
    mats.set(tag,mat);return mat;
  }
  function mesh(geo,mat,x=0,y=0,z=0){
    const obj=new T.Mesh(geo,mat);
    obj.position.set(x,y,z);group.add(obj);return obj;
  }
  function round(x,y,z,a,b,d,c,rot=0,tuft=0){
    const geo=new T.SphereGeometry(1,26,17),v=geo.attributes.position;
    const cols=[];
    for(let i=0;i<v.count;i++){
      const [u,w,q]=[v.getX(i),v.getY(i),v.getZ(i)];
      const f=tuft?1+tuft*Math.sin(16*u+3*w)*Math.cos(12*w-6*q):1;
      const l=Math.min(1,.88+.12*w-.07*u+.05*q+(f-1)*1.55);
      cols.push(l,l,l);
      v.setXYZ(i,u*f,w*f,q*f);
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));
    const o=mesh(geo,fabric(c,false,true),x,y,z);
    o.scale.set(a,b,d);o.rotation.z=rot;return o;
  }

  // A turned garment profile. The seams sit behind the head; the tucked
  // underside, ribbed lip and drooping crown share the same radial sections.
  function turn(rows,c,kind='',rib=0,sag=0) {
    const columns=rib?rib*4:64;
    const pos=[],indices=[],uv=[],colors=[];
    rows.forEach(([y,x,z,shift=0,t=1],j)=>{
      for(let i=0;i<=columns;i++){
        const u=i/columns,a=(u-.5)*tau, f=Math.cos(a),q=Math.sin(a);
        const ridge=rib?Math.cos(a*rib):0;
        const radius=1+(rib ? .014:0)*ridge;
        pos.push(q*x*radius+shift,y+sag*f,f*z*radius);
        const l=t*(.935+.091*f-.103*q+.095*ridge);
        colors.push(l,l,l);uv.push(u,j/(rows.length-1));
        if(i&&j){const k=j*(columns+1)+i;indices.push(k-columns-2,k-columns-1,k,k-columns-2,k,k-1)}
      }
    });
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.setIndex(indices);geo.computeVertexNormals();
    return mesh(geo,fabric(c,kind,true));
  }
  function medal(x,y,z,s,yaw=0) {
    const m=new T.Group();m.position.set(x,y,z);m.rotation.y=yaw;group.add(m);
    const core=document.createElement('canvas');core.width=core.height=256;
    const ctx=core.getContext('2d');ctx.scale(2,2);ctx.lineJoin='round';ctx.lineCap='round';

    ctx.translate(64,64);ctx.rotate(-Math.PI/2);ctx.translate(-64,-64);
    ctx.fillStyle='#ffefc4';ctx.fillRect(0,0,128,128);
    const rim='#8e5937';
    function draw(d,color,outline=0,border=rim){
      const p=new Path2D(d);if(color){ctx.fillStyle=color;ctx.fill(p)}
      if(outline){ctx.lineWidth=outline;ctx.strokeStyle=border;ctx.stroke(p)}
    }
    ctx.beginPath();ctx.arc(64,64,56,0,tau);ctx.strokeStyle='#daa351';ctx.lineWidth=4;ctx.setLineDash([5,6]);ctx.stroke();ctx.setLineDash([]);
    if(key==='tide'){
      draw('M24 38H104V91H24Z','#fffdf3',5,'#344969');
      draw('M26 89L58 61H70L102 89M26 39L64 69L102 39','#b3d6e9',4,'#344969');
      draw('M64 74C41 56 60 51 64 60C73 51 84 62 64 74Z','#dd4857',2,'#ae4033');
    }else if(key==='berry') {
      draw('M64 38C13 30 25 80 58 100Q64 104 70 100C103 80 115 30 64 38Z','#ee5860',4,'#ad3343');
      draw('M64 37Q55 22 36 25L48 38L41 47L57 45L64 53L71 45L87 47L80 38L92 25Q73 22 64 37Z','#7ec090',3,'#507f60');
      draw('M46 59V61M63 65V67M81 59V61M54 77V79M73 77V79',null,6,'#fff0ae');
    }else if(key==='mint') {
      draw('M64 41V97M43 56H85M30 67C32 82 48 92 64 97C80 92 96 82 98 67 M44 72L29 65L24 80 M84 72L99 65L104 80',null,8,'#226279');
      draw('M52 32A12 12 0 1 0 76 32 A12 12 0 1 0 52 32Z',null,7,'#226279');
    }else{
      draw('M70 24C6 30 25 124 92 93L99 79C62 96 40 46 70 24Z','#ffb940',4,'#86512e');
      draw('M86 28L91 44L108 49L91 54L86 70L80 54L64 49L80 44Z','#8475c7',2,'#49438b');
    }
    const map=new T.CanvasTexture(core);
    const obj=new T.Mesh(new T.CylinderGeometry(s,s*.97,s*.26,36,1,false),[
      fabric('#df994e'),new T.MeshBasicMaterial({map}),fabric(plain)]);
    obj.rotation.x=Math.PI/2;m.add(obj);
    const torus=new T.Mesh(new T.TorusGeometry(s*.98,s*.048,8,36),fabric('#ffce64'));
    torus.position.z=s*.14;m.add(torus);
  }
  const plain='#fff6e0';
  // The crown and the ear volume are one piece of fabric. Sweep a continuous
  // polar mesh from the turned edge to the crown, then lift the cloth over
  // two rounded triangular pockets. The UVs run through the raised seams.
  function knitCrown(slope,peak) {
    const points=[],uv=[],shades=[],tri=[];
    const steps=25,n=128;
    let prior=null;
    function loft(q) {
      const u=q*Math.PI/2;
      const r=Math.cos(u),k=Math.sin(u);
      return [.833*r,.643*r,.521+(peak-.521)*Math.pow(k,.84)];
    }
    for(let row=0;row<=steps;row++){
      const t=row/steps,[rx,rz,h]=loft(t);
      for(let j=0;j<=n;j++){
        const a=(j/n-.5)*tau;
        const f=Math.cos(a),w=Math.sin(a);
        const rib=.0075*Math.cos(a*32);
        const x=rx*w,z=rz*f;
        points.push(x*(1+rib)+slope*t*t,h+.027*f*(1-t),z*(1+rib));
        uv.push(j/n,.04+.94*t);
        const light=.914+.129*f-.089*w+.134*t+rib*9.1;
        shades.push(light,light,light);
        if(row&&j){
          const i=row*(n+1)+j;
          tri.push(i-n-2,i-n-1,i,i-n-2,i,i-1);
        }
      }
    }
    const geo=new T.BufferGeometry();
    geo.setIndex(tri);geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setAttribute('color',new T.Float32BufferAttribute(shades,3));
    const crown=mesh(geo,fabric(tone,'wool',true));
    const pos=geo.attributes.position,lights=geo.attributes.color;
    const x0=pos.array.slice(),c0=lights.array.slice();
    const ears=key==='tide'||key==='night';
    let blank;
    return {crown,base:()=>blank,shape(species,size,spacing){
      const kind=species==='grey-rabbit'?'rabbit':species==='hamster'?'mouse':species?'dog':ears?'cat':'dome';
      const sig=kind+size+'-'+spacing;
      if(prior===sig)return;
      prior=sig;
      const ridge=kind==='cat'||kind==='rabbit'||kind==='mouse';
      for(let i=0;i<pos.count;i++){
        const k=i*3,x=x0[k],y=x0[k+1],z=x0[k+2];
        const ax=Math.abs(x);
        const center=kind==='rabbit'?.333:kind==='mouse'?.546:Math.min(.639,Math.max(.502,spacing*.576));
        const spread=kind==='rabbit'?.209:kind==='mouse'?.249:ax>center?.844-center:.37;
        const dx=(ax-center)/spread,dz=z/(kind==='rabbit'?.196:.247);
        const s=Math.sqrt(dx*dx+dz*dz+.014);
        const ramp=Math.max(0,(1.118-s)*1.019);
        const pocket=kind==='cat'?ramp**.795:Math.sqrt(Math.max(0,1-s*s));
        const raise=ridge?pocket*(kind==='rabbit'?.91:kind==='mouse'?.24:.254*size):0;
        const taper=(kind==='rabbit'?.074:kind==='cat'?.078:0)*Math.sign(x);
        pos.setXYZ(i,x+taper*raise,y+raise,z);
        const l=ridge?Math.max(.6,1+raise*.116-.16*dx*pocket*Math.sign(x)+.197*dz*pocket):1;
        lights.setXYZ(i,c0[k]*l,c0[k+1]*l,c0[k+2]*l);
      }
      blank=pos.array.slice();
      pos.needsUpdate=lights.needsUpdate=true;geo.computeBoundingSphere();
    }};
  }
  function embroideryLabel(center,arc,low,high,paint) {
    // The patch is stitched onto the *cylinder*. Its sides follow the rolled
    // edge even on profile views, so the cloth never hovers over a flat badge.
    const g=document.createElement('canvas');g.width=512;g.height=256;
    const ctx=g.getContext('2d');ctx.lineCap=ctx.lineJoin='round';
    function mark(d,c,b,w){
      const p=new Path2D(d);
      if(b){ctx.strokeStyle=b;ctx.lineWidth=w;ctx.stroke(p)}
      if(c){ctx.fillStyle=c;ctx.fill(p)}
    }
    paint(ctx,mark);
    const tex=new T.CanvasTexture(g);tex.anisotropy=4;
    const material=new T.MeshBasicMaterial({map:tex,alphaTest:.3,side:T.DoubleSide,vertexColors:true});
    const pos=[],uv=[],idx=[],col=[];
    const n=arc>1?128:32;
    for(let j=0;j<=6;j++)for(let i=0;i<=n;i++){
      const t=i/n,v=j/6,a=center+(t-.5)*arc;
      const y=low+(high-low)*v,offset=y-.486;
      const d=(arc>1?.986:1.004)-.072*offset-.86*offset*offset;
      const l=.97-.089*Math.sin(a)+.047*v;
      pos.push(Math.sin(a)*.971*d,y+.046*Math.cos(a),Math.cos(a)*.798*d);
      uv.push(t,v);col.push(l,l,l);
      if(i&&j){const k=j*(n+1)+i;idx.push(k-n-2,k-n-1,k,k-n-2,k,k-1)}
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.setIndex(idx);
    mesh(geo,material);
  }
  if(!neck) {
    const folded=key==='night',mint=key==='mint',berry=key==='berry';
    const height=folded?.99:mint?.967:berry?1.039:.946;
    const knit=knitCrown(folded?-.056:0,height);
    const yarn=knit.crown;
    // The cuff follows a lower path over the temples and the nape.
    if(berry){
      const puff=round(-.026,1.135,-.046,.188,.183,.19,plain,0,.094);
      group.userData.puff=puff;
    }
    // Brim profile with hidden return, embossed ribs, a cast seam under the
    // fold and a curved forehead. The rear drops down behind the ears.
    const l=mint?.031:berry?.01:0;
    turn([[.323+l,.648,.535,0,.46],[.305+l,.843,.685,0,.64],[.315+l,.904,.744,0,.8],
      [.339+l,.925,.761,0,.94],[.397+l,.933,.766,0,1.07],[.491,.924,.758,0,1.16],
      [.568,.909,.741,0,1.21],[.599,.899,.725,0,1.24],[.621,.88,.709,0,1.22],
      [.638,.861,.689,0,1.1],[.639,.809,.623,0,.9],[.616,.737,.568,0,.77]],
      mint?ivory:tone,'fold',32,.046);
    const band=(y,size,color)=>{
      const x=.956-(y-.36)*.15;
      turn([[y,x,.82*x,0,.81],[y+.005,x+.002,.82*x+.003,0,1.06],
        [y+size,x-size*.138,.82*(x-size*.138),0,1.03]],color,'',32,.046);
    };
    if(key==='tide'){
      // Blue workwear cuff, folded orange seam tab and a two-tone mail insignia.
      embroideryLabel(-.46,.49,.331,.596,(g,mark)=>{
        g.fillStyle='#e8d9b5';g.beginPath();g.roundRect(5,4,502,248,21);g.fill();
        g.strokeStyle='#996849';g.lineWidth=7;g.setLineDash([13,11]);g.beginPath();g.roundRect(19,16,474,224,14);g.stroke();g.setLineDash([]);
        g.translate(13,-1);mark('M74 54H415L378 203H40Z','#fff7de','#1d3350',15);
        mark('M46 201L190 105H278L378 200 M74 54L215 161 411 54','#a1cee5','#1b3555',14);
        mark('M221 172C96 95 220 91 228 118C282 69 333 140 221 172Z','#eb582e','#963321',8);
      });
      embroideryLabel(1.17,.17,.31,.568,(g,mark)=>{
        g.fillStyle='#fc752d';g.fillRect(0,0,512,256);
        mark('M82 112H430M82 134H430',null,plain,9);
        g.fillStyle='#fff5da';g.fillRect(194,31,124,62);
      });
      band(.563,.023,'#8fb9cf');
    }else if(mint) {
      // Two offset rows of a checkerboard jacquard, with a chenille bolt.
      embroideryLabel(0,6.282,.399,.554,(g)=>{
        g.fillStyle='#186b5d';for(let j=0;j<2;j++)for(let i=j;i<64;i+=2)g.fillRect(i*8,j*128,8,128);
      });
      embroideryLabel(.018,.411,.326,.607,(g,mark)=>{
        mark('M262 18L442 18 304 105 406 105 126 240 208 137 89 137Z','#f9b82e','#143c36',32);
        mark('M262 18L442 18 304 105 406 105 126 240 208 137 89 137Z',null,'#fff2c4',8);
      });
      band(.563,.028,shadow);
    }else if(folded){
      embroidery(T,yarn,key);
      embroideryLabel(.022,.946,.336,.596,(g,mark)=>{
        // Swept comet and bicolour shooting star in satin stitch.
        mark('M20 188Q143 90 323 86L362 96Q144 119 20 188Z','#d2b9ff');
        mark('M22 221Q165 139 361 125Q146 169 22 221Z','#f294bf');
        mark('M391 18L406 87 490 90 412 136 403 218 344 167 242 206 299 128 254 70 351 80Z','#ceb5ff','#fff4d9',13);
        mark('M381 76L388 113 425 114 388 135 383 169 355 149 308 168 334 126 319 102 360 107Z','#493565');
        mark('M167 39L178 72 211 81 174 92 161 124 153 93 118 88 152 77Z','#fff7da');
      });
    }else{
      band(.371,.024,ivory);band(.411,.039,ivory);band(.556,.023,ivory);
      embroideryLabel(0,.449,.321,.633,(g,mark)=>{
        const m='M58 28H180L255 122 335 28H456V66H425V188H456V228H304V188H328V115L256 191 184 115V188H208V228H56V188H85V66H58Z';
        g.lineJoin='miter';mark(m,plain,'#59132b',27);mark(m,plain,'#ffb577',9);
        g.strokeStyle='#dec4a0';g.lineWidth=4;g.setLineDash([5,9]);g.stroke(new Path2D(m));
      });
    }
    group.position.y=.062;
    group.rotation.z=folded?-.014:mint?.014:-.011;
    // Warp every layer, including trim and embroidery, through the same
    // cap block. Preserve the crown height above the shaped ear pockets.
    const forms = group.children.filter(o=>o!==yarn&&o!==group.userData.puff)
      .map(o=>[o.geometry,o.geometry.attributes.position.array.slice()]);
    group.userData.fitHead=(species,size,spacing,longHair)=>{
      knit.shape(species,size,spacing);
      const ease=longHair?.022:0;
      const key=species+'_'+size+'_'+spacing+'_'+ease;
      if(group.userData.block===key)return;
      group.userData.block=key;
      for(const [geo,ref] of [...forms,[yarn.geometry,knit.base()]]){
        const p=geo.attributes.position;
        for(let i=0;i<p.count;i++){
          const j=3*i,x=ref[j],y=ref[j+1],z=ref[j+2];
          const r=Math.hypot(x*.82,z)||.001,cos=z/r;
          const side=Math.max(0,1-cos*cos),nape=Math.max(0,-cos);
          const roll=Math.min(1,Math.max(0,(.965-y)/.56));
          const low=Math.max(0,.389-y);
          const draw=roll*(.122*side+.119*nape*nape+(mint?.019:0));
          const wind=roll*(1-.26*nape);
          const width=1+wind*(ease-.061-.203*low);
          const depth=1+wind*(ease-.073+.028*nape-.211*low);
          p.setXYZ(i,x*width,y-draw,z*depth);
        }
        p.needsUpdate=true;geo.computeBoundingSphere();
      }
    };
  } else {
    // A fitted garment is a set of samples on the *current loft* of the
    // torso. Sampling after shapeBack() keeps the cloth, trim and buttons
    // together when the back arches or the standing pose changes to a walk.
    const cape=key==='night',sailor=key==='mint',check=key==='tide';
    const panels=[],studs=[];
    const inset=(a)=>Math.pow(Math.max(0,Math.cos(a)),3);
    const height=(a,h)=>1.683+.016*Math.cos(a-1.3)+h-(sailor ? .124:cape ? .154:.087)*inset(a);
    function panel(n,rows,c,texture=false,range=[-Math.PI,Math.PI]){
      const pos=[],cols=[],uv=[],idx=[],samples=[];
      for(let j=0;j<rows.length;j++)for(let i=0;i<=n;i++){
        const u=i/n,a=range[0]+u*(range[1]-range[0]);
        const [h,d,l=1,angle=a,v=j/(rows.length-1)]=typeof rows[j]==='function'?rows[j](a,u):rows[j];
        const light=l*(.91+.089*Math.cos(angle+.59)-.029*Math.sin(angle*2)-.032*Math.cos(angle*27));
        cols.push(light,light,light);uv.push(u,v);pos.push(0,0,0);
        samples.push([angle,height(angle,h),d]);
        if(i&&j){const k=j*(n+1)+i;idx.push(k-n-2,k-n-1,k,k-n-2,k,k-1)}
      }
      const geo=new T.BufferGeometry();
      geo.setIndex(idx);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));
      const obj=mesh(geo,fabric(c,texture,true));
      obj.frustumCulled=false;
      panels.push({samples,points:geo.attributes.position});
    }
    // Rounded wrap with a tucked inner lip, piping and a stitched seam.
    const rib=Array.from({length:9},(_,i)=>a=>[i*.023-.09,.119+.014*Math.cos(a*31)+.012*Math.sin(i/8*Math.PI),.914+.098*i/8,a,(i+1)/10]);
    panel(124,[[-.151,-.05,.52],[-.158,.055,.63],[-.146,.093,.77],[-.119,.112,.9],
      ...rib,[.118,.112,1.02],[.144,.088,1.14],[.148,.033,1.02],[.113,-.06,.69]],tone,'fold');
    const piping=(y,d,c,h=.023)=>panel(104,[[y,d,.77],[y+h*.35,d+.009,.97],[y+h*.79,d+.009,1.14],[y+h,d,.95]],c);
    piping(-.139,.112,check?accent:ivory);
    if(tailored){
      piping(.087,.139,ivory,.026);piping(-.066,.148,shadow,.056);
      if(id==='buddy-pilot-wrap')piping(.011,.152,accent,.034);
    }else if(check){
      piping(.054,.147,'#8cacbe',.036);
      piping(-.078,.148,'#8cacbe',.037);
      for(const c of [ivory,accent]){
        const rows=[-.13,-.044,.04,.104].map(y=>(a)=>{
          const t=a*18/tau;
          const thin=c===ivory ? .036:.111;
          return [y,.151,1,(Math.floor(t)+(c===ivory ? .18:.59)+(t-Math.floor(t))*thin)*tau/18];
        });
        // Independent strips, batched into a single mesh below.
        for(let i=-9;i<9;i++)panel(1,rows,c,false,[i*tau/18,(i+.999)*tau/18]);
      }
    }else if(sailor){
      piping(.02,.148,ivory,.055);piping(.089,.13,shadow,.023);
      for(const side of [-1,1]){
        const curve=a=>-.263+.32*Math.abs(Math.sin(a));
        panel(64,[-.055,-.03,.01,.042,.054].map((v,i)=>a=>[curve(a)+v,[.09,.159,.18,.168,.09][i],[.57,.89,1.1,1.1,.84][i]]),plain,'wool',side===1?[0,1.7]:[-1.7,0]);
        for(let i=0;i<7;i++){
          const a=side*(.153+i*.213);
          panel(4,[a=>[curve(a)-.045,.162],a=>[curve(a),.187,1.07],a=>[curve(a)+.044,.17]],accent,false,[a-.02,a+.02]);
        }
      }
    }else if(cape){
      const hem=a=>-.408+.081*Math.cos(2*a)+.015*Math.cos(16*a);
      panel(128,[a=>[hem(a),-.025,.68],a=>[hem(a)-.014,.137,.83],a=>[hem(a)+.03,.164],
        a=>[(hem(a)-.02)*.58,.147+.023*Math.cos(16*a)],a=>[-.08,.096]],shadow,'wool');
      panel(128,[a=>[hem(a)+.004,.163,.88],a=>[hem(a)+.026,.172,1.16]],accent);
      for(let i=0;i<16;i++){
        const a=i*tau/16;
        studs.push({object:round(0,0,0,.028,.043,.028,ivory),a,h:hem(a)+.094,d:.178});
      }
    }else{
      piping(-.044,.151,shadow,.079);piping(.071,.139,ivory,.031);
      // The tail follows the right chest. Its knitted end cannot hang free
      // through the back, even if the creature turns abruptly.
      const tail=(t,a,v)=>[-.077-.494*t,.167+.022*Math.cos(t*5)+v,.94+.07*Math.cos(a*5),.247+.18*t+a*(.119+t*.047),1-t];
      panel(18,Array.from({length:17},(_,i)=>a=>tail(i/16,a,.017*(1-a*a))),tone,'fold',[-1,1]);
      for(const row of [.72,.86])panel(16,[a=>tail(row,a,.02),a=>tail(row+.061,a,.024)],ivory,false,[-1,1]);
      for(let i=-2;i<=2;i++)studs.push({object:round(0,0,0,.029,.06,.026,ivory),a:.43+i*.065,h:-.607,d:.179});
    }
    const claspAngle=check?-.254:!cape&&!sailor ? .257:0;
    if(tailored)group.add(window.MaoAnimals.tailored(T,id,true));
    else medal(0,0,0,cape ? .154:sailor ? .144:.121);
    studs.push({object:group.children.at(-1),a:tailored?0:claspAngle,h:sailor?-.23:cape?-.109:check?-.019:-.07,d:sailor ? .20:.192,align:true});

    // Combine trim patches by material. Rendering a tartan costs one draw
    // per thread colour, not one draw per check.
    const combined=[];
    const merge=new Map();
    for(const obj of [...group.children]){
      const p=panels.find(p=>p.points===obj.geometry?.attributes.position);
      if(!p)continue;
      if(!merge.has(obj.material))merge.set(obj.material,[]);
      merge.get(obj.material).push({obj,p});
    }
    for(const [mat,batch] of merge){
      if(batch.length===1){combined.push(batch[0].p);continue}
      const geo=new T.BufferGeometry(),uv=[],indices=[],colors=[],samples=[];
      for(const {obj,p} of batch) {
        for(const i of obj.geometry.index.array)indices.push(i+samples.length);
        samples.push(...p.samples);
        uv.push(...obj.geometry.attributes.uv.array);colors.push(...obj.geometry.attributes.color.array);
        group.remove(obj);obj.geometry.dispose();
      }
      geo.setIndex(indices);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      geo.setAttribute('position',new T.BufferAttribute(new Float32Array(samples.length*3),3));
      mesh(geo,mat).frustumCulled=false;combined.push({points:geo.attributes.position,samples});
    }
    for(const stud of studs)stud.h=height(stud.a,stud.h);
    wrapOnShoulders(T,group,combined,studs);
  }
  return group;
}

function wrapOnShoulders(T,group,panels=[],studs=[]) {
  const vec=()=>new T.Vector3();
  const u=vec(),v=vec(),p=vec(),q=vec(),top=vec(),across=vec(),normal=vec(),matrix=new T.Matrix4();
  let signature;
  group.userData.fitSweater=(geo,cols,rows,seat,seatH,bodyH,bodyIndex,fur,walk,arch,pet)=>{
    const current=[bodyIndex,fur,walk,arch,pet].join(':');
    const short=pet==='hamster',lap=short?.177:pet==='grey-rabbit'?.046:0;
    if(current===signature)return;
    signature=current;
    const positions=geo.attributes.position;
    function onRing(r,a,f,out) {
      const k=r*(cols+1)+a;
      out.fromBufferAttribute(positions,k);
      return out.lerp(q.fromBufferAttribute(positions,k+1),f);
    }
    function sample(angle,h,d,out) {
      // Positive angles run towards viewer right. Front is one quarter
      // of the way around the body's UV ring; its centre is not at Z=0.
      const t=((1.25-angle/tau)%1+1)%1*cols;
      const i=Math.floor(t),f=t-i;
      const y=Math.min(bodyH-.02,h-lap*(1-walk)+walk*(.018+.221*Math.cos(angle)+.266*(1.68-h)));
      const r=y<seatH?seat*Math.acos(1-Math.max(0,y)/seatH)*2/Math.PI:seat+(rows-seat)*(y-seatH)/(bodyH-seatH);
      const j=Math.floor(r);
      onRing(j,i,f,out).lerp(onRing(j+1,i,f,v),r-j);
      onRing(j,i+cols/2>=cols?i-cols/2:i+cols/2,f,u);
      onRing(j+1,i+cols/2>=cols?i-cols/2:i+cols/2,f,v);
      normal.copy(out).sub(u.lerp(v,r-j)).normalize();
      return out.addScaledVector(normal,d*(1-.133*walk)+fur*(1+.35*walk));
    }
    if(group.userData.lapel)group.userData.lapel(sample,pet,walk);
    for(const {points,samples} of panels){
      for(let i=0;i<samples.length;i++){
        const [a,h,d]=samples[i];sample(a,h,d,p);points.setXYZ(i,p.x,p.y,p.z);
      }
      points.needsUpdate=true;
    }
    for(const {object,a,h,d,align} of studs){
      const level=h;
      sample(a,level,d,object.position);
      if(!align)continue;
      sample(a+.012,level,d,p);across.subVectors(p,object.position).normalize();
      sample(a,level+.01,d,p);top.subVectors(p,object.position).normalize();
      normal.crossVectors(across,top).normalize();top.crossVectors(normal,across).normalize();
      object.quaternion.setFromRotationMatrix(matrix.makeBasis(across,top,normal));
    }
  };
  return group;
}
const street=window.MaoStreet;
const keys=[...Object.keys(sets).map(k=>'knit-'+k),...(window.MaoAnimals?.studio||[])];
window.MaoKnitwear={make,wrapOnShoulders,keys:keys.concat(street?.heads||[],window.MaoCouture?.hats||[]),
  scarves:keys.map(k=>k+'-wrap').concat(street?.necks||[])};
})();
