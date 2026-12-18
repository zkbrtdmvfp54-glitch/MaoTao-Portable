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

test('knitting samples only owned, different clothes, favoring scarves and hats even in a full wardrobe', () => {
  const source={...base,ownedWearables:Object.keys(prices)};
  const counts={scarves:0,hats:0,other:0};
  for(let i=0;i<1000;i++){
    const wardrobe=new KnitWardrobe();
    wardrobe.update(source);
    const values=[(i+.5)/1000,i%2 ? .75 : .25,0];
    assert.ok(wardrobe.dress(true,()=>values.shift()));
    const next=wardrobe.update(source);
    if(next.neckAccessory==='xmasscarf'||next.neckAccessory==='scarf')counts.scarves++;
    else if(next.accessory==='xmas')counts.hats++;
    else counts.other++;
    assert.notEqual(next.accessory+':'+next.neckAccessory,'crown:bell');
    assert.ok(!next.keyboardStyle);
  }
  assert.deepEqual(counts,{scarves:450,hats:450,other:100});
  const w=new KnitWardrobe();
  w.update({...base,ownedWearables:['head:none','head:crown','neck:none','neck:bell','desk:neon','rod:jade']});
  assert.equal(w.dress(true),false);
  w.update({...base,ownedWearables:['head:beret']});
  assert.equal(w.dress(false),false,'keep the DIY hat');
  assert.equal(w.dress(true),true);
  assert.equal(w.update(w.source).accessory,'beret');
});

test('a knitted item survives unrelated settings and try-ons but never changes saved clothes or colors', () => {
  const prefs=structuredClone(base);
  const w=new KnitWardrobe();
  w.update(prefs);
  assert.ok(w.dress(false));
  const live=w.update({...prefs,sound:false});
  assert.equal(live.neckAccessory,'xmasscarf');
  assert.equal(live.neckColor,'auto');
  assert.equal(live.accessory,'crown');
  assert.equal(live.accessoryColor,'red');
  const preview=w.update({...prefs,previewSlot:'neck',neckAccessory:'tie',neckColor:'brown'});
  assert.equal(preview.neckAccessory,'tie');
  assert.equal(w.dress(true),false);
  assert.equal(w.update(prefs).neckAccessory,'xmasscarf');
  assert.equal(new KnitWardrobe().update(prefs).neckAccessory,'bell');
  assert.deepEqual(prefs,base);
  assert.equal(w.update({...prefs,outfitRevision:[0,1]}).neckAccessory,'bell');
  assert.ok(w.dress(false));
  assert.equal(w.update({...prefs,outfitRevision:[0,1],ownedWearables:['neck:bell']}).neckAccessory,'bell');
});

test('a knitted hat leaves the scarf on, and manual dressing clears only the selected slot', () => {
  const w=new KnitWardrobe();
  w.update(base);
  assert.ok(w.dress(false));
  w.update(base);
  assert.ok(w.dress(true,()=>0));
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
  const pose=playMotion({THREE,cat},s,false);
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
  const bubble={hidden:true};
  const prompt={querySelector:()=>({})};
  global.document={getElementById:id=>id==='knit-bubble'?bubble:prompt};
  global.matchMedia=()=>({matches:false});
  global.localStorage={getItem:()=>null};
  window.addEventListener=window.removeEventListener=()=>{};
  const cat=new THREE.Group(), wardrobe=new KnitWardrobe();
  wardrobe.update(base);
  let pose,changes=0,purrs=0;
  const model={
    host:{dataset:{}},isSleeping:()=>false,isHandoverActive:()=>false,clearInput(){},
    api:{setPlayPose:p=>pose=p,getWokContext:()=>({THREE,cat})},headTop:()=>[210,92]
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
  assert.equal(purrs,1);
  assert.equal(cat.children.length,0);
});
