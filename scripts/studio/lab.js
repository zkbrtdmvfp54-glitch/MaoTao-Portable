import {pin} from '/src/renderer/receipt/enamel.js';
import {KittenMotion} from '/src/renderer/kitten/motion.js';
import {drawKitten,kittenLook} from '/src/renderer/kitten/ink.js';
import {drawYarn,yarnRadius} from '/src/renderer/kitten/yarn.js';
import {drawHotspot} from '/src/renderer/kitten/pointer.js';

const query=new URLSearchParams(location.search);
if(query.get('check')==='pet'||(query.get('view')&&parent!==window)){
  import('/src/renderer/studio-compare.js').then(({mount})=>mount(query.get('view'))).catch(error=>{
    console.warn(error);
    document.body.innerHTML='<main class="wrap"><p>对照暂时未能加载，请刷新重试。</p><a href="/">返回试玩首页 ↗</a></main>';
  });
}else startStudio();

function startStudio(){
const $=id=>document.getElementById(id),modal=$('viewer'),body=$('body'),stage=$('stage');
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
let cat,visible=true,browsing=false,rotation=-.13,mode='keyboard',last='idol',current,down,drift,front=false;
const selected=(nodes,field,id)=>nodes.forEach(el=>el.setAttribute('aria-pressed',el.dataset[field]===id));
const features={
 looks:['小鱼干衣柜','试穿、补齐套装、存入搭配，使用本页的体验余额。','/src/renderer/wardrobe.html?target=sets',1036,715],
 cursor:['随行小猫','等小猫跟到球边，再点球轻推或按住拖动。','/kitten.html',1180,872],
 movie:['套装与手柄','桌宠实机录制 · 静音','/fittings.mp4',1040,712],
 journal:['陪伴手账','示例活跃记录，可打卡开闪卡、点开徽章看正反面。','/src/renderer/receipt/index.html',1030,758],
 ride:['小猫跑酷','空格跳跃，再按二段跳。按住 ↓ 急落压弯。','/src/renderer/ride/index.html',1230,692],
 bubbles:['爪爪泡泡消','拖动瞄准，松开发射。网页试玩不发放小鱼干。','/src/renderer/bubbles.html',878,724],
 piano:['小猫钢琴','在练习页选关，按下对应的字母键。','/src/renderer/piano.html?practice=academy',820,682],
 package:['Windows 测试版','本机隔离 · 2.3.0',null,602,0]
};
let currentFeature;
function fit(){
  if(!currentFeature)return;
  const [, , ,w,h]=features[currentFeature];
  const space=Math.max(210,innerHeight*.96-54);
  let width=Math.min(innerWidth*.97,w);
  if(currentFeature==='ride'&&width>space*16/9)width=space*16/9;
  body.style.width=width+'px';
  body.style.height=h?Math.min(h,space,currentFeature==='ride'?Math.max(270,width*9/16):900)+'px':'auto';
}
function show(kind){
  if(kind==='close')return modal.close();
  if(!Object.hasOwn(features,kind))return;
  const [title,hint,src]=features[kind];
  if(!modal.open)modal.showModal();
  currentFeature=kind;
  $('title').textContent=title;$('hint').textContent=hint;
  browsing=true;pause();fit();body.replaceChildren();
  if(!src){
    body.append($('installation').content.cloneNode(true));
    fetch('/pack.zip',{method:'HEAD'}).then(r=>{
      if(!r.ok&&$('zip')){$('zip').removeAttribute('href');$('zip').textContent='本地包尚未准备好'}
    });return;
  }
  const video=src.endsWith('.mp4'),el=document.createElement(video?'video':'iframe');
  el.title=title;el.src=src;
  if(video){el.controls=el.autoplay=el.loop=el.muted=el.playsInline=true}
  else{el.allow='fullscreen; gamepad; autoplay';el.onload=()=>{if(modal.open&&el.isConnected)el.focus({preventScroll:true})}}
  body.append(el);
}
document.querySelectorAll('[data-open]').forEach(b=>b.addEventListener('click',()=>show(b.dataset.open)));
window.addEventListener('message',e=>{
  if(e.origin===location.origin&&e.source===body.querySelector('iframe')?.contentWindow&&e.data?.action==='lab')show(e.data.kind);
});
window.addEventListener('resize',fit);
modal.querySelector('button.x').onclick=()=>modal.close();
modal.addEventListener('close',()=>{
  const f=body.querySelector('iframe');if(f)f.src='about:blank';
  body.replaceChildren();currentFeature=null;browsing=false;hold.clear();cat?.setInput(hold,mouse);pause();
});
modal.addEventListener('click',e=>{
  if(e.target!==modal)return;
  const r=modal.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();
});
$('medals').innerHTML=pin({id:'hundred'})+pin({id:'set-idol'});
const kit=$('kit'),ctx=kit.getContext('2d'),state=new KittenMotion({stationary:true}),look=kittenLook({cursorFollowCoat:'solidblack'});
let lastFrame=0,kitVisible=true,kitColor='auto';
const inkKey='maotao.local.follow.color.v1';
function readTint(){try{kitColor=localStorage.getItem(inkKey)||'auto'}catch{}}
readTint();
addEventListener('storage',e=>{if(e.key===inkKey){readTint();lastFrame=0}});
state.facing=state.yaw=.4;state.use('sit',true);
function frame(t){
  if(kitVisible&&!document.hidden&&!browsing&&(lastFrame===0||!reduce&&t-lastFrame>42)){
    const age=(t*.001)%9;
    const m=state.step(Math.min(.08,(t-lastFrame)/1000),164);lastFrame=t;
    const x=212+8*Math.sin(age*.698);
    ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,290,218);
    drawYarn(ctx,x,150,{r:yarnRadius(163),angle:.25*Math.sin(age*.698)});
    drawKitten(ctx,108,114,163,m,look);
    drawHotspot(ctx,220,58,1,kitColor,96);
  }
  requestAnimationFrame(frame);
}
kit.addEventListener('pointerenter',()=>state.press(0));
kit.addEventListener('pointerleave',()=>state.release(0));
requestAnimationFrame(frame);
function pause(){cat?.setPreviewPaused?.(browsing||!visible||document.hidden)}
const see=new IntersectionObserver(entries=>{
  for(const e of entries){if(e.target===stage)visible=e.isIntersecting;else kitVisible=e.isIntersecting}
  pause();
});
see.observe(stage);see.observe(kit);
function dressing(s){
 const offer={accessory:'none',neckAccessory:'none',wingAccessory:'none',mouthAccessory:'none',tailAccessory:'none',faceAccessory:'none',
   ambientEffect:'none',coat:({idol:'silvertabby',block:'calico',mist:'ragdoll',circus:'black'})[s.id],furLength:'auto'};
 for(const part of s.parts){
   const [slot,id]=part.split(':');offer[slot==='head'?'accessory':slot==='aura'?'ambientEffect':slot+'Accessory']=id;
 }
 return offer;
}
function choose(s){
 current=dressing(s);last=s.id;
 $('placeholder').src='/src/renderer/wardrobe-assets/sets-'+s.id+'.webp';
 $('placeholder').alt=s.name+'套装';
 selected(document.querySelectorAll('[data-coat]'),'coat',last);
 if(cat){cat.setOptions(current);cat.notifyActivity?.();cat.renderNow?.()}
}
const hold=new Set(),mouse=new Set();
function swap(id){
 if(!cat)return;
 mode=id;selected(document.querySelectorAll('[data-mode]'),'mode',mode);
 cat.setOptions({showKeyboard:mode!=='solo',showMouse:mode!=='solo'});
 cat.setGamepadOptions({mode:mode==='gamepad'?'gamepad':'keyboard',style:'cream'});
 cat.notifyActivity?.();cat.renderNow?.();
}
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>swap(b.dataset.mode));
function noGL(){
 $('pet').replaceChildren();stage.classList.remove('running');
 const prev=cat;cat=null;
 try{prev?.destroy?.()}catch{}
 $('little').hidden=false;
 document.querySelector('.mode').hidden=true;
 document.querySelector('.mode').style.display='none';
 $('guide').textContent='当前为静态试穿，可点「看实机」查看动态画面';
}
const library=n=>new Promise((ok,no)=>{
 const script=document.createElement('script');script.src=n;script.onload=ok;script.onerror=no;document.head.append(script);
});
async function init(){
 const data=await (await fetch('/src/renderer/wardrobe-sets.json')).json();
 for(const id of ['idol','block','mist','circus']){
   const s=data.find(item=>item.id===id),b=document.createElement('button');
   b.dataset.coat=s.id;b.innerHTML='<span><img alt="" src="/src/renderer/wardrobe-assets/sets-'+id+'.webp"></span>'+s.name;
   b.onclick=()=>choose(s);$('picks').append(b);
 }
 choose(data.find(s=>s.id===last));
 const shared='/assets/pet/third-party/7paws/';
 await Promise.all(['three.min.js','design-engine.js','collectibles.js'].map(f=>library(shared+f)));
 await Promise.all(['Atelier.js','Streetwear.js','Couture.js'].map(f=>library('/src/renderer/pet/'+f)));
 await library('/src/wok/cat-hoods.js');await library(shared+'7paws.js');
 window.CatHoodsConfig={head:true};
 let painted=false;
 cat=window.createCat($('pet'),{...current,showDeskInPreview:true,gamepadMode:'keyboard',showMug:false,showMouse:true,showKeyboard:true,
   onFramePainted:()=>{if(painted)return;painted=true;stage.classList.add('running')}});
 if(!cat)throw Error('3D');
 cat.setOptions(current);cat.setOrbitYaw(rotation);cat.setIdleFpsThrottle?.(true);cat.renderNow?.();
 $('pet').querySelector('canvas')?.addEventListener('webglcontextlost',noGL,{once:true});
 pause();setTimeout(()=>{if(!painted)noGL()},3300);
}
init().catch(noGL);
stage.onpointerdown=e=>{
 if(!cat||e.button!==0)return;
 stage.setPointerCapture(e.pointerId);down=e.clientX;drift=0;front=rotation;
};
stage.onpointermove=e=>{
 if(!cat)return;
 if(down!==undefined){
   const delta=e.clientX-down;drift=Math.max(drift,Math.abs(delta));rotation=front+delta*.013;cat.setOrbitYaw(rotation);
 }else{
   const r=stage.getBoundingClientRect();cat.setPointerNdc?.((e.clientX-r.left)*2/r.width-1,1-(e.clientY-r.top)*2/r.height);
 }
};
stage.onpointerup=e=>{
 if(cat&&down!==undefined&&drift<5)cat.petHappy?.();
 down=undefined;
};
stage.onpointercancel=()=>{down=undefined};stage.onpointerleave=()=>cat?.clearPointer?.();
document.addEventListener('keydown',e=>{
 if(!cat||!visible||browsing||e.altKey||e.metaKey||e.ctrlKey||e.repeat||mode==='solo'||!/^(Key[A-Z]|Digit[0-9]|Arrow(Left|Up|Down|Right)|Space|Enter|Backspace)$/.test(e.code))return;
 hold.add(e.code);cat.setInput(hold,mouse);cat.notifyActivity?.();
});
document.addEventListener('keyup',e=>{if(hold.delete(e.code)&&cat)cat.setInput(hold,mouse)});
addEventListener('blur',()=>{hold.clear();cat?.setInput(hold,mouse)});
document.addEventListener('visibilitychange',pause);
}
