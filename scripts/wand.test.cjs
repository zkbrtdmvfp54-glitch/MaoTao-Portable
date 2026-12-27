const {test}=require('node:test');
const assert=require('node:assert/strict');
const {HuntPath}=require('../src/renderer/pet/HuntPath.js');
const {WandSession}=require('../src/renderer/pet/Wand.js');
const bounds={origin:[-1576,64],unit:1.75,work:[-122,-40,938,580]};
const remote=()=>({calls:[],async hunt(op,token,x,y){
  this.calls.push({op,token,x,y});
  return op==='begin'?bounds:true;
}});
const flush=()=>new Promise(resolve=>setImmediate(resolve));
const advance=async(s,n=1,hz=60)=>{
  for(let k=0;k<n;k++){s.step(1/hz);await Promise.resolve()}
};

test('desktop feather stays fixed through a chase on a scaled monitor to the left',async()=>{
  const api=remote(),s=new WandSession(false,api);
  await s.path.connect();
  const target={screenX:-204,screenY:723};
  s.move(target,true);
  const {path}=s;
  let arch=false,wiggles=0,sign=0,lift=false;
  for(let i=0;i<360;i++){
    await advance(s);
    const toy=path.screen({...s.handle});
    assert.ok(Math.abs(toy.screenX-target.screenX)<.001);
    assert.ok(Math.abs(toy.screenY-target.screenY)<.001);
    if(path.tension>.5)arch=true;
    if(Math.abs(path.wiggle)>.5&&Math.sign(path.wiggle)!==sign){wiggles++;sign=Math.sign(path.wiggle)}
    if(path.stride>.5&&path.phase>2)lift=true;
    if(!path.goal&&path.x>0)break;
  }
  assert.ok(arch&&wiggles>1&&lift);
  assert.ok(path.x>440&&path.x<bounds.work[2]&&path.y>90);
  s.returnHome();
  const at=path.x;
  await advance(s,56);
  assert.ok(path.x>0&&path.x<at&&path.stance>.8);
  await advance(s,320);
  assert.ok(s.expired);
  assert.deepEqual([path.x,path.y,path.stance,path.stride,path.yaw,path.wiggle],[0,0,0,0,0,0]);
  path.close();await flush();
  assert.equal(api.calls.at(-1).op,'end');
  assert.ok(api.calls.every(v=>v.token===path.token));
});

test('closing at home does not stand up again, even at low frame rates',async()=>{
  const s=new WandSession();
  s.returnHome();
  for(let i=0;i<20;i++){
    s.step(1/15);
    assert.equal(s.path.stance,0);
    assert.equal(s.path.stride,0);
  }
  assert.equal(s.expired,true);
});

test('returning during a lunge keeps the lead foot, clamps edges and ignores further input',async()=>{
  const s=new WandSession(false,remote());await s.path.connect();
  s.move({x:9000,y:7000},true);await advance(s,65);
  const path=s.path,goal=path.goal;
  assert.equal(goal.tx,path.limit[2]);
  assert.equal(goal.ty,path.limit[3]);
  const pace=path.stride, angle=path.yaw;
  assert.ok(pace>.7);
  s.returnHome();s.returnHome();
  s.move({x:-400,y:-500},true);
  await advance(s);
  assert.ok(Math.abs(path.yaw-angle)<.08);
  assert.ok(path.stride>pace*.86);
  await advance(s,90,20);
  assert.equal(s.expired,true);
  assert.equal(path.x,0);
});

test('a busy native window gets just the newest move and one final restoration',async()=>{
  const calls=[];let finish;
  const path=new HuntPath({hunt(op,_,x){
    calls.push([op,x]);
    if(op==='begin')return bounds;
    if(op==='end')return Promise.reject(new Error('window closed'));
    return new Promise(done=>finish=done);
  }});
  await path.connect();
  for(const x of [1,2,3]){path.x=x;path.send()}
  assert.equal(calls.length,2);
  finish(true);await flush();
  assert.deepEqual(calls.at(-1),['move',3]);
  path.close();path.close();finish(true);await flush();
  assert.equal(path.open,false);assert.equal(path.pending,false);
  assert.equal(calls.filter(([op])=>op==='end').length,1);
});

test('a delayed desktop connection cannot reopen a closed toy',async()=>{
  const calls=[];let resume;
  const path=new HuntPath({hunt(op){
    calls.push(op);
    if(op==='begin')return new Promise(done=>resume=done);
    return true;
  }});
  const connected=path.connect();path.close();resume(bounds);await connected;await flush();
  assert.deepEqual(calls,['begin','end']);assert.equal(path.limit,null);
});

test('teasing, soothing and quiet play have separate outcomes',async()=>{
  const s=new WandSession(true,remote());await s.path.connect();
  s.resolve('miss');s.resolve('miss');s.resolve('miss');
  assert.ok(s.angry);
  await advance(s,150);
  s.move({x:s.face.x,y:s.face.y-37},true);await advance(s,1);
  assert.equal(s.result,'pat');assert.ok(s.happy);assert.equal(s.catches,0);
  s.move({x:850,y:480},true);await advance(s,8);
  assert.equal(s.path.wiggle,0);
  const idle=new WandSession(false);
  await advance(idle,220);
  assert.equal(idle.phase,null);assert.equal(idle.charge,0);
});

test('one missed swipe immediately flattens ears, repeated misses escalate, catching calms',async()=>{
  const s=new WandSession();
  s.resolve('miss');
  const first=s.anger,until=s.furyUntil;
  assert.equal(s.angry,true);
  assert.match(s.label,/扑空/);
  assert.equal(s.catches,0);
  await advance(s,60);
  s.resolve('miss');
  assert.ok(s.angry&&s.anger>first&&s.furyUntil-s.age>until);
  assert.match(s.label,/又扑空/);
  s.resolve('catch');
  assert.equal(s.angry,false);assert.equal(s.anger,0);
  assert.equal(s.happy,true);assert.equal(s.catches,1);
});

test('pulling the feather away at landing still produces exactly one swat and a sulk',async()=>{
  for(const hz of [15,30,60,120]){
    const s=new WandSession(false,remote());await s.path.connect();
    s.move({x:584,y:291},true);
    await advance(s,1,hz);
    const goal=s.path.goal;
    assert.ok(goal);
    for(let i=0;i<hz*4 && goal.prep+goal.duration-goal.elapsed>.18;i++)await advance(s,1,hz);
    const locked=goal.tx;
    s.move({x:-278,y:135});
    await advance(s,Math.ceil(hz*.36),hz);
    assert.ok(s.phase&&s.phase.chase);
    assert.equal(s.path.x,locked);
    assert.ok(Math.abs(s.phase.x-s.lure.x)>130);
    // No 3D contact callback, as if the toy never came near a paw.
    await advance(s,Math.ceil(hz*.94),hz);
    assert.ok(s.angry&&s.event===1&&s.catches===0);
    for(let i=0;i<hz*1.45&&!s.path.goal;i++)await advance(s,1,hz);
    assert.ok(s.path.goal&&!s.path.returning,'turns after the escaping feather');
    s.returnHome();await advance(s,hz*5,hz);
    assert.ok(s.expired&&!s.angry);assert.equal(s.event,1);
  }
});

test('a moving feather steers the pursuit without snapping or chasing at idle',async()=>{
  const s=new WandSession(false,remote());await s.path.connect();
  s.move({x:700,y:190},true);await advance(s,53);
  const route=s.path.goal,oldY=route.ty;
  s.move({x:s.handle.x,y:s.handle.y+145});
  for(let i=0;i<14;i++){
    const {x,y}=s.path;await advance(s);
    assert.ok(Math.hypot(s.path.x-x,s.path.y-y)<18);
  }
  assert.ok(route.ty>oldY+18);
  for(let i=0;i<180&&!s.phase;i++)await advance(s);
  assert.ok(s.phase?.chase);
  await advance(s,32);
  s.phase.resolved=true;s.resolve('catch');
  await advance(s,360);
  assert.equal(s.event,1);
  assert.ok(!s.path.goal&&!s.phase);
});

test('a motionless cheek rub settles once, and quitting mid-swat cannot produce a miss',async()=>{
  const s=new WandSession(true);
  s.move({x:s.face.x,y:s.face.y-37});
  await advance(s,240);
  assert.equal(s.event,1);assert.equal(s.result,'pat');
  s.move({x:246,y:163},true);
  await advance(s,21);
  assert.ok(s.phase&&!s.phase.resolved);
  s.returnHome();await advance(s,160);
  assert.ok(s.expired&&!s.angry);
  assert.equal(s.event,1);
});

test('a quick tap aims at the new bell and cups it only for a frontal catch',async()=>{
  for(const hz of [15,30,60,120])for(const offset of [-46,0,45]){
    const s=new WandSession(false,remote());
    await s.path.connect();
    s.move({x:210+offset,y:178},true);
    await advance(s,1,hz);
    assert.deepEqual([s.phase.x,s.phase.y,s.phase.pair],[210+offset,215,offset===0]);
    assert.equal(s.catches,0,'no catch before projected contact');
    await advance(s,hz,hz);
    assert.equal(s.result,'miss');
  }
});

test('head leads a turn within its joint limits, trot blends to a walk on return',async()=>{
  for(const hz of [15,30,60,120]){
    const s=new WandSession(false,remote());await s.path.connect();
    s.move({x:810,y:115},true);
    await advance(s,1+Math.ceil(hz*.075),hz);
    const path=s.path;
    assert.ok(path.lead>.1&&path.lead<=.63);
    let trot=0;
    for(let i=0;i<hz*1.37;i++){
      if(i===Math.floor(hz*.2))s.move({x:653,y:411});
      await advance(s,1,hz);
      assert.ok(Number.isFinite(path.lead)&&Math.abs(path.lead)<=.631);
      trot=Math.max(path.trot,trot);
    }
    assert.ok(trot>.55);
    s.returnHome();await advance(s,5*hz,hz);
    assert.equal(path.lead,0);assert.equal(path.trot,0);assert.ok(path.done);
  }
});
