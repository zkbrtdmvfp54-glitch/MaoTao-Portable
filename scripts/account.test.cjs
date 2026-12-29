const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const load = () => import('../src/renderer/account-service.js');
const fixture = {projectUrl:'https://accounttests001.supabase.co',publishableKey:'sb_publishable_only_for_offline_tests'};
const response = (status, body) => ({ok:status>=200&&status<300,status,json:async()=>body});
function fakeClient(){
  let session=null, listener;
  return {
    onAuthStateChange(fn){listener=fn},
    getSession:async()=>({data:{session}}),
    signInWithPassword:async({email})=>{
      assert.equal(email,'peach_22@accounts.maotao-desk.top');
      session={access_token:'offline-test'};
      listener('SIGNED_IN');
      return {data:{session}};
    },
    signOut:async()=>{session=null;listener('SIGNED_OUT');return {}}
  };
}

test('account names normalize, password rules respect Unicode bytes and malformed settings do not log anyone in',async()=>{
  const {createAccountService,checkCredentials}=await load();
  assert.equal(checkCredentials('  Peach_22  ','0123蜜桃456',true),'peach_22');
  for(const input of ['_aa','a','bad handle','account@example.org','a'.repeat(25)]){
    assert.throws(()=>checkCredentials(input,'unused'));
  }
  for(const password of ['1234567','peach_22','桃'.repeat(25),'        ']){
    assert.throws(()=>checkCredentials('peach_22',password,true));
  }
  const invalid=createAccountService({}, {fetch:()=>assert.fail('no request expected')});
  assert.equal(await invalid.ready,null);
  assert.equal(invalid.enabled,false);
  await assert.rejects(invalid.signIn('peach_22','test-only'));
  assert.equal(invalid.getUser(),null);
});

test('account UI is backed by a confirmed server profile and resets on logout',async()=>{
  const {createAccountService}=await load();
  const calls=[];
  const service=createAccountService(fixture,{client:fakeClient(),fetch:async(url,opts)=>{
    const route=new URL(url).pathname;
    const body=JSON.parse(opts.body);
    assert.equal(opts.credentials,'omit');
    assert.equal(opts.referrerPolicy,'no-referrer');
    calls.push(route);
    if(route.endsWith('/maotao-signup')){
      assert.deepEqual(Object.keys(body),['handle','password']);
      assert.equal(opts.headers.Authorization,undefined);
      return response(201,{code:'created'});
    }
    assert.equal(opts.headers.Authorization,'Bearer offline-test');
    assert.equal('password' in body,false);
    if(route.endsWith('/mt_me'))return response(200,{handle:'peach_22',nickname:'小桃'});
    if(route.endsWith('/mt_profile'))return response(200,{handle:'peach_22',nickname:body.p_nickname});
    return response(200,{});
  }});
  await service.ready;
  const states=[];
  service.subscribe(u=>states.push(u?.nickname||null));
  await service.signIn('Peach_22','offline-demo',true);
  await service.updateProfile('桃桃',2,'我的自定义猫');
  await assert.rejects(service.updateProfile('   ',0,''));
  await service.logout();
  await assert.rejects(service.gallery({kind:'pet',mine:true}));
  await assert.rejects(service.post('pet','未登录',{}));
  await assert.rejects(service.download('pet','ribbon',true));
  await assert.rejects(service.downloads());
  assert.equal(await service.deviceAccount(),null);
  assert.deepEqual(states,['小桃','桃桃',null]);
  assert.deepEqual(calls,['/functions/v1/maotao-signup','/rest/v1/rpc/mt_me','/rest/v1/rpc/mt_profile']);
});

test('an offline boot recovers the saved session on reconnect without replaying a password',async()=>{
  const {createAccountService}=await load();
  let online=false,calls=0,signins=0;
  const events=new EventTarget(),page=new EventTarget();
  const client={
    onAuthStateChange(){},
    getSession:async()=>({data:{session:{access_token:'saved'}}}),
    signInWithPassword:async()=>{signins++}
  };
  const service=createAccountService(fixture,{client,events,page,fetch:async(url,options)=>{
    assert.ok(url.endsWith('/mt_me'));
    assert.equal(options.headers.Authorization,'Bearer saved');
    calls++;
    if(!online)throw TypeError('offline');
    return response(200,{handle:'peach_22',nickname:'小桃'});
  }});
  await service.ready;
  assert.equal(service.getUser(),null);
  assert.equal(service.restoring,'waiting');
  assert.equal(calls,2);
  online=true;
  for(const type of ['online','focus','pageshow'])events.dispatchEvent(new Event(type));
  page.dispatchEvent(new Event('visibilitychange'));
  await new Promise(done=>setImmediate(done));
  assert.equal(service.getUser()?.nickname,'小桃');
  assert.equal(service.restoring,'');
  events.dispatchEvent(new Event('online'));
  assert.equal(calls,3);
  assert.equal(signins,0);
});

test('a stale access token on wake is rotated once, while an invalid session stays signed out',async()=>{
  const {createAccountService}=await load();
  for(const valid of [true,false]){
    let renewals=0,reads=0;
    const client={
      onAuthStateChange(){},
      getSession:async()=>({data:{session:{access_token:'stale'}}}),
      refreshSession:async()=>{
        renewals++;
        return valid?{data:{session:{access_token:'fresh'}}}:{error:{status:400}};
      }
    };
    const service=createAccountService(fixture,{client,fetch:async(url,opts)=>{
      reads++;
      if(opts.headers.Authorization==='Bearer stale')return response(401,{});
      assert.equal(opts.headers.Authorization,'Bearer fresh');
      return response(200,{handle:'peach_22',nickname:'小桃'});
    }});
    await service.ready;
    assert.equal(renewals,1);
    assert.equal(reads,valid?2:1);
    assert.equal(!!service.getUser(),valid);
    assert.equal(service.restoring,'');
  }
});

test('a late successful profile cannot undo logout or revive the retry loop',async()=>{
  const {createAccountService}=await load();
  const events=new EventTarget();
  let notify,resolveProfile,count=0;
  const client={
    onAuthStateChange(fn){notify=fn},
    getSession:async()=>({data:{session:{access_token:'saved'}}}),
    signOut:async()=>{notify('SIGNED_OUT');return {}}
  };
  const service=createAccountService(fixture,{client,events,fetch:async()=>{
    count++;
    if(count<=2)throw TypeError('offline');
    return new Promise(done=>{resolveProfile=done});
  }});
  await service.ready;
  events.dispatchEvent(new Event('online'));
  await new Promise(done=>setImmediate(done));
  await service.logout();
  resolveProfile(response(200,{handle:'peach_22',nickname:'旧账号'}));
  await new Promise(done=>setImmediate(done));
  events.dispatchEvent(new Event('focus'));
  assert.equal(service.getUser(),null);
  assert.equal(service.restoring,'');
  assert.equal(count,3);
});

test('a transient failure renewing the session recovers after the SDK refresh event',async()=>{
  const {createAccountService}=await load();
  let notify,failed=true;
  const client={
    onAuthStateChange(fn){notify=fn},
    getSession:async()=>failed?{error:new Error('offline')}:{data:{session:{access_token:'renewed'}}}
  };
  const service=createAccountService(fixture,{client,fetch:async(url,options)=>{
    assert.equal(options.headers.Authorization,'Bearer renewed');
    return response(200,{handle:'peach_22',nickname:'小桃'});
  }});
  await service.ready;
  assert.equal(service.restoring,'waiting');
  failed=false;
  const profile=new Promise(resolve=>service.subscribe(resolve));
  notify('TOKEN_REFRESHED');
  assert.equal((await profile).nickname,'小桃');
  notify('SIGNED_OUT');
  assert.equal(service.getUser(),null);
});

test('only transient reads retry, interrupted registration and duplicate names never create local identities',async()=>{
  const {createAccountService}=await load();
  let calls=0;
  const service=createAccountService(fixture,{client:fakeClient(),fetch:async()=>{
    calls++;
    return calls===2?response(200,[]):response(503,{});
  }});
  await service.ready;
  assert.deepEqual(await service.gallery({kind:'keyboard'}),[]);
  await assert.rejects(service.signIn('peach_22','offline-demo',true),/连不上/);
  assert.equal(calls,3);
  const rejected=createAccountService(fixture,{client:fakeClient(),fetch:async()=>response(409,{code:'taken'})});
  await rejected.ready;
  await assert.rejects(rejected.signIn('peach_22','offline-demo',true),/有人使用/);
  assert.equal(rejected.getUser(),null);
  const noProfile=createAccountService(fixture,{client:fakeClient(),fetch:async()=>response(200,null)});
  await noProfile.ready;
  await assert.rejects(noProfile.signIn('peach_22','offline-demo'));
  assert.equal(noProfile.getUser(),null);
});

test('desktop paint, three-dimensional editor and plaza exchange only the selected component',()=>{
  const ctx=vm.createContext({window:{},console});
  for(const name of ['design-engine','plaza-data']){
    const file=path.resolve(__dirname,'../assets/pet/third-party/7paws/'+name+'.js');
    vm.runInContext(fs.readFileSync(file,'utf8'),ctx);
  }
  const {MaoDesign:D,MaoPlaza:P}=ctx.window;
  const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABAQAAAAA=';
  const d=D.fromStudio({name:'不应上传',fur:'#ff7711',patternColor:'#aaaaaa',chestColor:'#ffffff',
    longHair:true,eyeLeft:'#000033',eyeRight:'#bbffaa',eyeTilt:-.3,earSize:1.4,tabby:true,
    paintLayers:{head:png,tail:png,armR:png},filename:'private',notes:['not part of a design']},{accessory:'crown'});
  d.layout='104';d.leftMouse=true;d.mugColor='#bbccdd';d.nativeBoard=true;d.keys.KeyB='#ffffff';
  const cat=P.part(d,'pet'),kb=P.part(d,'keyboard');
  assert.equal(cat.studio.eyeRight,'#bbffaa');
  assert.equal(cat.studio.eyeTilt,-.3);
  assert.equal(cat.earSize,140);
  assert.equal(cat.head,png);
  assert.equal(cat.tailPaint,png);
  assert.equal(cat.hat,'crown');
  for(const key of ['name','filename','notes','nativeBoard','layout','leftMouse','keys','mugColor']){
    assert.equal(key in cat||key in cat.studio,false);
  }
  for(const key of ['studio','head','body','tailPaint','armL','armR','hat','coat','eyeLeft']){
    assert.equal(key in kb,false);
  }
  const merged=P.merge(d,kb,'keyboard',['custom']);
  assert.equal(merged.nativeBoard,false);
  assert.equal(merged.layout,'104');
  assert.equal(merged.mugColor,'#bbccdd');
  assert.equal(merged.head,png);
  assert.equal(merged.keys.KeyB,'#ffffff');
  const ordinary=P.merge(merged,{...P.part(D.defaults(),'pet'),coat:'custom'},'pet',['custom']);
  assert.equal(ordinary.studio,null);
  assert.equal(ordinary.layout,'104');
});

test('desktop credential form suppresses physical-key visuals without changing pet preferences',async()=>{
  const {InteractionController}=await import('../src/renderer/interaction/InteractionController.js');
  const calls=[];
  const ctrl=Object.create(InteractionController.prototype);
  ctrl.state={keyboard:{resolveKey:x=>x},prefs:{privacyMode:false},key:(...args)=>calls.push(args)};
  ctrl.privateFormUntil=performance.now()+3000;
  ctrl.input({code:'KeyD',label:'D'});
  assert.equal(calls.length,0);
  ctrl.privateFormUntil=0;
  ctrl.input({code:'KeyA',label:'A'});
  assert.equal(calls.length,1);
  assert.equal(ctrl.state.prefs.privacyMode,false);
});
