// Standard MIDI Files, format 0 and 1, PPQN. All parsing happens on device.
// Never treat file names, track meta text, or SysEx as application commands.
export const fileLimit = 2*1024*1024;
const fail=text=>{throw Error(text||'曲谱不完整，请换一份标准 MIDI 文件');};

export function parseMidi(bytes, id, title, credit='本机导入', melodyTrack) {
  if(!bytes?.byteLength || bytes.byteLength>fileLimit)fail('请使用 2 MB 以内的 MIDI 曲谱');
  const view=new DataView(bytes);
  let i=0,end=bytes.byteLength;
  function check(n){if(i+n>end)fail();}
  const read=()=>{check(1);return view.getUint8(i++);};
  const data=()=>{const n=read();if(n>127)fail();return n;};
  function short(){check(2);i+=2;return view.getUint16(i-2);}
  function int(){check(4);i+=4;return view.getUint32(i-4);}
  function vlq(){
    let n=0;
    for(let j=0;j<4;j++){
      const b=read();n=n*128+(b&127);
      if(b<128)return n;
    }
    fail();
  }
  if(int()!==0x4d546864 || int()!==6)fail('请选择标准 MIDI 曲谱（.mid 或 .midi）');
  const format=short(),count=short(),ppqn=short();
  if(format>1 || count>64 || !count || (!format&&count>1)|| !ppqn || ppqn>0x7fff)fail('支持标准 0 / 1 型 MIDI，最多 64 音轨');
  const tempos=[],notes=[];
  let duration=0,lastProgram=0;
  for(let track=0;track<count;track++){
    end=bytes.byteLength;
    if(int()!==0x4d54726b)fail();
    const size=int();check(size);end=i+size;
    let tick=0,status=0;
    const held=new Map();
    const instruments=new Uint8Array(16);
    while(i<end) {
      tick+=vlq();
      let kind=read();
      if(kind===255) {
        const meta=read(),length=vlq();check(length);
        if(meta===81&&length===3) {
          const value=(read()<<16)|(read()<<8)|read();
          if(!value || tempos.length>16000)fail('曲谱速度数据异常');
          tempos.push({tick,value});
        } else i+=length;
        if(meta===47)break;
        continue;
      }
      if(kind===240||kind===247) {
        const n=vlq();check(n);i+=n;status=0;continue;
      }
      if(kind<128){if(!status)fail();i--;kind=status;}
      if(kind>=240)fail();
      status=kind;
      const channel=kind&15, op=kind>>4, a=data(), b=op===12||op===13?0:data();
      if(op===12){instruments[channel]=a;lastProgram=a;continue;}
      if(channel===9 || (op!==8&&op!==9))continue;
      const key=channel*128+a, prior=held.get(key);
      if(prior){prior.end=tick;held.delete(key);}
      if(op===9 && b && a>=21&&a<=108) {
        if(notes.length>=24000)fail('这份曲谱太长，请选不超过 24000 个音的版本');
        const note={midi:a,vel:b,tick,end:null,track,program:instruments[channel]};
        notes.push(note);held.set(key,note);
      }
    }
    i=end;
    for(const note of held.values())note.end=note.tick+ppqn;
  }
  if(!notes.length)fail('这份 MIDI 没有可以弹奏的音符');
  tempos.sort((a,b)=>a.tick-b.tick);
  const map=[{tick:0,seconds:0,step:.5/ppqn}];
  for(const {tick,value} of tempos){
    const prev=map.at(-1);
    map.push({tick,seconds:prev.seconds+(tick-prev.tick)*prev.step,step:value/1000000/ppqn});
  }
  function secs(tick){
    let l=0,r=map.length;
    while(l+1<r){const mid=(l+r)>>1;if(map[mid].tick>tick)r=mid;else l=mid;}
    return map[l].seconds+(tick-map[l].tick)*map[l].step;
  }
  // Use the piano tracks of a full-band MIDI when present. Otherwise play
  // the pitched tracks with our piano, without percussion and program changes.
  const keys=lastProgram||notes.some(n=>n.program)?notes.filter(n=>n.program<=7):notes;
  const ordered=(keys.length>=Math.max(Math.min(12,notes.length),notes.length*.22)?keys:notes).sort((a,b)=>a.tick-b.tick||b.midi-a.midi);
  const start=secs(ordered[0].tick), events=[],melody=[];
  let previous=-1, hits=0,cluster=-1;
  for(const n of ordered) {
    const time=secs(n.tick)-start;
    const length=Math.max(.055,Math.min(2.7,secs(n.end)-secs(n.tick)));
    if(time>1200)fail('单首曲谱最长为 20 分钟');
    if(time-cluster>.025) {cluster=time;hits=0;}
    if(++hits>12)continue;
    // Some bundled scores have a dedicated solo line. Keep bass and fills
    // audible in rhythm mode without letting them consume a melody cue.
    const lead=(melodyTrack===undefined || n.track===melodyTrack) && time-previous>=.175;
    const event={time, duration:length, midi:n.midi, velocity:Math.min(1,.19+n.vel/143)*(lead?1:.74),lead};
    if(lead){melody.push(event);previous=time;}
    events.push(event);
    duration=Math.max(duration,time+length);
  }
  return {id,title,credit,events,melody,length:duration+.38};
}
