const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {fileURLToPath}=require('node:url');
const THREE=require('../assets/pet/third-party/7paws/three.min.js');
const root=path.resolve(__dirname,'../src/renderer/piano');
let RhythmRound,Transport,chartFor,parseMidi,scores,grand,pianoWidthRatio,pickLane;
test.before(async()=>{
  global.window={THREE};
  global.matchMedia=()=>({matches:false});
  ({RhythmRound,Transport,chartFor}=await import('../src/renderer/piano/rhythm.js'));
  ({parseMidi}=await import('../src/renderer/piano/midi.js'));
  ({scores}=await import('../src/renderer/piano/scores.js'));
  ({grand}=await import('../src/renderer/piano/grand.js'));
  ({pianoWidthRatio,pickLane}=await import('../src/renderer/piano/track.js'));
});
const fixture={melody:[{time:0,midi:60},{time:.27,midi:60},{time:.8,midi:64},{time:1.33,midi:67}]};
function smf(...tracks){
  const data=[77,84,104,100,0,0,0,6,0,tracks.length>1?1:0,0,tracks.length,0,96];
  for(const track of tracks){
    const length=track.length+4;
    data.push(77,84,114,107,0,0,0,length,...track,0,255,47,0);
  }
  return new Uint8Array(data).buffer;
}
test('MIDI timing uses the actual tempo map, running status and channel, excluding drums',()=>{
  const map=[0,255,81,3,7,161,32,96,255,81,3,15,66,64];
  const keys=[0,144,60,100,96,60,0,0,64,120,96,128,64,0];
  const drums=[0,153,54,115,3,54,0];
  const song=parseMidi(smf(map,keys,drums),'id','sample');
  assert.deepEqual(song.events.map(x=>[x.time,x.duration,x.midi]),[[0,.5,60],[.5,1,64]]);
  assert.equal(song.melody.length,2);
  assert.deepEqual(parseMidi(smf(keys)).events.map(x=>x.time),[0,.5]);
});
test('local MIDI loader rejects corrupt, empty, oversized and unsupported data before adding anything',()=>{
  const one=smf([0,144,60,100]);
  for(const input of [new ArrayBuffer(0),one.slice(0,-1),new ArrayBuffer(2100000),smf([0,153,53,100]),
    smf([0,60,100]),smf([0,255,81,3,0,0,0]),smf([0,144,64,255]),smf([255,255,255,255,0,144,65,90])]){
    assert.throws(()=>parseMidi(input));
  }
  const broken=new Uint8Array(one);
  broken[9]=2;
  assert.throws(()=>parseMidi(broken.buffer));
});
test('a dedicated melody track keeps a bass pickup from consuming the first cue',()=>{
  const bass=[0,144,43,70,96,128,43,0];
  const solo=[3,144,69,90,90,128,69,0];
  const data=smf(bass,solo);
  assert.deepEqual(parseMidi(data).melody.map(e=>e.midi),[43]);
  const song=parseMidi(data,'duet','Duet','Piano',1);
  assert.deepEqual(song.melody.map(e=>e.midi),[69]);
  assert.deepEqual(song.events.map(e=>e.lead),[false,true]);
});
test('all bundled piano pieces have complete, ordered, playable charts in every layout',async t=>{
  const files=fs.readdirSync(path.join(root,'scores')).filter(name=>name.endsWith('.mid'));
  const bank=fs.readdirSync(path.join(root,'samples')).filter(name=>name.endsWith('.mp3'));
  assert.equal(bank.length,14);
  // Load through the catalogue to check paths, credits and melody selection.
  t.mock.method(globalThis,'fetch',async url=>new Response(fs.readFileSync(fileURLToPath(url))));
  const {loadLibrary}=await import('../src/renderer/piano/library.js');
  const all=await loadLibrary();
  assert.equal(all.length,13);
  assert.deepEqual(all.map(s=>s.id).sort(),[...scores.map(s=>s.id),...files.map(f=>f.slice(0,-4))].sort());
  for(const [id,title,artist,opening] of [
    ['sheng-dan-jie','圣诞结','陈奕迅',[76,76,76,76,76,76,76,79,72,74]],
    ['jue-bie-shu','诀别书','邓垚',[62,69,67,69,60,67,65,67]]
  ]){
    const song=all.find(s=>s.id===id);
    assert.equal(song.title,title);
    assert.ok(song.credit.includes(artist));
    assert.deepEqual(song.melody.slice(0,opening.length).map(e=>e.midi),opening);
    assert.ok(song.length>210&&song.length<300&&song.melody.length>350);
    assert.ok(song.events.length>song.melody.length*2);
  }
  for(const score of all){
    assert.ok(score.length>10&&score.melody.length>10,score.title);
    assert.ok(score.events.every((e,i)=>e.midi>=21&&e.midi<=108&&e.duration>0&&
      e.velocity>0&&(!i||score.events[i-1].time<=e.time)),score.id);
    assert.deepEqual(score.events.filter(e=>e.lead),score.melody);
    for(const n of [2,4,6]){
      const round=new RhythmRound(score,n);
      for(const [i,item] of round.chart.entries()){
        assert.ok(item.lane>=0&&item.lane<n);
        assert.equal(round.hit(item.lane,item.time)?.grade,'perfect');
        assert.equal(round.combo,i+1);
      }
      assert.ok(round.done);
      assert.deepEqual([round.points,round.grade,round.miss],[100000,'S',0]);
      assert.ok(round.chart.at(-1).time<score.length);
    }
  }
});
test('same melody stays deterministic and repeated fast notes alternate fingers',()=>{
  const a=chartFor(fixture,4);
  assert.deepEqual(a,chartFor(fixture,4));
  assert.notEqual(a[0].lane,a[1].lane);
  assert.ok(fixture.melody.every(n=>!('lane' in n)));
  assert.throws(()=>chartFor(fixture,5));
});
test('judgement windows stay in wall-clock milliseconds at slow and fast tempos',()=>{
  for(const speed of [.8,1,1.2]){
    const r=new RhythmRound(fixture,4,speed);
    assert.equal(r.hit(r.chart[0].lane,.071*speed).grade,'perfect');
    assert.equal(r.hit(r.chart[1].lane,.27+.087*speed).grade,'good');
    assert.equal(r.medianOffset,79);
    assert.equal(r.expire(.8+.166*speed),1);assert.equal(r.combo,0);
    assert.equal(r.expire(Infinity),1);
    assert.deepEqual([r.miss,r.bestCombo,r.points],[2,2,41000]);
    assert.equal(r.expire(Infinity),0);
  }
});
test('repeated taps never re-award a note and spamming empty lanes breaks the combo',()=>{
  const r=new RhythmRound(fixture,4);
  assert.equal(r.hit(1,-.3),null);assert.equal(r.strays,0);
  r.hit(0,0);assert.equal(r.points,25000);
  assert.equal(r.hit(0,.02),null);
  assert.deepEqual([r.combo,r.strays,r.perfect,r.points],[0,1,1,20000]);
  assert.equal(r.hit(2,.055),null);assert.equal(r.chart[1].grade,'');
});
test('performance time survives slow practice, pauses, seek and a fresh start',()=>{
  const clock=new Transport(.8);
  clock.start(400,-2.4);
  assert.ok(Math.abs(clock.at(3400))<1e-6);
  clock.pause(4400);assert.ok(Math.abs(clock.at(7500)-.8)<1e-6);
  clock.start(9900);assert.ok(Math.abs(clock.at(11900)-2.4)<1e-6);
  clock.seek(0);assert.equal(clock.running,false);assert.equal(clock.at(13000),0);
});
test('orthographic front cabinet and runway share their two edge positions after resize',()=>{
  const parent=new THREE.Group(),material=new THREE.MeshBasicMaterial();
  const instrument=grand(parent,material);
  for(const staff of [false,true,false])for(const width of [6.21,8.44,10.02]){
    const expected=width*(staff?446:262)/480;
    const scale=instrument.frame(true,width*pianoWidthRatio(staff),staff);
    instrument.update(0);
    parent.updateMatrixWorld(true);
    const box=new THREE.Box3();
    parent.traverseVisible(node=>{
      if(!node.isMesh||node.isInstancedMesh)return;
      node.geometry.computeBoundingBox();
      box.union(node.geometry.boundingBox.clone().applyMatrix4(node.matrixWorld));
    });
    assert.ok(Math.abs(box.max.x-expected/2)<.001);
    assert.ok(Math.abs(box.min.x+expected/2)<.001);
    for(const count of [2,4,6]){
      const positions=Array.from({length:count},(_,i)=>instrument.strike(64,521,(i+.5)/count).x*scale);
      assert.ok(positions.every((x,i)=>Math.abs(x)<=1.41&&(i===0||x>positions[i-1])));
      assert.ok(Math.abs(positions[0]+positions.at(-1))<.001);
    }
  }
  assert.equal(instrument.frame(false,0,false),1);
  assert.equal(instrument.strike(60,600).midi,60);
  parent.traverse(node=>node.geometry?.dispose());material.dispose();
});
test('pointer hits widen with the perspective rail for every lane count',()=>{
  for(const n of [2,4,6]){
    for(const t of [0,.27,.5,.83,1]){
      const y=(23+175*t)/224,margin=115-84*t;
      assert.equal(pickLane((margin-6.1)/480,y,n,false),-1);
      assert.equal(pickLane((486.1-margin)/480,y,n,false),-1);
      assert.equal(pickLane((margin-5.9)/480,y,n,false),0);
      assert.equal(pickLane((485.9-margin)/480,y,n,false),n-1);
      for(let i=0;i<n;i++){
        const x=(margin+(480-2*margin)*(i+.5)/n)/480;
        assert.equal(pickLane(x,y,n,false),i);
      }
    }
    assert.equal(pickLane(.09,.13,n,false),-1);
    assert.equal(pickLane(.09,.88,n,false),0);
  }
  assert.equal(pickLane(.68,.34,2,true),0);
  assert.equal(pickLane(.65,.68,2,true),1);
  assert.equal(pickLane(.013,.5,2,true),-1);
});
