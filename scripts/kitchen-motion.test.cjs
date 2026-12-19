const test=require('node:test');
const assert=require('node:assert/strict');
const THREE=require('../assets/pet/third-party/7paws/three.min.js');
const menus={wok:require('../src/wok/wok-recipes.json'),coffee:require('../src/renderer/kitchen/coffee.json')};

// Use the production meshes, camera and animation code. Supply a neutral cat
// pose each frame so the measurements isolate the shop's contribution.
async function shop(t,mode){
  const cat=new THREE.Group(),head=new THREE.Group(),torso=new THREE.Group();
  const home=new THREE.Group(),tail=new THREE.Mesh(new THREE.SphereGeometry(.135,12,9));
  home.add(cat);
  cat.add(head,torso,tail);
  head.position.y=2.1;
  head.add(new THREE.Mesh(new THREE.SphereGeometry(.32,12,9)));
  tail.position.set(1.04,2.15,.02);
  const paw=()=>({pos:new THREE.Vector3(),foot:new THREE.Group()});
  const wokTargets={};
  const S={rate:0,anger:0},events=[];
  const context={cat,head,torso,tail,S,wokTargets,paws:{L:paw(),R:paw()},
    wake:()=>events.push('wake'),noteTyping:()=>S.rate++};
  let render,bridge,view,stage,seat;
  const quiet={matches:false};
  const noop=()=>{};
  const canvas={getContext:()=>({fillText:noop,fillRect:noop,createRadialGradient:()=>({addColorStop:noop})})};
  const globals={
    matchMedia:()=>quiet,
    document:{createElement:()=>canvas,addEventListener:noop,removeEventListener:noop},
    window:{THREE,createCat(host,options){
      assert.equal(options.counterMode,mode);
      render=options.renderDiorama;
      return {setOptions:noop,setPowerSaveMode:noop,notifyActivity:noop,slowBlink:noop,destroy:noop,
        petHappy:()=>events.push('happy'),anger:()=>events.push('angry'),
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
    seat=cat.parent;
  }};
  function frame(dt=1/30){
    ms+=dt*1000;
    head.rotation.set(0,0,0);
    wokTargets.beforePaws(dt);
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
  const pick=node=>{
    const p=node.position.clone().applyMatrix4(seat.matrixWorld).project(view);
    const part=stage.pickCat(p.x,p.y);
    assert.equal(cat.parent,home);
    return part;
  };
  return {frame,stage,head,wokTargets,quiet,projection,tail,pick,S,events,torso,
    get round(){return round;},restart(){round=order();}};
}

for(const mode of ['wok','coffee']){
  test(mode+' picks only visible cat surfaces, preserves the outfit and keeps reactions separate from orders',async t=>{
    const {frame,stage,head,tail,pick,S,events,torso,quiet,round}=await shop(t,mode);
    assert.equal(torso.children.length,0,'no automatic costume');
    assert.equal(pick(head),'head');
    assert.equal(pick(tail),'tail');
    quiet.matches=true;
    stage.turn(.52);frame();
    assert.equal(pick(head),'head');
    assert.equal(pick(tail),'tail');
    const shield=new THREE.Mesh(new THREE.BoxGeometry(.6,.6,.12));
    shield.position.copy(tail.position);shield.position.z+=.25;
    torso.add(shield);
    assert.equal(pick(tail),null);
    shield.visible=false;
    assert.equal(pick(tail),'tail');
    const receipt=JSON.stringify(round);
    stage.keyPulse();
    assert.equal(S.rate,1);
    stage.react('tail');stage.react('head');
    assert.equal(S.rate,0);
    assert.deepEqual(events,['wake','angry','happy']);
    assert.equal(JSON.stringify(round),receipt);
  });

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

for(const mode of ['wok','coffee']){
  test(mode+' one key moves the working paw on the very next frame',async t=>{
    const s=await shop(t,mode);
    for(let i=0;i<80;i++)s.frame();
    const hand=mode==='coffee'?s.wokTargets.R:s.wokTargets.L;
    const initial=hand.clone(),fixture=s.projection();
    s.stage.wake();s.round.pulse();s.frame(1/60);
    assert.ok(hand.distanceTo(initial)>.013,'first input was delayed by a frame');
    assert.deepEqual(fixture,s.projection());
    const before=s.round.beats;
    for(let i=0;i<4;i++)s.round.pulse();
    assert.equal(s.round.beats,before+4,'same-frame key events must not be discarded');
    if(mode==='coffee')assert.equal(s.round.progress,5/19);
    else assert.ok(s.round.pendingDrops<=2);
  });
}
test('all serving meshes can be previewed and released without leaking the previous dish',async t=>{
  await shop(t,'coffee');
  const {serving}=await import('../src/renderer/kitchen/product.js');
  const {disposeTree}=await import('../src/renderer/fishing/shapes.js');
  const scene=new THREE.Scene(),mat=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
  for(const [mode,{recipes}] of Object.entries(menus)){
    for(const recipe of recipes){
      const item=serving(scene,mat,recipe,mode);
      const box=new THREE.Box3().setFromObject(item,true);
      assert.ok(!box.isEmpty()&&box.min.y>-.12&&box.max.y<1.1&&box.max.x<1.01,recipe.id);
      item.traverse(n=>{
        if(!n.geometry)return;
        const {position,color}=n.geometry.attributes;
        assert.ok(position.count>0&&position.count===color.count,recipe.id);
        for(const attr of [position,color]){
          const data=attr.array;
          for(let j=0;j<data.length;j++)if(!Number.isFinite(data[j]))assert.fail(recipe.id+' invalid vertex');
        }
      });
      disposeTree(item);
      assert.equal(scene.children.length,0);
    }
  }
  mat.dispose();
});

test('marbling is part of each curved beef cut and repeatable between wok and album',async t=>{
  await shop(t,'wok');
  const {meat}=await import('../src/renderer/kitchen/meat.js');
  const {Shapes,randomSequence}=await import('../src/renderer/fishing/shapes.js');
  function cut(seed){
    const s=new Shapes();
    meat(s,'beef',0,0,0,0,randomSequence(seed));
    return s;
  }
  const first=cut(737);
  assert.deepEqual(first.vertices,cut(737).vertices);
  assert.notDeepEqual(first.vertices,cut(738).vertices);
  const ivory=[],lean=[];
  for(let k=0;k<first.colors.length;k+=3){
    const [red,green,blue]=first.colors.slice(k,k+3);
    if(red>.9&&green>.79&&blue>.67)ivory.push(first.vertices.slice(k,k+3));
    if(red>green*3&&red>blue*3)lean.push(first.vertices.slice(k,k+3));
  }
  assert.ok(lean.length>100&&ivory.length>100);
  for(const [axis,min] of [[0,.20],[1,.019],[2,.12]]){
    const values=ivory.map(v=>v[axis]);
    assert.ok(Math.max(...values)-Math.min(...values)>min,'fat must span the surface on axis '+axis);
  }
});
