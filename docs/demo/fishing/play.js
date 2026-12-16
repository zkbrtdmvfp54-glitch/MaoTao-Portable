import { createMeters } from './fishing/meters.js';
import { fishingControls } from './fishing/controls.js';
import { decorate, icon, balance } from './desk-ui.js';
import { readWallet, watchWallet, creditCatch } from '../web-wallet.js';
import { FishingEngine } from './fishing/engine.js';
import { CLOCK, SEASONS, seasonFor } from './fishing/seasons.js';
import { createJournal, fishName, sprite } from './fishing/journal.js';
import { orders, localDay } from './fishing/fishery.js';
import { rodById } from './fishing/rods.js';

const $ = id => document.getElementById(id);
// The host is a same-origin web page. No IPC, logins, cloud saves or desktop permissions.
const hostPage = window.frameElement?.maotaoFishing;
const api = {
  fishingTrade:creditCatch,
  tryRod(id) {
    engine.equipRod(id);
    try { localStorage.setItem('maotao.web.trialRod',engine.rodId); } catch {}
    if (aquarium) showTank(false);
    panel('');
    sync();
    host.focus({preventScroll:true});
  }
};
const engine = new FishingEngine(notify,api);
const meters = createMeters(engine,cast);
const journal = createJournal(engine,api,toast,panel);
const canvas = $('pixelCanvas');
const host = $('island');
const body = document.body;
const controls=fishingControls({
  engine,desktop:false,enterMode,closePanels:()=>panel(''),invalidate:()=>{},
  resize(n) {stage?.setScale(n/100);canvas.style.transform='scale('+n/100+')';return n;}
});
let stage, pixel, pixelRequest, fallback = false, aquarium = false;
let prefs = {}, visible = true, firstFrame = true;
let toastTimer;
let drag, failed = false, disposed = false;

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
  $('places').append(b);
}
function stateChanged() {
  body.dataset.season=engine.islandId;
  body.dataset.time=String(aquarium?engine.tankClock:engine.timeModeIdx);
  body.classList.toggle('is-tank',aquarium);
  hostPage?.update({island:engine.islandId,rod:rodById(engine.rodId).name,flat:fallback,tank:aquarium});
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
}
function panel(next,uid) {
  controls.close();
  if(next) {clearTimeout(toastTimer);$('toast').hidden=true;}
  map(false);
  journal.show(next,uid);
  arrange();

}
function arrange() {
  stage?.guide(controls.framing(journal.current));
}
window.addEventListener('resize',arrange);
function choose(id) {
  if (!engine.autoMode && engine.state==='BITE') {toast('先收完这一竿吧');return;}
  if (aquarium) showTank(false);
  engine.chooseIsland(id);
  panel('');
  sync();
}
function cycle(n) {
  const index = SEASONS.indexOf(seasonFor(engine.islandId));
  choose(SEASONS[(index+n+SEASONS.length)%SEASONS.length].id);
}

function sync() {
  stateChanged();
  controls.changed();
  const p = seasonFor(engine.islandId);
  balance($('fishCoins'),engine.coins);
  $('route').hidden = aquarium || fallback;
  $('back').hidden = !aquarium;
  $('season').querySelector('strong').textContent = p.name;
  $('season').firstElementChild.innerHTML = glyph(p.symbol);
  $('route').style.setProperty('--tint',$('places').children[SEASONS.indexOf(p)].style.getPropertyValue('--tint'));
  Array.from($('places').children).forEach((el,i)=>el.setAttribute('aria-pressed', String(SEASONS[i]===p)));
  $('clock').hidden=!aquarium;
  $('tank').hidden=aquarium;
  $('clock').firstElementChild.innerHTML=glyph(['moon','dusk','sun'][engine.tankClock]);
  $('clock').lastElementChild.textContent=CLOCK[engine.tankClock];
  meters.sync(aquarium);
  $('wallet').classList.toggle('alert',!!engine.pending);
  $('wallet').title=engine.pending?'继续结算':'网页小鱼干 · 免费试用钓鱼竿';
  $('orders').classList.toggle('alert',orders(engine.log).some(o=>engine.log[o.id]>=o.goal&&!engine.log.claimed.includes(o.id)));
  $('feedBar').hidden = !aquarium;
  $('tankCount').textContent = `水族馆　${engine.aquarium.length} / ${engine.maxTankCapacity}`;
  $('tank').setAttribute('aria-pressed',String(aquarium));
  $('exhibit').title=$('tankCount').textContent+' · 布展';
  body.classList.toggle('flat',fallback);
  arrange();
  canvas.hidden=!fallback;
  journal.render();
}
function notify(event) {
  if (event.type==='ROD_EQUIPPED') {
    journal.equipped();
    if (body.classList.contains('ready')) toast('已换上'+event.rod.name);
  }
  if (event.type==='CAST') {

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
let dayCheckAt=0;
function frame(dt,ms) {
  if (disposed || !visible) return false;
  if(ms>=dayCheckAt) {
    dayCheckAt=ms+10000;
    if(!engine.pending && engine.log.day!==localDay()) {engine.refreshDay();sync();}
  }
  if (engine.state==='CAUGHT_SHOW' || (!aquarium && !journal.current && $('map').hidden && !controls.open())) engine.tick(dt);
  meters.update();
  if (fallback) {
    if (pixel) {
      pixel.update(dt);
      pixel.render();
    }
    return false;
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
  clearTimeout(toastTimer);
  $('toast').hidden=true;
  stage?.setTank(yes);
  aquarium = yes;
  if (pixel) pixel.viewMode = yes ? 'aquarium' : 'fishing';
  panel('');
  sync();
}
function exit() {
  if (hostPage) hostPage.leave();
  else location.href='../../#fishing';
}
$('exit').onclick=()=>hostPage?.back?hostPage.back():exit();
$('prev').onclick = ()=>cycle(-1);
$('next').onclick = ()=>cycle(1);
$('season').onclick = ()=>{
  const open = $('map').hidden;
  panel('');
  map(open);
};

$('exhibit').onclick=()=>panel('exhibit');
$('wallet').onclick=()=>panel('gear');
function cast() {
  if (engine.pending) {panel('gear');return;}
  if (engine.full) {panel('bag');return;}
  if (stage) stage.cast();
  else engine.cast();
}
$('assist').onpointerdown=e=>e.stopPropagation();
$('assist').onclick=e=>{
  e.stopPropagation();
  enterMode(true);
};
$('back').onclick = ()=>showTank(false);
$('tank').onclick = ()=>showTank(!aquarium);
$('close').onclick = ()=>panel('');
$('catch').onclick = ()=>panel('bag');
$('clock').onclick=()=>{
  if (!aquarium) return;
  engine.cycleTankClock();
  sync();
};
function enterMode(idle,save=true) {
  release();
  engine.autoMode=idle;
  if (save) engine.save();
  if (aquarium) showTank(false);
  else {panel(''); sync();}
  if (!idle) {
    if (engine.full) panel('bag');
    else if (engine.pending) panel('gear');
  }
}
$('feed').onclick=()=>{
  if(!engine.aquarium.length) {panel('bag');toast('从鱼篓选一尾鱼入展吧');return;}
  if(stage) stage.feed(); else pixel?.spawnFood(320,56);
};
for (const b of document.querySelectorAll('[data-panel]')) {
  b.onclick = ()=>panel(journal.current===b.dataset.panel?'':b.dataset.panel);
}
function release() {
  meters.release();
  drag = undefined;
}
function begin(e) {
  if (e.button!==0 || !e.isPrimary) return;
  if (drag) return;
  if (journal.current || !$('map').hidden || controls.open()) {panel('');return;}
  e.currentTarget.setPointerCapture?.(e.pointerId);
  if (e.currentTarget === host) host.focus({preventScroll:true});
  if (!aquarium && engine.state==='BITE' && !engine.autoMode) {
    engine.reel.holding = true;
  } else if (e.currentTarget !== $('reel')) {
    drag = {x:e.clientX,y:e.clientY,prev:e.clientX,id:e.pointerId,el:e.currentTarget};
  }
}
for (const el of [host,canvas,$('reel')]) el.addEventListener('pointerdown',begin);
$('reel').addEventListener('click',()=>{ if(engine.autoMode) toast('当前为自动收竿'); });
function localPoint(e) {
  const box=host.getBoundingClientRect();
  return [(e.clientX-box.left)/box.width*2-1,(e.clientY-box.top)/box.height*2-1];
}
document.addEventListener('pointermove',e=>{
  meters.move(e);
  stage?.look(...localPoint(e));
  if (!drag || drag.id !== e.pointerId) return;
  if (drag.moving || Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>4) {
    drag.moving=true;
    stage?.rotate((e.clientX-drag.prev)*.01);
    drag.prev=e.clientX;
  }
});
document.addEventListener('pointerup',e=>{
  const start = drag;
  release();
  if (!start || start.moving || start.id!==e.pointerId) return;
  if (aquarium && stage) {
    const fish=stage.tap(...localPoint(e));
    if(fish) panel('exhibit',fish.uid);
  } else if (aquarium && pixel) {
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX-r.left)*canvas.width/r.width, y = (e.clientY-r.top)*canvas.height/r.height;
    const found = pixel.pickAquariumFish(x,y)?.fish;
    if (found) panel('exhibit',found.uid);
    else pixel.spawnFood(x,y);
  } else if (start.el === host) {
    stage?.tap(...localPoint(e));
  }
});
document.addEventListener('pointercancel',release);
document.documentElement.addEventListener('pointerleave',()=>stage?.look(0,0));
window.addEventListener('blur',release);
host.addEventListener('dblclick',()=>{stage?.reset();});
window.addEventListener('keydown',e=>{

  if (e.key==='Escape') {
    if (controls.close()) return;
    if (journal.current || !$('map').hidden) panel('');
    else if (aquarium) showTank(false);
    else exit();
  } else if (controls.open() || e.target?.matches?.('input')) return;
  else if (e.code==='Space' && !aquarium && !journal.current && $('map').hidden && engine.state==='WAITING'
    && (!e.target.closest('button') || e.target===$('cast') || e.target===$('aim'))) {
    e.preventDefault();
    if (!e.repeat) cast();
  } else if ((e.code==='Space' || e.code==='ArrowRight') && engine.state==='BITE' && !aquarium && !journal.current && !e.target.closest('button:not(#cast):not(#aim)')) {
    e.preventDefault();
    if (!engine.autoMode && !e.repeat) engine.reel.holding = true;
  } else if (!e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) engine.onKeyPress();
});
window.addEventListener('keyup',e=>{
  if (e.code==='Space' || e.code==='ArrowRight') engine.reel.holding = false;
});
function walletChanged(state) {
  engine.coins=state.fish;
  balance($('fishCoins'),state.fish);
}
watchWallet(walletChanged);
function appearance() {
  prefs=hostPage?.look() || {coat:'silvertabby', accessory:'crown'};
  engine.coat=prefs.coat;
  stage?.setCat(prefs);
}
function setVisible(on) {
  visible=on;
  if (visible) appearance();
  else release();
  stage?.pause(!visible);
}
function loaded() {
  if (!firstFrame) return;
  firstFrame=false;
  controls.restore();
  $('loading').hidden=true;
  body.classList.add('ready');
  hostPage?.connect({
    setVisible, choose, appearance,
    gear:()=>{if(engine.autoMode)enterMode(false);panel('gear');},
    focusReward(count=1) {
      engine.specialBait+=count;
      engine.save();
      journal.render();
      toast('专注完成，收到新鱼饵');
    }
  });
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
  loaded();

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
  appearance();
  walletChanged(readWallet());
  try { engine.equipRod(localStorage.getItem('maotao.web.trialRod')); } catch {}
  if (engine.pending) engine.trade();
  sync();
  try {
    const {createStage} = await import('./fishing/stage.js');
    stage = createStage(host,prefs,engine,frame,loaded);
    if (!stage) return useFallback();
    if (aquarium) stage.setTank(true);
    arrange();
    host.querySelector('canvas')?.addEventListener('webglcontextlost',useFallback,{once:true});
  } catch (err) {
    console.warn('3D fishing unavailable',err);
    await useFallback();
  }
}
window.addEventListener('pagehide',event=>{
  if (event.persisted) return;
  disposed = true;
  stage?.dispose();
});
init().catch(() => {
  $('loading').textContent='无法加载钓鱼岛，请刷新页面重试。';
  hostPage?.error();
});
