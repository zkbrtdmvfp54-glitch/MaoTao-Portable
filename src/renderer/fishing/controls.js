// Shared by the transparent desktop window and the embedded web demo.
export function fishingControls({engine,desktop,resize,enterMode,closePanels,invalidate,quit}) {
  const $=id=>document.getElementById(id);
  const body=document.body;
  const slider=$('islandScale'), size=$('size'), options=$('scalePanel'), confirm=$('quitPanel');
  const key=desktop?'maotao.fishing.size.v1':'maotao.web.island.size.v1';
  const max=desktop?160:100;
  slider.max=max;
  $('scaleEnd').textContent=max+'%';
  let committed=100, request=0;
  const clamp=n=>Math.min(max,Math.max(60,Math.round(n)));
  try {
    const n=Number(localStorage.getItem(key));
    if (Number.isFinite(n) && n>0) committed=clamp(n);
  } catch {}
  function label(n,actual=n) {
    slider.value=n;
    $('currentSize').textContent=actual+'%';
    $('scaleValue').textContent=n+'%';
    $('scaleTip').textContent=actual<n?'当前屏幕已适配至 '+actual+'%':desktop?
      '左右拖动旋转，长按移动，双击回正。':'左右拖动旋转，双击回正。';
    size.title='调整'+(body.classList.contains('is-tank')?'鱼缸':'小岛')+'大小 · '+actual+'%';
  }
  async function apply(n) {
    n=clamp(n);
    const id=++request;
    label(n);
    try {
      const actual=await resize(n);
      if (request!==id) return;
      committed=n;
      label(n,actual ?? n);
      try { localStorage.setItem(key,String(n)); } catch {}
      invalidate();
    } catch {
      if (id!==request) return;
      label(committed);
      $('scaleTip').textContent='尺寸暂时无法调整，请重试。';
    }
  }
  function close() {
    if (options.hidden && (!confirm || confirm.hidden)) return false;
    options.hidden=true;
    if(confirm)confirm.hidden=true;
    size.setAttribute('aria-expanded','false');
    $('quit')?.setAttribute('aria-expanded','false');
    invalidate();
    return true;
  }
  function popup(box,button) {
    const show=box.hidden;
    closePanels();
    if(show) {
      box.hidden=false;
      button.setAttribute('aria-expanded','true');
      invalidate();
    }
  }
  size.onclick=()=>popup(options,size);
  slider.oninput=()=>desktop?label(+slider.value):apply(+slider.value);
  slider.onchange=()=>{if(desktop)apply(+slider.value);};
  for (const b of options.querySelectorAll('[data-scale]')) b.onclick=()=>apply(+b.dataset.scale);
  $('scaleDone').onclick=close;
  if (confirm) {
    $('quit').onclick=()=>popup(confirm,$('quit'));
    $('cancelQuit').onclick=close;
    $('confirmQuit').onclick=()=>{close();quit();};
  }
  function changed() {
    const idle=engine.autoMode&&!body.classList.contains('is-tank'), toggle=$('auto');
    body.classList.toggle('camping',idle);
    const parent=idle?$('dock'):$('sessionBox');
    if($('session').parentElement!==parent) {
      parent.append($('session'));
      $('exit').textContent='返回小猫';
      if($('quit'))$('quit').textContent=idle?'退出':'退出桌宠';
    }
    if (!idle) body.classList.remove('quiet');
    toggle.setAttribute('aria-checked',String(idle));
    toggle.lastElementChild.textContent=idle?(engine.full?'整理鱼篓':'切换手动'):'切换挂机';
    toggle.title=idle?(engine.full?'鱼篓已满 · 切到手动整理':'正在挂机 · 切到手动钓鱼'):'隐藏工具，自动收竿';
    toggle.setAttribute('aria-label',toggle.title);
    $('scaleName').textContent=(body.classList.contains('is-tank')?'鱼缸':'小岛')+'大小';
    size.title=$('scaleName').textContent+'与更多操作';
    size.setAttribute('aria-label',size.title+' · '+$('currentSize').textContent);
  }
  // The WebGL canvas includes transparent space under the controls. Measure
  // their actual bounds once per layout change, never on an animation tick.
  function framing(reading) {
    if(engine.autoMode&&!body.classList.contains('is-tank'))return null;
    const r=$('island').getBoundingClientRect();
    if(!r.width || !r.height)return null;
    const side=$('dock').getBoundingClientRect().left-4;
    const panel=reading?$('journal').getBoundingClientRect().left-6:side;
    const left=r.left;
    const right=Math.min(r.right,panel-left>=116?panel:side);
    // Reserve the same footprint through the cast, bite and catch. No camera jump.
    const foot=body.classList.contains('is-tank') || reading ? 0 :
      Math.min(90, r.height<315?68:84);
    return {
      rise:foot/(2*r.height),center:((right+left)*.5-r.left)/r.width,space:(right-left)/r.width,
      height:Math.max(.5,1-(12+foot)/r.height)
    };
  }
  $('auto').onclick=e=>{
    enterMode(!engine.autoMode);
    // A pointer user expects Space to cast next. Keep the switch focused for keyboard navigation.
    if(e.detail && !engine.autoMode) e.currentTarget.blur();
  };
  label(committed);
  return { close,changed,framing,restore:()=>apply(committed),
    open:()=>!options.hidden || !!(confirm&&!confirm.hidden),
    adjust:delta=>apply(+slider.value+delta) };
}
