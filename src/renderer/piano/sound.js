// Decode local, short upright piano recordings only in the piano window.
// All time arguments shared with the transport are in seconds.
export function instrument(level = .64) {
  let ctx, master, limiter, loading, disposed=false;
  const bank=new Map(), playing=new Set();
  const roots = Array.from({length:14},(_,i)=>37+4*i);
  function init() {
    if (disposed || ctx || !window.AudioContext) return;
    ctx = new AudioContext({latencyHint:'interactive'});
    master = ctx.createGain();
    limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value=-12;
    limiter.ratio.value=4;
    limiter.attack.value=.004;
    limiter.release.value=.19;
    master.gain.value=level;
    master.connect(limiter).connect(ctx.destination);
    loading = Promise.all(roots.map(async midi=>{
      try{
        const res=await fetch(new URL('./samples/'+midi+'.mp3',import.meta.url));
        if(!res.ok) return;
        const buffer=await ctx.decodeAudioData(await res.arrayBuffer());
        if(!disposed)bank.set(midi,buffer);
      }catch{ /* A missing codec can use the local oscillator voice. */ }
    }));
  }
  function unlock() {
    try{
      init();
      if (ctx?.state==='suspended'||ctx?.state==='interrupted') ctx.resume().catch(()=>{});
    }catch{ /* The caller can show a silent-play hint. */ }
  }
  function volume(value){
    level=Math.max(0,Math.min(1,value));
    if(master) master.gain.setTargetAtTime(level,ctx.currentTime,.018);
  }
  function stop(voice,at=ctx.currentTime) {
    voice.out.gain.cancelScheduledValues(at);
    voice.out.gain.setTargetAtTime(0,at,.009);
    voice.src.stop(at+.05);
    playing.delete(voice);
  }
  function play(midi,duration=.5,velocity=.9,after=0) {
    if(!ctx || ctx.state!=='running' || disposed || level===0)return;
    while(playing.size>=32) stop(playing.values().next().value);
    const at=ctx.currentTime+Math.max(0,after);
    const amp=Math.min(1,velocity), length=Math.max(.08,Math.min(2.4,duration));
    const key=Math.min(89,Math.max(37,Math.round((midi-37)/4)*4+37));
    const buffer=bank.get(key);
    const src=buffer ? ctx.createBufferSource() : ctx.createOscillator();
    const out=ctx.createGain();
    if(buffer){
      src.buffer=buffer;
      src.playbackRate.value=2**((midi-key)/12);
      out.gain.setValueAtTime(amp,at);
    }else{
      src.type='triangle';
      src.frequency.value=440*2**((midi-69)/12);
      out.gain.setValueAtTime(0,at);
      out.gain.linearRampToValueAtTime(.18*amp,at+.005);
      out.gain.setTargetAtTime(.035*amp,at+.011,.16);
    }
    out.gain.setTargetAtTime(0,at+length,.145);
    const balance=ctx.createStereoPanner?.();
    src.connect(out);
    if(balance){
      balance.pan.value=Math.min(.38,Math.max(-.38,(midi-60)/72));
      out.connect(balance).connect(master);
    }else out.connect(master);
    const voice={src,out};
    playing.add(voice);
    src.onended=()=>{
      playing.delete(voice);
      src.disconnect();out.disconnect();balance?.disconnect();
    };
    src.start(at);
    src.stop(at+length+.86);
  }
  function hush() { for(const voice of playing)stop(voice); }
  return {
    play, volume, hush, unlock,
    prepare(){try{init();}catch{}},
    get ready(){ return loading; },
    get running(){ return ctx?.state==='running'; },
    get samples(){return bank.size;},
    dispose(){
      disposed=true;
      hush();
      ctx?.close().catch(()=>{});
      bank.clear();
    }
  };
}
