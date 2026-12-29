const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const {SettingsStore}=require('../src/main/settings.js');
const wok=require('../src/wok/wok-recipes.json');
const drinks=require('../src/renderer/kitchen/coffee.json');
const today='2026-12-17';
const menus={wok:wok.recipes,coffee:drinks.recipes};
let Round,ingredients,createService,sale;
test.before(async()=>{
  ({Round,ingredients}=await import('../src/renderer/kitchen/round.js'));
  ({createService,sale}=await import('../src/renderer/kitchen/service.js'));
});
function makeStore(t){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'maotao-shop-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  return {store:new SettingsStore(dir),dir};
}

test('the 140 dishes and 61 drinks work by typing, tapping and pausing',()=>{
  assert.equal(menus.wok.length,140);
  assert.equal(menus.coffee.length,61);
  const products=new Set();
  const items=new Set([...wok.staples,...wok.ingredients,...wok.seasonings].map(i=>i.id));
  for(const [mode,recipes] of Object.entries(menus)){
    for(const r of recipes){
      assert.ok(r.name&&r.id&&!products.has(r.id));products.add(r.id);
      if(mode==='wok')assert.ok(ingredients(r).every(id=>items.has(id)));
      for(const method of ['pulse','action']){
        const round=new Round(mode,r);
        for(let i=0;i<250;i++)round.tick(.1);
        assert.equal(round.progress,0);
        assert.equal(round.phase,0);
        let finishes=0;
        for(let i=0;i<350&&!round.done;i++){
          if(i%3===0)round[method]();
          if(round.tick(.1)==='done')finishes++;
        }
        assert.ok(round.done,r.id+' '+method);
        assert.ok(round.stars>=1&&round.stars<=3);
        assert.equal(finishes,1);
        const score=round.stars;
        for(let i=0;i<500;i++){
          assert.equal(round.tick(.12),undefined);round.pulse();round.action();
        }
        assert.equal(round.stars,score);
        assert.equal(round.phase,3);
      }
    }
  }
});

test('foam and stirring wait for input and the final animation emits only once',()=>{
  const c=new Round('coffee',menus.coffee[0]);
  assert.equal(c.stroke(1),'next');
  c.tick(.1);c.tick(.1);
  assert.equal(c.action(),'brew');
  for(let i=0;i<23;i++)c.tick(.1);
  assert.ok(c.perfect);
  assert.equal(c.action(),'stop');
  c.stroke(.36);
  for(let i=0;i<360;i++)c.tick(.1);
  assert.equal(c.progress,.36);
  assert.equal(c.stroke(Infinity),undefined);
  assert.equal(c.stroke(.64),'pour');
  assert.equal(c.action(),undefined);
  for(let i=0;i<6;i++)assert.equal(c.tick(.1),undefined);
  assert.equal(c.tick(.1),'done');
  assert.equal(c.stars,3);
  const w=new Round('wok',menus.wok[0]);
  for(let i=0;i<w.queue.length;i++){w.action();w.tick(.1);w.tick(.1);}
  assert.equal(w.phase,1);
  w.stroke(.1);
  for(let i=0;i<900;i++)w.tick(.1);
  assert.equal(w.progress,.1);
  w.stroke(.9);
  for(let j=0;j<2;j++){
    for(let i=0;i<50&&!w.perfect;i++)w.tick(.05);
    assert.equal(w.action(),'toss');
    for(let i=0;i<14;i++)w.tick(.05);
  }
  w.tick(.1);
  assert.ok(w.done);assert.equal(w.stars,3);
});

test('two independent 100 limits persist across restart and leave surplus products in stock',t=>{
  const {dir,store}=makeStore(t);
  const balance=store.wardrobe.fish;
  for(const [mode,recipes] of Object.entries(menus)){
    const recipe=recipes[0].id;
    const send=(seq,stars,action,date=today)=>store.kitchenOrder(mode,{seq,recipe,stars,action},date);
    for(let i=0;i<11;i++){
      const stars=i===9?2:3;
      const added=send(2*i+1,stars,'finish');
      const expected=i===9?7:i===10?3:10;
      assert.equal(sale(added,recipe,stars).amount,expected);
      const paid=send(2*i+2,stars,'sell');
      assert.equal(paid.balance,added.balance+expected);
      assert.deepEqual(send(2*i+2,stars,'sell'),paid);
    }
    const extra=send(23,3,'finish');
    assert.equal(extra.earned,100);
    assert.equal(sale(extra,recipe,3).amount,0);
    assert.throws(()=>send(24,3,'sell'));
    assert.throws(()=>send(24,3,'sell','2026-12-16'));
    assert.equal(store.kitchenOrder(mode,null,today).items[recipe].stock[2],1);
  }
  const reopened=new SettingsStore(dir);
  assert.equal(reopened.wardrobe.fish,balance+200);
  for(const [mode,recipes] of Object.entries(menus)){
    assert.equal(reopened.kitchenOrder(mode,null,today).earned,100);
    const next=reopened.kitchenOrder(mode,{seq:24,recipe:recipes[0].id,stars:3,action:'sell'},'2026-12-18');
    assert.equal(next.earned,10);
    assert.equal(next.items[recipes[0].id].made,12);
  }
  assert.equal(reopened.wardrobe.fish,balance+220);
});

test('the native ledger is authoritative and a failed save rolls back the wallet and stock',t=>{
  const {store}=makeStore(t);
  const balance=store.wardrobe.fish;
  const o={recipe:'latte',action:'finish',seq:1,stars:3};
  const send=change=>store.kitchenOrder('coffee',{...o,...change},today);
  for(const invalid of [{seq:3},{action:'buy'},{action:'sell'},{recipe:'__proto__'},{stars:0},{stars:4}]){
    assert.throws(()=>send(invalid));
  }
  assert.throws(()=>store.kitchenOrder('wok',o,today));
  assert.throws(()=>store.kitchenOrder('raw',o,today));
  const finished=send({});
  assert.equal(finished.items.latte.stock[2],1);
  const sell={seq:2,action:'sell',price:9999};
  store.flush=()=>false;
  assert.throws(()=>send(sell));
  assert.equal(store.wardrobe.fish,balance);
  assert.deepEqual(store.kitchenOrder('coffee',null,today),finished);
  delete store.flush;
  assert.equal(send(sell).paid,10);
});

test('a lost reply, crash or stale pending record never duplicates a sale or blocks a new order',async t=>{
  const {store}=makeStore(t),cache=new Map();
  const storage={getItem:k=>cache.get(k)??null,setItem:(k,v)=>cache.set(k,v),removeItem:k=>cache.delete(k)};
  const balance=store.wardrobe.fish;
  const failure={before:false,after:false};
  const api={kitchenOrder:async order=>{
    if(order&&failure.before)throw Error('write failed');
    const status=store.kitchenOrder('coffee',order,today);
    if(order&&failure.after)throw Error('ipc closed');
    return status;
  }};
  const connect=async()=>{
    const s=createService('coffee',api,storage);
    await s.refresh(menus.coffee);
    return s;
  };
  let s=await connect();
  failure.before=true;
  await assert.rejects(s.send('finish','latte',3));
  failure.before=false;
  assert.ok(s.pending);
  s=await connect();
  assert.equal(s.status.items.latte.stock[2],1);
  failure.after=true;
  await assert.rejects(s.send('sell','latte',3));
  failure.after=false;
  s=await connect();
  assert.equal(s.pending,null);
  assert.equal(s.status.balance,balance+10);
  assert.equal(s.status.items.latte.stock[2],0);
  for(const bad of ['{','{"seq":3}','{"seq":3,"recipe":"latte","action":"sell","stars":3}',
    '{"seq":3,"recipe":"soup","action":"finish","stars":3}']){
    storage.setItem('maotao.pending.coffee',bad);
    s=await connect();assert.equal(s.pending,null);
  }
  const delivery=s.send('finish','latte',2);
  assert.throws(()=>s.send('finish','latte',2));
  await delivery;
  assert.equal(s.status.items.latte.made,2);
});

test('books cover every recipe once and the next order favors undiscovered items',async()=>{
  const {categoryList,drawRecipe}=await import('../src/renderer/kitchen/catalog.js');
  assert.equal(new Set(menus.coffee.map(r=>r.art)).size,61);
  for(const [mode,menu] of Object.entries(menus)){
    const chapters=categoryList(mode);
    assert.equal(chapters.length,6);
    assert.deepEqual(chapters.map(c=>menu.filter(r=>r.category===c).length),
      mode==='coffee'?[10,10,11,10,10,10]:[40,20,20,20,20,20]);
    const records=Object.fromEntries(menu.slice(1).map(r=>[r.id,{made:1}]));
    const rng=()=>.5;
    assert.equal(drawRecipe(menu,records,menu[1].id,rng),menu[0]);
    assert.notEqual(drawRecipe(menu,records,menu[0].id,rng),menu[0]);
    assert.equal(records[menu[0].id],undefined);
    const r=new Round(mode,drawRecipe(menu,records,null,rng));
    r.pulse();r.pulse();
    for(let i=0;i<80;i++)r.tick(.05);
    assert.equal(r.done,false);
    if(mode==='wok')assert.equal(r.dropTimes.length,2);
  }
});
