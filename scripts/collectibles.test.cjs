const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {SettingsStore,localDate,resolveWardrobePreview,WARDROBE_PRICES:prices}=require('../src/main/settings.js');
const {activityFor,countActivity,checkedIn}=require('../src/main/activity.js');
const {badges,collect,snapshot,drawPaperId,papers,level,rareChance}=require('../src/renderer/receipt/journal.js');
const {encodeOutfitShareCode,decodeOutfitShareCode}=require('../src/renderer/pet/OutfitPresets.js');

function memoryStore(t,save={}){
  const read=t.mock.method(fs,'readFileSync',()=>JSON.stringify(save));
  const store=new SettingsStore('mock');
  read.mock.restore();
  clearTimeout(store.pending);
  store.schedule=()=>{};
  store.flush=()=>true;
  return store;
}
test('legacy roses and fish migrate once without spending fish or erasing hats',t=>{
  const store=memoryStore(t,{prefs:{accessory:'rose'},wardrobe:{fish:2026,unlocked:['head:rose','head:fish','mouth:fish']}});
  assert.equal(store.prefs.mouthAccessory,'rose');assert.equal(store.prefs.accessory,'none');
  assert.equal(store.wardrobe.unlocked.filter(k=>k==='mouth:fish').length,1);
  assert.ok(!store.wardrobe.unlocked.includes('head:fish'));
  store.unlockOrEquip('head:xmas');
  const balance=store.wardrobe.fish;
  assert.equal(store.unlockOrEquip('mouth:fish').fish,balance);
  assert.equal(store.prefs.mouthAccessory,'fish');
  assert.equal(store.prefs.accessory,'xmas');
  assert.equal(store.unlockOrEquip('neck:bag-teddy').fish,balance-prices['neck:bag-teddy']);
  assert.equal(store.prefs.neckAccessory,'bag-teddy');
  const trial=resolveWardrobePreview(store.prefs,{itemKey:'neck:bag-redpanda'});
  assert.equal(trial.neckAccessory,'bag-redpanda');
  assert.equal(trial.mouthAccessory,'fish');
  assert.equal(store.prefs.neckAccessory,'bag-teddy');
});
test('outfit export includes the three new categories and omits stats and location',()=>{
  const prefs={accessory:'xmas',neckAccessory:'bag-bear',mouthAccessory:'candy',mugStyle:'moonbun',ambientEffect:'letters'};
  const code=encodeOutfitShareCode('测试',{...prefs,position:{x:56,y:9},stats:{keys:27}});
  assert.deepEqual(decodeOutfitShareCode(code).outfit,prefs);
  assert.deepEqual(decodeOutfitShareCode(encodeOutfitShareCode('旧版',{accessory:'fish'})).outfit,
    {accessory:'none',mouthAccessory:'fish'});
});
test('all new store items have rendered thumbnails, ids survive settings validation',t=>{
  const store=memoryStore(t,{wardrobe:{unlocked:Object.keys(prices)}});
  const renderer=path.join(__dirname,'../src/renderer');
  const figures=['moonbun','puddingcat','berrycream','gelato','cloudcocoa','fairyhouse','musicbox','sail','ghostlamp','wishpine','pumpkin','macaron','pretzel','pinebun','flan','souffle','canele'];
  const rows=Object.keys(prices).filter(key=>/^(mouth:|aura:|neck:bag-)/.test(key));
  assert.equal(rows.length,31);
  for(const key of [...rows,...figures.map(id=>'mug:'+id)]){
    const [slot,id]=key.split(':');
    const field={neck:'neckAccessory',mouth:'mouthAccessory',mug:'mugStyle',aura:'ambientEffect'}[slot];
    store.set(field,id);
    assert.equal(store.prefs[field],id);
    const file=path.join(renderer,'wardrobe-assets',slot+'-'+id+'.webp');
    assert.equal(fs.readFileSync(file).toString('ascii',8,12),'WEBP',file);
  }
  assert.ok(fs.statSync(path.join(renderer,'skills/art/wand.webp')).size>1024);
});
test('one free figure and aura, and the baseline auto/off choices, work without a purchase',t=>{
  const store=memoryStore(t,{wardrobe:{fish:0}});
  for(const [slot,ids] of [['mug',['auto','moonbun']],['aura',['none','letters']]]){
    assert.deepEqual(Object.keys(prices).filter(k=>k.startsWith(slot+':')&&!prices[k]).sort(),ids.map(id=>slot+':'+id).sort());
    for(const id of ids)assert.equal(store.unlockOrEquip(slot+':'+id).ok,true);
  }
  assert.equal(store.wardrobe.fish,0);
});
test('ornaments, bags and effects preview without spending, charge once and restore on failed write',t=>{
  for(const key of ['mug:pumpkin','mug:wishpine','mug:flan','mug:matcha','aura:halloween','aura:christmas','aura:springfest','neck:bag-lamb','neck:bag-chefmouse']){
    const [slot,id]=key.split(':'),field={mug:'mugStyle',aura:'ambientEffect',neck:'neckAccessory'}[slot];
    const store=memoryStore(t,{wardrobe:{fish:prices[key]-1}});
    const prev=store.prefs[field];
    assert.equal(resolveWardrobePreview(store.prefs,{itemKey:key})[field],id,key);
    store.set(field,id);
    assert.equal(store.prefs[field],prev,key);
    assert.equal(store.unlockOrEquip(key).needed,1);
    store.wardrobe.fish++;
    store.flush=()=>false;
    assert.equal(store.unlockOrEquip(key).ok,false);
    assert.equal(store.prefs[field],prev);
    assert.equal(store.wardrobe.fish,prices[key]);
    assert.ok(!store.wardrobe.unlocked.includes(key));
    store.flush=()=>true;
    assert.equal(store.unlockOrEquip(key).unlockedNow,true);
    assert.equal(store.wardrobe.fish,0);
    assert.equal(store.prefs[field],id);
    const code=encodeOutfitShareCode('节日搭配',store.prefs);
    const saved=memoryStore(t,{prefs:decodeOutfitShareCode(code).outfit,wardrobe:store.wardrobe});
    assert.equal(saved.prefs[field],id,key);
    assert.equal(saved.unlockOrEquip(key).unlockedNow,false);
    assert.equal(saved.wardrobe.fish,0);
  }
});
test('active legacy desktop styles remain owned when moving to the paid catalog',t=>{
  const store=memoryStore(t,{prefs:{mugStyle:'ghostlamp',ambientEffect:'orbit'},wardrobe:{fish:1}});
  for(const key of ['aura:letters','aura:orbit','mug:moonbun','mug:ghostlamp'])assert.equal(store.unlockOrEquip(key).ok,true);
  assert.equal(store.wardrobe.fish,1);
});
test('music box turns the charm only, uses visible time, and honours reduced motion',()=>{
  const T=require('../assets/pet/third-party/7paws/three.min.js');
  const window={};
  const source=fs.readFileSync(path.join(__dirname,'../assets/pet/third-party/7paws/collectibles.js'),'utf8');
  require('node:vm').runInNewContext(source,{window});
  const {makeFigure,turnMusicStar}=window.MaoCollectibles;
  const box=makeFigure(T,'musicbox');
  const {position,spindle}=box.geometry.attributes;
  assert.equal(spindle.count,position.count);
  let turning=0,base=0;
  for(let i=0;i<position.count;i++){
    if(spindle.getX(i)){
      turning++;
      assert.ok(position.getY(i)>.48,'the plinth must not rotate');
    }else if(position.getY(i)<.44)base++;
  }
  assert.ok(turning>1000&&base>1000);
  const phase=box.material.uniforms.starPhase.value;
  for(let t=0;t<=1500;t+=50)turnMusicStar(box,t);
  assert.ok(Math.abs(phase.x)<1e-6&&Math.abs(phase.y-1)<1e-6);
  const before=phase.clone();
  turnMusicStar(box,32000);
  assert.ok(phase.equals(before));
  turnMusicStar(box,32040,true);
  assert.ok(phase.equals(new T.Vector2(1,0)));
  const moon=makeFigure(T,'moonbun');
  turnMusicStar(moon,100);
  assert.equal(moon.geometry.attributes.spindle,undefined);
});
test('desktop figures have real depth, one merged draw and usable toon shading',()=>{
  const T=require('../assets/pet/third-party/7paws/three.min.js');
  const window={};
  const source=fs.readFileSync(path.join(__dirname,'../assets/pet/third-party/7paws/collectibles.js'),'utf8');
  require('node:vm').runInNewContext(source,{window});
  const {desk,makeFigure}=window.MaoCollectibles;
  for(const id of Object.keys(desk)){
    const mesh=makeFigure(T,id),geo=mesh.geometry;
    assert.ok(mesh.isMesh && mesh.children.length===0 && !Array.isArray(mesh.material),id);
    geo.computeBoundingBox();
    const size=geo.boundingBox.getSize(new T.Vector3());
    assert.ok(size.z>size.x*.33 && Number.isFinite(geo.boundingSphere.radius),id);
    assert.equal(geo.attributes.color.count,geo.attributes.position.count,id);
    if(id!=='moonbun'){
      assert.equal(mesh.material.isShaderMaterial,true,id);
      assert.equal(geo.attributes.normal.count,geo.attributes.position.count,id);
      assert.ok(geo.attributes.normal.array.every(Number.isFinite),id);
    }
    if(id==='pumpkin'){
      // A ray through the cutout must travel farther than one hitting the rind.
      mesh.rotation.set(0,0,0);mesh.scale.setScalar(1);mesh.updateMatrixWorld();
      const hit=(x,y)=>new T.Raycaster(new T.Vector3(x,y,3),new T.Vector3(0,0,-1)).intersectObject(mesh)[0].point.z;
      assert.ok(hit(.32,.66)-hit(.32,.843)>.1);
    }
    geo.dispose();mesh.material.dispose();
  }
  assert.equal(makeFigure(T,'unknown'),null);
});
test('a daily card and its reward cannot be rerolled by reopening or changing level',t=>{
  const s=memoryStore(t),today=localDate(),balance=s.wardrobe.fish;
  s.flush=()=>false;
  assert.throws(()=>s.checkIn(today,5),/保存失败/);
  assert.equal(s.wardrobe.fish,balance);
  assert.equal(s.activity.draw,null);
  s.flush=()=>true;
  assert.equal(s.checkIn(today,2),true);
  const draw={...s.activity.draw};
  assert.ok(drawPaperId(draw));
  assert.equal(draw.level,2);
  assert.equal(s.checkIn(today,5),false);
  assert.deepEqual(s.activity.draw,draw);
  assert.equal(s.wardrobe.fish,balance+10);
  assert.deepEqual(activityFor(today,JSON.parse(JSON.stringify(s.activity))).draw,draw);
});
test('hourly activity uses local time, minute peaks and daily counters reset, streaks persist',()=>{
  const day=activityFor('2026-12-19');
  for(const second of [0,1,2,60,61])countActivity(day,'keys',new Date(2026,11,19,23,31,second));
  countActivity(day,'clicks',new Date(2026,11,19,6,45,0));
  assert.equal(day.peak,3);
  assert.equal(day.keys[23],5);assert.equal(day.clicks[6],1);
  assert.ok(checkedIn(day));
  const next=activityFor('2026-12-20',day);
  assert.equal(next.draw,null);assert.equal(next.keys[23],0);assert.equal(next.peak,0);
  assert.ok(checkedIn(next));assert.equal(next.streak,2);
  const gap=activityFor('2026-12-22',next);
  assert.ok(checkedIn(gap));assert.equal(gap.streak,1);assert.equal(gap.days,3);
  assert.equal(checkedIn(activityFor('2026-12-18',gap)),false);
});
test('all 3000 rolls map to one material, higher levels have more rare cards',()=>{
  let prior=0;
  for(const count of [0,3,10,20,32]){
    const ids=Array.from({length:3000},(_,roll)=>drawPaperId({roll,level:level(count)}));
    assert.deepEqual(new Set(ids),new Set(papers.map(p=>p.id)));
    const hits=ids.filter(id=>['prism','vinyl','aurora'].includes(id)).length;
    assert.ok(hits>prior);prior=hits;assert.equal(hits/30,rareChance(count));
  }
  assert.equal(drawPaperId({level:1,roll:3000}),null);
  assert.equal(drawPaperId({level:6,roll:0}),null);
});
test('a ticket does not invent missing activity, and keeps unlocked secrets after midnight',()=>{
  const date=new Date(2026,11,19,19),a=activityFor('2026-12-19');
  const state={stats:{keys:234,clicks:22,date:a.date},activity:a,prefs:{neckAccessory:'bag-teddy',mouthAccessory:'cookie'}};
  const pending=snapshot(state,null,null,date);
  assert.equal(pending.best,-1);assert.ok(pending.missing);
  assert.deepEqual(collect(pending,{}),{});
  checkedIn(a);countActivity(a,'keys',date);
  const d=snapshot(state,null,null,date);assert.equal(d.best,19);
  const book=collect(d,{});
  assert.equal(book.start,a.date);assert.equal(book.dress,a.date);
  const after=snapshot(state,null,null,new Date(2026,11,20,3));
  assert.equal(after.keys,0);assert.equal(after.card,null);
  assert.deepEqual(collect(after,book),book);
  assert.equal(new Set(badges.map(b=>b.id)).size,44);
});
