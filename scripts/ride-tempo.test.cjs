const {before,test}=require('node:test');
const assert=require('node:assert/strict');

let Ride,knobs,traps,bonusOrder;
before(async()=>{
  const api=await import('../src/renderer/ride/engine.js');
  ({Ride,knobs,traps,bonusOrder}=api.default||globalThis.CoastDrive);
});

// Set up a normal slice of generated road without playing an entire run.
// Timings use the simulator's own clock, independently of the drawing rate.
function road(metres,seed=40007,settings={},emit){
  const r=new Ride(settings,emit);
  r.start(seed);
  r.list=[];r.n=50;r.introduced=new Set(Object.keys(traps));
  r.dist=metres*r.k.metre;r.segment=Math.floor(r.metres/r.k.section);
  r.speed=r.baseSpeed(r.dist);r.next=r.dist+2.44*r.speed;r.nextSky=r.score+5650;
  r.populate();
  return r;
}

test('巡航速度持续提升，9000 米超过五倍，18000 米继续加速且有速度上限',()=>{
  const r=new Ride(),at=m=>r.baseSpeed(m*knobs.metre)/knobs.speed;
  assert.equal(at(0),1);
  assert.ok(at(1500)<2.1);
  assert.ok(at(9000)>5&&at(18000)>6.4);
  for(let m=500;m<60000;m+=250){
    assert.ok(at(m)>at(m-250));
    assert.ok(at(m)<knobs.topSpeed/knobs.speed);
  }
  assert.equal(road(9000).challenge,'极速');
  assert.equal(road(18000).challenge,'巅峰');
  assert.ok(road(9000).chargeGoal>2*knobs.charge);
});

test('飞驰时依然看得到机关展开，碰撞前完全展开，判定与画面共用同一个姿态',()=>{
  for(const m of [5500,9000,18000,50000]){
    const r=road(m);
    for(const id of ['spring','amp','gate']){
      const o={...traps[id],trap:id};
      o.x=r.dist+863;
      const half=r.trapState(o);
      assert.ok(half>=0&&half<1,id);
      if(o.base)assert.ok(r.bottom(o)>o.base);
      else assert.ok(r.hazardHeight(o)<o.hitH);
      o.x=r.dist+449;
      assert.equal(r.trapState(o),1);
      assert.equal(r.hazardHeight(o),o.hitH);
      assert.equal(r.bottom(o),o.base||0);
      o.x=r.dist;
      assert.equal(r.contact(o,0),true);
      if(o.base){r.bank=1;assert.equal(r.contact(o,0),false);r.bank=0}
      else{r.y=o.hitH+2;assert.equal(r.contact(o,0),false);r.y=0}
    }
  }
});

test('高速组合提前提示下一招，奖励关、冲刺和已经放行的障碍不会误报',()=>{
  const r=road(9000);
  const first={...traps.amp,trap:'amp',x:r.dist+r.speed*.95};
  const next={...traps.gate,trap:'gate',brakePair:true,x:first.x+r.speed*.61};
  r.list=[first,next];
  assert.deepEqual(r.prompts().map(p=>p.action),['double','bank']);
  assert.ok(r.offset(first)>1280-r.k.playerX);
  r.boost=1;assert.equal(r.prompts().length,0);
  r.boost=0;r.sky=1;assert.equal(r.prompts().length,0);
  r.sky=0;first.free=true;next.broken=true;assert.equal(r.prompts().length,0);
});

test('后程需要急落，普通二段跳后等自然着陆会撞低闸',()=>{
  function pair(brake){
    const r=road(9000);
    const x=r.dist+r.speed*.62;
    r.list=[{...traps.amp,trap:'amp',x},{...traps.gate,trap:'gate',x:x+r.speed*.603,brakePair:true}];
    r.next=r.dist+60*r.speed;
    for(let i=0;i<175;i++){
      if(i===0||i===35)r.jump();
      if(i>=84&&(brake||!r.air))r.setBank(true);
      r.tick();
    }
    return r.lives;
  }
  assert.equal(pair(false),2);
  assert.equal(pair(true),3);
});

// Resolve controls at 30 Hz, including ±51 ms timing drift, against 120 Hz
// simulation. Remove all powerups and safe bonus rooms to expose bad pairs.
function attempt(start,seed,lag,seconds){
  const r=road(start,seed,{charge:1e8});
  r.nextSky=1e8;
  let last=null,pairs=0,passed=0;
  const types=new Set();
  for(let frame=0;frame<seconds*120;frame++){
    if(r.list.some(o=>!o.hitW))r.list=r.list.filter(o=>o.hitW);
    if(frame%4===0){
      const o=r.list.find(i=>!i.passed&&!i.broken&&!i.free&&!i.damaged);
      if(o&&o!==last){
        if(o.brakePair){
          assert.ok(o.base&&last&&!last.base);
          assert.ok((o.x-last.x)/r.baseSpeed(last.x)>.562);
          pairs++;
        }
        if(o.trap)types.add(o.trap);
        passed++;last=o;
      }
      const t=o?r.eta(o):20;
      r.setBank(!!(o?.base&&t<(o.brakePair?.537:.42)+lag&&t>-.31));
      if(o&&!o.base&&t>0){
        const high=o.type==='boxes';
        if(!r.air&&t<(high?.62:.378)+lag||high&&r.air===1&&t<.33+lag)r.jump();
      }
    }
    r.tick();
    if(r.lives!==3)assert.fail([start,seed,lag,r.metres,last?.trap||last?.type].join(' '));
  }
  return {pairs,passed,types};
}
test('随机高速路段无道具可通关，巅峰段组合占比和单位时间障碍数量都有上升',()=>{
  const mix=[];
  for(const start of [5150,9000,18000,36000]){
    const types=new Set();
    let pairs=0,passed=0;
    for(const seed of [40007,51624,63241,74858])for(const lag of [-.051,0,.051]){
      const stats=attempt(start,seed,lag,42);
      stats.types.forEach(id=>types.add(id));
      pairs+=stats.pairs;passed+=stats.passed;
    }
    assert.equal(types.size,Object.keys(traps).length);
    mix.push({passed,ratio:pairs/passed});
  }
  assert.ok(mix[1].passed>mix[0].passed&&mix[2].passed>mix[1].passed);
  assert.ok(mix[2].ratio>mix[1].ratio&&mix[1].ratio>mix[0].ratio);
  assert.ok(mix[3].ratio>.26);
});

test('每轮四种不同奖励关，可重玩同一顺序，结束后留出实战准备时间',()=>{
  for(const seed of [0,13,40007,4294967295]){
    for(let start=1;start<12;start+=4){
      const order=Array.from({length:4},(_,i)=>bonusOrder(seed,start+i).id);
      assert.equal(new Set(order).size,4);
      assert.equal(order[0],'cloud');
    }
    const r=road(9000,seed);
    r.ascend();assert.equal(r.skyTitle,'云上奖励关');
    while(r.sky>0){
      assert.equal(r.list.some(o=>o.hitW),false);
      r.tick();
    }
    assert.ok(r.skyPaws>0);
    assert.equal(r.bonusPoints,20*r.skyPaws);
    assert.ok((r.next-r.dist)/r.speed>2.7);
    assert.equal(r.lives,3);
  }
});

function bonus(id,m,active){
  const events=[];
  const r=road(m,218,{},(k,d)=>events.push([k,d]));
  r.visits=[1,2,3,4].find(n=>bonusOrder(r.seed,n).id===id)-1;
  r.ascend();
  const jumps=[],banks=[];
  for(const o of r.list){
    if(o.prize==='star'&&o.y>160)jumps.push(o.eta-.364);
    if(o.prize==='ring'&&o.y>160){
      if(o.y>300)jumps.push(o.eta-.64,o.eta-.32);
      else jumps.push(o.eta-.384);
    }
  }
  if(id==='slide')for(let bar=0;bar<3;bar++){
    const t=1.12+2.22*bar;
    banks.push([t-.29,t+.74]);jumps.push(t+1.36-.391);
  }
  for(let i=0;r.sky>0&&i<1000;i++){
    if(active&&i%4===0){
      r.setBank(banks.some(([a,b])=>r.skyTime>a&&r.skyTime<b));
      if(jumps.length&&r.skyTime>=jumps[0]){jumps.shift();r.jump()}
    }
    r.tick();
  }
  assert.equal(r.lives,3);
  assert.equal(r.sky,0);
  assert.equal(events.filter(([k])=>k==='perfect').length,active?1:0);
  assert.equal(events.filter(([k])=>k==='prize').length,r.marks);
  assert.equal(events.find(([k])=>k==='return')[1].points,r.bonusPoints);
  return r;
}
for(const [id,count] of [['rings',5],['slide',27],['shower',9]]){
  test(id+' 奖励关能全收、不能挂机全收，路段速度不影响接取时机',()=>{
    for(const m of [0,9000,18000]){
      const passive=bonus(id,m,false),active=bonus(id,m,true);
      assert.equal(active.targets,count);
      assert.equal(active.marks,count);assert.ok(passive.marks<count);
      assert.ok(active.bonusPoints>passive.bonusPoints);
    }
  });
}
