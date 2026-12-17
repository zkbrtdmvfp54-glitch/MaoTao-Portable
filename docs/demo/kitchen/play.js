import { kitchenStage } from './stage.js?v=226';
import { Round } from './round.js';
import { album, drawRecipe } from './catalog.js';
import { turntable } from './product.js';
import { shopSound } from './sound.js';

const $=id=>document.getElementById(id);
const host=window.frameElement?.maotaoFishing;
const coffee=new URLSearchParams(location.search).get('mode')==='coffee';
const mode=coffee?'coffee':'wok';
const key='maotao.shop.demo.'+mode;
const stageRoot=$('stage'),book=$('book'),go=$('action'),sound=shopSound(false);
const items=Object.create(null);
let recipes,round,stage,collection,active=true,drag,servedAt=0,last,feedbackTimer,ready=false,shown='';
// Resident shop cats keep their own outfits. The fishing island still
// follows the home cat, including uncommitted brush work.
const resident=coffee
  ? {coat:'siamese',accessory:'chefhat',neckAccessory:'pearl'}
  : {coat:'black',accessory:'carrothood'};
const look=()=>resident;
document.body.classList.toggle('coffee',coffee);
$('label').textContent=coffee?'饮品图鉴':'夜市图鉴';
document.title=coffee?'猫爪咖啡':'猫猫小炒';

// A demo can light up entries in this browser. No account, desktop IPC,
// fishing currency, typed text, or network writes are involved.
function restore(){
  try{
    const saved=JSON.parse(localStorage.getItem(key));
    for(const {id} of recipes){
      const r=saved?.items?.[id];
      if(Number.isSafeInteger(r?.made)&&r.made>0&&[1,2,3].includes(r.best))
        items[id]={made:r.made,best:r.best};
    }
    last=saved?.last;
  }catch{}
}
function total(){
  $('total').textContent=$('count').textContent=Object.keys(items).length+' / '+recipes.length;
}
function serve(){
  servedAt=performance.now();
  const {id,name}=round.recipe,old=items[id];
  items[id]={made:(old?.made||0)+1,best:Math.max(old?.best||0,round.stars)};
  last=id;
  try{localStorage.setItem(key,JSON.stringify({items,last}));}catch{}
  total();
  stage.serve();
  clearTimeout(feedbackTimer);
  $('feedback').textContent=(old?'完成':'图鉴点亮')+' · '+name;
  feedbackTimer=setTimeout(()=>{$('feedback').textContent='';},1900);
}
function next(){
  round=new Round(mode,drawRecipe(recipes,items,round?.recipe.id||last));
  $('order').textContent=round.recipe.name;
  $('feedback').textContent='';
  stage?.wake();
  shown='';
  render();
}
function render(){
  const step=round.done?'随机下一单':round.finishing?coffee?'出杯中':'装盘中':round.prompt;
  const pct=Math.round(100*(round.done?1:round.timing?round.marker:round.progress));
  const signature=step+'/'+pct;
  if(signature===shown)return;
  shown=signature;
  go.disabled=round.finishing;
  go.textContent=step;
  $('amount').textContent=round.done?'★'.repeat(round.stars):pct+'%';
  $('tip').textContent=round.done?'点图鉴，旋转查看已收集的成品':round.timing?'敲键盘继续，或在金色区点按'+step:'敲键制作 · 摸摸头 · 逗尾巴 · 拖动旋转';
  const track=$('track');
  track.setAttribute('aria-valuenow',pct);
  track.classList.toggle('timing',round.timing);
  if(round.timing){
    const [a,b]=round.target;
    $('zone').style.left=a*100+'%';$('zone').style.width=(b-a)*100+'%';
    $('pin').style.left=pct+'%';
  }else $('fill').style.transform='scaleX('+pct/100+')';
}
function cue(event){
  if(event==='done')serve();
  if(event)sound.cue(event==='work'?'stroke':event,coffee);
  render();
}
function frame(dt){
  if(!active||book.open)return;
  const event=round.tick(dt);
  if(event||round.timing)cue(event);
}
function pulse(){
  if(!active||!stage||book.open||document.hidden||drag)return;
  stage.keyPulse();
  if(round.done){
    if(performance.now()-servedAt<1550){round.beat();return;}
    next();
  }
  cue(round.pulse());
}
function action(){
  if(!active||!stage||book.open)return;
  sound.unlock();
  if(round.done)return next();
  stage.wake();round.beat();
  cue(round.action());
}
function openBook(){
  if(!active||!collection||book.open)return;
  collection.show(items,(recipes.find(r=>r.id===last)||round.recipe).category);
  book.showModal();
  stage.setVisible(false);
}
$('open').onclick=openBook;
$('back').onclick=()=>book.close();
book.addEventListener('close',()=>{collection.close();stage.setVisible(active);});
book.addEventListener('click',e=>{
  if(e.target!==book)return;
  const r=book.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)book.close();
});
go.onclick=action;
$('audio').onclick=()=>{
  sound.toggle();
  $('audio').setAttribute('aria-pressed',String(sound.enabled));
  sound.cue('toggle',coffee);
  stageRoot.focus({preventScroll:true});
};
stageRoot.addEventListener('pointerdown',e=>{
  if(!stage||e.button!==0||drag)return;
  stageRoot.setPointerCapture(e.pointerId);
  const [x,y]=coords(e);
  const part=stage.hitSign(x,-y)?null:stage.pickCat(x,-y);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,moved:false,part};
  sound.unlock();
});
function coords(e){
  const r=stageRoot.getBoundingClientRect();
  return [2*(e.clientX-r.left)/r.width-1,2*(e.clientY-r.top)/r.height-1];
}
stageRoot.addEventListener('pointermove',e=>{
  if(!stage)return;
  if(!drag){stage.move(...coords(e));return;}
  if(e.pointerId!==drag.id)return;
  if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return;
  drag.moved=true;
  stage.turn((e.clientX-drag.last)*.014);drag.last=e.clientX;
});
function release(e){
  if(drag?.id!==e.pointerId)return;
  const tap=!drag.moved&&e.type==='pointerup';
  const part=drag.part;
  drag=null;
  if(tap){
    if(part){stage.react(part);return;}
    const [x,y]=coords(e);
    if(stage.hitSign(x,-y))openBook();
    else action();
  }
}
for(const event of ['pointerup','pointercancel','lostpointercapture'])stageRoot.addEventListener(event,release);
stageRoot.ondblclick=()=>stage?.reset();
addEventListener('keydown',e=>{
  if(!active||book.open||e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key==='Escape'){e.preventDefault();host?.leave();return;}
  if(e.key==='F2'){e.preventDefault();openBook();return;}
  if(e.target.closest('input,select,textarea,[contenteditable]'))return;
  if(e.target.closest('button')&&(e.code==='Space'||e.key==='Enter'))return;
  if(e.key.length===1||['Enter','Backspace','Delete'].includes(e.key)){
    if(e.code==='Space')e.preventDefault();
    sound.unlock();pulse();
  }
});
function setVisible(on){
  active=on;
  if(!active)drag=null;
  else stage.setCat(look());
  stage.setVisible(active&&!book.open);
}
function connect(){
  if(ready)return;
  ready=true;
  host?.connect({setVisible,pulse});
}
async function init(){
  const res=await fetch(coffee?'coffee.json':'wok-recipes.json');
  if(!res.ok)throw Error('无法加载图鉴');
  recipes=(await res.json()).recipes;
  restore();total();next();
  collection=album(book.querySelector('.album'),mode,recipes,mode+'-menu.webp',turntable(mode));
  stage=kitchenStage(stageRoot,look(),()=>round,frame,{send:connect,invalidate(){}});
}
addEventListener('pagehide',e=>{
  if(e.persisted)return;
  collection?.dispose();stage?.dispose();sound.dispose();
});
init().catch(err=>{
  $('feedback').textContent='无法打开小店，请检查浏览器的图形加速设置';
  host?.error();
  console.warn(err.message);
});
