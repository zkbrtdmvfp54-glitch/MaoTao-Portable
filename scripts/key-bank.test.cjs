const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const bank = import('../src/renderer/audio/key-bank.js');
const raw = fs.readFileSync(path.join(__dirname,'../assets/pet/audio/keyboard-v1.wav'));
const bytes = raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length);
function makeAudio(){
  const nodes = [];
  const ctx = {
    nodes, state:'running', currentTime:1, sampleRate:48000,
    createBuffer(channels, length, sampleRate) {
      const pcm = new Float32Array(length);
      return { channels,length,sampleRate,getChannelData() { return pcm; } };
    },
    createGain(){return { gain:{ setTargetAtTime(){} },connect(){},disconnect(){} };},
    createBufferSource(){
      const node = { playbackRate:{},connect(){},disconnect(){},
        start(at,offset){this.offset=offset;this.startTime=at;},
        stop(at){this.end=at;} };
      nodes.push(node);
      return node;
    }
  };
  return ctx;
}

test('the shipped 14 voices have 49 distinct, responsive, guarded mono samples',async()=>{
  const { KEY_SWITCH_PROFILES: profiles, SAMPLE_RATE: sr, readKeyBank } = await bank;
  const buffer=readKeyBank(bytes,makeAudio());
  assert.equal(buffer.channels,1);
  assert.equal(buffer.sampleRate,sr);
  const samples=buffer.getChannelData(0), hashes=new Set(),levels={},edges={};
  let cursor=0;
  for(const [id,p] of Object.entries(profiles)){
    assert.equal(p.offset,cursor);
    levels[id]=edges[id]=0;
    for(let i=0;i<p.count;i++){
      const x=samples.subarray(cursor,cursor+p.length);
      const h=createHash('sha256').update(x).digest('hex');
      assert.ok(!hashes.has(h),id+' has a repeated take');
      hashes.add(h);
      const onset=x.findIndex(v=>Math.abs(v)>.004);
      assert.ok(onset>=0 && onset<sr*.017,id+' has a slow attack');
      assert.ok(x.every(v=>Math.abs(v)<.54));
      assert.ok(x.slice(-.003*sr).every(v=>v===0),id+' leaks into the next key');
      const energy=x.reduce((s,v)=>s+v*v,0);
      const highs=x.reduce((s,v,j)=>s+(v-(x[j-1]||0))**2,0);
      levels[id]+=Math.sqrt(energy/(sr*.12))/p.count;
      edges[id]+=Math.sqrt(highs/energy)/p.count;
      cursor+=p.length;
    }
  }
  assert.equal(cursor,samples.length);
  assert.equal(hashes.size,49);
  assert.ok(levels.silentRed < levels.red*.45);
  assert.ok(edges.silentRed < edges.red && edges.red < edges.brown && edges.brown < edges.blue);
  assert.ok(edges.musicbox>edges.piano*2);
  assert.ok(edges.typewriter>edges.paw*3);
  assert.ok(edges.silver>edges.red*1.8);
});

test('wrong headers, sample rates and truncated banks are rejected', async()=>{
  const {readKeyBank}=await bank;
  const ctx=makeAudio();
  for(const pos of [0,4,8,12,16,20,22,24,28,32,34,36,40]){
    const copy=bytes.slice(0);
    new Uint8Array(copy)[pos]^=1;
    assert.throws(()=>readKeyBank(copy,ctx),/不匹配/);
  }
  assert.throws(()=>readKeyBank(bytes.slice(0,-2),ctx),/不匹配/);
});

test('cycle independent attacks, select a dedicated spacebar and map melodic rows to notes',async()=>{
  const {keySlot,KEY_SWITCH_PROFILES:p,SAMPLE_RATE:sr}=await bank;
  for(const profile of Object.values(p).filter(k=>k.count===4)){
    const offsets=[0,1,2,3].map(n=>keySlot(profile,0,2,false,n,0).offset);
    assert.equal(new Set(offsets).size,3);
    assert.equal(offsets[0],offsets[3]);
    assert.equal(keySlot(profile,0,2,true,0,0).offset,(profile.offset+profile.length*3)/sr);
  }
  for(const pr of [p.piano,p.musicbox]){
    const pitches=new Set();
    for(const x of [-1,-.48,0,.48,1]){
      const a=keySlot(pr,x,2,false,0,0);
      const b=keySlot(pr,x,2,false,0,.25);
      assert.equal(b.rate,a.rate*1.25);
      pitches.add(a.offset+' '+a.rate);
    }
    assert.equal(pitches.size,5);
  }
});

const prefs = {sound:true,keySound:true,volume:.6,keySwitch:'blue'};
async function manager(){
  const {SoundManager}=await import('../src/renderer/audio/SoundManager.js');
  const sm=new SoundManager({preloadHandover:false});
  sm.ctx=makeAudio();
  sm.output=sm.ctx.createGain();
  sm.keyBytes=bytes;
  sm.configure(prefs);
  return sm;
}
test('preview bypasses repeat throttling, uses live pitch and retires previous tails once',async()=>{
  const sm=await manager(),ctx=sm.ctx;
  assert.ok(sm.playKeyClick());
  assert.equal(sm.playKeyClick(),false);
  assert.ok(sm.playKeyClick(0,2,false,true));
  assert.equal(sm.activeVoices,1);
  assert.ok(ctx.nodes[0].end<=1.010);
  ctx.nodes[0].onended();
  assert.equal(sm.activeVoices,1);
  sm.configure({...prefs,keyPitch:1,keySwitch:'silver'});
  assert.equal(sm.activeVoices,0);
  sm.playKeyClick(0,2,true);
  assert.equal(ctx.nodes[2].playbackRate.value,1.25);
  assert.ok(Math.abs(ctx.nodes[2].end-1.08)<1e-8);
  sm.configure({...prefs,keySwitch:'meowKey'});
  for(let i=0;i<6;i++){
    sm.lastKey=-Infinity;
    sm.playKeyClick();
    assert.equal(sm.activeVoices,1);
  }
  sm.configure({...prefs,sound:false});
  assert.equal(sm.activeVoices,0);
  assert.equal(sm.playKeyClick(0,2,false,true),false);
  sm.configure({...prefs,volume:0});
  assert.equal(sm.playKeyClick(),false);
  sm.configure({...prefs,keySound:false});
  assert.equal(sm.playKeyClick(0,2,false,true),false);
  for(const n of ctx.nodes.slice(1))n.onended();
  assert.equal(sm.activeVoices,0);
});

test('muting or switching before the first read finishes drops stale input',async()=>{
  const sm=await manager();
  sm.keyBytes=null;
  let finish;
  sm.loadKeys=()=>new Promise(resolve=>{finish=()=>{sm.keyBytes=bytes;resolve(true);};});
  const pending=sm.playKeyClick();
  sm.configure({...prefs,keySwitch:'musicbox'});
  finish();
  assert.equal(await pending,false);
  assert.equal(sm.ctx.nodes.length,0);
  assert.equal(sm.playKeyClick(),true);
  sm.configure({...prefs,sound:false});
  assert.equal(sm.activeVoices,0);
});
