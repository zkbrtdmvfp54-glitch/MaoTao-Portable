// Bake the desktop rig in a build-only browser. The shipped 2D renderer reads
// transparent, articulated parts. No WebGL calls or renderer readbacks at runtime.
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const root = path.resolve(__dirname, '..');
const base = path.join(root,'assets/pet/third-party/7paws');
const out = path.join(root,'src/renderer/pet/paper');
const read = f => fs.readFileSync(f,'utf8');
const scale = 4;

// This probe lives inside createCat for this offline pass only. Fail immediately
// on a changed model API. Nothing is written to the desktop shader/model source.
const probe = `
window.parts = function(part) {
  const roots = {
    rest:[paws.L.rim,paws.L.core,paws.L.foot,paws.R.rim,paws.R.core,paws.R.foot,torso,activeLayout.group],
    arms:[paws.L.rim,paws.L.core,paws.L.foot,paws.R.rim,paws.R.core,paws.R.foot],
    facewear:[fitting?.active.face],wings:[fitting?.active.wing],
    pad:[gamepadGroup],face:[head], cap:[head], torso:[torso,...hindFeet], tail:[tail],
    desk:[activeLayout.group], mug:[coffeeMug], mouse:[mouseGroup, mouseCord],
    eye:[eyes[0].iris], pair:[eyes[0].iris,eyes[1].iris],
    paw:[paws.R.foot], arm:[paws.R.rim,paws.R.core], whisker:[whiskerGroup],
    ears, nose:[nose], hat:[accessoriesGroup,headphones]
  };
  if(part==='rest' && window.stillPose==='pad')roots.rest.pop();
  const rootsOn = new Set(roots[part]);
  const hidden = [];
  function hide(node) {
    if (node.visible) { node.visible=false; hidden.push(node); }
  }
  function isolate(parent) {
    for(const obj of parent.children){
      if (rootsOn.has(obj) || obj.isLight) continue;
      let needed = false;
      for (const child of rootsOn) {
        let link = child;
        while(link) { if(link===obj) needed=true; link=link.parent; }
      }
      if (needed) isolate(obj);
      else hide(obj);
    }
  }
  if (part !== 'full') isolate(scene);
  if (part==='face'||part==='cap') {
    for (const e of eyes) for(const obj of Object.values(e)) if(obj?.isObject3D) hide(obj);
    hide(whiskerGroup);
    if(part==='cap') ears.forEach(hide);
  }
  if(part==='mug') for(const w of mugSteams) hide(w.mesh);
  // Keep the original chest and its soft fur on top of the forelegs.
  // Use only depth for the keyboard, which gets its own paint at runtime.
  const restore=[];
  if(part==='rest'){
    const mask = new THREE.MeshBasicMaterial({colorWrite:false});
    activeLayout.group.traverseVisible(node=>{
      if(!node.isMesh)return;
      const {material,renderOrder}=node;
      node.material=mask;node.renderOrder=-10;
      restore.push(()=>{node.material=material; node.renderOrder=renderOrder});
    });
    restore.push(()=>mask.dispose());
  }
  renderer.render(scene,camera);
  restore.forEach(fn=>fn());
  const copy=document.createElement('canvas');
  const source=renderer.domElement;
  copy.width=source.width; copy.height=source.height;
  copy.getContext('2d',{willReadFrequently:true}).drawImage(source,0,0);
  for(const x of hidden)x.visible=true;
  if(part==='rest'){
    // Some coats also draw translucent fur after the depth-only pass.
    // Restrict that pass to the arm silhouette so a moving arm cannot
    // cover the other arm, the face or the chest with a second fur shell.
    const arms=window.parts('arms');
    const ctx=copy.getContext('2d');
    ctx.globalCompositeOperation='destination-in';
    ctx.drawImage(arms,0,0);
    ctx.globalCompositeOperation='source-over';
    arms.width=arms.height=1;
  }
  return copy;
};
window.frameTick = () => { forceNextRender=true; renderFrame(); };
window.catalog = () => ({frames:window.MaoCouture.frames,wings:window.MaoCouture.wings,mugs:Object.keys(window.MaoMugs),mice:Object.keys(mouseSkins),themes:KEYBOARD_STYLES});
window.anchors = () => {
  function project(vec) {
    const p = vec.project(camera);
    return [+(210*(1+p.x)).toFixed(3),+(170*(1-p.y)).toFixed(3)];
  }
  const board={};
  for(const k of activeLayout.keys.values()){
    const at = (x,z)=>project(k.mesh.localToWorld(V(x,.031,z)));
    const [x,y]=at(0,0);
    board[k.code]=[x,y,+(at((k.kw-.054)*.5,0)[0]*2-x*2).toFixed(3),
      +(at(0,(k.kd-.054)*.5)[1]*2-y*2).toFixed(3)];
  }
  return board;
};
window.padAnchors = () => {
  const project = (object,v) => {
    const p=object.localToWorld(v).project(camera);
    return [+(210*(1+p.x)).toFixed(2),+(170*(1-p.y)).toFixed(2)];
  };
  const pad=(x,y,z)=>project(gamepadGroup,V(x,y,z));
  return {
    buttons:gpAbxy.map(obj=>project(obj.mesh,V(0,.029,0))),
    directions:[pad(-.3,.252,.046),pad(-.3,.252,.234),pad(-.392,.252,.14),pad(-.208,.252,.14)],
    sticks:[project(gpStickL,V(0,.144,0)),project(gpStickR,V(0,.144,0))],
    left:pad(.58,.296,-.065),
  };
};
window.tones = () => {
  // Preserve the game's own sock gradients and band spacing at any arm length.
  const result={};
  for(const {side,core} of Object.values(paws)){
    const colors=core.geometry.attributes.color;
    let line='';
    for(let i=0;i<=SEG;i+=2){
      const color=new THREE.Color(0);
      for(let s=0;s<SIDES;s++)color.add(new THREE.Color().fromBufferAttribute(colors,i*SIDES+s));
      line+=color.multiplyScalar(1/SIDES).getHexString();
    }
    result[side]=line;
  }
  for(const k of ['glove','line','eye','shut'])result[k]='#'+M[k].color.getHexString();
  return result;
};
`;
async function open(browser) {
  const page=await browser.newPage({viewport:{width:420*scale,height:340*scale},deviceScaleFactor:1});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*', r => r.abort());
  await page.setContent('<body style="margin:0"><div id="pet-scene" style="width:100vw;height:100vh"></div>');
  await page.evaluate(()=>{
    let seed=7547;
    Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    window.tick=1200;
    performance.now=()=>window.tick;
    window.requestAnimationFrame=()=>1;
  });
  for (const file of ['three.min.js','collectibles.js','design-engine.js']) await page.addScriptTag({path:path.join(base,file)});
  for (const file of ['Streetwear.js','Couture.js','Atelier.js']) await page.addScriptTag({path:path.join(root,'src/renderer/pet',file)});
  const code=read(path.join(base,'7paws.js')).replace(/\r/g,'');
  const anchor='return {\n  design,\n  renderProduct,';
  if (!code.includes(anchor)) throw Error('Review changes to the 7paws rig before rebaking.');
  const shoulders='    shoulderW.copy(SHOULDER[side]);';
  if(!code.includes(shoulders))throw Error('Pose anchor missing');
  // Reuse the native hover position and gamepad IK. Suppress only the
  // interpolation between key poses when baking the contact frames.
  const withPoses=code.replace(shoulders,`
    if(window.stillPose==='up')p.pos.copy(UP[side]);
    if(window.stillPose==='pad')padContact(side,t,p.pos);
    if(window.stillPose==='rest')p.pos.copy(REST[side]);
  `+shoulders);
  await page.addScriptTag({content:withPoses.replace(anchor,()=>probe+anchor)});
  if(errors.length)throw Error(errors.join('\n'));
  await page.evaluate(()=>{
    window.rig = window.createCat(document.querySelector('#pet-scene'), {
      coat:'silvertabby', accessory:'none', showWhiskers:true, idleFpsThrottle:false,
      neckAccessory:'none', showKeyboard:true, eyeStyle:'auto', gamepadMode:'keyboard'
    });
    if(!rig) throw Error('Need a working WebGL build host');
    for(let i=0;i<4;i++){window.tick+=40; window.frameTick();}
  });
  return page;
}

async function bake({set,scale}) {
  const sheet={}, images=[];
  const options=pref=>{ rig.setOptions(pref); window.frameTick(); };
  function add(id,part=id){
    const copy=window.parts(part), ctx=copy.getContext('2d');
    const {width:w,height:h}=copy;
    const rgba=ctx.getImageData(0,0,w,h).data;
    let x=w,y=h,r=0,b=0;
    for(let i=0;i<w*h;i++){
      if(rgba[4*i+3]<4)continue;
      const col=i%w,row=(i/w)|0;
      if(col<x)x=col;if(col>r)r=col;
      if(row<y)y=row;if(row>b)b=row;
    }
    if(x>=r||y>=b)throw Error('Empty '+part+' of '+set);
    if(x===0||y===0||r===w-1||b===h-1)throw Error('Clipped '+part+' of '+set);
    x-=3;y-=3;r+=4;b+=4;
    const tile=document.createElement('canvas');
    tile.width=r-x;tile.height=b-y;
    tile.getContext('2d').drawImage(copy,-x,-y);
    images.push({id,tile,x:x/scale,y:y/scale});
    copy.width=copy.height=1;
  }
  const {mugs,mice,themes}=window.catalog();
  if(set==='repair'){
    options({coat:'maotao',furLength:'auto',accessory:'crown',showKeyboard:true,showMug:true});
    add('cat','full');
  }else if(set==='controller'){
    rig.setGamepadOptions({mode:'gamepad'});
    for(let i=0;i<16;i++){ window.tick+=50; window.frameTick(); }
    for(const style of ['cream','obsidian','sakura','ocean','mint','taro']){
      rig.setGamepadOptions({mode:'gamepad',style});window.frameTick();
      add(style,'pad');
    }
    sheet.targets=window.padAnchors();
  }else if(set==='details'){
    options({coat:'maotao',furLength:'auto',accessory:'none'});
    const catalog=window.catalog();
    for(const id of catalog.frames){
      options({faceAccessory:id});add(id,'facewear');
    }
    options({faceAccessory:'none'});
    for(const id of catalog.wings){
      options({wingAccessory:id});add(id,'wings');
    }
    options({wingAccessory:'none'});
  }else if(set==='headwear'){
    options({coat:'maotao',furLength:'auto'});
    for(const id of ['crown','xmas','beret','knit-night','knit-berry','knit-mint','knit-tide',
      'street-ace','street-loop','parade-hat','parade-baker','parade-visor','wizard','flower']){
      options({accessory:id}); add(id,'hat');
    }
    options({accessory:'none'});
  }else if(set==='objects'){
    rig.setLayout('65');
    for(const id of Object.keys(themes)){
      options({keyboardStyle:id,mouseStyle:'classic',mugStyle:'auto'});
      add('classic-'+id,'mouse');
      add('auto-'+id,'mug');
    }
    options({keyboardStyle:'cream'});
    for(const id of mice){options({mouseStyle:id});add(id,'mouse')}
    for(const id of mugs.slice(1)){options({mugStyle:id});add(id,'mug')}
  }else if(set.startsWith('desk-')){
    rig.setLayout(set.slice(5));
    for(const id of Object.keys(themes)){
      options({keyboardStyle:id});
      add(id,'desk');
    }
    sheet.keys=window.anchors();
    sheet.themes=themes;
  }else{
    const [coat,furLength]=set.split('-');
    window.stillPose='rest';
    options({coat,furLength});
    add('face');add('cap');add('torso');add('tail');add('rest');
    sheet.tones=window.tones();
    window.stillPose='up';window.frameTick();add('raised','rest');
    window.stillPose='pad';
    // The hidden gamepad keeps its contact transform even in keyboard mode.
    window.frameTick();add('hold','rest');
    window.stillPose=null;
  }
  const atlas=document.createElement('canvas');
  const maxWidth=set.startsWith('desk-')?2048:(set==='objects'||set==='headwear'||set==='controller'||set==='details')?1024:640;
  let w=0,x=0,y=0,bottom=0;
  for(const part of images){
    const {id,tile}=part;
    if (x+tile.width>maxWidth){x=0;y=bottom+6;}
    sheet[id]=[x,y,tile.width,tile.height, part.x, part.y];
    bottom=Math.max(bottom,y+tile.height);
    x+=tile.width+6;w=Math.max(w,x-6);
  }
  atlas.width=w;atlas.height=bottom;
  const ctx=atlas.getContext('2d');
  for(const {id,tile} of images){
    ctx.drawImage(tile,sheet[id][0],sheet[id][1]);
    tile.width=tile.height=1;
  }
  const uri=atlas.toDataURL('image/webp',.985);
  if(!uri.startsWith('data:image/webp;'))throw Error('No webp encoder');
  return {sheet,uri};
}

async function main(){
  const browser=await chromium.launch({headless:true,channel:'chrome',
    args:['--enable-unsafe-swiftshader','--disable-background-networking','--no-first-run']});
  try {
    const page=await open(browser);
    if(!process.argv.includes('--repair-only')){
      const coats=await page.evaluate(()=>rig.coats.filter(c=>c!=='custom'));
      const sets=coats.flatMap(id=>[id+'-short',id+'-long']).concat('desk-65','desk-104','objects','headwear','controller','details');
      const data={};
      fs.mkdirSync(out,{recursive:true});
      for(const set of sets){
        const {sheet,uri}=await page.evaluate(bake,{set,scale});
        const bytes=Buffer.from(uri.split(',')[1],'base64');
        fs.writeFileSync(path.join(out,set+'.webp'),bytes);
        data[set]=sheet;
        console.log(set,bytes.length);
      }
      // The desk palettes are common to both geometries.
      const themes=data['desk-65'].themes;
      delete data['desk-65'].themes;delete data['desk-104'].themes;
      const json=JSON.stringify(data,null,2).replace(/\[\s+([-\d.,\s]+)\s+\]/g,(_,n)=>'['+n.replace(/\s/g,'')+']');
      fs.writeFileSync(path.join(out,'sheets.js'),
        '// Generated by scripts/render-light-cat.cjs. Coordinates are in the desktop camera.\n'+
        'export const resolution = '+scale+';\nexport const palettes = '+JSON.stringify(themes,null,2)+
        ';\nexport const sheets = '+json+';\n');
    }
    // A self-contained rescue view even if the manifest itself is unreadable.
    const {uri}=await page.evaluate(bake,{set:'repair',scale});
    fs.writeFileSync(path.join(out,'repair.webp'),Buffer.from(uri.split(',')[1],'base64'));
  } finally { await browser.close() }
}
main().catch(e=>{console.error(e);process.exitCode=1});
