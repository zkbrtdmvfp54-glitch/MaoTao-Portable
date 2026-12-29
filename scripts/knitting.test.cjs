const test = require('node:test');
const assert = require('node:assert/strict');
const THREE = require('../assets/pet/third-party/7paws/three.min.js');
const prices = require('../src/renderer/wardrobe-prices.json');

let KnitWardrobe, PlaySession, playMotion, createPlaytime;
test.before(async () => {
  global.window = {THREE};
  ({KnitWardrobe} = await import('../src/renderer/pet/KnitWardrobe.js'));
  ({PlaySession} = await import('../src/renderer/pet/PlaySession.js'));
  ({playMotion} = await import('../src/renderer/pet/PlayMotion.js'));
  ({createPlaytime} = await import('../src/renderer/pet/playtime.js'));
});
const base = {
  accessory:'crown', accessoryColor:'red', neckAccessory:'bell', neckColor:'blue',
  ownedWearables:['head:crown','head:xmas','head:birthday','neck:bell','neck:xmasscarf'],
  outfitRevision:[0,0]
};

function dress(w,allowHead,random=Math.random){
  return w.dress(w.plan(allowHead,random),allowHead);
}

test('every knitting selection is an owned scarf or hat, even with a full wardrobe', () => {
  const w=new KnitWardrobe();
  w.update({...base,ownedWearables:Object.keys(prices)});
  const [neck,head]=w.options(true);
  assert.deepEqual(neck.sort(),['neck:scarf','neck:xmasscarf']);
  assert.deepEqual(head.sort(),['head:beret','head:birthday','head:wizard','head:xmas','head:xmas_star']);
  assert.deepEqual(w.options(false),[neck,[]]);
  w.update({...base,ownedWearables:['head:none','head:crown','head:egg','neck:none','neck:bell','desk:neon','rod:jade']});
  assert.equal(w.plan(true),null);
  w.update({...base,ownedWearables:['head:beret']});
  assert.equal(dress(w,false),false,'keep the DIY hat');
  assert.equal(dress(w,true),true);
  assert.equal(w.update(w.source).accessory,'beret');
});

test('a locked plan can never be substituted after changes to ownership, manual dress or DIY',()=>{
  const w=new KnitWardrobe();
  w.update(base);
  const hat=w.plan(true,()=>.999);
  assert.equal(hat.id,'birthday');
  assert.equal(w.dress(hat,false),false);
  w.update({...base,ownedWearables:['head:xmas','neck:xmasscarf']});
  assert.equal(w.dress(hat,true),false);
  w.update({...base,outfitRevision:[1,0]});
  assert.equal(w.dress(hat,true),false);
  const next=w.plan(true,()=>.999);
  assert.equal(w.dress(next,true),true);
  assert.equal(w.update({...base,outfitRevision:[1,0]}).accessory,next.id);
});

const knitPattern=({id})=>{
  const model=new THREE.Group(),mat=new THREE.MeshBasicMaterial({color:0x0000ff});
  model.add(new THREE.Mesh(new THREE.BoxGeometry(id==='xmas'?1:2,1,.5),mat));
  return {model,tints:[{mat,defaultHex:'#ff0000'}]};
};

test('a knitted item survives unrelated settings and try-ons but never changes saved clothes or colors', () => {
  const prefs=structuredClone(base);
  const w=new KnitWardrobe();
  w.update(prefs);
  assert.ok(dress(w,false));
  const live=w.update({...prefs,sound:false});
  assert.equal(live.neckAccessory,'xmasscarf');
  assert.equal(live.neckColor,'auto');
  assert.equal(live.accessory,'crown');
  assert.equal(live.accessoryColor,'red');
  const preview=w.update({...prefs,previewSlot:'neck',neckAccessory:'tie',neckColor:'brown'});
  assert.equal(preview.neckAccessory,'tie');
  assert.equal(dress(w,true),false);
  assert.equal(w.update(prefs).neckAccessory,'xmasscarf');
  assert.equal(new KnitWardrobe().update(prefs).neckAccessory,'bell');
  assert.deepEqual(prefs,base);
  assert.equal(w.update({...prefs,outfitRevision:[0,1]}).neckAccessory,'bell');
  assert.ok(dress(w,false));
  assert.equal(w.update({...prefs,outfitRevision:[0,1],ownedWearables:['neck:bell']}).neckAccessory,'bell');
});

test('a knitted hat leaves the scarf on, and manual dressing clears only the selected slot', () => {
  const w=new KnitWardrobe();
  w.update(base);
  assert.ok(dress(w,false));
  w.update(base);
  assert.ok(dress(w,true,()=>0));
  const result=w.update(base);
  assert.equal(result.accessory,'xmas');
  assert.equal(result.neckAccessory,'xmasscarf');
  const manual=w.update({...base,accessory:'birthday',outfitRevision:[1,0]});
  assert.equal(manual.accessory,'birthday');
  assert.equal(manual.neckAccessory,'xmasscarf');
  assert.equal(w.update({...base,neckColor:'green'}).neckAccessory,'bell');
});

test('knitting progresses without clicks, stays under the nap guard, and releases all geometry', () => {
  const cat=new THREE.Group();
  const s=new PlaySession('knit',true);
  s.garment={id:'xmas',slot:'head'};
  const pattern=knitPattern(s.garment);
  const pose=playMotion({THREE,cat,knitPattern:()=>pattern},s,false);
  const item=cat.getObjectByName('knit-workpiece');
  const shader={uniforms:{},vertexShader:'',fragmentShader:''};
  item.material.onBeforeCompile(shader);
  assert.ok(item.geometry.boundingBox.max.y>.4);
  assert.equal(item.geometry.attributes.color.getX(0),1);
  assert.equal(pattern.model.children[0].material.color.getHex(),0x0000ff);
  let cut=0;
  assert.ok(!s.care&&!s.start({x:100,y:120}));
  const geometry=new Set();
  cat.traverse(n=>{
    if(!n.geometry)return;
    geometry.add(n.geometry);
    n.geometry.addEventListener('dispose',()=>geometry.delete(n.geometry));
  });
  assert.ok(geometry.size>=5);
  for(let i=0;i<430;i++){
    pose.step(.02);
    pose.place();
    assert.ok(pose.L.toArray().concat(pose.R.toArray()).every(Number.isFinite));
    assert.ok(shader.uniforms.knitCut.value>=cut);
    cut=shader.uniforms.knitCut.value;
    if(i===320)assert.ok(cut>=item.geometry.boundingBox.max.y);
    if(i===250)assert.ok(!s.finished&&s.progress>.5);
    if(i===370)assert.ok(s.finished&&!s.expired);
  }
  pose.step(.02);
  assert.ok(s.expired&&s.age<9);
  pose.dispose();
  assert.equal(geometry.size,0);
  assert.equal(cat.children.length,0);
});

test('an interrupted idle scene cannot change outfits, a completed one changes just once', t => {
  const message={},bubble={hidden:true,querySelector:()=>message};
  const prompt={querySelector:()=>({})};
  global.document={getElementById:id=>id==='knit-bubble'?bubble:prompt};
  global.matchMedia=()=>({matches:false});
  global.localStorage={getItem:()=>null};
  window.addEventListener=window.removeEventListener=()=>{};
  const cat=new THREE.Group(), wardrobe=new KnitWardrobe();
  wardrobe.update(base);
  let pose,changes=0,purrs=0,planned;
  const model={
    host:{dataset:{}},isSleeping:()=>false,isHandoverActive:()=>false,clearInput(){},
    api:{setPlayPose:p=>pose=p,getWokContext:()=>({THREE,cat,knitPattern:plan=>{planned=plan;return knitPattern(plan);}})},headTop:()=>[210,92]
  };
  const state={model,lastActivity:0,prefs:{sleepMinutes:5},clearPaws(){},
    sound:{playPurr:()=>purrs++},effects:{spawnHeartBubbles(){}}};
  const play=createPlaytime(state,{style:{}},()=>{},()=>{},wardrobe,()=>{
    changes++;
    wardrobe.update(base);
  });
  t.after(()=>play.destroy());
  play.start('knit',true);
  pose.step(.02);
  assert.equal(play.input(false),false,'the first key reaches the keyboard');
  assert.ok(!play.active&&bubble.hidden);
  play.start('knit',true);
  assert.equal(play.input(true),false);
  assert.ok(!play.active);
  play.start('knit',true);
  wardrobe.update({...base,previewSlot:'head'});
  play.tick(100);
  assert.ok(!play.active);
  wardrobe.update(base);
  play.start('knit',true);
  wardrobe.update({...base,outfitRevision:[0,1]});
  play.tick(200);
  assert.ok(!play.active&&bubble.hidden);
  assert.equal(changes,0);
  wardrobe.update(base);
  play.start('knit',true);
  for(let i=0;i<450&&pose;i++){
    pose.step(.02);
    play.tick(1000+20*i);
  }
  assert.ok(!play.active&&!bubble.hidden);
  assert.equal(changes,1);
  assert.equal(wardrobe.worn[planned.slot],planned.id);
  assert.ok(message.textContent.includes(planned.name));
  assert.equal(purrs,1);
  assert.equal(cat.children.length,0);
});
