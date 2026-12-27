import { MaoAuth } from './auth.js?v=skills28';
import { catalogue, builtIns } from './skill-catalog.js?v=230';

const $=id=>document.getElementById(id);
const symbol=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
const demo=!!MaoAuth.preview;
const bundled=demo&&location.protocol!=='file:'&&!!window.__TAURI__;
const downloaded=new Set(),busy=new Set();
let category='全部',timer,epoch=0;
function say(text){
  $('status').textContent=text;
  $('status').hidden=false;
  clearTimeout(timer);
  timer=setTimeout(()=>{$('status').hidden=true;},4200);
}
function light(night){
  document.documentElement.dataset.light=night?'night':'day';
  $('light').setAttribute('aria-pressed',String(night));
}
try{light(localStorage.getItem('maotao-web-light')==='night');}catch{}
$('light').onclick=()=>{
  light(document.documentElement.dataset.light!=='night');
  try{localStorage.setItem('maotao-web-light',document.documentElement.dataset.light);}catch{}
};
if(demo){
  const label=bundled?'体验版 · 本机同步':'离线预览';
  document.querySelector('[data-auth-slot]').textContent=label;
  document.querySelector('header .primary').hidden=true;
  $('skill-intro').textContent=bundled?
    '点下载，回到小猫的「技能」里就能试用。':'挑个技能，复制技能码到体验版「技能」里。';
  $('sync-help').firstElementChild.textContent=bundled?
    '这是体验版内置的官网预览。下载后，右键小猫，打开「技能」。本次体验只在本机生效，不会写入正式账号。':
    '浏览器预览中的下载只在本页演示。要直接同步，请从体验版「技能 → 技能广场」进入，或复制技能码到桌宠。';
  for(const a of document.querySelectorAll('a[href^="./"]')){
    if(a.hasAttribute('aria-current')){a.href='#';continue;}
    a.href='https://maotao-desk.top/'+a.getAttribute('href').slice(2);
    a.target='_blank';a.rel='noopener noreferrer';
    if(bundled)a.addEventListener('click',event=>{
      event.preventDefault();say('体验版内置预览仅展示技能广场，其他页面可在官网查看。');
    });
  }
}
function subtitle(){
  const u=MaoAuth.getUser();
  $('sync-state').textContent=demo?(bundled?'只同步到本机体验版':'浏览器预览 · 可复制技能码'):
    u?'同步至 '+(u.publicId||'当前账号'):'同账号自动同步 · 也可复制技能码';
}
const categories=['全部','提醒','效率','放松','内置玩法'];
for(const item of categories){
  const b=document.createElement('button');
  b.textContent=item;
  b.onclick=()=>{category=item;filter();};
  $('categories').append(b);
}
function filter(){
  const q=$('query').value.trim().toLowerCase();
  for(const b of $('categories').children)b.setAttribute('aria-pressed',String(b.textContent===category));
  for(const id of ['downloads','builtins']){
    let n=0;
    for(const card of $(id).querySelectorAll('article')){
      card.hidden=!((category==='全部'||card.dataset.category===category)&&card.dataset.words.includes(q));
      if(!card.hidden)n++;
    }
    $(id).hidden=!n;
  }
  $('no-results').hidden=!$('downloads').hidden||!$('builtins').hidden;
}
$('query').oninput=filter;
$('clear-search').onclick=()=>{category='全部';$('query').value='';filter();$('query').focus();};

function mark(){
  subtitle();
  for(const s of catalogue){
    const b=$('get-'+s.id),has=downloaded.has(s.id);
    b.disabled=busy.has(s.id);
    b.classList.toggle('added',has);
    const label=b.disabled?'添加中…':has?'再次下载':'下载技能';
    b.innerHTML=symbol(has?'check':'download')+label;
    b.setAttribute('aria-label',label+' · '+s.name);
    b.title=has?'重新同步，恢复从本机移除的技能':'添加到桌面小猫';
  }
}
async function refresh(){
  const u=MaoAuth.getUser(),stamp=++epoch;
  downloaded.clear();busy.clear();mark();
  if(!u)return;
  try{
    const ledger=await MaoAuth.service.mySkills();
    if(stamp!==epoch||ledger?.publicId!==MaoAuth.getUser()?.publicId)return;
    for(const item of ledger.items)downloaded.add(item.id);
    mark();
  }catch{
    if(stamp===epoch)$('sync-state').textContent='暂时无法同步，可复制技能码';
  }
}
async function download(s){
  if(busy.has(s.id))return;
  const who=MaoAuth.getUser(),stamp=epoch;
  if(!who)return;
  busy.add(s.id);mark();
  try{
    const item=await MaoAuth.service.downloadSkill(s.id);
    if(stamp!==epoch||who.publicId!==MaoAuth.getUser()?.publicId)return;
    if(item?.id!==s.id||!Number.isSafeInteger(item.revision)||item.revision<1)throw Error();
    downloaded.add(s.id);
    say(demo&&!bundled?'已模拟下载「'+s.name+'」。复制 '+s.code+' 到体验版即可试用。':
      '已添加「'+s.name+'」，回到小猫的「技能」里看看吧。');
  }catch{
    if(stamp===epoch)say('下载未完成，请稍后重试，或复制技能码添加。');
  }finally{
    if(stamp===epoch){busy.delete(s.id);mark();}
  }
}
async function copy(s,el){
  const text=s.code;
  try{
    await navigator.clipboard.writeText(text);
    say('已复制 '+text+'，粘贴到桌宠「技能」底部即可添加。');
  }catch{
    const range=document.createRange();
    range.selectNodeContents(el.querySelector('code'));
    const selection=window.getSelection();
    selection.removeAllRanges();selection.addRange(range);
    let copied=false;
    try{copied=document.execCommand('copy');}catch{}
    say(copied?'已复制 '+text:'请手动复制技能码 '+text);
  }
}
function card(def,installed){
  const node=document.createElement('article');
  node.className='skill-card';
  node.dataset.kind=def.id;
  if(installed)node.id=def.id;
  node.dataset.category=installed?'内置玩法':def.category;
  node.dataset.words=[def.name,def.description,def.code||'',def.detail||'',def.keywords||'',def.id].join(' ').toLowerCase();
  // Static catalogue, shipped alongside the client. No profile text or server HTML.
  node.innerHTML='<div class="illustration"><img alt="" width="512" height="384" src="skills-art/'+def.id+'.webp">'+
    (installed?'':'<span>'+def.category+'</span>')+'</div>'+
    '<div class="card-copy"><h3>'+def.name+'</h3><p>'+def.description+'</p></div>';
  if(def.since){
    const mark=document.createElement('span');
    mark.textContent='v'+(def.updated||def.since);
    if(def.updated)mark.title='v'+def.since+' 加入，v'+def.updated+' 更新';
    node.querySelector('.illustration').append(mark);
  }
  if(def.id==='cannon'||def.id==='ride'){
    const ride=def.id==='ride';
    const play=document.createElement('a');
    play.href=ride?'./demo/ride/':'./index.html#cannon';
    play.className=ride?'play-ride':'play-cannon';
    play.setAttribute('aria-label',ride?'试玩毛桃兜风，挑战随机六站环游':'试玩果冻爪炮，放烟花或玩泡泡消');
    play.innerHTML=symbol(ride?'cat':'spark')+(ride?'去跑酷':'试玩');
    node.append(play);
  }
  if(!installed){
    const actions=document.createElement('div');
    actions.className='skill-actions';
    actions.innerHTML='<button class="copy-code" title="复制技能码" aria-label="复制 '+def.name+' 技能码">'+
      symbol('copy')+'<code>'+def.code+'</code></button><button id="get-'+def.id+'" class="get"></button>';
    actions.querySelector('.copy-code').onclick=e=>copy(def,e.currentTarget);
    actions.querySelector('.get').onclick=()=>MaoAuth.requireAuth('登录后，技能会同步到同一账号的桌宠。',()=>download(def));
    node.append(actions);
  }
  return node;
}
for(const s of catalogue)$('skill-list').append(card(s,false));
for(const s of builtIns)$('builtin-list').append(card(s,true));
if(['#ride','#cannon','#wand'].includes(location.hash))$(location.hash.slice(1)).scrollIntoView({block:'center'});
filter();mark();
MaoAuth.onChange(refresh);MaoAuth.ready.then(refresh);

const sample=new Audio('skills-art/65.mp3');
sample.preload='auto';
const active=new Set(),keys=[...$('listen-keys').children],labels=['♪','♫','♬','♪'];
function sound(b){
  if(active.size>=8){const first=active.values().next().value;first.pause();active.delete(first);}
  const a=sample.cloneNode();
  a.preservesPitch=false;
  a.playbackRate=2**((Number(b.dataset.pitch)-65)/12);
  a.volume=.56;
  active.add(a);
  a.onended=()=>active.delete(a);
  a.play().catch(()=>{active.delete(a);say('暂时无法播放钢琴音色。');});
  b.classList.add('pressed');
  window.setTimeout(()=>b.classList.remove('pressed'),155);
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const index=keys.indexOf(b),note=document.createElement('span');
  note.textContent=labels[index];
  note.style.left=[21,34,65,78][index]+'%';
  note.style.setProperty('--drift',index<2?'-42px':'42px');
  $('piano-fx').append(note);
  setTimeout(()=>note.remove(),1150);
}
for(const b of keys)b.onclick=()=>sound(b);
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.repeat||e.isComposing||
     e.target.closest('input,textarea,select,[contenteditable],dialog,[role="dialog"]'))return;
  const b=keys.find(b=>e.code==='Key'+b.textContent);
  if(b)sound(b);
});
window.addEventListener('pagehide',()=>{for(const a of active)a.pause();active.clear();});
