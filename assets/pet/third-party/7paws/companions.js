// Small desktop companions. All coordinates are local to the pet's moving root.
(() => {
  const pets = {
    corgi: ['柯基', '#d98e47', '#fdf3de'], hamster: ['仓鼠', '#e6bc8c', '#fff3df'],
    chinchilla: ['龙猫', '#99939a', '#f3eee8'], capybara: ['水豚', '#ae7951', '#e6bf92'],
    frog: ['青蛙', '#77b990', '#f5f1bd'], spider: ['跳蛛', '#454353', '#9587b2']
  };
  window.MaoPets = pets;
  window.createMaoPet = (T, ctx, species, config) => {
    const {cat, head, S, paws} = ctx;
    const [,coat,accent] = pets[species];
    const group = new T.Group(), face = new T.Group(), belly = new T.Group();
    group.add(face,belly); cat.add(group);
    const color = config.fur || coat, cream = config.bib || accent;
    const ink = '#282128', pink = '#efa2a2';
    const ball = new T.SphereGeometry(1,28,20);
    const materials = new Map(), eyes=[], legs=[], feelers=[];
    const vec = new T.Vector3(), up = new T.Vector3(0,1,0);
    const oval = (parent, c, x,y,z,w,h,d,angle=0) => {
      if (!materials.has(c)) materials.set(c, new T.ShaderMaterial({
        uniforms:{ink:{value:new T.Color(c)}},
        vertexShader:`varying float shade;
          void main(){
            shade=dot(normalize(normalMatrix*normal),vec3(-.36,.78,.5));
            gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
          }`,
        fragmentShader:`uniform vec3 ink;
          varying float shade;
          void main(){
            vec3 shadow=ink*vec3(.91,.89,.91);
            gl_FragColor=vec4(mix(shadow,ink,smoothstep(.025,.065,shade)),1.);
          }`
      }));
      const m = new T.Mesh(ball,materials.get(c));
      m.position.set(x,y,z); m.scale.set(w,h,d); m.rotation.z=angle; parent.add(m); return m;
    };
    function arm(parent,c,width) {
      const m=oval(parent,c,0,0,0,width,.5,width);
      return (a,b)=>{
        vec.subVectors(b,a); m.scale.y=vec.length()*.5+width*.4;
        m.quaternion.setFromUnitVectors(up,vec.normalize());
        m.position.lerpVectors(a,b,.5);
      };
    }
    const dog=species==='corgi', pig=species==='capybara', frog=species==='frog',
      spider=species==='spider', mouse=species==='hamster', chin=species==='chinchilla';
    const faceY = spider?1.58:frog?1.85:pig?2.01:2.04;
    const wide = frog?1.02:spider?.89:dog?.94:pig?.83:.92;
    const high = frog?.57:spider?.78:dog?.77:pig?.81:.83;
    const height = spider?.73:frog?.84:1.02;
    oval(belly,color,0,height,-.23,.92,height,.79);
    oval(belly,cream,0,height-.06,.15,.71,height*.84,.51);
    oval(face,color,0,0,0,wide,high,.72);
    if (spider) oval(belly,color,0,.91,-.86,.94,.86,.87);
    if (dog) {
      oval(face,cream,0,.18,.59,.15,.53,.135);
      oval(face,cream,0,-.27,.57,.56,.34,.22);
    }
    if(pig) {
      oval(face,'#815133',0,-.18,.53,.49,.39,.38);
      oval(face,'#f49832',0,.84,0,.29,.25,.29);
      oval(face,'#6d9455',.11,1.1,0,.16,.05,.08,.42);
    }
    if(frog) oval(face,cream,0,-.26,.13,.81,.32,.59);
    if(chin||mouse) oval(face,cream,0,-.25,.43,.55,.37,.34);
    const tail = chin ? oval(group,color,1,.71,-.55,.37,.86,.4,-.56) : null;
    for(const s of [-1,1]) {
      if(dog||mouse||chin||pig) {
        const h = dog?.60:chin?.51:pig?.2:.30, w=dog?.34:chin?.39:pig?.19:.32;
        const ey=dog?.59:chin?.64:.6, ex=dog?.61:.59;
        oval(face,color,s*ex,ey,-.075,w,h,.20,-s*.44);
        oval(face,pig?'#734b37':pink,s*ex,ey+.015,.017,w*.71,h*.73,.15,-s*.44);
      }
      if (mouse||chin) oval(face,cream,s*.49,-.26,.45,.39,.32,.25);
      const eyeX=spider?.28:frog?.52:pig?.48:.38;
      const eyeY=frog?.43:pig?.06:.055;
      const eyeZ=frog?.315:pig?.54:.65;
      if(frog) oval(face,color,s*eyeX,eyeY,.16,.39,.38,.37);
      const size = spider?.26:frog?.198:pig?.096:.145;
      const eye=new T.Group();eye.position.set(s*eyeX,eyeY,eyeZ); face.add(eye);
      if(frog||spider)oval(eye,'#fff9ec',0,0,.10,size*1.17,size*1.2,.121);
      oval(eye,config.eye||ink,0,0,frog||spider?.165:0,size,size*1.08,.112);
      oval(eye,'#ffffff',-size*.28,size*.36,frog||spider?.268:.10,size*.27,size*.27,.022);
      eyes.push(eye);
      if(spider) {
        oval(face,ink,s*.687,.15,.46,.102,.11,.10);
        oval(face,'#ffffff',s*.67,.193,.555,.03,.03,.015);
        const feeler=oval(face,cream,s*.34,.69,-.05,.057,.27,.057,-s*.38);
        feelers.push(feeler);
        for(let i=0;i<3;i++){
          const a=new T.Vector3(s*.54,.83,-.7+i*.48), b=new T.Vector3(s*(1.18+i*.09),1.13,-.94+i*.69);
          const c=new T.Vector3(s*(1.42+i*.04),.12,-1.06+i*.84);
          const joint=oval(belly,cream,b.x,b.y,b.z,.112,.112,.112);
          legs.push({a,b,c,joint,top:arm(belly,color,.094),tip:arm(belly,color,.083),i,s});
        }
      } else {
        oval(belly,frog?color:cream,s*.66,.16,.15,.34,.17,.46);
        oval(face,pink,s*(frog?.62:.54),frog?-.04:-.214,frog?.56:mouse||chin?.69:.56,.10,.047,.034);
      }
      if(!frog&&!spider){
        if(pig) oval(face,ink,s*.105,-.09,.90,.056,.041,.035);
        else oval(face,dog?ink:pink,0,-.137,.784,dog?.12:.084,.06,.062);
        oval(face,ink,s*.06,pig?-.35:-.25,pig?.876:.765,.078,.014,.018,s*.32);
      }
      const limb=arm(group,color,spider?.096:.144);
      const pad=oval(group,frog||spider?cream:dog?'#fffaee':pink,0,0,0,.19,.118,.206);
      const origin = new T.Vector3(s*.61,1.27,.28);
      legs.push({limb,pad,origin,paw:paws[s<0?'L':'R']});
    }
    if(frog)for(let j=-5;j<=5;j++)oval(face,ink,j*.05,-.136+j*j*.0024,.696-j*j*.001,.033,.015,.023,j*.082);
    if(config.hat==='crown') {
      oval(face,'#f2b542',0,.80,.12,.37,.115,.26);
      for(let n=-1;n<=1;n++)oval(face,'#ffd572',n*.235,.91,.13,.085,.19,.084,-n*.22);
    } else if(config.hat==='headphones') {
      for(const s of [-1,1])oval(face,'#456357',s*wide,.02,0,.155,.38,.29);
      for(let i=0;i<=22;i++) oval(face,'#669b87',wide*Math.cos(i*Math.PI/22),.88*Math.sin(i*Math.PI/22),-.08,.088,.085,.1);
    }
    return {
      update(t) {
        const breath=1+Math.sin(S.phase)*.021, low=S.loaf||0, peek=S.edgePeekBlend||0;
        belly.visible=peek<.94;
        belly.scale.y=breath*(1-low*.4);
        face.position.set(head.position.x,(faceY+(breath-1)*1.8)*(1-low*.43),.11+low*.3);
        face.rotation.copy(head.rotation);face.rotation.y+=S.gazeX*.16;
        face.scale.setScalar(config.size||1);
        for(const m of eyes)m.scale.y=Math.max(.075,1-S.lid*.95);
        for (const l of legs) {
          if(l.limb){
            l.origin.y=face.position.y*.62;
            l.pad.position.copy(l.paw.pos);
            l.limb(l.origin,l.pad.position);
            l.pad.visible=peek<.95;
          } else {
            l.b.y=1.1+Math.sin(t*.003+l.s+l.i)*.061;
            l.joint.position.copy(l.b); l.top(l.a,l.b); l.tip(l.b,l.c);
          }
        }
        if(tail)tail.rotation.z=-.61+Math.sin(S.phase)*.20;
        for(const f of feelers)f.rotation.z=Math.sin(S.phase*2)*.1-Math.sign(f.position.x)*.34;
      },
      destroy(){cat.remove(group);ball.dispose();materials.forEach(m=>m.dispose())}
    };
  };
})();
