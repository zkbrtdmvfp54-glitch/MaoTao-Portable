const test = require('node:test');
const assert = require('node:assert/strict');
const snow = () => import('../src/renderer/snow-field.js');

test('Local snow uses the legacy area, ignores UI padding and stays centered on the pet', async () => {
  const {localSnowRect}=await import('../src/renderer/snow-profile.js');
  const prefs={snowEnabled:true,snowMode:'local'};
  const visible={left:158,right:302};
  assert.deepEqual(localSnowRect(prefs,visible),{left:168,right:292,top:20,bottom:282});
  for (const scale of [.5,1,1.5,2]) {
    const rect=localSnowRect({...prefs,keyboard:true,numpad:true,scale},visible);
    assert.equal(rect.right-rect.left,340);
    assert.equal(rect.bottom-rect.top,294);
    assert.equal((rect.left+rect.right)/2,230);
  }
  assert.equal(localSnowRect({...prefs,snowMode:'screen'}),null);
  assert.equal(localSnowRect({...prefs,snowEnabled:false}),null);
});

test('Snow tapers on rounded windows, rests on the taskbar and stays uneven after settling', async () => {
  const {SnowField}=await snow();
  const field=new SnowField();
  field.setWindows([[80,100,546,330]],960,480);
  const [floor,row]=field.rows;
  assert.equal(row.left,96);
  assert.equal(row.right,530);
  assert.equal(field.hit(85,92,106,2),false);
  assert.equal(field.hit(130,92,106,2),true);
  field.update(90,90000,960,530);
  assert.ok(row.depth[0]<row.depth[5] && row.depth.at(-1)<row.depth.at(-6));
  assert.equal(floor.top,480);
  assert.ok(Math.max(...floor.depth)-Math.min(...floor.depth)>4);
  const settled=Array.from(floor.depth);
  field.setWindows([[110,128,576,358]],960,480);
  field.update(5,95000,960,530);
  assert.deepEqual(Array.from(field.rows[0].depth),settled);
  assert.equal(field.rows[1].top,128);
  assert.equal(field.hit(150,89,101,2),false);
  assert.ok(field.rows[1].depth.some(n=>n>3));
});

test('Snow clips window ledges by z-order and keeps the work-area floor', async () => {
  const {visibleLedges} = await snow();
  assert.deepEqual(visibleLedges([[120,30,240,390],[40,80,350,430],[-10,150,89,220]],400,440),
    [[0,400,440],[122,238,30],[42,118,80],[242,348,80],[2,38,150]]);
  assert.deepEqual(visibleLedges([[0,0,400,440],[10,40,380,300]],400,440), [[0,400,440]]);
});

test('Only the head and its accessories catch snow, leaving thin whiskers clear', async t => {
  const {headProfile} = await import('../src/renderer/snow-profile.js');
  const THREE = require('../assets/pet/third-party/7paws/three.min.js');
  const head = new THREE.Group(), whiskerGroup = new THREE.Group();
  const camera = new THREE.OrthographicCamera(-1,1,1,-1,.1,15);
  camera.position.z=3;
  camera.updateMatrixWorld(true);
  const mesh = (w,h) => new THREE.Mesh(new THREE.BoxGeometry(w,h,.1),new THREE.MeshBasicMaterial());
  const hat = mesh(.3,.32);
  hat.position.y=.43;
  whiskerGroup.add(mesh(1.55,.025));
  head.add(mesh(.85,.72),whiskerGroup,hat);
  head.updateMatrixWorld(true);
  const model = {
    api: { getWokContext: () => ({head,whiskerGroup,camera,THREE}) },
    canvas: {getBoundingClientRect:()=>({left:0,top:0,width:600,height:400})}
  };
  global.innerWidth = 600; global.innerHeight = 400;
  t.after(()=>{delete global.innerWidth;delete global.innerHeight});
  const roof = headProfile(model);
  assert.ok(roof.some(Number.isFinite));
  assert.ok(roof.slice(0,28).every(v=>v===null));
  assert.ok(roof.slice(-28).every(v=>v===null));
  hat.visible=false;
  const bare=headProfile(model);
  assert.ok(Math.min(...bare.filter(Number.isFinite)) > Math.min(...roof.filter(Number.isFinite)));
});

test('Snow follows the head, builds in layers, shakes and settles again', async () => {
  const {SnowField} = await snow();
  let shakes = 0;
  const field = new SnowField({shake:()=>shakes++});
  field.setHead([100,80,90,100],[null,.3,.2,.3,null]);
  assert.ok(field.hit(145,91,101,2));
  const first = field.head.depth[1];
  field.setHead([240,80,90,100],[null,.3,.2,.3,null]);
  assert.equal(field.head.depth[1], first);
  assert.equal(field.hit(145,91,101,2), false);
  for (let i=1;i<420 && !shakes;i++) field.update(.05,i*50,600,500);
  assert.equal(shakes,1);
  field.update(.05,21500,600,500);
  assert.ok(field.fragments.length);
  assert.ok(field.head.depth.every(d=>!d));
  field.update(.05,21550,600,500);
  assert.ok(field.head.depth[1]>0);
});

test('Rolling can start on another ledge without blocking title bars or consuming invisible powder', async () => {
  const {SnowField} = await snow();
  const f = new SnowField();
  f.setWindows([[80,120,390,320]],500,430);
  f.rows[1].depth.fill(4);
  f.pointer(120,125,1); f.pointer(180,125,52);
  assert.equal(f.ball,null);
  f.pointer(182,118,102); f.pointer(210,118,136);
  assert.equal(f.ball.row,f.rows[1]);
  const initial=f.ball;
  f.rows[0].depth.fill(.01);
  f.pointer(120,426,215); f.pointer(143,426,259);
  assert.equal(f.ball,initial);
  assert.ok(f.rows[0].depth[25]>.009);
  f.rows[0].depth.fill(6);
  f.pointer(225,426,302);
  assert.equal(f.ball.row,f.rows[0]);
  assert.ok(f.ball.y+f.ball.r<=430);
  assert.ok(f.fragments.length>0);
});

test('Rolling consumes powder, short press cancels, long press throws and bursts', async () => {
  const {SnowField} = await snow();
  const f = new SnowField();
  f.setWindows([[40,130,480,300]],520,420);
  f.rows[1].depth.fill(6);
  f.pointer(100,128,0); f.pointer(136,126,80);
  assert.ok(f.ball.r>6);
  const radius=f.ball.r;
  f.pointer(105,128,140); f.pointer(190,128,190);
  assert.ok(f.ball.r>radius);
  assert.ok(f.rows[1].depth[16]<1);
  f.press(240); f.release(320);
  assert.equal(f.ball.phase,'ready');
  f.press(400); f.pointer(220,78,840); f.release(900);
  assert.equal(f.ball.phase,'flying');
  assert.ok(f.ball.vx>0 && f.ball.vy<0);
  for(let i=1;i<180 && f.ball;i++) f.update(.03,900+i*30,520,480);
  assert.equal(f.ball,null);
  assert.ok(f.fragments.length>0);
  f.setWindows([],520,420);
  assert.equal(f.rows.length,1);
});
