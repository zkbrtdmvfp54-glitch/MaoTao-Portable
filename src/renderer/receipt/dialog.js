import {badges,loadCollections,papers,milestones,dayKey,collect,rareChance,level,snapshot,fmt,hourSpan} from './journal.js';
import {drawPaper} from './paper.js';
import {cardFoil} from './foil.js';
import {token} from '../desk-ui.js';

const $=id=>document.getElementById(id);
import {bindPlayer,resourceKey} from '../resource-key.js';
const key='maotao.receipt.v1';
function read(name,parse=false) {
  try {const v=localStorage.getItem(resourceKey(name));return parse?JSON.parse(v):v;} catch {return null}
}
function write(name,value) {
  try {localStorage.setItem(resourceKey(name),value);return true} catch {return false}
}
export function checkedToday(state) {
  return (state?.activity?.lastCheckIn||read('maotao.clockOutDate'))===dayKey();
}
export function setupReceipt(api,state,render) {
  const modal=$('clockout-modal'),sheet=$('co-receipt'),note=$('co-note-input'),save=$('btn-save-receipt'),stamp=$('btn-do-clockout');
  const collection=$('co-collection'),paperArea=$('co-front'),switchView=$('co-switch'),message=$('co-status');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const card=sheet.parentElement,frame=card.parentElement,wrap=$('co-wrap');
  const foil=cardFoil(frame,sheet,reduced);
  let original=read(key,true);
  let book=collect({done:false},original?.earned),day,pending=false,timer,signature='',hintTimer,request=0;
  const album={};
  for(const p of papers)if(/^\d{4}-\d{2}-\d{2}$/.test(original?.album?.[p.id]))album[p.id]=original.album[p.id];
  const archive=()=> {
    if(!write(key,JSON.stringify({earned:book,album})))status('设备存储不可用，本次成就仅保留到关闭窗口');
    else window.dispatchEvent(new Event('maotao:award-earned'));
  };
  const status=s=>{message.textContent=s;clearTimeout(hintTimer);hintTimer=setTimeout(()=>{message.textContent=''},3500)};
  loadCollections().then(()=>{
    book=collect(day||{done:false},{...original?.earned,...book});
    if(day&&!collection.hidden)renderBook();
  }).catch(()=>{});
  function openBook(yes){
    collection.hidden=!yes; paperArea.hidden=yes;
    $('co-bottom').hidden=yes; switchView.setAttribute('aria-expanded',String(yes));
    switchView.textContent=yes?'返回小票':'成就册 '+Object.keys(book).length+'/'+badges.length;
    if(yes){foil.stop();renderBook()}
  }
  function renderBook(){
    const total=Object.keys(book).length,next=milestones.find(n=>n>total);
    $('co-progress').textContent='Lv.'+level(total)+' · 已收集 '+total+' / '+badges.length;
    $('co-next').textContent=next?'再收集 '+(next-total)+' 个成就，提升稀有卡概率':'稀有卡概率已升至最高';
    $('co-odds').textContent='每日打卡随机抽一张，当前 SR 及以上概率 '+rareChance(total)+'%。';
    const shelf=$('co-album');
    shelf.replaceChildren();
    for(const p of papers) {
      const tile=document.createElement('span');
      if (album[p.id])tile.dataset.card=p.id;
      tile.title=album[p.id]?p.label+' · '+album[p.id]+' 首次收集':p.rank+' · 待发现';
      tile.setAttribute('aria-label',tile.title);
      tile.textContent=album[p.id]?p.rank:'?';
      shelf.append(tile);
    }
    $('co-meter').value=total;$('co-meter').max=badges.length;
    const group=$('co-list');group.replaceChildren();
    const ids=badges.slice().sort((a,b)=>(book[b.id]||'').localeCompare(book[a.id]||''));
    for(const b of ids){
      const when=book[b.id],line=document.createElement('li'),cap=document.createElement('strong'),tag=document.createElement('span'),desc=document.createElement('small');
      line.className=when?'found':'';
      cap.textContent=when?b.title:b.category+' · 未发现';
      tag.textContent=when?(when===day.today?'今日解锁':when.replaceAll('-','.')):'?';
      desc.textContent=when?b.requirement:b.hint;
      line.append(cap,tag,desc);group.append(line);
    }
    group.scrollTop=0;
  }
  function face() {
    const total=Object.keys(book).length;
    // Already stamped legacy tickets retain a consistent paper on upgrade.
    const edition=day.done && papers.find(p=>p.id===(day.card || 'cream'));
    sheet.dataset.paper=edition?.id || 'sealed';
    frame.dataset.rank=edition?.rank || 'sealed';
    $('co-edition').innerHTML=edition?
      '<strong>'+edition.rank+' · '+edition.label+'</strong><span>已收集 '+Object.keys(album).length+' / '+papers.length+' 款</span>':
      '<strong>今日盲盒</strong><span>打卡揭晓 · 每天一张</span>';
    drawPaper(sheet,{day,id:edition?.id||'cream',note:note.value,book});
    foil.set(edition?.rank||'');
    save.disabled=pending || !edition;
    save.title=edition?'保存今日闪卡':'打卡后可保存今日闪卡';
    stamp.disabled=pending||day.done;
    stamp.innerHTML=day.done?'今日已打卡':pending?'正在开卡…':'打卡开盲盒 +10 '+token;
    $('co-hours').setAttribute('aria-valuenow',String(Math.max(0,day.best)));
    $('co-hours').setAttribute('aria-valuetext',day.best>=0?labels(day.best):'今天暂无活动');
  }
  function labels(h){return hourSpan(h)+'  '+fmt(day.kh[h])+' 键 / '+fmt(day.ch[h])+' 点击'}
  function showHour(h){
    h=Math.min(23,Math.max(0,h));
    $('co-hour-value').textContent=labels(h);$('co-hour-value').hidden=false;
    $('co-hours').setAttribute('aria-valuenow',String(h));$('co-hours').setAttribute('aria-valuetext',labels(h));
  }
  const graph=$('co-hours');
  graph.onpointermove=e=>{const box=graph.getBoundingClientRect();showHour(Math.floor((e.clientX-box.left)*24/box.width))};
  graph.onpointerdown=graph.onpointermove;
  graph.onpointerleave=graph.onblur=()=>{$('co-hour-value').hidden=true};
  graph.onfocus=()=>showHour(Math.max(0,day.best));
  graph.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
    e.preventDefault();
    showHour(e.key==='Home'?0:e.key==='End'?23:Number(graph.getAttribute('aria-valuenow'))+(e.key==='ArrowRight'?1:-1));
  };
  function update(s,force=false) {
    if(modal.hidden||!s||!bindPlayer().active(s))return;
    const data=snapshot(s,read('maotao.fishing.v2',true),read('maotao.clockOutDate'));
    if(!day||day.today!==data.today){note.value='';force=true;paperArea.scrollTop=0;}
    const sig=JSON.stringify({...data,customCat:data.coat==='custom'?data.customCat:null,seconds:Math.ceil(data.seconds/60),focus:Math.ceil(data.focus/60)});
    if(sig===signature&&!force)return;
    signature=sig;day=data;
    const prior=Object.keys(book).length;
    book=collect(day,book);
    const total=Object.keys(book).length;
    const collected=day.done&&(day.card||'cream');
    if (total!==prior || (collected&&!album[collected])) {
      if(collected&&!album[collected])album[collected]=day.today;
      archive();
      if(total>prior&&(!force||pending))status('新成就 +'+(total-prior)+(level(prior)<level(total)?' · 升至 Lv.'+level(total):''));
      if(!collection.hidden)renderBook();
    }
    if(collection.hidden)switchView.textContent='成就册 '+total+'/'+badges.length;
    face();
  }
  async function refresh(){
    const generation=++request;
    try {
      const s=await api?.getMenuState?.();
      if(generation===request&&!modal.hidden&&!pending&&s?.prefs)render(s);
    }catch { /* A disconnected bridge keeps the current preview available. */ }
  }
  function reveal(){
    if(reduced.matches)return;
    const easing='cubic-bezier(.25,.72,.28,1)';
    const effect=wrap.animate([
      {transform:'translateY(0) rotateY(0)'},{transform:'translateY(-2%) rotateY(-90deg)'}
    ],{duration:310,easing:'ease-in',fill:'forwards'});
    const incoming=card.animate([
      {transform:'rotateY(90deg) scale(.91)'},{transform:'rotateY(-4deg) scale(1.012)',offset:.75},{transform:'none'}
    ],{duration:530,easing,delay:300,fill:'backwards'});
    effect.onfinish=()=>{wrap.hidden=true;effect.cancel()};
    incoming.onfinish=()=>{if(!modal.hidden&&collection.hidden)foil.reveal()};
  }
  switchView.onclick=()=>{openBook(collection.hidden);if(collection.hidden)foil.reveal()};
  $('btn-open-clockout').onclick=async()=>{
    if (api?.openReview) {
      try { await api.openReview(); return; }
      catch { /* Legacy clients can still reveal the original card in place. */ }
    }
    modal.hidden=false;$('qc-shell').inert=true;
    message.textContent='';
    openBook(false);update(state()||{},true);paperArea.scrollTop=0;
    if(day?.done)foil.reveal();
    $('btn-close-clockout').focus({preventScroll:true});
    clearInterval(timer);timer=setInterval(()=>{if(!document.hidden&&!pending)refresh()},5000);
    refresh();
  };
  function close(){
    modal.hidden=true;$('qc-shell').inert=false;
    clearInterval(timer);clearTimeout(hintTimer);request++;
    wrap.hidden=true;
    foil.stop();
    for(const el of [wrap,card])for(const anim of el.getAnimations())anim.cancel();
    $('btn-open-clockout').focus({preventScroll:true});
  }
  $('btn-close-clockout').onclick=close;
  modal.onclick=e=>{if(e.target===modal)close()};
  note.oninput=face;
  stamp.onclick=async()=>{
    if(pending||!day||day.done)return;
    pending=true;request++;face();
    const date=day.today,player=bindPlayer();
    paperArea.scrollTop=0;
    wrap.hidden=reduced.matches;
    try{
      const s=await api.checkIn(date,level(Object.keys(book).length));
      if(!player.active(s))return;
      if(s?.activity?.lastCheckIn!==date)throw Error();
      write('maotao.clockOutDate',date);
      render(s);
      api.menuCommand?.({type:'perform',value:'happy'});
      if(!modal.hidden&&!wrap.hidden)reveal();
    }catch {
      wrap.hidden=true;
      status('打卡未确认，请刷新后重试');refresh();
    } finally {pending=false;if(!modal.hidden)face();}
  };
  save.onclick=()=>{
    if(pending||!day?.done)return;
    const a=document.createElement('a');
    a.download='毛桃陪伴小票-'+day.today+'-'+sheet.dataset.paper+'.png';
    a.href=foil.png();a.click();
  };
  function resourcesChanged(switched){
    if(switched){
      if(!modal.hidden)close();
      day=null;signature='';note.value='';request++;
    }
    original=read(key,true);
    book=collect(day||{done:false},original?.earned);
    for(const id of Object.keys(album))delete album[id];
    for(const p of papers)if(/^\d{4}-\d{2}-\d{2}$/.test(original?.album?.[p.id]))album[p.id]=original.album[p.id];
    update(state(),true);
    if(!modal.hidden&&!collection.hidden)renderBook();
  }
  return {update,resourcesChanged};
}
