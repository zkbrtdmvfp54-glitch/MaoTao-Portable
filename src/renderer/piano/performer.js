import { Transport } from './rhythm.js';

// A short audio lookahead keeps dense chords together. Visual cues follow
// the playhead, not the time at which the audio buffer was scheduled.
export class Performer {
  constructor({sound,stage,game,onEnd,onProgress}) {
    this.sound=sound;
    this.stage=stage;
    this.game=game;
    this.onEnd=onEnd;
    this.onProgress=onProgress;
    this.clock=new Transport();
    this.frame=now=>this.advance(now);
    this.delay=0;
    this.handle=0;
  }
  select(song,mode) {
    this.pause();
    this.song=song;
    this.mode=mode;
    this.clock.seek(0);
    this.next=0;
    this.lastTap=-Infinity;
    this.onProgress(0);
  }
  get running(){return this.clock.running;}
  start(resume=false,now=performance.now()){
    if(this.running)return;
    const game=this.mode==='game';
    this.clock.speed=game?this.game.speed:1;
    if(game){
      if(!resume){
        this.clock.seek(-3*this.clock.speed);
        this.onProgress(0);
      }
      this.game.play();
    }else if(this.clock.offset>=this.song.length)this.clock.seek(0);
    this.clock.start(now);
    let index=this.song.events.findIndex(n=>n.time>=this.clock.offset);
    if(index<0)index=this.song.events.length;
    this.audible=this.visible=index;
    this.handle=requestAnimationFrame(this.frame);
  }
  pause(){
    cancelAnimationFrame(this.handle);
    this.handle=0;
    if(this.running)this.clock.pause(performance.now());
    this.sound.hush();
  }
  advance(now) {
    if(!this.running)return;
    const time=this.clock.at(now),speed=this.clock.speed;
    const game=this.mode==='game';
    const {length,events}=this.song;
    while(this.audible<events.length && events[this.audible].time<=time+.115*speed){
      const n=events[this.audible++];
      if(time-n.time>.14 || (game&&n.lead))continue;
      this.sound.play(n.midi,n.duration/speed,n.velocity,(n.time-time)/speed);
    }
    while(this.visible<events.length && events[this.visible].time<=time+.008){
      const n=events[this.visible++];
      if(time-n.time>.14 || (game&&n.lead))continue;
      this.stage.strike(n.midi,n.lead);
    }
    if(game)this.game.frame(time-this.delay*speed,now);
    this.onProgress(Math.max(0,Math.min(1,time/length)));
    if(time>=length+(game?.44:0)){
      this.clock.seek(length);
      if(game)this.game.finish();
      this.onEnd();
    }else this.handle=requestAnimationFrame(this.frame);
  }
  hit(lane,now=performance.now()) {
    if(!this.running||this.mode!=='game')return;
    const delivered=performance.now();
    // DOM timestamps reflect the press, not the end of a long render frame.
    if(!Number.isFinite(now)||now>delivered||now<delivered-250)now=delivered;
    const n=this.game.hit(lane,this.clock.at(now)-this.delay*this.clock.speed,delivered);
    if(n)this.note(n.midi,n.duration/this.clock.speed,n.velocity,(lane+.5)/this.game.laneCount);
  }
  note(midi,length=.56,velocity=.9,lanePosition) {
    this.sound.play(midi,length,velocity);
    this.stage.strike(midi,true,lanePosition);
  }
  // Desktop typing delivers a pulse only. An entire beat including its
  // accompaniment is rendered locally, without needing the typed value.
  tap(now=performance.now()){
    if(this.mode!=='type'||now-this.lastTap<48)return;
    this.lastTap=now;
    const events=this.song.events;
    if(this.next>=events.length)this.next=0;
    const time=events[this.next].time;
    while(this.next<events.length && events[this.next].time-time<.052){
      const n=events[this.next++];
      this.sound.play(n.midi,Math.min(.75,n.duration),n.velocity);
      this.stage.strike(n.midi,n.lead);
    }
    this.onProgress(this.next/events.length);
    if(this.next===events.length)this.onEnd();
  }
}
