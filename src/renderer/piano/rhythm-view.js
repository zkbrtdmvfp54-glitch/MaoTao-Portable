import {bindPlayer} from '../resource-key.js';
const playerScope=bindPlayer();
import { chapters, lessons, markStudy, studyBook, studyScore } from './academy.js';
import { layouts, RhythmRound } from './rhythm.js';
import { makeTrack, pickLane } from './track.js';

const $=id=>document.getElementById(id);
const digits=n=>String(n).padStart(6,'0');
const safeRead=key=>{try{return localStorage.getItem(key);}catch{return null;}};
const safeWrite=(key,value)=>{try{localStorage.setItem(key,String(value));}catch{}};
export function rhythmView({read,save,start,tap,changed,select}) {
  const track=makeTrack($('lanes'));
  let score,round,layout=read('layout','4'),speed=read('tempo',1);
  if(!['2','4','6','staff'].includes(layout))layout='4';
  if(![.8,1,1.2].includes(speed))speed=1;
  let state='intro',judged=-Infinity,best=0,down=[],keys=[];
  let ordinary=null,chapter=0,nextLesson=null;
  const progress=()=>studyBook(read('progress',[]));
  function closeBook(focus=true){
    if($('academy').hidden)return;
    $('academy').hidden=true;
    for(const id of ['game','bar','stage'])$(id).inert=false;
    if(focus)(state==='done'?$('back-game'):$('lessons')).focus({preventScroll:true});
    changed();
  }
  function choose(piece){
    closeBook(false);
    select(piece);
    open(piece);
    $('start').focus({preventScroll:true});
  }
  function showBook(page){
    const book=progress();
    chapter=page??Math.floor((score.drill?.i??book.unlocked)/6);
    $('award-count').textContent='★ '+book.stars+' / '+lessons.length*3;
    $('chapter').textContent='第 '+(chapter+1)+' 章 · '+chapters[chapter][0];
    $('chapter-skill').textContent=chapters[chapter][1];
    $('prev-study').disabled=!chapter;
    $('next-study').disabled=chapter>=chapters.length-1;
    $('studies').replaceChildren();
    for(const lesson of lessons.filter(l=>l.chapter===chapter)){
      const item=book.list[lesson.i], button=document.createElement('button');
      button.dataset.study=String(lesson.i);
      button.disabled=lesson.i>book.unlocked;
      const chosen=lesson.i===(score.drill?.i??book.unlocked);
      button.setAttribute('aria-current',String(chosen));
      button.title='准确率 '+lesson.accuracy+'% · 连击 '+lesson.combo+' · 最佳 '+item.best;
      for(const [tag,value] of [
        ['small',String(lesson.i+1).padStart(2,'0')+'  ·  '+lesson.bpm+' BPM'],
        ['b',lesson.title],
        ['span',item.stars?'★'.repeat(item.stars)+'☆'.repeat(3-item.stars):button.disabled?'未解锁':'开始练习']
      ]){
        const el=document.createElement(tag);el.textContent=value;button.append(el);
      }
      button.onclick=()=>choose(studyScore(lesson));
      $('studies').append(button);
    }
    $('academy').hidden=false;
    for(const id of ['game','bar','stage'])$(id).inert=true;
    ($('studies').querySelector('[aria-current=true]:enabled')||$('studies').querySelector(':enabled')||$('prev-study')).focus({preventScroll:true});
    changed();
  }
  $('lessons').onclick=()=>showBook();
  $('prev-study').onclick=()=>showBook(chapter-1);
  $('next-study').onclick=()=>showBook(chapter+1);
  $('library-mode').onclick=()=>choose(ordinary);
  $('shut').onclick=()=>closeBook();
  $('slow').onclick=()=>{speed=speed===1?.75:1;refresh();};
  function bookKeys(e){
    if($('academy').hidden)return false;
    if(e.key==='Escape'){e.preventDefault();closeBook();}
    if(e.key==='Tab'){
      const els=[...$('academy').querySelectorAll('button:enabled')];
      const next=(els.indexOf(document.activeElement)+(e.shiftKey?-1:1)+els.length)%els.length;
      e.preventDefault();els[next].focus();
    }
    if(e.key==='ArrowLeft'&&chapter>0){e.preventDefault();showBook(chapter-1);}
    if(e.key==='ArrowRight'&&chapter<chapters.length-1){e.preventDefault();showBook(chapter+1);}
    return true;
  }
  const lanes=()=>layout==='staff'?2:Number(layout);
  const recordKey=()=>playerScope.key(['maotao.piano.best',score.id,layout,speed].join('.'));
  function preview(){
    if(state==='intro')track.draw(null,0,performance.now(),true);
  }
  window.addEventListener('resize',preview);
  $('lanes').addEventListener('pointerdown',e=>{
    if(e.button!==0||state!=='playing')return;
    const box=e.currentTarget.getBoundingClientRect();
    const lane=pickLane((e.clientX-box.x)/box.width,(e.clientY-box.y)/box.height,lanes(),layout==='staff');
    if(lane>=0){e.preventDefault();tap(lane,e.timeStamp);}
  });
  function refresh() {
    keys=layout==='staff'?['DF','JK']:[...layouts[layout]];
    best=Number(safeRead(recordKey()))||0;
    const lesson=score.drill;
    const book=progress();
    $('lessons').querySelector('span').textContent=lesson?'换关 · 第 '+(lesson.i+1)+' 关':'琴房闯关  ·  '+book.stars+'/90';
    $('slow').hidden=!lesson;
    $('slow').setAttribute('aria-pressed',String(speed===.75));
    $('slow').textContent=speed===.75?'返回原速':'慢练';
    if(lesson)best=book.list[lesson.i].best;
    $('game-title').textContent=lesson?
      (speed===.75?'慢练 · 仅练习':lesson.lanes+' 键 · 准确率 '+lesson.accuracy+'% · 连击 '+lesson.combo):
      '最佳 '+digits(best);
    $('game-title').title='最佳成绩 '+best;
    $('game').classList.toggle('staff',layout==='staff');
    for(const el of document.querySelectorAll('[data-lanes]'))el.setAttribute('aria-pressed',String(el.dataset.lanes===layout));
    for(const el of document.querySelectorAll('[data-speed]'))el.setAttribute('aria-pressed',String(+el.dataset.speed===speed));
    $('pads').replaceChildren();
    down=Array(lanes()).fill(0);
    keys.forEach((letters,i)=>{
      const button=document.createElement('button');
      button.textContent=letters.split('').join(' / ');
      button.className=i<keys.length/2?'mint':'amber';
      button.setAttribute('aria-label','轨道 '+letters);
      button.onpointerdown=e=>{if(e.button===0){e.preventDefault();tap(i,e.timeStamp);}};
      button.onclick=e=>{if(e.detail===0)tap(i);};
      $('pads').append(button);
    });
    track.reset(lanes(),layout==='staff');preview();changed();
  }
  function setState(next) {
    state=next;
    $('game').dataset.phase=state;
    document.body.classList.toggle('performing',state==='playing');
    window.dispatchEvent(new CustomEvent('maotao:playing',{detail:state==='playing'}));
    $('results').hidden=next!=='done';
    $('pregame').hidden=next==='done';
    $('pads').hidden=next==='done';
    $('tracks').hidden=$('speed').hidden=state!=='intro'||!!score.drill;
    $('game-title').hidden=state==='intro'&&!score.drill;
    $('route').hidden=state!=='intro';
    $('retry').hidden=state!=='paused';
    $('count').textContent='';$('count').hidden=true;
    $('start').textContent=state==='paused'?'继续演奏':'开始';
    $('judge').textContent='连击';
    $('judge').removeAttribute('data-grade');
    $('judge').style.transform='';
    if(next==='intro')$('combo').parentElement.classList.remove('streak');
    judged=-Infinity;
    for(const b of $('pads').children)b.classList.remove('hit');
    changed();
  }
  function open(song) {
    closeBook(false);
    if(!song.drill)ordinary=song;
    score=song;round=null;nextLesson=null;
    layout=song.drill?String(song.drill.lanes):read('layout','4');
    if(!['2','4','6','staff'].includes(layout))layout='4';
    speed=song.drill?1:read('tempo',1);
    if(![.8,1,1.2].includes(speed))speed=1;
    $('game').classList.toggle('study',!!song.drill);
    setState('intro');
    $('points').textContent='000000';$('combo').textContent='0';
    refresh();
  }
  function play() {
    if(state!=='paused')round=new RhythmRound(score,lanes(),speed);
    setState('playing');
    showScore();
  }
  function pause(){if(state==='playing')setState('paused');}
  function showScore(){
    $('points').textContent=digits(round.points);
    $('combo').textContent=round.combo;
    $('combo').parentElement.classList.toggle('streak',round.combo>=10);
  }
  function verdict(value,now,note){
    showScore();
    const label=$('judge');
    label.textContent=({miss:'MISS',wrong:'空按',good:note?.offset<0?'GOOD · 早':'GOOD · 晚',perfect:'PERFECT'})[value];
    label.dataset.grade=value;
    judged=now;
  }
  function hit(i,time,now){
    if(state!=='playing'||i<0||i>=lanes())return null;
    const before=round.strays,missed=round.miss;
    const note=round.hit(i,time);
    $('pads').children[i].classList.add('hit');
    down[i]=now+115;
    track.flash(i,now,!!note);
    if(note)verdict(note.grade,now,note);
    else if(round.miss>missed)verdict('miss',now);
    else if(round.strays!==before)verdict('wrong',now);
    return note;
  }
  function frame(time,now) {
    if(state!=='playing')return;
    if(round.expire(time))verdict('miss',now);
    if(now-judged>530&&$('judge').dataset.grade){
      $('judge').textContent='连击';
      $('judge').removeAttribute('data-grade');
    }
    if(now-judged<230)$('judge').style.transform='scale('+(1+.12*Math.max(0,1-(now-judged)/150))+')';
    for(let i=0;i<lanes();i++)if(down[i]&&down[i]<now){
      down[i]=0;$('pads').children[i].classList.remove('hit');
    }
    const countdown=time<-.08*speed?String(Math.ceil(-time/speed)):'';
    if($('count').textContent!==countdown){
      $('count').textContent=countdown;
      $('count').hidden=!countdown;
    }
    track.draw(round,time,now);
  }
  function finish() {
    if(state!=='playing')return;
    round.expire(Infinity);
    showScore();setState('done');
    $('medal').textContent=round.grade;
    $('finish-label').textContent=round.accuracy===1?'全曲完美':round.bestCombo===round.chart.length?'全连击！':'演奏结束';
    $('score').textContent=round.points+' 分 · 最高连击 '+round.bestCombo;
    $('result-hits').textContent='完美 '+round.perfect+'  ·  不错 '+round.good+'  ·  错过 '+round.miss+
      (round.strays?'  ·  空按 '+round.strays:'');
    const drift=round.medianOffset;
    $('timing').textContent=!round.timing.length?'试试慢练，音符到线时按键':
      '准确率 '+(round.accuracy*100).toFixed(1)+'% · '+(Math.abs(drift)<12?'节奏很稳':(drift>0?'偏晚 ':'偏早 ')+Math.abs(drift)+' ms');
    $('best').textContent=round.points>best?'刷新本机最佳！':'本机最佳 '+best;
    $('back-game').textContent=score.drill?'选关':'换难度';
    $('again').textContent='再来一局';
    if(score.drill){
      const lesson=score.drill;
      if(speed!==1){
        $('finish-label').textContent='慢练完成';
        $('best').textContent='试试原速挑战';
        $('again').textContent='原速上场';
        return;
      }
      const {list,stars}=markStudy(read('progress',[]),lesson,round);
      save('progress',list);
      best=list[lesson.i].best;
      nextLesson=stars?lessons[lesson.i+1]:null;
      $('finish-label').textContent=stars?
        ('★'.repeat(stars)+(nextLesson?'  顺利过关':'  全部通关')):'还差一点';
      $('best').textContent=stars?'最佳 '+best:'需 '+lesson.accuracy+'% · 连击 '+lesson.combo;
      if(nextLesson)$('again').textContent='下一关';
    }else if(round.points>best){best=round.points;safeWrite(recordKey(),best);}
  }
  for(const el of document.querySelectorAll('[data-lanes]'))el.onclick=()=>{
    layout=el.dataset.lanes;save('layout',layout);refresh();
  };
  for(const el of document.querySelectorAll('[data-speed]'))el.onclick=()=>{
    speed=Number(el.dataset.speed);save('tempo',speed);refresh();
  };
  $('start').onclick=()=>start(state==='paused');
  $('retry').onclick=()=>{setState('intro');start(false);};
  $('again').onclick=()=>{
    if(nextLesson){choose(studyScore(nextLesson));return;}
    open(score);start(false);
  };
  $('back-game').onclick=()=>score.drill?showBook():open(score);
  return {open,play,pause,frame,hit,finish,bookKeys,closeBook,
    get state(){return state;},
    get speed(){return speed;},
    get laneCount(){return lanes();},
    lane(code){return /^Key[A-Z]$/.test(code)?keys.findIndex(x=>x.includes(code.slice(3))):-1;}
  };
}
