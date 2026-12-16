// Load the real fishing scene only when its workbench approaches the viewport.
// A same-origin frame keeps the game's hotkeys, pointer capture and styles scoped.
export function mountIsland(look) {
  const section=document.getElementById('fishing');
  const frame=section.querySelector('iframe');
  const busy=section.querySelector('#fishing-busy');
  const retry=busy.querySelector('button');
  const enlarge=section.querySelector('#fishing-enlarge');
  const gear=section.querySelector('#island-gear');
  const choices=Array.from(section.querySelectorAll('[data-island]'));
  const label=section.querySelector('#fishing-label');
  let player,visible=false,timer,expanded=false,requested,focusRewards=0;
  const outside=[];
  function expand(on) {
    if (on===expanded) return;
    expanded=on;
    section.classList.toggle('is-expanded',on);
    document.documentElement.classList.toggle('island-expanded',on);
    enlarge.querySelector('span').textContent=on?'收起试玩':'放大试玩';
    enlarge.setAttribute('aria-expanded',String(on));
    if (on) {
      for (const parent of [section,section.parentElement]) {
        for (const other of parent.parentElement.children) {
          if(other===parent || other.inert || other.matches('script,style,link')) continue;
          other.inert=true;
          outside.push(other);
        }
      }
      enlarge.focus({preventScroll:true});
    } else {
      outside.splice(0).forEach(element=>{element.inert=false;});
      section.scrollIntoView({block:'center',behavior:'instant'});
      enlarge.focus({preventScroll:true});
    }
  }
  function error() {
    if(player) return;
    busy.hidden=false;
    busy.firstElementChild.textContent='暂时没能打开钓鱼岛';
    retry.hidden=false;
  }
  function load() {
    clearTimeout(timer);
    busy.hidden=false;
    retry.hidden=true;
    busy.firstElementChild.textContent='正在布置钓鱼岛…';
    timer=setTimeout(error,25000);
    frame.src=frame.dataset.src;
  }
  function command(run) {
    if(player) run(player);
    else {
      requested=run;
      if(!frame.hasAttribute('src') || !retry.hidden) load();
    }
  }
  frame.maotaoFishing={
    look,error,
    back() {
      if (expanded) expand(false);
      window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    },
    leave() { if(expanded) expand(false); else enlarge.focus({preventScroll:true}); },
    connect(controller) {
      clearTimeout(timer);
      player=controller;
      busy.hidden=true;
      player.setVisible(visible);
      if(focusRewards) {player.focusReward(focusRewards);focusRewards=0;}
      requested?.(player);
      requested=null;
    },
    update({island,rod,flat,tank}) {
      for(const button of choices) {
        button.setAttribute('aria-pressed',String(button.dataset.island===island && !tank));
        button.disabled=flat;
      }
      label.textContent=flat?'像素钓鱼 · 兼容模式':tank?'水族馆 · 3D 试玩':'四季钓鱼岛 · 3D 试玩';
      gear.querySelector('strong').textContent=rod;
    }
  };
  for(const button of choices) button.onclick=()=>command(p=>p.choose(button.dataset.island));
  gear.onclick=()=>command(p=>{
    p.gear();
    const rect=frame.getBoundingClientRect();
    if(!expanded && (rect.top<85 || rect.bottom>innerHeight))
      frame.scrollIntoView({block:'center',behavior:'instant'});
  });
  enlarge.onclick=()=>{command(()=>{});expand(!expanded);};
  document.addEventListener('keydown',e=>{if(expanded && e.key==='Escape')expand(false);});
  retry.onclick=load;
  return {
    setVisible(on) {
      visible=on;
      if(on && !frame.hasAttribute('src')) load();
      player?.setVisible(on);
    },
    focusReward() { if (player) player.focusReward(); else focusRewards++; }
  };
}
