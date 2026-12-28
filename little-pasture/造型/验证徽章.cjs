'use strict';
// Run "node 造型/验证徽章.cjs". No WebView, clock overrides or user data.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const B=require('./徽章记录.js'),G=require('./每日金币.js');
const seq=(start,n,step=1)=>Array.from({length:n},(_,i)=>G.shift(start,i*step));
const empty=B.index([]);
assert.equal(empty.count,0);assert.equal(empty.types,0);
for(const item of [...B.vows,...B.weekly]){
  const test=B.entry(empty,item);
  assert.equal(test.owned,false);assert.equal(test.date,'');assert.equal(test.quantity,0);
}
assert.equal(B.vows.length,9);assert.equal(B.weekly.length,7);
assert.equal(new Set([...B.vows,...B.weekly].map(p=>p.code)).size,16);
const weekend=B.index(['2026-12-27','2026-12-26','2026-12-27','2026-02-29','oops',null]);
assert.deepEqual(weekend.dates,['2026-12-26','2026-12-27']);
assert.deepEqual(B.forDay(weekend,'2026-12-26').map(p=>p.id),['first','weekend','berry']);
assert.deepEqual(B.forDay(weekend,'2026-12-27').map(p=>p.id),['night']);
assert.deepEqual(B.forDay(weekend,'2026-12-25'),[]);
const leap=B.index(seq('2028-02-28',3));
assert.equal(leap.won.three,'2028-03-01');assert.equal(leap.best,3);
assert.equal(leap.won.weekend,undefined);
const overYear=B.index(seq('2026-12-27',7));
assert.equal(overYear.won.rainbow,'2027-01-02');
const missed=B.index([...seq('2026-12-28',3),...seq('2027-01-01',5)]);
assert.equal(missed.best,5);assert.equal(missed.won.three,'2026-12-30');
assert.equal(missed.won.rainbow,undefined);
const gaps=B.index(seq('2026-12-28',100,2));
assert.equal(gaps.best,1);assert.equal(gaps.won.three,undefined);
assert.equal(gaps.won.letter,gaps.dates[9]);assert.equal(gaps.won.lion,gaps.dates[99]);
const raw=seq('2026-12-28',110),history=raw.slice().reverse();
const all=B.index(history);
assert.deepEqual(history,raw.slice().reverse());
assert.equal(all.best,110);assert.equal(all.types,7);assert.equal(all.count,9);
assert.deepEqual({...all.won},{first:raw[0],weekend:raw[5],three:raw[2],rainbow:raw[6],letter:raw[9],moon:raw[14],balloon:raw[29],garden:raw[49],lion:raw[99]});
const prizes=raw.flatMap(day=>B.forDay(all,day));
assert.equal(prizes.length,119);
assert.equal(new Set(prizes.map(q=>q.code)).size,119);
for(const [i,day] of raw.entries()){
  const gifts=B.forDay(all,day);
  assert.ok(gifts.every(q=>q.owned&&q.date===day));
  const today=gifts.at(-1);assert.equal(today.weekday,i%7);
  assert.equal(today.code,'LP · '+day.slice(2).replaceAll('-',''));
  assert.equal(today.quantity,all.weekday[i%7].length);
}
const old=G.read({gold:71,stamps:history,items:['sprout'],equipped:'sprout'},raw.at(-1));
const before=JSON.stringify(old);
assert.deepEqual(B.index(old.stamps),all);
assert.equal(JSON.stringify(old),before);
assert.equal(G.award(old,'stamp',null,raw.at(-1)),0);
assert.equal(G.award(old,'stamp',null,raw[0]),0);
assert.equal(JSON.stringify(old),before);
const fresh=G.read({},'2026-12-26');
assert.equal(G.award(fresh,'stamp',null,'2026-12-26'),1);
assert.equal(B.forDay(B.index(fresh.stamps),'2026-12-26').length,3);
assert.equal(G.award(fresh,'stamp',null,'2026-12-26'),0);
assert.equal(fresh.gold,1);
const full=G.read({gold:G.fullSet+G.reserve},raw[0]);
assert.equal(G.award(full,'stamp',null,raw[0]),0);
assert.equal(B.index(full.stamps).count,1);assert.equal(full.gold,G.fullSet+G.reserve);
const E=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'珐琅徽章.js'),'utf8')+'\nPastureEnamel');
const unique=new Set(),ids=new Set();
for(const pin of [...B.vows,...B.weekly]){
  const art=E.design(B.entry(all,pin));unique.add(art.scene);
  for(const text of [E.illustration(art),E.illustration(art,false,true),E.illustration(art,false,true,true)]){
    assert.ok(!/NaN|undefined|Infinity|@[a-z]|<script|<image/.test(text),pin.id);
    for(const [,id] of text.matchAll(/ id="([^"]+)"/g)){
      assert.ok(!ids.has(id),'recycled gradient '+id);ids.add(id);
    }
    for(const [,url] of text.matchAll(/url\(#([^)]+)\)/g))assert.ok(text.includes('id="'+url+'"'),'unbound fill '+url);
  }
}
assert.equal(unique.size,16);
console.log('PASS 9 成就、7 每日款、逐日编号、冷启动、重复领取、断签、周末、跨年与闰日、旧存档、满额和 16 组独立图案');
