const test=require('node:test');
const assert=require('node:assert/strict');
let PlaySession,idleReady;
test.before(async()=>({PlaySession,idleReady}=await import('../src/renderer/pet/PlaySession.js')));
const advance=(s,seconds)=>{for(let i=0;i<Math.round(seconds*50);i++)s.step(.02);};

test('shop and studio compare painted cats without dropping layer changes',async()=>{
  const {sameConfig}=await import('../src/renderer/cat-config.js');
  const coat={coat:'custom',customCat:{paintLayers:{armL:'head',tail:'x'.repeat(65536)},furScale:1}};
  const incoming=JSON.parse(JSON.stringify(coat));
  assert.ok(sameConfig(coat,incoming));
  incoming.customCat.paintLayers.tail+='y';
  assert.ok(!sameConfig(coat,incoming));
  assert.ok(!sameConfig({eye:'a'},{eye:'a',gloves:'b'}));
  assert.ok(!sameConfig(null,{}));
});

test('bath responds to rubbing or five taps, cancellation is not a tap',()=>{
  const s=new PlaySession('bath');
  s.start({x:100,y:240});s.release(false);
  assert.equal(s.progress,0);
  s.start({x:180,y:118});
  s.move({x:212,y:110});
  s.release(true);
  assert.ok(s.scrubbing&&s.progress>0&&s.progress<.15);
  for(let i=0;i<5;i++){
    s.start({x:213,y:114});s.release(true);
  }
  assert.ok(s.finished&&!s.expired);
  assert.equal(s.progress,1);
  advance(s,1.5);
  assert.ok(s.expired);
});

test('a treat can be held at the mouth or fed with quick taps at either end',()=>{
  for(const x of [160,210]){
    const s=new PlaySession('treat');
    for(let i=0;i<5;i++){
      s.start({x,y:161});s.release(true);
      advance(s,.08);
    }
    assert.ok(s.feeding&&!s.finished);
    advance(s,2.2);
    assert.ok(s.finished&&!s.feeding);
  }
  const s=new PlaySession('treat');
  s.start({x:90,y:120});advance(s,.5);
  assert.equal(s.progress,0);
  s.move(s.mouth);advance(s,.7);
  s.move({x:75,y:90});
  const part=s.progress;
  advance(s,.7);assert.equal(s.progress,part);
  s.move(s.mouth);advance(s,1.6);
  assert.equal(s.progress,1);
});

test('idle chases finish on their own and inactive care returns to normal',()=>{
  for(const type of ['mouse','butterfly']){
    const s=new PlaySession(type,true);
    assert.ok(!s.care);
    assert.equal(s.start({x:10,y:10}),false);
    advance(s,4);assert.ok(!s.finished);
    advance(s,5);assert.ok(s.expired);
  }
  const s=new PlaySession('bath');
  advance(s,33);
  assert.ok(s.expired&&!s.finished);
});

test('idle play respects typing, rest, focus, drag, peek and active toys',()=>{
  const state={prefs:{sleepMinutes:2},lastActivity:0};
  assert.ok(idleReady(state,34000,31000));
  assert.ok(!idleReady(state,34000,46000));
  assert.ok(!idleReady(state,18000,12000));
  assert.ok(!idleReady(state,115000,31000));
  for(const flag of ['sleeping','manualSleep','standbyMode','focusMode','dragging','edgePeek','edgePeekTransition']){
    assert.ok(!idleReady({...state,[flag]:true},34000,31000),flag);
  }
  for(const key of ['isSleeping','isHandoverActive','toyVisible']){
    assert.ok(!idleReady({...state,model:{[key]:()=>true}},34000,31000),key);
  }
});
