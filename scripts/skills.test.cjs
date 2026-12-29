const test=require('node:test');
const assert=require('node:assert/strict');
const THREE=require('../assets/pet/third-party/7paws/three.min.js');

let deviceShelf,skillSession,reminderClock,PlaySession,playMotion;
test.before(async()=>{
  global.window={THREE};
  ({deviceShelf,skillSession}=await import('../src/renderer/skills/store.js'));
  ({reminderClock}=await import('../src/renderer/skills/reminders.js'));
  ({PlaySession}=await import('../src/renderer/pet/PlaySession.js'));
  ({playMotion}=await import('../src/renderer/pet/PlayMotion.js'));
});
function memory(){
  const rows=new Map();
  return {getItem:key=>rows.get(key)??null,setItem:(k,v)=>rows.set(k,v)};
}

test('only local catalogue entries with a valid receipt are accepted',()=>{
  const shelf=deviceShelf(memory(),'a');
  const added=shelf.merge([null,{id:'guest',revision:1},{id:'__proto__',revision:1},
    {id:'water',revision:'7'},{id:'daily',revision:-2},{id:'daily',revision:0},
    {id:'eyes',revision:Infinity},{id:'eyes',revision:1.2},
    {id:'stretch',revision:11,minutes:1,goal:1,script:'unknown',enabled:false}]);
  assert.deepEqual(added.map(s=>s.id),['stretch']);
  assert.deepEqual(shelf.list(),[{id:'stretch',revision:11,minutes:60,goal:5000,enabled:true,removed:false}]);
  assert.throws(()=>shelf.install('invalid'));
  assert.throws(()=>shelf.merge({items:[]}));
});
test('device settings survive restarts and old receipts cannot resurrect a removal',()=>{
  const db=memory(),shelf=deviceShelf(db,'a');
  shelf.install(' mt-water ');
  shelf.install('MT-WATER');
  shelf.edit('water',{minutes:18,enabled:false});
  const receipt=revision=>[{id:'water',revision}];
  assert.deepEqual(shelf.merge(receipt(5)),[]);
  assert.equal(shelf.list()[0].enabled,false);
  const copy=shelf.list();copy[0].minutes=90;
  assert.equal(shelf.list()[0].minutes,18);
  shelf.edit('water',{removed:true});
  const next=deviceShelf(db,'a');
  assert.deepEqual(next.merge([...receipt(2),...receipt(5)]),[]);
  assert.deepEqual(next.list(),[]);
  assert.deepEqual(next.merge([...receipt(6),...receipt(6)]).map(s=>s.id),['water']);
  assert.deepEqual([next.list()[0].minutes,next.list()[0].enabled],[18,true]);
  assert.deepEqual(deviceShelf(db,'b').list(),[]);
  assert.deepEqual(deviceShelf(db,null).list(),[]);
});
test('invalid saved settings are bounded and a rejected write leaves the original records intact',()=>{
  const db=memory(),s=deviceShelf(db,'a');
  s.install('MT-EYES');s.edit('eyes',{minutes:181,goal:0,revision:20});
  assert.deepEqual([s.list()[0].minutes,s.list()[0].goal,s.list()[0].revision],[20,5000,0]);
  db.setItem=()=>{throw Error('quota')};
  assert.throws(()=>s.edit('eyes',{minutes:12}),/quota/);
  assert.throws(()=>s.merge([{id:'daily',revision:1}]),/quota/);
  assert.deepEqual(s.list().map(i=>[i.id,i.minutes]),[['eyes',20]]);
});
test('a slow response for a previous account cannot write to the next account',async()=>{
  let owner='a',resolve;
  const db=memory(),notice=[],rendered=[];
  const service={
    deviceAccount:async()=>owner,
    mySkills:()=>owner==='a'?new Promise(r=>{resolve=r}):Promise.resolve({publicId:'MT-b',items:[{id:'daily',revision:1}]})
  };
  const session=skillSession({service,getUser:()=>({publicId:'MT-'+owner})},db,
    rows=>rendered.push(rows.map(s=>s.id)),m=>notice.push(m));
  const first=session.attach();
  await new Promise(r=>setImmediate(r));
  owner='b';await session.attach();
  resolve({publicId:'MT-a',items:[{id:'water',revision:99}]});
  await first;
  assert.deepEqual(rendered.at(-1),['daily']);
  assert.equal(notice.length,1);
  assert.deepEqual(deviceShelf(db,'a').list(),[]);
  assert.deepEqual(session.active().list().map(s=>s.id),['daily']);
});
test('opening the skill tab sees fresh downloads immediately, but rejects mismatched and offline data',async()=>{
  let owner='a',user={publicId:'MT-a'},calls=0,packet={publicId:'MT-b',items:[{id:'eyes',revision:1}]};
  const service={deviceAccount:async()=>owner,mySkills:async()=>{calls++;if(!packet)throw Error('offline');return packet}};
  const notice=[],session=skillSession({service,getUser:()=>user},memory(),()=>{},m=>notice.push(m));
  await session.attach();await session.sync();
  assert.equal(calls,1);
  assert.deepEqual(session.active().list(),[]);
  packet.publicId='MT-a';owner='b';
  await session.sync(false,true);
  assert.equal(calls,2);
  assert.deepEqual(session.active().list(),[]);
  owner='a';await session.sync(false,true);packet=null;
  assert.deepEqual(session.active().list().map(s=>s.id),['eyes']);
  await session.sync(true);assert.match(notice.at(-1),/暂时无法同步/);
  user=null;await session.attach();await session.sync(true);
  assert.match(notice.at(-1),/离线/);
  assert.deepEqual(session.active().list().map(s=>s.id),['eyes']);
  owner=null;await session.attach();
  assert.deepEqual(session.active().list(),[]);
});
test('timers do not collide or postpone another reminder when settings change',t=>{
  t.mock.timers.enable({apis:['Date','setTimeout'],now:900000});
  const events=[],clock=reminderClock(id=>events.push(id));
  const water={id:'water',enabled:true,minutes:1},eyes={id:'eyes',enabled:true,minutes:1};
  clock.set([water,eyes,{id:'daily',enabled:true,minutes:1}]);
  t.mock.timers.tick(30000);
  clock.set([water,eyes,{id:'stretch',enabled:false,minutes:1}]);
  t.mock.timers.tick(30000);assert.deepEqual(events,['water']);
  t.mock.timers.tick(11999);assert.deepEqual(events,['water']);
  t.mock.timers.tick(1);assert.deepEqual(events,['water','eyes']);
  clock.set([water,{...eyes,minutes:3}]);
  t.mock.timers.tick(48000);assert.deepEqual(events,['water','eyes','water']);
  clock.stop();t.mock.timers.tick(300000);assert.equal(events.length,3);
});
test('water reminder uses a reusable 3D cup, follows the mouth and releases the mesh on completion',()=>{
  const cat=new THREE.Group(),head=new THREE.Group();
  head.position.set(.12,2,0);cat.add(head);
  const camera=new THREE.OrthographicCamera(-4,4,4,-4,.01,10);
  camera.position.z=4;camera.updateMatrixWorld();
  const s=new PlaySession('drink',true),pose=playMotion({THREE,cat,head,camera},s,false);
  const root=cat.children[1],cup=root.children[0];
  let disposed=0;
  cup.children[0].geometry.addEventListener('dispose',()=>disposed++);
  assert.equal(s.start({x:210,y:130}),false);
  for(let frame=0;frame<350;frame++){
    pose.step(1/60);cat.updateMatrixWorld(true);pose.place();
    assert.ok([pose.L.x,pose.R.x,pose.tilt,cup.rotation.x,cup.position.y].every(Number.isFinite));
    if(frame===118){
      assert.ok(root.visible&&pose.blink&&pose.content);
      assert.ok(Math.abs(cup.position.x-(head.position.x+.026))<.001);
      assert.ok(pose.L.x<cup.position.x&&pose.R.x>cup.position.x);
      head.position.y+=.12;
    }
    if(frame===120)assert.ok(Math.abs(cup.position.y-(head.position.y-.232-.042))<.001);
  }
  assert.ok(s.finished&&s.expired&&!root.visible);
  assert.equal(cup,root.children[0]);
  pose.dispose();
  assert.equal(disposed,1);assert.deepEqual(cat.children,[head]);
});
