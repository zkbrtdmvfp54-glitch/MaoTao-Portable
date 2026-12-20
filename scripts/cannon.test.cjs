'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {createCannon,inspect}=require('../src/main/paw-cannon.js');
let CannonSession,shotPoint,bloomScale,fireworks,cannonSound;
test.before(async()=>{
  ({CannonSession,shotPoint,bloomScale}=await import('../src/renderer/pet/Cannon.js'));
  fireworks=await import('../src/renderer/pet/FireworkPatterns.js');
  ({cannonSound}=await import('../src/renderer/audio/cannon-sound.js'));
});
const advance=(s,n)=>{for(let i=0;i<n;i++)s.step(.05)};
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const ready={status:'ready',id:97,name:'测试.txt',point:[999,88]};
function mock(answer){
  const log=[],sound=[];
  const api={async cannon(op,token,id){
    log.push([op,token,id]);
    if(op==='open')return {status:op,aim:true};
    if(op==='fireworks')return {status:op,enabled:id===1,global:true};
    if(op==='impact')return {status:'recycled'};
    return answer;
  }};
  const s=new CannonSession(api,false,{playCannon:k=>sound.push(k)});
  return {s,log,sound};
}

test('point shots hit the clicked location including the cat, overlap and never arm a file',async()=>{
  const {s,log,sound}=mock(ready);
  s.space={left:-1200,right:630,top:-430,bottom:550,desktop:true};
  assert.equal(s.fireAt({x:150,y:33}),false);
  await s.toggleFireworks();
  const points=[{x:-819.25,y:91},{x:615,y:-403},{x:210,y:210}];
  for(const p of points)assert.equal(s.fireAt(p),true);
  for(const p of [null,{x:NaN,y:0},{x:-1201,y:25},{x:2,y:Infinity}])assert.equal(s.fireAt(p),false);
  assert.equal(s.begin(points[0]),false);
  for(const op of ['drop','aim','pick'])await s.choose(op,97);
  advance(s,16);
  const active=[...s.trails,s.shot];
  assert.deepEqual(active.map(a=>shotPoint(a,1)),points);
  assert.ok(active.every(a=>a.id===0));
  advance(s,105);
  assert.equal(sound.filter(v=>v==='stars').length,3);
  assert.equal(s.trails.length,0);
  assert.equal(s.shot,null);
  assert.deepEqual(log.map(a=>a[0]),['open','fireworks']);
  await s.toggleFireworks();
  assert.equal(s.fireAt(points[1]),false);
  await s.choose('pick');
  assert.equal(s.shot.id,ready.id);
  await s.toggleFireworks();
  assert.equal(s.fireworks,false);
  s.close();
});

test('switching off or leaving the cannon cancels queued shots and stale input',async()=>{
  const {s,sound}=mock(ready);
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

test('a demo, tap, or blank shot never requests a recycle permit',async()=>{
  const {s,log,sound}=mock({status:'empty'});
  await s.open;
  advance(s,132);
  assert.deepEqual(sound,['launch','stars']);
  assert.equal(s.shot,null);
  s.begin({x:205,y:232});s.release(true);advance(s,108);
  s.begin({x:180,y:210});s.move({x:340,y:89});s.release(true);
  await tick();advance(s,115);
  assert.deepEqual(log.map(m=>m[0]),['open','aim']);
  assert.equal(sound.length,6);
  assert.equal(s.shot,null);
});
test('a file drop or user input can interrupt the intro, but never a confirmed shot',async()=>{
  for(const mode of ['drop','pick','tap','drag']){
    const {s,log}=mock(ready);
    await s.open;advance(s,39);
    assert.equal(s.shot.demo,true);
    if(mode==='tap')s.fire();
    else if(mode==='drag'){
      assert.ok(s.begin({x:300,y:203}));s.move({x:375,y:59});s.release(true);await tick();
    }else await s.choose(mode,18);
    const replacement=s.shot;
    assert.equal(replacement.demo,false);
    assert.equal(replacement.id,mode==='tap'?0:ready.id);
    if(replacement.id){
      await s.choose('drop',26);s.fire();
      assert.equal(s.shot,replacement);
    }
    advance(s,66);await tick();
    assert.equal(log.filter(([op])=>op==='impact').length,mode==='tap'?0:1);
  }
});
test('cancelled aim, rejected selection and reduced motion have no automatic effects',async()=>{
  const {s,log,sound}=mock({status:'cancel'});
  await s.open;
  s.begin({x:218,y:200});s.move({x:38,y:35});s.release(false);
  assert.equal(s.shot,null);
  await s.choose();advance(s,130);
  assert.equal(s.shot,null);assert.deepEqual(sound,[]);
  assert.deepEqual(log.map(m=>m[0]),['open','pick']);
  const reduced=new CannonSession(null,true);advance(reduced,132);
  assert.equal(reduced.shot,null);
  reduced.fire();advance(reduced,6);
  assert.equal(reduced.shot.bend,0);
  advance(reduced,24);assert.equal(reduced.shot,null);
});
test('one confirmed shot follows its muzzle and consumes one ticket only after impact',async()=>{
  const {s,log,sound}=mock(ready);
  s.space={left:-80,top:-40,right:1200,bottom:432,desktop:true,fromScreen:([x,y])=>({x:x-35,y:y+48})};
  await s.choose('drop',24);
  assert.deepEqual(s.shot.end,{x:964,y:136});
  assert.equal(s.shot.proxy,false);
  s.muzzle={x:290,y:204};advance(s,8);
  assert.equal(s.shot.start,undefined);
  advance(s,1);
  const a=s.shot;
  assert.deepEqual(shotPoint(a,0),s.muzzle);
  assert.deepEqual(shotPoint(a,1),a.end);
  assert.ok(shotPoint(a,.5).y<160);
  assert.equal(s.begin({x:111,y:111}),false);
  await s.choose();
  while(s.age+.05<a.impact)advance(s,1);
  assert.equal(log.length,2);
  advance(s,1);await tick();
  assert.equal(s.label,'已移入回收站');
  advance(s,128);
  assert.deepEqual(log.map(m=>[m[0],m[2]]),[['open',undefined],['drop',24],['impact',97]]);
  assert.ok(log.every(m=>m[1]===s.token));
  assert.deepEqual(sound,['launch','stars']);
});
test('closing a round disarms in-flight and late approvals, even across reopen',async()=>{
  const {s,log}=mock(ready);
  await s.choose();
  assert.equal(s.shot.proxy,true);
  advance(s,11);s.close();s.close();advance(s,133);await tick();
  assert.deepEqual(log.map(m=>m[0]),['open','pick','close']);
  let reply;
  const waiting=mock(new Promise(done=>{reply=done}));
  const pending=waiting.s.choose();await tick();
  assert.notEqual(s.token,waiting.s.token);
  waiting.s.close();reply(ready);await pending;advance(waiting.s,145);
  assert.equal(waiting.s.shot,null);
  assert.equal(waiting.log.some(m=>m[0]==='impact'),false);
});
test('no success acknowledgement after a failed recycle or invalid ticket',async()=>{
  const {s,sound}=mock({...ready,id:0});await s.choose();
  assert.equal(s.shot,null);
  s.api.cannon=async op=>op==='pick'?ready:Promise.reject('文件已变化，请重新选择');
  await s.choose();
  advance(s,32);await tick();
  assert.equal(s.label,'文件已变化，请重新选择');
  assert.deepEqual(sound,['launch']);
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

async function fixture(){
  const base=path.resolve(__dirname,'../artifacts/review/cannon-fixtures');
  await fs.mkdir(base,{recursive:true});
  const desktop=await fs.mkdtemp(path.join(base,'test-'));
  const item=path.join(desktop,'栗子.txt');
  await fs.writeFile(item,'paws',{flag:'wx'});
  let accept=false,visible=true,asked=0,fail=false;
  const trash=[],drops=[];
  const pet={win:{isVisible:()=>visible,isDestroyed:()=>false,isMinimized:()=>false},send:(ch,data)=>drops.push(data)};
  const dialog={
    showOpenDialog:async()=>({canceled:false,filePaths:[item]}),
    showMessageBox:async(win,args)=>{asked++;assert.ok(args.detail.includes('栗子.txt'));return {response:accept?1:0}}
  };
  const app={getPath:()=>desktop};
  const shell={trashItem:async candidate=>{if(fail)throw Error('not available');trash.push(candidate)}};
  const native=createCannon({app,dialog,shell},pet);
  await native.act('open',25);
  return {base,desktop,item,native,trash,drops,asked:()=>asked,hide:()=>visible=false,approve:()=>accept=true,fail:()=>fail=true};
}
test('the native bridge only forwards click locations while armed, with all file actions excluded',async()=>{
  const events=[];
  const pet={send:(...args)=>events.push(args)};
  const cannon=createCannon({screen:{getCursorScreenPoint:()=>({x:-74,y:64})}},pet);
  await cannon.act('open',34);
  cannon.pointShot();
  await cannon.act('fireworks',34,1);
  cannon.pointShot();
  cannon.dropped(['no file read']);
  for(const op of ['pick','drop','aim','impact'])assert.equal((await cannon.act(op,34,4)).status,'cancel');
  await cannon.act('fireworks',34,0);
  cannon.pointShot();
  await cannon.act('fireworks',34,1);
  cannon.cancel();
  cannon.pointShot();
  assert.deepEqual(events,[['pet:cannon-point',{token:34,point:[-74,64]}]]);
});

test('electron host rejects non-desktop targets and multi-drop before prompting',async()=>{
  const {native,base,desktop,item,drops,asked,trash}=await fixture();
  assert.equal(await inspect(base,item),null);
  assert.equal(await inspect(desktop,desktop),null);
  assert.equal(await inspect(desktop,path.join(desktop,'.hidden')),null);
  assert.equal(await inspect(desktop,path.join(desktop,'desktop.ini')),null);
  assert.equal(await inspect(desktop,path.join(desktop,'ab\u202ec')),null);
  assert.equal(await inspect(desktop,desktop+'/child/../栗子.txt'),null);
  native.dropped([item,item]);
  await native.act('drop',25,drops[0].id);
  assert.equal(asked(),0);
  assert.equal((await native.act('pick',25)).status,'cancel');
  assert.equal(asked(),1);assert.deepEqual(trash,[]);
});
test('electron host only forwards one unchanged, visible, confirmed file to the OS recycle API',async()=>{
  const {native,item,approve,trash,drops,hide}=await fixture();approve();
  native.dropped([item]);
  const result=await native.act('drop',25,drops[0].id);
  assert.equal(result.status,'ready');
  assert.equal(result.file,undefined);
  await native.act('impact',26,result.id);
  await native.act('impact',25,result.id+1);
  assert.deepEqual(trash,[]);
  assert.equal((await native.act('impact',25,result.id)).status,'recycled');
  await native.act('impact',25,result.id);
  const second=await native.act('pick',25);
  await fs.appendFile(item,' changed');
  assert.equal((await native.act('impact',25,second.id)).status,'error');
  const third=await native.act('pick',25);
  hide();await native.act('impact',25,third.id);
  assert.deepEqual(trash,[item]);
});
test('a hidden pet revokes the approved ticket even when the window reappears',async()=>{
  const {native,approve,trash}=await fixture();approve();
  const {id}=await native.act('pick',25);
  native.cancel();
  assert.equal((await native.act('impact',25,id)).status,'cancel');
  await native.act('open',26);
  assert.equal((await native.act('impact',26,id)).status,'cancel');
  assert.deepEqual(trash,[]);
});
test('electron trash failure cannot fall back to a permanent deletion or a second attempt',async()=>{
  const {native,fail,approve,item}=await fixture();approve();fail();
  const {id}=await native.act('pick',25);
  assert.equal((await native.act('impact',25,id)).status,'error');
  assert.equal((await native.act('impact',25,id)).status,'cancel');
  assert.equal(await fs.readFile(item,'utf8'),'paws');
});
