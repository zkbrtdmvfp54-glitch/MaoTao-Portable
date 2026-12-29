/* Real meshes for the dress room. All dimensions are in the rig's local
 * coordinate frames, not pixels. Only equipped pieces are allocated. */
(function(global){
'use strict';
const tau=2*Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t;
const hats=['parade-hat','parade-visor','parade-baker','parade-orrery'];
const frames=["face-bandage","face-circus","face-freckle","face-comet","face-sticker","face-club","face-peach","face-amber","face-wave","face-lavender","face-sun","glasses","shades"];
const wings=["wing-bud","wing-choir","wing-velvet","wing-starry","wing-candy","wing-pilot","wing-tide","wing-crane","butterflywings","angelwings","snowwings"];
function loft(T,cols,rows,point,paint){
  const positions=[],colours=[],uv=[],index=[],g=new T.BufferGeometry();
  for(let i=0;i<=rows;i++){
    for(let j=0;j<=cols;j++){
      const u=j/cols,v=i/rows;
      positions.push(...point(u,v));
      const c=paint?.(u,v)??1;
      if(c?.isColor)colours.push(c.r,c.g,c.b);else colours.push(c,c,c);
      uv.push(u,1-v);
      const k=i*(cols+1)+j;
      if(i&&j)index.push(k-cols-2,k-cols-1,k-1,k-cols-1,k,k-1);
    }
  }
  g.setIndex(index);
  for(const [name,p,n] of [['position',positions,3],['color',colours,3],['uv',uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(p,n));
  g.computeVertexNormals();
  return g;
}
function craft(T,id,bind){
  const kit=global.MaoStreet.studio(T,id,bind,'head');
  const {mesh,mat}=kit;
  function shaded(g,c,x,y,z,w,h,d,rz=0) {
    const m=mat(c);
    const material=new T.MeshBasicMaterial({color:m.color,side:T.DoubleSide,vertexColors:true});
    material.color=m.color;
    const geo=new T.SphereGeometry(1,28,18);
    const normal=geo.attributes.normal,C=[];
    for(let k=0;k<normal.count;k++){
      const lambert=normal.getY(k)*.77-normal.getX(k)*.32+normal.getZ(k)*.53;
      const c=.64+.37*clamp((lambert+.45)/1.1,0,1)-(lambert<-.16?.085:0);
      C.push(c,c,c+.035);
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(C,3));
    const o=mesh(g,geo,material,x,y,z);o.scale.set(w,h,d);o.rotation.z=rz;
    return o;
  }
  function panel(g,c,n,m,surface,light){
    const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
    material.color=mat(c).color;
    return mesh(g,loft(T,n,m,surface,light),material);
  }
  return {...kit,shaded,panel};
}
// Observatory. The stone, meridians and points are real geometry; the
// little orbit is local to the circlet so it stays attached during play.
function observatory(T,id,bind){
  const {root,group,mesh,orb,shaded,cut,gem,star,loop,tube,mat,panel}=craft(T,id,bind);
  const violet=mat('#45358b',true),sky='#68e8fa',gold='gold',cream='#ffefac';
  const band=group(root),orbital=group(root),shines=[],satellites=[];
  const pos=(a,r,y,z=0)=>[Math.sin(a)*r,y,Math.cos(a)*r+z];
  const goldRim=(g,r,y,w)=>{
    const tor=mesh(g,new T.TorusGeometry(r,w,10,58),gold,0,y,0);
    tor.rotation.x=Math.PI/2;return tor;
  };
  const shine=(g,x,y,z,size,phase)=>{
    const q=star(g,'#fffddd',x,y,z,size,4);
    shines.push({q,phase});return q;
  };
  // Flared, twelve-sided band with an inlaid gallery under the points.
  panel(band,violet,72,5,(u,v)=>pos(tau*u,.331+v*.035,v*.114),
    (u,v)=>.73+.24*v+.177*Math.cos(tau*u*3+.6));
  mesh(band,new T.CylinderGeometry(.341,.312,.067,52),'#2a285b',0,.047,0);
  goldRim(band,.337,.008,.021);
  goldRim(band,.365,.111,.014);
  goldRim(band,.323,-.022,.013);
  for(let i=0;i<12;i++){
    const a=tau*i/12;
    const mount=group(band,...pos(a,.351,.058));mount.rotation.y=a;
    if(i%2===0) {
      const d=gem(mount,i%4?'#ba9cff':sky,0,0,.012,.038);d.rotation.z=0;
    }else orb(mount,cream,0,0,.007,.018);
  }
  const points=new T.Shape();
  points.moveTo(-.188,0);
  points.quadraticCurveTo(-.065,.034,0,.246);
  points.quadraticCurveTo(.065,.034,.188,0);
  points.lineTo(.139,-.021);points.lineTo(-.139,-.021);points.closePath();
  const inlay=new T.Shape();
  inlay.moveTo(-.101,.01);inlay.quadraticCurveTo(-.027,.053,0,.165);
  inlay.quadraticCurveTo(.027,.053,.101,.01);inlay.closePath();
  for(let i=0;i<6;i++){
    const a=tau*(i+.5)/6;
    const mount=group(band,...pos(a,.321,.113));mount.rotation.order='YXZ';
    mount.rotation.y=a;mount.rotation.x=.302;
    cut(mount,gold,0,0,-.017,points,.029,.011);
    cut(mount,i%2?violet:'#6755ca',0,0,.018,inlay,.006,.005);
    star(mount,sky,0,.066,.032,.034,4);
    orb(mount,'opal',0,.247,0,.036);
    if(i===1||i===4)shine(mount,0,.262,.034,.064,i*.6);
  }
  // A double crescent and a faceted, floating North Star.
  const cradle=group(band,0,.121,.363);
  for(const s of [1,-1]){
    const left=group(cradle);left.scale.x=s;
    const crescent=new T.Shape();
    crescent.moveTo(.004,-.017);
    crescent.bezierCurveTo(.175,-.021,.225,.127,.154,.214);
    crescent.bezierCurveTo(.175,.103,.098,.038,.005,.033);
    crescent.closePath();
    cut(left,gold,0,0,0,crescent,.027,.009);
    orb(left,cream,.155,.211,.014,.012);
    tube(left,'#fff2aa',[[.06,.016,.04],[.132,.047,.041],[.169,.094,.041]],.006);
  }
  const starMount=group(cradle,0,.167,.045);
  star(starMount,gold,0,0,0,.171,4);
  star(starMount,'#38286a',0,0,.033,.124,4);
  const prism=group(starMount,0,0,.045);
  const facets=['#68e4f8','#c8fdff','#7889ee','#9f65ef','#62c4f9','#d2faff','#779bf8','#befaf6'];
  const crystal=mesh(prism,new T.OctahedronGeometry(.086,0),facets.map(c=>mat(c)));
  crystal.geometry.clearGroups();
  for(let i=0;i<8;i++)crystal.geometry.addGroup(i*3,3,i);
  crystal.scale.set(.79,1.15,.75);
  shine(starMount,-.034,.047,.103,.042,.4);
  const gyre=group(orbital,0,.323,.014);
  gyre.rotation.z=.21;gyre.rotation.x=.16;
  const ring=mesh(gyre,new T.TorusGeometry(.53,.006,5,84),'#efcb87');
  ring.rotation.x=Math.PI/2;
  for(let i=0;i<3;i++){
    const obj=group(gyre);
    shaded(obj,i===2?sky:i?'#ffd997':'#d1a4fd',0,0,0,.033,.033,.033);
    shine(obj,0,.004,.037,i?.047:.068,.4+i);
    const tail=[];
    for(let j=1;j<5;j++)tail.push(orb(gyre,i===2?sky:cream,0,0,0,.013*(1-j*.158)));
    satellites.push({obj,tail});
  }
  const light=group(band,0,.46,-.019);
  star(light,cream,0,0,0,.067,4);
  root.userData.fitHead=(pet,size,space,long)=>{
    // The circlet fits BETWEEN the ears. Pairs with both plush and lean heads.
    const bunny=pet==='grey-rabbit',dog=pet==='brown-pup'||pet==='dachshund'||pet==='pug';
    const scale=bunny?.749:pet==='hamster'?.827:dog?.908:clamp(.89*space+.064,.751,1.05);
    root.position.set(0,(pet==='hamster'?.632:.655)+(long?.084:0),bunny?.274:.115);
    root.rotation.x=.107;root.scale.setScalar(scale);
  };
  root.userData.celestial=(ms,kick,still)=>{
    const t=still?.72:ms*.001,b=still?0:clamp(kick,0,1);
    gyre.rotation.z=.21+.075*Math.sin(t*1.21);
    for(const [i,{obj,tail}] of satellites.entries()){
      const a=t*.963+i*tau/3+.47;
      obj.position.set(...pos(a,.53,0));
      tail.forEach((m,j)=>m.position.set(...pos(a-.066*(j+1),.53,0)));
    }
    const wave=Math.sin(t*2.39);
    starMount.position.y=.167+.019*wave+b*.021;
    starMount.rotation.z=.08*wave;
    prism.rotation.y=t*.86;
    starMount.scale.setScalar(1+b*.166);
    light.position.y=.487+.017*wave;
    light.rotation.z=-t*.431;
    for(const {q,phase} of shines){
      const a=Math.sin(t*4.19+phase*4.0);
      q.scale.setScalar(.34+.594*(.5+.5*a)+b*.75);q.rotation.z=t*.38+phase;
    }
  };
  root.userData.celestial(0,0,true);
  return root;
}
function headdress(T,id,bind){
  if(id==='parade-orrery')return observatory(T,id,bind);
  const {root,group,mat,orb,shaded,star,loop,tube,slab,panel}=craft(T,id,bind);
  const band=group(root),circus=id==='parade-hat',baker=id==='parade-baker';
  const seam=circus?'#511f43':baker?'#56313a':'#3a3441';
  const cream='#fff2cf',gold='#ffbd47';
  const main=mat(circus?'#dc3157':baker?'#e39060':'#e84935',true);
  const crown=circus?'#39468e':baker?'#ef9f5a':'#222638';
  if(circus||baker){
    shaded(root,crown,0,.52,-.006,.773,.395,.612);
    if(baker){
      for(let i=0;i<9;i++){
        const a=tau*i/9;
        shaded(root,i%2?'#efac63':main,.49*Math.sin(a),.623+.06*Math.sin(a),.405*Math.cos(a),.388,.263,.313,-.267);
      }
      shaded(root,cream,0,.791,-.04,.462,.148,.36);
      shaded(root,'#e33f53',-.079,.962,.008,.133,.131,.131);
      tube(root,'#784028',[[-.069,1.05,.016],[-.039,1.137,.019],[.048,1.187,.009]],.016);
      shaded(root,'#62aa66',.113,1.11,.007,.122,.054,.045,.42);
    }else{
      for(const s of [-1,1]){
        const p=group(root);p.scale.x=s;
        const curve=new T.CatmullRomCurve3([[.103,.61,-.015],[.366,.877,-.034],[.707,1.004,-.047],[.944,.821,.006],[.985,.71,.039]].map(a=>new T.Vector3(...a)));
        const axes=curve.computeFrenetFrames(30,false);
        function hood(u,v){
          const o=curve.getPointAt(v),r=.026+.357*(1-v)**1.18;
          const i=Math.round(v*30);
          return o.addScaledVector(axes.normals[i],Math.cos(u*tau)*r).addScaledVector(axes.binormals[i],Math.sin(u*tau)*r).toArray();
        }
        panel(p,s===1?main:crown,26,30,hood,(u,v)=>.84+.23*Math.sin(u*tau+.61)+.08*v);
        const tip=group(p,.986,.702,.039);
        loop(tip,'gold',0,-.053,.008,.064,.017);
        orb(tip,'gold',0,-.142,.014,.092,.092,.092);
        tube(tip,seam,[[-.08,-.165,.029],[0,-.173,.102],[.08,-.165,.029]],.009);
        orb(tip,seam,0,-.175,.104,.023,.023,.01);
        const mark=group(p,.51,.886,.159);mark.rotation.y=.32;
        star(mark,cream,0,0,.01,.087,4);
        root.userData['tip'+s]=tip;
      }
    }
  }
  const path=(a,t,r=0)=>{
    const y=.288+.194*t+.092*Math.cos(a)+.009*Math.sin(9*a);
    return [(1-.093*t+r)*.883*Math.sin(a),y,(1-.142*t+r)*.721*Math.cos(a)];
  };
  panel(band,main,80,7,(u,v)=>path(tau*u,v),(u,v)=>.85+.15*v+.135*Math.cos(tau*u+.54));
  for(const [t,color,r] of [[.004,seam,.02],[.104,cream,.013],[.898,cream,.013],[1,seam,.013]]){
    tube(band,color,Array.from({length:80},(_,i)=>path(i*tau/80,t,.006)),r,90,true);
  }
  if(circus){
    for(let i=0;i<24;i++){
      const a=i*tau/24,tag=group(band,...path(a,.507,.016));
      tag.rotation.y=a;tag.rotateX(-.302);
      const e=slab(tag,i%2?cream:gold,0,0,.008,.086,.086,.007,.01,.003);
      e.rotation.z=Math.PI*.25;
    }
  }else if(!baker){
    const rim=(u,v,h)=>{
      const a=u*2-1,c=Math.cos(a*1.54);
      return [.814*a,.398-.088*a*a+.028*v-.078*v*v+h,.26+c*(.414+.56*v)];
    };
    panel(root,'#282633',44,6,(u,v)=>rim(u,v,-.041));
    panel(root,main,44,6,(u,v)=>rim(u,v,0),(u,v)=>.822+.134*v+.113*Math.cos(Math.PI*u));
    panel(root,cream,44,2,(u,v)=>rim(u,1,-.041*v));
    for(let i=0;i<10;i++)for(let j=0;j<2;j++){
      if((i+j)%2)continue;
      const g=group(band,...path((i-4.5)*.103,.32+j*.38,.013));
      g.rotation.y=(i-4.5)*.103;g.rotateX(-.351);
      slab(g,cream,0,0,.002,.084,.071,.001,.007,.001);
    }
  }else{
    slab(root,seam,0,.464,.707,.242,.109,.038,.02,.001);
    heartMark();
  }
  function heartMark(){for(const s of [-1,1])orb(root,cream,s*.016,.463,.742,.022,.033,.009,-s*.64)}
  root.userData.fitHead=(species,size,space,long)=>{
    root.scale.set(long?1.028:1,1+.09*(size-1),long?1.046:1);
    root.rotation.z=baker?.076:circus?-.024:.012;
  };
  return root;
}


function facial(T,id){
  const {root,group,orb,shaded,star,slab,tube,heart,mesh,mat}=craft(T,id);
  const makeup=['face-bandage','face-freckle','face-sticker','face-comet','face-circus'].includes(id);
  const gold='#fdbb49',dark='#4a2835';
  const style={
    glasses:['gold','#fffbd0',.04,.283,.274,2],
    shades:['#211d30','#22233c',.9,.302,.217,3.2],
    'face-amber':['#753427','#ffc66d',.126,.295,.22,4.3],
    'face-peach':['#cf3564','#ff648e',.43,.299,.232,2],
    'face-club':['silver','#172039',.82,.293,.123,4.7],
    'face-lavender':['silver','#abb4fa',.286,.296,.194,2.6],
    'face-sun':['gold','#ff884f',.657,.296,.248,2.35],
    'face-wave':['#242746','#21a4c6',.751,.301,.171,3.2]
  }[id];
  const sides=[], inner=[];
  for(const s of [-1,1]){
    const lens=group(root);lens.scale.x=s;sides.push(lens);
    if(makeup){
      if(id==='face-circus'){
        const color=s===1?'#ea4662':'#4268bd';
        const lower=group(lens),higher=group(lens);
        for(const [g,n] of [[lower,1],[higher,-1]]){
          const gem=slab(g,color,0,0,.004,.103,.103,.02,.012,.005);gem.rotation.z=.785;
          orb(g,'#fff5e4',.003,.015,.024,.014,.029,.004,.37);
          orb(g,s===1?gold:'#e24651',.11,-.018*n,.014,.028,.028,.01);
        }
        inner.push({s,lower,higher});
      } else if(id==='face-freckle'){
        for (const [x,y,r,c] of [[-.04,.023,.022,'#b47854'],[.044,.025,.024,'#cb825a'],[.002,-.027,.022,'#a04d29'],[.097,-.013,.014,'#e48e63']])orb(lens,c,x,y,.003,r,r,.01);
        star(lens,'#fff9db',.117,.04,.008,.035,4);
      }else if(id==='face-comet'){
        star(lens,'#8b4197',0,0,0,.093,4);star(lens,'#ffdb51',.001,.001,.014,.075,4);
        star(lens,'#f68ed9',.126,.062,.008,.056,4);
        orb(lens,'#98ddff',-.108,-.035,.004,.022,.022,.013);
      }else if(s===1){
        if(id==='face-bandage'){
          lens.rotation.z=.236;
          slab(lens,'#ab565b',0,0,.002,.325,.114,.052,.011,.005);
          slab(lens,'#ffb292',0,0,.016,.301,.098,.045,.012,.003);
          heart(lens,'#e43a59',0,.001,.033,.054);
          for(const a of [-1,1])for(const b of [-1,1])orb(lens,'#fff7cc',a*.095,b*.019,.033,.011,.011,.004);
        }else{
          for(let i=0;i<7;i++)for(let j=0;j<6;j++)if(['0110110','1111111','1111111','0111110','0011100','0001000'][j][i]==='1')
            slab(lens,j===1&&i===1?'#fff':'#fd3065',.029*(i-3),.029*(2.5-j),.009,.028,.028,0,.01,.001);
        }
      }else if(id==='face-sticker'){
        slab(lens,'#7e52ed',0,.001,.006,.138,.053,.005,.013);
        slab(lens,'#7e52ed',0,.001,.006,.053,.138,.005,.013);
      }
    } else{
      const [rim,color,alpha,w,h,n]=style;
      const club=id==='face-club',peach=id==='face-peach',wave=id==='face-wave',sun=id==='face-sun';
      const pts=[],shape=new T.Shape();
      const exp=x=>Math.sign(x)*Math.pow(Math.abs(x),2/n);
      for(let i=0;i<72;i++){
        const a=tau*i/72;
        let x=w*exp(Math.cos(a)),y=h*exp(Math.sin(a));
        if (peach) {
          x=w*Math.sin(a)**3;
          y=h*(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a)+2)/15;
        }
        if(sun)y-=.083*x;
        if(club||wave){x+=.137*y;y+=.124*x}
        pts.push([x,y,.005]);shape[i?'lineTo':'moveTo'](x,y);
      }
      shape.closePath();
      const geo=new T.ShapeGeometry(shape);
      const glass=new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,opacity:alpha,depthWrite:false});
      const pos=geo.attributes.position,list=[];
      for(let i=0;i<pos.count;i++){
        const p=pos.getY(i)/h*.5+.5;
        const c=new T.Color(color);
        c.lerp(new T.Color(sun?'#8a2459':wave?'#4523bd':'#413564'),.53*p);
        c.lerp(new T.Color(sun?'#ffe487':wave?'#96ffff':'#bfd8f9'),.23*(1-p));
        list.push(c.r,c.g,c.b);
      }
      geo.setAttribute('color',new T.Float32BufferAttribute(list,3));
      glass.color.set('#ffffff');glass.vertexColors=true;
      const pane=mesh(lens,geo,glass);pane.renderOrder=10;
      if(id==='face-lavender'){
        tube(lens,rim,pts.slice(0,37),.017,41);
        tube(lens,'#827cc8',pts.slice(36).concat([pts[0]]),.008,43);
      }else tube(lens,rim,pts,club?.021:peach?.026:.022,72,true);
      if(alpha>.07){
        const glint=new T.MeshBasicMaterial({color:'#fff9ee',transparent:true,opacity:.73,depthWrite:false});
        orb(lens,glint,.125,.082*h/.22,.019,.06,.015,.006,.55).renderOrder=11;
        orb(lens,glint,.053,.117*h/.22,.018,.023,.01,.006,.55).renderOrder=11;
      }
      if(wave||club||peach)star(lens,peach?'#ffebb6':'#fff6ed',w*.96,.051,.024,.041,4);
      else orb(lens,'gold',w,.023,.013,.031,.024,.021);
    }
  }
  let previous='',spine;
  function fit(p,pet,ruff){
    const tag=[p.eyeSize,p.eyeY,p.eyeSpread,p.headSize,pet,ruff].join('/');
    if(previous===tag)return;previous=tag;
    const puppy=['brown-pup','pug','dachshund'].includes(pet);
    const mouse=pet==='hamster'||pet==='grey-rabbit';
    const x0=.37*p.eyeSpread,y0=p.eyeY;
    function sticker(obj,x,y,depth){
      const z=.72*Math.sqrt(Math.max(.04,1-(x/.9)**2-(y/.7)**2));
      obj.position.set(x,y,z+depth);
      obj.rotation.order='YXZ';
      obj.rotation.y=Math.atan(.64*x/z);
      obj.rotation.x=-Math.atan(1.058*y/z)*.73;
    }
    if(makeup){
      for(const [i,g] of sides.entries()){
        const s=i*2-1;
        const px=clamp(.481*p.eyeSpread+.118*p.eyeSize,.536,.692);
        if(id==='face-circus'){
          const {higher,lower}=inner[i],pad=.201*p.eyeSize;
          sticker(higher,x0+.087,Math.min(y0+pad+.076,.452),.046);
          sticker(lower,x0+.063,y0-pad-.059,.05);
          const scale=mouse?.899:1;
          higher.scale.set(scale,.89*scale,1);lower.scale.setScalar(scale);
        }else{
          sticker(g,s*px,y0-.19*p.eyeSize-.065,.043+(ruff?.048:0));
          g.scale.set(s*(mouse?.86:.947),mouse?.86:.947,1);
        }
      }
      return;
    }
    if(spine){
      spine.traverse(o=>{if(o.isMesh)o.geometry.dispose()});root.remove(spine);
    }
    spine=group(root);
    const [rim,,alpha,w,h]=style;
    const width=clamp(x0,.319,.46),size=clamp(Math.min(.932*width/w,1+(p.eyeSize-1)*.68),.852,1.14);
    const y=y0+(puppy?.067:id==='face-club'?-.047:.009);
    const z=puppy?.86:mouse?.756:.747+(ruff?.034:0);
    const tilt=puppy?.163:.245;
    const d=Math.max(.037,width-size*w*Math.cos(tilt)-.011);
    const bridgeZ=z+size*w*Math.sin(tilt);
    const raise=puppy?.074:.008;
    for(const [i,g] of sides.entries()){
      const s=2*i-1;
      g.scale.set(s*size,size*(puppy?.83:1),1);
      g.position.set(s*width,y,z);g.rotation.y=s*tilt;
      const a=width+Math.cos(tilt)*w*size,back=z-Math.sin(tilt)*w*size;
      const temple=group(spine);temple.scale.x=s;
      tube(temple,rim,[[a-.014,.027+y,back],[a+.106,y+.064,back-.072],[ruff?.966:.878,y+.091,.252],[.85,y+.065,-.057]],.02);
      slab(temple,'gold',a+.012,y+.036,back,.074,.038,.011,.021,.004);
    }
    tube(spine,rim,[[-d-.026,y+.021+raise,bridgeZ-.007],[0,y+.034+raise+Math.min(.044,d*.5),bridgeZ+.024],[d+.026,y+.021+raise,bridgeZ-.007]],.021);
  }
  root.userData.fit=fit;
  return root;
}


function flight(T,id){
  const {root,group,shaded,panel,star,tube,orb,loop,heart,gem,cut,slab}=craft(T,id);
  const bat=id==='wing-velvet',paper=id==='wing-crane',fairy=id==='wing-candy',
    fins=id==='wing-tide',pilot=id==='wing-pilot',bud=id==='wing-bud',moth=id==='wing-starry';
  const gold='#ffcc60',cream='#fff7dc',sides=[],drops=[];
  const rim=bat?'#382343':paper?'#983b44':pilot?'#2c334e':fins?'#1b677c':fairy?'#9b507d':moth?'#2d245d':bud?'#54705d':'#b07442';
  const clasp=group(root);
  shaded(clasp,rim,0,0,0,.378,.113,.064);
  shaded(clasp,'gold',0,.016,-.044,.233,.163,.112);
  gem(clasp,bat?'#fe3677':fins?'#33f2dd':'#ffc548',0,.017,-.139,.143).rotation.y=3.14159;
  for(const s of [-1,1]){
    const pivot=group(root,s*.33,.015,.038);pivot.scale.x=s;
    const side=group(pivot);
    sides.push({pivot,side,s});
    // Slender rolled leading edges and an actual curved feather surface.
    const ribbon=(r,c,coat,h=0,bevel=.013)=>{
      const coords=r.map(p=>[p[0],p[1],p[2]||0]);
      const curve=new T.CatmullRomCurve3(coords.map(q=>new T.Vector3(...q)),true,'centripetal');
      const samples=curve.getPoints(42).map(p=>p.toArray());
      const shape=new T.Shape(samples.map(p=>new T.Vector2(p[0],p[1])));
      const feather=cut(side,c,0,0,h,shape,.037,bevel);
      const a=feather.geometry.attributes.position;
      const colors=[];
      for(let i=0;i<a.count;i++){
        const x=a.getX(i),y=a.getY(i),z=a.getZ(i),fold=Math.sin(x*2.94)*.055;
        a.setZ(i,z+fold);
        const l=.68+.253*clamp(x/.91,0,1)+.145*clamp(y+.45,0,1)+(z>.039?.092:0);
        colors.push(l,l,l+.022);
      }
      const m=feather.material=feather.material.clone();
      m.vertexColors=true;
      feather.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      if(coat)tube(side,coat,samples.slice(0,-1).map(([x,y])=>[x,y,h+.021+Math.sin(x*2.94)*.055]),bevel+.005,50,true);
      return feather;
    };
    function hang(x,y,z,c){
      const g=group(side,x,y,z);
      loop(g,'gold',0,-.029,0,.041,.01);
      tube(g,'gold',[[0,-.048,0],[0,-.085,0],[0,-.135,0]],.011);
      gem(g,c,0,-.183,0,.068).scale.y=1.22;
      drops.push({g,s});
    }
    if(bat){
      ribbon([[0,0],[.173,.462],[.578,.718],[1.08,.731],[1.207,.63],[1.083,.504],[1.044,.055],[.924,.099],[.743,-.01],[.662,-.213],[.515,-.148],[.291,-.302],[.117,-.146]],'#9a5cd1',rim,0,.024);
      ribbon([[.028,.03],[.266,.383],[.666,.61],[.983,.604],[.937,.203],[.7,.135],[.599,-.017],[.383,-.004],[.218,-.118]],'#5d2d87','#d18afe',.049,.01);
      for(const [x,y] of [[1.12,.67],[1.032,.047],[.65,-.178],[.281,-.281]]){
        tube(side,rim,[[.036,0,.062],[.327,.34,.118],[x*.795,.346+.325*y,.143],[x,y,.077]],.031);
        orb(side,'#e05882',x,y,.075,.031,.031,.031);
      }
      heart(side,'rose',.255,.145,.205,.167);star(side,gold,.81,.38,.151,.097,4);
    }else if(pilot||paper){
      const inlay=(pts,c,h)=>{
        const shape=new T.Shape(pts.map(([x,y])=>new T.Vector2(x,y)));
        cut(side,c,0,0,h,shape,.034,.015);
      };
      if(pilot){
        inlay([[0,.045],[.174,.34],[.546,.33],[1.26,.655],[1.193,.285],[.97,.103],[.929,-.049],[.633,-.077],[.333,-.255],[.116,-.131]],rim,0);
        inlay([[.16,.278],[.563,.292],[1.198,.57],[1.151,.345],[.652,.1],[.236,.059]],'#ecf8ff',.049);
        inlay([[.805,.363],[1.196,.524],[1.141,.34],[.826,.216]],'#f54a3b',.09);
        inlay([[.193,.037],[.873,.127],[.845,.019],[.278,-.136]],'#779cc2',.04);
        for(let i=0;i<3;i++)slab(side,'#68fbfb',.584+i*.094,.043+i*.016,.096,.043,.069,.01,.01,.003).rotation.z=-.446;
        shaded(side,'silver',.286,.144,.098,.214,.201,.082);shaded(side,'#142946',.286,.144,.131,.159,.152,.072);
        star(side,'#f8d954',.286,.144,.206,.117);
      }else{
        inlay([[0,0],[1.31,.791],[.961,.024],[.384,-.304]],rim,0);
        inlay([[.045,.005],[1.27,.737],[.709,.075]],'#ffedda',.045);
        inlay([[.39,-.265],[1.252,.709],[.911,.049]],'#de4740',.051);
        inlay([[.042,.015],[.884,.416],[.393,-.266]],'#ffa078',.09);
        inlay([[.158,.037],[.475,.142],[.467,-.091]],'#fff5d5',.127);
        tube(side,'gold',[[.45,-.185,.094],[.78,.023,.093],[.951,.351,.101]],.013);
        orb(side,'#d53e39',.36,.042,.189,.064,.064,.011);
        hang(.874,.02,.1,'#ff6850');
      }
    }else if(moth||fins||fairy){
      const backing=fairy?'#ffd8d2':fins?'#00a6c5':'#502c97';
      const tip=fairy?'#f68bab':fins?'#5de6e2':'#7f69e5';
      const highlight=fairy?'#fff8db':fins?'#d0fff8':'#8bdcfc';
      const line=fairy?'#f39c64':fins?'#ffcf61':'#e0b373';
      if(fins){
        for(let i=3;i>=0;i--){
          const y=.652-i*.316,x=1.28-i*.126;
          ribbon([[.153,.055],[.323,y*.48+.169],[x*.74,y+.066],[x,y+.023],[x*.836,y-.126],[.51,y*.536-.097]],i%2?tip:backing,rim,(3-i)*.031,.016);
          tube(side,highlight,[[.303,.079,.198],[.564,.101+y*.54,.158],[x*.884,y+.011,.092]],.017);
          orb(side,cream,x*.746,y-.015,.124,.032,.024,.012);
        }
        hang(.732,-.302,.174,'#51eadf');
      }else{
        ribbon([[.10,.017],[.42,.034],[.937,-.039],[1.059,-.217],[.902,-.434],[.717,-.423],[.584,-.676],[.457,-.511],[.214,-.38]],backing,rim,-.064,.022);
        ribbon([[.028,.026],[.386,.605],[1.024,.93],[1.206,.915],[1.255,.721],[1.12,.475],[1.189,.342],[1.031,.119],[.555,-.013],[.26,-.08]],backing,line,.012,.018);
        ribbon([[.272,.183],[.537,.621],[1.02,.814],[1.136,.764],[1.058,.514],[.793,.351]],tip,line,.062,.012);
        ribbon([[.249,.049],[.824,.307],[1.046,.277],[.939,.172],[.706,.092],[.435,.013]],highlight,null,.088,.007);
        ribbon([[.298,-.124],[.792,-.145],[.937,-.246],[.807,-.323],[.654,-.265],[.509,-.473]],tip,line,-.007,.012);
        tube(side,line,[[.193,.087,.141],[.513,.324,.188],[.778,.512,.174],[1.068,.77,.155]],.013);
        star(side,cream,.963,.622,.203,.115,4);
        star(side,'#fff7cb',.645,.478,.19,.056,4);
        if(fairy)heart(side,'rose',.796,-.24,.091,.114);
        else{loop(side,'gold',.796,-.24,.09,.105,.017);gem(side,'#71d2fa',.796,-.24,.103,.069)}
        hang(.609,-.562,.006,fairy?'#ff98d7':'#c6acff');
      }
      shaded(side,'gold',.208,.03,.137,.149,.221,.085,-.567);
      shaded(side,tip,.208,.03,.196,.116,.173,.05,-.567);
      orb(side,cream,.232,.107,.24,.026,.049,.017,-.62);
    }else{
      const n=bud?3:5;
      for(let i=0;i<n;i++){
        const h=.618-i*(bud?.244:.222),x=1.188-i*(bud?.14:.073);
        ribbon([[.003,.011],[.302,.218],[.76,.168+h*.63],[x,h+.115],[x-.029,h-.049],[x-.242,h-.194],[.392,h*.32-.186],[.02,-.055]],
          bud?['#a8f4bd','#66d8a4','#3fa87f'][i]:['#fffde9','#fffaf2','#fff4cf','#ffe6ab','#fdda8a'][i],rim,.035*i,.016);
        tube(side,bud?'#fff8c5':gold,[[.106,.038,.136+i*.031],[.427,.016+h*.406,.135+i*.031],[x-.164,h-.027,.096+i*.031]],.012);
      }
      for(let j=2;j>=0;j--){
        const a=shaded(side,bud?'#9ef0b3':'#fff5d7',.558-j*.155,.231-.111*j,.212+.016*j,.298,.171,.068,.56);
        a.scale.x-=j*.024;
      }
      if(!bud){
        loop(side,'gold',.389,.031,.275,.149,.027);star(side,gold,.389,.034,.294,.127,4);
        hang(.70,-.366,.12,'#ffb842');
      }else shaded(side,'#ffe489',.387,.065,.287,.118,.118,.058);
    }
  }
  root.userData.animate=({time,walk,rate,still,pet,depth,breath})=>{
    const scale=pet==='hamster'?.81:pet==='pug'?.94:1;
    root.position.set(0,1.377-.109*walk,depth-.041);
    const spread=(fins||bud||id==='wing-choir'?1.326:pilot?1.187:1.234);
    root.scale.set(scale*spread,(pet==='hamster'?.913:1)*1.177,1);
    root.rotation.x=-.621*walk;
    const beat=still?0:Math.sin(time/351)+.24*clamp(rate/6,0,1)*Math.sin(time/121);
    for(const {s,pivot,side} of sides){
      pivot.rotation.y=s*(.105+.111*beat+.24*walk);
      side.rotation.z=.028+.052*beat+.071*walk;
      side.rotation.x=.07+.047*breath;
    }
    for(const d of drops)d.g.rotation.z=.044-.116*beat-.043*breath;
  };
  return root;
}


function mount(T,{head,torso,accessoryMap,neckAccessoriesGroup,stageEl}) {
  const old=key=>['snowwings','angelwings','butterflywings'].includes(key);
  const valid={face:id=>frames.includes(id),wing:id=>wings.includes(id)};
  const keys={},active={};
  function discard(o){
    const materials=new Set();
    for(const root of [o,...o.userData.extras||[]]){
      root.parent?.remove(root);
      root.traverse(node=>{
        node.geometry?.dispose();
        if(node.material)materials.add(node.material);
      });
    }
    for(const m of materials){m.map?.dispose();m.dispose()}
  }
  function apply(o) {
    for(const slot of ['face','wing']){
      const field=slot+'Accessory';
      if(!(field in o))continue;
      const id=valid[slot](String(o[field]))?o[field]:'none';
      if(keys[slot]===id)continue;
      const prior=active[slot];
      if(prior){
        if(slot==='wing'&&old(keys[slot])){
          prior.visible=false;neckAccessoriesGroup.add(prior);
        }else discard(prior);
      }
      keys[slot]=id;
      stageEl.dataset[field]=id;
      active[slot]=null;
      if(id==='none')continue;
      const item=slot==='face'?facial(T,id):
        old(id)?accessoryMap[id]:flight(T,id);
      if(!item)continue;
      active[slot]=item;
      (slot==='face'?head:torso).add(item);
      item.visible=true;
    }
  }
  function fit(p,ruff,gait) {
    if(active.face){
      active.face.visible=gait.face;
      active.face.userData.fit(p,gait.pet,ruff);
    }
    if(active.wing){
      active.wing.visible=gait.open;
      if(gait.open)active.wing.userData.animate?.(gait);
    }
  }
  function destroy(){apply({faceAccessory:'none',wingAccessory:'none'})}
  return {active,keys,apply,fit,destroy};
}
global.MaoCouture={hats,frames,wings,headdress,mount};
})(window);
