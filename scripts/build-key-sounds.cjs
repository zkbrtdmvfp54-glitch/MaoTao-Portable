// Offline authoring only. The app ships the finished WAV, never runs ffmpeg
// or contacts asset sites. Source names and licences: assets/pet/audio/CREDITS.md
// node scripts/build-key-sounds.cjs <source-folder> [output.wav]
const {spawnSync}=require('node:child_process');
const fs=require('node:fs');
const path=require('node:path');
const source=process.argv[2];
const dest=process.argv[3]||path.resolve(__dirname,'../assets/pet/audio/keyboard-v1.wav');
const rate=32000, samples=ms=>Math.round(ms*rate/1000), tau=2*Math.PI;
const cache=new Map();
let seed=42763;
const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2147483648)-1;

function decode(file){
  if(cache.has(file))return cache.get(file);
  const r=spawnSync(process.env.FFMPEG||'ffmpeg',['-v','error','-nostdin','-i',file,
    '-ac','1','-ar',String(rate),'-f','f32le','-'],{maxBuffer:32e6,windowsHide:true});
  if(r.status!==0)throw r.error||new Error(String(r.stderr));
  const pcm=new Float32Array(r.stdout.buffer,r.stdout.byteOffset,r.stdout.length/4);
  cache.set(file,pcm);
  return pcm;
}
const peak=a=>a.reduce((m,x)=>Math.max(m,Math.abs(x)),0);
function clip(x,a,b,threshold=.065){
  const cut=x.slice(samples(a),samples(b));
  const max=peak(cut);
  if(!(max>1e-5))throw Error('Silent source at '+a);
  const start=Math.max(0,cut.findIndex(v=>Math.abs(v)>=max*threshold)-samples(1.35));
  return cut.subarray(start).map((v,i)=>v/max*Math.min(1,i/11,(cut.length-start-1-i)/205));
}

function filter(x,hz,high=false){
  const k=1-Math.exp(-tau*hz/rate);
  let y=0;
  return x.map(v=>{y+=k*(v-y);return high?v-y:y;});
}

function mix(out,x,gain=1,delay=0,speed=1){
  const d=samples(delay);
  for(let j=d;j<out.length;j++){
    const p=(j-d)*speed, i=Math.floor(p);
    if(i>=x.length-1)break;
    out[j]+=gain*(x[i]+(x[i+1]-x[i])*(p-i));
  }
}

// A continuous chirp integrated from instantaneous frequency, with separate
// transient and resonant envelopes. No runtime oscillators in the typing path.
function ring(a,gain,hz,decay,delay=0,start=hz,bend=6,rise=.42){
  let phase=0;
  const d=samples(delay);
  for(let i=d;i<a.length;i++){
    const ms=(i-d)*1000/rate;
    phase+=tau*(hz+(start-hz)*Math.exp(-ms/bend))/rate;
    a[i]+=gain*Math.sin(phase)*Math.min(1,ms/rise)*Math.exp(-ms/decay);
  }
}
function noise(a,gain,hz,decay,delay=0){
  const n=new Float32Array(a.length);
  for(let i=0;i<n.length;i++)n[i]=random()*Math.exp(-i/samples(decay));
  mix(a,filter(n,hz),gain,delay);
}

// Separate the press and return. Re-trim each onset instead of aligning
// the source pack's leading silence to the key event.
function key(a,pack,index,speed,low,high,delay,release){
  const name=path.join(source,pack);
  const def=JSON.parse(fs.readFileSync(name+'-config.json','utf8')).definitions;
  const [[start,split],[,end]]=def[['KeyA','KeyF','KeyJ','Space'][index]].timing;
  const pcm=decode(name+'-sound.ogg');
  for(const [from,to,vol,gap] of [[start,split,1,0],[split,end,release,delay]]){
    let strike=clip(pcm,from,to);
    if(low)strike=filter(filter(strike,low),low);
    if(high)strike=filter(strike,high,true);
    mix(a,strike,vol,gap,speed);
  }
}

function voice(id,i,n){
  const a=new Float32Array(n);
  const k=[1,.958,1.057,.795][i];
  let level=.039;
  switch(id){
    case 'brown':
      key(a,'cherrymx-brown-pbt',i,.94,5300,126,64,.46);
      level=.043;break;
    case 'blue':
      key(a,'cherrymx-blue-abs',i,1,0,360,78,.64);
      level=.041;break;
    case 'red':
      key(a,'cherrymx-red-abs',i,.87,2600,0,51,.42);
      level=.041;break;
    case 'silentRed':
      key(a,'cherrymx-red-abs',i,.76,780,0,43,.15);
      level=.014;break;
    case 'silver':
      key(a,'cherrymx-red-abs',i,1.33,0,820,36,.24);
      ring(a,.079,4010*k,6.4,1);
      level=.032;break;
    case 'starPink':
      key(a,'topre-purple-hybrid-pbt',i,1.04,3350,90,61,.29);
      ring(a,.16,528*k,12,1,865*k);ring(a,.042,1858*k,19,5);
      level=.039;break;
    case 'mahjong':
      // Ceramic tile against stone, followed by a second, offset clack.
      for(const [lag,g,f] of [[0,1,k],[41+3*i,.72,k*.84]]){
        noise(a,.74*g,4700,3,lag);
        for(const [hz,w,d] of [[748,.44,12],[1244,.56,14],[2270,.31,10],[3150,.24,15],[5199,.13,7]])
          ring(a,g*w,hz*f,d,lag);
      }
      level=.04;break;
    case 'typewriter':
      mix(a,clip(decode(path.join(source,(380136+i)+'.mp3')),0,237),1,0,1.04);
      level=.041;break;
    case 'paw':
      noise(a,.54,910,18);
      ring(a,.57,133*k,28,0,298*k,10,3);
      ring(a,.2,272*k,17,2,542*k,9,3);
      noise(a,.22,1500,12,27);
      ring(a,.19,176*k,15,30,254*k,7,3);
      level=.049;break;
    case 'bubble':
      ring(a,.72,1215*k,24,0,303*k,16,3);
      ring(a,.12,2430*k,13,0,606*k,16,3);
      ring(a,.32,1940*k,14,51,1150*k,12,2.6);
      level=.034;break;
    case 'musicbox':
      // A metal tine has upper, inharmonic partials and a short pluck.
      noise(a,.49,3300,2);
      for(const [ratio,g,d] of [[1,1,138],[2.014,.34,101],[3.97,.14,39],[5.42,.24,27],[7.31,.12,12]])
        ring(a,g,1046.502*ratio,d,0,1046.502*ratio,6,.95);
      level=.029;break;
    case 'woodenfish':
      noise(a,.78,3000,2.8);
      ring(a,.83,696*k,39,0,807*k,4);
      ring(a,.42,1129*k,31,0,1368*k,6);
      ring(a,.24,1988*k,11);ring(a,.13,3004*k,6);
      level=.037;break;
    case 'piano': {
      const note=[53,57,61,65,69][i];
      const pcm=decode(path.resolve(__dirname,'../src/renderer/piano/samples/'+note+'.mp3'));
      const dry=clip(pcm,0,629,.03);
      mix(a,filter(filter(dry,1650),1550));
      for(let j=0;j<n;j++)a[j]*=Math.min(1,j/samples(6))*Math.exp(-j/samples(208));
      level=.043;break;
    }
    case 'meowKey': {
      const [file,from,to,speed]=[[559362,445,825,1.06],[559362,2090,2417,.98],[646955,56,293,1.02]][i];
      const x=clip(decode(path.join(source,file+'.mp3')),from,to,.013);
      mix(a,filter(filter(x,240,true),6260),1,0,speed);
      level=.030;break;
    }
    default:throw Error('Missing keyboard voice '+id);
  }

  const out=filter(a,45,true);
  const tail=n>8000?49:10;
  for(let j=0;j<n;j++)out[j]*=Math.max(0,Math.min(1,j/9,(n-j-1-samples(3))/samples(tail)));
  const energy=Math.sqrt(out.reduce((s,v)=>s+v*v,0)/samples(120));
  if(!(energy>0))throw Error('Empty sound '+id);
  // One unusually sharp switch transient must not turn down the whole key.
  // Keep ordinary samples linear and give only the peaks a soft knee.
  const gain=level/energy;
  return out.map(v=>{
    const x=v*gain;
    return Math.abs(x)<=.35?x:Math.sign(x)*(.35+.18*Math.tanh((Math.abs(x)-.35)/.18));
  });
}

async function main(){
  if(!source)throw Error('Expected path to local recording directory');
  const {KEY_SWITCH_PROFILES:profiles,SAMPLE_RATE}=await import('../src/renderer/audio/key-bank.js');
  if(rate!==SAMPLE_RATE)throw Error('Mismatched sample rate');
  const parts=[];
  for(const [id,p] of Object.entries(profiles)){
    for(let i=0;i<p.count;i++){
      const x=voice(id,i,p.length),buf=Buffer.alloc(x.length*2);
      for(let j=0;j<x.length;j++)buf.writeInt16LE(Math.round(x[j]*32767),2*j);
      parts.push(buf);
    }
  }
  const data=Buffer.concat(parts),wav=Buffer.alloc(44);
  wav.write('RIFF');wav.writeUInt32LE(36+data.length,4);wav.write('WAVEfmt ',8);
  wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);
  wav.writeUInt32LE(rate,24);wav.writeUInt32LE(rate*2,28);
  wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);
  wav.write('data',36);wav.writeUInt32LE(data.length,40);
  fs.writeFileSync(dest,Buffer.concat([wav,data]));
  console.log(parts.length+' samples, '+data.length+' bytes');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
