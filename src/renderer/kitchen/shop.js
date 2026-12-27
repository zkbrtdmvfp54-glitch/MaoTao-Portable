import {watchPlayer} from '../resource-key.js';
watchPlayer();
import { decorate, icon } from '../desk-ui.js';
import { createHitMask } from '../fishing/hit-mask.js';
import { sceneControls } from '../scene-controls.js';
import { album, drawRecipe, thumbnail } from './catalog.js';
import { turntable } from './product.js';
import { Round } from './round.js';
import { createService, sale } from './service.js';
import { kitchenStage } from './stage.js';
import { shopSound } from './sound.js';

const $=id=>document.getElementById(id);
const api=window.maotao,host=$('stage'),go=$('go');
const coffee=new URLSearchParams(location.search).get('mode')==='coffee';
const mode=coffee?'coffee':'wok';
const service=createService(mode,api);
const sizeKey='maotao.size.'+mode,menuKey='maotao.recipe.'+mode,typingKey='maotao.typing.'+mode;
const sound=shopSound();
const size=()=>Math.max(60,Math.min(160,Math.round(innerWidth*100/536)));
let stage,round,recipes,names,collection,action,lastDay,tab='',state,toastTimer,hoverTimer;
let result='pending',busy=false,lastStroke=0,guideUntil=-1,finishedAt=0;
const mask=createHitMask(api,()=>{
  const n=Number(localStorage.getItem(sizeKey));
  if(n>=60&&n<=160&&n!==controls.percent)controls.resize(n);
});
const bookObserver=new ResizeObserver(()=>mask.invalidate());
bookObserver.observe($('book'));
const controls=sceneControls(api,mask,{
  readSize:size,close,
  writeSize(n,actual){
    $('scale').value=n;$('size').textContent=(actual??n)+'%';
    if(actual!==undefined)localStorage.setItem(sizeKey,n);
  },
  onWake:()=>stage?.wake()
});
document.body.classList.toggle('coffee',coffee);
document.title=coffee?'毛桃 · 猫爪咖啡':'毛桃夜市 · 猫猫小炒';
$('stage').setAttribute('aria-label',document.title+'，点招牌打开菜单，点按制作，拖动小猫移动，按住 Shift 拖动旋转');
$('listRecipes').textContent='图鉴';
$('typing').checked=localStorage.getItem(typingKey)!=='off';
$('typing').onchange=()=>{
  localStorage.setItem(typingKey,$('typing').checked?'on':'off');
  openBook('options');
};
decorate();

function toast(text) {
  clearTimeout(toastTimer);
  $('guide').hidden=true;guideUntil=-1;
  $('toast').textContent=text;
  $('toast').hidden=false;
  toastTimer=setTimeout(()=>{$('toast').hidden=true;},1760);
}
function close(){
  if(busy){toast('正在保存');return;}
  if(api?.closeFishing)api.closeFishing();else window.close();
}
function updateStatus() {
  const s=service.status;
  if(!s)return;
  $('wallet').querySelector('strong').textContent=s.balance;
  lastDay=s.day;
  render();
}
function showFailure(e) {
  console.error(e);
  $('error').hidden=false;
  $('error').querySelector('p').textContent=String(e.message||e).slice(0,90);
  const sample=document.createElement('canvas');
  sample.width=sample.height=2;
  mask.invalidate();
  sample.style.cssText='position:absolute;width:1px;height:1px';
  host.append(sample);mask.send(sample,performance.now());
}
function setLook(s){
  if(!s?.prefs)return;
  state=s;
  stage?.setCat(s.prefs);
  const stroke=/^#[0-9a-f]{6}$/i.test(s.prefs.stickerOutlineColor||'')?s.prefs.stickerOutlineColor:'#efe9dc';
  document.body.classList.toggle('sticker',s.prefs.stickerOutline!==false);
  document.body.style.setProperty('--stroke',stroke);
  sound.mute(s.prefs.sound===false);
  const audible=sound.enabled&&s.prefs.sound!==false;
  $('audio').setAttribute('aria-pressed',String(audible));
  $('audio').innerHTML=icon(audible?'volume':'mute')+(audible?'有声':'静音');
  if(s.wardrobe?.fish!=null)$('wallet').querySelector('strong').textContent=s.wardrobe.fish;
  if(tab==='options')setSummary();
}
function render(){
  if(!round)return;
  const {recipe,done,stars}=round;
  const failure=service.pending&&!busy;
  $('name').textContent=recipe.name;
  $('info').textContent=failure?'上次保存未完成':done?
    '★'.repeat(stars)+' · '+(result==='sold'?'已出售':result==='saved'?'已入成品柜':'保存中'):
    !coffee&&!round.phase?'下一份 · '+names[round.queue[round.count]]:round.prompt;
  go.disabled=busy||round.finishing;
  go.textContent=failure?'重试保存':done?'随机下一单':'继续制作';
}
function start() {
  if(busy||service.pending)return;
  const recipe=drawRecipe(recipes,service.status.items,round?.recipe.id||localStorage.getItem(menuKey));
  round=new Round(mode,recipe);
  localStorage.setItem(menuKey,recipe.id);
  result='pending';action=null;lastStroke=0;
  hideBook();stage?.wake();render();
}
function hideBook(){
  collection?.close();tab='';$('book').hidden=true;
  $('recipes').setAttribute('aria-expanded','false');
  mask.invalidate();
}
function setSummary(){
  const s=service.status;
  if(tab==='options'){
    $('summary').textContent=!$('typing').checked?'仅手动制作，点按小店就能继续。':
      state?.prefs.standbyMode||state?.listening===false?'联动已暂停，需在桌宠菜单开启键鼠联动。仍可点按制作。':
      '打字时小猫会自己忙活，卖出前成品一直保留。';
  }else if(tab==='stock'){
    $('summary').textContent='今日 '+s.earned+' / '+s.limit+' 小鱼干 · 本地零点重置，成品保留';
  }else{
    const found=recipes.filter(r=>s.items[r.id]?.made).length;
    $('summary').textContent='已点亮 '+found+' / '+recipes.length+' · 随机出单，点亮后可看 3D';
  }
}
function openBook(which,keepScroll=false) {
  if(!recipes||!service.status)return;
  const initial=tab!=='recipes';
  collection.close();
  tab=which;action=null;
  guideUntil=-1;$('guide').hidden=true;
  if(!keepScroll)$('toast').hidden=true;
  $('recipes').setAttribute('aria-expanded','true');
  const stock=tab==='stock',s=service.status,list=$('pages');
  const y=keepScroll?list.scrollTop:0;
  $('options').hidden=tab!=='options';list.hidden=!stock;
  $('album').hidden=tab!=='recipes';
  $('book').hidden=false;
  $('listRecipes').setAttribute('aria-pressed',String(tab==='recipes'));
  $('listStock').setAttribute('aria-pressed',String(stock));
  $('settings').setAttribute('aria-pressed',String(tab==='options'));
  setSummary();
  render();
  mask.invalidate();
  if(tab==='options')return;
  const url='wardrobe-assets/'+mode+'-menu.webp';
  if(tab==='recipes'){
    collection.show(s.items,initial?(recipes.find(r=>r.id===s.last?.recipe)||round.recipe).category:null);
    return;
  }
  const fragment=document.createDocumentFragment();
  function row(recipe,stars=0,count=0) {
    const item=document.createElement('div');
    item.className='entry';
    const thumb=document.createElement('i');
    thumbnail(thumb,recipes,recipe,url);
    const info=document.createElement('div'),title=document.createElement('strong'),hint=document.createElement('small');
    title.textContent=recipe.name;
    hint.textContent='★'.repeat(stars)+'  ·  库存 '+count;
    info.append(title,hint);
    const pick=document.createElement('button');
    const {amount}=sale(s,recipe.id,stars);
    pick.textContent=amount?'卖 '+amount+' 小鱼干':'今日已满';
    pick.disabled=!amount||busy||!!service.pending;
    pick.onclick=()=>transact('sell',recipe.id,stars);
    item.append(thumb,info,pick);fragment.append(item);
  }
  for(const recipe of recipes) {
    const dish=s.items[recipe.id];
    if(!dish)continue;
    for(const stars of [3,2,1]){
      const count=dish.stock[stars-1];
      if(count)row(recipe,stars,count);
    }
  }
  if(!fragment.children.length) {
    const empty=document.createElement('p');
    empty.textContent='做好的'+(coffee?'饮品':'小炒')+'会放在这里，随时可以出售。';
    fragment.append(empty);
  }
  list.replaceChildren(fragment);list.scrollTop=y;
}
async function transact(verb,id,stars){
  if(busy)return;
  busy=true;
  render();
  try {
    const fresh=!service.status.items[id]?.made;
    const status=await service.send(verb,id,stars);
    if(verb==='finish'){
      result='saved';finishedAt=performance.now();
      sound.cue('done',coffee);
      toast((fresh?'图鉴点亮 · ':'完成 · ')+round.recipe.name+'　'+'★'.repeat(stars));
    }else{
      if(round.done&&round.recipe.id===id&&stars===round.stars)result='sold';
      sound.cue('sold',coffee);
      toast('已售出　+'+status.paid+' 小鱼干');
    }
    updateStatus();
  }catch{
    toast('保存未完成，点菜单重试');
  }finally{
    busy=false;render();
    if(tab)openBook(tab,true);
  }
}
function retry(){
  const o=service.pending;
  if(o&&!busy)transact(o.action,o.recipe,o.stars);
}

// No persistent HUD. A short hint is shown only for direct interaction,
// including a narrow timing cue while the player is controlling a shot.
function guide(){
  const visible=!tab&&round&&!round.done&&!round.finishing&&performance.now()<guideUntil;
  if(!visible){if(!$('guide').hidden)$('guide').hidden=true;return;}
  const label=!coffee&&round.phase===0?'点按加入'+names[round.queue[round.count]]:round.hint;
  const node=$('guide').querySelector('span');
  if(node.textContent!==label)node.textContent=label;
  $('guide').hidden=false;
  $('timing').hidden=!round.timing;
  if(round.timing){
    const [a,b]=round.target;
    $('zone').style.left=a*100+'%';$('zone').style.width=(b-a)*100+'%';
    $('marker').style.left=round.marker*100+'%';
  }
}
function cue(event,manual=false){
  if(!event)return;
  if(event==='done'){
    $('guide').hidden=true;
    stage?.serve();
    transact('finish',round.recipe.id,round.stars);return;
  }
  if(manual) {
    $('toast').hidden=true;
    guideUntil=performance.now()+(round.timing?4400:1770);
  }
  if(event!=='work'&&manual)sound.cue(event,coffee);
  if(event!=='stroke'&&event!=='work')render();
}
function primary(){
  if(!round||tab||busy||service.busy)return;
  if(service.pending){retry();return;}
  if(round.done){openBook('stock');return;}
  stage?.wake();round.beat();cue(round.action(),true);
}
function pulse(){
  const now=performance.now();
  if(!stage||!round||tab||action||document.hidden||!$('typing').checked||state?.prefs.standbyMode)return;
  stage.keyPulse();
  if(busy||service.pending||service.busy||round.done&&now-finishedAt<1550){
    round.beat();
    return;
  }
  if(round.done)start();
  guideUntil=-1;
  const event=round.pulse();
  cue(event);
  sound.cue(event==='toss'||event==='drop'?event:'stroke',coffee);
}
function begin(e){
  if(!round||tab||e.button!==0||action||!stage)return;
  const x=e.clientX/innerWidth,y=e.clientY/innerHeight;
  const sign=stage.hitSign(2*x-1,1-2*y);
  const part=sign?null:stage.pickCat(2*x-1,1-2*y);
  const tool=y>(coffee?.439:.51)&&y<.85&&x>(coffee?.21:.312)&&x<(coffee?.89:.688);
  action={id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,phase:round.phase,
    turn:e.shiftKey,sign,part,tool:!part&&!sign&&tool,moved:false,time:performance.now()};
  host.setPointerCapture(e.pointerId);
  sound.unlock();stage.wake();
}
function move(e){
  const x=e.clientX/innerWidth*2-1,y=e.clientY/innerHeight*2-1;
  stage?.move(x,y);
  if(!action){
    const sign=stage?.hitSign(x,-y);
    host.title=sign?'图鉴、成品或设置':'摸头、逗尾巴 · 点按制作 · 拖动移动 · Shift 拖动转向';
    host.style.cursor=sign?'pointer':'grab';
    return;
  }
  if(action.id!==e.pointerId)return;
  const dx=e.clientX-action.last;
  action.last=e.clientX;
  if(!action.moved&&Math.hypot(e.clientX-action.x,e.clientY-action.y)<5)return;
  action.moved=true;
  if(action.turn){stage.turn(dx*.012);return;}
  if(!action.tool){
    action=null;
    if(!api?.endDragFishing)host.releasePointerCapture(e.pointerId);
    controls.move();
    return;
  }
  if(action.phase!==round.phase||round.done||busy||service.pending)return;
  if(!coffee&&round.phase===2&&e.clientY-action.y<-innerHeight*.093&&!action.toss){
    action.toss=true;primary();return;
  }
  if(!dx)return;
  const amount=Math.min(.13,Math.abs(dx)/(innerWidth*.826));
  cue(round.stroke(amount,Math.sign(dx)),true);
}
function end(e){
  if(!action||action.id!==e.pointerId)return;
  const a=action;action=null;
  if(e.type!=='pointerup'||a.turn||a.moved)return;
  if(a.part){stage.react(a.part);return;}
  if(a.phase!==round.phase)return;
  if(a.sign)openBook('recipes');else primary();
}
function frame(dt){
  if(!round||tab)return;
  if(action?.tool&&coffee&&action.phase===0&&round.phase===0&&performance.now()-action.time>155&&!action.turn){
    action.moved=true;
    const cueName=round.stroke(dt*.604);
    if(performance.now()-lastStroke>116||cueName==='next'){lastStroke=performance.now();cue(cueName,true);}
  }
  cue(round.tick(dt));
  guide();
}

host.addEventListener('pointerdown',begin);
host.addEventListener('pointermove',move);
for(const type of ['pointerup','pointercancel','lostpointercapture'])host.addEventListener(type,end);
function hover(show){
  if(document.body.classList.toggle('hovering',show)===show)mask.invalidate();
}
window.addEventListener('pointermove',()=>{
  if(!document.body.classList.contains('hovering'))hover(true);
  clearTimeout(hoverTimer);
  hoverTimer=setTimeout(()=>hover(false),1800);
});
go.onclick=()=>{
  if(service.pending)return retry();
  hideBook();
  if(round.done)start();else primary();
};
$('rotate').onclick=()=>{hideBook();stage?.turn(Math.PI/4);};
$('reset').onclick=()=>{hideBook();stage?.reset();};
$('recipes').onclick=$('listRecipes').onclick=()=>openBook('recipes');
$('listStock').onclick=()=>openBook('stock');
$('settings').onclick=()=>openBook('options');
$('back').onclick=hideBook;
$('wallet').onclick=()=>api?.openWardrobe?.();
$('audio').onclick=()=>{
  if(state?.prefs.sound===false){toast('桌宠已全局静音');return;}
  sound.toggle();setLook(state||{prefs:{}});sound.cue('toggle',coffee);
};
$('retry').onclick=()=>location.reload();
$('leave').onclick=close;
addEventListener('pointerdown',e=>{
  if(tab&&!e.target.closest('#book')){
    e.preventDefault();e.stopPropagation();hideBook();
  }
},true);
addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    e.preventDefault();if(tab)hideBook();else close();
  }else if(!tab&&e.key==='F2'){
    e.preventDefault();openBook('recipes');
  }else if(!tab&&!e.target.closest('button,input')&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
    if(e.code==='Space'&&!e.repeat){
      e.preventDefault();sound.unlock();
      if(!state?.listening&&$('typing').checked)pulse();
    }else if(!state?.listening&&(e.key.length===1||['Enter','Backspace','Delete'].includes(e.key)))pulse();
  }
});
addEventListener('blur',()=>{action=null;});
addEventListener('pagehide',()=>{bookObserver.disconnect();collection?.dispose();stage?.dispose();sound.dispose();});
async function refreshDay(){
  if(busy||service.busy||service.pending||!lastDay||document.hidden)return;
  const date=new Date();
  const key=[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
  if(lastDay>=key)return;
  try{await service.refresh(recipes);updateStatus();if(tab)openBook(tab,true);}catch{}
}
addEventListener('focus',refreshDay);
setInterval(refreshDay,12000);
async function init(){
  api?.onMenuState?.(setLook);
  const [menu,look]=await Promise.all([
    fetch(coffee?'./kitchen/coffee.json':'../wok/wok-recipes.json').then(r=>r.json()),
    api.getMenuState()
  ]);
  recipes=menu.recipes;
  await service.refresh(recipes);
  if(!coffee)names=Object.fromEntries([...menu.staples,...menu.ingredients,...menu.seasonings].map(i=>[i.id,i.name]));
  collection=album($('album'),mode,recipes,'wardrobe-assets/'+mode+'-menu.webp',turntable(mode));
  start();
  setLook(state||look);updateStatus();
  stage=kitchenStage(host,state.prefs,()=>round,frame,mask);
  api.onAction?.(action=>{
    if(action!=='spin')return;
    if(tab)hideBook();
    stage.showcase();
  });
  api.onFishingActivity?.(pulse);
}
init().catch(showFailure);
