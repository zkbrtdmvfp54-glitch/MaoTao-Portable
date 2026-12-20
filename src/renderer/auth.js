import { createAccountService } from './account-service.js?v=skills28'

const service=createAccountService()
const {getUser,ready}=service
const colors=['#b65a3a','#397363','#795ba4','#3c6799','#ae4867','#434044']
const swatches=['杏桃','松针','香芋','雾蓝','莓果','墨黑']
const initials=name=>[...name.trim()][0]||'桃'
const label=kind=>kind==='keyboard'?'键盘':'小猫'
const cat='<svg width="22" height="22" viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" stroke="none" d="M3 21 5 5Q6 2 13 9Q16 8 19 9Q27 2 27 6L29 20C29 32 3 32 3 21Z"/><g fill="#ffcd84" stroke="none"><ellipse cx="11" cy="18" rx="2" ry="3"/><ellipse cx="21" cy="18" rx="2" ry="3"/></g></svg>'
const site=new URL(import.meta.url).pathname.includes('/demo/')
// Tell the local pet to suspend key visuals while our own credential form has focus.
// No key, input value, account name or other user data is sent on this channel.
function protectLogin(dialog){
  if(site||!window.BroadcastChannel)return
  const channel=new BroadcastChannel('maotao.account.privacy.v1')
  let timer
  function sync(){
    const privateForm=dialog.open&&document.hasFocus()&&!!dialog.querySelector('input[type=password]')
    if(privateForm){
      channel.postMessage(true)
      if(!timer)timer=setInterval(sync,1200)
    }else if(timer){
      clearInterval(timer);timer=null;channel.postMessage(false)
    }
  }
  dialog.addEventListener('focusin',sync)
  dialog.addEventListener('close',sync)
  window.addEventListener('blur',sync)
  window.addEventListener('focus',sync)
  window.addEventListener('pagehide',()=>{clearInterval(timer);timer=null;channel.postMessage(false)})
}
const mounts=new Set()
let modal,view=0,callbacks={},busy=false,shownUser
const $=selector=>modal.querySelector(selector)
const deviceTools=document.getElementById('mt-device-tools')
function park(){
  if(deviceTools){deviceTools.hidden=true;document.body.append(deviceTools)}
}
function ensure(){
  if(modal)return
  modal=document.createElement('dialog')
  modal.className='mt-auth-dialog'
  modal.setAttribute('aria-labelledby','mt-auth-title')
  document.body.append(modal)
  protectLogin(modal)
  modal.addEventListener('cancel',event=>{if(busy)event.preventDefault()})
  modal.onclick=e=>{if(!busy&&e.target===modal&&outside(e,modal.getBoundingClientRect()))modal.close()}
  modal.onclose=()=>{
    if(modal.open)return
    view++
    park()
    modal.replaceChildren()
  }
}
function outside(e,r){return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom}
function action(target,text,fn,cls=''){
  const b=document.createElement('button')
  b.type='button';b.className=cls;b.textContent=text;b.onclick=fn
  target.append(b)
  return b
}
function status(message='',ok=false){
  const s=$('.mt-feedback')
  if(s){s.textContent=message;s.classList.toggle('mt-good',ok)}
}
function avatar(el,name,index){
  el.textContent=initials(name)
  el.style.backgroundColor=colors[index]||colors[0]
}
function frame(title,html,back){
  ensure()
  park()
  busy=false
  const stamp=++view
  shownUser=getUser()?.handle
  // Only static templates go here. Names, bios and artwork titles use textContent / value.
  modal.innerHTML=`<div class="mt-auth-sheet">
    <div class="mt-bar"><span class="mt-sign">${cat} MAOTAO ID</span><button type="button" class="mt-x" aria-label="关闭账户窗口">×</button></div>
    <h2 id="mt-auth-title"></h2>${html}<p class="mt-feedback" aria-live="polite" role="status"></p></div>`
  if(back){
    $('.mt-sign').remove()
    $('.mt-bar').prepend(action($('.mt-bar'),'‹  我的账户',back,'mt-link'))
  }
  $('#mt-auth-title').textContent=title
  $('.mt-x').onclick=()=>modal.close()
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
  const focus=$('[autofocus]')||$('.mt-x')
  focus.focus({preventScroll:true})
  return ()=>view===stamp&&modal.open
}
async function run(fn,hint='正在保存…'){
  if(busy)return
  const stamp=view
  const active=()=>stamp===view&&modal.open
  busy=true
  const fields=[...modal.querySelectorAll('button:enabled,input:enabled,select:enabled')]
  fields.forEach(el=>el.disabled=true)
  status(hint,true)
  try{await fn(active)}catch(e){if(active())status(e.message||'请稍后重试。')}
  finally{
    if(active()){
      fields.forEach(el=>el.disabled=false)
      busy=false
      if($('.mt-feedback')?.textContent===hint)status()
    }
  }
}
function passwordField(title,id,auto='new-password'){
  return `<label class="mt-field">${title}<input type="password" id="${id}" name="${id}" autocomplete="${auto}" required maxlength="128" placeholder="${auto==='new-password'?'至少 8 个字符':'请输入密码'}"></label>`
}
const accountLabel=()=>service.restoring==='waiting'?'待联网':service.restoring?'恢复中':'登录'
const accountHint=()=>service.restoring?'恢复联网后将自动加载账户，点击重试':'登录或注册毛桃账号'
function recoveryPrompt(options){
  const active=frame('恢复登录',`
    <p class="mt-blurb">正在连接毛桃。联网后会自动恢复上次登录，你可以先继续使用桌面小猫。</p>
    <button type="button" class="mt-primary">重新连接</button>
    <button type="button" class="mt-alt">使用其他账号</button>`)
  const finish=()=>{
    if(!active()||service.restoring)return
    stop()
    openModal(options)
  }
  const stop=service.onRestoreChange(finish)
  modal.addEventListener('close',stop,{once:true})
  $('.mt-primary').onclick=()=>run(async()=>{await service.refresh()},'正在连接…')
  $('.mt-alt').onclick=()=>{stop();openModal({...options,other:true})}
}
function openModal({reason='',onSuccess,register=false,handle='',other=false}={}){
  if(getUser())return onSuccess?onSuccess(getUser()):openAccount()
  if(!other&&!register&&service.restoring)return recoveryPrompt({reason,onSuccess,handle})
  const active=frame(register?'创建毛桃账号':'登录毛桃',`
    <p class="mt-blurb"></p>
    <form class="mt-form">
      <label class="mt-field">账号<input id="mt-handle" name="username" type="text" maxlength="24" autocomplete="username" autocapitalize="none" spellcheck="false" required placeholder="3–24 位字母、数字或下划线" autofocus></label>
      ${passwordField('密码','mt-password',register?'new-password':'current-password')}
      ${register?passwordField('确认密码','mt-repeat'):''}
      ${register?'<p class="mt-note">账号名注册后固定。暂不支持找回密码，请妥善保存账号和密码。</p>':''}
      <button type="submit" class="mt-primary">${register?'注册并登录':'登录'}</button>
    </form>
    <button type="button" class="mt-alt">${register?'已有账号？去登录':'没有账号？免费注册'}</button>`)
  $('.mt-blurb').textContent=reason||(register?'无需邮箱或手机，选一个自己的登录名。':'登录后可以发布作品，随时查看获赞和下载。')
  $('#mt-handle').value=handle
  $('.mt-alt').onclick=()=>openModal({reason,onSuccess,register:!register,handle:$('#mt-handle').value,other})
  $('.mt-form').onsubmit=event=>{
    event.preventDefault()
    run(async valid=>{
      const password=$('#mt-password').value
      if(register&&password!==$('#mt-repeat').value)throw Error('两次密码不一致，请重新输入。')
      const u=await service.signIn($('#mt-handle').value,password,register)
      if(!valid())return
      if(onSuccess){modal.close();onSuccess(u)}
      else if(register)editProfile(true)
      else openAccount()
    },register?'正在创建账号…':'正在登录…')
  }
  ready.then(()=>{if(active()&&!busy&&getUser()){if(onSuccess){modal.close();onSuccess(getUser())}else openAccount()}})
}
function requireAuth(reason,next){
  if(getUser()){next?.(getUser());return true}
  openModal({reason,onSuccess:next})
  return false
}
function renderProfile(u){
  avatar($('.mt-face'),u.nickname,u.avatar)
  $('.mt-nick').textContent=u.nickname
  $('.mt-id').textContent=u.publicId?'公开编号 '+u.publicId:'公开编号待同步'
  $('.mt-login').textContent='登录账号 @'+u.handle
  $('.mt-bio').textContent=u.bio||'还没写简介'
  for(const el of modal.querySelectorAll('[data-metric]'))el.textContent=Number(u[el.dataset.metric]||0).toLocaleString('zh-CN')
}
function openAccount(message=''){
  if(!getUser())return openModal()
  const active=frame('我的账户',`
    <div class="mt-owner"><span class="mt-face"></span><div><strong class="mt-nick"></strong><span class="mt-id"></span><span class="mt-id mt-login"></span></div><button id="mt-edit">编辑资料</button></div>
    <p class="mt-bio"></p>
    <div class="mt-totals">
      <span><b data-metric="pets"></b>小猫</span><span><b data-metric="keyboards"></b>键盘</span>
      <span><b data-metric="likes"></b>获赞</span><span><b data-metric="downloads"></b>下载</span>
    </div>
    <div class="mt-stack"><button class="mt-primary" id="mt-works">我的发布</button><div class="mt-two"></div></div>
    <div id="mt-device"></div>
    <div class="mt-bottom"><button class="mt-link" id="mt-password-edit">修改密码</button><button class="mt-link" id="mt-signout">退出登录</button></div>`)
  renderProfile(getUser())
  if(message)status(message,true)
  $('#mt-edit').onclick=()=>editProfile(false)
  $('#mt-works').onclick=()=>openWorks(callbacks.currentKind?.()||'pet')
  for(const kind of ['pet','keyboard']){
    action($('.mt-two'),(callbacks.publish?'发布':'创作')+label(kind),()=>{
      modal.close()
      if(callbacks.publish)callbacks.publish(kind)
      else if(callbacks.create)callbacks.create(kind)
      else if(site)location.href=new URL('./creator.html#'+kind,import.meta.url).href
    })
  }
  if(deviceTools){
    $('#mt-device').append(deviceTools);deviceTools.hidden=false
    callbacks.device?.()
  }
  $('#mt-password-edit').onclick=editPassword
  $('#mt-signout').onclick=()=>run(async valid=>{
    await service.logout()
    if(valid())modal.close()
  },'正在退出…')
  service.refresh(true).then(u=>{if(active()&&u)renderProfile(u)}).catch(e=>{if(active())status(e.message)})
}
function editProfile(first=false){
  const u=getUser()
  if(!u)return openModal()
  let index=u.avatar
  frame(first?'设置你的创作者资料':'编辑资料',`
    <p class="mt-blurb">两个广场共用一个公开编号，改昵称后编号不变。头像、昵称和编号会随作品展示，登录账号和简介仅自己可见。</p>
    <form class="mt-form">
      <div class="mt-palette" aria-label="头像颜色" role="group"></div>
      <label class="mt-field">昵称<input id="mt-nickname" required maxlength="20" autocomplete="nickname" autofocus placeholder="最多 20 个字"></label>
      <label class="mt-field">个人简介<input id="mt-bio" maxlength="80" autocomplete="off" placeholder="想记录些什么？"></label>
      <button type="submit" class="mt-primary">保存资料</button>
    </form>`,()=>openAccount())
  $('#mt-nickname').value=u.nickname
  $('#mt-bio').value=u.bio
  const draw=()=>[...$('.mt-palette').children].forEach((el,i)=>{
    avatar(el,$('#mt-nickname').value,i);el.setAttribute('aria-pressed',String(i===index))
  })
  swatches.forEach((name,i)=>{
    const el=action($('.mt-palette'),'',()=>{index=i;draw()})
    el.setAttribute('aria-label',name);el.title=name
  })
  draw()
  $('#mt-nickname').oninput=draw
  $('.mt-form').onsubmit=e=>{
    e.preventDefault()
    run(async valid=>{
      await service.updateProfile($('#mt-nickname').value,index,$('#mt-bio').value)
      if(valid())openAccount('资料已保存。')
    })
  }
}
function editPassword(){
  frame('修改密码',`<form class="mt-form">
    <input type="text" name="username" autocomplete="username" hidden>
    ${passwordField('当前密码','mt-old','current-password')}
    ${passwordField('新密码','mt-new')}
    ${passwordField('确认新密码','mt-repeat')}
    <button type="submit" class="mt-primary">保存新密码</button>
  </form>`,()=>openAccount())
  $('[name=username]').value=getUser().handle
  $('.mt-form').onsubmit=e=>{
    e.preventDefault()
    run(async valid=>{
      if($('#mt-repeat').value!==$('#mt-new').value)throw Error('两次新密码不一致。')
      await service.changePassword($('#mt-old').value,$('#mt-new').value)
      if(valid())openAccount('已修改密码，下次登录请用新密码。')
    })
  }
}

const changed=()=>{
  window.dispatchEvent(new CustomEvent('maotao:works'))
  service.refresh(true).catch(()=>{})
}
function openPublish({kind,name='',data,notice,onSuccess}){
  if(!['pet','keyboard'].includes(kind)||!data)return
  requireAuth('登录后可以发布到'+label(kind)+'广场。',u=>{
    frame('发布到'+label(kind)+'广场',`
      <div class="mt-owner"><span class="mt-face"></span><div><strong class="mt-nick"></strong><span class="mt-id"></span></div></div>
      <form class="mt-form">
        <label class="mt-field">作品名称<input id="mt-work-name" required maxlength="24" autofocus placeholder="给作品取个名字"></label>
        <p class="mt-note">只上传这${kind==='pet'?'只小猫的造型、配饰和手绘贴图':'把键盘的布局、配色、键帽和杯子设置'}。其他人可以预览、下载和改编。请确认你有权分享，勿包含个人信息。</p>
        <button type="submit" class="mt-primary">确认公开发布</button>
      </form>`)
    $('.mt-nick').textContent=u.nickname
    $('.mt-id').textContent=u.publicId?'公开编号 '+u.publicId:'发布后显示昵称和公开编号'
    avatar($('.mt-face'),u.nickname,u.avatar)
    if(notice)$('.mt-note').textContent=notice+' 其他人可以预览、下载和改编，请确认你有权分享。'
    $('#mt-work-name').value=name.slice(0,24)
    $('#mt-work-name').select()
    $('.mt-form').onsubmit=e=>{
      e.preventDefault()
      run(async valid=>{
        const title=$('#mt-work-name').value.trim()
        if(!title)throw Error('请先填写作品名称。')
        if(u.handle!==getUser()?.handle)throw Error('账号已切换，请重新发布。')
        const id=await service.post(kind,title,data)
        changed()
        if(!valid())return
        openWorks(kind,0,'已发布到'+label(kind)+'广场。')
        onSuccess?.(id)
      },'正在发布…')
    }
  })
}
function openWorks(kind='pet',offset=0,message=''){
  if(!getUser())return requireAuth('登录后查看自己发布的作品。',()=>openWorks(kind))
  const active=frame('我的发布',`
    <div class="mt-two mt-tabs"><button aria-pressed="${kind==='pet'}">小猫</button><button aria-pressed="${kind==='keyboard'}">键盘</button></div>
    <p class="mt-note">下载按账号去重，不包含自己的下载。下架会保留作品和统计。</p>
    <div class="mt-list" aria-live="polite"></div>
    <div class="mt-pager"></div>
    <div class="mt-stack"></div>`,()=>openAccount())
  $('.mt-tabs').children[0].onclick=()=>openWorks('pet')
  $('.mt-tabs').children[1].onclick=()=>openWorks('keyboard')
  const list=$('.mt-list'),pager=$('.mt-pager')
  list.textContent='正在读取作品…'
  const refresh=()=>openWorks(kind,offset)
  action(pager,'刷新',refresh,'mt-link')
  if(callbacks.publish)action($('.mt-stack'),'发布当前'+label(kind),()=>{modal.close();callbacks.publish(kind)},'mt-primary')
  else if(callbacks.create||site)action($('.mt-stack'),'去创作'+label(kind),()=>{
    modal.close()
    if(callbacks.create)callbacks.create(kind)
    else location.href=new URL('./creator.html#'+kind,import.meta.url).href
  },'mt-primary')
  service.gallery({kind,mine:true,offset}).then(rows=>{
    if(!active())return
    if(!rows.length&&offset>0)return openWorks(kind,Math.max(0,offset-12),message)
    list.textContent=rows.length?'':'还没有发布过'+label(kind)+'，创作完成后点「发布」即可。'
    for(const row of rows.slice(0,12)){
      const article=document.createElement('div')
      article.className='mt-work'
      article.innerHTML='<div class="mt-work-title"><strong></strong><span></span></div><div class="mt-counts"></div><div class="mt-row-actions"></div>'
      article.querySelector('strong').textContent=row.name
      const tag=article.querySelector('span')
      tag.textContent=row.live?'已发布':'已下架';tag.classList.toggle('mt-good',row.live)
      article.querySelector('.mt-counts').textContent=row.likes+' 获赞　'+row.downloads+' 下载'
      const tools=article.querySelector('.mt-row-actions')
      if(callbacks.load)action(tools,'载入创作台',()=>run(async valid=>{
        const work=await service.work(row.id)
        if(valid()){callbacks.load(work);modal.close()}
      },'正在载入作品…'))
      if(site&&row.live)action(tools,'在广场查看',()=>{
        location.href=new URL('../plaza.html?type='+kind+'#cloud-'+row.id,import.meta.url).href
        modal.close()
      })
      action(tools,row.live?'下架':'重新发布',()=>run(async valid=>{
        await service.visibility(row.id,!row.live);changed()
        if(valid())openWorks(kind,offset,row.live?'作品已下架。':'作品已重新发布。')
      }))
      if(!row.live)action(tools,'删除',()=>{
        tools.replaceChildren()
        action(tools,'取消',refresh)
        action(tools,'永久删除作品和统计',()=>run(async valid=>{
          await service.remove(row.id);changed()
          if(valid())openWorks(kind,offset,'作品已删除。')
        }),'mt-danger')
      },'mt-danger')
      list.append(article)
    }
    if(offset)action(pager,'上一页',()=>openWorks(kind,offset-12),'mt-link')
    if(rows.length>12)action(pager,'下一页',()=>openWorks(kind,offset+12),'mt-link')
    status(message,true)
  }).catch(error=>{if(active())list.textContent=error.message})
}
function renderButton(button,u){
  button.replaceChildren()
  button.classList.toggle('is-signed-in',!!u)
  button.title=u?'我的账户 · '+u.nickname:accountHint()
  button.setAttribute('aria-label',button.title)
  if(u){
    const picture=document.createElement('span')
    picture.className='mt-auth-avatar'
    avatar(picture,u.nickname,u.avatar)
    button.append(picture)
  }
  const title=document.createElement('span')
  title.className='mt-auth-name'
  title.textContent=u?.nickname||accountLabel()
  button.append(title)
}
function mount(slot){
  if(!slot||slot.querySelector('.mt-auth-btn'))return
  const button=action(slot,'',()=>openAccount(),'mt-auth-btn')
  if(!mounts.size)button.id='maotao-auth-trigger'
  mounts.add(button)
  renderButton(button,getUser())
  return button
}
service.onRestoreChange(()=>{
  for(const btn of mounts)renderButton(btn,getUser())
})
service.subscribe(u=>{
  for(const btn of mounts)renderButton(btn,u)
  if(modal?.open&&shownUser&&shownUser!==u?.handle)modal.close()
  else if(modal?.open&&u&&$('[data-metric]'))renderProfile(u)
})
export const MaoAuth=Object.freeze({
  getUser,ready,service,openModal,openAccount,openWorks,openPublish,requireAuth,mount,accountLabel,accountHint,
  logout:service.logout,onChange:service.subscribe,colors:Object.freeze(colors),
  configure(opts){callbacks={...callbacks,...opts}}
})
window.MaoAuth=MaoAuth
document.querySelectorAll('[data-auth-slot]').forEach(mount)
window.dispatchEvent(new Event('maotao:auth-ready'))
