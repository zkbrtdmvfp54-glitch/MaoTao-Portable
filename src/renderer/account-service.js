import { AuthClient } from './vendor/auth-client.js'
import { emailAuthConfig as config } from './email-auth-config.js'

const LOGIN=/^[a-z0-9][a-z0-9_]{2,23}$/
const NETWORK='暂时连不上毛桃，请检查网络后重试。本机草稿不受影响。'
const PASSWORD='密码至少 8 个字符，最长 72 字节，不能与账号相同。'
const EXPIRED='登录已过期，请重新登录。'
const normalize=value=>String(value||'').trim().toLowerCase()
const identifier=handle=>handle+'@accounts.maotao-desk.top'
const RPC=new Set(['mt_me','mt_profile','mt_gallery','mt_work','mt_publish','mt_visibility','mt_activity','mt_remove',
  'mt_curated_stats','mt_curated_activity','mt_download','mt_my_downloads','mt_download_skill','mt_my_skills','mt_locker_read','mt_locker_write'])
export function checkCredentials(name,password,create=false){
  const handle=normalize(name)
  if(!LOGIN.test(handle))throw Error('账号用 3–24 位英文字母、数字或下划线，首位不能是下划线。')
  if(!password)throw Error('请输入密码。')
  if(create&&([...password].length<8||new TextEncoder().encode(password).length>72||!password.trim()||password.toLowerCase()===handle))throw Error(PASSWORD)
  return handle
}
function issue(result,body){
  if(result.status===429||body.code==='limited')return '尝试次数较多，请稍后再试。'
  if(result.status===401||body.message==='mt_login_required')return EXPIRED
  if(body.code==='taken')return '这个账号已有人使用，请换一个或直接登录。'
  if(body.code==='23505')return '你有同名作品了，请换一个名称。'
  if(body.code==='weak')return PASSWORD
  if(body.message==='mt_missing')return '作品已下架或已删除，请刷新列表。'
  if(body.message==='mt_quota')return '作品库已满，请先删除不用的已下架作品。'
  if(body.message==='mt_bad_design'||body.message==='mt_bad_paint'||result.status===413)return '方案格式不支持或超过 5 MB，请简化图案再试。'
  if(body.code==='23514')return '请检查名称和简介，去掉换行或特殊控制字符。'
  if(body.message==='mt_bad_action')return '不能给自己的作品点赞。'
  return NETWORK
}

export function createAccountService({projectUrl, publishableKey}=config, deps={}){
  const enabled=/^https:\/\/[a-z0-9]{10,40}\.supabase\.co$/.test(projectUrl)&&/^sb_publishable_[\w-]{16,}$/.test(publishableKey)
  const listeners=new Set(), restoreListeners=new Set()
  let user=null, revision=0, loading=null, authRevision=0
  let restoring=enabled?'checking':'', retryTimer, retries=0, interactive=false
  function setRestoring(state){
    if(!state){clearTimeout(retryTimer);retryTimer=null;retries=0}
    if(restoring===state)return
    restoring=state
    for(const fn of restoreListeners){try{fn(state)}catch{/* Keep other views connected. */}}
  }
  // Boot may precede DHCP, VPN or DNS. Re-read the SDK session on each
  // attempt. Only the profile read is retried, never a password or a write.
  function waitForNetwork(){
    setRestoring('waiting')
    if(retryTimer!=null)return
    retryTimer=setTimeout(()=>{
      retryTimer=null
      resume()
    },Math.min(60000,2000*2**Math.min(retries++,5)))
    retryTimer.unref?.()
  }
  function resume(){
    if(!interactive&&restoring)refresh().catch(()=>{})
  }
  const publish=(next)=>{
    if(JSON.stringify(user)===JSON.stringify(next))return
    user=next?Object.freeze(next):null
    for(const fn of listeners){try{fn(user)}catch{/* Keep other views connected. */}}
  }
  const request=async(url,options={},timeout=16000)=>{
    if(!enabled)throw Error('账号功能暂未开放，可以继续本地创作。')
    const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),timeout)
    try{
      return await (deps.fetch||globalThis.fetch)(url,{...options,credentials:'omit',cache:'no-store',
        redirect:'error',referrerPolicy:'no-referrer',signal:ctrl.signal})
    }finally{clearTimeout(timer)}
  }
  const client=enabled?(deps.client||new AuthClient({
    url:projectUrl+'/auth/v1',headers:{apikey:publishableKey},
    storageKey:'maotao.account.v3.'+new URL(projectUrl).hostname.split('.')[0],
    detectSessionInUrl:false,persistSession:true,autoRefreshToken:true,
    fetch:(url,opts)=>request(url,opts)
  })):null
  async function post(path,body,session){
    let res,data
    try{
      const options={
        method:'POST',headers:{apikey:publishableKey,'Content-Type':'application/json',
          ...(session?{Authorization:'Bearer '+session.access_token}:{})},body:JSON.stringify(body)
      }
      // Retry a transient read once. Never repeat registration, publishing or user actions.
      const readOnly=/\/(mt_gallery|mt_work|mt_me|mt_curated_stats|mt_my_downloads|mt_my_skills|mt_locker_read)$/.test(path)
      try{res=await request(projectUrl+path,options,path.endsWith('mt_publish')?40000:15000)}
      catch(e){if(!readOnly||e.name==='AbortError')throw e}
      if(readOnly&&(!res||[502,503,504].includes(res.status))){
        res=await request(projectUrl+path,options)
      }
      data=await res.json()
    }catch{throw Error(NETWORK)}
    if(!res.ok)throw Object.assign(Error(issue(res,data||{})),{status:res.status})
    return data
  }
  async function rpc(name,params={},guest=false){
    if(!RPC.has(name)||!client)throw Error('账号服务暂不可用。')
    const stamp=authRevision
    const {data,error}=await client.getSession()
    if(error)throw Error(NETWORK)
    if(!data?.session&&!guest)throw Error(EXPIRED)
    if(authRevision!==stamp||(name.startsWith('mt_locker_')&&data?.session?.user?.id!==params.p_owner)){
      throw Error('账号已切换，请重试。')
    }
    const value=await post('/rest/v1/rpc/'+name,params,data?.session)
    if(authRevision!==stamp)throw Error('账号已切换，请重试。')
    return value
  }
  async function refresh(force=false){
    if(!client)return null
    if(loading&&!force)return loading
    const v=++revision
    const p=(async()=>{
      const {data,error}=await client.getSession()
      if(error)throw Error(error.status===400||error.status===401?EXPIRED:NETWORK)
      if(revision!==v)return null
      if(!data?.session){publish(null);setRestoring('');return null}
      const profilePath='/rest/v1/rpc/mt_me'
      let profile
      try{profile=await post(profilePath,{},data.session)}
      catch(e){
        // The clock may have changed over sleep, or the access token may
        // expire in flight. Ask the SDK to rotate it once before giving up.
        if(e.status!==401||revision!==v||!client.refreshSession)throw e
        const renewed=await client.refreshSession()
        if(revision!==v)return null
        if(renewed.error)throw Error([400,401,403].includes(renewed.error.status)?EXPIRED:NETWORK)
        if(!renewed.data?.session)throw Error(EXPIRED)
        profile=await post(profilePath,{},renewed.data.session)
      }
      if(!profile||!LOGIN.test(profile.handle))throw Error(EXPIRED)
      if(revision!==v)return null
      publish(profile)
      setRestoring('')
      return user
    })()
    loading=p
    try{return await p}
    catch(error){
      if(v===revision){
        if(error.message===EXPIRED){publish(null);setRestoring('')}
        else waitForNetwork()
      }
      throw error
    }finally{if(p===loading)loading=null}
  }
  client?.onAuthStateChange((event)=>{
    if(event==='SIGNED_OUT'){
      authRevision++;revision++;loading=null;publish(null);setRestoring('')
    }else if((event==='SIGNED_IN'||event==='TOKEN_REFRESHED'&&restoring)&&!interactive&&!loading){
      const stamp=authRevision
      setTimeout(()=>{if(!interactive&&authRevision===stamp)refresh().catch(()=>{})},0)
    }
  })
  if(client){
    const events=deps.events||globalThis.window
    const page=deps.page||globalThis.document
    for(const event of ['online','focus','pageshow'])events?.addEventListener(event,resume)
    page?.addEventListener('visibilitychange',()=>{if(!page.hidden)resume()})
  }
  const ready=refresh().catch(()=>null)
  async function signIn(name,password,register=false){
    if(!client)throw Error('账号服务暂不可用。')
    if(interactive)throw Error('正在验证，请稍候。')
    const handle=checkCredentials(name,password,register)
    interactive=true
    const v=++authRevision
    revision++;loading=null;setRestoring('')
    try{
      if(register)await post('/functions/v1/maotao-signup',{handle,password})
      if(v!==authRevision)throw Error('登录已取消。')
      const {data,error}=await client.signInWithPassword({email:identifier(handle),password})
      if(error||!data?.session){
        if(error?.status===429)throw Error('尝试次数较多，请稍后再登录。')
        if(register)throw Error('账号已创建，请用刚才的账号和密码登录。')
        throw Error(error?.status===400?'账号或密码不正确，请检查后重试。':NETWORK)
      }
      if(v!==authRevision)throw Error('登录已取消。')
      const profile=await refresh(true)
      if(profile?.handle!==handle)throw Error('未能载入账号资料，请重新登录。')
      return profile
    }finally{interactive=false}
  }
  async function updateProfile(nickname,avatar,bio){
    const name=nickname.trim()
    if(!name||[...name].length>20||[...bio].length>80||!Number.isInteger(avatar)||avatar<0||avatar>5)throw Error('请填写 1–20 个字的昵称，简介不超过 80 字。')
    const value=await rpc('mt_profile',{p_nickname:name,p_avatar:avatar,p_bio:bio.trim()})
    ++revision;publish(value)
    return value
  }
  async function changePassword(current,password){
    if(!user||!client)throw Error(EXPIRED)
    if(!current)throw Error('请填写当前密码。')
    if(password===current)throw Error('新密码需要与当前密码不同。')
    const handle=checkCredentials(user.handle,password,true)
    const stamp=authRevision
    // Reauthenticate before updating, even if the provider's recent-login grace period is active.
    const {data,error}=await client.signInWithPassword({email:identifier(handle),password:current})
    if(error||!data?.session)throw Error(error?.status===400?'当前密码不正确。':NETWORK)
    if(stamp!==authRevision||user?.handle!==handle)throw Error(EXPIRED)
    const update=await client.updateUser({current_password:current,password})
    if(update.error)throw Error(update.error.status===422?PASSWORD:'暂时无法修改密码，请稍后重试。')
  }
  async function logout(){
    ++authRevision;++revision;loading=null;setRestoring('')
    if(!client)return
    const {error}=await client.signOut({scope:'local'})
    if(error)throw Error('暂时无法退出，请检查网络后重试。')
    publish(null)
  }
  return Object.freeze({
    enabled,ready,getUser:()=>user,signIn,refresh,logout,updateProfile,changePassword,
    get restoring(){return restoring},
    onRestoreChange(fn){restoreListeners.add(fn);return ()=>restoreListeners.delete(fn)},
    // Partition private, on-device downloads by the signed-in session, also when offline.
    async deviceAccount(){
      if(!client)return null
      const {data,error}=await client.getSession()
      return error?null:data?.session?.user?.id||null
    },
    subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn)},
    gallery:({kind,mine=false,offset=0,search='',style='',layout=''})=>rpc('mt_gallery',{
      p_kind:kind,p_mine:mine,p_offset:offset,p_search:search,p_style:style,p_layout:layout
    },!mine),
    work:id=>rpc('mt_work',{p_id:id},true),
    post:(kind,name,data)=>rpc('mt_publish',{p_kind:kind,p_name:name,p_design:data}),
    visibility:(id,live)=>rpc('mt_visibility',{p_id:id,p_live:live}),
    remove:id=>rpc('mt_remove',{p_id:id}),
    activity:(id,action,on=true)=>rpc('mt_activity',{p_id:id,p_action:action,p_on:on}),
    curatedStats:kind=>rpc('mt_curated_stats',{p_kind:kind},true),
    curatedActivity:(kind,id,action,on=true)=>rpc('mt_curated_activity',{p_kind:kind,p_slug:id,p_action:action,p_on:on}),
    download:(kind,id,official)=>rpc('mt_download',{p_kind:kind,p_id:id,p_official:official}),
    downloads:(after=0)=>rpc('mt_my_downloads',{p_after:after}),
    downloadSkill:id=>rpc('mt_download_skill',{p_skill:id}),
    mySkills:()=>rpc('mt_my_skills'),
    lockerRead:(owner,device)=>rpc('mt_locker_read',{p_owner:owner,p_device:device}),
    lockerWrite:(owner,device,revision,receipt,value)=>rpc('mt_locker_write',{
      p_owner:owner,p_device:device,p_revision:revision,p_receipt:receipt,p_value:value
    })
  })
}
