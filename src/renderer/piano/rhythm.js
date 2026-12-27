export const layouts={2:'FJ',4:'DFJK',6:'SDFJKL'};
export const perfectWindow = .072;
export const hitWindow = .165;

// Map the written melody to a stable chart, with high notes tending right.
// Avoid fast repetitions on the same finger. Every note has a matching sound.
export function chartFor(score, lanes) {
  if(!Object.hasOwn(layouts,lanes))throw Error('未知轨道');
  if(score.drill&&score.drill.lanes===lanes){
    return score.melody.map(note=>({...note,lane:note.targetLane,grade:''}));
  }
  const keys=score.melody.map(e=>e.midi);
  const low=Math.min(...keys), span=Math.max(1,Math.max(...keys)-low);
  let last=-1, time=-1;
  return score.melody.map(note=>{
    let lane=Math.round((note.midi-low)*(lanes-1)/span);
    if(lane===last && note.time-time<.52)lane+=lane<lanes/2 ? 1:-1;
    last=lane;
    time=note.time;
    return {...note,lane,grade:''};
  });
}

export class RhythmRound {
  constructor(score,lanes,speed=1) {
    this.chart=chartFor(score,lanes);
    this.speed=speed;
    this.combo=0;
    this.bestCombo=0;
    this.perfect=0;
    this.good=0;
    this.miss=0;
    this.strays=0;
    this.timing=[];
    this.cursor=0;
  }
  get accuracy() {
    return (this.perfect+.64*this.good)/Math.max(1,this.chart.length+this.strays);
  }
  get points() {return Math.round(this.accuracy*100000);}
  get medianOffset() {
    if(!this.timing.length)return 0;
    const values=this.timing.slice().sort((a,b)=>a-b);
    const i=Math.floor(values.length/2);
    return Math.round(values.length%2?values[i]:(values[i-1]+values[i])/2);
  }
  get grade() {
    return this.accuracy>=.95?'S':this.accuracy>=.83?'A':this.accuracy>=.65?'B':'C';
  }
  get done() {return this.cursor===this.chart.length;}
  award(note,result) {
    note.grade=result;
    this[result]++;
    this.combo=result==='miss'?0:this.combo+1;
    this.bestCombo=Math.max(this.combo,this.bestCombo);
    while(this.chart[this.cursor]?.grade)this.cursor++;
    return note;
  }
  expire(time) {
    let missed=0;
    while(!this.done && time-this.chart[this.cursor].time > hitWindow*this.speed) {
      this.award(this.chart[this.cursor],'miss');
      missed++;
    }
    return missed;
  }
  hit(lane,time) {
    this.expire(time);
    let best, delta=Infinity;
    for(let i=this.cursor;i<this.chart.length;i++) {
      const n=this.chart[i];
      const diff=(n.time-time)/this.speed;
      if (diff>hitWindow) break;
      if(!n.grade && lane===n.lane && Math.abs(diff)<delta) {
        best=n;delta=Math.abs(diff);
      }
    }
    if(!best){
      // Empty taps during the countdown and after the final note are harmless.
      // In play, repeated random presses break the streak and reduce accuracy.
      if(!this.done&&time>=0){
        this.combo=0;
        this.strays++;
      }
      return null;
    }
    best.offset=Math.round((time-best.time)*1000/this.speed);
    this.timing.push(best.offset);
    return this.award(best,delta<=perfectWindow?'perfect':'good');
  }
}

// Position is in score seconds. Wall time is monotonic, independent from the
// animation frame cadence, the audio lookahead and the cat's power saver.
export class Transport {
  constructor(speed=1) {this.speed=speed;this.started=null;this.offset=0;}
  get running(){return this.started!==null;}
  at(now) {
    return this.offset+(this.running?(now-this.started)*this.speed/1000:0);
  }
  start(now,offset=this.offset) {this.offset=offset;this.started=now;}
  pause(now) {this.seek(this.at(now));}
  seek(offset) {this.offset=offset;this.started=null;}
}
