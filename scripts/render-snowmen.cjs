// Offline 3D asset bake. The desktop overlay only draws the finished sprites,
// even with several snowmen on screen. Requires playwright-core and Chrome.
const path=require('node:path');
const fs=require('node:fs');
const {chromium}=require('playwright-core');
async function bake() {
  const T=window.THREE;
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
  renderer.setSize(640,640);
  renderer.outputEncoding=T.sRGBEncoding;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  const sheet=document.createElement('canvas'),ctx=sheet.getContext('2d');
  sheet.width=6*192;sheet.height=20*192;
  ctx.imageSmoothingQuality='high';
  const camera=new T.OrthographicCamera(-2.02,2.02,2.02,-2.02,.05,40);
  camera.position.set(0,2.55,9);
  camera.lookAt(0,1.855,0);
  const color=t=>new T.Color(t).convertSRGBToLinear();
  const TAU=Math.PI*2;
  const palette=[
    ['#eb4255','#982438','#fff0c8','#2c8879'],
    ['#e391a7','#bf516e','#fff2de','#f16d72'],
    ['#4fa99d','#176564','#fff6db','#ec8058'],
    ['#7fa9dc','#3b5790','#fef2e3','#355d90'],
    ['#edb344','#ac622c','#ffedd0','#bd5638'],
    ['#ad93d3','#674981','#fff5eb','#9565af']
  ];
  const sphere=new T.SphereGeometry(1,36,26), tuft=new T.IcosahedronGeometry(1,1);
  const cloth=document.createElement('canvas');
  cloth.width=128;cloth.height=128;
  const cc=cloth.getContext('2d');
  let seed=76125;
  const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
  cc.fillStyle='#747474';cc.fillRect(0,0,128,128);
  for(let i=0;i<1700;i++){
    const k=Math.floor(random()*233);
    cc.fillStyle='rgb('+k+','+k+','+k+')'; cc.fillRect(random()*128,random()*128,2,2);
  }
  for(let y=-1;y<9;y++)for(let x=-1;x<9;x++){
    cc.beginPath();cc.moveTo(x*16+1,y*16);cc.lineTo(x*16+8,y*16+12);cc.lineTo(x*16+15,y*16);
    cc.lineWidth=4;cc.strokeStyle='#dedede';cc.stroke();
  }
  const stitches=new T.CanvasTexture(cloth);
  stitches.wrapS=stitches.wrapT=T.RepeatWrapping;
  stitches.repeat.set(5,3);
  for(let variant=0;variant<12;variant++) {
    const kind=variant%6,alt=variant>=6;
    const [cap,edge,trim,wool]=palette[(kind+(alt?3:0))%6];
    const scene=new T.Scene();
    scene.add(new T.HemisphereLight(0xfffbf7,0x94b4e4,.673));
    const sun=new T.DirectionalLight(0xfff4dd,.837);
    sun.position.set(-3,6,4);
    sun.castShadow=true;
    Object.assign(sun.shadow.camera,{top:4,bottom:-4,left:-4,right:4});
    sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0006;sun.shadow.normalBias=.012;
    const rim=new T.DirectionalLight(0xb7dcff,.582);
    rim.position.set(3,2,-4);
    const softbox=new T.DirectionalLight(0xffffff,.232);
    softbox.position.set(1,-1,6);scene.add(sun,rim,softbox);
    const materials=new Map();
    function material(tone,knit) {
      const key=tone+(knit?'k':'');
      if(materials.has(key))return materials.get(key);
      const mat=new T.MeshStandardMaterial({color:color(tone),roughness:.86,metalness:0});
      if(knit){mat.bumpMap=stitches;mat.bumpScale=.018;}
      materials.set(key,mat);
      return mat;
    }
    const make=(parent,x,y,z)=>{
      const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g;
    };
    function item(parent,geo,xyz,size,tone,knit=false,tilt=0) {
      const m=new T.Mesh(geo,material(tone,knit));
      m.castShadow=m.receiveShadow=true;
      m.position.set(...xyz);m.scale.set(...size);
      m.rotation.z=tilt;parent.add(m);return m;
    }
    const oval=(g,xyz,size,tone,knit,tilt)=>item(g,sphere,xyz,size,tone,knit,tilt);
    const ball=(g,xyz,r,tone)=>oval(g,xyz,[r,r,r],tone);
    const path=(g,pts,r,tone,knit=false)=>{
      const geo=new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),Math.max(16,pts.length*2),r,10,false);
      return item(g,geo,[0,0,0],[1,1,1],tone,knit);
    };
    const ring=(g,width,depth,y,r,tone,dy=0)=>{
      const pts=Array.from({length:49},(_,i)=>{
        const a=i*TAU/48;return [width*Math.cos(a),y+dy*Math.sin(a),depth*Math.sin(a)];
      });
      return path(g,pts,r,tone,true);
    };
    const fleece=(g,tone,count,fn)=>{
      const inst=new T.InstancedMesh(tuft,material(tone,false),count),m=new T.Object3D();
      inst.castShadow=inst.receiveShadow=true;
      for(let i=0;i<count;i++){
        const [x,y,z,r]=fn(i);
        m.position.set(x,y,z);
        m.scale.set(r,r*.91,r);
        m.rotation.set(random(),random(),random());m.updateMatrix();
        inst.setMatrixAt(i,m.matrix);
      }
      g.add(inst);
    };
    function pom(g,x,y,z,r,tone) {
      ball(g,[x,y,z],r*.926,tone);
      fleece(g,tone,246,()=>{
        const a=random()*TAU,b=2*random()-1,w=r*.873*Math.sqrt(1-b*b);
        return [x+w*Math.cos(a),y+b*r*.885,z+w*Math.sin(a),r*(.081+.139*random())];
      });
    }
    const snow='#fffdf9',milk='#fcf4e8',dark='#392932';
    const base=make(scene,0,0,0);
    base.rotation.y=(alt?-.29:.196)+(kind-2.5)*.025;
    oval(base,[0,.657,0],[.863,.623,.771],snow);
    for(const k of [-1,1]) {
      oval(base,[k*.482,.209,.495],[.299,.192,.286],milk,false,k*.23);
    }
    const head=make(base,0,1.756,0);
    head.rotation.z=(alt?.074:-.054)+.037*Math.sin(kind);
    oval(head,[0,0,0],[1.056,.839,.924],snow);
    const paws=[],arms=[];
    // Cheek colour fades into the snow, with pinpoints of reflected light.
    for(const k of [-1,1]){
      const blush=oval(head,[.535*k,-.206,.766],[.18,.091,.026],'#ffa9a3');
      blush.rotation.y=.608*k;
      blush.rotation.x=.259;
      ball(head,[.513*k,-.177,.804],.017,milk);
      const paw=make(base,.851*k,.682+(alt&&k>0?.265:0),.363);
      paws.push(paw);
      arms.push(oval(base,[0,0,0],[.174,.19,.178],snow));
      paw.rotation.z=-k*(alt&&k>0?.462:.924);
      oval(paw,[0,.038,0],[.243,.304,.244],wool,true);
      oval(paw,[-.139*k,.021,.114],[.134,.173,.117],wool,true,k*.413);
      ring(paw,.179,.174,-.118,.071,trim);
      for(let j=0;j<3;j++){
        const a=j*Math.PI/3;
        path(paw,[[-.081*Math.cos(a),.124-.081*Math.sin(a),.226],[0,.124,.241],[.081*Math.cos(a),.124+.081*Math.sin(a),.226]],.012,trim);
      }
    }
    const eyes=make(head,0,0,0),closed=make(head,0,0,0);
    for(const k of [-1,1]){
      oval(eyes,[.348*k,-.056,.862],[.097,.124,.065],dark);
      ball(eyes,[.348*k-.022,-.019,.919],.031,'#ffffff');
      ball(eyes,[.348*k+.031,-.103,.913],.011,'#f4dddc');
      const pts=[[-.093,-.084],[0,-.034],[.093,-.084]].map(([x,y])=>[.353*k+x,y,.89-.36*x*k]);
      path(closed,pts,.026,dark);
      ball(closed,pts[0],.026,dark);ball(closed,pts[2],.026,dark);
    }
    if(kind%3===1){
      oval(head,[0,-.263,.892],[.073,.077,.024],dark);
      oval(head,[0,-.29,.913],[.047,.029,.012],'#f48289');
    }else{
      path(head,[[-.123,-.209,.901],[0,-.254,.892],[.123,-.209,.901]],.019,dark);
    }
    oval(head,[0,-.127,.975],[.097,.073,.141],'#fc853f',false,.27).rotation.y=.32;
    // Chunky knit snood and a short twin-stripe end.
    ring(base,.737,.719,1.095,.173,wool,-.077);
    ring(base,.736,.728,1.178,.142,wool,-.064);
    ring(base,.761,.746,1.158,.109,wool,-.116);
    const flap=make(base,.43,.807,.773);
    flap.rotation.z=.33;
    oval(flap,[0,0,0],[.157,.335,.112],wool,true);
    for(let j=0;j<2;j++)oval(flap,[0,-.124-.081*j,.022],[.142-j*.013,.031,.091],trim);
    ball(base,[.282,.99,.868],.112,'#ffd067');
    ball(base,[.256,1.017,.96],.031,'#fffade');
    for(const y of [.7,.451])ball(base,[0,y,.76-(.7-y)*.24],.079,'#714638');
    const hat=make(head,0,.524,0);
    hat.rotation.z=(alt?-.084:.088)*(kind===4?1.7:1);
    hat.rotation.x=.091;
    const brim=kind===2?edge:trim;
    oval(hat,[0,.081,0],[1.033,kind===4?.601:.816,.935],cap,true);
    for(let j=0;j<30;j++){
      const a=j*TAU/30;
      const pts=Array.from({length:11},(_,i)=>{
        const u=i*.136,r=Math.cos(u)+.006;
        return [1.031*r*Math.cos(a),.081+Math.sin(u)*(kind===4?.601:.816),.933*r*Math.sin(a)];
      });
      path(hat,pts,.016,cap,true);
    }
    if(kind===1||kind===2||kind===4){
      for(const k of [-1,1]){
        const bunny=kind===1;
        const ear=make(hat,k*(bunny?.424:.639),bunny?.895:.719,.003);
        ear.rotation.z=-k*(bunny?.315:.478);
        const h=bunny?.461:.271;
        oval(ear,[0,0,0],[bunny?.185:.276,h,.181],cap,true);
        oval(ear,[0,.043,.134],[bunny?.107:.158,h*.676,.059],trim);
      }
    }else if(kind===3){
      for(const k of [-1,1]){
        oval(hat,[k*.926,-.239,.174],[.193,.373,.321],cap,true);
        pom(hat,k*1.006,-.53,.244,.186,trim);
      }
      pom(hat,0,.974,0,.245,trim);
    }else pom(hat,kind===5?.478:0,kind===5?.848:.981,0,.285,trim);
    ring(hat,.948,.852,.047,.184,brim);
    if(kind===2) {
      ring(hat,1.061,.974,.07,.048,trim);
      ring(hat,1.041,.971,-.043,.037,trim);
    }else fleece(hat,brim,940,()=>{
      const a=random()*TAU,b=random()*TAU,r=.14+.015*random();
      return [( .948+r*Math.cos(b))*Math.cos(a),.047+r*Math.sin(b),(.852+r*Math.cos(b))*Math.sin(a),.029+random()*.041];
    });
    if(kind===5||kind===0||kind===4) {
      const badge=make(hat,-.409,.38,.836);
      badge.rotation.y=-.409;badge.rotation.x=-.44;
      for(let k=0;k<6;k++){
        const a=TAU*k/6;
        oval(badge,[.079*Math.sin(a),.079*Math.cos(a),0],[.039,.091,.024],trim,false,-a);
      }
      ball(badge,[0,0,.025],.045,'#ffbd61');
    }
    // Keep the original twelve outfits. Bake the joints with their cast
    // shadows here so the transparent desktop needs no extra WebGL context.
    const resting=base.rotation.y, tilt=head.rotation.z, slant=hat.rotation.z;
    // blink, look, head tilt, L/R mitten lift, scarf swing, hat follow-through
    const poses=[
      [0,0,0,0,0,0,0], [1,0,0,0,0,0,0],
      [0,.09,.055,0,.42,-.11,.07], // wave up
      [0,.15,.125,0,.87,-.2,.11],
      [1,.10,.093,.12,1,.02,-.09],
      [1,0,-.07,-.13,-.13,.27,-.12], // crouch
      [1,0,0,.91,.91,-.41,.04], // cheer
      [0,-.39,.185,.75,-.08,.35,-.15], // load
      [0,.39,-.17,-.12,.73,-.42,.19], // throw
      [1,-.1,-.15,.41,.41,.23,-.15] // tuck
    ];
    for (const [index,[blink,look,nod,left,right,swish,lag]] of poses.entries()) {
      base.rotation.y=resting+look;
      head.rotation.z=tilt+nod;
      head.rotation.x=index===5||index===9?.155:0;
      hat.rotation.z=slant+lag;
      flap.rotation.z=.33+swish;
      for (const [i,lift] of [left,right].entries()){
        const k=i?1:-1;
        const tuck=index===9,reach=index===8&&i;
        const high=alt&&i&&lift===0;
        paws[i].position.set(k*(tuck?.55:.851+.315*lift),.682+(high?.265:lift*.85),
          tuck?.923:reach?.83:.363+lift*.28);
        paws[i].rotation.z=k*(high?-.462:-.924+1.19*lift);
        const shoulder=new T.Vector3(.61*k,.855,.355);
        const delta=paws[i].position.clone().sub(shoulder);
        arms[i].visible=lift>0||high;
        arms[i].position.copy(shoulder).addScaledVector(delta,.47);
        arms[i].scale.y=delta.length()*.57+.035;
        arms[i].quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
      }
      eyes.visible=!blink;closed.visible=!!blink;
      renderer.render(scene,camera);
      ctx.drawImage(renderer.domElement,variant%6*192,(Math.floor(variant/6)+2*index)*192,192,192);
    }
    scene.traverse(n=>{if(n.geometry&&n.geometry!==sphere&&n.geometry!==tuft)n.geometry.dispose();});
    materials.forEach(m=>m.dispose());
    sun.shadow.map?.dispose();
  }
  renderer.dispose();
  return sheet.toDataURL('image/webp',.969);
}
async function main() {
  const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
  try {
    const page=await browser.newPage();
    await page.addScriptTag({path:path.resolve(__dirname,'../assets/pet/third-party/7paws/three.min.js')});
    const data=await page.evaluate(bake);
    const dest=path.resolve(__dirname,'../src/renderer/wardrobe-assets/snow-friends.webp');
    if(!data.startsWith('data:image/webp;base64,'))throw Error('WebP unavailable');
    fs.writeFileSync(dest,Buffer.from(data.split(',')[1],'base64'));
  } finally {await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
