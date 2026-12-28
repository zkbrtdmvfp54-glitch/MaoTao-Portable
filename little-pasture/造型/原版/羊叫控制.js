// A single HTMLAudioElement. The visible and audible tracks use the same caller.
// Each play request is explicit. Seeking, thumbnail renders and export never emit audio.
class LambVoice {
  constructor(element,onBlocked=()=>{}){
    this.el=element;this.owner='';this.serial=0;this.onBlocked=onBlocked;
    this.el.volume=.55;
    this.el.addEventListener('ended',()=>{this.owner=''});
  }
  get muted(){return this.el.muted||!this.el.volume}
  play(owner,from=0,rate=1){
    const serial=++this.serial;
    this.el.pause();this.owner=owner;
    this.el.playbackRate=rate;
    try{
      this.el.currentTime=Math.min(1.099,Math.max(0,from));
      const p=this.el.play();
      if(p)p.catch(()=>{if(serial===this.serial){this.owner='';this.onBlocked()}});
    }catch{this.owner='';this.onBlocked()}
  }
  stop(owner=null){
    if(owner!==null&&this.owner!==owner)return;
    this.serial++;this.owner='';this.el.pause();
  }
  // Audio time is authoritative while a call plays. If playback is blocked,
  // keep the bubble and mouth on the animation clock.
  at(owner,fallback){
    return this.owner===owner&&!this.el.paused&&!this.el.ended?this.el.currentTime:fallback;
  }
}
