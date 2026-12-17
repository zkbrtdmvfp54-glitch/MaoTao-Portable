const test=require('node:test');
const assert=require('node:assert/strict');
const THREE=require('../assets/pet/third-party/7paws/three.min.js');
const menus={wok:require('../src/wok/wok-recipes.json'),coffee:require('../src/renderer/kitchen/coffee.json')};

// Use the production meshes, camera and animation code. Supply a neutral cat
// pose each frame so the measurements isolate the shop's contribution.
async function shop(t,mode){
  const cat=new THREE.Group(),head=new THREE.Group(),torso=new THREE.Group();
  new THREE.Group().add(cat);
  cat.add(head,torso);
  const paw=()=>({pos:new THREE.Vector3(),foot:new THREE.Group()});
  const wokTargets={};
  const context={cat,head,torso,wokTargets,paws:{L:paw(),R:paw()},
    bodySection:()=>({x:.6,z:.7,center:0})};
  let render,bridge,view,stage;
  const quiet={matches:false};
  const noop=()=>{};
  const canvas={getContext:()=>({fillText:noop,fillRect:noop,createRadialGradient:()=>({addColorStop:noop})})};
  const globals={
    matchMedia:()=>quiet,
    document:{createElement:()=>canvas,addEventListener:noop,removeEventListener:noop},
    window:{THREE,createCat(host,options){
      render=options.renderDiorama;
      return {setOptions:noop,setPowerSaveMode:noop,notifyActivity:noop,slowBlink:noop,destroy:noop,
        getWokContext:()=>context,setWokBridge:cb=>{bridge=cb;}};
    }}
  };
  const saved=Object.keys(globals).map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]);
  t.after(()=>{
    try{stage?.dispose();}
    finally{
      for(const [key,desc] of saved){
        if(desc)Object.defineProperty(globalThis,key,desc);else delete globalThis[key];
      }
    }
  });
  Object.assign(globalThis,globals);
  const {kitchenStage}=await import('../src/renderer/kitchen/stage.js');
  const {Round}=await import('../src/renderer/kitchen/round.js');
  const order=()=>new Round(mode,menus[mode].recipes[0]);
  let round=order(),ms=0;
  stage=kitchenStage({}, {},()=>round,dt=>round.tick(dt),{send:noop,invalidate:noop});
  // Find the clickable hanging fixture through the same raycast as a user.
  const spy=t.mock.method(THREE.Raycaster.prototype,'intersectObject');
  const renderer={domElement:{width:536,height:446},render(scene,camera){
    scene.updateMatrixWorld(true);
    camera.updateMatrixWorld(true);
    view=camera;
  }};
  function frame(dt=1/30){
    ms+=dt*1000;
    head.rotation.set(0,0,0);
    bridge(ms,dt);
    render(renderer,cat,ms,dt);
  }
  frame();
  stage.hitSign(2,2);
  const fixture=spy.mock.calls.at(-1).arguments[0];
  spy.mock.restore();
  assert.ok(fixture.isMesh&&fixture.geometry.type!=='PlaneGeometry');
  const projection=()=>new THREE.Matrix4().multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse)
    .multiply(fixture.matrixWorld).toArray();
  return {frame,stage,head,wokTargets,quiet,projection,get round(){return round;},restart(){round=order();}};
}

for(const mode of ['wok','coffee']){
  test(mode+' idle and wake events leave both paws, head and hanging fixture steady',async t=>{
    const {frame,stage,head,wokTargets,quiet,projection}=await shop(t,mode);
    for(let i=0;i<90;i++)frame();
    const hanging=projection(),rest=head.quaternion.clone();
    const left=wokTargets.L.clone(),right=wokTargets.R.clone();
    for(let i=0;i<300;i++){
      if(i>=90&&i<210&&i%2===0)stage.wake();
      frame();
      assert.ok(wokTargets.L.distanceTo(left)<1e-6);
      assert.ok(wokTargets.R.distanceTo(right)<1e-6);
      assert.ok(head.quaternion.angleTo(rest)<.0001);
      assert.deepEqual(projection(),hanging);
    }
    quiet.matches=true;
    stage.wake();frame();
    assert.ok(head.quaternion.angleTo(rest)<.0001);
    assert.deepEqual(projection(),hanging);
    quiet.matches=false;
    stage.move(-.9,.3);
    for(let i=0;i<20;i++)frame();
    assert.ok(head.rotation.y<-.2,'still follows the pointer');
    for(let i=0;i<100;i++)frame();
    assert.ok(head.quaternion.angleTo(rest)<.0001);
  });

  test(mode+' rapid input only moves the working tool and pauses come to rest',async t=>{
    const s=await shop(t,mode);
    const {L,R}=s.wokTargets,rest=L.clone();
    if(mode==='wok'){
      for(let i=0;i<s.round.queue.length;i++){
        s.round.action();for(let j=0;j<6;j++)s.frame();
      }
      assert.equal(s.round.phase,1);
      for(let j=0;j<60;j++)s.frame();
    }
    const active=mode==='wok'?L:R;
    const start=active.clone(),previous=start.clone();
    let reach=0;
    for(let i=0;i<30;i++){
      if(i%2===0){s.stage.wake();s.round.pulse();}
      s.frame();
      if(mode==='coffee')assert.equal(L.distanceTo(rest),0);
      assert.ok(active.distanceTo(previous)<.065,'tool jumped on frame '+i);
      reach=Math.max(reach,start.distanceTo(active));
      previous.copy(active);
    }
    assert.ok(reach>.15,'the working paw must follow its tool');
    const progress=s.round.progress;
    for(let i=0;i<60;i++)s.frame();
    const stationary=active.clone();
    for(let i=0;i<60;i++)s.frame();
    assert.ok(active.distanceTo(stationary)<.0001);
    assert.equal(s.round.progress,progress);
  });

  test(mode+' serves and restarts without camera, head or hand jumps',async t=>{
    const s=await shop(t,mode);
    for(let i=0;i<90;i++)s.frame();
    const hanging=s.projection();
    const {L,R}=s.wokTargets,left=L.clone(),right=R.clone();
    let last=s.head.rotation.x;
    for(let i=0;i<480;i++){
      if(i%3===0&&!s.round.done){s.stage.wake();s.round.pulse();}
      if(i===360){assert.ok(s.round.done);s.restart();}
      s.frame();
      assert.deepEqual(s.projection(),hanging);
      assert.ok(L.distanceTo(left)<.21&&R.distanceTo(right)<.21,'grip jumped on frame '+i);
      left.copy(L);right.copy(R);
      assert.ok(Math.abs(s.head.rotation.x-last)<.015,'pitch changed too fast on frame '+i);
      assert.equal(s.head.rotation.z,0);
      last=s.head.rotation.x;
    }
  });
}
