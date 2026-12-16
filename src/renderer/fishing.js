import { decorate, icon, balance } from './desk-ui.js';
import { FISHING_KEY, NEON_UNLOCK_KEY, hasKeyboardReward } from './chromatic-keyboard.js';
import { FishingEngine } from './fishing/engine.js';
import { CLOCK, SEASONS, seasonFor } from './fishing/seasons.js';
import { createJournal, fishName, sprite } from './fishing/journal.js';
import { orders, localDay } from './fishing/fishery.js';
import { createHitMask } from './fishing/hit-mask.js';

const $ = id => document.getElementById(id);
const api = window.maotao;
const engine = new FishingEngine(notify,api);
const journal = createJournal(engine,api,toast,panel);
const mask = createHitMask(api);
const canvas = $('pixelCanvas');
const host = $('island');
const body = document.body;
let stage, pixel, pixelRequest, fallback = false, aquarium = false;
let prefs = {}, focusDone, listening = false;
let lastActivity = performance.now(), toastTimer, lastSecond = -1;
let drag, locked = false, failed = false, disposed = false;

const glyphs = {
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
  dusk:'M3 17h18M7 21h10M6 17a6 6 0 0 1 12 0M12 3v4M3 8l2 2m14 0 2-2',
  sprout:'M12 21v-7Q11 4 21 4q0 10-9 10ZM12 17Q3 17 3 9q8-1 9 8Z',
  maple:'M3 15Q3 5 21 4q0 18-15 15Zm-1 7L15 10',
  basket:'M5 10h14l2 10q-9 3-18 0L5 10ZM4 7h16v3H4ZM8 7a4 4 0 0 1 8 0m-8 7 8 4m0-4-8 4',
  rod:'M3 21 16 5q2-3 5 0v10m0 2a2 2 0 0 1-4 0v-1M8 15a3 3 0 1 0 4-4'
};
const glyph = name => glyphs[name] ? `<svg class="mt-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${glyphs[name]}"/></svg>` : icon(name);
decorate();
for (const cls of ['rod','basket']) document.querySelector('.'+cls).innerHTML = glyph(cls);
for (const [index,p] of SEASONS.entries()) {
  const b = document.createElement('button');
  b.innerHTML = `<i>${glyph(p.symbol)}</i>${p.name}`;
  b.style.setProperty('--tint',['#26735b','#5654b6','#c15f20','#1f82a4'][index]);
  b.onclick = () => choose(p.id);
  $('map').append(b);
}
function wake() {
  lastActivity = performance.now();
  if (body.classList.contains('quiet')) {
    body.classList.remove('quiet');
    mask.invalidate();
  }
}
function toast(text) {
  clearTimeout(toastTimer);
  $('toast').textContent = text;
  $('toast').hidden = false;
  toastTimer = setTimeout(()=>{ $('toast').hidden = true; },2200);
}
function map(open) {
  $('map').hidden = !open;
  $('season').setAttribute('aria-expanded',String(open));
  mask.invalidate();
}
function panel(next,uid) {
  map(false);
  journal.show(next,uid);
  arrange();
  wake();
  mask.invalidate();
}
function arrange() {
  const left = $('journal').getBoundingClientRect().right + 4;
  const right = document.querySelector('nav').getBoundingClientRect().left - 3;
  stage?.guide(journal.current && right-left >= 134 ? {
    center:(left+right)/(2*innerWidth), space:(right-left)/innerWidth
  } : null);
}
window.addEventListener('resize',arrange);
function choose(id) {
  if (engine.state==='BITE') {toast('先收完这一竿吧');return;}
  engine.chooseIsland(id);
  panel('');
  sync();
}
function cycle(n) {
  const index = SEASONS.indexOf(seasonFor(engine.islandId));
  choose(SEASONS[(index+n+SEASONS.length)%SEASONS.length].id);
}

function sync() {
  const p = seasonFor(engine.islandId);
  balance($('fishCoins'),engine.coins);
  $('route').hidden = aquarium || fallback;
  $('back').hidden = !aquarium;
  $('season').querySelector('strong').textContent = p.name;
  $('season').firstElementChild.innerHTML = glyph(p.symbol);
  $('route').style.setProperty('--tint',$('map').children[SEASONS.indexOf(p)].style.getPropertyValue('--tint'));
  Array.from($('map').children).forEach((el,i)=>el.setAttribute('aria-pressed', String(SEASONS[i]===p)));
  $('clock').firstElementChild.innerHTML = glyph(['moon','dusk','sun'][engine.timeModeIdx]);
  $('clock').lastElementChild.textContent = CLOCK[engine.timeModeIdx];
  $('auto').setAttribute('aria-checked', String(engine.autoMode));
  $('auto').lastElementChild.textContent = engine.autoMode ? '自动' : '手动';
  $('wait').hidden = aquarium || engine.state!=='WAITING';
  const ready=engine.state==='WAITING' && !engine.full && !engine.casted && !engine.pending;
  $('cast').hidden=!ready&&!engine.full&&!engine.pending;
  $('cast').textContent=engine.pending?'结算':engine.full?'整理鱼篓':'抛竿';
  $('aim').hidden=!ready;
  $('status').hidden=ready;
  $('status').textContent=engine.pending?'待结算':engine.full?'已满':engine.precision?'精准落点':'等鱼中';
  $('seconds').hidden=engine.full||!!engine.pending;
  $('wait').querySelector('.track').hidden=ready||engine.full||!!engine.pending;
  $('wallet').classList.toggle('alert',!!engine.pending);
  $('wallet').title=engine.pending?'继续结算':'打开小鱼干衣柜 · 钓鱼竿';
  $('orders').classList.toggle('alert',orders(engine.log).some(o=>engine.log[o.id]>=o.goal&&!engine.log.claimed.includes(o.id)));
  $('feedBar').hidden = !aquarium;
  $('tankCount').textContent = `水族馆　${engine.aquarium.length} / ${engine.maxTankCapacity}`;
  $('tank').setAttribute('aria-pressed',String(aquarium));
  $('reel').hidden = aquarium || engine.state!=='BITE';
  $('catch').hidden = aquarium || engine.state!=='CAUGHT_SHOW';
  $('biteText').textContent = engine.autoMode ? '上钩了！正在自动收竿' : '按住向右，松开向左，跟住小鱼';
  $('assist').hidden=engine.autoMode;
  body.classList.toggle('flat',fallback);
  canvas.hidden=!fallback;
  journal.render();
  lastSecond = -1;
  mask.invalidate();
}
function notify(event) {
  if (event.type==='ROD_EQUIPPED') {
    journal.equipped();
    if (body.classList.contains('ready')) toast('已换上'+event.rod.name);
  }
  if (event.type==='CAST') {
    if (event.precise) toast('命中鱼群 · 稀有率提升');
    wake();
  }
  if (event.type==='TRADE') toast(event.message);
  if (event.type==='TANK_CHANGED') toast(event.action==='added'?'已放入展缸':'已撤展，保留在鱼篓');
  if (event.type==='FEATURED') toast(engine.featured?'主展鱼已游到前排':'已取消主展');
  if (event.type==='FAVORITE') toast(event.fish.favorite?'已珍藏，出售时会保留':'已取消珍藏');
  if (event.type === 'KEY_ONLY' || event.type === 'KEY_BOOST') return;
  if (event.type === 'BITE_START' || event.type === 'CAUGHT') {
    clearTimeout(toastTimer);
    $('toast').hidden = true;
  }
  if (event.type === 'CAUGHT') {
    const f = event.fish;
    const info = document.createElement('div'), weight = document.createElement('small');
    info.textContent = fishName(f);
    const tag=event.isNewDex?'新发现':event.newRecord?'新纪录':'';
    const streak=event.isManual && engine.streak>1?engine.streak+' 连竿':'';
    weight.textContent=[tag,event.perfect?'完美':'',streak,f.weightKg+' kg'].filter(Boolean).join(' · ');
    if (!event.saved) toast('存档空间不足，本次收获尚未保存');
    info.append(weight);
    $('catch').replaceChildren(sprite(f.speciesId,f.variant),info);
    stage?.pet();
  }
  if (event.type === 'TANK_FULL') toast('水族馆已满，先移出一尾鱼吧');
  if (event.type === 'BITE_MISSED') toast('小鱼溜走了，再试一次吧');
  sync();
}
const waitTrack = $('wait').querySelector('.track b');
const pullTrack = $('reel').querySelector('.track b');
const aim=$('aim').firstElementChild;
let dayCheckAt=0;
function frame(dt,ms) {
  if (disposed) return false;
  if(ms>=dayCheckAt) {
    dayCheckAt=ms+10000;
    if(!engine.pending && engine.log.day!==localDay()) {engine.refreshDay();sync();}
  }
  if (engine.autoMode || engine.state==='CAUGHT_SHOW' ||
      (!aquarium && !journal.current && $('map').hidden)) engine.tick(dt);
  if (!aquarium && engine.state==='WAITING') {
    if (!$('aim').hidden) {
      aim.style.left=(engine.aim*100)+'%';
      $('cast').classList.toggle('precise',engine.inTarget);
    }
    const n = Math.max(0,Math.ceil(engine.waitRemaining));
    if (n !== lastSecond) {
      $('seconds').textContent = n+'s';
      lastSecond = n;
    }
    waitTrack.style.transform = `scaleX(${1-engine.waitRemaining/engine.waitMax})`;
  } else if (!aquarium && engine.state==='BITE') {
    const r = engine.reel;
    $('zone').style.width = r.barWidth+'%';
    $('zone').style.left = r.barPos+'%';
    $('target').style.left = r.fishPos+'%';
    pullTrack.style.transform = `scaleX(${Math.max(0,r.progress)})`;
    $('reel').classList.toggle('aligned',r.inZone);
  }
  if (fallback) {
    if (pixel) {
      pixel.update(dt);
      pixel.render();
      mask.send(canvas,ms);
    }
    return false;
  }
  if (ms-lastActivity > 3200 && !drag && !journal.current && $('map').hidden &&
      !body.classList.contains('quiet') && !document.querySelector('button:focus-visible')) {
    body.classList.add('quiet');
    mask.invalidate();
  }
  return true;
}
async function loadPixel() {
  if (!pixelRequest) {
    pixelRequest = import('./fishing/aquarium.js').then(({StudioPixelRenderer})=>{
      pixel = new StudioPixelRenderer(canvas,engine);
    });
  }
  await pixelRequest;
}
async function showTank(yes) {
  if (fallback && yes) await loadPixel();
  stage?.setTank(yes);
  aquarium = yes;
  if (pixel) pixel.viewMode = yes ? 'aquarium' : 'fishing';
  panel('');
  sync();
}
function exit() {
  if (api?.closeFishing) api.closeFishing();
  else if (history.length > 1) history.back();
  else window.close();
}
$('prev').onclick = ()=>cycle(-1);
$('next').onclick = ()=>cycle(1);
$('season').onclick = ()=>{
  const open = $('map').hidden;
  panel('');
  map(open);
};
$('exit').onclick = exit;
$('exhibit').onclick=()=>panel('exhibit');
$('wallet').onclick=()=>engine.pending||!api?.openWardrobe?panel('gear'):api.openWardrobe('rod');
function cast() {
  if (engine.pending) {panel('gear');return;}
  if (engine.full) {panel('bag');return;}
  if (stage) stage.cast();
  else engine.cast();
}
$('cast').onclick=cast;
$('assist').onpointerdown=e=>e.stopPropagation();
$('assist').onclick=e=>{
  e.stopPropagation();
  engine.autoMode=true;
  engine.save();
  sync();
};
$('back').onclick = ()=>showTank(false);
$('tank').onclick = ()=>showTank(!aquarium);
$('close').onclick = ()=>panel('');
$('catch').onclick = ()=>panel('bag');
$('clock').onclick = ()=>{
  engine.timeModeIdx = (engine.timeModeIdx+1)%CLOCK.length;
  engine.save();
  sync();
};
$('auto').onclick = ()=>{
  engine.autoMode = !engine.autoMode;
  engine.save();
  sync();
  toast(engine.autoMode ? '已开启自动收竿' : '上钩后按住水面或空格，跟住小鱼');
};
$('feed').onclick=()=>{
  if(!engine.aquarium.length) {panel('bag');toast('从鱼篓选一尾鱼入展吧');return;}
  if(stage) stage.feed(); else pixel?.spawnFood(320,56);
};
for (const b of document.querySelectorAll('[data-panel]')) {
  b.onclick = ()=>panel(journal.current===b.dataset.panel?'':b.dataset.panel);
}
function release() {
  engine.reel.holding = false;
  drag = undefined;
  if (locked) api?.fishingHold?.(false);
  locked = false;
}
function hold(e) {
  e.currentTarget.setPointerCapture?.(e.pointerId);
  locked = true;
  api?.fishingHold?.(true);
}
function begin(e) {
  if (e.button!==0) return;
  if (journal.current || !$('map').hidden) { panel('');return; }
  hold(e);
  if (!aquarium && engine.state==='BITE' && !engine.autoMode) {
    engine.reel.holding = true;
  } else if (e.currentTarget !== $('reel')) {
    drag = {x:e.clientX,y:e.clientY,id:e.pointerId,el:e.currentTarget};
  }
}
for (const el of [host,canvas,$('reel')]) el.addEventListener('pointerdown',begin);
$('reel').addEventListener('click',()=>{ if(engine.autoMode) toast('当前为自动收竿'); });
document.addEventListener('pointermove',e=>{
  wake();
  stage?.look(e.clientX/innerWidth*2-1,e.clientY/innerHeight*2-1);
  if (drag && e.pointerId === drag.id && Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>4) {
    if (!api?.endDragFishing) drag.el.releasePointerCapture?.(drag.id);
    release();
    api?.dragFishing?.();
  }
});
document.addEventListener('pointerup',e=>{
  const start = drag;
  api?.endDragFishing?.();
  release();
  if (!start || start.id!==e.pointerId) return;
  if (aquarium && stage) {
    const fish=stage.tap(e.clientX/innerWidth*2-1,e.clientY/innerHeight*2-1);
    if(fish) panel('exhibit',fish.uid);
  } else if (aquarium && pixel) {
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX-r.left)*canvas.width/r.width, y = (e.clientY-r.top)*canvas.height/r.height;
    const found = pixel.pickAquariumFish(x,y)?.fish;
    if (found) panel('exhibit',found.uid);
    else pixel.spawnFood(x,y);
  } else if (start.el === host) {
    stage?.tap(e.clientX/innerWidth*2-1,e.clientY/innerHeight*2-1);
  }
});
document.addEventListener('pointercancel',()=>{api?.endDragFishing?.();release();});
document.addEventListener('pointerdown',wake);
document.documentElement.addEventListener('pointerleave',()=>stage?.look(0,0));
window.addEventListener('blur',release);
window.addEventListener('contextmenu',e=>{
  e.preventDefault();
  wake();
  api?.openMenu?.();
});
host.addEventListener('wheel',e=>{
  stage?.rotate(-e.deltaY*.00092);
  mask.invalidate();
},{passive:true});
host.addEventListener('dblclick',()=>{stage?.reset();mask.invalidate();});
window.addEventListener('keydown',e=>{
  wake();
  if (e.key==='Escape') {
    if (journal.current || !$('map').hidden) panel('');
    else if (aquarium) showTank(false);
    else exit();
  } else if (e.code==='Space' && !aquarium && !journal.current && $('map').hidden && engine.state==='WAITING'
    && (!e.target.closest('button') || e.target===$('cast'))) {
    e.preventDefault();
    if (!e.repeat) cast();
  } else if ((e.code==='Space' || e.code==='ArrowRight') && engine.state==='BITE' && !aquarium && !journal.current) {
    e.preventDefault();
    if (!engine.autoMode && !e.repeat) engine.reel.holding = true;
  } else if (!e.repeat && !listening) engine.onKeyPress();
});
window.addEventListener('keyup',e=>{
  if (e.code==='Space' || e.code==='ArrowRight') engine.reel.holding = false;
});
window.addEventListener('storage',e=>{
  if (e.key===NEON_UNLOCK_KEY) journal.render();
  if (e.key!==FISHING_KEY || !e.newValue) return;
  try {
    const saved = JSON.parse(e.newValue);
    if (typeof saved?.autoMode==='boolean') {
      engine.autoMode = saved.autoMode;
      sync();
    }
  } catch {}
});
function desktop(s) {
  if (!s) return;
  listening = !!s.listening && !!api?.onFishingActivity;
  if (s.prefs) {
    prefs = s.prefs;
    engine.coat = prefs.coat || 'maotao';
    stage?.setCat(prefs);
  }
  if (s.wardrobe) engine.equipRod(s.wardrobe.rod);
  if (Number.isFinite(s.wardrobe?.fish) && s.wardrobe.fish!==engine.coins) {
    engine.coins = s.wardrobe.fish;
    balance($('fishCoins'),engine.coins);
    mask.invalidate();
  }
  const count = s.pomodoro?.rounds;
  if (Number.isFinite(count)) {
    if (count > focusDone) {
      engine.specialBait += count-focusDone;
      engine.save();
      journal.render();
      toast('专注完成，收到新鱼饵');
    }
    focusDone = count;
  }
  journal.setOwned(hasKeyboardReward(s));
}
async function useFallback() {
  if (failed || disposed) return;
  failed = true;
  await loadPixel();
  pixel.viewMode=aquarium?'aquarium':'fishing';
  stage?.dispose();
  stage = null;
  fallback = true;
  sync();
  wake();
  toast('3D 暂不可用，已切换为像素钓鱼');
  let prev = performance.now();
  function animate(now) {
    if (disposed) return;
    if (now-prev>=1000/30) {
      frame(Math.min(.1,(now-prev)/1000),now);
      prev = now;
    }
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
}
async function init() {
  let lastState;
  api?.onMenuState?.(s=>{lastState=s;desktop(s);});
  api?.onFishingActivity?.(()=>engine.onKeyPress(true));
  if (api?.getMenuState) {
    const state = await api.getMenuState().catch(()=>null);
    desktop(lastState || state);
  }
  if (engine.pending) engine.trade();
  sync();
  try {
    const {createStage} = await import('./fishing/stage.js');
    stage = createStage(host,prefs,engine,frame,(c,ms,moving,settled)=>{
      if (settled) mask.invalidate();
      mask.send(c,ms,moving);
      if (!body.classList.contains('ready')) {
        body.classList.add('ready');
        wake();
      }
    });
    if (!stage) return useFallback();
    if (aquarium) stage.setTank(true);
    host.querySelector('canvas')?.addEventListener('webglcontextlost',useFallback,{once:true});
  } catch (err) {
    console.warn('3D fishing unavailable',err);
    await useFallback();
  }
}
window.addEventListener('pagehide',()=>{
  disposed = true;
  stage?.dispose();
});
init();
