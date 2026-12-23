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
  assert.equal(f.base,initial);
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

test('Two snowballs are enough on either the small local field or a desktop ledge',async()=>{
  const {SnowField,HOLD_MS}=await snow();
  for(const width of [124,340,1920]) {
    const f=new SnowField();
    f.setWindows([],width,261);
    f.rows[0].depth.fill(7);
    f.pointer(5,257,0);f.pointer(27,257,33);
    const first=f.ball;
    f.press(80);f.release(120);
    f.pointer(73,257,610);f.pointer(100,257,680);
    const second=f.ball;
    assert.equal(f.base,first);
    assert.notEqual(first,second);
    f.press(750);
    f.pointer(first.x,first.y-19,750+HOLD_MS+1);
    assert.ok(f.preview());
    f.release(1280);
    assert.equal(f.ball,null);
    assert.equal(f.base,null);
    assert.equal(f.snowmen.length,1);
    assert.equal(f.snowmen[0].x,first.x);
    assert.ok(f.snowmen[0].r>f.snowmen[0].head);
    f.clearPlay();
    assert.equal(f.snowmen.length,0);
  }
});

test('Either ball can be picked up, cancelling preserves both and a lost ledge drops the snowman',async()=>{
  const {SnowField}=await snow();
  const f=new SnowField();
  f.setWindows([[16,180,340,250]],400,420);
  f.rows[1].depth.fill(6);
  f.pointer(45,178,0);f.pointer(87,178,50);
  f.pointer(226,178,600);f.pointer(274,178,640);
  const right=f.ball,left=f.base;
  f.pointer(left.x,left.y,700);
  assert.equal(f.ball,left);
  f.press(710);f.pointer(right.x,right.y-23,1100);f.release(1130,true);
  assert.equal(f.snowmen.length,0);
  assert.equal(f.ball.phase,'ready');
  assert.equal(f.base,right);
  assert.equal(f.press(1160),false,'a cancelled grab cannot restart away from either ball');
  f.press(1200,left.x,left.y);f.pointer(right.x,right.y-23,1620);f.release(1650);
  const m=f.snowmen[0];
  assert.equal(m.top,180);
  f.setWindows([],400,420);
  assert.equal(m.top,420);
  for(let j=0;j<60;j++)f.update(.02,1650+20*j,400,450);
  assert.equal(m.y,420);
  assert.equal(m.vy,0);
});

test('Snow only accepts grabs on the visible disc and yields to typing until a new movement',async()=>{
  const {SnowField}=await snow();
  const f=new SnowField();
  f.setWindows([],640,400);
  f.ball={x:250,y:388,r:12,row:f.rows[0],phase:'ready',age:0};
  assert.equal(f.target(),null);
  f.pointer(260,398,0);
  assert.equal(f.target(),null, 'transparent corner');
  assert.equal(f.press(1,262.1,388),false, 'no margin outside the disc');
  f.pointer(250,388,10);
  assert.equal(f.target(),f.ball);
  assert.equal(f.press(12),true);
  f.typing(400);
  assert.equal(f.ball.phase,'ready');
  assert.equal(f.target(),null);
  f.pointer(250,388,1000);
  assert.equal(f.press(1120,250,388),false);
  assert.equal(f.target(),null);
  assert.equal(f.press(1700),false);
  f.pointer(250,388,1750);
  assert.equal(f.target(),null,'stationary cursor polls must not re-arm a grab');
  f.pointer(251,388,1751);
  assert.equal(f.press(1752),true);
  f.release(1780);
  f.pointer(300,250,1810);
  assert.equal(f.target(),null);
});

test('Snowman outfit is rolled once per pair, never when redrawing or moving',async()=>{
  const {SnowField}=await snow();
  const f=new SnowField({random:()=>.25});
  f.makeSnowman({x:35,top:220,r:18,head:13});
  f.makeSnowman({x:135,top:220,r:18,head:13});
  const [a,b]=f.snowmen;
  assert.notEqual(a.style,b.style);
  const initial=a.style;
  f.setWindows([],640,400);
  for(let j=0;j<120;j++)f.update(.04,j*40,640,450);
  assert.equal(a.style,initial);
});

test('mittens and bobble fit after a snap near either edge and a field resize',async()=>{
  const {SnowField}=await snow();
  for(const x of [20,320]){
    const f=new SnowField();
    f.setWindows([],340,261);
    f.base={x,y:241,r:20,row:f.rows[0]};
    f.ball={x,y:215,r:16,phase:'held',down:0,moved:410};
    const p=f.preview();
    assert.ok(p&&p.x>=p.r*1.58&&p.x<=340-p.r*1.58);
    f.release(450);
    f.setWindows([],124,82);
    const m=f.snowmen[0];
    assert.ok(m.x>=1.58*m.r&&m.x<=124-1.58*m.r&&m.r*4.45<=82);
  }
});
