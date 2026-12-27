import {watchPlayer} from '../resource-key.js';
import { brand } from '../desk-ui.js';
import { badges, loadCollections, collect, dayKey, fmt, hourSpan, level, papers, rareChance, snapshot } from './journal.js';
import { dayHistory, localDate, matches, memento, rankAt, recentDays } from './records.js';
import { medal, pin, design, serial } from './enamel.js';
import { inspectPin } from './casting.js';
import { drawPaper } from './paper.js';
import { cardFoil } from './foil.js';

const player=watchPlayer();
const api=window.maotao, $=id=>document.getElementById(id);
const all=q=>[...document.querySelectorAll(q)];
const set=(id,value)=>{$(id).textContent=value};
const choose=(element,active)=>element.setAttribute('aria-pressed',String(active));
const week='日一二三四五六';
const sheet=$('co-receipt'),frame=sheet.closest('.co-paper');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const foil=cardFoil(frame,sheet,reduced);
const key='maotao.receipt.v1', metaKey='maotao.receipt.notes', titleKey='maotao.receipt.title';
const read=(id)=>{try{return localStorage.getItem(player.key(id))}catch{return null}};
function data(id) {
  try { const value=JSON.parse(read(id)); if(value&&typeof value==='object'&&!Array.isArray(value))return value; }
  catch {}
  return {};
}
function save(id,value) {
  if(!player.active())return false;
  try { localStorage.setItem(player.key(id),typeof value==='string'?value:JSON.stringify(value)); return true; }
  catch { toast('本机存储不可用，改动仅本次有效'); return false; }
}
let notice;
function toast(s) {
  clearTimeout(notice);set('status',s);
  notice=setTimeout(()=>set('status',''),3300);
}
const original=data(key),notes=data(metaKey),album={};
for(const p of papers)if(localDate(original.album?.[p.id]))album[p.id]=original.album[p.id];
const moments=data('maotao.receipt.moments');
let earned=collect({done:false},original.earned);
let tiers=[], tier, state, selected, today, days=new Map(), category='', period=30, tab='diary', inspecting;
let request=0, busy=false, pending=false, lastPrint='',lastSignature='', lastTier=-1;
function storeNote(d) {
  // A single local entry per date, no text sent over IPC.
  const note=$('note').value.slice(0,40);
  notes[d.today]={...notes[d.today],note, rank:$('include-rank').checked};
  for (const date of Object.keys(notes).sort().slice(0,-367))delete notes[date];
  save(metaKey,notes);
}
function liveDay(s) {
  const d=snapshot(s,data('maotao.fishing.v2'),read('maotao.clockOutDate'));
  d.totalKeys=Math.max(d.keys,s.activity?.totalKeys||0);
  return d;
}
function addToAlbum(d) {
  if(!d.done)return;
  const id=d.card||'cream';
  if(!album[id]||album[id]>d.today)album[id]=d.today;
}
function sync(s,force=false) {
  if(!s?.prefs||!tiers.length||!player.active(s))return;
  const d=liveDay(s);
  const delta=[d.today,d.done,d.card,d.keys,d.clicks,d.caught,d.coat,d.pets,d.duo,d.bag,d.snow,d.treat,d.moon,d.aura,d.fish,d.rounds,Math.floor(d.focus/60),Math.floor(d.seconds/60),d.totalKeys,d.unlocked.join(',')].join('|');
  state=s;
  if(!force&&lastSignature===delta)return;
  lastSignature=delta;
  const old=today;
  if(old&&old.today!==d.today){
    days.set(old.today,old);
    if(selected===old.today)selected=null;
    loadHistory();
  }
  today=d;days.set(today.today,today);
  if(!selected||!days.has(selected))selected=d.today;
  const prior=earned,count=Object.keys(earned).length;
  earned=collect(today,earned);
  if(Object.keys(earned).length>count) {
    for(const id of Object.keys(earned))if(!prior[id])moments[id]={day:earned[id],record:memento(id,d)};
    save('maotao.receipt.moments',moments);
  }
  const total=Object.keys(earned).length,previous=Object.keys(album).length;
  addToAlbum(d);
  if(total!==count||d.done&&(previous!==Object.keys(album).length||force)){
    save(key,{earned,album});
    if(total>count)toast('解锁 '+(total-count)+' 枚新徽章'+(level(count)<level(total)?'  ·  升至 Lv.'+level(total):''));
  }
  if(d.done&&notes[d.today]?.caught!==d.caught) {
    notes[d.today]={...notes[d.today],caught:d.caught};save(metaKey,notes);
  }
  tier=rankAt(tiers,d.totalKeys);
  if(tier.index!==lastTier) {
    setTitle();
    lastTier=tier.index;
    $('current-rank').innerHTML=medal(tier.tier,tier.step)+'<span>'+tier.tier.name+' '+roman(tier.step)+'</span>';
  }
  renderTab();
}
function roman(i){return ['','Ⅰ','Ⅱ','Ⅲ'][i]}
async function loadHistory(){
  try {
    const rows=await api.reviewHistory();
    if(!player.active())return;
    const history=dayHistory(rows,notes);
    for(const d of history.values())addToAlbum(d);
    if(today)history.set(today.today,today);
    days=history;
    if(today){if(!days.has(selected))selected=today.today;renderTab();}
  } catch {toast('历史记录暂时打不开，仍可查看今日复盘')}
}
async function refresh(force=false){
  const generation=++request;
  try {const s=await api.getMenuState();if(!pending&&generation===request)sync(s,force);}
  catch {toast('未能更新统计，稍后将重试')}
}
function selectDay(key) {
  if(pending||!days.has(key))return;
  selected=key;
  renderDay();
  foil.reveal();
}
function step(n){
  const available=[...days.keys()].sort();selectDay(available[available.indexOf(selected)+n]);
}
function duration(sec){
  return sec<3600?Math.floor(sec/60)+'<small>分</small>':Math.floor(sec/3600)+'<small>时</small>'+String(Math.floor(sec/60)%60).padStart(2,'0')+'<small>分</small>';
}
function barChart(d){
  const bars=$('bars');
  const peak=d.best<0?(d.missing?'暂无分时记录':'尚无活动'):'高峰 '+hourSpan(d.best);
  set('hover-hour',peak);
  if(bars.dataset.snapshot===d.today+'-'+d.keys+'-'+d.clicks)return;
  bars.dataset.snapshot=d.today+'-'+d.keys+'-'+d.clicks;
  const hadFocus=bars.contains(document.activeElement)?document.activeElement.dataset.hour:null;
  const max=Math.max(1,d.high);
  const items=d.bars.map((v,h)=>{
    const b=document.createElement('button');
    b.dataset.hour=h;b.className=h===d.best?'peak':'';
    const detail=hourSpan(h)+' · '+fmt(d.kh[h])+' 键 / '+fmt(d.ch[h])+' 次点击';
    b.title=detail;b.setAttribute('aria-label',detail);
    b.tabIndex=h===Number(hadFocus??Math.max(d.best,0))?0:-1;
    const height=v?Math.max(7,Math.round(v/max*76)):3;
    for (const [n,cls] of [[d.kh[h],'presses'],[d.ch[h],'clicks']]) {
      if(!n)continue;
      const bar=document.createElement('i');bar.className=cls;bar.style.height=Math.max(1,height*n/v)+'px';b.append(bar);
    }
    if(!v)b.innerHTML='<i class="empty" style="height:3px"></i>';
    b.onfocus=b.onmouseenter=()=>set('hover-hour',detail);
    b.onblur=b.onmouseleave=()=>set('hover-hour',peak);
    b.onkeydown=e=>{
      const next={ArrowRight:h+1,ArrowLeft:h-1,Home:0,End:23}[e.key];
      if(!items[next])return;
      e.preventDefault();b.tabIndex=-1;items[next].tabIndex=0;items[next].focus({preventScroll:true});
    };
    return b;
  });
  bars.replaceChildren(...items);if(hadFocus!=null)items[hadFocus]?.focus({preventScroll:true});
}
function calendar(){
  const keys=[...days.keys()].sort().reverse();
  const idx=keys.indexOf(selected);
  $('prev').disabled=pending||idx===keys.length-1;
  $('next').disabled=pending||!idx;
  $('today').hidden=selected===today.today;
  const range=recentDays(today.today,period);
  const hits=range.filter(k=>days.get(k)?.done);
  set('check-count',hits.length+' / '+period+' 天');
  const base='hover-day',heat=$('heat'), hint='金点表示已打卡，点日期回看';
  set(base,hint);
  const max=Math.max(1,...range.map(k=>{const row=days.get(k);return row?row.keys+row.clicks:0}));
  const items=range.map(k=>{
    const d=days.get(k),b=document.createElement('button');
    b.dataset.date=k;b.disabled=!d;
    if(d){
      const n=d.keys+d.clicks;
      b.dataset.activity=n?Math.max(1,Math.ceil(Math.sqrt(n/max)*4)):'0';
      if(d.done)b.className='done';
    }
    const tag=k.slice(5).replace('-','.')+' · '+(d?fmt(d.keys)+' 键 / '+fmt(d.clicks)+' 点击'+(d.done?' · 已打卡':''):'暂无记录');
    b.onmouseenter=b.onfocus=()=>set(base,tag);
    b.onmouseleave=b.onblur=()=>set(base,hint);
    b.title=tag;b.setAttribute('aria-label',k+' '+tag);
    b.textContent=period===90?'':period===7?k.slice(5).replace('-','.'):String(Number(k.slice(8)));
    choose(b,k===selected);
    b.onclick=()=>selectDay(k);
    return b;
  });
  const focused=heat.contains(document.activeElement)?document.activeElement.dataset.date:null;
  heat.dataset.days=period;heat.replaceChildren(...items);
  if(focused)items.find(x=>x.dataset.date===focused)?.focus({preventScroll:true});
  all('[data-days]').forEach(b=>choose(b,Number(b.dataset.days)===period));
  const select=$('older');
  if(select.dataset.count!==String(keys.length)||select.options[0]?.value!==keys[0]||select.dataset.confirmed!==String(today.done)){
    select.dataset.count=keys.length;select.dataset.confirmed=today.done;
    select.replaceChildren(...keys.map(k=>{
      const d=days.get(k);
      const rank=d.done?papers.find(p=>p.id===(d.card||'cream'))?.rank:'未打卡';
      return new Option(k.replaceAll('-','.')+'  ·  '+rank,k);
    }));
  }
  select.value=selected;select.disabled=pending;
}
function printCard(d,force=false) {
  const confirmed=d.done,isToday=d.today===today.today;
  const p=confirmed&&papers.find(p=>p.id===(d.card||'cream'));
  const name=p?p.rank+' · '+p.label:isToday?'打卡后揭晓':'当日未打卡';
  $('card-head').innerHTML='<b>毛桃陪伴小票</b><span>'+name+'</span>';
  $('claim').hidden=confirmed||!isToday;
  $('claim').disabled=pending;
  $('claim').textContent=pending?'正在开卡…':'打卡开盲盒  +10 小鱼干';
  $('save').hidden=$('copy').hidden=!confirmed;
  $('save').disabled=$('copy').disabled=pending;
  $('card-buttons').hidden=!isToday&&!confirmed;
  set('print-hint',confirmed?'移动鼠标看卡面反光  ·  1200 × 1760':isToday?'每天随机一张，打卡后即可保存':'可回看当日统计，往日不补抽');
  frame.dataset.rank=p?.rank||'sealed';sheet.dataset.paper=p?.id||'sealed';
  const dayTier=rankAt(tiers,d.totalKeys);
  const rankLabel=$('include-rank').checked?dayTier.tier.name+' '+roman(dayTier.step):'';
  const note=$('note').value;
  const book=Object.fromEntries(Object.entries(earned).filter(([,date])=>date<=d.today));
  const sig=JSON.stringify([d.today,d.keys,d.clicks,d.rounds,d.focus>>5,d.seconds>>5,d.coat,d.fish,d.caught,rankLabel,note,name,book]);
  if(lastPrint===sig&&!force)return;
  lastPrint=sig;
  drawPaper(sheet,{day:{...d,rankLabel},id:p?.id||'cream',note,book});
  foil.set(p?.rank||'');
}
function renderDay(){
  const d=days.get(selected);if(!d)return;
  $('date').innerHTML=d.today.replaceAll('-','.')+' <small>周'+week[d.weekday]+'</small>';
  set('streak',d.streak?'连续打卡 '+d.streak+' 天':d.done?'已打卡':'');
  $('figures').innerHTML=[['敲键次数',fmt(d.keys)],['鼠标点击',fmt(d.clicks)],['专注时长',duration(d.focus)],['桌面陪伴',duration(d.seconds)]]
    .map(([label,value])=>'<div><span>'+label+'</span><strong>'+value+'</strong></div>').join('');
  barChart(d);calendar();
  if($('note').dataset.date!==selected){
    $('note').dataset.date=selected;
    $('note').value=String(notes[selected]?.note||'').slice(0,40);
    $('include-rank').checked=Boolean(notes[selected]?.rank);
  }
  set('letters',$('note').value.length+' / 40');
  printCard(d);
}
function openCard() {
  const wrap=$('co-wrap');
  if(reduced.matches||!wrap.animate){wrap.hidden=true;return}
  wrap.hidden=false;
  wrap.getAnimations().forEach(a=>a.cancel());
  const a=wrap.animate([{transform:'rotateY(0)',opacity:1},{transform:'rotateY(-89deg) translateY(-3%)',opacity:.6}],{duration:290,easing:'ease-in'});
  a.onfinish=()=>{wrap.hidden=true;foil.reveal()};
}
async function stamp(){
  if(pending||!today||today.done||selected!==today.today)return;
  const date=selected, count=Object.keys(earned).length;
  pending=true;request++;
  printCard(today);
  if(!reduced.matches)$('co-wrap').hidden=false;
  try {
    const data=await api.checkIn(date,level(count));
    if(data?.activity?.lastCheckIn!==date||dayKey()!==date)throw Error();
    if(!player.active(data))return;
    save('maotao.clockOutDate',date);
    sync(data,true);
    api.menuCommand?.({type:'perform',value:'happy'});
    openCard();
  } catch {
    $('co-wrap').hidden=true;
    toast('打卡未确认，请检查日期或重试');
  } finally {pending=false;renderDay();refresh();}
}
async function exportCard(copy) {
  const d=days.get(selected);
  if(!d?.done||pending)return;
  try{
    const data=foil.png();
    if(copy) {
      if(!navigator.clipboard?.write||typeof ClipboardItem==='undefined')throw Error();
      const bytes=Uint8Array.from(atob(data.slice(data.indexOf(',')+1)),c=>c.charCodeAt(0));
      const blob=new Blob([bytes],{type:'image/png'});
      await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);
      toast('闪卡已复制，可以直接粘贴');
    }else{
      const a=document.createElement('a');a.href=data;
      a.download='毛桃陪伴小票-'+selected+'-'+sheet.dataset.paper+'.png';
      a.click();
    }
  }catch{toast(copy?'未能复制，请尝试保存高清图':'导出失败，请重试')}
}
function titleOf(t){return t.tier.name+' '+roman(t.step)}
function setTitle() {
  const user=read(titleKey);
  if(!user||user==='off')return false;
  const current=tier.tier.id+'.'+tier.step;
  if(user!==current)save(titleKey,current);
  return true;
}
function showRank(t,stage) {
  const i=tiers.indexOf(t),at=t.at[stage-1], owned=tier.keys>=at;
  return inspectPin({art:design(t.id,false,stage),title:t.name+' '+roman(stage),owned,description:t.story,
    code:'LV · '+String(3*i+stage).padStart(2,'0'),state:owned?'已点亮':'还差 '+fmt(at-tier.keys)+' 键',
    rule:'累计敲键 '+fmt(at)+' 次',light:state.prefs.lightRenderer});
}
$('hero-pin').onclick=()=>showRank(tier.tier,tier.step);
function renderRank(){
  const t=tier;
  if(inspecting==null)inspecting=t.i;
  const display=setTitle();
  const pane=$('ranks');
  pane.style.setProperty('--tone',t.tier.light+'8a');
  pane.style.setProperty('--bar',t.tier.deep);
  if($('hero-pin').dataset.index!==String(t.index)){
    $('hero-pin').dataset.index=t.index;
    $('hero-pin').innerHTML=medal(t.tier,t.step);
  }
  set('all-keys',fmt(t.keys));set('tier-title',titleOf(t));
  $('climb').value=t.ratio*100;
  set('tier-hint',t.next?'再敲 '+fmt(t.left)+' 次，晋升 '+titleOf(t.next):'已点亮全部阶段');
  set('stage-count',(t.index+1)+' / '+t.stages+' 阶');
  set('pin-tier',display?'收起桌面称号':'桌面显示称号');choose($('pin-tier'),display);
  const grid=$('tiers');
  if(grid.dataset.index!==String(t.index)){
    grid.dataset.index=t.index;
    grid.replaceChildren(...tiers.map((r,i)=>{
      const btn=document.createElement('button');
      const phase=i>t.i?0:i===t.i?t.step:3;
      btn.innerHTML=medal(r,phase,i>t.i)+'<b>'+r.name+'</b><small>'+(i===t.i?'当前 · '+roman(phase):i<t.i?'已达成':fmt(r.at[0])+' 键')+'</small>';
      btn.onclick=()=>{inspecting=i;tierDetail();};
      return btn;
    }));
  }
  tierDetail();
}
function tierDetail(){
  all('#tiers button').forEach((b,i)=>choose(b,i===inspecting));
  const next=tiers[inspecting];
  const locked=next.at[0]>tier.keys,owned=next.gifts.every(k=>state.wardrobe?.unlocked?.includes(k));
  const wearing=state.prefs.accessory===next.gifts[0].slice(5)&&state.prefs.neckAccessory===next.gifts[1].slice(5);
  const label=locked?'还差 '+fmt(next.at[0]-tier.keys)+' 次敲键':!owned?'免费领取套装':wearing?'正在穿戴':'一键穿上';
  const root=$('tier-detail');
  const sig=[inspecting,owned,wearing,busy,locked,tier.index].join('|');
  if(root.dataset.signature===sig){set('outfit',label);return;}
  root.dataset.signature=sig;
  const phases=next.at.map((v,i)=>'<button aria-label="放大预览 '+next.name+' '+roman(i+1)+'">'+medal(next,i+1,v>tier.keys)+'<b>'+roman(i+1)+'</b><small>'+fmt(v)+' 键</small></button>');
  const items=next.gifts.map((k,i)=>'<figure><img src="../wardrobe-assets/'+k.replace(':','-')+'.webp" alt="'+next.labels[i]+'"><figcaption>'+next.labels[i]+'</figcaption></figure>');
  root.innerHTML='<h3>'+next.name+'</h3><p>'+next.story+'</p><div class="seals">'+phases.join('')+'</div>'+
    '<div class="gifts">'+items.join('')+'</div><button class="primary" id="outfit"></button>'+
    '<p>'+(owned?'已收入衣柜，可随时搭配':'抵达第一阶即可领取，不扣小鱼干')+'</p>';
  all('.seals button').forEach((btn,i)=>btn.onclick=()=>showRank(next,i+1));
  set('outfit',busy?'保存中…':label);
  $('outfit').disabled=locked||busy||(owned&&wearing);
  $('outfit').onclick=async()=>{
    if(busy||locked)return;
    busy=true;tierDetail();
    try{
      const s=await api.reviewOutfit(next.id,owned);
      if(!s?.prefs)throw Error();
      sync(s,true);toast(owned?'小猫换好衣服了':'套装已放进小鱼干衣柜');
    }catch{toast('未能保存套装，请稍后再试')}
    finally{busy=false;tierDetail()}
  };
}
function renderPins(){
  const n=Object.keys(earned).length;
  set('book-progress','Lv.'+level(n)+'  ·  '+n+' / '+badges.length+' 枚');
  $('collected').max=badges.length;$('collected').value=n;
  set('book-hint','完成条件并打卡后点亮，当前 SR 及以上概率 '+rareChance(n)+'%。');
  set('paper-count',Object.keys(album).length+' / '+papers.length+' 款');
  $('co-album').replaceChildren(...papers.map(p=>{
    const item=document.createElement('span');
    if(album[p.id])item.dataset.card=p.id;
    item.title=album[p.id]?p.label+' · '+album[p.id]+' 首次收集':p.rank+' · 待发现';
    item.setAttribute('aria-label',item.title);
    item.textContent=album[p.id]?p.rank:'?';
    return item;
  }));
  all('#types button').forEach(b=>choose(b,b.dataset.type===category));
  const filtered=matches(earned,today,category,$('show').value);
  const grid=$('badges');
  const sig=[category,$('show').value,filtered.map(r=>[r.b.id,r.earned,r.label,r.ready].join('.')).join(',')].join('|');
  if(sig===grid.dataset.signature)return;
  grid.dataset.signature=sig;
  grid.replaceChildren(...filtered.map(({b,earned:when,hidden,ready,ratio,label})=>{
    const row=document.createElement('button');
    const secret=!when&&hidden;
    row.className='achievement'+(when?' found':'');
    const detail=document.createElement('div');
    const art=design(b.id,secret);
    row.dataset.grade=when?art.grade:0;
    if(!secret)row.dataset.pin=b.id;
    row.title='放大查看 · 拖动旋转';
    const jewel=document.createElement('span');
    jewel.className='jewel'+(when&&art.grade>=3?' glowing':'');
    jewel.style.setProperty('--beat',-(badges.indexOf(b)%7)*.5+'s');
    jewel.innerHTML=pin(b,secret);
    row.append(jewel);
    const title=document.createElement('strong'),hint=document.createElement('p'),date=document.createElement('small');
    title.textContent=secret?'隐藏 · '+b.category:b.title;
    hint.textContent=secret?b.hint:b.requirement;
    date.textContent=when?'已点亮  ·  '+when.replaceAll('-','.'):ready?'今天打卡即可点亮':label||'等待相遇';
    detail.append(title,hint,date);
    if(!when&&!hidden){
      const bar=document.createElement('progress');
      bar.max=100;bar.value=ratio*100;bar.setAttribute('aria-label',b.title+'进度');detail.append(bar);
    }
    row.append(detail);
    row.onclick=()=>{
      const frozen=moments[b.id];
      const record=when&&frozen?.day===when&&typeof frozen?.record==='string'?frozen.record.slice(0,48):'';
      inspectPin({art,code:serial(b.id),title:title.textContent,description:secret?'等一次意外的相遇。':b.story||art.story,
        date:when?when.replaceAll('-','.'):null,state:date.textContent,rule:hint.textContent,owned:!!when,record,light:state.prefs.lightRenderer});
    };
    return row;
  }));
  if(!filtered.length)grid.textContent=$('show').value==='earned'?'本类还没有点亮的徽章。':'这一组已全部点亮。';
}
function renderTab(){
  if(!today)return;
  if(tab==='diary')renderDay();
  if(tab==='ranks')renderRank();
  if(tab==='pins')renderPins();
}
function switchTab(id) {
  if(!today)return;
  tab=id;
  for(const b of all('[data-tab]')){
    $(b.dataset.tab).hidden=tab!==b.dataset.tab;
    if(tab===b.dataset.tab)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
  }
  foil.stop();renderTab();
  if(tab==='diary')foil.reveal();
  window.scrollTo(0,0);
}

$('mark').innerHTML=brand;
$('today').onclick=()=>selectDay(today.today);
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
$('older').onchange=e=>selectDay(e.target.value);
$('note').oninput=$('include-rank').onchange=()=>{
  const d=days.get(selected);if(!d)return;
  set('letters',$('note').value.length+' / 40');storeNote(d);printCard(d);
};
$('save').onclick=()=>exportCard(false);
$('copy').onclick=()=>exportCard(true);
$('claim').onclick=stamp;
$('current-rank').onclick=()=>{inspecting=null;switchTab('ranks');};
$('pin-tier').onclick=()=>{
  save(titleKey,setTitle()?'off':tier.tier.id+'.'+tier.step);
  renderRank();
};
$('show').onchange=renderPins;
function categories(){
for(const c of ['',...new Set(badges.map(b=>b.category))]){
  const el=document.createElement('button');el.textContent=c||'全部';el.dataset.type=c;
  el.onclick=()=>{category=c;renderPins()};$('types').append(el);
}
}
for(const b of all('[data-tab]'))b.onclick=()=>switchTab(b.dataset.tab);
for(const b of all('[data-days]'))b.onclick=()=>{period=Number(b.dataset.days);calendar()};
async function start(){
  [tiers]=await Promise.all([fetch('./ranks.json').then(r=>r.json()),loadCollections()]);
  categories();
  earned=collect({done:false},original.earned);
  await loadHistory();
  await refresh(true);
  if(today)foil.reveal();
  // Keep the first award date when cloud reconciliation or the quick card
  // adds a pin while this window is open. A redraw must not erase that pin.
  window.addEventListener('storage',event=>{
    if(!player.active()||event.key!==player.key(key))return;
    const incoming=data(key);
    let changed=false;
    for(const [target,fresh] of [[earned,collect({done:false},incoming.earned)],[album,incoming.album]]){
      for(const [id,date] of Object.entries(fresh||{})){
        if(target===album&&!papers.some(p=>p.id===id))continue;
        if(localDate(date)&&(!target[id]||date<target[id])){target[id]=date;changed=true}
      }
    }
    if(changed&&today)renderTab();
  });
  let updateTimer;
  // Batch bursts. In particular do not re-render a 1200px card per key.
  api.onMenuState?.(s=>{
    if(pending||document.hidden)return;
    clearTimeout(updateTimer);
    const epoch=request;
    updateTimer=setTimeout(()=>{if(!pending&&epoch===request)sync(s)},350);
  });
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden&&!pending)refresh(true);
    if(document.hidden)foil.stop();
  });
  setInterval(()=>{if(!document.hidden&&!pending)refresh()},5500);
}
start().catch(()=>toast('未能加载手账，请重新打开'));
