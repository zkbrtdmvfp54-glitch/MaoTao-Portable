// Shared by the companion, website and independent local editor.
(() => {
  const key = 'maotao.applied.v1';
  const themes = [
    ['糖霜彩虹','#fffafa','#92ccff','#b89cf7','#ff83ad','round','prism'],
    ['奶油拿铁','#38271e','#fff6de','#eec999','#ffa433','soft','coffee'],
    ['粉樱汽水','#ffcadd','#fff2fc','#ffcadf','#ff759a','round','dessert'],
    ['薄荷庭院','#334c45','#eff1de','#97c5aa','#efad56','soft','matcha'],
    ['深海信号','#152943','#27516c','#428694','#76faff','square','fish'],
    ['复古街机','#962b34','#f5e7d5','#dabd9c','#d03741','square','none'],
    ['黑莓霓虹','#151325','#332947','#503d6e','#fc4da4','soft','none'],
    ['蓝莓牛奶','#829ada','#edf1ff','#bdceff','#6b6ad9','round','paw']
  ];
  const theme = i => {
    const [,shell,main,mods,accent,shape,charm]=themes[i];
    return {theme:i,shell,main,mods,accent,shape,charm,rainbow:i===0,multi:i===0,ambient:true,
      light:['ripple','sweep','ripple','pulse','ripple','hit','sweep','pulse'][i],
      shine:['#ad8fff','#ffd375','#ff739a','#8bd8a4','#64f0ff','#ff7d52','#f949b6','#aeacff'][i],
      keys:{},icons:{}};
  };
  // "tail" already stores plume size in maotao/1. Keep it separate from paint.
  const paintFields={head:'head',body:'body',tail:'tailPaint',armL:'armL',armR:'armR'};
  const paintSlots=Object.keys(paintFields);
  const hasPaint=data=>Object.values(paintFields).some(field=>data[field]);
  function defaults(){
    return {species:'cat',studio:null,boardOnly:false,nativeHat:false,coat:'silvertabby',length:'long',volume:100,ruff:100,tail:100,chest:100,crownFur:100,groom:'soft',furStyle:'fluffy',
      headSize:100,eyeSize:100,earSize:100,bodyW:100,eyeStyle:'auto',eyeColor:'auto',hat:'none',
      fur:'#d2d7dd',bib:'#fffaf0',stripe:'#72798b',pattern:'tabby',eye:'#261e20',
      head:'',body:'',tailPaint:'',armL:'',armR:'',layout:'65',leftMouse:false,mugStyle:'auto',mugColor:'auto',nativeBoard:false,...theme(0),strength:80};
  }
  // Decode plain data only. No HTML, remote textures or arbitrary object merges.
  const finishes={
    cranberry:['#ae1925','#d62533','#eaf4e8','#d60f24'],
    ribbon:['#ff989d','#ffd3d2','#fffdf9','#ff9b99'],
    taro:['#9f7aae','#e3ccf0','#fffefd','#f2979d'],
    floss:['#ffdde1','#ffb3b7','#fffefa','#ffafb0'],
    frost:['#e4f3ff','#c4e3ff','#95b8d3','#b7c9dc']
  };
  const enumerations={
    species:['cat'],length:['auto','long','short'],groom:['smooth','soft','plush'],furStyle:['velvet','fluffy','cards'],
    eyeStyle:['auto','round','ring','slit','cat','star','sleepy'],
    eyeColor:['auto','gold','amber','emerald','blue','odd','violet','rose'],
    hat:['none','crown','headphones','shades','beret','wizard','fish','halo','sprout','star','retro','glasses','ribbon'],
    pattern:[...Object.keys(finishes),'plain','tabby','spots','points','tuxedo','calicoPatches','shaded','vanCap'],
    mugStyle:['auto','paw','berry','matcha','ocean','cocoa','night',...Object.keys(window.MaoCollectibles?.desk || {})],
    layout:['65','104'],shape:['round','soft','square'],charm:['none','paw','matcha','fish','strawberry','bow','prism','dessert','coffee'],
    light:['off','ripple','pulse','hit','sweep']
  };
  const hex=v=>typeof v==='string' && /^#[0-9a-f]{6}$/i.test(v);
  // The original desktop paint editor has separate iris, pattern and morphology controls.
  // Copy a closed set of visual fields. Account labels, filenames and preferences never cross over.
  const studioColors=['calicoColor','innerColor','noseColor','eyeLeft','eyeRight','blushColor','lineColor'];
  const studioFlags=['tabby','spots','vanCap','lightMuzzle','lightBib','tuxedo','whiteSocks','calicoPatches','points','showInnerEar','showNoseMouth','blushEnabled','shaded','earTufts'];
  const studioRanges={blushStrength:[0,1],furScale:[0,1.4],faceSpread:[0,100],sockHeight:[0,100],
    patternIntensity:[0,100],headW:[.82,1.25],earSpread:[.8,1.3],eyeSpread:[.8,1.25],eyeTilt:[-.35,.45],tailThick:[.65,1.45]};
  const studioEnums={facePattern:['auto','none','bicolor_v','colorpoint','bangs_center','bangs_side','calico_face','cow_patch','tabby_mask'],
    bodyPattern:['auto','none','saddle','shaded_back','tuxedo_bib','tabby_mackerel','calico','tortie'],
    tailPattern:['auto','none','tip','rings','bicolor']};
  const shapeRanges={headSize:[80,130],bodyW:[78,125],earSize:[75,145],eyeSize:[80,135]};
  function studioDetails(source){
    if(!source||typeof source!=='object')return null;
    const out={};
    for(const k of studioColors)if(hex(source[k]))out[k]=source[k];
    for(const k of studioFlags)if(typeof source[k]==='boolean')out[k]=source[k];
    for(const [k,[lo,hi]] of Object.entries(studioRanges)){
      if(Number.isFinite(source[k]))out[k]=Math.max(lo,Math.min(hi,source[k]));
    }
    for(const [k,list] of Object.entries(studioEnums))if(list.includes(source[k]))out[k]=source[k];
    return Object.keys(out).length?out:null;
  }
  function fromStudio(source,prefs={}){
    const data={...defaults(),coat:'custom',length:source.longHair?'long':'short',furStyle:source.furStyle,
      eyeStyle:prefs.eyeStyle,hat:prefs.accessory,fur:source.fur,bib:source.chestColor,stripe:source.patternColor,
      pattern:'plain',studio:studioDetails(source)};
    for(const k of Object.keys(shapeRanges))data[k]=Math.round(100*(source[k]||1));
    for(const [slot,k] of Object.entries(paintFields))data[k]=source.paintLayers?.[slot]||'';
    return decode({format:'maotao/1',data},['custom']);
  }
  function decode(raw,coats){
    if(!raw || raw.format!=='maotao/1' || !raw.data || typeof raw.data!=='object')throw Error('请选择毛桃创作台导出的方案');
    const d=defaults(), o=raw.data;
    for(const k of Object.keys(d)){
      const v=o[k];
      if(k==='studio'){if(o.coat==='custom')d.studio=studioDetails(v)}
      else if(enumerations[k]){if(enumerations[k].includes(v))d[k]=v}
      else if(k==='mugColor'){if(hex(v))d[k]=v}
      else if(k==='coat'){if(coats.includes(v))d[k]=v}
      else if(k==='theme'){if(Number.isInteger(v)&&themes[v])d[k]=v}
      else if(Object.values(paintFields).includes(k)){
        if(typeof v==='string' && v.length<1600000 && /^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(v))d[k]=v;
      }else if(k==='keys'||k==='icons'){
        for(const [code,c] of Object.entries(v||{})){
          if(/^[A-Z][A-Za-z0-9]{0,22}$/.test(code)&&(k==='keys'?hex(c):['paw','heart','star'].includes(c)))d[k][code]=c;
        }
      }else if(typeof d[k]==='number' && Number.isFinite(v)){
        const [min,max]=k==='strength'?[0,100]:['volume','ruff','tail','chest','crownFur'].includes(k)?[50,150]:shapeRanges[k]||[80,120];
        d[k]=Math.min(max,Math.max(min,v));
      }else if(hex(d[k])&&hex(v)||typeof d[k]==='boolean'&&typeof v==='boolean')d[k]=v;
    }
    return d;
  }
  // Keep keyboard settings separate from the editor's unsaved pet draft.
  const keyboardFields=['layout','leftMouse','mugStyle','mugColor','strength',...Object.keys(theme(0))];
  function withKeyboard(previous,source,coats){
    let pet;
    if(previous?.format==='maotao/1' && previous.data && !previous.data.boardOnly){
      pet=decode(previous,coats);
    }
    const data=pet||{...defaults(),boardOnly:true};
    data.nativeBoard=false;
    for(const field of keyboardFields)data[field]=source[field];
    return decode({format:'maotao/1',data},coats);
  }
  function useNativeHat(){
    try{
      const saved=JSON.parse(localStorage.getItem(key));
      if(!saved?.data||saved.data.boardOnly||saved.data.nativeHat)return;
      saved.data.nativeHat=true;
      localStorage.setItem(key,JSON.stringify(saved));
    }catch{}
  }
  function useNativeBoard(){
    try{
      const saved=JSON.parse(localStorage.getItem(key));
      if(!saved?.data||saved.data.nativeBoard)return;
      if(saved.data.boardOnly)localStorage.removeItem(key);
      else{
        saved.data.nativeBoard=true;
        localStorage.setItem(key,JSON.stringify(saved));
      }
    }catch{}
  }
  function bind(api,reset,onApply){
    if(!api?.design)return;
    let active=null,saved=false;
    function preview(d,fromStorage=false){
      api.design.apply(api,d,true);
      active=d;saved=fromStorage;
      onApply?.(d);
    }
    function clear(forget=false){
      if(forget && saved)try{localStorage.removeItem(key)}catch{}
      active=null;saved=false;api.design.clear(api);
    }
    // A user-selected native coat replaces the applied pet, not its keyboard.
    // Gallery previews are temporary and never overwrite the saved design.
    function keepKeyboard(){
      if(!active||!saved||active.nativeBoard)return false;
      if(active.boardOnly)return true;
      const board=withKeyboard(null,active,api.coats);
      try{localStorage.setItem(key,JSON.stringify(window.MaoDesign.encode(board)))}
      catch{return false}
      clear();preview(board,true);return true;
    }
    function patchDesk(patch){
      if(!active||!saved)return;
      if(patch.nativeBoard&&active.boardOnly){clear(true);return}
      const next={...active,...patch};
      try{localStorage.setItem(key,JSON.stringify(window.MaoDesign.encode(next)))}catch{return}
      if(patch.nativeBoard)clear();
      active=next;saved=true;
    }
    function read(){
      try{
        const data=localStorage.getItem(key);
        if(data){
          const d=decode(JSON.parse(data),api.coats);
          if(active && ((d.nativeBoard&&!active.nativeBoard)||(d.nativeHat&&!active.nativeHat))){clear();reset?.()}
          preview(d,true);
        }else if(active){
          clear();reset?.();
        }
      }catch(e){console.warn('无法读取本地创作方案',e)}
    }
    const change=e=>{if(e.key===key||e.key===null)read()};
    window.addEventListener('storage',change);read();
    api.design.unbind=()=>window.removeEventListener('storage',change);
    return {
      preview,clear,keepKeyboard,patchDesk,
      get active(){return Boolean(active)},
      get boardOnly(){return Boolean(active?.boardOnly)},
      get data(){return active},
      refresh(){if(saved)read()}
    };
  }
  window.MaoDesign={fromStudio,paintFields,hasPaint,key,themes,theme,defaults,decode,bind,keyboardFields,withKeyboard,useNativeBoard,useNativeHat,encode:data=>({format:'maotao/1',data})};

  window.makeMaoDesign=ctx=>{
    const {T,cat,headMesh,bodyMesh,camera,renderer,layout,P,applyShape,unit,roundedSlab}=ctx;

    const view={mode:'',yaw:0,pitch:.28,zoom:1,spin:false};
    const keep=new Map(),geometry=new Map(),decor=[],waves=[],cache={};
    let baseShape,style,oldCat,prevTime=0,slotToken=0;
    function release(){
      for(const m of decor){m.parent?.remove(m); m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose()}
      decor.length=0;waves.length=0;
    }
    function trim(parent,geo,c,x,y,z,opacity=1){
      const m=new T.Mesh(geo,new T.MeshBasicMaterial({toneMapped:false,color:c,transparent:opacity<1,opacity,depthWrite:opacity===1,side:T.DoubleSide}));
      parent.add(m);decor.push(m);m.position.set(x,y,z);return m;
    }
    function bead(parent,c,x,y,z,w,h,d){
      const m=trim(parent,new T.SphereGeometry(1,18,12),c,x,y,z);
      m.scale.set(w,h,d);return m;
    }
    function sticker(k,id,c){
      if(!id)return;
      const shape=new T.Shape();
      if(id==='paw'){
        bead(k.mesh,c,0,.052,.013,.032,.012,.023);
        for(let i=-1;i<2;i++)bead(k.mesh,c,.03*i,.052,-.024+.009*Math.abs(i),.012,.009,.014);
        return;
      }
      if(id==='star'){
        for(let i=0;i<10;i++){
          const a=i*Math.PI/5, r=i%2?.021:.048;
          shape[i?'lineTo':'moveTo'](r*Math.sin(a),r*Math.cos(a));
        }
        shape.closePath();
      }else{
        shape.moveTo(0,-.038);
        for(const s of [1,-1]){
          if(s===1)shape.bezierCurveTo(.094,.018,.025,.063,0,.021);
          else shape.bezierCurveTo(-.025,.063,-.094,.018,0,-.038);
        }
      }
      trim(k.mesh,new T.ShapeGeometry(shape),c,0,.061,0).rotation.x=-Math.PI/2;
    }
    // A continuous rounded profile runs from the stem through the lip to a shallow dish.
    function profile(width,depth,radius,rings){
      const positions=[],finish=[],indices=[],n=32;
      for(const [j,[inset,y,shade,milk]] of rings.entries()){
        const x=width*.5-inset,z=depth*.5-inset;
        const r=Math.max(.001,Math.min(x,z,radius-inset));
        for(let i=0;i<n;i++){
          const q=Math.floor(i/8),a=(q+(i%8)/7)*Math.PI*.5;
          const dx=q===0||q===3?1:-1,dz=q<2?1:-1;
          positions.push(dx*(x-r)+Math.cos(a)*r,y,dz*(z-r)+Math.sin(a)*r);
          finish.push(shade,milk);
          if(!j)continue;
          const a0=(j-1)*n+i,a1=(j-1)*n+(i+1)%n;
          indices.push(a0,a0+n,a1,a1,a0+n,a1+n);
        }
      }
      const a=(rings.length-1)*n;
      for(let i=1;i<n-1;i++)indices.push(a,a+i+1,a+i);
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      g.setAttribute('finish',new T.Float32BufferAttribute(finish,2));
      g.setIndex(indices);g.computeVertexNormals();return g;
    }
    function coating(){
      const color=new T.Color();
      const mat=new T.ShaderMaterial({
        uniforms:{tint:{value:color},alpha:{value:1}},
        vertexShader:`
          attribute vec2 finish;
          varying vec2 f;
          void main(){
            f=finish;
            gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
          }`,
        fragmentShader:`
          uniform vec3 tint;
          uniform float alpha;
          varying vec2 f;
          void main(){
            // Inked bands baked into the profile keep colors stable when orbiting.
            float milk=f.y;
            vec3 pigment=mix(tint,vec3(1.,.994,.975),milk);
            float band=.86+.086*smoothstep(.76,.88,f.x)+.054*smoothstep(.94,1.,f.x);
            gl_FragColor=vec4(pigment*band,alpha);
          }`
      });
      mat.color=color;return mat;
    }
    function keycap(k,d){
      if(!keep.has(k)){
        keep.set(k,[k.mesh.geometry,k.skirt.geometry,k.base,k.mesh.material,k.skirt.material]);
        k.mesh.material=coating();k.skirt.material=coating();
      }
      const kind=d.shape;
      const id=[k.kw,k.kd,kind,d.theme].join('/');
      if(!geometry.has(id)){
        const radius=kind==='round'?.089:kind==='soft'?.066:.029;
        const sweet=d.theme===2, candy=d.theme===0, cream=d.theme===1;
        const white=candy?.88:sweet?.12:cream?.025:.08;
        const top=profile(k.kw,k.kd,radius,[
          [.012,-.010,.91,.02],[.010,.004,.94,.02],[.010,.033,.94,.02],
          [.010,.034,1,white],[.011,.049,1,white],[.015,.055,1,white],
          [.022,.055,1,white],[.026,.055,1,candy?.05:sweet?.43:.36],
          [.045,.054,1,candy?.05:sweet?.43:.36]
        ]);
        const collar=profile(k.kw,k.kd,radius,[
          [.010,-.045,.74,.12],[.005,-.038,.91,cream?.72:.18],[.005,-.012,.91,cream?.72:.18],
          [.008,-.007,1,cream?.72:.24],[.023,-.005,1,.24]
        ]);
        geometry.set(id,[top,collar]);
      }
      [k.mesh.geometry,k.skirt.geometry]=geometry.get(id);
      for(const m of [k.mesh.material,k.skirt.material]){
        m.transparent=d.theme===2;m.uniforms.alpha.value=m.transparent?.89:1;
      }
      if(k.legend)k.legend.visible=false;
    }
    const motions=[],reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rims=new Map(),white=new T.Color('#fffefe');
    function cylinder(parent,c,x,y,z,rt,rb,h){
      return trim(parent,new T.CylinderGeometry(rt,rb,h,32),c,x,y,z);
    }
    function flower(parent,x,z,r){
      for(let i=0;i<5;i++){
        const a=i*2*Math.PI/5;
        bead(parent,'#fd678e',x+Math.cos(a)*r,.064,z+Math.sin(a)*r,r*.96,.008,r*.72).rotation.y=-a;
      }
      bead(parent,'#ffe1a0',x,.071,z,r*.72,.007,r*.72);
    }
    function cake(base,x,z){
      cylinder(base,'#fac781',x,.091,z,.103,.098,.128);
      cylinder(base,'#fff9ee',x,.107,z,.104,.104,.03);
      cylinder(base,'#fff9ee',x,.159,z,.107,.107,.033);
      for(let i=0;i<9;i++){
        const a=i*2*Math.PI/9;
        bead(base,'#fffaf6',x+Math.sin(a)*.075,.181,z+Math.cos(a)*.075,.03,.025,.03);
      }
      bead(base,'#fa466e',x,.207,z,.043,.048,.046);
      bead(base,'#99bc82',x-.014,.249,z,.032,.01,.018).rotation.z=-.4;
    }
    function cup(base,x,z){
      cylinder(base,'#f5ae50',x,.036,z,.129,.114,.023);
      cylinder(base,'#ffebcb',x,.05,z,.112,.098,.012);
      cylinder(base,'#fff4db',x,.119,z,.093,.073,.134);
      cylinder(base,'#693b26',x,.187,z,.08,.08,.005);
      trim(base,new T.TorusGeometry(.047,.013,8,24),'#ffebce',x-.091,.127,z);
      for(const s of [-1,1])bead(base,'#fff0da',x+s*.015,.192,z,.021,.004,.037).rotation.y=s*.53;
      for(let i=0;i<4;i++){
        const m=bead(base,'#f4e3cb',x,.2,z,.018,.016,.018);
        m.material.transparent=true;m.material.depthWrite=false;m.visible=false;
        motions.push(t=>{
          m.visible=true;
          const f=(t*.00052+.25*i)%1;
          m.position.set(x+.038*Math.sin(6*f+i),.216+f*.32,z+.016*Math.sin(5*f));
          m.scale.setScalar(.010+f*.023);m.material.opacity=Math.sin(f*Math.PI)*.78;
        });
      }
    }
    function gems(base,x,z){
      for(let i=0;i<3;i++){
        const m=trim(base,new T.OctahedronGeometry(.061),['#6cddfa','#ffd354','#ffa0ca'][i],x,.156,z);
        m.position.x+=(i-1)*.071;m.position.y+=i*.05;
        motions.push(t=>{
          const f=t*.0013+2.094*i;
          m.position.set(x+.067*Math.sin(f),.2+.09*Math.sin(f*2+i),z+.05*Math.cos(f));
          m.rotation.y=f;m.scale.y=1.5;
        });
      }
    }
    function ambience(b,d,w,h){
      const base=b.base,x=w*.5+.046,z=h*.5+.058;
      if(d.charm==='bow'||d.charm==='dessert'){
        for(const s of [-1,1]){
          bead(base,d.accent,x+s*.083,.133,z,.099,.046,.069).rotation.z=s*.26;
          trim(base,new T.BoxGeometry(.051,.146,.023),d.accent,x+s*.052,.055,z+.051).rotation.z=s*.46;
          bead(base,'#ffbad0',x+s*.096,.16,z,.056,.023,.029).rotation.z=s*.26;
        }
        bead(base,'#fff0e9',x,.14,z+.042,.054,.052,.051);
      }
      if(d.charm==='coffee'){cup(base,-x,z);cake(base,x,z)}
      if(d.charm==='dessert')cake(base,-x,z);
      if(d.charm==='prism')gems(base,-x,z);
      if(d.theme===1){
        trim(base,roundedSlab(w*.68,.021,.009,.026),d.accent,0,.038,z+.04);
        trim(base,roundedSlab(w*.21,.022,.009,.014),'#fff4b2',0,.045,z+.041);
      }else{
        for(let i=0;i<=14;i++){
          const c=d.rainbow?new T.Color().setHSL(i/14,.85,.78):new T.Color(d.accent);
          const dot=bead(base,c,w*(i/14-.5),.046,z+.042,.021,.021,.014);
          motions.push(t=>dot.material.color.copy(c).lerp(white,.32+.31*Math.sin(t*.003+i*.67)));
        }
      }
      if(!d.ambient||reduced)return;
      for(let i=0;i<14;i++){
        const side=i%2?1:-1,phase=i*2.39996;
        const petal=d.theme===2||d.theme===3;
        const c=d.rainbow?new T.Color().setHSL(i/14,.95,.79):[d.accent,d.main,'#ffde97'][i%3];
        const m=petal?bead(base,d.theme===2?['#ff81a7','#ffb3c7','#ffcadd'][i%3]:'#89c68b',0,0,0,.035,.007,.018):
          trim(base,new T.OctahedronGeometry(.024),c,0,0,0);
        m.material.transparent=true;m.material.depthWrite=false;
        motions.push(t=>{
          const f=(t*(.00025+.00002*(i%4))+i*.618)%1;
          const dx=Math.sin(t*.0016+phase),dz=Math.cos(t*.0011+phase);
          const edge=i%3===0;
          m.position.set((edge?side*(x-.04):Math.sin(phase)*x)+dx*.071,
            .11+(petal?1-f:f)*.54,(edge?Math.sin(phase)*z:side*(z-.048))+.044*dz);
          m.rotation.set(petal?dx*.8:0,t*.002+phase,petal?dz:0);
          if(!petal)m.scale.set(.77,1.46+dx*.28,.77);
          m.material.opacity=Math.sin(Math.PI*f)*.91;
        });
      }
    }
    function board(d){
      release();motions.length=0;
      const b=layout(),w=b.totalUnits*unit,h=b.totalRows*unit;
      if(view.mode){
        const sheet=document.createElement('canvas');sheet.width=512;sheet.height=256;
        const g=sheet.getContext('2d');
        g.filter='blur(3px)';g.fillStyle='rgba(62,45,30,.16)';
        g.beginPath();g.roundRect(36,39,440,178,17);g.fill();
        const shadow=trim(b.base,new T.PlaneGeometry((w+.24)*1.16,(h+.18)*1.42),'#ffffff',.047,-.032,.065,.98);
        shadow.material.map=new T.CanvasTexture(sheet);shadow.rotation.x=-Math.PI/2;
      }
      for(const [name,obj] of Object.entries(b.charms))obj.visible=name===d.charm;
      const rim=b.base.children[0];
      if(!rims.has(b))rims.set(b,[rim.material.color.clone(),rim.position.y,b.base.material.toneMapped,b.plate.material.toneMapped]);
      b.base.material.toneMapped=b.plate.material.toneMapped=false;
      b.base.material.color.set(d.shell);
      rim.material.color.set(d.rainbow?'#d0d9fa':d.accent);rim.position.y=-.018;
      b.plate.material.color.set(d.shell).multiplyScalar(d.theme===1?.85:.975);
      ambience(b,d,w,h);
      for(const k of b.keys.values()){
        keycap(k,d);
        k.mesh.userData.code=k.code;
        const special=['Escape','Enter','Space'].includes(k.code);
        const color=new T.Color(special?d.accent:k.kw>unit*1.1?d.mods:d.main);
        if(d.rainbow){
          const p=k.ox/w+.5;
          color.setHSL((1.56+.82*(p-.42)-.048*k.row)%1,.84,k.kw>unit*1.1?.86:.78);
          if(k.code==='Space')color.set('#a0f3b4');
          if(k.code==='Escape')color.set('#ff7197');
        }else if(d.theme===1&&!special){
          color.lerp(new T.Color('#ffba43'),Math.pow(k.ox/w+.5,2)*.7);
        }else if(d.theme===2&&!special){
          color.lerp(new T.Color('#ff92b4'),.16+.4*(k.ox/w+.5));
        }
        k.base=d.keys[k.code]?new T.Color(d.keys[k.code]):color;
        if(d.icons[k.code])sticker(k,d.icons[k.code],d.accent);
        else if(d.theme===2&&special)flower(k.mesh,0,0,.023);
        else if(d.theme===1&&k.code==='Space'){
          trim(k.mesh,roundedSlab(k.kw*.73,.027,.012,.006),'#f48e22',0,.056,0);
          trim(k.mesh,roundedSlab(k.kw*.26,.028,.012,.008),'#fff2cf',0,.057,0);
        }else if(k.code==='Escape')sticker(k,'heart','#fff7ea');
      }
    }
    function wave(k,t){
      let m=waves.find(m=>!m.visible);
      if(!m&&waves.length<7){
        m=trim(layout().group,new T.RingGeometry(.73,1,80),style.shine,0,.219,0,.25);
        m.rotation.x=-Math.PI/2;m.renderOrder=8;waves.push(m);
      }
      if(!m){m=waves.shift();waves.push(m)}
      if(style.rainbow&&style.multi)m.material.color.copy(k.base);
      else m.material.color.set(style.shine);
      m.visible=true;m.position.set(k.x,.219,k.z);m.userData.start=t;
    }
    const action=new WeakMap(),glow=new T.Color();
    function lights(t){
      if(!style||!layout().group.visible)return;
      const s=style.strength/100,lit=style.light!=='off';
      if(!reduced&&style.ambient)for(const f of motions)f(t);
      glow.set(style.shine);
      for(const k of layout().keys.values()){
        let a=action.get(k);
        if(!a){a={last:-1,down:false,at:-1e6,release:-1e6};action.set(k,a)}
        const strike=k.struckAt||0;
        if(strike&&t-strike<250&&a.last!==strike){
          a.at=t;a.last=strike;
          if(style.light==='ripple'&&!reduced)wave(k,t);
        }
        if(a.down&&!k.down)a.release=t;
        a.down=k.down;
        const age=t-a.at,release=t-Math.max(a.release,a.at+48);
        const travel=reduced?Number(k.down):k.down||age<48?Math.min(1,age/29):Math.exp(-release/54)*Math.cos(release*.041);
        k.mesh.position.y=.145-.041*travel;
        const level=k.down?1:Math.max(0,1-age/305);
        k.mesh.material.color.copy(k.base);
        if(lit){
          let amount=level*.54;
          if(!reduced&&style.light==='pulse')amount+=.16+.14*Math.sin(t*.0024+k.x*2);
          if(!reduced&&style.light==='sweep'){
            const p=(t*.00034+k.ox/(layout().totalUnits*unit)*.68+k.row*.021)%1;
            amount+=Math.pow(Math.max(0,Math.cos(p*Math.PI*2)),14)*.42;
          }
          if(amount>0)k.mesh.material.color.lerp(glow,s*amount);
          if(level>0)k.mesh.material.color.lerp(white,level*.30*s);
        }
        k.skirt.material.color.copy(k.mesh.material.color);
      }
      for(const m of waves){
        const f=Math.max(0,(t-m.userData.start)/850);
        m.visible=style.light==='ripple'&&f<1;
        if(m.visible){
          m.scale.setScalar(.07+1.18*(1-(1-f)**2));
          m.material.opacity=.55*s*(1-f);
        }
      }
    }
    function changed(k,value){
      const sig=JSON.stringify(value);
      if(cache[k]===sig)return false;
      cache[k]=sig;return true;
    }
    function paint(api,d){
      const token=++slotToken;
      for(const slot of paintSlots){
        const src=d[paintFields[slot]];
        if(!src){api.setLivePaintCanvas(slot,null);continue}
        const img=new Image();
        img.onload=()=>{
          if(token!==slotToken)return;
          const el=document.createElement('canvas');el.width=el.height=512;
          el.getContext('2d').drawImage(img,0,0,512,512);
          api.setLivePaintCanvas(slot,el);
        };
        img.src=src;
      }
    }
    function apply(api,d,force=false,live=false){
      if(force)for(const k of Object.keys(cache))delete cache[k];
      if(!d.boardOnly||live){
        const customCat={fur:d.fur,patternColor:d.stripe,chestColor:d.bib,tabby:false,longHair:d.length==='long'};
        if(d.studio)Object.assign(customCat,studioDetails(d.studio));
        if(Object.hasOwn(finishes,d.pattern)){
          const [ear,inner,iris,nose]=finishes[d.pattern];
          Object.assign(customCat,{finish:d.pattern,ear,innerColor:inner,noseColor:nose,
            eyeLeft:iris,eyeRight:iris,pupil:d.eye,lineColor:d.stripe,whiteSocks:true,
            lightBib:true,lightMuzzle:true,blushEnabled:false,sockHeight:22});
        }else if(d.pattern!=='plain')customCat[d.pattern]=true;
        const skin={coat:d.coat,furLength:d.length,furStyle:d.furStyle,eyeColor:d.eyeColor,eyeStyle:d.eyeStyle};
        if(!d.nativeHat||live)skin.accessory=d.species==='cat'?d.hat:'none';
        if(d.coat==='custom')skin.customCat=customCat;
        const newSkin=changed('skin',skin);
        if(newSkin){
          api.setOptions(skin);baseShape={...P};
        }
        // The editor owns live canvases. Only external previews decode saved PNGs.
        if(!live){
          const painted=changed('paint',paintSlots.map(slot=>d[paintFields[slot]]));
          if(newSkin||painted)paint(api,d);
        }
        const shaped=changed('shape',[d.headSize,d.eyeSize,d.earSize,d.bodyW,d.volume,d.ruff,d.tail,d.chest,d.crownFur,d.groom]);
        if(newSkin||shaped){
          for(const k of ['headSize','earSize','eyeSize','bodyW'])P[k]=baseShape[k]*d[k]/100;
          const length=(stack,n)=>stack.mats.forEach(m=>m.uniforms.uMaxLen.value=n);
          ctx.headGroom.volume=d.volume/100;length(ctx.bodyFurStack,.238*d.ruff/100);
          ctx.plume.volume=d.tail/100;
          ctx.headGroom.fringe=({smooth:.38,soft:1,plush:1.32})[d.groom]??1;
          ctx.headGroom.chest=d.chest/100;
          ctx.headGroom.crown=d.crownFur/100;
          applyShape();
          ctx.earFluffDecks.forEach(stack=>length(stack,.116*d.volume/100));
        }
      }
      if(d.nativeBoard&&!live){style=null;return}
      if(changed('setup',[d.leftMouse,d.mugStyle,d.mugColor,d.shell])){
        api.setOptions({leftMouse:!!d.leftMouse,mugStyle:d.mugStyle,mugColor:d.mugColor});
      }
      if(changed('board',[d.theme,d.ambient,d.layout,d.leftMouse,d.shell,d.main,d.mods,d.accent,d.shape,d.rainbow,d.keys,d.icons,d.charm])){
        api.setLayout(d.layout);api.setOptions({keyboardNeon:false});
        board(d);
      }
      style=d;
    }
    function before(t){
      if(!style)return;
      lights(t);
      if(!view.mode)return;
      const kb=view.mode==='keyboard',l=layout();
      oldCat=cat.visible;cat.visible=!kb;
      // Move the keyboard out of the way for a clear view under the paws.
      if(!kb&&view.pitch<-.15)l.group.visible=false;
      if(view.spin)view.yaw+=Math.min(60,t-prevTime)*.00044;
      prevTime=t;
      const x=kb?(l.base.position.x+ctx.mouseGroup.position.x*.13)*.86:l.base.position.x*.62,y=kb?.12:view.soles?.18:1.08,z=kb?l.base.position.z-.26:view.soles?.32:.56;
      const width=l.totalUnits*unit, compact=renderer.domElement.clientHeight<400;
      const fit=kb?Math.max((compact?2.36:2.95)+Math.abs(Math.sin(view.yaw))*(width-.98),(width+1.77)/camera.aspect,Math.abs(Math.cos(view.pitch))*(compact?.68:1.05)+2.02)
        :Math.max(compact?5.55:4.85,(width+1.72)/camera.aspect);
      const r=fit/(2*Math.tan(camera.fov*Math.PI/360))/view.zoom;
      camera.zoom=1;camera.position.set(x+r*Math.cos(view.pitch)*Math.sin(view.yaw),y+r*Math.sin(view.pitch),z+r*Math.cos(view.pitch)*Math.cos(view.yaw));
      camera.lookAt(x,y,z);camera.updateProjectionMatrix();
    }
    function after(){
      if(!style)return;
      if(view.mode)cat.visible=oldCat;

    }
    const surfaces={head:headMesh,body:bodyMesh,tail:ctx.tail,armL:ctx.paws.L.core,armR:ctx.paws.R.core};
    const ray=new T.Raycaster();
    function pick(e,keys){
      const b=renderer.domElement.getBoundingClientRect();
      ray.setFromCamera({x:2*(e.clientX-b.left)/b.width-1,y:1-2*(e.clientY-b.top)/b.height},camera);
      const hit=ray.intersectObjects(keys?[...layout().keys.values()].map(k=>k.mesh):Object.values(surfaces),false)[0];
      if(!hit)return;
      if(keys)return layout().keys.get(hit.object.userData.code);
      const slot=paintSlots.find(id=>surfaces[id]===hit.object);
      let u=hit.uv.x;
      // A tube's last triangle shares vertices with the first ring column.
      // Interpolate around the seam instead of passing through the whole map.
      if(slot!=='head'&&slot!=='body'){
        const {geometry}=hit.object, face=hit.face;
        const coords=[face.a,face.b,face.c].map(i=>geometry.attributes.uv.getX(i));
        if(Math.max(...coords)-Math.min(...coords)>.5){
          const point=hit.object.worldToLocal(hit.point.clone());
          const weights=T.Triangle.getBarycoord(point,...[face.a,face.b,face.c].map(i=>
            new T.Vector3().fromBufferAttribute(geometry.attributes.position,i)),new T.Vector3());
          u=coords.reduce((sum,x,i)=>sum+(x||1)*weights.getComponent(i),0)%1;
        }
      }
      return {slot,u,v:1-hit.uv.y};
    }
    function clear(api){
      style=null;slotToken++;release();motions.length=0;
      for(const [b,[color,y,baseTone,plateTone]] of rims){
        b.base.children[0].material.color.copy(color);b.base.children[0].position.y=y;
        b.base.material.toneMapped=baseTone;b.plate.material.toneMapped=plateTone;
      }
      for(const [k,[mesh,skirt,base,topMat,skirtMat]] of keep){
        k.mesh.material.dispose();k.skirt.material.dispose();
        k.mesh.material=topMat;k.skirt.material=skirtMat;
        k.mesh.geometry=mesh;k.skirt.geometry=skirt;k.base=base;if(k.legend)k.legend.visible=true;
      }
      keep.clear();rims.clear();
      if(api)for(const slot of paintSlots)api.setLivePaintCanvas(slot,null);
      ctx.plume.volume=1;
      ctx.headGroom.fringe=ctx.headGroom.chest=ctx.headGroom.crown=1;
      for(const k of Object.keys(cache))delete cache[k];
    }
    return {view,keys:()=>layout().keys.values(),apply,before,after,pick,clear,
      coats:ctx.coats.map(({id,name,fur,stripe,chest})=>({id,name,fur,stripe,chest})),
      destroy(){this.unbind?.();clear();geometry.forEach(pair=>pair.forEach(g=>g.dispose()))}
    };
  };
})();
