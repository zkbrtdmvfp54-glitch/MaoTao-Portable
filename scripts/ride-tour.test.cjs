const {test} = require("node:test");
const assert = require("node:assert/strict");
const context={Math,Set};
require('node:vm').runInNewContext(require('node:fs').readFileSync(require.resolve('../src/renderer/ride/engine.js'),'utf8'),context);
const {Ride,critters,courses,routeFor,knobs}=context.CoastDrive;
test('six distinct districts across 2048 tickets, including unsigned seed boundaries',()=>{
  const starts=new Set();
  for(let n=0;n<2048;n++){
    const seed=(4294967295-n)>>>0,ticket=routeFor(seed);
    assert.deepEqual(ticket,routeFor(seed));assert.equal(ticket.length,6);
    assert.equal(new Set(ticket.map(i=>Math.max(i,2))).size,6);
    ticket.forEach(i=>assert.ok(courses[i]));
    starts.add(ticket[0]);
  }
  assert.equal(starts.size,courses.length);
});
test('guest roster grows, all guest moves remain jumpable or bankable',()=>{
  const seen=new Set(),early=new Set();
  for(let seed=12;seed<87;seed++){
    const r=new Ride();r.start(seed);
    let prev=0,k=0;
    while(r.metres<4000){
      for(const o of r.list.filter(o=>o.i!=null&&o.i>=k)){
        if(prev)assert.ok((o.x-prev)/r.baseSpeed(prev)>=1.269);
        if(o.guest){
          seen.add(o.guest);
          if(o.x/knobs.metre<300)early.add(o.guest);
          const [family,_,factor]=critters[o.guest];
          assert.equal(family,o.type);assert.equal(o.factor,factor);
          if(o.base)assert.ok(o.base>knobs.banked && o.base<knobs.top);
          else assert.ok(o.hitH<(family==='boxes'?knobs.cap:knobs.rise**2/(2*knobs.gravity))-10);
        }
        prev=o.x;k=o.i+1;
      }
      r.dist+=550;r.list=r.list.filter(o=>o.x>r.dist);r.populate();
    }
    const speeds=[0,300,600,1200,2000,3500,5500,9000].map(m=>r.baseSpeed(m*knobs.metre));
    for(let i=1;i<speeds.length;i++)assert.ok(speeds[i]>speeds[i-1]);
    assert.ok(speeds.at(-1)>2*speeds[0]);
  }
  assert.equal(seen.size,Object.keys(critters).length);
  assert.ok(early.size<seen.size);
});
test('retrying an itinerary restores the same encounter types and order',()=>{
 const ride=new Ride(),scan=seed=>{
   ride.start(seed);ride.dist=36100;ride.populate();
   return [ride.ticket,ride.list.map(o=>[o.x,o.guest,o.factor,o.type,o.kind])];
 };
 const first=scan(413);assert.notDeepEqual(first,scan(237));assert.deepEqual(first,scan(413));
});
