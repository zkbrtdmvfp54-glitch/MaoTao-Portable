// Local arrangements. One line per bar. A number after '*' is the number of beats.
// Accompaniment is built from the chord on the left, never fetched or evaluated.
const bells = [
  'C E4 E4 E4*2', 'C E4 E4 E4*2', 'C E4 G4 C4 D4', 'C E4*4',
  'F F4 F4 F4 F4', 'C F4 E4 E4 E4*.5 E4*.5', 'D7 E4 D4 D4 E4', 'G G4*4',
  'C E4 E4 E4*2', 'C E4 E4 E4*2', 'C E4 G4 C4 D4', 'C E4*4',
  'F F4 F4 F4 F4','C F4 E4 E4 E4*.5 E4*.5','G G4 G4 F4 D4','C C4*4'
];
const joy = [
  'C E4 E4 F4 G4', 'G G4 F4 E4 D4', 'C C4 C4 D4 E4', 'G E4*1.5 D4*.5 D4*2',
  'C E4 E4 F4 G4', 'G G4 F4 E4 D4', 'C C4 C4 D4 E4', 'C D4*1.5 C4*.5 C4*2',
  'G D4 D4 E4 C4', 'C D4 E4*.5 F4*.5 E4 C4', 'Dm D4 E4*.5 F4*.5 E4 D4', 'G C4 D4 G3*2',
  'C E4 E4 F4 G4', 'G G4 F4 E4 D4', 'C C4 C4 D4 E4', 'C D4*1.5 C4*.5 C4*2'
];
const twinkle = [
  'C C4 C4 G4 G4', 'F A4 A4 G4*2', 'C F4 F4 E4 E4', 'G D4 D4 C4*2',
  'C G4 G4 F4 F4', 'G E4 E4 D4*2', 'C G4 G4 F4 F4', 'G E4 E4 D4*2',
  'C C4 C4 G4 G4', 'F A4 A4 G4*2', 'G F4 F4 E4 E4', 'C D4 D4 C4*2'
];
const canon = [
  'C E5*2 C5*2', 'G D5*2 B4*2', 'Am C5*2 A4*2', 'Em B4*2 G4*2',
  'F A4*2 F4*2', 'C G4*2 E4*2', 'F F4*2 A4*2', 'G G4*2 B4*2',
  'C C5 G4 C5 E5', 'G D5 B4 G4 D5', 'Am C5 A4 E4 A4', 'Em B4 G4 E4 B4',
  'F A4 F4 C4 F4', 'C G4 E4 C4 E4', 'F F4 A4 C5 A4', 'G B4 G4 D4 G4',
  'C E5*.5 D5*.5 C5*.5 B4*.5 C5 G4', 'G D5*.5 C5*.5 B4*.5 A4*.5 B4 G4',
  'Am C5*.5 B4*.5 A4*.5 G4*.5 A4 E4', 'Em B4*.5 A4*.5 G4*.5 F4*.5 G4 E4',
  'F A4*.5 G4*.5 F4*.5 E4*.5 F4 C4', 'C G4*.5 F4*.5 E4*.5 D4*.5 E4 C4',
  'F D4*.5 E4*.5 F4*.5 G4*.5 A4 C5', 'G B4*2 G4*2', 'C C5*4'
];
const waltz = [
  'G D5 G4*.5 A4*.5 B4*.5 C5*.5', 'G D5 G4 G4', 'C E5 C5*.5 D5*.5 E5*.5 F#5*.5', 'G G5 G4 G4',
  'C C5 D5*.5 C5*.5 B4*.5 A4*.5', 'G B4 C5*.5 B4*.5 A4*.5 G4*.5',
  'D F#4 G4*.5 A4*.5 B4*.5 G4*.5', 'D B4*.5 A4*.5 A4*2',
  'G D5 G4*.5 A4*.5 B4*.5 C5*.5', 'G D5 G4 G4', 'C E5 C5*.5 D5*.5 E5*.5 F#5*.5', 'G G5 G4 G4',
  'C C5 D5*.5 C5*.5 B4*.5 A4*.5', 'G B4 C5*.5 B4*.5 A4*.5 G4*.5',
  'D A4 B4*.5 A4*.5 G4*.5 F#4*.5', 'G G4*3'
];

const chords = {
  C:[48,55,60,64], D:[50,57,62,66], D7:[50,57,60,66], Dm:[50,57,62,65],
  Em:[40,47,52,55], F:[41,48,53,57], G:[43,50,55,59], Gm:[43,50,55,58],
  A:[45,52,57,61], Am:[45,52,57,60], Bb:[46,53,58,62]
};
const pitch = {C:0,D:2,E:4,F:5,G:7,A:9,B:11};
export function noteNumber(name) {
  const m = /^([A-G])([#b]?)([2-6])$/.exec(name);
  if (!m) throw Error('未知音符 '+name);
  return pitch[m[1]] + (m[2]==='#'?1:m[2]==='b'?-1:0) + 12*(1+Number(m[3]));
}
export const keyName = midi => ['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'][midi%12] + (Math.floor(midi/12)-1);
export const freeKeys = ['KeyA','KeyW','KeyS','KeyE','KeyD','KeyF','KeyT','KeyG','KeyY','KeyH','KeyU','KeyJ','KeyK','KeyO','KeyL','KeyP','Semicolon','Quote'];

function score(id, title, credit, bpm, meter, bars) {
  const beat = 60/bpm, events = [], melody = [];
  function add(midi, start, length, velocity, lead) {
    const event={midi, time:start*beat, duration:beat*length, velocity, lead};
    events.push(event);
    if (lead) melody.push(event);
  }
  bars.forEach((bar,i)=>{
    const [chord,...notes]=bar.split(' '), base=i*meter, harmony=chords[chord];
    let count=0;
    for(const token of notes) {
      const [key, n='1']=token.split('*'), length=Number(n);
      if (key!=='-') add(noteNumber(key),base+count,Math.min(2.5,length)*.94,count===0?.95:.82,true);
      count+=length;
    }
    if (count!==meter || !harmony) throw Error('乐谱小节不完整 '+id+' '+bar);
    // Bass, then a broken chord or a pair of soft waltz chords.
    add(harmony[0],base,1.92,.53,false);
    if(i===bars.length-1) {
      add(harmony[1],base+.09,2,.45,false);
      add(harmony[3],base+.18,2,.4,false);
    } else if (meter===3) {
      for (let j=1;j<=2;j++){
        add(harmony[1],base+j,.7,.32,false);
        add(harmony[3],base+j+.018,.66,.34,false);
      }
    } else {
      [1, i%2?3:2, 1].forEach((k,j)=>add(harmony[k],base+j+1,1.14,.36,false));
    }
  });
  events.sort((a,b)=>a.time-b.time);
  const length=bars.length*meter*beat;
  return {id,title,credit,bpm,meter,length,events,melody};
}

export const scores=[
  score('canon','卡农','帕赫贝尔 · 选段',100,4,canon),
  score('waltz','G 大调小步舞曲','佩措尔德 · 选段',110,3,[...waltz,...waltz]),
  score('joy','欢乐颂','贝多芬主题改编',106,4,joy),
  score('twinkle','小星星','传统童谣',88,4,twinkle),
  score('bells','铃儿响叮当','冬日选段',118,4,[...bells,...bells])
];
