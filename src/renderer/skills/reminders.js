import { catalogue } from './catalog.js';

const signalKey='maotao.skill.reminder';
const timed=id=>catalogue.find(d=>d.id===id&&d.minutes);
const minute=60000;

// One resident menu owns the timers, even when switching desktop scenes.
// Changing the interval of one skill does not postpone the others.
export function reminderClock(publish,now=Date.now){
  const pending=new Map();
  let last=0,timer=0;
  function plan(){
    clearTimeout(timer);
    if(!pending.size)return;
    const next=Math.max(last+12000,Math.min(...Array.from(pending.values(),s=>s.at)));
    timer=setTimeout(ring,Math.max(1,next-now()));
  }
  function ring(){
    for(const [id,s] of pending){
      if(s.at>now())continue;
      last=now();
      s.at=last+minute*s.minutes;
      publish(id);
      break;
    }
    plan();
  }
  function set(rows,reset=false){
    if(reset)pending.clear();
    const active=new Set();
    for(const r of rows){
      if(!r.enabled||!timed(r.id))continue;
      active.add(r.id);
      if(pending.get(r.id)?.minutes===r.minutes)continue;
      pending.set(r.id,{at:now()+r.minutes*minute,minutes:r.minutes});
    }
    for(const key of pending.keys())if(!active.has(key))pending.delete(key);
    plan();
  }
  return {set,stop:()=>set([])};
}
export function publishReminder(id){
  if(!timed(id))return;
  try{localStorage.setItem(signalKey,JSON.stringify({id,time:Date.now()}));}catch{}
}
export function receiveReminder(show){
  const read=event=>{
    if(event.key!==signalKey||document.hidden)return;
    try{
      const signal=JSON.parse(event.newValue);
      const def=timed(signal?.id);
      if(def&&Math.abs(Date.now()-signal.time)<10000)show(def);
    }catch{}
  };
  window.addEventListener('storage',read);
  return ()=>window.removeEventListener('storage',read);
}

export function sceneReminders(){
  let el,timer,queued;
  function hide(){if(el)el.hidden=true;}
  const cancel=receiveReminder(def=>{
    if(document.body.classList.contains('performing')){queued=def;return;}
    present(def);
  });
  function present(def){
    if(!el){
      el=document.createElement('div');
      el.setAttribute('role','status');
      el.style.cssText='position:absolute;z-index:20;left:50%;top:15%;transform:translateX(-50%);white-space:nowrap;background:#fffaf0;color:#573228;border:1px solid #e4c199;border-radius:32px;box-shadow:0 3px 10px #412b251c;font:650 clamp(11px,2.8vw,16px)/1.4 "Microsoft YaHei UI",sans-serif;padding:1.2vw 2.7vw;pointer-events:none';
      document.body.append(el);
    }
    el.hidden=false;
    el.textContent=def.text;
    clearTimeout(timer);timer=setTimeout(hide,5600);
  }
  window.addEventListener('maotao:playing',e=>{
    if(e.detail)hide();
    else if(queued&&!document.hidden){present(queued);queued=null;}
  });
  window.addEventListener('pagehide',()=>{cancel();clearTimeout(timer);},{once:true});
}
