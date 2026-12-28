// Artwork workbench only. Its preview ledger is deliberately isolated from
// the native app and follows exactly the same item prices and quota rules.
function createPurse({$,S,say,reduced}){
  const G=MeadowGold,cost=G.costs,key='pasture.art-study.coins.v2';
  let toast,unavailable=false,old;
  try{old=JSON.parse(localStorage.getItem(key))}catch{}
  const wallet=G.read(old);
  let {gold:balance,equipped}=wallet,owned=new Set(wallet.items);
  SpringWear.recolor(wallet.tone);
  function valid(id){return Object.hasOwn(cost,id)}
  function write(){
    Object.assign(wallet,{gold:balance,items:[...owned],equipped,tone:SpringWear.tone});
    try{localStorage.setItem(key,JSON.stringify(wallet))}catch{
      if(!unavailable){unavailable=true;say('此窗口无法保存预览进度。')}
    }
  }
  function update(){
    if(G.rollover(wallet))write();
    $('gold').textContent=String(balance);
    $('artEarned').textContent='预览积分 · 今日实际入账 '+G.total(wallet)+' / 14 枚，与独立版分开保存。';
    $('artLedger').innerHTML=G.rows(wallet).map(([label,got,limit])=>'<div><dt>'+label+'</dt><dd>'+got+' / '+limit+'</dd></div>').join('');
    $('wallet').setAttribute('aria-label',balance+' 枚金币，查看奖励和已购饰品');
    $('goldBalance').textContent=balance;
    $('ownedCount').textContent=owned.size+' / '+SpringWear.items.length;
    $('ownedList').textContent=SpringWear.items.filter(v=>owned.has(v.id)).map(v=>v.name).join('、')||'喂一次青草，就够买一棵嫩芽。';
    const id=S.id,ownedItem=owned.has(id),price=cost[id]||0;
    const missing=Math.max(0,price-balance);
    $('shopRow').dataset.state=ownedItem?'owned':id==='none'?'bare':'preview';
    $('wearStatus').textContent=ownedItem?'已购买 · 正在佩戴':id==='none'?'原版小羊':'免费试戴';
    const b=$('purchase');b.hidden=b.disabled=ownedItem||id==='none';
    b.dataset.mode=missing?'earn':'buy';
    const mark='<svg class="coin" aria-hidden="true"><use href="#i-coin"/></svg>';
    b.innerHTML=missing?'还差 '+missing+' 枚 · 去赚金币':mark+price+'　购买并佩戴';
    const rack=$('rack');
    for(const item of SpringWear.items){
      const slot=rack.querySelector('[data-item="'+item.id+'"]');if(!slot)continue;
      const ok=owned.has(item.id);
      slot.dataset.owned=String(ok);
      slot.setAttribute('aria-label',item.name+'，'+(ok?'已购买':cost[item.id]+' 枚金币，可试戴'));
      const tag=slot.querySelector('.price');
      if(tag){
        tag.innerHTML=ok?'已购':mark+cost[item.id];
        tag.title=ok?'已购买':cost[item.id]+' 枚金币';
      }
    }
  }
  function feedback(text,large=false){
    const el=$('reward');el.hidden=false;
    el.querySelector('span').textContent=text;
    if(!reduced.matches){
      for(const a of el.getAnimations())a.cancel();
      el.animate([{opacity:0,transform:'translate(-50%,9px) scale(.91)'},{opacity:1,transform:'translate(-50%,0) scale(1.035)',offset:.66},{opacity:1,transform:'translate(-50%,0) scale(1)'}],{duration:300,easing:'ease-out'});
      $('wallet').animate([{transform:'scale(1)'},{transform:'scale(1.135)'},{transform:'scale(1)'}],{duration:370});
    }
    clearTimeout(toast);toast=setTimeout(()=>{el.hidden=true},large?1900:1450);
  }
  function earn(id,automatic=false){
    const amount=G.award(wallet,automatic?'idle':'manual',id);
    balance=wallet.gold;write();update();
    if(amount&&!document.hidden)feedback((automatic?'待机奖励':LambLife.actions[id][0])+'  +'+amount);
  }
  function select(id,commit=true){
    if(commit&&(id==='none'||owned.has(id))&&equipped!==id){equipped=id;write()}
    update();
  }
  function purchase(){
    const id=S.id;
    if(!G.buy(wallet,id))return false;
    balance=wallet.gold;owned.add(id);equipped=id;
    write();update();
    feedback('已戴上'+SpringWear.items.find(v=>v.id===id).name+'　−'+cost[id],true);
    return true;
  }
  function setup(){
    $('wallet').onclick=()=>{update();$('rewards').showModal()};
    $('dismissGold').onclick=()=>$('rewards').close();
    $('rewards').addEventListener('click',e=>{
      const r=e.currentTarget.getBoundingClientRect();
      if(e.target===e.currentTarget&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))$('rewards').close();
    });
    update();
  }
  return {setup,earn,purchase,select,write,update,owned:id=>owned.has(id),get equipped(){return equipped},get balance(){return balance}};
}
