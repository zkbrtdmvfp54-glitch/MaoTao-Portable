// The bank is a single, local mono WAV. Each slot includes its release and
// a short silent guard. scripts/build-key-sounds.cjs uses this same layout.
export const SAMPLE_RATE=32000;
let frames=0;
function voice(name,description,ms,count,options={}) {
  const offset=frames;
  const length=ms*SAMPLE_RATE/1000;
  frames+=count*length;
  return Object.freeze({name,description,offset,length,count,...options});
}
export const KEY_SWITCH_PROFILES=Object.freeze({
  brown: voice('茶轴','轻段落，木质回弹',155,4),
  blue: voice('青轴','清脆的双段咔嗒声',165,4),
  red: voice('红轴','顺滑触底，短促回弹',135,4),
  silentRed: voice('静音红轴','包住高频，轻轻落键',112,4),
  silver: voice('银轴','明亮的短键程快响',100,4),
  starPink: voice('星黛粉轴','圆润的奶油音，尾音轻亮',159,4),
  mahjong: voice('麻将石子音','两枚瓷牌相碰，清脆有厚度',165,4),
  typewriter: voice('打字机','字锤落纸，金属机件回位',240,3),
  paw: voice('肉垫噗噗','软软拍下，带一点气声',158,3),
  bubble: voice('泡泡啵啵','向上冒泡，啵地一声弹开',156,3),
  musicbox: voice('音乐盒叮','高音区的金属簧片，余音闪亮',530,1,{notes:[84]}),
  woodenfish: voice('电子木鱼','木槌轻叩，空腔共鸣',222,3),
  piano: voice('毛毡钢琴','中低音区的琴弦，柔和收尾',560,5,{notes:[53,57,61,65,69]}),
  meowKey: voice('喵喵叫','小猫的短叫声，交替回应',363,3,{interval:145,limit:1})
});

export function readKeyBank(bytes,ctx) {
  // Only the bundled canonical 44-byte PCM16 header is accepted. Keep the
  // source sample rate, including on 44.1 / 48 kHz output devices.
  const v=new DataView(bytes);
  if(bytes.byteLength!==44+frames*2||v.getUint32(0)!==0x52494646||v.getUint32(8)!==0x57415645||
     v.getUint32(4,true)!==36+frames*2||v.getUint32(12)!==0x666d7420||v.getUint32(16,true)!==16||
     v.getUint16(20,true)!==1||v.getUint16(22,true)!==1||v.getUint32(24,true)!==SAMPLE_RATE||
     v.getUint32(28,true)!==SAMPLE_RATE*2||v.getUint16(32,true)!==2||v.getUint16(34,true)!==16||
     v.getUint32(36)!==0x64617461||v.getUint32(40,true)!==frames*2){
    throw new Error('键盘音效文件与音色表不匹配');
  }
  const buffer=ctx.createBuffer(1,frames,SAMPLE_RATE),out=buffer.getChannelData(0);
  for(let i=0;i<frames;i++)out[i]=v.getInt16(44+i*2,true)/32768;
  return buffer;
}

let pending;
export function fetchKeyBank(){
  if(!pending)pending=fetch(new URL('../../../assets/pet/audio/keyboard-v1.wav',import.meta.url))
    .then(response=>{
      if(!response.ok)throw new Error('无法读取本地键盘音效');
      return response.arrayBuffer();
    }).catch(e=>{pending=null;throw e;});
  return pending;
}

const scale=[53,55,57,60,62,65,67,69,72];
export function keySlot(profile,x,row,space,stroke,pitch){
  let index,rate;
  if(profile.notes){
    const degree=space?0:Math.max(0,Math.min(8,Math.round(4+x*3.5+(2-row)*.65)));
    const note=scale[degree]+(profile.notes.length===1?24:0);
    index=0;
    for(let j=1;j<profile.notes.length;j++){
      if(Math.abs(profile.notes[j]-note)<Math.abs(profile.notes[index]-note))index=j;
    }
    rate=2**((note-profile.notes[index])/12);
  }else{
    // Every physical switch has three separate strikes and a spacebar.
    index=space&&profile.count===4?3:stroke%3;
    rate=space?(profile.count===4?1:.87):1+x*.034+(2-row)*.014;
  }
  return {offset:(profile.offset+index*profile.length)/SAMPLE_RATE,
    duration:profile.length/SAMPLE_RATE,rate:rate*(1+pitch)};
}
