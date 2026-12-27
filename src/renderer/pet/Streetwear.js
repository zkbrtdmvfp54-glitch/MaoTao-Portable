/* Small stage. Metallic highlights are painted into a normal lookup so
 * even the integrated-GPU renderer gets a travelling reflection without
 * lights, environment probes or a postprocess pass. */
(function(global){
'use strict';
const heads=['street-ace','street-loop','street-mix'];
const necks=['street-id','street-gold','street-orbit','street-ice','street-tape','street-tag'];
const tails=['tip-band','tip-star','tip-bow','tip-ring','tip-bell','tip-pop'];
const tau=Math.PI*2, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const tint={
  opal:['#8b77a7','#fffaf4','#ebddff','#e1d6f6','#beadce','#cdb6d8','#fff4e5','#cbbde0','#957fab'],
  gold:['#974404','#fff7b3','#e59a23','#ffe969','#aa490e','#fbc74d','#fffdd6','#ffdd72','#b3641d'],
  silver:['#42415b','#faf8ff','#a5b7d6','#e4f6ff','#525974','#a9b6cd','#ffffff','#eefaff','#787898'],
  rose:['#872c4d','#ffdada','#f98499','#ffc5b0','#a9396e','#f881a2','#fff6f1','#ffb89b','#a34564']
};
function reflection(T,name){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
  const c=canvas.getContext('2d'),g=c.createLinearGradient(47,0,80,128);
  [.021,.167,.338,.505,.558,.607,.72,.815,.98].forEach((t,i)=>g.addColorStop(t,tint[name][i]));
  c.fillStyle=g;c.fillRect(0,0,128,128);
  const spot=(x,y,w,h,s)=>{
    c.save();c.translate(x,y);c.rotate(-.55);c.scale(w,h);
    const p=c.createRadialGradient(0,0,.08,0,0,1);
    p.addColorStop(0,'#ffffff');p.addColorStop(.22,'#ffffffdf');p.addColorStop(1,'#ffffff00');
    c.fillStyle=p;c.globalAlpha=s;c.fillRect(-1,-1,2,2);c.restore();
  };
  spot(39,42,45,16,1);spot(116,79,29,15,.7);spot(64,53,14,6,.95);
  const map=new T.CanvasTexture(canvas);map.encoding=T.sRGBEncoding;
  return new T.MeshMatcapMaterial({matcap:map,side:T.DoubleSide});
}
function studio(T,id,bind,slot) {
  const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const group=(parent,x=0,y=0,z=0)=>{
    const g=new T.Group();g.position.set(x,y,z);if(parent)parent.add(g);return g;
  };
  const surface=new Map(),root=group();root.name=id;
  function mat(color,dye=false){
    if(typeof color!=='string')return color;
    const key=color+(dye?'*':'');
    if(!surface.has(key)){
      const m=tint[color]?reflection(T,color):new T.MeshBasicMaterial({color,side:T.DoubleSide});
      if(dye&&bind)bind(id,m,color,0,slot);
      surface.set(key,m);
    }
    return surface.get(key);
  }
  function mesh(g,geo,c,x=0,y=0,z=0) {
    const o=new T.Mesh(geo,mat(c));o.position.set(x,y,z);g.add(o);return o;
  }
  const orb=(g,c,x,y,z,w,h=w,d=w,rot=0)=>{
    const o=mesh(g,new T.SphereGeometry(1,20,14),c,x,y,z);o.scale.set(w,h,d);o.rotation.z=rot;return o;
  };
  function tube(g,color,pts,r,steps=16,closed=false){
    const path=new T.CatmullRomCurve3(pts.map(p=>v(...p)),closed,'centripetal');
    return mesh(g,new T.TubeGeometry(path,steps,r,7,closed),color);
  }
  function loop(g,c,x,y,z,r,t,aspect=1) {
    const o=mesh(g,new T.TorusGeometry(r,t,8,36),c,x,y,z);
    o.scale.y=aspect;return o;
  }
  function cut(g,c,x,y,z,path,d=.025,b=.006){
    return mesh(g,new T.ExtrudeGeometry(path,{steps:1,depth:d,bevelEnabled:b>0,
      bevelSegments:3,bevelSize:b,bevelThickness:b,curveSegments:8}),c,x,y,z);
  }
  function slab(g,c,x,y,z,width,height,r=.02,d=.024,b=.005){
    const s=new T.Shape(),w=width/2,h=height/2;
    r=Math.min(r,w,h);
    s.moveTo(-w+r,h);s.lineTo(w-r,h);s.quadraticCurveTo(w,h,w,h-r);
    s.lineTo(w,-h+r);s.quadraticCurveTo(w,-h,w-r,-h);s.lineTo(-w+r,-h);
    s.quadraticCurveTo(-w,-h,-w,-h+r);s.lineTo(-w,h-r);s.quadraticCurveTo(-w,h,-w+r,h);
    return cut(g,c,x,y,z,s,d,b);
  }
  function star(g,c,x,y,z,r,n=5){
    const s=new T.Shape(),points=[];
    for(let i=0;i<n*2;i++){
      const a=tau*i/(2*n),t=i%2?(n===4?.35:.545):1;
      points.push([r*Math.sin(a)*t,r*Math.cos(a)*t]);
    }
    for(let i=0;i<points.length;i++){
      const a=points[i],p=points[(i+2*n-1)%(2*n)],q=points[(i+1)%(2*n)];
      const b=(i%2?.28:.133);
      s[i?'lineTo':'moveTo'](a[0]+b*(p[0]-a[0]),a[1]+b*(p[1]-a[1]));
      s.quadraticCurveTo(...a,a[0]+b*(q[0]-a[0]),a[1]+b*(q[1]-a[1]));
    }
    s.closePath();return cut(g,c,x,y,z,s,r*.141,r*.065);
  }
  function heart(g,c,x,y,z,r) {
    const s=new T.Shape();
    s.moveTo(0,r*.45);
    for(const sign of [1,-1]){
      if(sign===1){
        s.bezierCurveTo(r*.42,r*1.12,r*1.13,r*.62,r*.77,-r*.032);
        s.bezierCurveTo(r*.61,-r*.35,r*.19,-r*.68,0,-r*.81);
      }else{
        s.bezierCurveTo(-r*.19,-r*.68,-r*.61,-r*.35,-r*.77,-r*.032);
        s.bezierCurveTo(-r*1.13,r*.62,-r*.42,r*1.12,0,r*.45);
      }
    }
    return cut(g,c,x,y,z,s,r*.13,r*.07);
  }
  function gem(g,c,x,y,z,r){
    const o=mesh(g,new T.OctahedronGeometry(r,0),c,x,y,z);o.scale.z=.54;o.rotation.z=.18;
    const h=mesh(g,new T.CircleGeometry(r*.355,5),'#fff',x-r*.21,y+r*.21,z+r*.466);h.scale.y=.65;
    return o;
  }
  return {T,v,root,group,mat,mesh,orb,tube,cut,loop,slab,star,heart,gem};
}

// Link centres are distributed by arc length on the actual deformed
// shoulder, not by angle on a circle. This also fits the crouching poses.
function necklace(T,id,bind){
  const k=studio(T,id,bind,'neck');
  const {v,root,mat,group,loop,orb,mesh,tube,slab,star,heart,gem}=k;
  const champion=id==='street-gold', tag=id==='street-tag', tape=id==='street-tape',
    ice=id==='street-ice', pass=id==='street-id', orbit=id==='street-orbit';
  const metal=champion||tag?'gold':'silver';
  const rows=[], charms=[];
  function strand(kind,num,color,offset,sag,depth,size) {
    const links=kind==='curb',beaded=kind==='pearl',strap=kind==='belt';
    const geom=links?new T.TorusGeometry(.69,.31,8,16):beaded?
      new T.SphereGeometry(1,10,7):new T.BoxGeometry(1,1,1);
    const o=new T.InstancedMesh(geom,mat(color),num);
    o.frustumCulled=false;root.add(o);
    const count=num*3;
    const points=Array.from({length:count+1},()=>v());
    const lengths=new Float32Array(count+1);
    const center=v(),x=v(),y=v(),z=v(),up=v(0,1,0),scale=v();
    const basis=new T.Matrix4(),piece=new T.Matrix4(),rot=new T.Matrix4();
    rows.push((sample,lift)=>{
      let length=0;
      for(let i=0;i<=count;i++){
        const a=tau*i/count,c=Math.cos(a);
        const drop=sag*Math.pow(Math.max(0,c),2.23);
        sample(a,1.652+offset+lift-drop,depth,points[i]);
        if(i)length+=points[i].distanceTo(points[i-1]);
        lengths[i]=length;
      }
      let j=0;
      const spacing=length/num;
      for(let i=0;i<num;i++){
        const u=spacing*i;
        while(j<count-1&&lengths[j+1]<u)j++;
        const w=clamp((u-lengths[j])/Math.max(1e-6,lengths[j+1]-lengths[j]),0,1);
        center.lerpVectors(points[j],points[j+1],w);
        x.subVectors(points[(j+2)%count],points[(j+count-1)%count]).normalize();
        z.crossVectors(x,up).normalize();y.crossVectors(z,x).normalize();
        basis.makeBasis(x,y,z);
        if(links){
          // Flattened curb link. Adjacent links are tilted opposite ways.
          rot.makeRotationX(i%2?-.64:.65);
          basis.multiply(rot);
          scale.set(.973*spacing,size,size*.897);
        } else if(strap) {
          scale.set(spacing*1.064,size,.047);
        } else {
          scale.setScalar(size*(1+.025*Math.cos(i*2.419)));
        }
        piece.copy(basis).scale(scale).setPosition(center);
        o.setMatrixAt(i,piece);
      }
      o.instanceMatrix.needsUpdate=true;
    });
  }
  function hang(angle,h,d,scale=1){
    const hook=group(root),g=group(hook);
    charms.push({hook,g,angle,h,d,scale});return g;
  }
  function clasp(g,c,r=.05){
    const l=loop(g,c,0,-r*.43,0,r,.016,.98);
    l.rotation.y=.5;
  }
  if(champion){
    strand('curb',28,'gold',.005,.241,.097,.109);
    strand('pearl',64,'gold',.085,.127,.074,.034);
    const g=hang(0,1.42,.156);
    clasp(g,'gold',.071);
    const m=group(g,0,-.25,.012);
    orb(m,'gold',0,0,0,.228,.228,.046);
    loop(m,'gold',0,0,.028,.195,.027);
    orb(m,'#45221c',0,0,.047,.166,.166,.012);
    orb(m,mat('#383043',true),0,0,.051,.153,.153,.012);
    const mark=new T.Shape();
    mark.moveTo(-.108,.046);mark.lineTo(-.05,.008);mark.lineTo(0,.093);
    mark.lineTo(.05,.008);mark.lineTo(.108,.046);mark.lineTo(.081,-.059);
    mark.lineTo(-.081,-.059);mark.closePath();
    k.cut(m,'gold',0,.006,.062,mark,.017,.011);
    slab(m,'gold',0,-.09,.064,.155,.022,.011,.007,.001);
    gem(m,'#e84b4c',0,0,.09,.031);
    star(m,'#ffffdf',-.152,.133,.056,.056,4);
  }else if(pass){
    strand('pearl',56,'silver',.008,.171,.069,.045);
    for(const sign of [1,-1]){
      const g=hang(sign*.099,1.495,sign===1?.121:.178,.98);
      g.rotation.z=sign*.299;
      clasp(g,'silver');
      const offset=sign>0?-.208:-.246;
      slab(g,'#393347',0,offset,0,.225,.397,.075,.033,.01);
      slab(g,'silver',0,offset,.035,.194,.363,.059,.018,.007);
      slab(g,sign<0?'#cfd8ee':'#f4ebd9',0,offset,.055,.169,.33,.046,.004,.002);
      orb(g,'#464059',0,offset+.134,.06,.02,.02,.01);
      if(sign<0){
        const c=mat('#252a45',true);
        orb(g,c,0,offset-.044,.059,.054,.046,.012);
        for(const x of [-1,0,1])orb(g,c,.059*x,offset+.03-.02*x*x,.059,.021,.031,.012,-x*.316);
        for(let i=0;i<7;i++)slab(g,'#675d73',.02*(i-3),offset-.125,.058,.009,.028,.003,.004,.001);
      }else{
        star(g,'#303445',.006,offset+.018,.058,.076);
        for(let i=0;i<3;i++)slab(g,'#5f5e77',0,offset-.073-.029*i,.058,.124-.011*i,.012,.003,.004,.001);
      }
    }
  }else if(orbit){
    strand('belt',88,mat('#282437',true),.023,.064,.053,.146);
    strand('pearl',74,'silver',-.004,.199,.091,.031);
    for(let i=-3;i<=3;i++) {
      if(i===0)continue;
      const a=i*.295;
      const pin=hang(a,1.675-.064*Math.cos(a)**2,.089);
      orb(pin,'silver',0,0,0,.035,.035,.019);
    }
    const g=hang(0,1.589,.152);
    orb(g,'silver',0,-.11,0,.176,.176,.109);
    orb(g,mat('#6044af',true),0,-.11,.04,.152,.152,.099);
    const ring=loop(g,'silver',0,-.115,.084,.288,.024,.361);
    ring.rotation.z=.344;ring.rotation.x=.881;
    star(g,'#fff8d3',-.017,-.109,.143,.124,4);
    star(g,'silver',.207,.054,.093,.055,4);
  }else if(ice){
    strand('pearl',37,'opal',.02,.147,.093,.069);
    strand('pearl',63,'silver',.079,.093,.078,.036);
    const g=hang(0,1.553,.149);
    clasp(g,'silver',.057);
    loop(g,'rose',0,-.104,.018,.049,.017,.812).rotation.y=-.41;
    heart(g,'silver',0,-.246,.013,.218);
    heart(g,mat('#ef4b98',true),0,-.246,.061,.179);
    heart(g,'#ff8eb9',0,-.242,.097,.138);
    star(g,'#fff',-.062,-.21,.133,.061,4);
    for(const s of [-1,1]){
      const a=hang(s*.618,1.574,.167);
      star(a,'silver',0,-.061,0,.109,4);
      gem(a,'#ff96ca',0,-.061,.021,.042);
    }
  }else if(tape){
    strand('curb',40,'silver',.01,.149,.083,.067);
    const g=hang(0,1.512,.159);clasp(g,'silver');
    const m=group(g,0,-.204,.022);m.rotation.z=-.133;
    slab(m,'#292039',0,0,0,.535,.326,.05,.055,.015);
    slab(m,mat('#865ecc',true),0,0,.058,.502,.288,.033,.023);
    slab(m,'#f6d9ff',0,.026,.086,.415,.154,.032,.012);
    slab(m,'#fb5677',0,.074,.101,.375,.02,.009,.012);
    slab(m,'#352749',0,.006,.101,.276,.062,.019,.013);
    for(const s of [-1,1]){
      loop(m,'silver',s*.098,.006,.115,.039,.011);
      orb(m,'#e2fff9',s*.098,.006,.121,.018,.018,.008);
    }
    slab(m,'#62f8ee',0,-.1,.086,.28,.047,.015,.008);
    star(m,'#ffdf56',.233,.13,.093,.092,4);
  }else{
    strand('curb',34,'gold',.04,.152,.081,.081);
    const g=hang(0,1.556,.14);
    clasp(g,'gold',.062);
    const m=group(g,0,-.226,.035);m.rotation.z=.103;
    const s=new T.Shape();
    const pts=[[-.28,-.11],[-.21,.111],[-.103,.111],[-.082,.023],[.001,.114],[.26,.114],[.232,.044],[.178,.044],[.13,-.112],[.033,-.112],[.086,.044],[.021,.044],[-.022,-.111],[-.108,-.111],[-.082,-.054],[-.132,-.082],[-.148,-.021],[-.18,-.111]];
    pts.forEach((p,i)=>s[i?'lineTo':'moveTo'](...p));s.closePath();
    k.cut(m,'#382638',0,0,0,s,.032,.039);
    k.cut(m,'gold',0,.004,.043,s,.015,.021);
    k.cut(m,mat('#19b5b6',true),0,.01,.081,s,.01,.006);
    tube(m,'#fafc99',[[-.27,-.182,.054],[0,-.152,.063],[.25,-.13,.06]],.013);
    star(m,'gold',.246,-.045,.081,.085,4);
    star(m,'#fff5cf',-.23,.104,.081,.072,4);
  }
  const near=v(),above=v(),x=v(),y=v(),z=v(),basis=new T.Matrix4();
  root.userData.lapel=(sample,pet,walk)=>{
    const small=pet==='hamster',compact=small||pet==='pug'||pet==='dachshund';
    const lift=(small?.055:compact?.04:0)+walk*.112;
    for(const update of rows)update(sample,lift);
    for(const {hook,g,angle,h,d,scale} of charms){
      sample(angle,h+lift,d,hook.position);
      sample(angle+.021,h+lift,d,near);sample(angle,h+lift+.019,d,above);
      x.subVectors(near,hook.position).normalize();y.subVectors(above,hook.position).normalize();
      z.crossVectors(x,y).normalize();y.crossVectors(z,x).normalize();
      hook.quaternion.setFromRotationMatrix(basis.makeBasis(x,y,z));
      // The torso pitches towards the ground on all fours. Let the pendant
      // hang below the throat instead of following the sternum under a paw.
      g.scale.setScalar(scale*(small?.741:compact?.884:1)*(1-walk*.261));
      g.rotation.set(-.114-1.35*walk,angle*.33*walk,0);
    }
  };
  return root;
}

function tailPiece(T,id) {
  const {root,group,mesh,slab,orb,tube,loop,mat,star,gem,v,cut}=studio(T,id);
  const cuff=group(root),charm=group(root),swing=group(charm);
  const cherry=id==='tip-bow',pop=id==='tip-pop',blue=id==='tip-ring',bell=id==='tip-bell';
  const metal=blue||pop?'silver':cherry?'rose':'gold';
  const ring=(x,t,color)=>{
    const o=loop(cuff,color,x,0,0,1,t);
    o.rotation.y=Math.PI*.5;return o;
  };
  const lacquer=blue?'#3880c9':cherry?'#c0264b':pop?'#5627a7':bell?'#d33953':'#c36a13';
  const channel=mesh(cuff,new T.CylinderGeometry(1.013,1.013,.592,40,1,true),lacquer);
  channel.rotation.z=Math.PI*.5;
  ring(-.286,.121,metal);ring(.286,.121,metal);ring(0,.18,cherry?'#ff6580':metal);
  if(id==='tip-band'){
    for(const s of [-1,1]) {
      const h=orb(swing,'gold',s*.038,s*.044,0,.101,.045,.043,-.48);
      orb(swing,'#fff6b9',s*.035-.014,s*.044+.019,.04,.042,.009,.007,-.48);
    }
    star(swing,'#fffadd',-.103,.085,.023,.06,4);
  }else if(id==='tip-star'){
    star(swing,'gold',0,0,0,.208);
    star(swing,'#fc941a',0,0,.043,.17);
    star(swing,'#fff3a8',0,.004,.083,.141);
    star(swing,'#fff',-.058,.074,.128,.061,4);
    loop(swing,'gold',.043,-.14,.001,.034,.009,1.26);
    star(swing,'gold',.052,-.247,.016,.085,4);
  } else if(cherry) {
    for(const s of [-1,1]){
      const path=new T.Shape();
      path.moveTo(s*.051,.021);
      path.bezierCurveTo(s*.114,-.073,s*.113,-.134,s*.228,-.209);
      path.lineTo(s*.162,-.221);path.lineTo(s*.144,-.283);
      path.quadraticCurveTo(s*.014,-.147,-s*.014,-.037);
      cut(swing,'#c42545',0,0,-.004,path,.014,.007);
      orb(swing,'#e92645',s*.127,.031,.012,.141,.112,.081,s*.362);
      orb(swing,'#ff5267',s*.161,.054,.026,.098,.114,.066,s*.393);
      orb(swing,'#a6183e',s*.117,.031,.088,.077,.024,.01,s*.299);
      orb(swing,'#ffc7b8',s*.202,.097,.074,.037,.016,.009,s*.71);
    }
    orb(swing,'rose',0,0,.091,.082,.091,.061);orb(swing,'#fffadb',0,.012,.147,.042);
  }else if(blue){
    star(swing,'silver',0,0,.003,.212,6);
    gem(swing,'#1f91ec',0,0,.105,.153);
    gem(swing,'#52d3ff',0,0,.137,.144);
    star(swing,'#fff',.086,.076,.201,.073,4);
  }else if(bell){
    loop(swing,'gold',0,-.061,0,.062,.012);
    orb(swing,'gold',0,-.189,0,.143,.146,.131);
    loop(swing,'#b64f1a',0,-.161,0,.142,.013).rotation.x=1.57;
    orb(swing,'#6d3027',0,-.22,.135,.026,.023,.01);
    slab(swing,'#672f27',0,-.262,.115,.012,.068,.005,.01);
    for(let i=0;i<5;i++)orb(swing,'#ff6279',.074*Math.sin(tau*i/5),.074*Math.cos(tau*i/5),.05,.061,.06,.031);
    orb(swing,'#fffba8',0,0,.09,.045);
  }else{
    loop(swing,'silver',0,-.054,0,.046,.013,1.3);
    const die=group(swing,0,-.164,.013);
    die.rotation.set(.238,-.434,-.232);
    slab(die,'#341b61',0,0,-.089,.214,.211,.037,.162,.013);
    slab(die,'#9660fe',0,0,-.067,.216,.211,.041,.168,.013);
    for(const s of [-1,1])for(const p of [-1,1])orb(die,'#fff8e7',.062*s,.062*p,.113,.02,.02,.01);
    orb(die,'#fff8e7',0,0,.113,.02,.02,.01);
    for(const s of [-1,1])orb(die,'#83ebff',.12,s*.053,-s*.043,.014,.024,.024);
    star(swing,'#b4ed3f',.056,.035,.014,.113,4);
  }
  // Measure opposite vertices of the live tail tube. X follows the tail,
  // the charm hangs from the outside, keeping its own upright orientation.
  const top=v(),bottom=v(),tangent=v(),side=v(),radial=v(),up=v(),axis=v(),basis=new T.Matrix4();
  let oldVersion=-1,oldSize=-1;
  root.userData.fit=(geo,segments,sides,fluffy,curled)=>{
    const pos=geo.attributes.position;
    const row=curled?35:40;
    const size=fluffy?1:0;
    if(oldVersion===pos.version&&oldSize===size)return;
    oldVersion=pos.version;oldSize=size;
    const n=row*sides;
    top.fromBufferAttribute(pos,n);bottom.fromBufferAttribute(pos,n+sides/2);
    root.position.lerpVectors(top,bottom,.5);
    const r=.5*top.distanceTo(bottom)+(fluffy?.049:.005);
    tangent.fromBufferAttribute(geo.attributes.fibreDirection,n).normalize();
    radial.set(.075,fluffy?.51:.187,1);
    radial.addScaledVector(tangent,-radial.dot(tangent));
    if(radial.lengthSq()<.066)radial.set(1,0,0).addScaledVector(tangent,-tangent.x);
    radial.normalize();side.crossVectors(radial,tangent).normalize();
    cuff.quaternion.setFromRotationMatrix(basis.makeBasis(tangent,side,radial));
    cuff.scale.set(clamp(r,.147,.223),r,r);
    charm.position.copy(radial).multiplyScalar(r+.032);
    axis.copy(radial);axis.z=Math.max(.24,axis.z);axis.normalize();
    up.set(0,1,0);side.crossVectors(up,axis).normalize();up.crossVectors(axis,side);
    charm.quaternion.setFromRotationMatrix(basis.makeBasis(side,up,axis));
    swing.rotation.z=.183*tangent.y-.079;
    swing.scale.setScalar(curled?.75:clamp(.8+r*1.03,.916,1.258));
  };
  return root;
}

function stageHead(T,id,bind) {
  const {root,group,mesh,mat,orb,tube,star,heart,slab,loop,cut}=studio(T,id,bind,'head');
  if(id==='street-mix'){
    const pink=mat('#f379b8',true);
    const arc=[[-.953,.023,-.014],[-.909,.383,-.034],[-.678,.716,-.088],[-.337,.873,-.111],[0,.913,-.125],
      [.337,.873,-.111],[.678,.716,-.088],[.909,.383,-.034],[.953,.023,-.014]];
    tube(root,'silver',arc,.064,40);tube(root,pink,arc.map(([x,y,z])=>[x*.994,y+.026,z+.038]),.05,40);
    for(const s of [-1,1]){
      const b=group(root,s*.892,-.014,.083);
      b.rotation.y=s*1.064;
      orb(b,'#3e294b',0,0,0,.304,.32,.123);
      orb(b,'silver',0,.009,.069,.312,.325,.129);
      orb(b,pink,0,.008,.111,.284,.299,.123);
      loop(b,'#ffebfd',0,.012,.187,.221,.015);
      orb(b,'#59397d',0,.014,.197,.193,.197,.033);
      star(b,'silver',0,.014,.231,.178,4);
      heart(b,'#fc76b6',0,.013,.27,.078);
      tube(b,'silver',[[0,.22,.135],[-s*.063,.311,.132],[-s*.09,.371,.037]],.024);
      star(b,'#ffe8fa',s*.195,.192,.184,.058);
    }
    root.userData.fitHead=(_,size,space,long)=>{root.scale.set(long?1.113:1,1+(size-1)*.145,1)};
    return root;
  }
  const flip=id==='street-loop';
  const navy=mat(flip?'#a8323f':'#213461',true), under=flip?'#582230':'#142040', main=flip?'#cd5050':'#394d82';
  const cream='#ffeecc';
  // Six-panel fitted cap with a curved temple seam and a separate lined visor.
  function point(a,k,gap=0){
    const f=Math.cos(a),s=Math.sin(a),u=k*Math.PI*.5;
    const r=Math.pow(Math.max(0,Math.cos(u)),.776)+gap;
    const low=.234+.137*Math.max(0,f)**2-.036*Math.max(0,-f);
    return [.891*r*s,low+(1.024-low)*Math.pow(Math.sin(u),.96),.735*r*f];
  }
  function panel(cols,rows,pts,m) {
    const p=[],uv=[],tri=[],light=[];
    for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
      const u=j/cols,v=i/rows;
      const [x,y,z,l=1]=pts(u,v);p.push(x,y,z);uv.push(u,v);light.push(l,l,l);
      if(i&&j){const k=i*(cols+1)+j;tri.push(k-cols-2,k-cols-1,k,k-cols-2,k,k-1)}
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(tri);g.setAttribute('color',new T.Float32BufferAttribute(light,3));
    g.computeVertexNormals();
    const fabric=mat(m);fabric.vertexColors=true;
    return mesh(root,g,fabric);
  }
  const positions=(n,fn)=>Array.from({length:n},(_,i)=>fn(i/(n-1)));
  panel(120,20,(u,v)=>{
    const a=tau*(u-.5),s=Math.cos(6*a);
    const p=point(a,v,-.007*s*(1-v));
    return [...p,.874+.17*Math.cos(a+.57)+.242*v-.064*Math.max(0,s)**8+.016*Math.sin(342*a)];
  },navy);
  for(let i=0;i<6;i++){
    const a=tau*i/6;
    tube(root,under,positions(14,v=>point(a,v,.001)),.012,18);
    tube(root,main,positions(14,v=>point(a+.019,v,.006)),.007,18);
    const eye=group(root,...point(a+.524,.476,.012));
    eye.rotation.y=a+.524;eye.rotateX(-.566);
    loop(eye,main,0,0,0,.032,.009);orb(eye,under,0,0,0,.025,.025,.009);
  }
  for(const [i,color] of [[.02,under],[.072,main]]){
    tube(root,color,positions(104,t=>point(t*tau,i,.004)),.011,108);
  }
  orb(root,flip?cream:main,0,1.032,0,.079,.042,.079);
  function bill(u,v,dy=0){
    const a=(u-.5)*2,f=Math.cos(a*1.544),dir=flip?-1:1;
    const x=.799*a*(1+.04*Math.sin(Math.PI*v));
    return [x,(flip?.231:.486)-.121*a*a-.061*v+.021*Math.sin(Math.PI*v)+dy,dir*(.285+.325*f+.586*v*Math.pow(f,.61)),.96+.12*v-.115*a];
  }
  panel(46,6,(u,v)=>bill(u,v,-.053),under);
  panel(46,6,(u,v)=>bill(u,v),flip?'#bf424c':'#294076');
  panel(46,3,(u,v)=>bill(u,1,-.055*v),flip?'#81212d':'#182446');
  function stitch(u,s,h){return bill(u,s,h).slice(0,3)}
  tube(root,cream,positions(39,u=>stitch(u,.932,.007)),.008,46);
  tube(root,main,positions(39,u=>stitch(u,.876,.006)),.007,46);
  if(flip){
    // Strap, holes and a tiny stamped closure at the centre of the forehead.
    orb(root,under,0,.514,.642,.37,.183,.066);
    slab(root,cream,0,.46,.71,.884,.116,.05,.042,.009);
    for(let i=0;i<5;i++)orb(root,under,-.328+.066*i,.462,.756,.019,.019,.011);
    slab(root,'gold',.166,.463,.743,.231,.143,.034,.034,.008);
    slab(root,'#9f3138',.166,.463,.78,.17,.083,.02,.008,.003);
    star(root,cream,.166,.463,.791,.051);
    const pin=group(root,-.363,.683,.535);pin.rotation.y=-.386;
    star(pin,cream,0,0,.02,.129);star(pin,'#ffd147',0,0,.048,.094);
  }else{
    const g=group(root,-.046,.681,.644);
    g.rotation.x=-.346;g.rotation.z=.099;
    const a=new T.Shape();
    const pts=[[-.202,-.143],[-.183,.141],[-.097,.141],[0,.011],[.085,.141],[.175,.141],[.178,-.143],[.083,-.143],[.085,-.014],[.01,-.1],[-.031,-.1],[-.102,-.01],[-.115,-.143]];
    pts.forEach((p,i)=>a[i?'lineTo':'moveTo'](...p));a.closePath();
    cut(g,under,0,0,0,a,.031,.023);
    cut(g,cream,0,0,.041,a,.014,.012);
    tube(g,'#fb7443',[[-.255,-.154,.086],[-.047,-.156,.082],[.164,-.119,.084],[.244,-.106,.04]],.014);
    star(g,'#ffc850',.227,.119,.04,.082,4);
    const pin=group(root,.812,.396,.177);pin.rotation.y=1.27;
    slab(pin,cream,0,0,.015,.193,.122,.025,.022);
    slab(pin,'#f17447',0,0,.04,.147,.079,.018,.015);
    star(pin,'#fff',0,0,.059,.051);
  }
  root.userData.fitHead=(species,size,space,long)=>{
    root.scale.set(long?1.043:1,1+.141*(size-1),long?1.035:1);
    root.position.y=.021;
    root.rotation.z=flip?-.044:.023;
    root.rotation.y=flip?.106:-.117;
  };
  return root;
}
function make(T,id,bind){
  if(heads.includes(id))return stageHead(T,id,bind);
  if(necks.includes(id))return necklace(T,id,bind);
  if(tails.includes(id))return tailPiece(T,id);
}
global.MaoStreet={heads,necks,tails,make,studio};
})(window);
