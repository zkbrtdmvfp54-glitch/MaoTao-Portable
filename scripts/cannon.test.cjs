'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {createCannon}=require('../src/main/paw-cannon.js');
let CannonSession,shotPoint,bloomScale,fireworks,cannonSound;
test.before(async()=>{
  ({CannonSession,shotPoint,bloomScale}=await import('../src/renderer/pet/Cannon.js'));
  fireworks=await import('../src/renderer/pet/FireworkPatterns.js');
  ({cannonSound}=await import('../src/renderer/audio/cannon-sound.js'));
});
const advance=(s,n)=>{for(let i=0;i<n;i++)s.step(.05)};
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function mock(){
  const log=[],sound=[];
  const api={async cannon(op,token,id){
    log.push([op,token,id]);
    if(op==='open')return {status:op};
    if(op==='fireworks')return {status:op,enabled:id===1,global:true};
    return null;
  }};
  const s=new CannonSession(api,false,{playCannon:k=>sound.push(k)});
  return {s,log,sound};
}

test('point shots hit the clicked location including the cat, overlap and never arm a file',async()=>{
  const {s,log,sound}=mock();
  s.space={left:-1200,right:630,top:-430,bottom:550,desktop:true};
  assert.equal(s.fireAt({x:150,y:33}),false);
  await s.toggleFireworks();
  const points=[{x:-819.25,y:91},{x:615,y:-403},{x:210,y:210}];
  for(const p of points)assert.equal(s.fireAt(p),true);
  for(const p of [null,{x:NaN,y:0},{x:-1201,y:25},{x:2,y:Infinity}])assert.equal(s.fireAt(p),false);
  assert.equal(s.begin(points[0]),false);
  assert.equal(s.choose,undefined);
  advance(s,16);
  const active=[...s.trails,s.shot];
  assert.deepEqual(active.map(a=>shotPoint(a,1)),points);
  assert.ok(active.every(a=>!('id' in a)));
  advance(s,105);
  assert.equal(sound.filter(v=>v==='stars').length,3);
  assert.equal(s.trails.length,0);
  assert.equal(s.shot,null);
  assert.deepEqual(log.map(a=>a[0]),['open','fireworks']);
  await s.toggleFireworks();
  assert.equal(s.fireAt(points[1]),false);
  assert.equal(s.fireworks,false);
  s.close();
});

test('switching off or leaving the cannon cancels queued shots and stale input',async()=>{
  const {s,sound}=mock();
  await s.toggleFireworks();
  for(let i=0;i<120;i++)s.fireAt({x:i,y:42});
  assert.ok(s.targets.length<=3);
  assert.equal(s.targets.at(-1).x,119);
  await s.toggleFireworks();
  advance(s,100);
  assert.deepEqual(sound,[]);
  assert.equal(s.targets.length,0);
  assert.equal(s.shot,null);
  await s.toggleFireworks();
  s.fireAt({x:77,y:6});
  s.close();
  assert.equal(s.fireAt({x:80,y:80}),false);
  advance(s,105);
  assert.deepEqual(sound,[]);
});

test('a demo, tap or drag fires a firework without further native calls',async()=>{
  const {s,log,sound}=mock({status:'empty'});
  await s.open;
  advance(s,132);
  assert.deepEqual(sound,['launch','stars']);
  assert.equal(s.shot,null);
  s.begin({x:205,y:232});s.release(true);advance(s,108);
  s.begin({x:180,y:210});s.move({x:340,y:89});s.release(true);
  await tick();advance(s,115);
  assert.deepEqual(log.map(m=>m[0]),['open']);
  assert.equal(sound.length,6);
  assert.equal(s.shot,null);
});
test('entering bubbles disarms the hook, empties the queue and ignores stale clicks',async()=>{
  const {s,log}=mock();
  s.api.openScene=async name=>log.push([name]);
  await s.toggleFireworks();
  s.fireAt({x:77,y:53});
  s.fireAt({x:116,y:54});
  assert.equal(await s.playBubbles(),true);
  assert.deepEqual(log.map(v=>v[0]),['open','fireworks','fireworks','bubbles']);
  assert.equal(log[2][2],0);
  assert.equal(s.shot,null);
  assert.equal(s.targets.length,0);
  assert.equal(s.fireAt({x:77,y:53}),false);
  s.close();
  assert.equal(await s.playBubbles(),false);
});

test('a rejected mode switch keeps the cannon usable and a late callback cannot reopen it',async()=>{
  const {s}=mock();let opened=0;
  s.api.openScene=()=>{opened++};
  await s.toggleFireworks();
  s.api.cannon=async()=>null;
  assert.equal(await s.playBubbles(),false);
  assert.equal(s.fireworks,true);
  assert.equal(opened,0);
  let resolve;
  s.api.cannon=op=>op==='fireworks'?new Promise(r=>{resolve=r}):null;
  const pending=s.playBubbles();
  await tick();s.close();
  resolve({enabled:false});
  assert.equal(await pending,false);
  assert.equal(opened,0);
});

test('drag sticks to the muzzle and produces a single impact even at reduced motion',async()=>{
  const {s,sound}=mock();
  s.demo=false;s.reduced=true;
  s.begin({x:73,y:20});s.move({x:128,y:39});s.release(false);
  assert.equal(s.shot,null);
  s.begin({x:77,y:31});s.move({x:138,y:49});s.release(true);
  s.muzzle={x:231,y:167};advance(s,6);
  assert.deepEqual(s.shot.start,s.muzzle);
  assert.deepEqual(s.shot.end,{x:138,y:49});
  assert.equal(s.shot.bend,0);
  advance(s,120);
  assert.deepEqual(sound,['launch','stars']);
});

test('a larger bloom is centred inside desktop bounds independently of the pet scale',()=>{
  for(const [width,height,unit] of [[1366,728,1],[1920,1040,1.25],[3840,2080,.7],[1280,670,2],[810,1240,1]]){
    for(const side of [-1,1])for(const yPos of [.03,.54,.97]){
      const {s}=mock();
      const left=210-(side===1?150:width/unit-150),top=230-height/unit*yPos;
      const right=left+width/unit,bottom=top+height/unit;
      const space=s.space={left,right,top,bottom,desktop:true};
      const z=bloomScale(space);
      const diameter=304*z*unit;
      assert.ok(diameter>=Math.min(width,height)*.36-.01);
      assert.ok(diameter<=Math.min(width,height)*.62+.01);
      if(unit===1&&width===1366)assert.equal(z,1.2);
      const p=s.freeTarget();
      assert.ok(p.x-202*z>=left&&p.x+202*z<=right);
      assert.ok(p.y-183*z>=top&&p.y+262*z<=bottom);
      s.fire();advance(s,12);assert.equal(s.shot.zoom,z);
    }
  }
});
test('free shots leave room for wide palm branches and late descending stars at screen edges',()=>{
  const {patterns,createShell}=fireworks;
  const {s}=mock();
  for(const side of [-1,1]){
    const left=side<0?-290:-36,top=side<0?-158:198;
    s.space={left,top,right:left+700,bottom:top+420,desktop:true};
    const aim=s.freeTarget(),z=bloomScale(s.space);
    for(const kind of Object.keys(patterns))for(const seed of [81,602,9079,28140,649905]){
      const {sparks}=createShell({kind,seed,color:seed%12});
      for(const spark of sparks){
        for(const fraction of [.42,.72,.98]){
          const time=spark.life*fraction,travel=1-Math.exp(-spark.speed*time);
          const x=aim.x+z*(spark.x+spark.vx*travel+spark.drift*time);
          const y=aim.y+z*(spark.y+spark.vy*travel+spark.fall*time*time);
          assert.ok(x>=left&&x<=s.space.right&&y>=top&&y<=s.space.bottom,kind);
        }
      }
    }
  }
});
test('independent shuffled shapes and colours do not repeat across bag boundaries',()=>{
  const {patterns,colors,fireworksPicker}=fireworks;
  for(let seed=0;seed<36;seed++){
    let n=seed;
    const draw=fireworksPicker(()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296));
    const log=Array.from({length:96},()=>draw());
    for(const [field,size] of [['kind',Object.keys(patterns).length],['color',colors.length]]){
      for(let i=1;i<log.length;i++)assert.notEqual(log[i][field],log[i-1][field]);
      for(let j=0;j<log.length;j+=size)assert.equal(new Set(log.slice(j,j+size).map(x=>x[field])).size,size);
    }
  }
});
test('every effect has its own flight and cooling profile, identical on the transparent overlay',()=>{
  const {patterns,createShell,duration}=fireworks;
  const paths=new Set();
  for(const kind of Object.keys(patterns)){
    const show={kind,seed:79247,color:2};
    const result=createShell(show);
    assert.deepEqual(result,createShell(structuredClone(show)));
    assert.ok(result.sparks.length>45);
    for(const spark of result.sparks){
      assert.ok(spark.life+spark.delay<=duration(false,show));
      assert.ok([spark.vx,spark.vy,spark.size,spark.fall,spark.life,spark.delay].every(Number.isFinite));
    }
    paths.add(JSON.stringify(result.sparks.slice(0,4).map(s=>[s.vx,s.vy,s.tail])));
    if(kind==='peony')assert.ok(result.sparks.every(s=>s.plain&&!s.tail));
    if(kind==='willow')assert.ok(result.sparks.some(s=>s.tail>1));
    if(kind==='crossette')assert.equal(result.flashes.length,12);
    if(kind==='bouquet')assert.equal(result.flashes.length,6);
  }
  assert.equal(paths.size,8);
});
test('launch and crackle sounds are finite, distinct, and below clipping',()=>{
  const a=cannonSound('launch'),b=cannonSound('stars');
  assert.ok(b.length>a.length);
  for(const samples of [a,b]){
    let level=0;
    for(const v of samples)level=Math.max(level,Math.abs(v));
    assert.ok(level>.05&&level<1);
    assert.ok(Math.abs(samples.at(-1))<.005);
  }
});

test('desktop hook delivers only active firework positions and rejects all legacy operations',async()=>{
  const points=[];let active=true;
  const pet={send:(ch,v)=>points.push([ch,v])};
  const host=createCannon({screen:{getCursorScreenPoint:()=>({x:-44,y:55})}},pet,()=>active);
  assert.equal(host.dropped,undefined);
  await host.act('open',14);host.pointShot();
  for(const op of ['pick','aim','impact','drop'])assert.equal(await host.act(op,14,1),null);
  assert.deepEqual(points,[]);
  await host.act('fireworks',14,1);host.pointShot();
  active=false;host.pointShot();active=true;
  await host.act('open',16);
  await host.act('fireworks',14,1);host.pointShot();
  await host.act('fireworks',16,1);
  await host.act('close',14);host.pointShot();
  host.cancel();host.pointShot();
  assert.deepEqual(points,[['pet:cannon-point',{token:14,point:[-44,55]}],['pet:cannon-point',{token:16,point:[-44,55]}]]);
});
