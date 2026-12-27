import {watchPlayer} from './resource-key.js';
import { CATALOG } from './wardrobe-catalog.js';
import { createViewer } from './fishing/turntable.js';
import { createTurntable } from './desk-preview.js';
import { balance, decorate, icon, token, COATS } from './desk-ui.js';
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
// Only the bundled, native-priced set IDs can be bought. A saved/share-code
// outfit is a separate path and cannot trigger a purchase.
const player=watchPlayer();
let collections=[], pendingLook=false, toastTimer=0;
const wearFields={head:'accessory',neck:'neckAccessory',face:'faceAccessory',
  wing:'wingAccessory',mouth:'mouthAccessory',tail:'tailAccessory',aura:'ambientEffect'};
function setLook(set) {
  const style=Object.fromEntries(Object.values(wearFields).map(field=>[field,'none']));
  for(const key of set.parts){
    const [slot,id]=key.split(':');
    style[wearFields[slot]]=id;
  }
  return {...style,accessoryColor:'auto',neckColor:'auto'};
}
function setInfo(item) {
  const p=stateCache.prefs;
  const parts=item.parts.map(key=>{
    const [slot,id]=key.split(':'), it=CATALOG[slot].find(x=>x.id===id);
    return info(slot,it);
  });
  const missing=parts.filter(part=>!part.owned);
  const price=missing.reduce((sum,part)=>sum+part.item.price,0);
  const inUse=Object.entries(setLook(item)).every(([key,value])=>(p[key]||'none')===value);
  return {id:item.id,slot:'sets',key:'sets:'+item.id,item,parts,price,owned:missing.length===0,inUse};
}
function notifyLook(text) {
  const message=$('wd-announcement');
  message.textContent=text;message.hidden=false;clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>message.hidden=true,4500);
}
function won(before,next) {
  const had=(s,state)=>s.parts.every(k=>state.wardrobe.unlocked.includes(k)||!CATALOG[k.split(':')[0]].find(it=>it.id===k.split(':')[1]).price);
  const earned=collections.filter(s=>had(s,next)&&!had(s,before));
  if(earned.length)notifyLook('集齐套装 · 点亮「'+earned.map(s=>s.title).join('」「')+'」');
}
function setGrid(looks,query,coat) {
  $('wd-summary').textContent=looks.filter(x=>x.owned).length+' / '+looks.length+' 已集齐';
  $('wd-caption').textContent='仅收取缺件差价，集齐点亮纪念徽章';
  $('wd-grid').innerHTML=looks.filter(x=>(filter==='all'||x.owned===(filter==='owned'))&&
    [x.item.name,x.item.title,...x.parts.map(p=>p.item.name)].join(' ').toLowerCase().includes(query)).map(
      ({id,item,inUse,owned,parts,price})=>{
      const count=parts.filter(x=>x.owned).length;
      const src=assetPrefix('sets',id,{coat})+'sets-'+id;
      return '<button type="button" class="wd-set" data-id="'+id+'" style="--paper:'+item.light+';--accent:'+item.deep+';--fill:'+item.base+'">'+
        '<div class="set-tile"><span>'+(inUse?'使用中':owned?'已集齐':count+' / '+parts.length)+'</span>'+
        '<img alt="" loading="lazy" src="wardrobe-assets/'+src+'.webp"></div>'+
        '<strong>'+item.name+'</strong><small>徽章 · '+item.title+'</small>'+
        '<div class="set-track"><i style="width:'+100*count/parts.length+'%"></i></div>'+
        '<div class="set-price">'+(inUse?'查看搭配':owned?'一键穿戴':token+' 补齐 '+price)+'</div></button>';
    }).join('')||'<p class="wd-empty">没有符合条件的套装</p>';
}
function setBill(item){
  const {parts,price,inUse}=setInfo(item),fish=stateCache.wardrobe.fish;
  $('wd-parts').innerHTML=parts.map(p=>'<span class="'+(p.owned?'got':'due')+'">'+p.item.name+' · '+(p.owned?'已拥有':p.item.price)+'</span>').join('');
  $('wd-preview-name').textContent=item.name;
  $('wd-preview-type').textContent='套装徽章 · '+item.title;
  $('wd-rank-gift').hidden=$('wd-condition').hidden=true;
  $('wd-preview-cost').innerHTML=price?token+price+' 小鱼干':inUse?'当前搭配':'已集齐';
  $('wd-preview-balance').textContent=price>fish?'还差 '+(price-fish)+' 小鱼干':price?'已扣除已有单品 · 购买后剩余 '+(fish-price):'更换穿搭，保留宠物与外设';
  const buy=$('wd-preview-buy');
  buy.disabled=buying||inUse||price>fish;
  buy.textContent=buying?'正在更换…':inUse?'已穿戴':price?(fish<price?'小鱼干不足':'补齐并穿戴'):'一键穿戴';
}
async function collectSet(item) {
  const before=stateCache;
  const {price}=setInfo(item);
  buying=true;setBill(item);
  try{
    const next=await api.wardrobeLook('collect',item.id,'',price);
    stateCache=next;syncSelection('head');closeItemPreview();renderGrid();won(before,next);
  }catch(e){
    buying=false;
    stateCache=await api.getMenuState().catch(()=>null)||stateCache;
    renderGrid();renderItemPreview();$('wd-preview-cost').textContent=String(e.message||e).slice(-48);
  }
}
function drawLooks(){
  const root=$('wd-quick');
  root.replaceChildren();
  for(let i=0;i<3;i++){
    const saved=stateCache.wardrobe?.looks?.[i];
    const article=document.createElement('article'),img=document.createElement('img');
    if(saved?.outfit){
      const id=COATS.find(c=>c.id===saved.outfit.coat)?.id||'maotao';
      const match=collections.find(item=>{
        const pieces=setLook(item);
        return Object.values(wearFields).every(k=>(saved.outfit[k]||'none')===pieces[k]);
      });
      const head=saved.outfit.accessory;
      const art=match?'sets-'+match.id:head&&head!=='none'&&CATALOG.head.some(item=>item.id===head)?'head-'+head:'coat-'+id;
      img.onerror=()=>{img.onerror=null;img.src='wardrobe-assets/coat-'+id+'.webp'};
      img.src='wardrobe-assets/'+art+'.webp';img.alt=match?.name||'';
      if(match)article.title=match.name;
      article.append(img);
    }
    const title=document.createElement('strong');
    title.textContent=saved?.name||'搭配 '+(i+1);
    const detail=document.createElement('small');
    const labels=Object.entries(wearFields).map(([slot,field])=>{
      const id=saved?.outfit?.[field];return id&&id!=='none'?CATALOG[slot].find(x=>x.id===id)?.name:null;
    }).filter(Boolean);
    detail.textContent=saved?labels.join(' · ')||'日常穿搭':'保存当前的伙伴、穿搭与外设';
    detail.title=detail.textContent;
    article.append(title,detail);
    const actions=document.createElement('div');
    const add=(action,label)=>{
      const b=document.createElement('button');b.textContent=label;b.type='button';
      b.onclick=async()=>{
        if(pendingLook)return;
        if((action==='save'||action==='clear')&&saved){
          if(b.dataset.confirm!=='yes'){
            b.dataset.confirm='yes';b.textContent=action==='save'?'确认替换':'确认清空';
            setTimeout(()=>{b.textContent=label;delete b.dataset.confirm},3200);return;
          }
        }
        pendingLook=true;b.disabled=true;
        try{
          const name=$('preset-name').value.trim()||saved?.name||'搭配 '+(i+1);
          const next=await api.wardrobeLook(action,String(i),name);
          stateCache=next;lastGrid='';
          if(action==='save')$('preset-name').value='';
          if(action==='wear')syncSelection('head');
          renderGrid();notifyLook(action==='clear'?'位置已清空':action==='save'?'已保存「'+name+'」':'已换上「'+name+'」');
        }catch(e){notifyLook(String(e.message||e).slice(-48))}
        finally{pendingLook=false;b.disabled=false}
      };
      actions.append(b);
    };
    if(saved)add('wear','穿戴');add('save',saved?'替换':'存到这里');if(saved)add('clear','清空');
    article.append(actions);root.append(article);
  }
}
let stateCache = null, currentSlot = 'head', filter = 'all', tryonMode = false;
let previewItem, previewCat, focusReturn, buying = false;
let orbit, drag, spinning = false;
let reward = keyboardReward();
let chart={},pose='sit',poseFrame=0;
const search=$('wd-search');
const species=id=>COATS.some(c=>c.id===id&&c.animal);
function eligible(slot,item,coat=stateCache?.prefs.coat) {
  if(slot==='sets')return item.parts.every(key=>{const [k,id]=key.split(':');const it=CATALOG[k]?.find(x=>x.id===id);return !!it&&eligible(k,it,coat)});
  if(!['head','neck','mouth','tail','face','wing'].includes(slot)||item.id==='none')return true;
  if(!species(coat))return !item.tailored;
  return !!chart[coat]?.[slot]?.includes(item.id);
}
function refreshState(next) {
  if(!next||!player.active(next))return;
  if(stateCache && stateCache.prefs.coat!==next.prefs.coat){
    closeItemPreview();filter='all';search.value='';
  }
  stateCache=next;
  renderGrid();renderItemPreview();
}
function setPose(next) {
  cancelAnimationFrame(poseFrame);pose=next;
  for(const el of $('wd-poses').children)el.setAttribute('aria-pressed',String(el.dataset.pose===next));
  const rig=previewCat?.getWokContext?.();
  if(!rig)return;
  if(pose==='sit'){
    rig.S.crossing=null;resetOrbit();return;
  }
  setSpin(false);
  orbit={yaw:0,pitch:.05,zoom:stateCache.prefs.coat==='hamster'?1.43:1.31};
  previewCat.setPreviewView(orbit);
  const begin=performance.now();
  const gait={stance:1,stride:0,phase:0,brush:0,clock:0,yaw:1.15,x:0,z:0,scale:.85,arch:0,
    tension:0,look:0,turn:-.15,nod:0,tilt:0,anger:0};
  rig.S.crossing=gait;
  const tick=t=>{
    if(!previewItem || pose==='sit')return;
    const u=(t-begin)*.001;
    gait.clock=u;gait.phase=u*8.73;
    gait.stance=reduced.matches?1:Math.min(1,u*3.6);
    gait.stride=next==='move'?.84:0;
    gait.yaw=1.17*gait.stance;
    gait.tension=next==='down'?.88+.082*Math.sin(u*2.8):0;
    gait.nod=.26*gait.tension;
    if(!reduced.matches)poseFrame=requestAnimationFrame(tick);
  };
  tick(begin);
}
function assetPrefix(slot,id,p) {
  if(chart[p.coat]&&(slot==='sets'||!id.startsWith('buddy-')&&chart[p.coat][slot]?.length))return p.coat+'-';
  return '';
}
function staticPreview(slot,id,prefs) {
  $('wd-static').src='wardrobe-assets/'+assetPrefix(slot,id,prefs)+slot+'-'+id+(slot==='desk'&&prefs.numpad?'-104':'')+'.webp';
  $('wd-static').hidden=false;
  stage.hidden=true;rodStage.hidden=true;
  $('wd-poses').hidden=true;
  $('wd-preview-type').textContent=names[slot]+'  /  轻量预览';
  document.querySelector('.wd-preview-hint').textContent='当前设备使用静态预览，可以正常装备';
}
const dyeSlot = slot => slot === 'head' || slot === 'neck';
const isWear = slot => slot==='sets' || dyeSlot(slot) || slot === 'mouth' || ['tail','wing','face'].includes(slot) || slot === 'aura';
const names = Object.fromEntries([...document.querySelectorAll('[data-slot]')].map(el=>[el.dataset.slot,el.querySelector('span').textContent]));
const equipped = p => ({head:p.accessory || 'none',neck:p.neckAccessory || 'none',
  face:p.faceAccessory||'none',wing:p.wingAccessory||'none',
  mouth:p.mouthAccessory || 'none',tail:p.tailAccessory || 'none',aura:p.ambientEffect || 'none',desk:p.keyboardNeon?'neon':p.keyboardStyle || 'cream',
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
  const active = slot === 'head' && customHat && !species(stateCache.prefs.coat) ? customHat === item.id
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
  if(slot==='head'&&!species(stateCache?.prefs.coat))window.MaoDesign.useNativeHat();
  else if(slot!=='desk')return;
  readDesign();
}
function getCurrentColorId() {
  const p=stateCache.prefs;
  return (currentSlot==='neck'?p.neckColor:p.accessoryColor)||'auto';
}
function renderEquippedBar(p) {
  const active=equipped(p);
  if(customHat&&!species(p.coat))active.head=customHat;
  if(customBoard)active.desk=customBoard;
  $('wd-equipped-bar').innerHTML='<span>当前搭配</span>'+['head','face','neck','wing','mouth','tail','aura','desk','mouse','gamepad','mug']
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
  filter='all';search.value='';
  document.querySelectorAll('#wd-slots .wd-slot').forEach(b=>b.classList.toggle('active', b.dataset.slot===slot));
  if ((!isWear(slot)||slot==='sets') && tryonMode) setTryon(false);
  $('wd-grid-wrap').scrollTop=0;
  renderGrid();
}

let lastGrid = '', lastHeader = '';
function renderGrid() {
  if (!stateCache) return;
  const p=stateCache.prefs, w=stateCache.wardrobe||{};
  balance($('wd-fish'),w.fish);
  const tailTab=document.querySelector('#wd-slots [data-slot="tail"]');
  tailTab.hidden=!!(chart[p.coat]&&!chart[p.coat].tail.length);
  if(tailTab.hidden&&currentSlot==='tail'){selectSlot('head');return}
  const items=(currentSlot==='sets'?collections:CATALOG[currentSlot]||[]).filter(item=>eligible(currentSlot,item));
  if($('wd-avatar').dataset.coat!==p.coat){
    $('cnt-sets').textContent=collections.filter(item=>eligible('sets',item)).length;
    $('wd-avatar').dataset.coat=p.coat;$('wd-pet').value=p.coat;
    $('wd-avatar').src='wardrobe-assets/coat-'+(COATS.some(c=>c.id===p.coat)?p.coat:'maotao')+'.webp';
    for(const [slot,list] of Object.entries(CATALOG))$('cnt-'+slot).textContent=String(list.filter(item=>eligible(slot,item)).length);
  }
  const query=search.value.trim().toLowerCase();
  const looks=items.map(item=>currentSlot==='sets'?setInfo(item):info(currentSlot,item));
  const header=JSON.stringify([p.coat,equipped(p),p.showMug,customBoard,customHat]);
  if (header!==lastHeader) { renderEquippedBar(p); lastHeader=header; }
  const key=JSON.stringify([currentSlot,filter,query,header,w.rod,w.unlocked,w.looks,getCurrentColorId(),p.numpad,p.leftMouse,tryonMode,p.keyboardCustom,
    currentSlot==='desk' && [reward.count,reward.owned]]);
  if (key===lastGrid) return;
  lastGrid=key;
  const wear=isWear(currentSlot), presets=currentSlot==='presets';
  const count=looks.filter(x=>x.owned).length;
  $('wd-heading').textContent=names[currentSlot];
  $('wd-summary').textContent=presets?'三个自由搭配位':count+' / '+items.length+' 已拥有';
  $('btn-tryon-toggle').hidden=!wear||currentSlot==='sets';
  $('wd-workshop').hidden=wear||presets||currentSlot==='rod'||currentSlot==='gamepad'||currentSlot==='mouse'||!api?.openConsole;
  $('wd-color-bar').hidden=!dyeSlot(currentSlot);
  $('wd-filter').hidden=!looks.some(x=>!x.owned);
  $('wd-grid').hidden=presets;search.hidden=presets;
  $('wd-grid').dataset.slot=currentSlot;
  $('wd-presets-pane').hidden=!presets;
  $('wd-caption').textContent=presets?'套装包含花色、穿戴、氛围和桌面外设':
    chart[p.coat]&&['head','neck','mouth'].includes(currentSlot)?chart[p.coat].note:
    currentSlot==='neck'?'挎包与围巾共用颈饰位，换色可调整包带':
    currentSlot==='mouth'?'嘴饰可与头饰、挎包一起佩戴':
    currentSlot==='wing'?'背部翅膀 · 可与颈饰同时佩戴':
    currentSlot==='face'?'眼镜与脸贴可搭配帽子和嘴部配饰':
    currentSlot==='tail'?'靠近尾尖佩戴，随尾巴摆动，自动适配长短毛':
    currentSlot==='aura'?'点选预览动态效果，可与桌面飘雪同时开启':wear?'点选查看 3D 试戴效果':
    ({rod:'点选旋转查看 · 装备后在钓鱼岛生效',desk:(p.numpad?'全键':'紧凑')+'配列 · '+(p.leftMouse?'左手':'右手')+'鼠标',mouse:'选择鼠标后切回键鼠模式',gamepad:'选择手柄后切换至手柄模式',mug:'键盘旁可放一件摆件，杯子可在键盘工坊调色'})[currentSlot];
  document.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===filter)));
  document.querySelectorAll('#wd-color-bar .wd-cdot').forEach(b=>{
    b.classList.toggle('active',b.dataset.cid===getCurrentColorId());
    b.setAttribute('aria-label',b.title);
    b.setAttribute('aria-pressed',String(b.classList.contains('active')));
  });
  if(presets){drawLooks();renderPresets();return}
  if(currentSlot==='sets'){setGrid(looks,query,p.coat);return}
  const shown=looks.filter(x=>(filter==='all'||x.owned===(filter==='owned')) &&
    (x.item.name+' '+(x.item.reward||'')+(x.item.tailored?' 专属':'')).toLowerCase().includes(query));
  $('wd-grid').innerHTML=shown.map(({item,id,inUse,limited,owned,expired,achievement,requiresDex})=>{
    const tag=inUse?'使用中':expired?'已截止':limited?'限时领取':item.theme!=null?'工坊免费':item.tailored?'专属免费':owned?'已拥有'
      :requiresDex?'炫彩鱼 '+reward.count+'/'+reward.total:achievement?'免费领取':token+item.price;
    const src='wardrobe-assets/'+assetPrefix(currentSlot,id,p)+currentSlot+'-'+id+(currentSlot==='desk'&&p.numpad?'-104':'')+'.webp';
    return '<button type="button" class="wd-card'+(inUse?' equipped':'')+'" data-id="'+id+'" data-owned="'+owned+'" data-expired="'+expired+'" aria-haspopup="dialog">'+
      '<span class="wd-badge '+(inUse?'on':owned?'owned':achievement?'reward':'price')+'">'+(inUse?icon('check'):'')+tag+'</span>'+
      (currentSlot==='rod'?'<span class="wd-grade">'+item.tier+'</span>':'')+
      '<span class="wd-picture"><img width="330" height="198" alt="" src="'+src+'"></span>'+
      '<span class="wd-name">'+item.name+icon('arrow')+'</span>'+
      (currentSlot==='rod'?'<span class="wd-bonus">'+item.effect+' · '+item.bonus+'</span>':'')+'</button>';
  }).join('');
  if(!shown.length&&query){$('wd-grid').innerHTML='<p class="wd-no-results">本栏没找到匹配的款式，换个关键词试试。</p>';return}
  if (!shown.length && filter!=='all') {filter='all';renderGrid();return}
  // The custom item reflects the user's actual saved palette.
  const thumb=$('wd-grid').querySelector('[data-id="custom"] img');
  if (currentSlot==='desk' && thumb && p.keyboardCustom && !p.lightRenderer) {
    const preview=document.createElement('div');
    let custom;
    try {custom=window.createCat(preview,{previewOnly:true,previewPaused:true,keyboardStyle:'custom',keyboardCustom:p.keyboardCustom})}catch{return}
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
  const tails=previewItem?.slot==='tail',rodent=stateCache?.prefs.coat==='hamster';
  orbit={yaw:bag?-.37:tails?-.21:0,pitch:0,zoom:bag?1.17:tails?1.12:rodent?1.43:1.25};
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
  $('wd-parts').hidden=slot!=='sets';
  if(slot==='sets'){setBill(item);return}
  const {limited,expired,owned,inUse,achievement,requiresDex}=info(slot,item);
  const price=owned?0:item.price;
  const fish=Number(stateCache.wardrobe?.fish||0);
  $('wd-preview-type').textContent=names[slot]+'  /  3D '+(isWear(slot)?'试戴':'预览');
  $('wd-rank-gift').hidden=!item.reward||owned||!api?.openReview;
  if(item.reward)$('wd-rank-gift').textContent='达到「'+item.reward+'」也可免费领取  ›';
  if(!$('wd-static').hidden)$('wd-preview-type').textContent=names[slot]+'  /  轻量预览';
  else if(slot==='rod')$('wd-preview-type').textContent=item.tier+'  /  '+item.effect+' · '+item.bonus;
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
  const item=(currentSlot==='sets'?collections:CATALOG[currentSlot])?.find(it=>it.id===id);
  if (!item || !eligible(currentSlot,item)) return;
  const p=stateCache.prefs;
  $('wd-static').hidden=true;
  $('wd-poses').hidden=true;
  document.querySelector('.wd-preview-hint').textContent='拖动旋转 · 滚轮缩放';
  stage.dataset.wear=String(isWear(currentSlot));
  previewItem=currentSlot==='sets'?setInfo(item):info(currentSlot,item);
  focusReturn=trigger;
  $('wd-preview').hidden=false;
  document.querySelector('.wd-app').inert=true;
  renderItemPreview();
  rodStage.hidden=currentSlot!=='rod';
  stage.hidden=!rodStage.hidden;
  if(p.lightRenderer) {
    staticPreview(currentSlot,id,p);
  } else if(currentSlot==='rod') {
    try{rods.open(item)}catch{staticPreview(currentSlot,id,p)}
  } else if (isWear(currentSlot)) {
    if (!previewCat) {
      try{previewCat=window.createCat(stage,{previewOnly:true,manualPreviewView:true,...itemOptions()})}
      catch{previewCat=null}
      if(previewCat)[...stage.querySelectorAll('canvas:not(.maotao-aura)')].at(-1).classList.add('wear-model');
    }
    if(!previewCat)staticPreview(currentSlot,id,p);
    else {
      $('wd-poses').hidden=false;
      const options=itemOptions();
      previewCat.design?.clear(previewCat);
      previewCat.setOptions(options);
      // Show the actual saved coat and drawing even when testing another hat.
      if(previewCat.design)try {
        const saved=JSON.parse(localStorage.getItem(window.MaoDesign.key));
        if(!species(p.coat)&&saved?.data && !saved.data.boardOnly) {
          const design=window.MaoDesign.decode(saved,previewCat.coats);
          previewCat.design.apply(previewCat,{...design,nativeBoard:true,
            nativeHat:currentSlot==='head'||currentSlot==='sets'||design.nativeHat},true);
        }
      } catch { /* A corrupt local draft must not prevent fitting a native item. */ }
      previewCat.setPreviewPaused(false);
      setPose('sit');setSpin(!reduced.matches && !item.id.startsWith('bag-') && !['mouth','aura','tail','face'].includes(currentSlot));
    }
  } else {
    try{turn.open(currentSlot,id,p);if(!stage.querySelector('canvas:not(.wear-model,.maotao-aura)'))staticPreview(currentSlot,id,p)}
    catch{staticPreview(currentSlot,id,p)}
    setSpin(false);
  }
  if(tryonMode&&isWear(currentSlot))api?.menuCommand?.({type:'wardrobePreview',value:{itemKey:previewItem.key,colorId:getCurrentColorId()}});
  $('wd-preview-close').focus();
}
function closeItemPreview() {
  if(!previewItem)return;
  const previewing=tryonMode&&isWear(previewItem.slot);
  if(previewCat&&isWear(previewItem.slot))setPose('sit');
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
  options.tailAccessory = item.slot==='tail'?item.id:p.tailAccessory || 'none';
  options.faceAccessory = item.slot==='face'?item.id:p.faceAccessory || 'none';
  options.wingAccessory = item.slot==='wing'?item.id:p.wingAccessory || 'none';
  options.ambientEffect = item.slot==='aura'?item.id:p.ambientEffect || 'none';
  if(item.slot==='sets')Object.assign(options,setLook(item.item));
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
  outfit={...outfit};
  if(['glasses','shades'].includes(outfit.accessory)){
    outfit.faceAccessory ||=outfit.accessory;outfit.accessory='none';
  }
  if(['angelwings','butterflywings','snowwings'].includes(outfit.neckAccessory)){
    outfit.wingAccessory ||=outfit.neckAccessory;outfit.neckAccessory='none';
  }
  if(['fish','rose'].includes(outfit.accessory)){
    outfit={...outfit,mouthAccessory:outfit.mouthAccessory||outfit.accessory,accessory:'none'};
  }
  const message=$('preset-msg');
  message.textContent='正在换装…';
  try {
    let skipped=false,skipCup=false;
    if (COATS.some(c=>c.id===outfit.coat)){
      await setPref('coat',outfit.coat);
      refreshState(await api.getMenuState());
    }
    for (const [slot,field,color] of [['head','accessory','accessoryColor'],['neck','neckAccessory','neckColor'],
      ['face','faceAccessory'],['wing','wingAccessory'],
      ['mouth','mouthAccessory'],['tail','tailAccessory'],['aura','ambientEffect'],['mug','mugStyle'],['desk','keyboardStyle']]) {
      const id=outfit[field];
      if (!id) continue;
      const item=CATALOG[slot].find(x=>x.id===id);
      if (!item || !eligible(slot,item) || !info(slot,item).owned) { skipped=true;if(slot==='mug')skipCup=true;continue; }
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
  if(slot==='sets')return collectSet(item);
  const before=stateCache;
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
    renderGrid();won(before,stateCache);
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
  $('wd-pet').replaceChildren(...COATS.map(c=>new Option(c.name,c.id)));
  $('wd-pet').onchange=async e=>{
    await setPref('coat',e.currentTarget.value);refreshState(await api.getMenuState());
  };
  search.oninput=()=>{$('wd-grid-wrap').scrollTop=0;renderGrid()};
  $('wd-poses').onclick=e=>{if(e.target.dataset.pose)setPose(e.target.dataset.pose)};
  $('wd-rank-gift').onclick=()=>{closeItemPreview();api.openReview?.()};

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
  function home(){if(wears()){setSpin(false);setPose('sit')}}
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
        faceAccessory:p.faceAccessory||'none',wingAccessory:p.wingAccessory||'none',
        mouthAccessory:p.mouthAccessory||'none',tailAccessory:p.tailAccessory||'none',ambientEffect:p.ambientEffect||'none',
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
  if (id && (slot==='sets'?collections:CATALOG[slot])?.some(item=>item.id===id)) {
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
async function initCloset() {
  try{collections=await (await fetch(new URL('./wardrobe-sets.json',import.meta.url))).json()}catch{}
  try{chart=await (await fetch(new URL('./pet-closets.json',import.meta.url))).json()}catch{}
  api?.onMenuState?.(refreshState);
  api?.onPreferences?.(()=>api?.getMenuState?.().then(refreshState).catch(()=>{}));
  refreshState(await api?.getMenuState?.());
  if(pendingTarget)openTarget(pendingTarget);
}
initCloset().catch(()=>{$('wd-caption').textContent='暂时无法读取衣柜，请重试'});
