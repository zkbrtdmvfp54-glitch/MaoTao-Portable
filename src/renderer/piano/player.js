import {watchPlayer} from '../resource-key.js';
const playerScope=watchPlayer();
import { decorate } from '../desk-ui.js';
import { createHitMask } from '../fishing/hit-mask.js';
import { sceneControls } from '../scene-controls.js';
import { pianoStage,notes } from './stage.js';
import { paperPiano } from './paper-piano.js';
import { instrument } from './sound.js';
import { loadLibrary, importSong, removeSong } from './library.js';
import { freeKeys, keyName, scores } from './scores.js';
import { rhythmView } from './rhythm-view.js';
import { laneAtX } from './track.js';
import { Performer } from './performer.js';

const $=id=>document.getElementById(id);
const api=window.maotao;
const host=$('stage');
const key='maotao.piano.';
const saveKey=id=>id==='progress'?playerScope.key(key+id):key+id;
function read(id, fallback) {
  try {const value=JSON.parse(localStorage.getItem(saveKey(id)));if(typeof value===typeof fallback)return value;}catch{}
  return fallback;
}
function save(id,value){try{localStorage.setItem(saveKey(id),JSON.stringify(value));}catch{}}
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const time=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
let stage, player, song, pieces, state, drag=null, hintTimer, restoring=null;
let mode='listen',suspended=false,level=clamp(read('volume',61),0,100);
const sound=instrument(level/100);
const width=()=>clamp(Math.round(innerWidth*100/536),60,160);
const mask=createHitMask(api,()=>{
  const value=read('size',0);
  if(value>=60 && value<=160 && Math.abs(width()-value)>1)controls.resize(value);
});
const changed=()=>{mask.invalidate();stage?.wake();};
const observer=new ResizeObserver(changed);
for(const target of document.querySelectorAll('[data-hit],#stage'))observer.observe(target);
const controls=sceneControls(api,mask,{
  readSize:width,close,onWake:changed,
  writeSize(n,actual){
    $('scale').value=n;$('size').textContent=(actual??n)+'%';
    if(actual!=null)save('size',n);
  }
});
const game=rhythmView({read,save,start:startGame,select(piece){
  player.select(piece,'game');
  $('current-song').textContent=piece.title;
  $('song').title=piece.title+' · '+piece.credit+' · '+time(piece.length)+'，点此选曲';
  showPlayState();
},tap:(i,at)=>{sound.unlock();player?.hit(i,at);},changed});

function hint(text,ms=2250) {
  clearTimeout(hintTimer);
  $('hint').textContent=text;$('hint').hidden=!text;
  if(text)hintTimer=setTimeout(()=>{$('hint').hidden=true;},ms);
}
function setLook(menu) {
  if(!menu?.prefs)return;
  state=menu;
  const p=menu.prefs;
  if(p.lightRenderer&&stage&&!stage.flat)recover();
  stage?.setCat(p);
  document.body.classList.toggle('sticker',p.stickerOutline!==false);
  document.body.style.setProperty('--stroke',/^#[0-9a-f]{6}$/i.test(p.stickerOutlineColor||'')?p.stickerOutlineColor:'#efe9dc');
  volume();
  if(p.standbyMode)pause();
}
function volume(){
  const muted=state?.prefs?.sound===false;
  sound.volume(muted?0:level/100);
  $('volume').value=level;
  $('level').textContent=muted?'总静音':level+'%';
}
function unlock(){
  sound.unlock();
  if(state?.prefs?.sound===false)hint('桌宠已静音，可在「系统」里开启声音');
}
function showPlayState() {
  const active=mode==='type'||mode==='free'?!suspended:player?.running;
  const name=active?'暂停':mode==='type'?'开启打字接奏':mode==='free'?'开启自由演奏':mode==='game'?'开始音游':'播放';
  $('play').innerHTML=active?'<svg class="mt-icon" viewBox="0 0 24 24"><path stroke-width="4" d="M8 5v14M16 5v14"/></svg>':
    '<svg class="mt-icon" viewBox="0 0 24 24"><path fill="currentColor" d="M7 4v16l12-8z"/></svg>';
  $('play').setAttribute('aria-label',name);
  $('play').title=name;
}
function pause(){
  if(!player)return;
  if(player.running&&mode==='game')game.pause();
  player.pause();
  suspended=true;
  showPlayState();
}
function startGame(resume=false) {
  if(mode!=='game'||!player||player.running)return;
  unlock();
  hint('');
  suspended=false;
  player.start(resume);
  showPlayState();
}
function toggle(){
  if(!player)return;
  if(player.running || (!suspended && (mode==='type'||mode==='free'))) {pause();return;}
  if(mode==='game'){startGame(game.state==='paused');return;}
  unlock();
  suspended=false;
  if(mode==='listen')player.start();
  showPlayState();
}
function chooseMode(value,notify=true) {
  if(!player)return;
  game.closeBook(false);
  mode=value;
  suspended=false;
  player.select(song,mode);
  document.body.classList.remove('performing');
  document.body.classList.toggle('rhythm',mode==='game');
  if(mode!=='game')window.dispatchEvent(new CustomEvent('maotao:playing',{detail:false}));
  $('game').hidden=mode!=='game';
  if(mode==='game')game.open(song);
  for(const b of document.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===mode));
  if(notify){
    hint(({listen:'轻点播放，听咪弹琴',type:state?.listening?'去打字吧，每敲一下接着弹':'在琴窗内打字，或开启全局输入联动',
      free:'白键 A S D F G H J K L，黑键 W E T Y U O P',game:''})[mode],3150);
    unlock();
  }
  $('current-song').textContent=mode==='free'?'自由弹琴':song.title;
  $('song').title=song.title+' · '+song.credit+' · '+time(song.length)+'，点此选曲';
  showPlayState();changed();
}
function chooseSong(score,autoplay=true){
  song=score;
  save('song',score.id);
  chooseMode(mode==='free'?'listen':mode,false);
  if(autoplay&&mode==='listen')toggle();
}
function onEnd(){
  if(mode==='listen'){
    const next=$('loop').checked?song:pieces[(pieces.indexOf(song)+1)%pieces.length];
    chooseSong(next);
  }else if(mode==='type'){
    const finished=song.title;
    if(!$('loop').checked)chooseSong(pieces[(pieces.indexOf(song)+1)%pieces.length],false);
    hint('弹完啦 · '+finished);
  }
  showPlayState();
}
function library(){
  const list=$('pieces');
  list.replaceChildren();
  for(const [i,item] of pieces.entries()){
    const row=document.createElement('div');
    row.className='piece';
    const b=document.createElement('button');
    b.setAttribute('aria-current',String(item.id===song.id));
    b.title=item.title+' · '+item.credit;
    for(const [tag,label] of [['small',String(i+1).padStart(2,'0')],['b',item.title],['small',item.credit+'　'+time(item.length)]]){
      const span=document.createElement(tag);span.textContent=label;b.append(span);
    }
    b.onclick=()=>{hideSheet();chooseSong(item);};
    row.append(b);
    if(item.local){
      const remove=document.createElement('button');
      remove.className='remove';
      remove.textContent='移除';
      remove.setAttribute('aria-label','移除 '+item.title);
      remove.onclick=async()=>{
        if(remove.textContent==='移除'){
          remove.textContent='确定移除';
          setTimeout(()=>{remove.textContent='移除';},3400);
          return;
        }
        try{
          await removeSong(item);
          pieces=pieces.filter(s=>s!==item);
          if(song===item)chooseSong(pieces[0],false);
          library();
        }catch{$('library-note').textContent='移除失败，请稍后重试';}
      };
      row.append(remove);
    }
    list.append(row);
  }
}
function openSheet(showLibrary) {
  if(!player)return;
  if(!$('sheet').hidden&&$('library').hidden!==showLibrary){hideSheet();return;}
  if(mode==='game'&&player.running)pause();
  restoring=showLibrary?$('song'):$('settings');
  $('title').textContent=showLibrary?'我的曲库 · '+pieces.length+' 首':'钢琴设置';
  $('library').hidden=!showLibrary;$('options').hidden=showLibrary;
  $('sheet').hidden=false;
  if(showLibrary){
    library();$('pieces').querySelector('[aria-current=true]')?.scrollIntoView({block:'nearest'});
    $('library-note').textContent='曲谱只保存在本机，支持 .mid 和 .midi';
  }else $('tips').textContent=mode==='game'?'下落音符抵达金线时按键。双排模式中蓝色按 D 或 F，金色按 J 或 K。空格暂停，按键偏晚可将校准向右调。':'按住 Shift 拖动旋转，Ctrl + 滚轮缩放。听曲时按空格暂停。接奏模式只接收敲击信号。';
  if(stage?.flat&&mode!=='game')$('tips').textContent='轻量琴房 · 点按琴键试音，Ctrl + 滚轮缩放，听曲时按空格暂停。';
  hint('');$('done').focus({preventScroll:true});changed();
}
function hideSheet(){
  if($('sheet').hidden)return;
  $('sheet').hidden=true;
  restoring?.focus({preventScroll:true});changed();
}
function close(){
  pause();
  if(api?.closeFishing)api.closeFishing();else window.close();
}
function recover(){
  if(stage?.flat)return;
  try{stage?.dispose();}catch{}
  $('bubbles').replaceChildren();
  stage=paperPiano(host,state?.prefs||{},mask,notes($('bubbles'),state?.prefs||{}));
  if(player)player.stage=stage;
  $('show').hidden=$('reset').hidden=true;
  mask.invalidate();
}
function showcase(){
  hideSheet();
  if(mode==='game'&&player?.running)pause();
  stage?.showcase();
}

function bind() {
  $('play').onclick=toggle;
  $('settings').onclick=()=>openSheet(false);
  $('song').onclick=()=>openSheet(true);
  $('done').onclick=hideSheet;
  $('reset').onclick=()=>{stage.reset();hideSheet();};
  $('home').onclick=close;
  $('show').onclick=showcase;
  $('volume').oninput=()=>{
    level=$('volume').valueAsNumber;
    save('volume',level);volume();
  };
  $('volume').onchange=()=>{unlock();if(!player.running)player.note(64);};
  $('calibration').value=clamp(read('delay',0),-160,160);
  $('calibration').oninput=()=>{
    const n=$('calibration').valueAsNumber;
    player.delay=n/1000;
    $('latency').textContent=n+' ms';
    save('delay',n);
  };
  $('calibration').oninput();
  for(const id of ['notes','loop']){
    const box=$(id);
    box.checked=read(id,id==='notes');
    box.onchange=()=>{
      save(id,box.checked);
      if(id==='notes')$('bubbles').hidden=!box.checked;
    };
  }
  $('bubbles').hidden=!$('notes').checked;
  for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{
    hideSheet();
    if(mode!==b.dataset.mode)chooseMode(b.dataset.mode);
    else if(mode==='listen')toggle();
    else if(mode==='type'||mode==='free')hint(mode==='type'?'每敲一下，咪弹下一个音':'点击琴键，或用 A 到 L 演奏');
  };
  $('import').onclick=()=>{$('file').click();};
  $('file').onchange=async()=>{
    const file=$('file').files?.[0];
    if(!file)return;
    $('file').value='';
    $('import').disabled=true;
    try{
      const imported=await importSong(file,pieces);
      if(!pieces.includes(imported))pieces.push(imported);
      hideSheet();
      chooseSong(imported,false);
      hint('已加入曲库 · '+imported.title);
    }catch(e){$('library-note').textContent=String(e.message).slice(0,64);}
    finally{$('import').disabled=false;}
  };
  window.addEventListener('keydown',keyDown);
  window.addEventListener('blur',()=>{
    drag=null;
    if(mode==='game'&&player.running)pause();
  });
  window.addEventListener('pointerdown',e=>{
    sound.unlock();
    if(!$('sheet').hidden && e.target.closest('#stage')){hideSheet();e.stopPropagation();}
  },true);
  window.addEventListener('visibilitychange',()=>{
    if(document.hidden){if(player.running)pause();else sound.hush();}
  });
  api?.onAction?.(action=>{if(action==='spin')showcase();});
  // On a focused piano the DOM handles keys. Only the anonymous activity
  // event from the native hook may advance a score in other applications.
  api?.onFishingActivity?.(()=>{
    if(mode==='type'&&!document.hasFocus()&&$('sheet').hidden&&!suspended&&!document.hidden)player.tap();
  });
}
function keyDown(e) {
  if(game.bookKeys(e))return;
  if(e.key==='Escape'){
    e.preventDefault();
    if(!$('sheet').hidden)hideSheet();
    else if(mode==='game'&&player.running)pause();
    else if(mode==='game')chooseMode('listen',false);
    else close();
    return;
  }
  if(!$('sheet').hidden){
    if(e.key==='Tab'){
      const els=[...$('sheet').querySelectorAll('button,input')].filter(el=>!el.disabled&&el.getClientRects().length);
      if(!els.length)return;
      const next=(els.indexOf(document.activeElement)+(e.shiftKey?-1:1)+els.length)%els.length;
      e.preventDefault();els[next].focus();
    }
    return;
  }
  if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing||e.repeat)return;
  if(e.code==='Space'&&e.target.closest?.('#route,#results,#pregame')&&!player.running)return;
  if(e.code==='Space'&&(mode==='listen'||mode==='game')){
    e.preventDefault();toggle();return;
  }
  if(mode==='type'&&!suspended && (e.key.length===1||['Enter','Backspace'].includes(e.key))){
    if(e.code==='Space'||e.code==='Enter')e.preventDefault();
    sound.unlock();player.tap();
  }else if(mode==='free'&&!suspended){
    const index=freeKeys.indexOf(e.code);
    if(index<0)return;
    e.preventDefault();sound.unlock();player.note(60+index);hint(keyName(60+index),400);
  }else if(mode==='game'&&player.running){
    const lane=game.lane(e.code);
    if(lane<0)return;
    e.preventDefault();player.hit(lane,e.timeStamp);
  }
}
function hit(e){
  const r=host.getBoundingClientRect();
  return stage?.pick((e.clientX-r.left)*2/r.width-1,1-(e.clientY-r.top)*2/r.height);
}
host.onpointerdown=e=>{
  if(!stage||e.button!==0)return;
  const note=hit(e);
  if(note!=null&&mode==='game'&&player?.running){
    // The visible piano is also playable with a pointer. A hit here must
    // not start a native window drag or trigger a second press on release.
    const r=host.getBoundingClientRect();
    const lane=laneAtX((e.clientX-r.left)/r.width,game.laneCount,$('game').classList.contains('staff'));
    if(lane>=0){e.preventDefault();player.hit(lane,e.timeStamp);}
    return;
  }
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,prev:e.clientX,turn:e.shiftKey&&mode!=='game',note,moved:false};
  host.setPointerCapture(e.pointerId);
  if(note!=null&&!drag.turn&&mode!=='game'&&(!suspended||mode==='listen')){
    if(mode==='type')player.tap();else player.note(note);
  }
};
host.onpointermove=e=>{
  if(!stage)return;
  if(!drag){
    host.style.cursor=hit(e)!=null?'pointer':'grab';
    return;
  }
  if(e.pointerId!==drag.id)return;
  if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<4)return;
  drag.moved=true;
  if(drag.turn){stage.move((e.clientX-drag.prev)*.013);drag.prev=e.clientX;return;}
  if(mode==='free'&&drag.note!=null&&!suspended){
    const n=hit(e);
    if(n!=null&&n!==drag.note){drag.note=n;player.note(n);}
    return;
  }
  controls.move();drag=null;
};
host.onpointerup=e=>{
  if(drag?.id!==e.pointerId)return;
  if(!drag.moved&&drag.note==null&&!drag.turn)stage.pet();
  drag=null;
};
host.onpointercancel=()=>{drag=null;};
window.addEventListener('pagehide',()=>{
  clearTimeout(hintTimer);observer.disconnect();player?.pause();sound.dispose();stage?.dispose();
});
async function init(){
  decorate();
  api?.onMenuState?.(setLook);
  const lessonsOnly=new URLSearchParams(location.search).get('practice')==='academy';
  const [look,library]=await Promise.all([api?.getMenuState?.()||{prefs:{}},lessonsOnly?scores.slice():loadLibrary()]);
  pieces=library;
  setLook(state||look);
  if(state?.prefs?.lightRenderer)recover();
  else try{
    stage=pianoStage(host,state?.prefs||{},mask,$('bubbles'));
    host.querySelector('canvas')?.addEventListener('webglcontextlost',e=>{
      e.preventDefault();recover();
    },{once:true});
  }catch(err){
    console.warn('切换到轻量钢琴',err);
    recover();
  }
  const last=read('song','canon');
  song=pieces.find(s=>s.id===last)||scores[0];
  player=new Performer({sound,stage,game,onEnd,onProgress:p=>{$('progress').style.transform='scaleX('+p+')';}});
  bind();
  chooseMode(lessonsOnly?'game':'listen',false);
  if(lessonsOnly)$('lessons').click();
  // Load the bundled samples while the player is reading the toolbar.
  // Audio is only resumed by a user gesture.
  sound.prepare();
}
init().catch(error=>{
  console.error(error);
  $('failure').hidden=false;
  $('reload').onclick=()=>location.reload();
  $('leave').onclick=close;
  const fallback=document.createElement('canvas');
  fallback.width=fallback.height=1;
  host.append(fallback);mask.invalidate();mask.send(fallback,performance.now());
});
