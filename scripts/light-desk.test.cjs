const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const assets = require('../assets/pet/manifest.json');
const paper=import('../src/renderer/pet/PaperAssets.js');
const near=(a,b,delta=1e-4)=>assert.ok(Math.abs(a-b)<delta,a+' not near '+b);

test('every layer is inside an alpha WebP and has room for transparent edges', async()=>{
  const {sheets}=await paper;
  for(const [name,sheet] of Object.entries(sheets)){
    const buffer=fs.readFileSync(path.join(__dirname,'../src/renderer/pet/paper',name+'.webp'));
    assert.equal(buffer.toString('ascii',8,16),'WEBPVP8X',name);
    assert.ok(buffer[20]&16,name+' needs transparency');
    const w=buffer.readUIntLE(24,3)+1,h=buffer.readUIntLE(27,3)+1;
    const tiles=Object.entries(sheet).filter(([,region])=>Array.isArray(region));
    assert.ok(tiles.length);
    for(const [part,tile] of tiles){
      const [x,y,width,height,u,v]=tile;
      assert.equal(tile.length,6);
      assert.ok(x>=0&&y>=0&&width>6&&height>6&&u>0&&v>0&&x+width<=w&&y+height<=h,name+': '+part);
    }
  }
});

test('all 15 built-in coats retain both lengths and fully articulated poses', async()=>{
  const {sheets,catSet}=await paper;
  const coats=Object.keys(sheets).filter(id=>id.endsWith('-short')).map(id=>id.slice(0,-6));
  assert.equal(coats.length,15);
  for (const coat of coats)for(const furLength of ['short','long']){
    const key=catSet({coat,furLength});
    assert.equal(key,coat+'-'+furLength);
    const set=sheets[key];
    for (const part of ['face','cap','torso','tail','rest','raised','hold'])assert.ok(set[part],key+' '+part);
    assert.ok(set.raised[5]+set.raised[3]/4<set.rest[5]+set.rest[3]/4-10);
    assert.ok(set.hold[2]>set.rest[2]*1.35);
  }
  assert.equal(catSet({coat:'maotao'}),'maotao-long');
  assert.equal(catSet({coat:'custom'}),null);
  assert.ok(sheets['maotao-long'].tail[3]>sheets['maotao-short'].tail[3]);
  assert.ok(sheets.headwear.xmas&&sheets.details['wing-starry']&&sheets.details['face-lavender']);
});

test('screen points invert the desktop camera, including the projected eyes',async()=>{
  const {paperCamera,paperPoint}=await paper;
  let dx=0,dy=0,sx=1,sy=1;
  paperCamera({translate(x,y){dx+=sx*x;dy+=sy*y},scale(x,y){sx*=x;sy*=y}});
  for(const [x,y] of [[0,0],[210,156],[295,253],[420,340]]){
    const pt=paperPoint(x,y);near(pt.x*sx+dx,x);near(pt.y*sy+dy,y);
  }
  assert.deepEqual(paperPoint(210,156),{x:210,y:101});
});

test('desk layout projects the 3D key positions and reflects both handedness and view',async()=>{
  const {sheets,paperPoint}=await paper;
  const {KeyboardRenderer}=await import('../src/renderer/interaction/KeyboardRenderer.js');
  const kb=new KeyboardRenderer(structuredClone(assets.layers.keyboard));
  for(const numpad of [false,true]){
    const src=sheets[numpad?'desk-104':'desk-65'];
    for(const leftMouse of [false,true]){
      kb.setDesk({numpad,leftMouse},true);
      kb.setMode('cat');
      const [l,t,w,h]=kb.paper.box;
      const q=kb.resolveKey('KeyQ');
      assert.ok(q.cx>kb.resolveKey('KeyP').cx);
      if(!numpad&&!leftMouse){
        const raw=paperPoint(...src.keys.KeyQ);
        near(q.cx,raw.x);near(q.cy,raw.y);
      }
      if(numpad)for(const id of ['NumpadDecimal','NumpadEnter','ArrowLeft','F12'])
        assert.equal(kb.resolveKey(id).id,id);
      for(const k of kb.keys){
        assert.ok(k.cx>l&&k.cx<l+w&&k.cy>t&&k.cy<t+h,k.id);
      }
      kb.setMode('mirror');
      const m=kb.resolveKey('KeyQ');near(q.cx+m.cx,l*2+w);near(q.cy,m.cy);
    }
  }
});

test('paper keyboard paws rise briefly during typing, then return to the original seated position',async()=>{
  const {KeyboardRenderer}=await import('../src/renderer/interaction/KeyboardRenderer.js');
  const {PetStateMachine}=await import('../src/renderer/pet/PetStateMachine.js');
  const {Effects}=await import('../src/renderer/pet/Effects.js');
  const kb=new KeyboardRenderer(structuredClone(assets.layers.keyboard));
  const state=new PetStateMachine(structuredClone(assets),kb,{configure(){},playKeyClick(){}},new Effects(),()=>{});
  state.setModel(null);
  state.configure({keyboard:true,view:'cat',gamepadMode:'keyboard',sleepMinutes:5});
  state.key(kb.resolveKey('KeyA'),'A');
  const t=state.keyTimestamps.at(-1);
  for(let i=1;i<105;i++){
    state.update(1/60,t+i*1000/60);
    if(i===31)for(const paw of [state.leftPaw,state.rightPaw])assert.ok(paw.hover&&paw.y<220);
  }
  for(const paw of [state.leftPaw,state.rightPaw]){
    assert.equal(paw.hover,null);near(paw.x,paw.restX,.05);near(paw.y,paw.restY,.05);
  }
});

test('controller contact targets are inside each matching controller shell',async()=>{
  const {sheets,resolution}=await paper;
  const {targets,...styles}=sheets.controller;
  assert.equal(Object.keys(styles).length,6);
  assert.ok(targets.sticks[0][0]>210&&targets.sticks[1][0]<210);
  for(const [,,w,h,l,t] of Object.values(styles))
   for(const [x,y] of [...targets.buttons,...targets.directions,...targets.sticks,targets.left])
     assert.ok(x>=l&&x<l+w/resolution&&y>=t&&y<t+h/resolution);
});
