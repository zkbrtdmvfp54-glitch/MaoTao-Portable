const test = require('node:test');
const assert = require('node:assert/strict');
let wallet, rules, catalog, FishingEngine, SEASONS, key, saved, events, commands;

test.before(async () => {
  rules=await import('../src/renderer/fishing/fishery.js');
  catalog=await import('../src/renderer/fishing-catalog.js');
  ({FishingEngine} = await import('../src/renderer/fishing/engine.js'));
  ({SEASONS} = await import('../src/renderer/fishing/seasons.js'));
  ({FISHING_KEY:key} = await import('../src/renderer/chromatic-keyboard.js'));
});
test.beforeEach(() => {
  wallet=30;
  saved = new Map();
  events = [];
  commands = [];
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem: k => saved.get(k) ?? null,
    setItem: (k,v) => saved.set(k,v)
  }});
});
const open = (api={fishingTrade:async(id,n)=>[true,wallet+=n]}) => {
  const e=new FishingEngine(event=>events.push(event),api);
  e.coins=wallet;
  return e;
};

test('pinned view projects the collection without touching storage, sanitizes weights and reuses unchanged models',async()=>{
  const {readResidents}=await import('../src/renderer/fishing/residents.js');
  const records=Array.from({length:22},(_,i)=>({
    uid:'one-'+i,speciesId:i%2?'whale_shark':'green_turtle',variant:i%2?'normal':'chromatic',
    weightKg:i===0?'broken':i===1?'-25':'11.25'
  }));
  const data={inventory:[null,records[0],{...records[1],variant:'broken'},...records],
    aquariumUids:records.map(f=>f.uid),tankClock:1,featured:records[0].uid};
  const raw=JSON.stringify(data);
  const view=readResidents(raw);
  assert.equal(view.demo,false);
  assert.equal(view.aquarium.length,18);
  assert.equal(view.featured,records[0].uid);
  assert.equal(view.tankClock,1);
  assert.deepEqual(view.aquarium.slice(0,3).map(f=>f.weightKg),[0,0,11.25]);
  const again=readResidents(raw,false,view.aquarium);
  assert.equal(again.aquarium[0],view.aquarium[0]);
  const empty=readResidents(JSON.stringify({...data,aquariumUids:[]}));
  assert.equal(empty.featured,'');assert.equal(empty.aquarium.length,0);
  assert.equal(empty.demo,false);
  assert.ok(readResidents('invalid').demo);
  assert.ok(readResidents(raw,true).demo);
  assert.equal(saved.size,0);
});

test('existing v2 catches, variants, tank, clock and rod survive travel and relaunch',()=>{
  const old = open();
  const bonus = old.createFishInstance('clownfish','chromatic',true);
  old.inventory.unshift(bonus);
  old.toggleInTank(bonus.uid);
  const legacy = JSON.parse(saved.get(key));
  delete legacy.islandId;
  delete legacy.tankClock;
  legacy.rodLevel = 3;
  legacy.timeModeIdx = 0;
  legacy.autoMode = false;
  saved.set(key,JSON.stringify(legacy));
  const e = open();
  assert.equal(e.islandId,'spring');
  assert.equal(e.timeModeIdx,SEASONS[0].time);
  assert.equal(e.tankClock,0);
  assert.equal(e.rodLevel,3);
  assert.ok(e.discovered.has('clownfish:chromatic'));
  assert.deepEqual(SEASONS.map(p=>p.name),['春野','夏夜','秋林','冰湖']);
  for (const p of SEASONS) {
    e.chooseIsland(p.id);
    const reload = open();
    assert.equal(reload.islandId,p.id);
    assert.equal(reload.timeModeIdx,p.time);
    assert.equal(reload.tankClock,0);
    assert.equal(reload.autoMode,false);
    assert.equal(reload.aquarium.length,3);
    assert.deepEqual(reload.inventory[0],bonus);
  }
});

test('day, dusk and night persist in the aquarium without changing any island',()=>{
  const e=open();
  assert.equal(e.tankClock,2);
  for(const expected of [1,0,2]){
    e.cycleTankClock();
    for(const island of SEASONS){
      e.chooseIsland(island.id);
      const reloaded=open();
      assert.equal(reloaded.tankClock,expected);
      assert.equal(reloaded.timeModeIdx,island.time);
    }
  }
});

test('menu-only mode value does not skip starter fish and the sell action protects residents and rare items',async()=>{
  saved.set(key,JSON.stringify({autoMode:false}));
  const e = open();
  assert.equal(e.autoMode,false);
  assert.equal(e.inventory.length,2);
  assert.equal(open().totalCaught,0);
  const f = e.inventory[0];
  assert.equal(e.canSell(f),false);
  e.toggleInTank(f.uid);
  assert.equal(e.canSell(f),true);
  e.inventory.push(e.createFishInstance('clownfish','chromatic',false),e.createFishInstance('clownfish','normal',true));
  await e.sellCommonNormalFish();
  assert.equal(e.inventory.length,3);
  assert.equal(open().coins,30+f.sellPrice);
  assert.equal(open().aquarium.length,1);
});

test('keypress acceleration is bounded, and never extends the final second',()=>{
  const e = open();
  const before = e.waitRemaining;
  for (let i=0;i<250;i++) e.onKeyPress(true);
  assert.ok(Math.abs(e.waitRemaining - (before-e.waitMax*.4))<.0001);
  assert.equal(e.keyCount,0);
  e.keyBoostWindow = 0;
  e.waitRemaining = .5;
  e.onKeyPress();
  assert.equal(e.waitRemaining,.5);
  assert.equal(e.keyCount,1);
});

test('auto and held manual reels catch once and cast again without a second reward',()=>{
  for (const auto of [true,false]) {
    const e = open();
    e.autoMode = auto;
    const before = e.totalCaught;
    e.tick(e.waitRemaining+.1);
    assert.equal(e.state,'BITE');
    e.reel.holding = !auto;
    e.reel.progress = .999;
    e.reel.fishPos = 50;
    e.tick(.04);
    assert.equal(e.state,'CAUGHT_SHOW');
    assert.equal(events.at(-1).isManual,!auto);
    assert.equal(open().totalCaught,before+1);
    e.tick(3.25);
    assert.equal(e.state,'WAITING');
    assert.equal(e.totalCaught,before+1);
  }
});

test('only equipped rods affect fishing, no local wallet or purchases, switching preserves wait progress',async()=>{
  const e=open(null);
  const {RODS}=await import('../src/renderer/fishing/rods.js');
  assert.deepEqual(RODS.map(r=>r.tier),['普通','R','SR','SSR']);
  e.tick(14);
  let prev=29;
  for(const r of RODS) {
    e.equipRod(r.id);
    assert.equal(e.rodId,r.id);
    assert.ok(e.waitMax<prev);
    assert.equal(e.waitRemaining/e.waitMax,.5);
    prev=e.waitMax;
  }
  e.equipRod('invalid');
  assert.equal(e.rodId,'sprout');
  for(const kind of ['bait','hook','rod','tank']) assert.ok(!await e.trade(kind));
  e.log.catches=4;
  assert.ok(!await e.trade('order','catches'));
  e.save();
  const data=JSON.parse(saved.get(key));
  for (const name of ['rodId','coins','localCoins','tokens','unlocked','hookLevel'])
    assert.equal(Object.hasOwn(data,name),false);
});

test('desktop wardrobe prices agree, purchases persist once, failures roll back, achievement is free',async()=>{
  const fs=require('node:fs'), path=require('node:path'),os=require('node:os');
  const {SettingsStore,WARDROBE_PRICES}=require('../src/main/settings.js');
  const {RODS}=await import('../src/renderer/fishing/rods.js');
  const budget=RODS.reduce((sum,r)=>sum+r.price,0);
  const folder=fs.mkdtempSync(path.join(os.tmpdir(),'maotao-rod-'));
  const store=new SettingsStore(folder);
  assert.equal(store.wardrobe.rod,'sprout');
  store.wardrobe.fish=0;
  assert.equal(store.unlockOrEquip('rod:sol').ok,false);
  store.wardrobe.fish=budget-255;
  assert.deepEqual(store.fishingTrade('fish-sale-000031',255),[true,budget]);
  assert.throws(()=>store.fishingTrade('fish-sale-000032',-1));
  const fail=new SettingsStore(folder);
  fail.flush=()=>false;
  assert.equal(fail.unlockOrEquip('rod:jade').ok,false);
  assert.equal(fail.wardrobe.fish,budget);
  assert.equal(fail.wardrobe.rod,'sprout');
  assert.equal(fail.wardrobe.unlocked.includes('rod:jade'),false);
  for(const r of RODS){
    const id='rod:'+r.id;
    assert.equal(WARDROBE_PRICES[id],r.price);
    const before=store.wardrobe.fish;
    assert.equal(store.unlockOrEquip(id).ok,true);
    assert.equal(store.wardrobe.fish,before-r.price);
    assert.equal(new SettingsStore(folder).wardrobe.rod,r.id);
  }
  const reload=new SettingsStore(folder);
  for(const r of RODS)assert.ok(reload.unlockOrEquip('rod:'+r.id).ok);
  assert.deepEqual(reload.fishingTrade('fish-sale-000031',255),[true,0]);
  assert.equal(reload.equipChromatic({chromaticCount:125}).ok,false);
  assert.ok(reload.equipChromatic({chromaticCount:126}).ok);
  assert.equal(new SettingsStore(folder).prefs.keyboardNeon,true);
  assert.equal(reload.wardrobe.fish,0);
});

test('full bag pauses without losing old fish, consumes no bait and resumes after sale',async()=>{
  const e = open();
  const first = e.aquarium[0].uid;
  while(e.inventory.length<120)e.inventory.unshift(e.createFishInstance('clownfish','normal',false));
  const before=e.inventory.map(f=>f.uid);
  e.save();
  e.tick(4000);
  assert.equal(e.state,'WAITING');
  assert.ok(!e.cast(true));
  e.resolveCatch(false);
  assert.equal(e.specialBait,1);
  const reload = open();
  assert.equal(reload.inventory.length,120);
  assert.ok(reload.aquarium.some(f=>f.uid===first));
  assert.deepEqual(reload.inventory.map(f=>f.uid),before);
  await reload.sellCommonNormalFish();
  assert.equal(reload.inventory.length,2);
  assert.ok(reload.cast(true));
  reload.tick(1.2);
  assert.equal(reload.state,'BITE');
});

test('all 140 species have exactly one habitat, with all rarities and the original eight families on each island',()=>{
  const all=Object.values(rules.HABITATS).flat();
  assert.equal(all.length,140);
  assert.equal(catalog.TOTAL_SPECIES_COUNT,all.length);
  assert.equal(catalog.REWARD_SPECIES_IDS.length,126);
  assert.equal(new Set(all.map(id=>catalog.FISH_CATALOG[id].arch)).size,12);
  assert.deepEqual(all.sort(),catalog.SPECIES_IDS.slice().sort());
  for(const {id} of SEASONS) {
    const stock=rules.HABITATS[id].map(s=>catalog.FISH_CATALOG[s]);
    assert.equal(new Set(stock.filter(f=>catalog.REWARD_SPECIES_IDS.includes(f.id)).map(f=>f.arch)).size,8);
    assert.ok(stock.some(f=>f.arch==='shark'));
    for(const tier of rules.RARITIES)assert.ok(stock.some(f=>f.rarity===tier));
  }
});

test('cast can accelerate a round only once, regional catches and records survive relaunch',()=>{
  const e=open();
  for(const p of SEASONS) {
    e.chooseIsland(p.id);
    for(let i=0;i<35;i++) {
      assert.ok(e.cast(i%2===0));
      assert.equal(e.waitRemaining,i%2===0?1.1:3.6);
      assert.equal(e.cast(true),false);
      e.tick(4);
      e.resolveCatch(false);
      const f=e.lastCaught;
      assert.ok(rules.HABITATS[p.id].includes(f.speciesId));
      assert.equal(f.islandId,p.id);
      const prev=e.totalCaught;
      e.resolveCatch(false);
      assert.equal(prev,e.totalCaught);
      if(e.inventory.length>=110)e.inventory=e.inventory.slice(0,60).concat(e.aquarium.filter(f=>!e.inventory.slice(0,60).includes(f)));
      e.tick(3.3);
    }
  }
  assert.deepEqual(open().records,e.records);
  assert.equal(open().totalCaught,140);
});

test('manual hold, release, precision, streak and escape are tied to the reeling simulation',()=>{
  const e=open();
  e.autoMode=false;
  e.aimTime=Math.PI/2/2.72;
  assert.ok(e.inTarget && e.cast());
  e.tick(1.2);
  const r=e.reel;
  for(let i=0;i<200&&e.state==='BITE';i++) {
    r.fishPos=r.fishTarget=50;
    r.fishRetargetIn=1;
    r.holding=r.barPos+r.barWidth/2+r.barVel*.19<50;
    e.tick(1/60);
  }
  assert.equal(e.state,'CAUGHT_SHOW');
  assert.ok(events.at(-1).perfect);
  assert.equal(e.log.precision,1);
  assert.equal(open().bestStreak,1);
  e.tick(4);
  e.tick(30);
  for (let i=0;i<150 && e.state==='BITE';i++) {
    e.reel.fishPos=e.reel.fishTarget=92;
    e.tick(.04);
  }
  assert.equal(e.streak,0);
  assert.equal(e.state,'WAITING');
});

test('favorite, resident, jumbo, variant and rare are never bulk sold, featured display persists',async()=>{
  const e=open();
  const f=e.inventory[0];
  e.feature(f.uid);
  assert.equal(open().featured,f.uid);
  assert.ok(!await e.trade('sale',[f.uid]));
  e.toggleInTank(f.uid);
  assert.equal(open().featured,'');
  e.toggleFavorite(f.uid);
  assert.ok(!await e.trade('sale',[f.uid]));
  const rare=e.createFishInstance('blue_tang','normal',false);
  const regular=e.createFishInstance('clownfish','normal',false);
  e.inventory.push(rare,regular,e.createFishInstance('clownfish','shiny',false),e.createFishInstance('clownfish','normal',true));
  assert.ok(!await e.trade('sale',[rare.uid,regular.uid]));
  assert.ok(await e.sellCommonNormalFish());
  assert.equal(e.inventory.length,5);
  assert.ok(await e.trade('sale',[rare.uid]));
  assert.ok(!await e.trade('sale',[rare.uid]));
  assert.ok(open().inventory.find(v=>v.uid===f.uid).favorite);
});

test('daily orders are claimable once per day, bait stock and thematic displays persist',async()=>{
  const e=open();
  assert.ok(!await e.trade('order','precision'));
  e.log.precision=2;
  assert.ok(await e.trade('order','precision'));
  assert.ok(!await open().trade('order','precision'));
  assert.equal(open().coins,42);
  e.log.day--;
  e.refreshDay();
  assert.equal(e.log.precision,0);
  assert.deepEqual(e.log.claimed,[]);
  e.tankTheme='moon';
  Object.assign(e.log,{precision:2,catches:4,local:3});
  for(const o of rules.orders(e.log))assert.ok(await e.trade('order',o.id));
  assert.equal(open().tankTheme,'moon');
  assert.equal(open().rainbowBait,1);
  assert.equal(wallet,67);
  const missing=rules.HABITATS.spring[0];
  for(const id of rules.HABITATS.spring.slice(1))e.discovered.add(id+':chromatic');
  e.resolveCatch(false);
  assert.equal(e.lastCaught.variant,'chromatic');
  assert.equal(e.lastCaught.speciesId,missing);
  assert.equal(open().rainbowBait,0);
  assert.equal(wallet,67);
});

test('wallet blocks double clicks and recovers the same receipt after interruption',async()=>{
  let balance=100;
  const seen=new Set();
  const api={fishingTrade:async(id,n)=>{
    commands.push(id);
    if(!seen.has(id)) {
      if(balance+n<0)return [false,balance];
      balance+=n;
      seen.add(id);
      throw Error('closing window after wallet commit');
    }
    return [true,balance];
  }};
  const a=open(api);
  a.coins=100;
  a.log.catches=4;
  const p=a.trade('order','catches');
  assert.equal(await a.trade('order','catches'),false);
  assert.equal(await p,false);
  assert.equal(balance,105);
  assert.equal(commands.length,1);
  const b=open(api);
  assert.ok(b.pending);
  assert.ok(await b.trade());
  assert.deepEqual(commands,[commands[0],commands[0]]);
  assert.equal(b.coins,105);
  assert.ok(!open().pending);
  assert.deepEqual(open().log.claimed,['catches']);
  assert.ok(!await b.trade('order','catches'));
  assert.equal(b.coins,105);
});

test('storage errors before a claim never credit the desktop wallet',async()=>{
  const e=open({fishingTrade:()=>commands.push('unexpected')});
  globalThis.localStorage.setItem=()=>{throw Error('quota')};
  e.log.catches=4;
  assert.equal(await e.trade('order','catches'),false);
  assert.deepEqual(commands,[]);
  assert.equal(e.pending,null);
});

test('manual steering accelerates, brakes and follows at the same speed at 30, 60 and 120 Hz',()=>{
  function trace(rate) {
    const e=open();
    e.autoMode=false;
    e.tick(e.waitRemaining+.01);
    const r=e.reel;
    r.fishPos=48;
    r.fishTarget=64;
    r.fishRetargetIn=9;
    const run=seconds=>{for(let i=0;i<Math.round(seconds*rate);i++)e.tick(1/rate);};
    const center=r.barPos;
    run(.3);
    assert.equal(r.barPos,center);
    assert.equal(r.progress,.34);
    r.holding=true;
    run(.3);
    const right=r.barPos;
    assert.ok(right>center+11 && r.barVel>50);
    r.holding=false;
    run(.3);
    assert.ok(r.barPos<right-8 && r.barVel<0);
    assert.equal(e.state,'BITE');
    return [right,r.barPos,r.fishPos,100*r.progress];
  }
  const slow=trace(30);
  for(const rate of [60,120]) trace(rate).forEach((n,i)=>assert.ok(Math.abs(n-slow[i])<1.2));
});

test('drag steering clamps to the shore and gives back control on release',()=>{
  const e=open();
  e.autoMode=false;
  e.tick(e.waitRemaining+.01);
  const r=e.reel;
  r.fishPos=r.fishTarget=50;
  r.fishRetargetIn=9;
  r.pointerAim=-400;
  e.tick(.32);
  assert.ok(r.played && r.barPos>=0 && r.barPos<.1);
  r.pointerAim=320;
  e.tick(.35);
  assert.ok(r.barPos+r.barWidth<=100 && r.barPos+r.barWidth>99.9);
  r.pointerAim=50;
  e.tick(.3);
  assert.ok(r.inZone && Math.abs(r.barPos+r.barWidth/2-50)<.1);
  r.pointerAim=null;
  r.holding=false;
  e.tick(.2);
  assert.ok(r.barVel<0 && r.barPos+r.barWidth/2<45);
});

test('a cast locks the marker result and waiting duration until the next round',()=>{
  const e=open();
  e.autoMode=false;
  e.aimTime=Math.PI/2/2.72;
  assert.ok(e.cast());
  const remaining=e.castDuration;
  assert.equal(remaining,1.1);
  e.tick(.2);
  assert.equal(e.cast(false),false);
  assert.ok(e.precision);
  assert.equal(e.castDuration,remaining);
  assert.equal(events.filter(x=>x.type==='CAST').length,1);
  e.tick(1);
  assert.equal(e.state,'BITE');
});
