import {Tracker} from './tracker.js';
import {restYarn,yarnReplay} from './yarn.js';
import {dotCSS} from './pointer.js';
import {createPointerPalette} from './palette.js';
import {KittenMotion,moves,clamp} from './motion.js';
import {drawPlaymate,kittenLook} from './ink.js';
const names={solidblack:'黑猫',siamese:'暹罗',black:'奶牛',silvertabby:'银虎斑',ragdoll:'布偶',calico:'三花',current:'跟随桌宠',custom:'我的 DIY'};
const colors=['#14131b','linear-gradient(140deg,#efe0c6 32%,#684637 75%)','linear-gradient(38deg,#fefefe 50%,#252228 55%)',
  'repeating-linear-gradient(110deg,#c6cbd1 0 3px,#737980 3px 5px)','#b69c8d','linear-gradient(115deg,#de9a55 35%,#fff6ea 36% 63%,#302d31 64%)','#b3977b','linear-gradient(120deg,#f9a79f,#f6db91,#79a4d4)'];
const byId=id=>document.getElementById(id);
export function createKittenStudio({setPref,switchTab,setColor,previewClassic}){
  const host=byId('kitten-studio'),stage=byId('kitten-yard'),cv=byId('kitten-canvas');
  const c=cv.getContext('2d'),free=byId('kitten-free');
  const previewSize=(width,height)=>Math.min(height*.76,width*.299,132,2.55*(prefs.cursorSize||48));
  let cursorColor='auto';
  const palette=createPointerPalette(byId('cursor-palette'),{
    preview:(code,pack)=>{
      cursorColor=code;
      if(pack==='classic')previewClassic(code);
      else cv.style.cursor=dotCSS(code,prefs.cursorSize);
    },
    commit:setColor
  });
  const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const play=new Tracker(reduced),show=new KittenMotion({stationary:true,reduced});
  let prefs={},look=kittenLook(),preset='',point=null,raf=0,last=0,showAt=0;
  let x=0,y=0,entered=false,view=false,fitted=false;
  const active=()=>view&&!host.hidden&&!document.hidden;
  function make(container,id,label,fn,chip){
    const btn=document.createElement('button');
    btn.type='button';btn.dataset.item=id;btn.textContent=label;btn.onclick=fn;
    if(chip){const k=document.createElement('i');k.style.background=chip;btn.prepend(k)}
    container.append(btn);
  }
  function mark(el,id){for(const btn of el.children)btn.setAttribute('aria-pressed',String(btn.dataset.item===id))}
  function select(id){
    preset=id;showAt=show.t;entered=false;play.reset();point=null;
    mark(byId('kitten-acts'),id);free.hidden=!id;
    show.clear();show.use(id||'sit',true);show.last=show.t;
    show.facing=id==='walk'||id==='run'?1.44:0;
    if(id==='wake')show.sleep=1;
  }
  for(const id of ['walk','run','left','right','both','yarn','roll','purr','dizzy','busy','meow','stretch','down','sleep','wake']){
    make(byId('kitten-acts'),id,moves[id][0],()=>select(id));
  }
  free.onclick=()=>select('');
  for(const [i,[id,label]] of Object.entries(names).entries())
    make(byId('kitten-coats'),id,label,()=>setPref('cursorFollowCoat',id),colors[i]);
  byId('kitten-create').onclick=()=>{setPref('cursorFollowCoat','custom');switchTab('studio')};
  const fields=[['speed','cursorFollowSpeed',2000,n=>n===2500?'即时':Math.round((n-300)/22)+'%'],
    ['gap','cursorGap',15,n=>n+' px']];
  for(const [id,key,,fmt] of fields){
    const el=byId('kitten-'+id);
    el.oninput=()=>{prefs={...prefs,[key]:Number(el.value)};el.nextElementSibling.value=fmt(+el.value)};
    el.onchange=()=>setPref(key,+el.value);
  }
  function configure(p){
    const live=p.cursorPack==='follow';prefs=p;
    host.hidden=!live;
    palette(p.cursorColor,live?'follow':'classic');
    if(live)cv.style.cursor=dotCSS(cursorColor,p.cursorSize);
    for(const selector of ['.cur-stage','#cur-style-row','#cur-link-row'])
      document.querySelector(selector).hidden=live;
    byId('cursor-description').textContent=live?'随行小猫 · 自由互动':'经典指针 · 15 种状态';
    byId('cursor-summary').textContent=live?'小圆点就是点击位置，移动鼠标让小猫跟上':'开启后替换系统指针，退出时还原';
    if(live){
      look=kittenLook(p);
      mark(byId('kitten-coats'),p.cursorFollowCoat==='current'?'current':look.coat);
      const own=p.cursorFollowCoat==='custom';
      byId('kitten-name').textContent=own?'当前使用  '+String(p.customCat?.name||'我的小猫').slice(0,18):'想换自己的花色？';
      byId('kitten-create').textContent=own?'编辑小猫':'自由捏猫';
      for(const [id,key,def,fmt] of fields){
        const el=byId('kitten-'+id);if(document.activeElement===el)continue;
        el.value=p[key]??def;el.nextElementSibling.value=fmt(+el.value);
      }
    }
    wake();
  }
  function pointer(e){
    if(!active())return;
    const r=cv.getBoundingClientRect(),px=e.clientX-r.x,py=e.clientY-r.y;
    const old=point||{x:px,y:py};
    if(!point){
      const initial=previewSize(r.width,r.height);
      const toy=restYarn(r.width,r.height,initial);
      play.enter((fitted?x:r.width*.5)-px,(fitted?y:r.height*.545)-py,toy.x-px,toy.y-py,initial);
    }
    entered=true;point={x:px,y:py};
    play.sample({dx:px-old.x,dy:py-old.y,down:e.buttons,room:[px,py,r.width-px,r.height-py]});
  }
  cv.addEventListener('pointermove',e=>{if(!preset)pointer(e)});
  cv.addEventListener('pointerdown',e=>{
    if(preset)select('');
    cv.setPointerCapture(e.pointerId);pointer(e);
  });
  cv.addEventListener('pointerup',pointer);
  cv.addEventListener('pointerleave',()=>{if(point)play.leave()});
  cv.addEventListener('pointercancel',()=>{if(point)play.leave(true)});
  window.addEventListener('blur',()=>{if(point)play.leave(true)});
  cv.addEventListener('contextmenu',e=>e.preventDefault());
  cv.addEventListener('wheel',e=>{
    if(preset)select('');
    e.preventDefault();pointer(e);play.sample({down:e.buttons,wheel:-Math.sign(e.deltaY)});
  },{passive:false});
  cv.addEventListener('keydown',e=>{
    if(e.key==='Escape')select('');
    if(e.key===' '||e.key==='Enter'){e.preventDefault();select(e.shiftKey?'both':'left')}
  });
  function frame(t){
    raf=0;if(!active())return;
    const width=cv.clientWidth,height=cv.clientHeight;
    if(width&&height&&t-last>(prefs.powerSave?32:entered||preset?11:30)){
      const dpr=Math.min(2,devicePixelRatio||1),dt=clamp((t-last)/1000,.004,.063);
      last=t;
      if(cv.width!==Math.round(width*dpr)||cv.height!==Math.round(height*dpr)){
        cv.width=Math.round(width*dpr);cv.height=Math.round(height*dpr);fitted=false;
      }
      c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,width,height);
      let cx=width*.5,cy=height*.545,m;
      const demoSize=previewSize(width,height);
      let size=demoSize;
      let ball=restYarn(width,height,demoSize);
      if(entered&&point&&!preset){
        m=play.advance(dt,{...prefs,keepYarn:true,yardSize:demoSize});
        ball=m.ball?{...m.ball,x:point.x+m.ball.x,y:point.y+m.ball.y}:null;
        cx=point.x+m.x;cy=point.y+m.y;size=m.size;
      }else{
        const age=show.t-showAt;
        if(preset==='walk'||preset==='run'){
          const beat=age*(preset==='run'?2.48:1.22);
          cx+=Math.sin(beat)*Math.max(1,width*.5-demoSize*.69);
          show.facing=1.52*Math.tanh(4*Math.cos(beat));
        }else if(preset==='sleep'||preset==='wake')cy-=8;
        else if(!preset)show.facing=-.13+.16*Math.sin(t/2350);
        if(preset&&age>=moves[preset][1]+.28&&!['walk','run','busy','sleep','yarn'].includes(preset)){
          showAt=show.t;show.use(preset,true);if(preset==='wake')show.sleep=1;
        }
        m=show.step(dt,demoSize);
        if(preset==='meow')cy+=demoSize*.08;
        if(preset==='yarn'){
          size=Math.min(demoSize,width*.265);
          const a=yarnReplay(age,width,height,size);
          cx=a.cx;cy=a.cy;m.yaw=a.yaw;m.head=0;m.stand=1;m.pace=.84*a.pace;m.toyPull=a.hold;
          ball={...a.ball,x:a.x,y:a.y,cursorColor,cursorSize:prefs.cursorSize};
        }else if(preset)ball=null;
      }
      const k=reduced||!fitted||entered||preset==='yarn'?1:1-Math.exp(-dt*19);
      x+=(cx-x)*k;y+=(cy-y)*k;fitted=true;
      drawPlaymate(c,x,y,size,m,look,ball);
      const tip=m.canTouch?'点击轻推，按住拖动':m.toyPhase==='push'||m.toyPhase==='reach'?'拖动控制方向，松手让球滚出去':preset?'点画面回到自由互动':'先带小猫靠近毛线球，再点击或按住拖动';
      if(byId('kitten-act').textContent!==moves[m.name][0])byId('kitten-act').textContent=moves[m.name][0];
      if(byId('kitten-tip').textContent!==tip)byId('kitten-tip').textContent=tip;
      stage.dataset.action=m.name;
    }
    raf=requestAnimationFrame(frame);
  }
  function wake(){if(active()&&!raf){last=performance.now();raf=requestAnimationFrame(frame)}}
  const io=new IntersectionObserver(([e])=>{view=e.isIntersecting;wake()});io.observe(host);
  document.addEventListener('visibilitychange',wake);
  select('');
  return {configure};
}
