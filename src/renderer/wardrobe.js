import { CATALOG } from './wardrobe-catalog.js';
import { createViewer } from './fishing/turntable.js';
import { createTurntable } from './desk-preview.js';
import { balance, decorate, icon, token } from './desk-ui.js';
import { equipKeyboard, studioId } from './keyboard-designs.js';
import { keyboardReward, watchKeyboardReward } from './chromatic-keyboard.js';

const api = window.maotao;
const $ = id => document.getElementById(id);
const PRESETS_KEY = 'maotao_local_outfit_presets_v1';
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const stage = $('wd-preview-stage');
const spin = document.querySelector('[data-turn="spin"]');
const turn = createTurntable(stage);
const rodStage = $('wd-rod-stage');
const rods = createViewer(rodStage,spin,document.querySelector('[data-turn="home"]'));
let stateCache = null, currentSlot = 'head', filter = 'all', tryonMode = false;
let previewItem, previewCat, focusReturn, buying = false;
let orbit, drag, spinning = false;
let reward = keyboardReward();
const dyeSlot = slot => slot === 'head' || slot === 'neck';
const isWear = slot => dyeSlot(slot) || slot === 'mouth' || slot === 'aura';
const names = Object.fromEntries([...document.querySelectorAll('[data-slot]')].map(el=>[el.dataset.slot,el.querySelector('span').textContent]));
const equipped = p => ({head:p.accessory || 'none',neck:p.neckAccessory || 'none',
  mouth:p.mouthAccessory || 'none',aura:p.ambientEffect || 'none',desk:p.keyboardNeon?'neon':p.keyboardStyle || 'cream',
  mouse:p.mouseStyle || 'classic',gamepad:p.gamepadStyle || 'cream',mug:p.mugStyle || 'auto'});
function info(slot,item) {
  const key = slot+':'+item.id;
  const selected = slot==='rod' ? (stateCache.wardrobe?.rod || 'sprout')===item.id : equipped(stateCache.prefs)[slot] === item.id;
  const unlocked = (stateCache.wardrobe?.unlocked || []).includes(key);
  const redeemed = item.limitedUntil && (selected || unlocked || localStorage.getItem('maotao.xmasDeskRedeemed')==='1');
  const limited = Boolean(item.limitedUntil && !redeemed);
  const expired = limited && Date.now()>Date.parse(item.limitedUntil+'T23:59:59');
  const achievement = item.achievement === 'chromatic';
  const owned = !expired && (unlocked || selected || (achievement ? reward.owned : !limited && !item.price));
  const requiresDex = achievement && !owned && !reward.complete;
  const active = slot === 'head' && customHat ? customHat === item.id
    : slot === 'desk' && customBoard ? customBoard === item.id : selected;
  const inUse = active && (slot !== 'mug' || stateCache.prefs.showMug !== false);
  return {key, id:item.id, item, slot, limited, expired, owned, inUse, achievement, requiresDex};
}
let customBoard, customHat;
function readDesign() {
  customBoard = false; customHat = null;
  try {
    const data=JSON.parse(localStorage.getItem(window.MaoDesign.key))?.data;
    if(data && !data.nativeBoard) customBoard=studioId(data) || 'diy';
    if(data && !data.boardOnly && !data.nativeHat) customHat=window.MaoDesign.decode(window.MaoDesign.encode(data),[]).hat;
  } catch {}
}
readDesign();
function syncSelection(slot) {
  if(slot==='head')window.MaoDesign.useNativeHat();
  else if(slot!=='desk')return;
  readDesign();
}
function getCurrentColorId() {
  const p=stateCache.prefs;
  return (currentSlot==='neck'?p.neckColor:p.accessoryColor)||'auto';
}
function renderEquippedBar(p) {
  const active=equipped(p);
  if(customHat)active.head=customHat;
  if(customBoard)active.desk=customBoard;
  $('wd-equipped-bar').innerHTML='<span>当前搭配</span>'+['head','neck','mouth','aura','desk','mouse','gamepad','mug']
    .filter(slot=>!isWear(slot)||active[slot]!=='none').map(slot=>{
    const id=active[slot];
    const label = slot==='desk' && id==='diy' ? '我的键盘' : slot==='mug' && p.showMug===false ? '摆件已隐藏'
      : CATALOG[slot]?.find(x=>x.id===id)?.name || names[slot];
    const remove=isWear(slot)&&id!=='none'?'<button data-unequip="'+slot+'" aria-label="摘下'+label+'">×</button>':'';
    return '<div class="wd-eq-chip"><button data-jump="'+slot+'" title="'+names[slot]+' · '+label+'">'+icon(slot==='head'?'crown':slot)+'<span>'+label+'</span></button>'+remove+'</div>';
  }).join('');
}
function selectSlot(slot) {
  currentSlot=slot;
  filter='all';
  document.querySelectorAll('#wd-slots .wd-slot').forEach(b=>b.classList.toggle('active', b.dataset.slot===slot));
  if (!isWear(slot) && tryonMode) setTryon(false);
  $('wd-grid-wrap').scrollTop=0;
  renderGrid();
}

let lastGrid = '', lastHeader = '';
function renderGrid() {
  if (!stateCache) return;
  const p=stateCache.prefs, w=stateCache.wardrobe||{};
  balance($('wd-fish'),w.fish);
  const items=CATALOG[currentSlot]||[];
  const looks=items.map(item=>info(currentSlot,item));
  const header=JSON.stringify([equipped(p),p.showMug,customBoard,customHat]);
  if (header!==lastHeader) { renderEquippedBar(p); lastHeader=header; }
  const key=JSON.stringify([currentSlot,filter,header,w.rod,w.unlocked,getCurrentColorId(),p.numpad,p.leftMouse,tryonMode,p.keyboardCustom,
    currentSlot==='desk' && [reward.count,reward.owned]]);
  if (key===lastGrid) return;
  lastGrid=key;
  const wear=isWear(currentSlot), presets=currentSlot==='presets';
  const count=looks.filter(x=>x.owned).length;
  $('wd-heading').textContent=names[currentSlot];
  $('wd-summary').textContent=presets?'保存在本机':count+' / '+items.length+' 已拥有';
  $('btn-tryon-toggle').hidden=!wear;
  $('wd-workshop').hidden=wear||presets||currentSlot==='rod'||currentSlot==='gamepad'||currentSlot==='mouse'||!api?.openConsole;
  $('wd-color-bar').hidden=!dyeSlot(currentSlot);
  $('wd-filter').hidden=!looks.some(x=>!x.owned);
  $('wd-grid').hidden=presets;
  $('wd-grid').dataset.slot=currentSlot;
  $('wd-presets-pane').hidden=!presets;
  $('wd-caption').textContent=presets?'套装包含花色、穿戴、氛围和桌面外设':
    currentSlot==='neck'?'挎包与围巾共用颈饰位，换色可调整包带':
    currentSlot==='mouth'?'嘴饰可与头饰、挎包一起佩戴':
    currentSlot==='aura'?'点选预览动态效果，可与桌面飘雪同时开启':wear?'点选查看 3D 试戴效果':
    ({rod:'点选旋转查看 · 装备后在钓鱼岛生效',desk:(p.numpad?'全键':'紧凑')+'配列 · '+(p.leftMouse?'左手':'右手')+'鼠标',mouse:'选择鼠标后切回键鼠模式',gamepad:'选择手柄后切换至手柄模式',mug:'键盘旁可放一件摆件，杯子可在键盘工坊调色'})[currentSlot];
  document.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===filter)));
  document.querySelectorAll('#wd-color-bar .wd-cdot').forEach(b=>{
    b.classList.toggle('active',b.dataset.cid===getCurrentColorId());
    b.setAttribute('aria-label',b.title);
    b.setAttribute('aria-pressed',String(b.classList.contains('active')));
  });
  if(presets){renderPresets();return}
  const shown=looks.filter(x=>filter==='all'||x.owned===(filter==='owned'));
  $('wd-grid').innerHTML=shown.map(({item,id,inUse,limited,owned,expired,achievement,requiresDex})=>{
    const tag=inUse?'使用中':expired?'已截止':limited?'限时领取':item.theme!=null?'工坊免费':owned?'已拥有'
      :requiresDex?'炫彩鱼 '+reward.count+'/'+reward.total:achievement?'免费领取':token+item.price;
    const src='wardrobe-assets/'+currentSlot+'-'+id+(currentSlot==='desk'&&p.numpad?'-104':'')+'.webp';
    return '<button type="button" class="wd-card'+(inUse?' equipped':'')+'" data-id="'+id+'" data-owned="'+owned+'" data-expired="'+expired+'" aria-haspopup="dialog">'+
      '<span class="wd-badge '+(inUse?'on':owned?'owned':achievement?'reward':'price')+'">'+(inUse?icon('check'):'')+tag+'</span>'+
      (currentSlot==='rod'?'<span class="wd-grade">'+item.tier+'</span>':'')+
      '<span class="wd-picture"><img width="330" height="198" alt="" src="'+src+'"></span>'+
      '<span class="wd-name">'+item.name+icon('arrow')+'</span>'+
      (currentSlot==='rod'?'<span class="wd-bonus">'+item.effect+' · '+item.bonus+'</span>':'')+'</button>';
  }).join('');
  if (!shown.length && filter!=='all') {filter='all';renderGrid();return}
  // The custom item reflects the user's actual saved palette.
  const thumb=$('wd-grid').querySelector('[data-id="custom"] img');
  if (currentSlot==='desk' && thumb && p.keyboardCustom) {
    const preview=document.createElement('div');
    const custom=window.createCat(preview,{previewOnly:true,previewPaused:true,keyboardStyle:'custom',keyboardCustom:p.keyboardCustom});
    if (custom) {
      custom.setLayout(p.numpad?'104':'65');
      const cv=custom.renderProduct('desk',330,198,Math.PI-.31,.93,1.04);
      if(cv)thumb.src=cv.toDataURL('image/webp',.94);
      custom.destroy();
    }
  }
}

const setPref = (key,value) => api?.menuCommand?.({type:'set',key,value});
function setTryon(on) {
  tryonMode=on;
  $('btn-tryon-toggle').setAttribute('aria-pressed',String(on));
  $('wd-tryon-dock').hidden=!on;
  if(!on) api?.menuCommand?.({type:'wardrobePreview',value:'cancel'});
}
function resetOrbit() {
  const bag=previewItem?.id.startsWith('bag-');
  orbit={yaw:bag?-.37:0,pitch:0,zoom:bag?1.09:previewItem?.slot==='mouth'?1.16:1};
  previewCat?.setPreviewView(orbit);
}
function setSpin(value) {
  spinning=value;
  spin.setAttribute('aria-pressed',String(value));
  previewCat?.setPreviewView({spin:value});
}
function renderItemPreview() {
  if (!previewItem || !stateCache) return;
  const {item,slot}=previewItem;
  const {limited,expired,owned,inUse,achievement,requiresDex}=info(slot,item);
  const price=owned?0:item.price;
  const fish=Number(stateCache.wardrobe?.fish||0);
  $('wd-preview-type').textContent=names[slot]+'  /  3D '+(isWear(slot)?'试戴':'预览');
  if(slot==='rod')$('wd-preview-type').textContent=item.tier+'  /  '+item.effect+' · '+item.bonus;
  $('wd-preview-name').textContent=item.name;
  const shortfall = Math.max(0, price-fish);
  const wallet = '余额 '+fish.toLocaleString('zh-CN')+' 小鱼干';
  const freeKeyboard=achievement || item.theme!=null;
  $('wd-preview-cost').innerHTML=expired?'已截止':limited?'限时免费':owned&&!freeKeyboard?(inUse?'当前搭配':'已拥有')
    :token+price+' 小鱼干'+(item.theme!=null?' · 工坊免费':achievement&&owned?' · 已拥有':'');
  $('wd-preview-balance').textContent=limited?'2026 年 12 月 31 日截止'
    : wallet + (price&&!shortfall?' · 使用后剩余 '+(fish-price).toLocaleString('zh-CN'):'');
  const condition=$('wd-condition'), bar=$('wd-dex-progress');
  condition.hidden=!(achievement&&!owned || shortfall);
  condition.dataset.reward=String(achievement);
  bar.hidden=!achievement;
  if(achievement){bar.max=reward.total;bar.value=reward.count}
  const now=new Date();
  const today=[now.getFullYear(),now.getMonth()+1,now.getDate()].map(n=>String(n).padStart(2,'0')).join('-');
  const canPlay=!!(shortfall&&!achievement&&api?.openScene&&stateCache.wardrobe?.bubbleDay!==today);
  $('wd-go-bubbles').hidden=!canPlay;
  $('wd-requirement').textContent=condition.hidden?'':achievement
    ? '钓鱼成就 · 炫彩鱼 '+reward.count+'/'+reward.total+(requiresDex?'，还差 '+reward.remaining+' 种，集齐后免费领取':'，可免费领取并永久拥有')
    :'还差 '+shortfall+' 小鱼干。'+(canPlay?'今天打完首局泡泡消可得 200 个。':'可以敲键、摸头，或去钓鱼卖鱼。');
  $('wd-go-fishing').hidden=!(api?.openFishing && (requiresDex || shortfall));
  const buy=$('wd-preview-buy');
  buy.disabled=buying||expired||requiresDex||!!shortfall;
  buy.textContent=buying?'应用中…':expired?'已截止':requiresDex?'暂不可领取':shortfall?'小鱼干不足':
    limited||achievement&&!owned?'领取并使用':price?'购买并使用':slot==='aura'||item.id==='none'?'确认使用':isWear(slot)?'确认穿戴':slot==='desk'?'确认装备':'确认使用';
}
function openItemPreview(id, trigger) {
  const item=CATALOG[currentSlot]?.find(it=>it.id===id);
  if (!item) return;
  const p=stateCache.prefs;
  stage.dataset.wear=String(isWear(currentSlot));
  previewItem=info(currentSlot,item);
  focusReturn=trigger;
  $('wd-preview').hidden=false;
  document.querySelector('.wd-app').inert=true;
  renderItemPreview();
  rodStage.hidden=currentSlot!=='rod';
  stage.hidden=!rodStage.hidden;
  if(currentSlot==='rod') {
    rods.open(item);
  } else if (isWear(currentSlot)) {
    if (!previewCat) {
      previewCat=window.createCat(stage,{previewOnly:true,manualPreviewView:true,...itemOptions()});
      if(previewCat)[...stage.querySelectorAll('canvas:not(.maotao-aura)')].at(-1).classList.add('wear-model');
    }
    if(previewCat) {
      const options=itemOptions();
      previewCat.design?.clear(previewCat);
      previewCat.setOptions(options);
      // Show the actual saved coat and drawing even when testing another hat.
      if(previewCat.design)try {
        const saved=JSON.parse(localStorage.getItem(window.MaoDesign.key));
        if(saved?.data && !saved.data.boardOnly) {
          const design=window.MaoDesign.decode(saved,previewCat.coats);
          previewCat.design.apply(previewCat,{...design,nativeBoard:true,
            nativeHat:currentSlot==='head'||design.nativeHat},true);
        }
      } catch { /* A corrupt local draft must not prevent fitting a native item. */ }
      previewCat.setPreviewPaused(false);
      resetOrbit();setSpin(!reduced.matches && !item.id.startsWith('bag-') && !['mouth','aura'].includes(currentSlot));
    }
    if(tryonMode)api?.menuCommand?.({type:'wardrobePreview',value:{itemKey:previewItem.key,colorId:getCurrentColorId()}});
  } else {
    turn.open(currentSlot,id,p);
    setSpin(false);
  }
  $('wd-preview-close').focus();
}
function closeItemPreview() {
  if(!previewItem)return;
  const previewing=tryonMode&&isWear(previewItem.slot);
  previewItem=null;drag=null;buying=false;
  $('wd-preview').hidden=true;
  document.querySelector('.wd-app').inert=false;
  turn.close();rods.close();previewCat?.setPreviewPaused(true);
  if(previewing)api?.menuCommand?.({type:'wardrobePreview',value:'cancel'});
  (focusReturn?.isConnected?focusReturn:document.querySelector('.wd-slot.active'))?.focus({preventScroll:true});
}
function loadPresets() {
  try { return JSON.parse(localStorage.getItem(PRESETS_KEY) || '[]'); } catch { return []; }
}
function savePresets(list) {
  localStorage.setItem(PRESETS_KEY, JSON.stringify(list.slice(0, 24)));
}
function encodeShareCode(outfit) {
  return 'MT1:' + btoa(unescape(encodeURIComponent(JSON.stringify(outfit))));
}
function decodeShareCode(code) {
  const s = String(code || '').trim();
  if (!s.startsWith('MT1:')) return null;
  try { return JSON.parse(decodeURIComponent(escape(atob(s.slice(4))))); } catch { return null; }
}

function itemOptions() {
  const p = stateCache?.prefs || {};
  const item = previewItem;
  const options = {
    coat: p.coat || 'maotao',
    customCat: p.customCat || null,
    furLength: p.furLength || 'auto',
    eyeColor: p.eyeColor || 'auto',
    eyeHighlight: p.eyeHighlight || 'sparkle',
    eyeStyle: p.eyeStyle || 'auto',
    showWhiskers: p.showWhiskers !== false,
    pawGloves: p.pawGloves || 'auto',
    showKeyboard: false,
    showMouse: false,
    showMug: false
  };
  options.accessory = item.slot==='head'?item.id:p.accessory || 'none';
  options.accessoryColor = p.accessoryColor || 'auto';
  options.neckAccessory = item.slot==='neck'?item.id:p.neckAccessory || 'none';
  options.neckColor = p.neckColor || 'auto';
  options.mouthAccessory = item.slot==='mouth'?item.id:p.mouthAccessory || 'none';
  options.ambientEffect = item.slot==='aura'?item.id:p.ambientEffect || 'none';
  return options;
}
function renderPresets() {
  const list = loadPresets();
  const box = $('preset-list');
  if (!list.length) {
    box.innerHTML = '<div class="wd-sub">还没有保存套装，点击上方「存下套装」记录当前搭配。</div>';
    return;
  }
  box.innerHTML = list.map((it, idx) =>
    `<div class="wd-preset-item"><strong class="preset-title"></strong><div class="acts">` +
    `<button type="button" class="wd-btn-outline" data-apply="${idx}">换上</button>` +
    `<button type="button" class="wd-btn-outline" data-copy="${idx}">复制分享码</button>` +
    `<button type="button" class="wd-btn-outline" data-del="${idx}">删除</button></div></div>`
  ).join('');
  box.querySelectorAll('.preset-title').forEach((el,i)=>{el.textContent=list[i].name});
  box.querySelectorAll('[data-apply]').forEach(b => b.addEventListener('click', () => {
    const it = loadPresets()[Number(b.dataset.apply)];
    if (it) applyOutfit(it.outfit);
  }));
  box.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', () => {
    const it = loadPresets()[Number(b.dataset.copy)];
    if (it) {
      navigator.clipboard?.writeText(encodeShareCode(it.outfit)).catch(() => {});
      $('preset-msg').textContent = `已复制「${it.name}」的 MT1: 分享码`;
    }
  }));
  box.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => {
    const next = loadPresets().filter((_, i) => i !== Number(b.dataset.del));
    savePresets(next);
    renderPresets();
  }));
}

async function applyOutfit(outfit) {
  if (!outfit || typeof outfit !== 'object' || !stateCache) return;
  if(outfit.v===1 && outfit.o && typeof outfit.o==='object')outfit=outfit.o;
  if(['fish','rose'].includes(outfit.accessory)){
    outfit={...outfit,mouthAccessory:outfit.mouthAccessory||outfit.accessory,accessory:'none'};
  }
  const message=$('preset-msg');
  message.textContent='正在换装…';
  try {
    let skipped=false,skipCup=false;
    if (typeof outfit.coat==='string') await setPref('coat',outfit.coat);
    for (const [slot,field,color] of [['head','accessory','accessoryColor'],['neck','neckAccessory','neckColor'],
      ['mouth','mouthAccessory'],['aura','ambientEffect'],['mug','mugStyle'],['desk','keyboardStyle']]) {
      const id=outfit[field];
      if (!id) continue;
      const item=CATALOG[slot].find(x=>x.id===id);
      if (!item || !info(slot,item).owned) { skipped=true;if(slot==='mug')skipCup=true;continue; }
      if(slot==='desk') await equipKeyboard(item,stateCache,api,setPref);
      else await api.menuCommand({type:'wardrobeSelect',value:slot+':'+id,colorId:color&&outfit[color]||'auto'});
      syncSelection(slot);
    }
    for(const field of ['mouseStyle','gamepadStyle','leftMouse','numpad','showMug','mugColor']) {
      if(skipCup&&(field==='showMug'||field==='mugColor'))continue;
      if(outfit[field]!==undefined)await setPref(field,outfit[field]);
    }
    stateCache=await api.getMenuState()||stateCache;
    renderGrid();
    message.textContent=skipped?'已换上拥有的款式，未解锁部分保持原样':'已换上套装';
  } catch { message.textContent='部分搭配未能生效，请重试'; }
}

async function confirmItem() {
  if(!previewItem||buying||$('wd-preview-buy').disabled)return;
  const {slot,item,id,key}=previewItem;
  if(item.achievement)reward=keyboardReward();
  const {expired,requiresDex}=info(slot,item);
  if(expired||requiresDex)return renderItemPreview();
  const p=stateCache.prefs;
  buying=true;renderItemPreview();
  try {
    if(slot==='desk'){
      await equipKeyboard(item,stateCache,api,setPref,true);
      if(item.achievement)reward=keyboardReward();
    } else if(slot==='gamepad'){
      await setPref('gamepadStyle',id);await setPref('gamepadMode','gamepad');
    } else if(slot==='mouse'){
      await setPref('mouseStyle',id);
    } else if(slot==='mug'){
      await api.menuCommand({type:'wardrobeSelect',value:key});
      if((await api.getMenuState())?.prefs.mugStyle!==id)throw Error('未能装备摆件');
      if(!window.MaoMugs[id]?.figure && !window.MaoMugs[p.mugStyle]?.figure && p.mugColor!=='auto')await setPref('mugColor','auto');
    } else {
      await api.menuCommand({type:'wardrobeSelect',value:key,colorId:getCurrentColorId()});
    }
    const next=await api.getMenuState();
    if(!next || (slot==='rod' ? next.wardrobe?.rod!==id : slot!=='desk' && equipped(next.prefs)[slot]!==id))throw Error('未能使用');
    if(item.limitedUntil)localStorage.setItem('maotao.xmasDeskRedeemed','1');
    syncSelection(slot);
    if(['mouse','mug','gamepad'].includes(slot)&&p.keyboard===false)await setPref('keyboard',true);
    if((slot==='mouse'||slot==='mug')&&p.gamepadMode==='gamepad')await setPref('gamepadMode','keyboard');
    stateCache=await api.getMenuState()||next;
    renderGrid();
    if(previewItem?.key===key)closeItemPreview();
  } catch {
    if(previewItem?.key===key){
      buying=false;
      reward=keyboardReward();
      stateCache=await api.getMenuState().catch(()=>null)||stateCache;
      renderGrid();renderItemPreview();
      if(!$('wd-preview-buy').disabled)$('wd-preview-cost').textContent='未能装备，请重试';
    }
  }
}
function bindEvents() {
  decorate();
  for (const [slot,list] of Object.entries(CATALOG)) $('cnt-'+slot).textContent=String(list.length);
  $('wd-grid').addEventListener('click',event=>{
    const card=event.target.closest('[data-id]');
    if(card)openItemPreview(card.dataset.id,card);
  });
  $('wd-slots').addEventListener('click',e=>{
    const slot=e.target.closest('[data-slot]')?.dataset.slot;
    if(slot)selectSlot(slot);
  });
  $('wd-equipped-bar').addEventListener('click',async e=>{
    const {jump,unequip}=e.target.closest('button')?.dataset||{};
    if(jump)selectSlot(jump);
    if(unequip){
      await api?.menuCommand?.({type:'wardrobeSelect',value:unequip+':none'});
      const state=await api?.getMenuState?.();
      if(state && equipped(state.prefs)[unequip]==='none') {
        stateCache=state;syncSelection(unequip);renderGrid();
      }
    }
  });
  $('wd-filter').addEventListener('click',e=>{
    if(!e.target.dataset.filter)return;
    filter=e.target.dataset.filter;
    $('wd-grid-wrap').scrollTop=0;
    renderGrid();
  });
  $('wd-workshop').onclick=()=>api?.openConsole?.('keyboard');
  $('wd-go-fishing').onclick=()=>api?.openFishing?.();
  $('wd-go-bubbles').onclick=async()=>{
    try{await api.openScene('bubbles')}
    catch{$('wd-requirement').textContent='泡泡消打开失败，请重试。'}
  };
  $('wd-preview-buy').onclick=confirmItem;
  $('wd-preview-close').onclick=$('wd-preview-cancel').onclick=closeItemPreview;
  $('wd-preview').onclick=e=>{if(e.target===$('wd-preview'))closeItemPreview()};
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape')closeItemPreview();
    if(previewItem && e.key==='Tab'){
      const focusable=Array.from($('wd-preview').querySelectorAll('button:not(:disabled)')).filter(b=>!b.closest('[hidden]'));
      const first=focusable[0],last=focusable.at(-1);
      if((e.shiftKey&&document.activeElement===first)||(!e.shiftKey&&document.activeElement===last)){
        e.preventDefault();(e.shiftKey?last:first).focus();
      }
    }
  });
  const wears=()=>previewItem&&isWear(previewItem.slot)&&previewCat;
  spin.addEventListener('click',()=>{if(wears())setSpin(!spinning)});
  function home(){if(wears()){setSpin(false);resetOrbit()}}
  document.querySelector('[data-turn="home"]').addEventListener('click',home);
  stage.addEventListener('dblclick',home);
  stage.addEventListener('pointerdown',e=>{
    if(!wears()||e.button!==0)return;
    orbit=previewCat.getPreviewView();
    orbit.spin=false;setSpin(false);
    drag={x:e.clientX,y:e.clientY};
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove',e=>{
    if(!wears()||!drag)return;
    orbit.yaw+=(e.clientX-drag.x)*.014;
    orbit.pitch=Math.max(-.29,Math.min(1.2,orbit.pitch+(e.clientY-drag.y)*.011));
    drag={x:e.clientX,y:e.clientY};
    previewCat.setPreviewView(orbit);
  });
  stage.addEventListener('lostpointercapture',()=>{drag=null});
  stage.addEventListener('wheel',e=>{
    if(!wears())return;
    e.preventDefault();
    orbit.zoom=Math.max(.65,Math.min(1.65,orbit.zoom*Math.exp(-.0015*e.deltaY)));
    previewCat.setPreviewView({zoom:orbit.zoom});
  },{passive:false});
  $('btn-tryon-toggle').onclick=()=>setTryon(!tryonMode);
  $('btn-tryon-done').onclick=()=>setTryon(false);
  document.querySelectorAll('#wd-color-bar .wd-cdot').forEach(btn=>{
    btn.onclick=()=>setPref(currentSlot==='neck'?'neckColor':'accessoryColor',btn.dataset.cid);
  });
  $('btn-save-preset').addEventListener('click', () => {
    const p = stateCache?.prefs || {};
    const list = loadPresets();
    const name = ($('preset-name').value || '').trim() || `套装 ${list.length + 1}`;
    list.unshift({
      name,
      outfit: {
        coat: p.coat, accessory: p.accessory, accessoryColor: p.accessoryColor,
        neckAccessory: p.neckAccessory, neckColor: p.neckColor,
        mouthAccessory:p.mouthAccessory||'none',ambientEffect:p.ambientEffect||'none',
        keyboardStyle:customBoard&&customBoard!=='diy'?customBoard:equipped(p).desk,
        mouseStyle:p.mouseStyle,gamepadStyle:p.gamepadStyle,
        leftMouse:p.leftMouse,numpad:p.numpad,showMug:p.showMug,mugStyle:p.mugStyle,mugColor:p.mugColor
      }
    });
    savePresets(list);
    $('preset-name').value = '';
    $('preset-msg').textContent = `已保存「${name}」`;
    renderPresets();
  });

  $('btn-import-code').addEventListener('click', () => {
    const decoded = decodeShareCode($('preset-code').value);
    if (!decoded) {
      $('preset-msg').textContent = '分享码格式无效（需以 MT1: 开头）';
      return;
    }
    applyOutfit(decoded);
    $('preset-code').value = '';
  });

  window.addEventListener('beforeunload', () => {
    if (tryonMode) api?.menuCommand?.({ type: 'wardrobePreview', value: 'cancel' });
  });
}

let pendingTarget = new URLSearchParams(location.search).get('target');
function openTarget(target) {
  const [slot,id] = String(target || '').split(':');
  if (!stateCache) { pendingTarget = target; return; }
  if (!Object.hasOwn(names,slot) || buying) return;
  closeItemPreview();
  selectSlot(slot);
  document.querySelector('.wd-slot.active')?.scrollIntoView({block:'nearest'});
  if (id && CATALOG[slot]?.some(item=>item.id===id)) {
    openItemPreview(id, $('wd-grid').querySelector('[data-id="'+id+'"]'));
  }
}
bindEvents();
api?.onWardrobeTarget?.(openTarget);
watchKeyboardReward(()=>{
  reward=keyboardReward();
  renderGrid(); renderItemPreview();
});
window.addEventListener('storage',e=>{
  if(e.key===window.MaoDesign.key || e.key===null) {
    readDesign();
    renderGrid();
  }
});
api?.getMenuState?.().then(s => { stateCache = s; renderGrid(); if (pendingTarget) openTarget(pendingTarget); }).catch(() => {});
api?.onMenuState?.(s => {
  stateCache = s;
  renderGrid();
  renderItemPreview();
});
api?.onPreferences?.(() => api?.getMenuState?.().then(s => { if (s) { stateCache = s; renderGrid(); renderItemPreview(); } }).catch(() => {}));
