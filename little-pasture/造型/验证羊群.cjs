// node 造型/验证羊群.cjs — 无浏览器、无网络，不改变桌面状态。
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8').replace(/\r\n/g,'\n');
const items=Array.from(read('新春饰品.js').split('const items=[')[1].split('];')[0].matchAll(/"id":"(\w+)"/g),m=>({id:m[1]}));
const content=[read('原版/动作.js'),'const {KittenMotion,moves}=K1;',read('年画.js'),read('牧场风景.js'),read('待机动作.js'),read('羊群.js'),'LambFlock'];
const {LIMIT,Flock,options}=vm.runInNewContext(content.join('\n'),{SpringWear:{items,recipes:Array(5)}});
assert.equal(LIMIT,5);
const seen=new Set(),used=new Set();
let entries=0,calls=0;
function seeded(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
for(let i=0;i<250;i++){
  const item=i%10===9?'none':items[i%10].id;
  const herd=new Flock({item,random:seeded(i*8127)});
  assert.equal(herd.count,1);assert.equal(herd.sendHome(),null);
  for(let j=0;j<20;j++){
    const sheep=herd.summon();
    if(j<4){assert.ok(sheep&&sheep.uid>0&&sheep.item!=='none');seen.add(sheep.item);entries++}
    else assert.equal(sheep,null);
    assert.ok(herd.count<=LIMIT);
  }
  assert.equal(herd.count,LIMIT);
  const verify=()=>assert.equal(new Set(herd.members.map(s=>s.item)).size,herd.count);
  verify();
  const last=herd.sendHome();
  assert.equal(herd.count,4);assert.ok(herd.summon().item!==last.item);verify();
  assert.equal(herd.members[0].item,item);
  herd.outfit(herd.members[2].item,2);verify();
  for(let k=0;k<20;k++)herd.sendHome();
  assert.equal(herd.count,1);assert.equal(herd.members[0].uid,0);
}
assert.equal(seen.size,9);
const tick=(herd,seconds)=>{for(let i=0;i<Math.round(seconds*60);i++)herd.advance(1/60)};
function tape(size){
  const log=[],credit=[],called=[];let last='';
  const herd=new Flock({random:seeded(size*1357),voice:(speed,i)=>{called.push([herd.clock,i]);calls++},complete:i=>credit.push(i)});
  while(!herd.full&&herd.count<size)herd.summon();
  for(let i=0;i<240*30;i++){
    herd.advance(1/30);
    const ids=herd.members.map(s=>s.act);
    if(last!==ids.join(',')){last=ids.join(',');log.push([i,last])}
    assert.ok(ids.filter(v=>v==='baa').length<=1);
    ids.forEach(a=>used.add(a));
  }
  assert.ok(called.length>=6&&called.length<=18);
  for(let j=1;j<called.length;j++)assert.ok(called[j][0]-called[j-1][0]>=options.repeat);
  assert.equal(credit.length,0);
  herd.setSound(false);
  const before=called.length;
  assert.ok(herd.action('baa'));tick(herd,2);
  assert.equal(called.length,before);
  assert.deepEqual(credit,['baa']);
  herd.action('graze');tick(herd,1);herd.action('stretch');tick(herd,4);
  assert.deepEqual(credit,['baa','stretch']);
  herd.setQuiet(true);herd.setSound(true);
  tick(herd,45);assert.ok(herd.members.every(s=>s.act==='idle'));assert.equal(called.length,before);
  herd.dispose();return JSON.stringify(log);
}
for(let n=1;n<=5;n++){
  const a=tape(n);
  for(let j=1;j<10;j++)assert.equal(tape(n),a);
}
assert.equal(used.size,10);
console.log('羊群通过。'+entries+' 次随机召唤，9 种配饰，1–5 只各复现 10 遍，'+calls+' 次叫声，静音、减少动态效果、满员、送回、换装和互动记账已核对。');
