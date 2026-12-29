const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const src=file=>fs.readFileSync(path.join(__dirname,'..','src',file),'utf8');

function setup(width=1440,height=900) {
  const area={x:-width,y:-40,width,height},cursor={x:100,y:0};
  const screen={getDisplayMatching:()=>({workArea:area}),getCursorScreenPoint:()=>cursor};
  class Base {
    constructor(){this.pet={win:{getBounds:()=>({x:-200,y:150,width:200,height:150})}}}
    poll(){this.polled=true}
    setMask(bytes){this.mask=bytes;this.ready=true}
  }
  let time=0;
  const env={module:{},performance:{now:()=>time},require:name=>{
    if(name==='electron')return {screen};
    if(name==='./fishing-window')return {FishingWindow:Base};
    throw Error(name);
  }};
  vm.runInNewContext(src('main/ride-window.js'),env);
  const scene=new env.module.exports.RideWindow();
  let rect=scene.initialBounds();
  scene.win={getBounds:()=>rect,setBounds:r=>{rect=r},setPosition:(x,y)=>{rect={...rect,x,y}}};
  function tick(t,held=false){time=t;return Array.from(scene.cruise(Uint8Array.of(1,2,3),held))}
  return {scene,cursor,tick,area,bounds:()=>({...rect})};
}

test('Win7 骑行入口绑定可信窗口，切换赛道仅使用两条专用消息',()=>{
  const main=src('main/main.js'),preload=src('preload/preload.js');
  assert.match(main,/\['ride',.*'ride\/index.html'\]/);
  assert.match(main,/scene\?\.mode!=='ride'/);
  for(const c of ['ride:cruise','ride:layout']){
    assert.ok(main.includes("ipcMain.handle('"+c+"',")&&preload.includes("ipcRenderer.invoke('"+c+"',"));
  }
});

test('Win7 兜风在左侧屏幕边缘折返，悬停和拖动期间停车',()=>{
  const {scene,cursor,tick,bounds}=setup();
  assert.deepEqual(bounds(),{x:-244,y:74,width:244,height:226});
  assert.deepEqual(tick(500),[-1,0,false]);
  assert.deepEqual(tick(1100),[-1,-5,false]);
  Object.assign(cursor,{x:-60,y:110});
  assert.deepEqual(tick(1300),[-1,0,true]);
  cursor.x=400;
  assert.deepEqual(tick(1450),[-1,0,false]);
  scene.drag={x:5,y:2};
  assert.deepEqual(tick(2100),[-1,0,false]);
  scene.drag=null;
  assert.deepEqual(tick(2700,true),[-1,0,true]);
  assert.ok(tick(3350)[1]<0);
});

test('Win7 赛道适合小屏，延迟兜风帧不覆盖遮罩，回到原位',()=>{
  for(const [w,h] of [[640,420],[1366,680],[1920,1080]]){
    const {scene,tick,bounds,area}=setup(w,h);
    assert.throws(()=>scene.layout(true));
    tick(100);
    const home=bounds();
    assert.throws(()=>scene.layout('yes'));
    scene.layout(true);
    const r=bounds();
    assert.ok(r.width<=w&&r.height<=h&&r.x>=area.x&&r.y>=area.y);
    assert.equal(9*r.width,16*r.height);
    tick(900);
    assert.ok(scene.mask.every(b=>b===255)&&scene.polled);
    assert.deepEqual(bounds(),r);
    scene.layout(false);
    assert.deepEqual(bounds(),home);
    assert.ok(scene.mask.every(b=>!b));
  }
});
