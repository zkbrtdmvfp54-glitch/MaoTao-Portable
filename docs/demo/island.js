// Keep the home page light. Each preview starts on demand, stays mounted
// across switches and is paused when the dialog or the page is hidden.
export function mountIsland(look) {
  const root=document.getElementById('fishing');
  const dialog=root.querySelector('#scene-window');
  const busy=root.querySelector('#fishing-busy');
  const retry=busy.querySelector('button');
  const gear=root.querySelector('#island-gear');
  const modes=[...root.querySelectorAll('[data-mode]')];
  const choices=[...root.querySelectorAll('[data-island]')];
  const entries=new Map([...root.querySelectorAll('[data-player]')].map(frame=>
    [frame.dataset.player,{frame,player:null,failed:false}]));
  const pond=entries.get('fishing');
  let current,focusRewards=0;

  function status(){
    if(!current)return;
    gear.disabled=!pond.player;
    for(const button of choices)button.disabled=!pond.player||!!pond.flat;
    busy.hidden=!!current.player;
    retry.hidden=!current.failed;
    busy.firstElementChild.textContent=current.failed?'场景加载失败，请检查网络与浏览器的图形加速设置':'小猫准备中…';
  }
  function visible(){
    for(const entry of entries.values()){
      const on=entry===current&&dialog.open&&!document.hidden;
      entry.player?.setVisible(on);
    }
  }
  function launch(entry){
    clearTimeout(entry.timer);
    entry.failed=false;
    function error(){
      if(entry.player)return;
      entry.failed=true;
      if(entry===current)status();
    }
    const bridge={
      switchCannon(){
        if(entry!==current||!dialog.open)return;
        const mode=entry===entries.get('cannon')?'bubbles':'cannon';
        if(/^#(cannon|bubbles)$/.test(location.hash))history.replaceState(history.state,'','#'+mode);
        choose(mode);
      },
      look,error,leave:()=>dialog.close(),
      back(){
        dialog.close();
        window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
      },
      connect(player){
        if(entry.frame.maotaoFishing!==bridge)return;
        clearTimeout(entry.timer);
        entry.player=player;
        entry.failed=false;
        if(entry===pond&&focusRewards){player.focusReward(focusRewards);focusRewards=0;}
        player.setVisible(dialog.open&&entry===current&&!document.hidden);
        if(entry===current)status();
      },
      update({island,rod,flat,tank}){
        pond.flat=flat;
        for(const button of choices){
          button.setAttribute('aria-pressed',String(button.dataset.island===island&&!tank));
          button.disabled=flat;
        }
        root.querySelector('#fishing-label').textContent=flat?'像素钓鱼 · 兼容模式':tank?'水族馆':'选择钓点';
        gear.querySelector('strong').textContent=rod;
      }
    };
    entry.frame.maotaoFishing=bridge;
    entry.timer=setTimeout(error,25000);
    entry.frame.src=entry.frame.dataset.src;
    status();
  }
  function choose(mode){
    current=entries.get(mode);
    // Fireworks and bubbles share one scene tab, each with its own paused frame.
    const tab=mode==='bubbles'?'cannon':mode;
    dialog.dataset.active=tab;
    for(const btn of modes)btn.setAttribute('aria-pressed',String(btn.dataset.mode===tab));
    for(const entry of entries.values())entry.frame.hidden=entry!==current;
    if(!dialog.open){
      document.documentElement.classList.add('island-expanded');
      dialog.showModal();
    }
    if(!current.frame.hasAttribute('src'))launch(current);
    visible();
    status();
    // The framed page owns keyboard input and all its own shortcuts.
    current.frame.focus({preventScroll:true});
  }
  root.querySelectorAll('[data-open]').forEach(button=>button.onclick=()=>choose(button.dataset.open));
  modes.forEach(button=>button.onclick=()=>choose(button.dataset.mode));
  for(const button of choices)button.onclick=()=>pond.player?.choose(button.dataset.island);
  gear.onclick=()=>pond.player?.gear();
  retry.onclick=()=>launch(current);
  dialog.querySelector('.scene-close').onclick=()=>dialog.close();
  dialog.addEventListener('click',event=>{
    if(event.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();
  });
  dialog.addEventListener('close',()=>{
    if(dialog.open)return;
    document.documentElement.classList.remove('island-expanded');
    visible();
  });
  dialog.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.target.closest('input,select,textarea,[contenteditable]'))return;
    if((e.code==='Space'||e.code==='Enter')&&e.target.closest('button,a'))return;
    if(e.key.length===1||['Enter','Backspace','Delete'].includes(e.key))current?.player?.pulse?.();
  });
  document.addEventListener('visibilitychange',visible);
  function openCannon(){
    if(/^#(cannon|bubbles)$/.test(location.hash))choose(location.hash.slice(1));
  }
  window.addEventListener('hashchange',openCannon);
  dialog.addEventListener('close',()=>{
    if(!dialog.open&&/^#(cannon|bubbles)$/.test(location.hash))history.replaceState(history.state,'',location.pathname+location.search);
  });
  openCannon();
  return {
    focusReward(){if(pond.player)pond.player.focusReward();else focusRewards++;}
  };
}
