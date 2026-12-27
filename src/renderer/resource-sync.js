import {resourceKey,setResourceOwner} from './resource-key.js';

const keys={
  pins:'maotao.receipt.v1',ride:'maotao.ride.distance',bubbleBest:'maotao.bubbles.best.v1',
  bubbles:'maotao.bubbles.voyage.v1',piano:'maotao.piano.progress'
};
const count=(x,limit=4294967295)=>Number.isSafeInteger(x)&&x>=0&&x<=limit?x:0;
const dates=obj=>Object.fromEntries(Object.entries(obj||{}).filter(([id,d])=>
  /^[a-z0-9_:.-]{1,68}$/i.test(id)&&!['constructor','prototype','__proto__'].includes(id)
  &&typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))).slice(0,360));
function read(storage,id){
  try{return JSON.parse(storage.getItem(resourceKey(keys[id],storage)))}catch{return null;}
}
export function localProgress(storage){
  const cards=read(storage,'pins'),voyage=read(storage,'bubbles'),book=read(storage,'piano');
  return {
    pins:dates(cards?.earned),papers:dates(cards?.album),ride:count(read(storage,'ride')),
    bubbleBest:count(read(storage,'bubbleBest')),
    bubbleStars:Array.from({length:36},(_,i)=>count(voyage?.stars?.[i],3)),
    pianoBest:Array.from({length:30},(_,i)=>count(book?.[i]?.best,100000)),
    pianoStars:Array.from({length:30},(_,i)=>count(book?.[i]?.stars,3))
  };
}

function first(a,b){
  const out={...a};
  for(const [id,d] of Object.entries(dates(b)))if(!out[id]||d<out[id])out[id]=d;
  return out;
}
// A second window can finish a game while the RPC is running. Never write
// lower marks or change the currently selected island on a personal best.
export function applyProgress(storage,p){
  if(!p)return false;
  const old=localProgress(storage);
  let changed=false;
  function write(name,value){
    const key=resourceKey(keys[name],storage);
    const text=JSON.stringify(value);
    if(storage.getItem(key)!==text){storage.setItem(key,text);changed=true;}
  }
  for(const k of ['ride','bubbleBest'])if(count(p[k])>old[k])write(k,p[k]);
  const pins=first(old.pins,p.pins),papers=first(old.papers,p.papers);
  if(JSON.stringify(pins)!==JSON.stringify(old.pins)||JSON.stringify(papers)!==JSON.stringify(old.papers)){
    write('pins',{earned:pins,album:papers});
  }
  const higher=(key,i,max=3)=>Math.max(old[key][i],count(p[key]?.[i],max));
  const stars=old.bubbleStars.map((_,i)=>higher('bubbleStars',i));
  if(stars.some((x,i)=>x>old.bubbleStars[i])){
    const voyage=read(storage,'bubbles');
    const open=stars.includes(0)?stars.indexOf(0)+1:stars.length;
    write('bubbles',{stars,open,selected:Math.min(open,count(voyage?.selected)||open)});
  }
  const book=old.pianoStars.map((_,i)=>({stars:higher('pianoStars',i),best:higher('pianoBest',i,100000)}));
  if(book.some((m,i)=>m.best>old.pianoBest[i]||m.stars>old.pianoStars[i]))write('piano',book);
  return changed;
}

// Re-read after a write conflict, never re-submit a stale balance as an
// absolute value. Native code journals an exact intent before the HTTP call.
export async function syncRound({owner,device,storage,store,service,valid,refresh}){
  for(let attempt=0;attempt<5&&valid();attempt++){
    const row=await service.lockerRead(owner,device);
    if(!valid())return;
    let result=await store('merge',owner,{...row,progress:localProgress(storage)});
    if(!valid())return;
    if(result.write){
      const update=await service.lockerWrite(owner,device,result.revision,result.write,result.value);
      if(!valid())return;
      if(update.conflict)continue;
      result=await store('commit',owner,{...update,progress:localProgress(storage)});
      if(!valid())return;
    }
    if(applyProgress(storage,result.progress))refresh(false);
    if(!result.dirty)return result;
  }
  if(valid())throw Error('其他设备正在同步，稍后自动重试');
}

export function monitorResources({api,auth,status,refresh,storage=localStorage}){
  if(!api?.accountResources||!auth.service.enabled)return null;
  const store=api.accountResources,service=auth.service;
  let generation=0,listener,upcoming,busy=null,retry=false,last=0,recent='';
  function schedule(delay){
    if(upcoming)clearTimeout(upcoming);
    upcoming=setTimeout(run,delay);
  }
  async function sync(){
    const rev=generation,user=auth.getUser();
    const valid=()=>generation===rev&&user===auth.getUser();
    if(service.restoring&&!user){status('等待网络 · 已保留本机存档');return;}
    const owner=user?await service.deviceAccount():'guest';
    if(!valid())return;
    if(!owner){status('正在恢复登录');return;}
    const scope=await store('scope',owner);
    if(!valid())return;
    const changed=setResourceOwner(scope,storage);
    if(applyProgress(storage,scope.progress)||changed)refresh(changed);
    if(!user){status('本机存档');return;}
    status('正在同步…');
    const result=await syncRound({owner,device:scope.device,storage,store,service,valid,refresh});
    if(!valid()||!result)return;
    last=Date.now();
    status('已同步 · '+new Date(last).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'}));
  }
  function run(){
    if(busy){retry=true;return busy;}
    const rev=generation;
    busy=sync().catch(e=>{
      if(rev!==generation)return;
      const why=String(e?.message||e);
      status(e?.status===404?'云端功能待开通 · 已保存在本机':
        /存档|余额不足|账号已切换|其他设备/.test(why)?why:'网络暂不可用 · 本机保留，稍后自动重试');
    }).finally(()=>{
      if(rev!==generation)return;
      busy=null;
      if(retry){retry=false;schedule(100);}
      else if(auth.getUser())schedule(120000);
    });
    return busy;
  }
  const changed=()=>{generation++;busy=null;retry=false;last=0;recent='';schedule(0);};
  auth.onChange(changed);
  service.onRestoreChange?.(changed);
  auth.ready.then(changed);
  window.addEventListener('online',()=>schedule(1000));
  window.addEventListener('focus',()=>{if(auth.getUser()&&Date.now()-last>15000)schedule(400);});
  window.addEventListener('storage',e=>{
    if(auth.getUser()&&Object.values(keys).some(k=>resourceKey(k,storage)===e.key))schedule(1100);
  });
  // Native writes are batched. Avoid making a network request on each key.
  const tick=state=>{
    if(!auth.getUser()||!state?.wardrobe||state.wardrobeTrial)return;
    const {fish,looks,unlocked,rod,collectedSets}=state.wardrobe;
    const prefs=state.prefs||{};
    const signature=JSON.stringify([fish,rod,looks,unlocked,collectedSets,...[
      'coat','accessory','accessoryColor','neckAccessory','neckColor','eyeStyle','eyeColor',
      'eyeHighlight','mouthAccessory','ambientEffect','tailAccessory','faceAccessory','wingAccessory',
      'keyboardStyle','keyboardNeon','mugStyle','mugColor','mouseStyle','gamepadStyle'
    ].map(k=>prefs[k])]);
    if(recent&&recent!==signature&&!busy)schedule(1800);
    recent=signature;
  };
  listener=api.onMenuState?.(tick);
  window.addEventListener('pagehide',()=>{generation++;clearTimeout(upcoming);if(typeof listener==='function')listener();});
  return {run,save:()=>schedule(950)};
}
