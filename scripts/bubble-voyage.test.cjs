const {test}=require('node:test');
const assert=require('node:assert/strict');
const {ticket,stageCount,book,finishStage,medals}=require('../src/renderer/pet/BubbleVoyage.js');
const {BubbleBoard,LIMIT,RADIUS}=require('../src/renderer/pet/PawBubbles.js');
// A recorded legal three-star path for each board. Negative entries mean
// swapping first. Replay through the same swept ray as a mouse click.
const routes=[
  [-106,26,63,-73,61,75], // 1
  [-102,107,95,126], // 2
  [-103,26,-15,86,73,80,75], // 3
  [49,-75,-98,-113,123,55], // 4
  [81,58,-101,-59,113], // 5
  [-75,53,48,-44,-62,58,53,80,75], // 6
  [99,-19,75,60,-96], // 7
  [-23,74,-105,-65,-73,64,-60], // 8
  [106,22,77,69,-74,62,60], // 9
  [49,95,62,-81,-102,98,81,-72,71,-53], // 10
  [96,59,-28,78,63], // 11
  [-50,-31,-67,-13,99], // 12
  [-101,-26,-12,64,73,-5,-54,52,-63,75], // 13
  [-104,-110,-65,83,69,11,-74,52,101,46,55], // 14
  [113,61,-17,15,76,101,-76,-101,55,67,61,73,66,64], // 15
  [-45,-64,-45,44,83,66,-33,60,66,8,55], // 16
  [-87,-99,-72,-74,36,89,4,27,-11,-96,-76,-101,-98,-101,63,101,53,80,-75,46,55], // 17
  [-114,77,74,-50,-54,-42,20,-8,96,20,-100,-74,53,116,-76,61,109,77,-76], // 18
  [15,72,118,14,101,-101,98,71,53,80,75], // 19
  [65,113,-98,-98,71,-30,80,75], // 20
  [-64,-64,-15,36,98,-46,-49,-70,59,66,58,-52,-64,121,73,80,75], // 21
  [-72,-45,68,-83,-45,-4,-31,-110,67,-67,-74,73,54,53], // 22
  [-56,-65,-28,-73,-61,70,53], // 23
  [-79,-50,38,-91,-106,120,69,100,-58,-67,61,-75], // 24
  [-75,-123,-110,55,-70,-113,-58,-101,-26,59,-28,-15,64,67,-98,-70,75,54,55], // 25
  [90,-42,43,-46,-118,-125,-32,-62,-54,53,-70,-27,-53], // 26
  [119,28,-9,23,43,-95,-113,25,-110,-115,28,66,-54,-74,-53,108,-109,-75,-69,-77,102,-75,-56], // 27
  [-36,38,87,33,-108,103,83,-45,-95,62,-73,-64,60,-54,53,82,73,-58], // 28
  [51,-71,-38,-74,-14,-77,-121,47,33,122,-91,28,-53,26,-73,58,-73,-55,-73,-114,26,27,-77], // 29
  [-78,85,-44,-107,-108,74,44,-75,-109,-106,70,-74,-102,101,-66,29,-86,-91,-107,-74,-73,-58], // 30
  [-123,72,-53,-19,-115,-79,-73,-64,-72,-72,-117,59,-69,-54,-58,-73,-74,-53,-73], // 31
  [42,-9,-64,-62,-30,109,-35,107,-74,105,-73,-73,-75,-64,105,-113,-42,-110], // 32
  [-9,58,-66,-8,87,-33,36,-59,-97,-74,53,70,102,-56], // 33
  [108,121,43,100,70,62,28,-10,-70,-74,-17,-43,-106,-46,121,-12,-103,58,64,-53,105,-58,121,73,76,121], // 34
  [51,54,56,29,-56,10,-47,-31,7,-28,87,-32,-68], // 35
  [-44,64,92,110,-69,65,-114,-70,68,-88,-12,-42,-84,9,49,-101,-53,-75,64,76,121], // 36
];
test('36 unique connected starts and reproducible three-star finishes',()=>{
 assert.equal(routes.length,stageCount);
 const starts=new Set();
 let s=book(),rebounds=0,ice=0,stars=0,burst=0;
 for(const [i,tape] of routes.entries()){
   const b=new BubbleBoard(undefined,ticket(i+1));
   starts.add(JSON.stringify([...b.grid]));
   assert.equal(b.flood([...b.grid.keys()].filter(k=>k<10)).size,b.grid.size);
   assert.equal(s.open,i+1);
   for(const cmd of tape){
     assert.equal(b.result,'');
     if(cmd<0)b.swap();
     const ray=b.trace(150+2.35*(Math.abs(cmd)-64),270);
     assert.ok(ray,'unreachable shot on stage '+(i+1));
     rebounds+=ray.line.length>3;
     const r=b.land(ray);
     ice+=r.cracked.length;stars+=r.rescued;burst+=r.flashed.length;
     for(const token of [...b.ice,...b.stars,...b.flares])assert.ok(b.grid.has(token));
     for(const id of b.grid.keys())assert.ok(b.pos(id).y+RADIUS<=LIMIT);
   }
   assert.equal(medals(b),3);
   s=book(JSON.parse(JSON.stringify(finishStage(s,b))));
 }
 assert.equal(starts.size,stageCount);
 assert.ok(rebounds&&ice&&stars&&burst);
 assert.ok(s.stars.every(v=>v===3));
});
test('retrying or entering the random game cannot consume progress or unlock future stages',()=>{
 assert.equal(book({stars:[1,3,0,3],selected:34}).open,3);
 const s=book({stars:[3,2],selected:2});
 assert.equal(finishStage(s,new BubbleBoard()),s);
 assert.equal(finishStage(s,{stage:ticket(6).stage,result:'win',shots:8}),s);
 const board=new BubbleBoard(undefined,ticket(1));
 board.shots=board.stage.limit;board.result='win';
 assert.equal(finishStage(s,board).stars[0],3);
 assert.equal(book(null).selected,1);
});
test('ice, goals and flares advance together, limit settles once even without a waterline hit',()=>{
 const b=new BubbleBoard(undefined,ticket(31));
 b.misses=b.pressure-1;b.shots=b.stage.limit-1;
 const trace=b.trace(165,250);trace.color=b.current=7;
 const f=[...b.ice,...b.stars,...b.flares];
 const r=b.land(trace);
 assert.equal(r.pushed,true);assert.equal(b.result,'out');assert.equal(b.land(trace),null);
 assert.deepEqual([...b.ice,...b.stars,...b.flares],f.map(x=>x+10));
});
