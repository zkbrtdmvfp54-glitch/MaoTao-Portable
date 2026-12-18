import { catalogue } from './catalog.js';

export const byCode=code=>catalogue.find(s=>s.code===String(code).trim().toUpperCase());
const byId=id=>catalogue.find(s=>s.id===id);
const positive=(n,fallback,cap=Number.MAX_SAFE_INTEGER)=>
  Number.isSafeInteger(n)&&n>0&&n<=cap?n:fallback;
function normalize(def,record={}){
  return {id:def.id,revision:positive(record.revision,0),removed:record.removed===true,
    enabled:record.enabled!==false,minutes:positive(record.minutes,def.minutes,180),
    goal:positive(record.goal,5000,1000000)};
}

// Server records are receipts, never executable instructions. Keep settings
// per device, including the last receipt removed here, across restarts.
export function deviceShelf(storage,owner){
  const key='maotao.skills.v1.'+(owner||'guest');
  let records=[];
  try{
    const raw=JSON.parse(storage.getItem(key));
    if(Array.isArray(raw))for(const def of catalogue){
      const record=raw.find(item=>item?.id===def.id);
      if(record)records.push(normalize(def,record));
    }
  }catch{}
  function commit(next){
    storage.setItem(key,JSON.stringify(next));
    records=next;
  }
  const list=()=>records.filter(r=>!r.removed).map(r=>({...r}));
  function install(code){
    const def=byCode(code);
    if(!def)throw Error('没有找到这个技能码。');
    const old=records.find(r=>r.id===def.id);
    if(!old||old.removed)commit([...records.filter(r=>r.id!==def.id),
      normalize(def,{...old,removed:false,enabled:true})]);
    return def;
  }
  function merge(items){
    if(!Array.isArray(items))throw Error('无效的技能列表');
    const next=records.slice(),added=[];
    let changed=false;
    for(const item of items){
      const def=byId(item?.id);
      if(!def||!positive(item.revision,0))continue;
      let i=next.findIndex(r=>r.id===def.id);
      const old=next[i];
      if(old&&old.revision>=item.revision)continue;
      if(!old||old.removed)added.push(def);
      if(i<0)i=next.length;
      next[i]=normalize(def,{...old,revision:item.revision,removed:false,
        enabled:old?.removed||old?.enabled!==false});
      changed=true;
    }
    if(changed)commit(next);
    return added;
  }
  function edit(id,patch){
    const def=byId(id);
    if(!def)return;
    commit(records.map(r=>r.id===id&&!r.removed?normalize(def,{...r,...patch,revision:r.revision}):r));
  }
  return {list,install,merge,edit};
}

// Keep late network responses out of a switched account and preserve the
// last working shelf when the user goes offline.
export function skillSession(account,storage,render,notify){
  let generation=0,owner,book,request,lastCheck=0;
  const active=()=>book;
  async function attach(){
    const stamp=++generation;
    const next=await account.service.deviceAccount().catch(()=>null);
    if(stamp!==generation)return;
    if(!book||owner!==next){
      owner=next;
      book=deviceShelf(storage,owner);
      request=null;
      lastCheck=0;
      render(book.list(),true);
    }
    return sync(false);
  }
  async function sync(manual=false,force=false){
    const user=account.getUser();
    if(!owner||!user?.publicId){
      if(manual)notify(owner?'暂时离线，已安装的技能仍然可用。':'登录同一个毛桃账号，或用技能码添加。');
      return;
    }
    if(request)return request;
    if(!manual&&!force&&lastCheck&&Date.now()-lastCheck<15000)return;
    const target=book;
    const current=()=>target===book&&user.publicId===account.getUser()?.publicId;
    if(manual)notify('正在同步…');
    const req=(async()=>{
      const packet=await account.service.mySkills();
      if(!current()||packet?.publicId!==user.publicId)return;
      if(await account.service.deviceAccount()!==owner||!current())return;
      const added=target.merge(packet.items);
      if(added.length){
        render(book.list(),false);
        notify('已添加 '+added.map(s=>s.name).join('、'));
      }else if(manual)notify('已同步，没有新的技能。');
    })();
    request=req.catch(()=>{if(current()&&manual)notify('暂时无法同步，已安装的技能仍然可用。');})
      .finally(()=>{if(target===book){request=null;lastCheck=Date.now();}});
    return request;
  }
  return {attach,sync,active};
}
