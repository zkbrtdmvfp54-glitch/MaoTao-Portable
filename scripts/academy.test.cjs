const {test}=require('node:test');
const assert=require('node:assert/strict');
const academy=import('../src/renderer/piano/academy.js');
const rhythm=import('../src/renderer/piano/rhythm.js');

test('all 30 authored piano studies have playable fingering and distinct charts',async()=>{
  const {lessons,studyScore,studyBook,markStudy}=await academy;
  const {RhythmRound}=await rhythm;
  const signatures=new Set();
  let progress=[];
  assert.equal(lessons.length,30);
  for(const l of lessons){
    const score=studyScore(l);
    assert.equal(l.order.length,l.bars);
    assert.ok(l.pattern.split(' ').every(s=>s.length===l.pattern.split(' ')[0].length));
    assert.equal(studyBook(progress).unlocked,l.i);
    const round=new RhythmRound(score,l.lanes),last=new Map(),simultaneous=new Map();
    signatures.add(round.chart.map(x=>x.lane+'-'+x.time).join('/'));
    for(const [i,ev] of score.events.entries()){
      assert.ok(ev.midi>=21&&ev.midi<=108);
      assert.ok(ev.time>=0&&ev.time<score.length);
      if(i)assert.ok(ev.time>=score.events[i-1].time);
    }
    for(const n of round.chart){
      assert.ok(n.lane>=0&&n.lane<l.lanes);
      const other=simultaneous.get(n.time);
      if(other!==undefined)assert.notEqual(other<l.lanes/2,n.lane<l.lanes/2);
      simultaneous.set(n.time,n.lane);
      assert.ok(n.time-(last.get(n.lane)??-1)>=.36,'same finger '+l.title);
      last.set(n.lane,n.time);
      assert.equal(round.hit(n.lane,n.time).grade,'perfect');
    }
    assert.ok(round.done);
    assert.ok(round.bestCombo>=l.combo*1.6);
    const result=markStudy(progress,l,round);
    assert.equal(result.stars,3);
    progress=result.list;
  }
  assert.equal(signatures.size,30);
  assert.equal(studyBook(progress).stars,90);
});

test('accuracy and combo gates are independent, locked stages and retries cannot overwrite records',async()=>{
  const {lessons,studyScore,studyBook,markStudy}=await academy;
  const {RhythmRound}=await rhythm;
  const l=lessons[0],round=new RhythmRound(studyScore(l),2);
  // Miss every third note. Enough accuracy for the first stage, too few in a row.
  round.chart.forEach((n,i)=>{if(i%3!==2)round.hit(n.lane,n.time);});
  round.expire(Infinity);
  assert.ok(round.accuracy>.5&&round.bestCombo===2);
  assert.equal(markStudy([],l,round).stars,0);
  const r=new RhythmRound(studyScore(l),2);
  r.chart.slice(0,4).forEach(n=>r.hit(n.lane,n.time));r.expire(Infinity);
  assert.equal(markStudy([],l,r).stars,0);
  const clean=new RhythmRound(studyScore(l),2);
  clean.chart.forEach(n=>clean.hit(n.lane,n.time));
  assert.equal(markStudy([],lessons[1],clean).stars,0);
  const mark=markStudy([],l,clean);
  assert.deepEqual(markStudy(mark.list,l,r).list,mark.list);
  assert.equal(studyBook([{stars:4},{stars:3}]).unlocked,0);
  assert.equal(studyBook(null).stars,0);
});
