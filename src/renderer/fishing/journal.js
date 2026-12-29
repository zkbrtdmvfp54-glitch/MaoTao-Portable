import { HABITATS, HOME, LAYERS, LAYER_NAMES, BAG_LIMIT, TANKS,
  exhibitScore, fishPrice, orders } from './fishery.js';
import { SEASONS, seasonFor } from './seasons.js';
import { RODS, rodById } from './rods.js';
import { createViewer, thumbnail } from './turntable.js';
import { FISH_CATALOG, SPECIES_IDS } from '../fishing-catalog.js';
import { keyboardReward } from '../chromatic-keyboard.js';

const variants = {normal:'普通',shiny:'异色',chromatic:'炫彩'};
const rarity = {common:'常见',uncommon:'少见',rare:'稀有',epic:'史诗',legendary:'传说'};
const $ = id => document.getElementById(id);
function node(tag,text,cls) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}
function action(text,fn,cls) {
  const b = node('button',text,cls);
  b.onclick = fn;
  return b;
}
export function fishName(fish) {
  const tag = fish.variant === 'normal' ? '' : (variants[fish.variant] || '') + ' ';
  return tag + FISH_CATALOG[fish.speciesId].name + (fish.jumbo ? ' · 巨型' : '');
}
export function sprite(id,variant) {
  const el=node('i',null,'sprite');
  thumbnail(el,{speciesId:id,variant});
  if(!variant)el.classList.add('unknown');
  return el;
}

export function collectionCount(engine) {
  return new Set([...engine.discovered].map(key=>key.split(':')[0])).size;
}
export function createJournal(engine,api,toast,navigate) {
  const sheet=$('sheet');
  let current='',owned=false,area='',filter='',selection='',confirm=null,dexId='',edition='',rodId='';
  const display=node('div',null,'specimen');
  display.title='拖动旋转 · 双击复位';
  const viewer=createViewer(display);
  function preview(item) {
    display.dataset.kind=item.speciesId?'fish':item.id;
    display.setAttribute('aria-label',item.name+'，拖动旋转');
    viewer.open(item);
    return display;
  }
  const line=(label,text)=>{
    const row=node('div',null,'entry');
    row.append(node('span',label),node('strong',text));
    return row;
  };
  const hint=text=>node('p',text);
  const title=text=>{$('heading').textContent=text;};
  function tabs(list,value,onClick) {
    const el=node('div',null,'tabs');
    for (const [id,label] of list) {
      const b=action(label,()=>{confirm=null;onClick(id);render(true);});
      b.setAttribute('aria-pressed',String(id===value));
      el.append(b);
    }
    return el;
  }
  function progress(n,goal) {
    const bar=node('div',null,'track');
    const fill=node('b');
    fill.style.width=Math.min(100,n/goal*100)+'%';
    bar.append(fill);
    return bar;
  }
  function listing(text,price,fn) {
    const el=node('div',null,'entry');
    el.append(node('strong',text),action(price,fn));
    return el;
  }
  function collection() {
    const reward = keyboardReward(engine.discovered);
    const shelf = node('div',null,'reward spectrum');
    const head = node('div',null,'summary');
    head.append(node('strong',`经典炫彩鱼 ${reward.count} / ${reward.total}`));
    if (api?.openWardrobe) head.append(action(owned || reward.owned ? '查看键盘' : reward.complete ? '领取键盘' : '预览键盘',() => api.openWardrobe('desk:neon')));
    const meter = node('div',null,'track');
    meter.append(node('b'));
    meter.firstChild.style.width = reward.count/reward.total*100+'%';
    shelf.append(head,meter,node('p',owned || reward.owned ? '已拥有万象幻彩键盘' : '集齐经典 126 种炫彩鱼即可免费领取，远洋新种不计入。'));
    const grid = node('div',null,'dex');
    const ids=area?HABITATS[area]:SPECIES_IDS;
    const count=ids.filter(id=>['normal','shiny','chromatic'].some(v=>engine.discovered.has(id+':'+v))).length;
    title(`鱼类图鉴 · ${count} / ${ids.length}`);
    sheet.append(shelf,tabs([['','全部'],...SEASONS.map(p=>[p.id,p.name])],area,id=>{area=id;dexId='';}));
    if (dexId) {
      const fish=FISH_CATALOG[dexId];
      const record=engine.records[dexId];
      const info=node('div',null,'detail');
      const found=Object.keys(variants).filter(v=>engine.discovered.has(dexId+':'+v));
      if(found.length) {
        const v=found.includes(edition)?edition:found[found.length-1];
        info.append(preview({...fish,speciesId:dexId,variant:v}));
        if(found.length>1)info.append(tabs(found.map(id=>[id,variants[id]]),v,id=>{edition=id;}));
      }
      info.append(node('strong',fish.name+' · '+rarity[fish.rarity]),
        hint(`${seasonFor(HOME[dexId]).name} · ${LAYER_NAMES[fish.layer]} · 基础售价 ${fishPrice(fish)} 小鱼干`),
        hint(record?`最大纪录 ${record.toFixed(2)} kg`:'尚未发现'));
      sheet.append(info);
    } else sheet.append(hint('点鱼影查看产地，点已发现的鱼旋转观赏。'));
    sheet.append(grid);
    for (const id of ids) {
      const tpl=FISH_CATALOG[id];
      const seen=Object.keys(variants).filter(v=>engine.discovered.has(id+':'+v));
      const cell=action('',()=>{dexId=id===dexId?'':id;edition='';render(true);},'species'+(seen.length?' found':''));
      cell.title=[tpl.name,rarity[tpl.rarity],seasonFor(HOME[id]).name,seen.length?seen.map(v=>variants[v]).join('、'):'未发现'].join(' · ');
      cell.append(sprite(id,seen[seen.length-1]),node('span',tpl.name));
      const dots=node('div',null,'stamps');
      for (const v of Object.keys(variants)) dots.append(node('i',null,seen.includes(v)?v:''));
      cell.append(dots);
      grid.append(cell);
    }
  }
  function ask(stock,label) {
    confirm={ids:stock.map(f=>f.uid),label,amount:stock.reduce((n,f)=>n+f.sellPrice,0)};
    render(true);
  }
  function confirmSale() {
    const note=node('div',null,'sale');
    note.append(node('h3','确认出售'+confirm.label+'？'),hint('获得 '+confirm.amount+' 小鱼干。图鉴和重量纪录会保留。'));
    const row=node('div',null,'actions');
    row.append(action('保留',()=>{confirm=null;render();}),
      action('确认出售',()=>{
        const ids=confirm.ids;
        confirm=null;
        engine.trade('sale',ids);
      },'warn'));
    note.append(row);
    sheet.append(note);
  }
  function detail(f) {
    const res=engine.aquarium.includes(f),star=engine.featured===f.uid;
    const info=node('div',null,'detail');
    const date=f.caughtAt?new Date(f.caughtAt).toLocaleDateString('zh-CN'):'';
    const origin=f.islandId?seasonFor(f.islandId).name:'初始馆藏';
    info.append(preview(f),node('strong',fishName(f)),hint([origin,date,rarity[f.rarity],f.weightKg+' kg'].filter(Boolean).join(' · ')));
    const actions=node('div',null,'actions');
    actions.append(action(f.favorite?'取消珍藏':'珍藏',()=>engine.toggleFavorite(f.uid)));
    if(res) actions.append(action(star?'撤下主展':'设为主展',()=>engine.feature(f.uid)));
    if(!engine.protected(f)) actions.append(action('出售 +'+f.sellPrice,()=>ask([f],fishName(f)),'warn'));
    info.append(actions);
    return info;
  }
  function rows(stock,exhibiting=false) {
    for(const f of stock) {
      const res=engine.aquarium.includes(f),star=f.uid===engine.featured;
      const row=node('div',null,'catch-row');
      const info=action('',()=>{
        selection=selection===f.uid?'':f.uid;
        render(exhibiting);
        if(selection&&!exhibiting)sheet.querySelector('.detail')?.scrollIntoView({block:'nearest'});
      },'inspect');
      const label=node('span');
      label.append(node('strong',fishName(f)),node('small',`${f.favorite?'★ ':''}${star?'主展':rarity[f.rarity]} · ${f.weightKg} kg${exhibiting?'':' · '+f.sellPrice+' 鱼干'}`));
      info.append(sprite(f.speciesId,f.variant),label);
      info.title='查看详情与珍藏';
      const toggle=action(res?'撤展':'入展',()=>engine.toggleInTank(f.uid),res?'resident':'');
      row.append(info,toggle);
      sheet.append(row);
      if(!exhibiting&&selection===f.uid) sheet.append(detail(f));
    }
  }
  function bag() {
    title(`鱼篓 · ${engine.inventory.length} / ${BAG_LIMIT}`);
    if (confirm) return confirmSale();
    sheet.append(tabs([['','全部'],['bag','未展'],['star','珍藏'],['hall','在展']],filter,id=>{filter=id;selection='';}));
    const stock=engine.inventory.filter(f=>engine.canSell(f));
    if (engine.full) sheet.append(hint('鱼篓已满，出售鱼获后自动继续。'));
    const sell=action(stock.length?`出售 ${stock.length} 尾普通鱼 · +${stock.reduce((n,f)=>n+f.sellPrice,0)} 小鱼干`:'暂无可批量出售的鱼',()=>ask(stock,stock.length+' 尾普通鱼'),'primary');
    sell.disabled=!stock.length;
    sheet.append(sell,hint('批量出售会保留珍藏、在展、稀有、巨型和特殊配色。点鱼名可单独管理。'));
    const filtered=engine.inventory.filter(f=>filter==='star'?f.favorite:filter==='hall'?engine.aquarium.includes(f):
      filter==='bag'?!engine.aquarium.includes(f):true);
    if (!filtered.length) sheet.append(node('p','这里还没有鱼。','empty'));
    rows(filtered);
  }
  function exhibit() {
    const score=exhibitScore(engine.aquarium);
    title(`水族馆 · ${engine.aquarium.length} / ${engine.maxTankCapacity}`);
    const top=node('div',null,'reward');
    top.append(node('strong',score.rank+' · '+score.points+' 分'),
      hint(`${score.unique} 种鱼 · ${score.origins} 座岛${score.next?' · 下一级 '+score.next+' 分':' · 已满级'}`),
      progress(score.points,score.next||90));
    top.title='不同鱼种每种 3 分，每个栖息地 4 分，稀有度、特殊配色与巨型额外加分。';
    sheet.append(top);
    const chosen=engine.aquarium.find(f=>f.uid===selection);
    if (chosen) sheet.append(detail(chosen));
    const looks=tabs(TANKS.map(t=>[t.id,t.name.slice(0,2)]),engine.tankTheme,id=>{
      engine.tankTheme=id;
      engine.save();
    });
    looks.classList.add('seascapes');
    for(const [i,btn] of Array.from(looks.children).entries()) {
      btn.title=TANKS[i].name;
      btn.dataset.theme=TANKS[i].id;
    }
    sheet.append(node('h3','展馆布景'),looks,listing('珍稀鱼自动入展',engine.autoExhibit?'已开启':'已关闭',()=>{
      engine.autoExhibit=!engine.autoExhibit;
      engine.save();
      render();
    }),action('去鱼篓选鱼',()=>navigate('bag'),'primary'),
      node('h3','展出中'),hint('点鱼名设置主展。集齐更多不同鱼种、岛屿和珍稀鱼可以提高展馆等级。'));
    rows(engine.aquarium.filter(f=>f!==chosen),true);
  }

  function ordersPage() {
    title('每日委托');
    engine.refreshDay();
    const all=engine.log.claimed.length===3;
    const summary=node('section',null,'reward spectrum');
    summary.append(node('strong',all?'今日委托已完成':'领取全部三项，下一尾必出炫彩鱼'),
      hint(engine.rainbowBait?'炫彩机会 × '+engine.rainbowBait+' · 优先发现本岛新鱼':'每日零点刷新 · 小鱼干直接存入衣柜'));
    sheet.append(summary);
    for (const o of orders(engine.log)) {
      const n=engine.log[o.id],done=engine.log.claimed.includes(o.id);
      const card=node('div',null,'order');
      const entry=listing(o.label,done?'已领取':`领取 +${o.coins}`,()=>engine.trade('order',o.id));
      entry.lastChild.disabled=done||n<o.goal;
      entry.lastChild.dataset.claim=o.id;
      card.append(entry,hint(`${o.detail} · ${Math.min(o.goal,n)} / ${o.goal}`),progress(n,o.goal));
      sheet.append(card);
    }
    sheet.append(action('查看炫彩收集进度',()=>navigate('dex'),'more'));
  }
  function gear() {
    title('我的钓具');
    const rod=rodById(rodId||engine.rodId);
    const inUse=engine.rodId===rod.id;
    const card=node('div',null,'tackle');
    const head=node('div',null,'summary');
    head.append(node('strong',rod.name),node('small',inUse?'已装备':'预览中'));
    card.style.setProperty('--tint',rod.accent);
    card.append(head,preview(rod),node('small',rod.effect+' · '+rod.bonus));
    sheet.append(card,tabs(RODS.map(r=>[r.id,r.tier]),rod.id,id=>{rodId=id;}));
    if(api?.openWardrobe)sheet.append(action(inUse?'去小鱼干衣柜换竿':'在衣柜查看这款竿',
      ()=>api.openWardrobe(inUse?'rod':'rod:'+rod.id),'primary'));
    const stats=node('div',null,'log-stats');
    for(const [name,value] of [['自动上钩',engine.waitMax.toFixed(1)+'s'],['累计钓获',engine.totalCaught],['最高连竿',engine.bestStreak]]) {
      const data=node('div');
      data.append(node('b',value),node('small',name));
      stats.append(data);
    }
    sheet.append(stats,node('h3','垂钓手记'),
      line('当前鱼竿',rodById(engine.rodId).name),
      line('专注鱼饵',engine.specialBait+' 份'),hint('完成一轮专注可获得鱼饵。钓鱼时自动消耗，提高稀有鱼出现的机会。'),
      line('当前活跃泳层',LAYER_NAMES[LAYERS[engine.timeModeIdx]]),
      line('巨型鱼',engine.jumboCount+' 尾'),
      node('h3','怎样抛竿'),hint('点水面金色鱼群，或等浮漂进入金区时按抛竿或空格。命中会加快上钩，提高稀有鱼机会。'),
      node('h3','手动跟竿'),hint('按住水面或空格向右，松开向左。也可以直接拖动绿区。让鱼留在绿区，跟得越准、连续成功越多，稀有鱼机会越高。'),
      node('h3','移动与视角'),hint('左右拖动小岛或鱼缸旋转，双击回正。长按再拖动可移动窗口。右栏底部可调大小或返回桌面小猫。'));
  }
  function render(reset=false) {
    if(!current)return;
    const scroll=reset?0:sheet.scrollTop;
    sheet.replaceChildren();
    if(engine.pending) {
      title('小鱼干结算');
      sheet.append(hint(engine.busy?'正在核对衣柜余额…':'上次结算尚未完成，可安全重试。'));
      if(!engine.busy)sheet.append(action('继续结算',()=>engine.trade(),'primary'));
    } else ({dex:collection,bag,gear,orders:ordersPage,exhibit})[current]();
    if(!sheet.contains(display))viewer.close();
    sheet.scrollTop=scroll;
  }
  function show(panel,uid='') {
    current=panel;
    confirm=null;
    selection=uid;
    filter='';
    rodId='';
    if(!panel)viewer.close();
    sheet.dataset.panel=panel;
    $('journal').hidden=!panel;
    document.body.classList.toggle('reading',!!panel);
    document.querySelectorAll('[data-panel]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.panel===panel)));
    render(true);
  }
  return {show,render,get current(){return current;},equipped(){rodId='';},setOwned(n){if(owned!==n){owned=n;render();}}};
}
