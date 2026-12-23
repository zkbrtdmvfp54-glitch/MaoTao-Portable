const {test,before}=require('node:test');
const assert=require('node:assert/strict');
const {SettingsStore,localDate}=require('../src/main/settings.js');
const fs=require('node:fs');
let BubbleBoard,along,MISSES,WIDTH,ROW,ORIGIN;
before(async()=>{
  ({BubbleBoard,along,MISSES,WIDTH,ROW,ORIGIN}=await import('../src/renderer/pet/PawBubbles.js'));
});
function seeded(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
test('bubble portrait fits visible hats on change and anchors the carriage across render scales',async()=>{
  const T=require('../assets/pet/third-party/7paws/three.min.js');
  const {fitBubbleCannon}=await import('../src/renderer/pet/CannonModel.js');
  const stage={clientWidth:220,clientHeight:195};
  const camera=new T.PerspectiveCamera(29,stage.clientWidth/stage.clientHeight,.1,100);
  camera.position.z=8;
  const head=new T.Group(),face=new T.Mesh(new T.BoxGeometry(1.6,1.3,.5));
  const hat=new T.Mesh(new T.BoxGeometry(.5,1.8,.24));
  face.position.y=1.52;hat.position.y=3.03;
  head.add(face,hat);hat.visible=false;
  let calls=0;
  const motion={grow:1,place(){calls++}};
  const refit=fitBubbleCannon({THREE:T,head,camera},motion,stage,true);
  const ordinate=point=>(1-point.project(camera).y)*stage.clientHeight/2;
  const floor=()=>ordinate(new T.Vector3(0,-62*16*Math.tan(camera.fov*Math.PI/360)/stage.clientHeight,0));
  motion.place();
  const normal=camera.zoom,ground=floor();
  assert.ok(ground<stage.clientHeight-10);
  hat.visible=true;refit();motion.place();
  assert.ok(camera.zoom<normal);
  assert.ok(Math.abs(floor()-ground)<.01);
  // A tall hat bobs upward with the firing kick. At every supported
  // window scale its nearest projected corner must still fit.
  head.position.y=.17;head.rotation.z=.13;head.updateMatrixWorld(true);
  const geo=hat.geometry.attributes.position;
  for(let i=0;i<geo.count;i++){
    const y=ordinate(new T.Vector3().fromBufferAttribute(geo,i).applyMatrix4(hat.matrixWorld));
    for(const scale of [.6,1,1.6])assert.ok(y*scale>3&&y<ground);
  }
  head.position.y=head.rotation.z=0;
  hat.visible=false;refit();motion.place();
  assert.equal(camera.zoom,normal);assert.equal(calls,3);
});
test('bubble canvas follows the CSS stage instead of its high DPI drawing buffer',()=>{
  const css=fs.readFileSync(require.resolve('../src/renderer/bubbles.css'),'utf8');
  const rule=css.match(/#stage\s+canvas\s*\{([^}]+)\}/)?.[1];
  assert.match(rule,/\bwidth:\s*100%/);assert.match(rule,/\bheight:\s*100%/);
});
test('bank shots, snapped targets and travelling bubbles share one trajectory',()=>{
  const g=new BubbleBoard(seeded(21));
  assert.equal(g.trace(NaN,10),null);
  assert.equal(g.trace(0,ORIGIN.y),null);
  for(const x of [2,WIDTH-2]){
    const p=g.trace(x,304);
    assert.ok(p.line.length>=4);
    assert.equal(p.line[1].x,x<10?15:285);
    assert.deepEqual(along(p,0),ORIGIN);
    assert.deepEqual(along(p,p.total),g.pos(p.cell));
    const contact=p.line.at(-2);
    assert.ok(g.neighbors(p.cell).some(n=>{
      const pt=g.pos(n);
      return g.grid.has(n)&&Math.abs(Math.hypot(pt.x-contact.x,pt.y-contact.y)-30)<.001;
    }));
  }
});
test('a three-colour match detaches only the unsupported island and awards a combo',()=>{
  const g=new BubbleBoard();
  g.grid=new Map([[1,3],[2,3],[12,1],[22,0],[6,0],[7,0]]);
  g.current=3;
  const removed=g.land({cell:0,color:3});
  assert.equal(removed.popped.length,3);assert.equal(removed.fallen.length,2);
  assert.deepEqual([...g.grid.keys()],[6,7]);
  assert.equal(g.combo,1);assert.equal(g.cleared,5);
  assert.equal(g.current,0);assert.equal(g.next,0);
  assert.equal(g.land({cell:5,color:0}).result,'win');
  assert.equal(g.combo,2);assert.equal(g.score,130);
  assert.equal(g.trace(20,20),null);
});
test('pressure advances one staggered row on the fifth miss and ends at the waterline',()=>{
  const g=new BubbleBoard(seeded(1));
  g.grid=new Map([[1,0],[2,1],[11,2]]);
  const before=g.pos(11);
  g.current=3;g.misses=MISSES-1;
  const r=g.land({cell:12,color:3});
  assert.equal(r.pushed,true);
  assert.equal(g.pos(21).x,before.x);
  assert.ok(Math.abs(g.pos(21).y-before.y-ROW)<1e-7);
  assert.equal(g.grid.get(21),2);assert.equal(g.misses,0);
  g.current=2;
  assert.equal(g.land({cell:110,color:2}).result,'out');
  assert.equal(g.land({cell:111,color:2}),null);
});
test('random boards are playable without overlaps, invalid neighbours or exhausted colours',()=>{
  let count=0;
  for(let seed=1;seed<=120;seed++){
    const random=seeded(seed),g=new BubbleBoard(random);
    for(let i=0;i<80&&!g.result;i++){
      if(random()>.54)g.swap();
      assert.ok([...g.grid.values()].includes(g.current));
      const plan=g.trace(random()*WIDTH,random()*ORIGIN.y);
      assert.ok(plan&&Number.isFinite(plan.total),seed);
      assert.ok(!g.grid.has(plan.cell));
      const p=g.pos(plan.cell);
      assert.ok(p.x>=15&&p.x<=285);
      assert.ok(plan.cell<10||g.neighbors(plan.cell).some(n=>g.grid.has(n)));
      assert.ok(g.land(plan));count++;
      for(const id of g.grid.keys()){
        const near=g.neighbors(id);
        assert.ok(near.every(n=>g.neighbors(n).includes(id)));
      }
    }
  }
  assert.ok(count>1200);
});
test('the first completed game pays 200 once, even across restarts and failed writes',t=>{
  function storeAt(data){
    const read=t.mock.method(fs,'readFileSync',()=>JSON.stringify(data));
    const s=new SettingsStore('mock');
    read.mock.restore();clearTimeout(s.pending);
    s.schedule=()=>{};s.flush=()=>true;return s;
  }
  const s=storeAt({wardrobe:{fish:7,bubbleDay:'2024-01-01'}});
  assert.deepEqual(s.bubbleRound('status'),{award:0,claimed:false,fish:7});
  for(const [action,n] of [['cancel',8],['out',0],['win',-1],['win',1.5],['win',NaN]])assert.throws(()=>s.bubbleRound(action,n));
  s.flush=()=>false;
  assert.throws(()=>s.bubbleRound('out',8));
  assert.equal(s.wardrobe.fish,7);
  assert.equal(s.wardrobe.bubbleDay,'2024-01-01');
  s.flush=()=>true;
  assert.equal(s.bubbleRound('out',9).award,200);
  assert.equal(s.bubbleRound('win',19).award,0);
  const next=storeAt({wardrobe:s.wardrobe});
  assert.equal(next.wardrobe.bubbleDay,localDate());
  assert.deepEqual(next.bubbleRound('out',10),{award:0,claimed:true,fish:207});
  assert.equal(next.unlockOrEquip('mug:paw').fish,117);
  assert.equal(next.unlockOrEquip('mug:paw').fish,117);
  assert.equal(next.bubbleRound('status').claimed,true);
});
