/* Storage is scoped per signed-in account even if a window survives an account switch. */
const test=require('node:test');
const assert=require('node:assert/strict');
const scope=import('../src/renderer/resource-key.js');
const sync=import('../src/renderer/resource-sync.js');
const a='1fca0744-9af7-49de-a16a-9d56bb783975';
const b='7d056602-07b0-45bf-b006-3fb064ca5103';
function memory(){
  const m=new Map();
  return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v))};
}
test('upgrading keeps original local progress private from the guest and the next user',async()=>{
  const {setResourceOwner,resourceKey}=await scope;
  const {localProgress,applyProgress}=await sync;
  const m=memory();
  m.setItem('maotao.ride.distance','700');
  m.setItem('maotao.fishing.v2',JSON.stringify({setup:'local aquarium'}));
  m.setItem('maotao.receipt.v1',JSON.stringify({earned:{medal:'2026-12-20'},album:{a:'2026-12-20'},note:'private'}));
  setResourceOwner({id:a,adopt:true},m);
  const old=localProgress(m);
  assert.equal(old.ride,700);
  assert.ok(!JSON.stringify(old).includes('private'));
  assert.ok(!JSON.stringify(old).includes('aquarium'));
  setResourceOwner({id:'guest'},m);assert.equal(localProgress(m).ride,0);
  setResourceOwner({id:b},m);
  assert.equal(localProgress(m).ride,0);
  assert.ok(!m.getItem(resourceKey('maotao.fishing.v2',m)));
  applyProgress(m,{ride:340,bubbleBest:34233,bubbleStars:[2,3],pianoStars:[3],pianoBest:[100000]});
  assert.equal(localProgress(m).ride,340);
  setResourceOwner({id:a},m);
  assert.deepEqual(localProgress(m),old);
  setResourceOwner({id:b},m);
  const next=localProgress(m);
  assert.equal(next.pianoStars[0],3);
  assert.equal(next.bubbleBest,34233);
  assert.equal(next.bubbleStars[1],3);
  assert.equal(next.pianoBest[0],100000);
});
test('account switching between HTTP request and response prevents applying an old result',async()=>{
  const {syncRound}=await sync;
  for(const stage of ['read','merge','write','commit']){
    const storage=memory();
    let stopped=false;
    const check=(phase,value)=>{assert.ok(!stopped);if(phase===stage)stopped=true;return value;};
    const result=await syncRound({
      owner:a,device:'d',storage,valid:()=>!stopped,refresh:()=>assert.fail('stale refresh'),
      service:{lockerRead:async()=>check('read',{}),lockerWrite:async()=>check('write',{})},
      store:async op=>check(op,op==='merge'?{write:'abc'}:{progress:{ride:99}})
    });
    assert.ok(stopped);assert.equal(result,undefined);assert.equal(storage.getItem('maotao.ride.distance'),null);
  }
});
test('a stale remote version causes a fresh read, higher in-flight records survive the response',async()=>{
  const {syncRound,localProgress,applyProgress}=await sync;
  const storage=memory();
  let version=10,writes=0,merges=0;
  const response=await syncRound({
    owner:a,device:'d',storage,valid:()=>true,refresh:()=>{},
    service:{
      lockerRead:async()=>({revision:version}),
      lockerWrite:async(_o,_d,v)=>{
        assert.equal(v,version++);writes++;
        if(writes===1)return {conflict:true};
        applyProgress(storage,{ride:878,pins:{y:'2026-12-01'},pianoStars:[3]});
        return {revision:version};
      }
    },
    store:async(op,id,data)=>{
      assert.equal(id,a);
      if(op==='merge'){merges++;return {write:'abc',revision:data.revision};}
      assert.equal(data.progress.ride,878);
      return {revision:data.revision,progress:{ride:458,pins:{y:'2026-12-03'},pianoStars:[1,2]}};
    }
  });
  assert.equal(response.revision,12);
  assert.equal(writes,2);assert.equal(merges,2);
  const p=localProgress(storage);
  assert.equal(p.ride,878);assert.equal(p.pins.y,'2026-12-01');assert.deepEqual(p.pianoStars.slice(0,2),[3,2]);
});
test('resource RPC asserts the active session before sending an inventory',async()=>{
  const {createAccountService}=await import('../src/renderer/account-service.js');
  const client={getSession:async()=>({data:{session:{user:{id:a},access_token:'test'}}}),onAuthStateChange:()=>{}};
  let calls=0;
  const svc=createAccountService({projectUrl:'https://accounttests001.supabase.co',publishableKey:'sb_publishable_only_for_offline_tests'},{
    client,fetch:async(url,req)=>{
      if(url.endsWith('mt_me'))return {ok:true,json:async()=>({handle:'tester'})};
      calls++;assert.equal(JSON.parse(req.body).p_owner,a);
      return {ok:true,json:async()=>({revision:1})};
    }
  });
  await svc.ready;
  await assert.rejects(svc.lockerWrite(b,'d',1,'r',{}),/账号已切换/);
  assert.equal(calls,0);
  await svc.lockerRead(a,'d');assert.equal(calls,1);
});
test('mounted receipts and games retain their own keys during delayed writes',async()=>{
  const {setResourceOwner,bindPlayer}=await scope;
  const m=memory();
  setResourceOwner({id:a,adopt:true},m);
  const first=bindPlayer(m);
  assert.ok(first.active({resourceOwner:a}));
  assert.ok(!first.active({resourceOwner:b}));
  setResourceOwner({id:b},m);
  const second=bindPlayer(m);
  for(const key of ['maotao.clockOutDate','maotao.receipt.v1','maotao.receipt.title','maotao.receipt.notes','maotao.receipt.moments','maotao.piano.progress','maotao.ride.distance','maotao.fishing.v2']){
    m.setItem(first.key(key),'late event from first user');
    assert.equal(m.getItem(second.key(key)),null);
    assert.equal(first.key(key),key);
  }
  assert.equal(first.active(),false);
  assert.equal(second.active(),true);
  setResourceOwner({id:'guest'},m);
  assert.equal(second.active(),false);
  setResourceOwner({id:a},m);
  assert.equal(first.active(),true);
});
