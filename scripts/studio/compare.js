// Loopback only. prepare-studio supplies the desktop markup, its scripts
// and factory settings. Both views run app.js with no native permissions.
const origin=location.origin;
const keys=/^(Key[A-Z]|Digit[0-9]|Space|Arrow(?:Left|Up|Down|Right))$/;
const keyboard={accessory:'xmas',gamepadMode:'keyboard'};
const pad={accessory:'parade-orrery',faceAccessory:'face-lavender',wingAccessory:'wing-starry',
  ambientEffect:'glow-north',gamepadMode:'gamepad'};
const switchTo=id=>id==='pad'?pad:keyboard;
const send=(target,value)=>target.postMessage({channel:'pet-check',...value},origin);
const noop=()=>{};
function library(src){
  return new Promise((ok,no)=>{
    const tag=document.createElement('script');
    tag.onload=ok;tag.onerror=no;tag.src=new URL(src,import.meta.url);document.head.append(tag);
  });
}
async function desktop(light){
  const style=document.querySelector('link[rel="stylesheet"]');
  const loaded=new Promise((ok,no)=>{style.onload=ok;style.onerror=no});
  style.href=new URL('style.css',import.meta.url);
  document.body.innerHTML=fixture.markup;
  document.title=light?'毛桃 · 兼容模式':'毛桃 · 3D 模式';
  await loaded;
  const prefs={...fixture.initial,coat:'maotao',furLength:'auto',keyboard:true,showMug:true,
    keyboardStyle:'cream',gamepadStyle:'cream',stickerOutline:true,stickerOutlineColor:'#efe9dc',
    lightRenderer:light,sound:false,keySound:false,volume:0,knitAutoWear:false};
  let outfit=keyboard,layout=noop;
  const active=()=>({...prefs,...outfit});
  const hooks={};
  function emit(k,v){for(const f of hooks[k]||[])f(v)}
  const scene=document.querySelector('#pet-scene');
  const report=()=>send(parent,{type:'state',mode:scene.dataset.graphics||'starting'});
  const api={getPreferences:async()=>active(),notifyReady:report,onPetLayout:async fn=>layout=fn,
    getPetLayout:async()=>null,reportViewport:async(k,s,v)=>{layout({viewport:[v.x,v.y,v.width,v.height]});return true},
    count:noop,setHitMask:noop,openMenu:noop,dragStart:noop,dragEnd:noop,openNotes:noop};
  for(const k of ['Preferences','Cursor','Input','Action','EdgePeek','Opacity','DragMove'])
    api['on'+k]=fn=>(hooks[k]??=[]).push(fn);
  Object.defineProperty(window,'maotao',{value:Object.freeze(api)});
  addEventListener('message',e=>{
    if(e.origin!==origin||e.source!==parent||e.data?.channel!=='pet-check')return;
    if(e.data.type==='sample'){
      const next=switchTo(e.data.id);
      if(outfit!==next){outfit=next;emit('Preferences',active())}
    }
    if(e.data.type==='key' && keys.test(e.data.code)){
      const code=e.data.code;
      emit('Input',{kind:'local',code,key:code==='Space'?' ':code.replace(/^(Key|Digit)/,'')});
    }
  });
  new MutationObserver(report).observe(scene,{attributes:true,attributeFilter:['data-graphics']});
  // Real WebGL code is unnecessary in the intentionally CPU-only pane.
  for(const src of fixture.libs)if(!light||src.endsWith('/collectibles.js'))await library(src);
  await import('./app.js');
}
export async function mount(view){
  if(parent!==self && (view==='normal'||view==='light')){
    try{return await desktop(view==='light')}
    catch(error){send(parent,{type:'state',mode:'failed'});throw error}
  }
  document.title='毛桃桌宠 · 画面对照';
  const content=document.querySelector('#compare-template').content.cloneNode(true);
  document.body.replaceChildren(document.querySelector('.symbols'),content);
  const frames=[...document.querySelectorAll('.pair iframe')];
  const broadcast=msg=>frames.forEach(f=>send(f.contentWindow,msg));
  const note=document.querySelector('#proof-note'),text=note.textContent;
  let sample='xmas';
  addEventListener('message',e=>{
    if(e.origin!==origin||e.data?.channel!=='pet-check'||e.data.type!=='state')return;
    const frame=frames.find(f=>f.contentWindow===e.source);
    if(!frame)return;
    const mode=e.data.mode;
    frame.dataset.mode=mode;
    frame.tabIndex=-1;
    const caption=frame.parentElement.querySelector('figcaption span');
    caption.textContent=mode==='3d'?'实时渲染':mode==='light'?
      frame.name==='light'?'分层绘制':'已自动兼容':mode==='failed'||mode==='repair'?'加载失败':'正在加载';
    note.textContent=frames[0].dataset.mode==='light'?'当前浏览器没有启动 3D，两边均在兼容模式下运行。':text;
    send(e.source,{type:'sample',id:sample});
  });
  for(const frame of frames)frame.src='/?view='+frame.name;
  const buttons=document.querySelectorAll('[data-sample]');
  for(const b of buttons)b.onclick=()=>{
    sample=b.dataset.sample;
    for(const choice of buttons)choice.setAttribute('aria-pressed',String(choice===b));
    broadcast({type:'sample',id:sample});
  };
  const timers=new WeakMap();
  function press(code){
    broadcast({type:'key',code});
    const button=document.querySelector('[data-key="'+code+'"]');
    if(button){
      button.classList.add('played');clearTimeout(timers.get(button));
      timers.set(button,setTimeout(()=>button.classList.remove('played'),150));
    }
  }
  for(const b of document.querySelectorAll('[data-key]'))b.onclick=()=>press(b.dataset.key);
  addEventListener('keydown',e=>{
    if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||!keys.test(e.code))return;
    if(e.code==='Space'&&e.target instanceof HTMLButtonElement)return;
    e.preventDefault();press(e.code);
  });
}
