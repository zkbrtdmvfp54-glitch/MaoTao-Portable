const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'../src/renderer');
const env={};
const code=f=>fs.readFileSync(path.join(root,f),'utf8');
vm.runInNewContext(code('ride/engine.js'),env);
const {Ride,knobs,obstacles}=env.CoastDrive;
test('骑行通过内置技能入口打开，退出只关闭当前场景',async()=>{
  const {builtIns,catalogue}=await import('../src/renderer/skills/catalog.js');
  assert.equal(builtIns.filter(k=>k.id==='ride').length,1);
  assert.ok(!catalogue.some(k=>k.id==='ride'));
  assert.match(code('menu.html'),/data-scene="ride"/);
  assert.ok(fs.statSync(path.join(root,'skills/art/ride.webp')).size>500);
  assert.match(code('ride/game.js'),/invoke\('close_fishing'\)/);
  assert.doesNotMatch(code('ride/game.js'),/invoke\('(quit|fishing_trade|kitchen_order|bubble_round)'\)/);
  for(const [,src] of code('ride/index.html').matchAll(/(?:src|href)="([^"]+)"/g)){
    assert.ok(fs.existsSync(path.resolve(root,'ride',src)),src);
  }
});
function command(r,offset=0){
 const o=r.list.filter(o=>o.type!=='paw'&&o.type!=='item'&&!o.passed&&!o.broken&&!o.damaged&&!o.free).sort((a,b)=>a.x-b.x)[0];
 const until=o?(o.x-r.dist)/r.speed:99;
 if(!o||(r.boost>0&&until<r.boost+.5)||r.hit>0)return r.bankHeld?'up':'';
 if(o.base)return until<.43+offset&&until>-.29?(r.bankHeld?'':'bank'):r.bankHeld?'up':'';
 if(r.bankHeld)return 'up';
 if(until<0)return '';
 if(['cone','slime','rocket'].includes(o.type)&&until<.376+offset&&!r.air)return 'jump';
 if(o.type==='boxes'&&((!r.air&&until<.62+offset)||(r.air===1&&until<.324+offset)))return 'jump';
 return '';
}
function pilot(r,offset=0){
 const action=command(r,offset);
 if(action==='jump')r.jump();
 else if(action==='bank')r.setBank(true);
 else if(action==='up')r.setBank(false);
 return action;
}
function route(seed,offset=0,k={}){
 let events={},n=0;
 const r=new Ride(k,(kind,data)=>{
   if(kind==='hit'&&n++<1)console.log('collision',seed,offset,data.type,r.metres,Math.round(r.y),r.speed.toFixed(2));
   events[kind]=(events[kind]||0)+1;
 });
 r.start(seed);
 while(r.time<240&&!r.result){pilot(r,offset);r.tick()}
 return {metres:r.metres,score:r.score,hearts:r.lives,events};
}

const sec=(r,dt)=>{for(let i=0;i<Math.round(dt/r.k.dt);i++)r.tick()};
test('不操作时捡到的护盾抵消横幅，耗尽三颗心后结算并可重新开始',()=>{
 const ev=[],blocked=[];const r=new Ride({},(k,d)=>{if(k==='hit')ev.push(d.type);if(k==='block')blocked.push(d.type)});
 sec(r,18);assert.deepEqual(ev,['cone','boxes','slime']);assert.deepEqual(blocked,['banner']);assert.equal(r.result,true);
 assert.equal(r.lives,0);const dist=r.dist;sec(r,4);assert.equal(r.dist,dist);
 r.start();assert.equal(r.coins,0);assert.equal(r.metres,0);assert.equal(r.lives,3);assert.equal(r.air,0)
});
test('单跳不足以越叠箱，二段跳有余量，滞空不能三跳',()=>{
 for(let count=1;count<=2;count++){
   const r=new Ride();let top=0;
   assert.ok(r.jump());
   for(let i=0;i<170;i++){if(count===2&&i===34){assert.ok(r.jump());assert.ok(!r.jump())}r.tick();top=Math.max(top,r.y)}
   assert.ok(count===1?(top>155&&top<obstacles.boxes.hitH):top>278&&top<=r.k.cap);
   assert.equal(r.y,0);assert.equal(r.air,0)
 }
});
test('快速二次按下有缓冲，松开压弯能立刻再跳',()=>{
 const r=new Ride();r.jump();r.tick();r.jump();sec(r,.10);assert.equal(r.air,2);
 sec(r,1.32);r.setBank(true);assert.ok(!r.jump());r.setBank(false);assert.ok(r.jump());r.setBank(true);r.tick();assert.equal(r.air,0)
});
test('即将落地时预按跳跃会在接地后生效',()=>{
 const r=new Ride();r.jump();sec(r,.28);r.jump();
 while(r.y>26||r.vy>=0)r.tick();r.jump();sec(r,.085);assert.equal(r.air,1);assert.ok(r.y>0)
});
test('低空横幅有压弯净空，落地起跳避开路锥',()=>{
 const r=new Ride();
 const low={...obstacles.banner,type:'banner'};
 assert.equal(r.contact(low,0),true);r.setBank(true);sec(r,.08);assert.equal(r.contact(low,0),false);
 r.setBank(false);sec(r,.2);assert.ok(r.contact(low,0));r.jump();sec(r,.21);assert.equal(r.contact(obstacles.cone,0),false)
});
test('横幅后半程松手延迟回正，离开后复位，提前松手仍会碰撞',()=>{
 const make=dx=>{
   const r=new Ride();r.setBank(true);sec(r,.19);
   const banner={...obstacles.banner,type:'banner',x:r.dist+dx};
   r.list=[banner];r.setBank(false);return r
 };
 const under=make(-1);
 sec(under,.14);assert.ok(under.bank>.95);assert.equal(under.lives,3);
 sec(under,.32);assert.ok(under.bank<.02);assert.equal(under.lives,3);
 const early=make(105);sec(early,.25);assert.equal(early.lives,2);
});
test('满电冲刺碰障碍可穿过，保护结束时不会刷脸',()=>{
 const r=new Ride();for(let i=0;i<knobs.charge;i++)r.catch({x:0,y:0});
 assert.ok(r.boost>3);const near={x:24,type:'cone',...obstacles.cone},next={x:270,type:'boxes',...obstacles.boxes};
 r.list=[near,next];r.tick();assert.ok(near.broken);r.boost=r.k.dt*.5;r.tick();assert.ok(next.free);sec(r,.7);assert.equal(r.lives,3);
 assert.ok(next.broken)
});
test('同一输入重复十次，距离和计分相同',()=>{
 const reference=route(183);for(let i=0;i<9;i++)assert.deepEqual(route(183),reference);assert.equal(reference.hearts,3)
});
test('24 组种子，三档按键偏差，均能通过三段和高速循环',()=>{
 for(let seed=180;seed<204;seed++)for(const delta of [-.048,0,.048]){
   const played=route(seed,delta);
   assert.equal(played.hearts,3,'seed '+seed+' offset '+delta);assert.ok(played.metres>4400);
   for(const key of ['bank','jump','area','boost','burst'])assert.ok(played.events[key]>0);
 }
});
test('维持短列表和无日常经济写入的单局模拟',()=>{
 const r=new Ride();
 for(let i=0;i<120*420;i++){pilot(r);r.tick();assert.ok(r.list.length<65)}
 assert.equal(r.lives,3);assert.ok(r.lap>7);assert.ok(Number.isFinite(r.score))
});
test('车辆沿弧线压弯后平稳回正，连续切换不会越界或突然跳帧',()=>{
 const r=new Ride();
 const move=(down,n)=>{
   r.setBank(down);
   for(let i=0;i<n;i++){
      const b=r.bank;r.tick();
      assert.ok(r.bank>=0&&r.bank<=1);
      assert.ok(Math.abs(r.bank-b)<.12);
      assert.ok(r.height<=r.k.top&&r.height>=r.k.banked);
   }
 };
 move(true,3);assert.ok(r.bank>.1&&r.bank<.45);
 move(false,3);move(true,14);assert.ok(r.bank>.88);
 move(false,5);move(true,4);move(false,44);assert.equal(r.bank,0);
 move(true,40);assert.equal(r.bank,1);r.start();assert.equal(r.bank,0);
 assert.equal(r.bankRate,0);assert.equal(r.bankHeld,false)
});
test('压弯躲低空横幅，路锥和叠箱仍需跳跃',()=>{
 const r=new Ride();r.setBank(true);sec(r,.4);
 for(const type of ['cone','boxes','banner']){
    assert.equal(r.contact({type,...obstacles[type]},0),type!=='banner')
 }
 assert.ok(!r.jump());r.setBank(false);assert.ok(r.jump());
 sec(r,.21);assert.ok(r.y>100&&r.bank<.02)
});
test('腾空时按压弯键先落地，接地后才侧倾，只触发一次入弯反馈',()=>{
 const events=[];
 const r=new Ride({},k=>events.push(k));
 r.jump();sec(r,.2);r.setBank(true);r.setBank(true);
 while(r.air){assert.equal(r.bank,0);r.tick()}
 assert.ok(r.bank>0&&r.bank<.1);sec(r,.23);
 assert.ok(r.bank>.98);assert.equal(events.filter(k=>k==='bank').length,1);
 assert.ok(events.indexOf('land')<events.indexOf('bank'))
});
test('不同速度下穿过横幅后松手，回正途中不会擦到后沿',()=>{
 for(const speed of [405,523,659]){
   for(const dx of [0,-25,-75,-100,-110]){
     const r=new Ride({speed,topSpeed:speed});
     r.setBank(true);sec(r,.33);
     r.list=[{...obstacles.banner,type:'banner',x:r.dist+dx}];
     r.setBank(false);sec(r,.65);
     assert.equal(r.lives,3);assert.equal(r.bank,0);
   }
 }
});
test('吸铁石会吸来高处的猫爪，倒计时结束后未进入范围的猫爪留在原处',()=>{
 const r=new Ride({skyFirst:100000});
 r.list=[];r.next=999999;r.item(0,81,'magnet');r.coin(389,347);r.coin(3100,332);
 r.tick();assert.ok(r.magnet>5.9);const paw=r.list.find(o=>o.type==='paw');
 const before=r.pawPosition(paw);sec(r,.22);const during=r.pawPosition(paw);
 assert.ok(during.x<before.x-r.speed*.22);assert.ok(during.y<before.y);
 sec(r,.32);assert.equal(r.coins,1);
 sec(r,7.4);assert.equal(r.magnet,0);assert.equal(r.coins,1)
});
test('吸力消失后飞向玩家的猫爪能到达，不会远程抓取技能道具',()=>{
 const r=new Ride();r.list=[];r.next=999999;r.magnet=.02;
 r.coin(401,318);r.item(401,315,'shield');sec(r,1.3);
 assert.equal(r.coins,1);assert.equal(r.shield,false)
});
test('加速电池立即提速，冲刺可破障且不消耗备用护盾',()=>{
 const r=new Ride();r.list=[];r.next=999999;r.energy=8;
 r.item(0,86,'shield');r.item(0,80,'speed');r.list.push({type:'slime',x:214,...obstacles.slime});
 sec(r,.42);assert.equal(r.shield,true);assert.equal(r.lives,3);
 assert.ok(r.speed>r.k.speed*1.3);assert.equal(r.energy,0);assert.ok(r.list.some(o=>o.broken));
 sec(r,3.6);assert.equal(r.boost,0);assert.ok(r.speed<r.k.speed+1)
});
test('护盾只挡一次，重复拾取加分，随后碰撞正常扣心',()=>{
 const r=new Ride();r.list=[];r.next=999999;
 r.item(0,86,'shield');r.item(3,87,'shield');r.tick();assert.equal(r.shield,true);
 assert.equal(r.points,50);
 const block={type:'slime',x:r.dist+30,...obstacles.slime};r.list.push(block);
 r.tick();assert.ok(block.broken);assert.equal(r.lives,3);assert.equal(r.shield,false);
 r.list.push({type:'cone',x:r.dist+45,...obstacles.cone});
 r.tick();assert.equal(r.lives,2);assert.ok(r.hit>0)
});
test('500 分上云，8 秒只有双倍猫爪，不连跳关卡，落地留有反应时间',()=>{
 const ev=[],r=new Ride({},(k,d)=>ev.push([k,d]));
 r.points=499;r.list=[];r.next=99999;r.tick();assert.equal(r.sky,0);
 r.points+=1;r.tick();assert.equal(r.sky,8);assert.equal(r.visits,1);
 assert.equal(r.nextSky,2500);assert.ok(r.list.every(o=>o.type==='paw'));
 assert.ok(r.list.some(o=>o.y>300)&&r.list.some(o=>o.y<120));
 const points=r.points;
 sec(r,7.97);assert.ok(r.sky>0&&r.skyPaws>5);assert.equal(r.lives,3);
 assert.equal(r.points-points,r.skyPaws*20);assert.equal(r.energy,0);
 sec(r,.11);assert.equal(r.sky,0);assert.equal(ev.filter(a=>a[0]==='sky').length,1);
 assert.equal(ev.find(a=>a[0]==='return')[1].points,r.skyPaws*20);
 assert.ok(r.list.filter(o=>o.i!=null).every(o=>(o.x-r.dist)/r.speed>2.6));
 r.points=2500-r.metres;r.tick();assert.equal(r.visits,2);assert.equal(r.nextSky,4500);
 r.start();assert.equal(r.sky,0);assert.equal(r.nextSky,500);assert.equal(r.visits,0)
});
test('地面史莱姆固定在赛道，飞行史莱姆迎面移动，按压弯可从下方通过',()=>{
 const r=new Ride();r.n=3;r.list=[];r.next=504;r.populate();
 const a=r.list.find(o=>o.type==='slime'),b=r.list.find(o=>o.type==='wing');
 const x=a.x,bx=r.offset(b);
 assert.ok(r.contact(a,0)&&r.contact(b,0));r.setBank(true);sec(r,.18);
 assert.equal(a.x,x);assert.ok(bx-r.offset(b)>r.dist);
 assert.equal(r.contact(a,0),true);assert.equal(r.contact(b,0),false);
 r.setBank(false);r.jump();sec(r,.19);assert.equal(r.contact(a,0),false)
});
test('导弹在各档速度先预警再发射，红线不伤人，起跳安全，护盾可挡',()=>{
 for(const speed of [405,551,659])for(const action of ['hit','jump','shield']){
   const history=[],r=new Ride({speed,topSpeed:speed,skyFirst:99999},(k,d)=>history.push([k,r.time,d]));
   r.list=[];r.n=5;r.next=speed*2.7;r.populate();
   const o=r.list.find(o=>o.type==='rocket');
   assert.ok(o);assert.equal(r.contact(o,0),false);
   if(action==='shield')r.shield=true;
   let jumped=false;
   for(let i=0;i<390;i++){
     if(!jumped&&action==='jump'&&(o.x-r.dist)/r.speed<.36){r.jump();jumped=true}
     if(!o.launched)assert.equal(r.lives,3);
     r.tick();assert.equal(o.track,61);
   }
   const fired=history.find(e=>e[0]==='launch'),warned=history.find(e=>e[0]==='warning');
   assert.ok(fired&&warned);assert.ok(fired[1]-warned[1]>.98);
   assert.equal(history.filter(e=>e[0]==='launch').length,1);
   assert.equal(r.lives,action==='hit'?2:3);
   assert.equal(history.some(e=>e[0]==='block'),action==='shield');
   if(action==='hit'){
     const hit=history.find(e=>e[0]==='hit');
     assert.ok(hit[1]>fired[1]+.6&&hit[2].x<=o.hitW/2+r.k.front)
   }
 }
});
test('重新开始清理道具、护盾和预警',()=>{
 const r=new Ride();r.shield=true;r.magnet=2;r.boost=1;r.n=5;r.list=[];r.next=810;r.populate();
 r.tick();assert.ok(r.list.some(o=>o.warnedAt!=null));
 r.start();assert.equal(r.shield,false);assert.equal(r.magnet,0);assert.equal(r.boost,0);
 assert.ok(r.list.every(o=>o.warnedAt==null))
});
