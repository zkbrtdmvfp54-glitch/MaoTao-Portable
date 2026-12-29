// Synthesised cues, no remote audio or media permissions. Noise comes
// from a single short reusable buffer and the context waits for a gesture.
export function shopSound(persist=true) {
  let ctx,noise,last=-1;
  let enabled=persist,muted=false;
  try{if(persist)enabled=localStorage.getItem('maotao.shop.sound')!=='off';}catch{}
  function unlock(){
    if(!enabled||muted||!window.AudioContext)return;
    if(!ctx){
      ctx=new AudioContext();
      noise=ctx.createBuffer(1,ctx.sampleRate*.56,ctx.sampleRate);
      const data=noise.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    }
    if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  }
  function cue(event,coffee) {
    if(!ctx||!enabled||muted)return;
    const t=ctx.currentTime;
    if(event==='stroke'&&t-last<.108)return;
    last=t;
    function note(hz,end,duration,volume,at=0) {
      const o=ctx.createOscillator(),v=ctx.createGain(),when=t+at;
      o.frequency.setValueAtTime(hz,when);
      o.frequency.exponentialRampToValueAtTime(end,when+duration);
      v.gain.setValueAtTime(.001,when);
      v.gain.linearRampToValueAtTime(volume,when+.007);
      v.gain.exponentialRampToValueAtTime(.0001,when+duration);
      o.connect(v).connect(ctx.destination);o.start(when);o.stop(when+duration+.02);
    }
    function hiss(hz,duration,volume){
      const n=ctx.createBufferSource(),v=ctx.createGain(),f=ctx.createBiquadFilter();
      n.buffer=noise;f.type='bandpass';f.frequency.value=hz;f.Q.value=.88;
      v.gain.setValueAtTime(.001,t);v.gain.linearRampToValueAtTime(volume,t+.011);
      v.gain.exponentialRampToValueAtTime(.0001,t+duration);
      n.connect(f).connect(v).connect(ctx.destination);n.start();n.stop(t+duration);
    }
    if(event==='done'||event==='sold') {
      [523.25,659.25,784].forEach((f,i)=>note(f,f,.346,.073,i*.089));
    }else if(event==='toss'){
      hiss(830,.392,.084);note(110,278,.217,.068);note(441,148,.119,.047,.488);
    }else if(event==='drop') {
      note(431,124,.098,.047);hiss(3707,.49,.041);
    }else if(event==='stroke'||event==='brew'||event==='pour'){
      hiss(coffee?805:1890,coffee?.197:.124,.041);note(coffee?126:356,90,.054,.035);
    }else note(684,832,.174,.052);
  }
  return {unlock,cue,get enabled(){return enabled;},mute(on){muted=on;},
    toggle(){
      enabled=!enabled;
      try{if(persist)localStorage.setItem('maotao.shop.sound',enabled?'on':'off');}catch{}
      unlock();
    },
    dispose(){ctx?.close();}};
}
