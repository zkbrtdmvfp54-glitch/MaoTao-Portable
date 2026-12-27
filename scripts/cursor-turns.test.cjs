const {test,before}=require('node:test');
const assert=require('node:assert/strict');
let Tracker;
before(async()=>{({Tracker}=await import('../src/renderer/kitten/tracker.js'))});

function trace(cat,fn,n,dt,options={},buttons=0){
  let [x,y]=fn(0),first=0;
  for(let j=1;j<=n;j++){
    const [rx,ry]=fn(j/n);
    cat.sample({dx:rx-x,dy:ry-y,down:buttons});
    const frame=cat.advance(dt,options);
    assert.ok(Number.isFinite(frame.x+frame.y+frame.head+frame.yaw));
    if(frame.name==='dizzy'&&!first)first=j;
    x=rx;y=ry;
  }
  return first;
}
const oval=(radius,sign=1,squish=1,turns=1)=>t=>{
  const a=sign*t*2*Math.PI*turns;
  return [radius*Math.sin(a),radius*squish*Math.cos(a)];
};

test('顺逆画圈在实际随行窗口、小尺寸、低速跟随和不同刷新率下均能转晕',()=>{
  for(const sign of [-1,1])for(const size of [32,48,96])for(const speed of [300,2000,2500]){
    for(const [radius,steps,hz] of [[29,9,20],[57,39,30],[170,61,60],[220,151,120]]){
      const c=new Tracker();
      const at=trace(c,oval(radius,sign,.82),steps,1/hz,{cursorSize:size,cursorFollowSpeed:speed});
      assert.ok(at/steps>.66&&at<=steps,[sign,size,speed,radius,steps,at].join('/'));
    }
  }
});

test('原始鼠标轨迹可以转晕缓慢追赶的小猫，晕眩有冷却且自动恢复',()=>{
  for(const reduced of [false,true]){
    const cat=new Tracker(reduced);
    cat.enter(-160,70,120,42,90);
    const settings={cursorFollowSpeed:300,keepYarn:true,yardSize:90};
    assert.ok(trace(cat,oval(84,-1),43,1/60,settings));
    const since=cat.motion.since;
    trace(cat,oval(84,1,.87,2),94,1/60,settings);
    assert.equal(cat.motion.since,since);
    const peak=cat.advance(1/60,settings);
    assert.equal(peak.name,'dizzy');assert.ok(peak.dizzy>.95);
    assert.ok(Math.abs(peak.head)<=.78);
    for(let i=0;i<172;i++)cat.advance(1/60,settings);
    assert.notEqual(cat.motion.mode,'dizzy');
    assert.ok(trace(cat,oval(46,1),62,1/60,settings));
  }
});

test('小抖动、正常单次折返、缓慢经过和长按拖动不会触发画圈动作',()=>{
  for(const [fn,n,hz,down] of [
    [oval(7,1,1,6),90,60,0],[t=>[208*Math.sin(t*Math.PI),12*t],64,60,0],
    [oval(90,1),301,60,0],[oval(88,-1),64,60,1],[oval(100),51,60,2],
    [t=>[2*Math.sin(t*330),1.4*Math.cos(t*320)],360,120,0],
    [t=>[820*t,14*Math.sin(t*7)],86,60,0]]){
    assert.equal(trace(new Tracker(),fn,n,1/hz,{},down),0);
  }
});

test('连续跨屏跳变、失焦和分开的半圈不能拼成一次转晕',()=>{
  const f=oval(65);
  for(const reason of ['monitor','blur','wait','reset']){
    const c=new Tracker();
    assert.equal(trace(c,t=>f(t/2),25,1/60),0);
    if(reason==='monitor')c.sample({dx:2950});
    if(reason==='blur')c.leave(true);
    if(reason==='wait')for(let i=0;i<22;i++)c.advance(1/60);
    if(reason==='reset')c.sample({reset:true});
    assert.equal(trace(c,t=>f(.5+t/2),25,1/60),0,reason);
  }
});

test('横向、纵向和斜向摇晃可触发，推球期间不抢走互动',()=>{
  for(const [ux,uy] of [[1,0],[0,1],[.71,-.71]]){
    const f=t=>[ux*61*Math.sin(6*Math.PI*t),uy*61*Math.sin(6*Math.PI*t)];
    assert.ok(trace(new Tracker(),f,56,1/60));
  }
  const c=new Tracker();
  c.enter(-42,-25,0,0,72);
  c.sample({down:1});
  assert.ok(c.chase);
  assert.equal(trace(c,oval(40),32,1/60,{keepYarn:true,yardSize:72},1),0);
});
