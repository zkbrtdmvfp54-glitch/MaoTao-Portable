// Original finger studies written in eighths. A dot is a rest. Letters
// strike a mirrored pair, digits play a single key. Keep chart time and
// the player's accompaniment on the same clock, including the pickup.
export const chapters=[
  ['肉垫节拍','双键 · 找到强拍'],
  ['琴房散步','四键 · 左右换指'],
  ['月光二重奏','四键 · 双音与切分'],
  ['云端电车','六键 · 移位与回声'],
  ['星幕音乐会','六键 · 综合舞台']
];

const studies=[
  // Title, beats per minute, bars, minimum accuracy, best combo, rhythms, order.
  ['两只爪',74,6,50,3,'0.1.0.1. 0.1.0...','AABAAB'],
  ['小步舞',80,8,52,4,'0.1.1. 1.0.0. 0.1...','ABACBABC'],
  ['敲敲门',82,8,55,5,'0.0.1... 1.1.0... 0.101.0.','ABACBABC'],
  ['跷跷板',86,8,58,5,'0.1.01.. 1.0.10.. 0.101.0.','ABCABACB'],
  ['捉迷藏',90,8,60,6,'0..10.1. 1..01.0. .1.0.1.0 1.0.1...','ABCDACBD'],
  ['午后双响',94,8,60,7,'0.1.a... 1.0.a... 010.101. a.0.1...','ABCDCBAD'],
  ['四扇窗',78,8,60,6,'0.1.2.3. 3.2.1.0. 1.2.1... 2.1.2...','ACBDAABD'],
  ['一左一右',84,8,62,7,'0.3.1.2. 1.2.0.3. 3.0.2.1. 3.1.2...','ABACBCAD'],
  ['转角的风',88,10,64,8,'0.12.. 3.21.. 1.0.2. 2.3.1.','ABCDABCDBA'],
  ['摇摆尾巴',92,8,66,8,'0..12..1 2..10..1 3.2.1.0. 0.1.2...','ABCDBACD'],
  ['绕线圈',96,8,66,9,'0.123.21 3.210.12 2.1.03.. 1.2.30..','ACBDABDC'],
  ['八音钟',100,10,68,10,'0.1.32a. 3.2.01a. 1.2.12.. 0.3.a...','ABCDCABACD'],
  ['指尖和声',84,8,68,8,'a.1.2.a. b.0.3.b. a.2.b.1. a.3.b...','ABACBCAD'],
  ['小夜灯',88,10,69,9,'b.0.3. a.2.1. 0.3.b. 3.0.a.','ACBDBACBAD'],
  ['半拍糖果',94,10,70,10,'0..b3..1 3..a2..1 .1.2.0.1 a.1.b...','ABCDBACBAD'],
  ['纸飞机',98,10,71,11,'0.21a.12 3.10b.31 a.10b.2. b.2.a...','ABACBCABCD'],
  ['打字舞步',104,10,72,12,'01a.30b. 23b.12a. .01.32.. .21.03..','ACBDABCDAB'],
  ['舞会请柬',108,12,73,13,'b..2a..0 12a.20b. 0.321.20 3.012.b.','ABCDCBADABCD'],
  ['第一班车',90,10,71,9,'0.1.2.3. 5.4.3.2. 2.3.4.5. 3.2.1.0.','ACBDABACBD'],
  ['跨过屋脊',94,10,72,10,'0.3.1.4. 2.5.1.4. 5.2.4.1. 3.0.23..','ABCDCBADCD'],
  ['玻璃铃',98,12,73,11,'0.123. 5.432. 1.234. 4.321.','ABCDACBDBCDA'],
  ['对岸回声',102,10,74,12,'0.21.3.2 5.34.2.3 1.2.34c. 4.3.21c.','ABCDCADBBA'],
  ['风车信号',106,10,75,13,'a.2.c.3. b.0.a.5. c.1.b.4. 012.543.','ABCDCBADAC'],
  ['夜行列车',110,12,76,14,'05b.14c. 23a.32b. 5..34.21 0..12.34','ACBDCDABACBD'],
  ['星雨序曲',108,12,77,13,'0.14c.42 5.41c.13 a..21..3 b.5.c...','ABCDBACABACD'],
  ['雪地脚印',112,12,78,14,'01a.23b. 54a.32b. 1.432.10 4.123.45','ACBDABCBDACB'],
  ['回旋木马',116,16,79,15,'0.23b. 5.32a. 123.43 432.12','ACBDAABCBDACBDAB'],
  ['小猫巡游',120,12,80,16,'05b.32a. 50b.23a. 0.12345. 5.43210.','ABCDACBDCDAB'],
  ['晨星变奏',126,14,82,18,'0.3b2.1c 1.4c0.5b 01234.5. 54321.0. 2.3.a...','ABCDCBADBACDBE'],
  ['安可时分',132,16,85,20,'0123b.42 5432b.13 a.21c.32 b..3a..2 0.5.b.a.','ABCDCBADABCDABCE']
];

const scales=[[0,2,4,7,9,12],[0,2,3,7,9,10],[0,4,5,7,9,11],[0,3,5,7,10,12],[0,2,4,7,9,11]];
export const lessons=studies.map(([title,bpm,bars,accuracy,combo,pattern,order],i)=>{
  const chapter=Math.floor(i/6),lanes=chapter===0?2:chapter<3?4:6;
  return {id:'study-'+(i+1),i,title,chapter,lanes,bpm,accuracy,combo,bars,pattern,order};
});
export function studyScore(study){
  const {i,id,title,lanes,bpm,pattern,order,chapter}=study;
  const step=30/bpm,scale=scales[chapter],base=60+[0,2,5,-2,3,-3][i%6];
  const blocks=pattern.split(' '),melody=[],events=[];
  let cursor=2;
  const voices=lanes===2?[0,3]:lanes===4?[0,1,3,4]:[0,1,2,3,4,5];
  for(let bar=0;bar<order.length;bar++){
    const beats=blocks[order.charCodeAt(bar)-65];
    const bass=base-12+scale[bar===order.length-1?0:[0,2,1,3][(bar+chapter)%4]];
    events.push({midi:bass,time:cursor*step,velocity:.38,duration:step*2.85,lead:false});
    if(bar%2===0||chapter>0)events.push({midi:bass+7,time:(cursor+beats.length-2)*step,velocity:.29,duration:step*1.4,lead:false});
    for(let k=0;k<beats.length;k++,cursor++){
      const hit=beats[k];
      if(hit==='.')continue;
      const a=hit.charCodeAt(0)-97;
      for(const targetLane of a>=0?[a,lanes-1-a]:[Number(hit)]){
        const midi=base+scale[voices[targetLane]];
        const n={targetLane,midi,time:cursor*step,lead:true,velocity:(k===0?.84:.71)*(a>=0?.84:1),duration:(beats[k+1]==='.'?1.75:1.03)*step};
        melody.push(n);
        events.push(n);
      }
    }
  }
  events.sort((a,b)=>a.time-b.time);
  return {id,drill:study,title,credit:'毛桃 · 指法练习',melody,events,length:(cursor+1)*step};
}
export function studyBook(saved={}){
  // Keep one durable score and the most stars for each stage, not a history
  // of key input. Old, incomplete or untrusted snapshots may arrive on sync.
  const list=lessons.map(({i})=>{
    const item=saved?.[i];
    return {
      stars:Number.isInteger(item?.stars)&&item.stars>=1&&item.stars<=3?item.stars:0,
      best:Number.isInteger(item?.best)&&item.best>=0&&item.best<=100000?item.best:0
    };
  });
  const next=list.findIndex(l=>!l.stars);
  return {list,unlocked:next<0?list.length-1:next,stars:list.reduce((n,l)=>n+l.stars,0)};
}
export function markStudy(saved,study,round){
  const {list,unlocked}=studyBook(saved);
  if(study.i>unlocked)return {stars:0,list};
  const passed=round.done&&round.accuracy*100+1e-6>=study.accuracy&&round.bestCombo>=study.combo;
  const stars=!passed?0:round.accuracy>=.95&&round.miss===0&&round.strays===0?3:
    round.accuracy>=.86||round.bestCombo===round.chart.length?2:1;
  const previous=list[study.i];
  list[study.i]={stars:Math.max(previous.stars,stars),best:Math.max(previous.best,round.points)};
  return {stars,list};
}
