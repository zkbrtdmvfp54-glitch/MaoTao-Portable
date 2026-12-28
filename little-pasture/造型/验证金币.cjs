'use strict';
const assert=require('node:assert/strict');
const G=require('./每日金币.js');
const daily=day=>new Date(Date.UTC(2026,11,day)).toISOString().slice(0,10);
const items=Object.keys(G.costs).sort((a,b)=>G.costs[a]-G.costs[b]);
const amount=items.reduce((n,k)=>n+G.costs[k],0);
assert.equal(amount,231);
const s=G.read({},daily(1));
assert.equal(G.award(s,'manual','graze',daily(1)),3);
assert(G.buy(s,'sprout'));assert(!G.buy(s,'sprout'));assert.equal(s.gold,0);
for(let i=0;i<300;i++)assert.equal(G.award(s,'manual','graze',daily(1)),0);
const ordinary=G.manual.find(id=>id!=='graze'&&id!=='baa'&&id!==G.pick(daily(1)));
assert.equal(G.award(s,'manual',ordinary,daily(1)),1);
assert.equal(G.award(s,'manual','baa',daily(1)),2);
assert.equal(G.award(s,'stamp',null,daily(1)),1);
assert.equal(G.award(s,'stamp',null,daily(1)),0);
assert.equal(G.award(s,'idle','graze',daily(1)),1);
for(let i=0;i<800;i++)assert.equal(G.award(s,'idle','graze',daily(1)),0);
assert.equal(G.award(s,'bar',null,daily(1)),1);
assert.equal(G.award(s,'bar',null,daily(1)),0);
for(let i=0;i<90;i++)G.award(s,'use',60,daily(1));
assert.equal(G.award(s,'idle','nap',daily(1)),1);
assert.equal(G.total(s),14);
assert.equal(G.total(s),G.rows(s).reduce((n,r)=>n+r[1],0));
const restored=G.read(JSON.parse(JSON.stringify(s)),daily(1));
assert.deepEqual(restored,s);
assert.equal(G.award(restored,'manual','graze',daily(2)),3);
assert.equal(G.award(restored,'manual','graze',daily(1)),0);
assert.equal(restored.items[0],'sprout');
assert.equal(G.total(restored),3);
for(const [name,minutes,plays,visits] of [['轻度',5,['graze'],0],['日常',20,['graze','chase','jump'],1],['高频',90,G.manual,3]]){
  let sim=G.read({},daily(1)),spent=0,day=0;
  const purchased={};
  while(sim.items.length<items.length&&day<80){
    day++;const tag=daily(day);
    if(minutes>=20)G.award(sim,'stamp',null,tag);
    for(const action of plays)G.award(sim,'manual',action,tag);
    G.award(sim,'idle','graze',tag);
    for(let t=0;t<minutes;t++)G.award(sim,'use',60,tag);
    for(let i=0;i<visits;i++)G.award(sim,'bar',null,tag);
    G.award(sim,'idle','stretch',tag);
    for(const k of items)if(G.buy(sim,k)){spent+=G.costs[k];purchased[k]=day}
    assert(G.total(sim)<=14);assert(sim.gold>=0);
  }
  assert.equal(spent,231);assert.equal(sim.items.length,9);
  assert.equal(day,minutes===5?47:minutes===20?21:17);
  console.log(name,minutes+' 分钟，日收入 '+G.total(sim)+'，第 '+day+' 天集齐，余额 '+sim.gold,purchased);
}
console.log('已核对重复领取、首购、未购余额、跨日和存档恢复。');
// Test all 40,320 manual orderings, including cases when the 3rd action also
// finishes today's special. A preview must never mutate the ledger.
let orderings=0;
function visit(left,wallet){
  if(!left.length){
    assert.equal(G.total(wallet),9);
    assert.equal(G.award(wallet,'bar',1,daily(1)),0);
    assert.equal(G.award(wallet,'idle','graze',daily(1)),0);
    orderings++;return;
  }
  for(const n of left){
    const before=JSON.stringify(wallet),expected=G.forecast(wallet,n,daily(1));
    assert.equal(JSON.stringify(wallet),before);
    const next=JSON.parse(before);
    assert.equal(G.award(next,'manual',n,daily(1)),expected);
    assert(expected>=0&&expected<=5);
    assert.equal(G.award(next,'manual',n,daily(1)),0);
    visit(left.filter(i=>i!==n),next);
  }
}
visit(G.manual,G.read({},daily(1)));
assert.equal(orderings,40320);
const alt=G.read({},daily(1));
for(const n of ['graze',G.pick(daily(1)),...G.manual.filter(id=>id!=='graze'&&id!==G.pick(daily(1))).slice(0,3)])G.award(alt,'manual',n,daily(1));
assert.equal(G.total(alt),9);
assert.equal(G.award(alt,'stamp',null,daily(1)),1);
for(let i=0;i<90;i++)G.award(alt,'use',60,daily(1));
assert.equal(G.total(alt),14);
for(const balance of [0,17,59,60,291,998]){
  const legacy=G.read({items,gold:balance,equipped:'sprout'},daily(1));
  for(let day=1;day<=28;day++){
    const before=legacy.gold;
    for(let i=0;i<90;i++)G.award(legacy,'use',60,daily(day));
    for(const id of G.manual)G.award(legacy,'manual',id,daily(day));
    assert.equal(G.total(legacy),legacy.gold-before);
    assert(G.total(legacy)<=14);
  }
  assert.equal(legacy.gold,Math.max(balance,60));
  assert.equal(G.room(legacy),0);
}
const capped=G.read({gold:290},daily(1));
assert.equal(G.award(capped,'manual','graze',daily(1)),1);
assert.equal(G.total(capped),1);
assert.equal(G.award(capped,'manual','jump',daily(1)),0);
for(const i of items)assert(G.buy(capped,i));
assert.equal(capped.gold,60);
assert.equal(G.room(capped),0);
assert.equal(G.total(G.read(JSON.parse(JSON.stringify(capped)),daily(1))),1);
console.log(orderings+' 种互动顺序、替代路线、实际入账、跨日上限与旧余额均通过。');

assert.equal(G.reserve,60);
assert.equal(G.costs.shishi,60);
assert.equal(G.fullSet,231);
assert.equal(Math.ceil(G.costs.shishi/11),6);
assert.equal(Math.ceil((G.costs.shishi+G.costs.sprout)/11),6);
let prior=G.read({gold:7,items:['sprout','shishi'],equipped:'shishi',tone:4},daily(1));
assert.equal(prior.gold,7);
assert.equal(prior.equipped,'shishi');
assert.equal(prior.tone,4);
assert(!G.buy(prior,'shishi'));
assert.equal(prior.gold,7);
const lion=G.read({gold:59},daily(1));
assert(!G.buy(lion,'shishi'));
assert.equal(lion.gold,59);
assert.equal(G.award(lion,'idle','graze',daily(1)),1);
assert(G.buy(lion,'shishi'));
assert.equal(lion.gold,0);
assert.equal(lion.equipped,'shishi');
console.log('狮帽 60 枚，试戴、差 1 枚、余额刚好、跨版保留均通过。');

const dates=G.read({},'2028-02-28');
for(const d of ['2028-02-28','2028-02-29','2028-03-01']){
  assert.equal(G.award(dates,'stamp',null,d),1);
  for(let i=0;i<15;i++)assert.equal(G.award(dates,'stamp',null,d),0);
}
assert.equal(dates.gold,3);
const feb=G.monthView(dates,'2028-02','2028-03-01');
assert.equal(feb.days,29);assert.equal(feb.count,2);assert.equal(feb.offset,1);assert.equal(feb.streak,3);
assert.equal(G.monthView(dates,'2028-03','2028-03-02').streak,3);
assert.equal(G.monthView(dates,'2028-03','2028-03-03').streak,0);
assert.equal(G.award(dates,'stamp',null,'2028-03-03'),1);
assert.equal(G.award(dates,'stamp',null,'2028-03-02'),0);
assert.equal(G.monthView(dates,'2028-03','2028-03-03').streak,1);
const savedDates=G.read(JSON.parse(JSON.stringify(dates)),'2028-03-03');
assert.deepEqual(savedDates,dates);
const onNewYear=G.read({stamps:['2026-12-31','2027-01-01','2027-01-01','2027-02-29','wrong']},'2027-01-01');
assert.equal(G.monthView(onNewYear,'2027-01','2027-01-01').streak,2);
assert.equal(onNewYear.stamps.length,2);
assert.equal(G.award(onNewYear,'stamp',null,'2027-01-01'),0);
const full=G.read({items,gold:60},daily(1));
assert.equal(G.award(full,'stamp',null,daily(1)),0);
assert.equal(full.stamps.length,1);
assert.equal(G.monthView(full,'2026-12',daily(1)).signed,true);
console.log('打卡日历已验证跨月、闰日、跨年、漏签、重启、重复点击与满余额盖章。');
