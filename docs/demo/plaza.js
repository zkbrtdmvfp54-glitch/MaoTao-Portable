(() => {
  const D=window.MaoDesign, P=window.MaoPlaza, $=s=>document.querySelector(s);
  const kb=new URLSearchParams(location.search).get('type')==='keyboard';
  const type=kb?'keyboard':'pet', title=kb?'键盘广场':'小猫广场';
  const styles=kb?P.capStyles:P.catStyles;
  const catalog=P.items[type].map(preset=>({...preset,official:true,live:true,
    author:'毛桃官方',authorId:'MT-100000',avatar:0}));
  const coats={solidblack:'黑猫',black:'奶牛猫',orange:'橘猫',bluegrey:'英短蓝猫',white:'白猫',calico:'三花猫',siamese:'暹罗猫',ragdoll:'布偶猫',devon:'德文卷毛',silvertabby:'银虎斑',lihua:'狸花猫',goldenshaded:'金渐层',silvershaded:'银渐层',mainecoon:'缅因猫',maotao:'银色缅因（毛桃）',custom:'自定义'};
  const detail=$('#detail'), grid=$('#grid'), model=$('#model');
  const get=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
  const decode=raw=>D.decode(raw,Object.keys(coats));
  const style=d=>kb?d.shape:d.length==='short'?'short':d.length==='auto'?'auto':d.furStyle;
  const describe=d=>[kb?(d.layout==='65'?'65%':'104 键'):coats[d.coat],styles[style(d)]||({auto:'自然毛长',short:'短毛'})[style(d)]].join(' · ');
  const libraryKey='maotao.library.v1', savedKey='maotao.plaza.'+type;
  const clean=(data)=>P.merge(D.defaults(),data,type,Object.keys(coats));
  const fail=msg=>{(detail.open?$('#hint'):$('#note')).textContent=msg};
  const baseURL=()=>{const u=new URL(location.href);u.hash='';return u};
  let scope='curated', current, openRevision=0, revision=0, api, loading;
  const saved=get(savedKey,[]);
  function fingerprint(str){
    let hash=0;
    for(let i=0;i<str.length;i++)hash=Math.imul(hash,31)+str.charCodeAt(i)|0;
    return hash.toString(36);
  }
  const favorites=new Map();
  for(const item of Array.isArray(saved)?saved:[]){
    const preset=catalog.find(c=>c.id===item?.id);
    if(preset)favorites.set(item.id,preset);
    else if(item?.cloud&&typeof item.id==='string')favorites.set(item.id,{id:item.id,cloud:true,name:String(item.name)});
    else if(item?.data && typeof item.id==='string') favorites.set(item.id,{id:item.id,name:String(item.name),data:clean(item.data)});
  }
  const creator=new URL('./demo/creator.html',location.href);
  if(kb)creator.hash='keyboard';
  $('#new').href=creator.href;
  document.body.classList.toggle('keyboard',kb);
  $('h1').textContent=title;
  document.title=title+' · 毛桃桌宠';
  $('[data-type='+type+']').setAttribute('aria-current','page');
  $('#layout').hidden=!kb;
  $('#filter').add(new Option(kb?'全部键帽':'全部毛发',''));
  for(const [v,name] of Object.entries(kb?styles:{...styles,short:'短毛',auto:'自然毛长'}))$('#filter').add(new Option(name,v));
  $('#light').onclick=()=>{
    const root=document.documentElement;
    root.dataset.light=root.dataset.light==='night'?'day':'night';
    try{localStorage.setItem('maotao-web-light',root.dataset.light)}catch{}
  };
  function mine(){
    const all=get(libraryKey,[]), draft=get('maotao.draft.v1',null);
    const entries=Array.isArray(all)?[...all]:[];
    if(draft)entries.unshift({name:'当前草稿',design:draft});
    const seen=new Set(), result=[];
    for(const item of entries){
      try{
        const raw=decode(item.design);
        if(!kb&&(raw.species!=='cat'||raw.boardOnly))continue;
        const data=clean(raw), str=JSON.stringify(data);
        if(seen.has(str))continue;
        seen.add(str);
        const hash=fingerprint(str);
        result.push({id:'local-'+hash,name:item.name==='当前草稿'?item.name:String(item.name).split(' · ')[kb?1:0]||item.name,data});
      }catch{}
    }
    return result;
  }
  // Legacy compact share links contain the selected design part only.
  function unpack(record,id){
    if(!record || record.type!==type || !record.data || typeof record.name!=='string' ||
      !record.name.trim() || record.name.length>24 || D.hasPaint(record.data) ||
      (!kb && record.data.species!=='cat') || (kb && !record.data.shape))throw Error('无效作品');
    return {name:record.name,id,data:clean(record.data)};
  }
  const cloudID=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/
  const cloudItem=work=>{
    if(!work||work.kind!==type||!cloudID.test(work.id))throw Error('这件作品不在当前广场。')
    return {...work,cloud:true,official:false,data:clean(work.data)}
  }
  const auth=()=>window.MaoAuth
  const account=async()=>{
    if(!auth())throw Error('暂时无法加载账号服务，请刷新页面。')
    await auth().ready
    return auth().service
  }
  async function fetchWork(id){return cloudItem(await (await account()).work(id))}
  function pin(item,btn){
    const on=favorites.has(item.id)
    btn.setAttribute('aria-pressed',String(on))
    btn.title=(on?'取消本机收藏':'收藏到本机')+' · '+item.name
    btn.setAttribute('aria-label',btn.title)
  }
  function favorite(item,btn){
    const prev=favorites.get(item.id)
    if(prev)favorites.delete(item.id)
    else favorites.set(item.id,item.cloud?{id:item.id,name:item.name,cloud:true}:item)
    try{localStorage.setItem(savedKey,JSON.stringify([...favorites.values()].map(x=>x.bg?{id:x.id}:x)))}
    catch{
      if(prev)favorites.set(item.id,prev);else favorites.delete(item.id)
      fail('本机空间不足，未更改收藏。');return
    }
    if(scope==='saved')render();else pin(item,btn)
  }
  function empty(text,label,fn){
    $('#empty').hidden=false
    $('#empty p').textContent=text
    $('#empty button').textContent=label
    $('#empty button').onclick=fn
  }
  let mineTab='local',offset=0,searchTimer
  function change(next,view){
    clearTimeout(searchTimer)
    scope=next;offset=0
    if(scope==='mine')mineTab=view||(auth()?.getUser()?'published':'local')
    $('#query').value=$('#layout').value=$('#filter').value=''
    render()
  }
  const count=value=>Number.isSafeInteger(value)&&value>=0?String(value):'—'
  const publicWork=item=>item.cloud||item.official
  function engagement(el,item){
    el.hidden=!publicWork(item)
    if(el.hidden)return
    const author=el.querySelector('.author')
    const initial=document.createElement('i'),name=document.createElement('span'),id=document.createElement('span')
    const nickname=item.author||'毛桃创作者'
    initial.textContent=[...nickname][0]
    initial.setAttribute('aria-hidden','true')
    initial.style.backgroundColor=auth()?.colors?.[item.avatar]||'#b65a3a'
    name.className='author-name'
    name.textContent=nickname
    id.className='public-id'
    id.textContent=/^MT-\d{6,}$/.test(item.authorId)?item.authorId:'编号待同步'
    author.title='上传者 '+nickname+' · '+id.textContent
    author.replaceChildren(initial,name,id)
    const likes=count(item.likes),downloads=count(item.downloads)
    const heart=el.querySelector('.like')
    heart.setAttribute('aria-pressed',String(!!item.liked))
    heart.title=likes==='—'?'点赞量暂未同步':item.mine?'自己的作品':!item.live?'作品已下架':item.liked?'取消点赞':'点赞'
    heart.setAttribute('aria-label',heart.title+(likes==='—'?'':' · '+likes+' 赞'))
    heart.querySelector('span').textContent=likes
    heart.disabled=likes==='—'||item.mine||!item.live||pendingLikes.has(item.id)
    const total=el.querySelector('.downloads')
    total.querySelector('span').textContent=downloads
    total.title=downloads==='—'?'下载量暂未同步':'下载量 · 按登录账号去重'+(item.cloud?'，不含作者':'')
    total.setAttribute('aria-label',downloads==='—'?total.title:downloads+' 次下载')
    heart.onclick=()=>{
      const on=!item.liked
      auth().requireAuth('登录后给喜欢的作品点赞。',()=>like(item,on))
    }
  }
  const pendingLikes=new Set()
  const visible=new Map()
  function repaint(item,stats={}){
    Object.assign(item,stats)
    const found=visible.get(item.id)
    if(found){
      Object.assign(found.item,stats)
      engagement(found.el,found.item)
    }
    if(current?.id===item.id&&detail.open){
      Object.assign(current,stats)
      engagement($('#detail .engagement'),current)
    }
  }
  // Curated designs remain browsable offline. Discard stale reads after a user switch or interaction.
  let curatedRequest
  async function refreshCurated(){
    const changed=curatedRequest=new Set()
    try{
      const service=await account()
      if(changed!==curatedRequest)return
      const rows=await service.curatedStats(type)
      if(changed!==curatedRequest)return
      const byId=new Map(rows.map(row=>[row.id,row]))
      for(const item of catalog){
        const row=byId.get(item.id)
        if(row&&!changed.has(item.id))repaint(item,{likes:row.likes,downloads:row.downloads,liked:row.liked})
      }
    }catch{/* Keep local previews available without inventing counts. */}
    finally{if(changed===curatedRequest)curatedRequest=null}
  }
  async function record(item,action,on=true){
    const service=auth().service
    const stats=action==='download'?await service.download(type,item.id,!!item.official):
      item.official?await service.curatedActivity(type,item.id,action,on):await service.activity(item.id,action,on)
    if(item.official)curatedRequest?.add(item.id)
    // A simultaneous like and download can return out of order.
    repaint(item,action==='like'?{likes:stats.likes,liked:stats.liked}:{downloads:stats.downloads})
  }
  async function like(item,on){
    if(pendingLikes.has(item.id)||item.mine||!item.live)return
    pendingLikes.add(item.id)
    repaint(item)
    try{
      await record(item,'like',on)
    }catch(e){fail(e.message)}
    finally{pendingLikes.delete(item.id);repaint(item)}
  }
  async function render(){
    const token=++revision
    visible.clear();grid.replaceChildren();$('#empty').hidden=true
    const isMine=scope==='mine',published=isMine&&mineTab==='published',cloud=scope==='community'||published
    $('#pages').hidden=true
    $('#mine-tools').hidden=!isMine
    $('#manage').hidden=!published||!auth()?.getUser()
    $('#import-design').hidden=published
    for(const btn of document.querySelectorAll('[data-scope]'))btn.setAttribute('aria-pressed',String(btn.dataset.scope===scope))
    for(const btn of document.querySelectorAll('[data-view]'))btn.setAttribute('aria-pressed',String(btn.dataset.view===mineTab))
    $('#note').textContent=isMine&&!published?'选择本机草稿，或导入毛桃导出的 JSON。先预览，确认后再发布。':scope==='saved'?'收藏记录保存在本机。':''
    const q=$('#query').value.toLowerCase().trim(), f=$('#filter').value,l=$('#layout').value
    let list
    if(cloud){
      $('#note').textContent='正在读取作品…'
      try{
        const service=await account()
        if(token!==revision)return
        if(published&&!service.getUser()){
          $('#note').textContent=''
          empty('登录后就能管理发布的作品，查看获赞和下载。','登录毛桃',()=>auth().openModal())
          return
        }
        const rows=await service.gallery({kind:type,offset,mine:published,search:q,style:f,layout:l})
        if(token!==revision)return
        if(offset&&!rows.length){offset-=12;return render()}
        list=rows.slice(0,12).map(cloudItem)
        $('#note').textContent=published?'下载量按账号去重，不含作者本人。下架的作品仅自己可见。':''
        $('#pages').hidden=!offset&&rows.length<=12
        $('#prev').disabled=offset===0
        $('#next').disabled=rows.length<=12
        $('#pages span').textContent='第 '+(offset/12+1)+' 页'
      }catch(e){
        if(token===revision){$('#note').textContent='';empty(e.message,'重新加载',render)}
        return
      }
    }else{
      let source=isMine?mine():scope==='saved'?[...favorites.values()].reverse():catalog
      if(scope==='saved'){
        let skipped=false
        source=await Promise.all(source.map(async item=>{
          if(!item.cloud)return item
          try{return await fetchWork(item.id)}catch{skipped=true;return null}
        }))
        if(token!==revision)return
        source=source.filter(Boolean)
        if(skipped)$('#note').textContent='部分收藏已下架或暂时无法访问。'
      }
      list=source.filter(({data:d,name,author,authorId})=>(!f||style(d)===f)&&(!l||l===d.layout)&&
        (name+' '+describe(d)+' '+(author||'')+' '+(authorId||'')).toLowerCase().includes(q))
    }
    if(!list.length){
      if(q||f||l)empty('没找到匹配的作品。','清除筛选',()=>change(scope,mineTab))
      else if(isMine)empty(published?'还没有发布过作品。':'这里还没有草稿，去创作台试试吧。',published?'从草稿发布':'去创作',()=>published?change('mine','local'):location.assign(creator.href))
      else if(scope==='community')empty('还没有公开作品，来发布第一件吧。','发布作品',()=>$('#submit').click())
      else empty('点击书签图标，收藏喜欢的款式。','浏览精选',()=>change('curated'))
      return
    }
    const queue=[]
    list.forEach((item,i)=>{
      const card=$('#tile').content.firstElementChild.cloneNode(true)
      if(i===0&&scope==='curated'&&!q&&!f&&!l)card.classList.add('lead')
      if(kb&&item.data.layout==='104')card.classList.add('full')
      const image=card.querySelector('img'),btn=card.querySelector('.favorite')
      card.style.setProperty('--bg',item.bg||catalog[(i+1)%catalog.length].bg)
      if(item.bg)image.src='./assets/plaza/'+item.id+'.webp'
      else{
        const waiting=document.createElement('span')
        waiting.className='waiting';waiting.textContent='生成预览中…'
        card.querySelector('.art').append(waiting)
        image.hidden=true;queue.push({image,item,waiting})
      }
      if(publicWork(item)){
        if(!item.live){
          const state=document.createElement('span')
          state.className='state';state.textContent='已下架';card.querySelector('.art').append(state)
        }
        const el=card.querySelector('.engagement')
        visible.set(item.id,{item,el});engagement(el,item)
      }
      if(i<4)image.loading='eager'
      card.querySelector('b').textContent=card.querySelector('strong').textContent=item.name
      card.querySelector('small').textContent=describe(item.data)
      card.querySelector('.open').onclick=()=>openWork(item)
      pin(item,btn);btn.onclick=()=>favorite(item,btn)
      grid.append(card)
    })
    if(queue.length)thumbnails(queue,token)
  }
  for(const btn of document.querySelectorAll('[data-scope]'))btn.onclick=()=>change(btn.dataset.scope)
  for(const btn of document.querySelectorAll('[data-view]'))btn.onclick=()=>change('mine',btn.dataset.view)
  $('#manage').onclick=()=>auth()?.openWorks(type)
  $('#prev').onclick=()=>{offset=Math.max(0,offset-12);render()}
  $('#next').onclick=()=>{offset+=12;render()}
  $('#query').oninput=()=>{
    clearTimeout(searchTimer);offset=0
    searchTimer=setTimeout(render,200)
  }
  $('#layout').onchange=$('#filter').onchange=()=>{offset=0;render()}
  function script(src){
    return new Promise((resolve,reject)=>{
      const el=document.createElement('script');
      el.src='./demo/'+src+'.js?v=cat-2.3.1-3a1db94be5';el.onload=resolve;el.onerror=reject;document.head.append(el);
    });
  }
  async function renderer(){
    if(!loading)loading=(async()=>{
      if(!window.THREE)await script('three.min');
      if(!window.createCat)await script('7paws');
      api=createCat(model,{showKeyboard:kb,showMug:false,showMouse:false,idleFpsThrottle:false});
      api.setOptions({showKeyboard:kb,showMouse:false,showMug:false,showKeyLabels:false,sleepMinutes:0});
    })().catch(e=>{loading=null;throw e});
    return loading;
  }
  function show(item){
    api.setPreviewPaused(false);
    Object.assign(api.design.view,{mode:type,yaw:kb?-.31:-.24,pitch:kb?.81:.26,zoom:kb?(item.data.layout==='104'?.95:1.05):1.21,spin:false});
    api.design.apply(api,item.data,true);
  }
  const frame=()=>new Promise(r=>requestAnimationFrame(r));
  async function thumbnails(queue,token){
    if(detail.open)return
    const holder=document.createElement('div')
    holder.className='offstage';document.body.append(holder);holder.append(model)
    const stale=()=>revision!==token||detail.open
    try{
      await renderer()
      for(const {image,item,waiting} of queue){
        if(stale())return
        try{
          const full=item.cloud&&item.painted?await fetchWork(item.id):item
          if(stale())return
          show(full)
          if(D.hasPaint(full.data)){
            await Promise.all(Object.values(D.paintFields).map(async field=>{
              if(!full.data[field])return
              const img=new Image();img.src=full.data[field];await img.decode()
            }))
          }
          await frame();await frame()
          if(stale())return
          image.src=api.captureSnapshot();image.hidden=false;waiting.remove()
        }catch{waiting.textContent='点击重新预览'}
      }
    }catch{for(const {waiting} of queue)waiting.textContent='点击查看方案'}
    finally{
      if(holder.contains(model)){$('.scene').append(model);api?.setPreviewPaused(true)}
      holder.remove()
    }
  }
  function readyDetail(loaded){
    for(const id of ['apply','export','share','remix','send'])$('#'+id).disabled=!loaded
    $('#sync-download').hidden=true
    const sync=loaded&&publicWork(current)&&current.live&&(current.cloud||auth()?.getUser())
    $('#export').textContent=sync?'下载并同步':'下载方案'
    $('#export').title=sync?'保存 JSON 文件，并同步到同账号桌面端的'+destination:'保存 JSON 文件'
  }
  async function openWork(item){
    const ticket=++openRevision
    current=null
    readyDetail(false)
    $('.scene').append(model)
    $('.scene').style.setProperty('--bg',item.bg||'#e4ddce')
    $('#poster').hidden=!item.bg;model.style.opacity='0'
    if(item.bg)$('#poster').src='./assets/plaza/'+item.id+'.webp'
    $('#detail h2').textContent=item.name||'读取作品中…'
    $('#description').textContent=''
    $('#detail .engagement').hidden=true
    $('#hint').textContent='正在加载 3D 预览…'
    $('#spin').setAttribute('aria-pressed','false')
    $('#spin').disabled=$('#strike').disabled=true
    $('#strike').hidden=!kb
    $('#send').hidden=!item.id.startsWith('local-')
    if(!detail.open)detail.showModal()
    if(item.cloud){
      try{item=await fetchWork(item.id)}
      catch(e){
        if(ticket===openRevision&&detail.open){$('#detail h2').textContent='暂时无法查看';fail(e.message)}
        return
      }
    }
    if(!detail.open||ticket!==openRevision)return
    current=item
    if(item.cloud){
      const {author,authorId,avatar,likes,downloads,liked,mine,live}=item
      repaint(item,{author,authorId,avatar,likes,downloads,liked,mine,live})
    }
    $('#detail h2').textContent=item.name
    $('#description').textContent=describe(item.data)+(item.cloud&&!item.live?' · 已下架':'')
    if(!item.cloud)engagement($('#detail .engagement'),item)
    $('#share').hidden=item.cloud&&!item.live
    readyDetail(true)
    try{
      await renderer()
      if(!detail.open||current!==item)return
      show(item);await frame();await frame()
      if(!detail.open||current!==item)return
      $('#poster').hidden=true;model.style.opacity='1'
      $('#spin').disabled=$('#strike').disabled=false
      if($('#hint').textContent==='正在加载 3D 预览…')$('#hint').textContent=kb?'拖动旋转，按键盘试敲。':'拖动旋转，滚轮缩放。'
    }catch{if(current===item)fail('无法启动 3D，可继续下载或套用方案。')}
  }
  let drag;
  function spin(value){api.design.view.spin=value;$('#spin').setAttribute('aria-pressed',String(value))}
  $('#spin').onclick=()=>spin(!api.design.view.spin);
  model.onpointerdown=e=>{
    if(!api||!current)return;
    spin(false);model.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,...api.design.view};
  };
  model.onpointermove=e=>{
    if(!drag)return;
    api.design.view.yaw=drag.yaw+(drag.x-e.clientX)*.01;
    api.design.view.pitch=Math.min(1.56,Math.max(-.25,drag.pitch+(e.clientY-drag.y)*.008));
  };
  model.onlostpointercapture=()=>drag=null;
  model.onwheel=e=>{
    if(!api)return;
    e.preventDefault();
    api.design.view.zoom=Math.max(.6,Math.min(2,api.design.view.zoom-Math.sign(e.deltaY)*.08));
  };
  const held=new Set();
  const sync=()=>api?.setInput(held,new Set());
  document.addEventListener('keydown',e=>{
    if(!kb||!detail.open||$('dialog.mt-auth-dialog[open]')||e.ctrlKey||e.altKey||e.metaKey||e.repeat||!/^(Key[A-Z]|Digit\d|Space|Arrow\w+)$/.test(e.code))return;
    held.add(e.code);sync();
  });
  document.addEventListener('keyup',e=>{if(held.delete(e.code))sync()});
  window.addEventListener('blur',()=>{if(held.size){held.clear();sync()}});
  $('#strike').onclick=()=>{
    for(const [i,code] of ['KeyA','KeyS','KeyD','Space'].entries())setTimeout(()=>{
      if(!detail.open)return;
      held.add(code);sync();setTimeout(()=>{held.delete(code);sync()},110);
    },i*125);
  };
  for(const dialog of [detail]){
    dialog.querySelector('.close').onclick=()=>dialog.close();
    dialog.onclick=e=>{if(e.target!==dialog)return;
      const r=dialog.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()};
  }
  detail.onclose=()=>{
    openRevision++;current=null;drag=null;held.clear();sync();api?.setPreviewPaused(true);
    if(location.hash)history.replaceState(null,'',baseURL());
    if(grid.querySelector('img[hidden]'))render();
  };
  $('#apply').onclick=()=>{
    try{
      const previous=get(D.key,null);
      const design=type==='keyboard'
        ? D.withKeyboard(previous,current.data,Object.keys(coats))
        : P.merge(previous?.data||D.defaults(),current.data,type,Object.keys(coats));
      localStorage.setItem(D.key,JSON.stringify(D.encode(design)));
      location.href='./index.html#preview';
    }catch{fail('无法保存方案，请检查本地存储空间。')}
  };
  $('#remix').onclick=()=>{
    try{
      sessionStorage.setItem('maotao.remix',JSON.stringify({type,data:P.part(current.data,type)}));
      const url=new URL(creator);url.searchParams.set('from','plaza');location.href=url;
    }catch{fail('无法转入创作台，请下载方案后导入。')}
  };
  const destination=kb?'键盘工坊 → 官网键盘':'自由捏猫 → 官网皮肤'
  async function syncDownload(item){
    if(!item||item!==current||!detail.open||!publicWork(item)||!item.live)return
    $('#sync-download').hidden=true
    $('#export').disabled=true
    fail('正在同步到毛桃账号…')
    try{
      await record(item,'download')
      if(current===item)fail('已保存到账号。在新版桌面端登录同一账号，打开「'+destination+'」即可查看。')
    }catch{
      if(current===item){
        fail('已发起文件下载，账号同步暂未完成。')
        $('#sync-download').textContent='重试同步'
        $('#sync-download').hidden=false
      }
    }finally{if(current===item)$('#export').disabled=false}
  }
  $('#sync-download').onclick=()=>{
    const item=current
    auth()?.requireAuth('登录后可同步到同账号的桌面端。',()=>syncDownload(item))
  }
  async function download(item) {
    if(!item||current!==item||!detail.open)return
    const a=document.createElement('a')
    const data=clean(item.data)
    data.boardOnly=kb
    a.href=URL.createObjectURL(new Blob([JSON.stringify(D.encode(data))],{type:'application/json'}))
    a.download='毛桃-'+item.name.replace(/[\\/:*?"<>|\u0000-\u001f]/g,'_')+'.json'
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
    if(!publicWork(item)||!item.live)return
    if(item.official&&!auth()?.getUser()){
      fail('已发起文件下载。登录后可同步到同账号的桌面端。')
      $('#sync-download').textContent='登录并同步到桌宠'
      $('#sync-download').hidden=!auth()
      return
    }
    await syncDownload(item)
  }
  $('#export').onclick=()=>{
    const item=current
    if(item.cloud)auth().requireAuth('登录后可下载并同步到桌面端，同一账号只计一次。',()=>download(item))
    else download(item)
  }
  $('#share').onclick=async()=>{
    const u=baseURL()
    if(current.cloud)u.hash='cloud-'+current.id
    else if(current.bg)u.hash=current.id
    else{
      if(D.hasPaint(current.data)){fail('手绘草稿请先发布，或下载方案文件分享。');return}
      u.hash='work='+encodeURIComponent(JSON.stringify({type,name:current.name,data:P.part(current.data,type)}))
    }
    if(u.href.length>6000){fail('请下载方案文件分享。');return}
    try{await navigator.clipboard.writeText(u.href);fail('已复制作品链接。')}
    catch{window.prompt('复制作品链接',u.href)}
  }
  $('#send').onclick=()=>{
    if(!current?.id.startsWith('local-'))return
    if(!auth())return fail('暂时无法加载账号服务，请刷新页面。')
    const item=current
    detail.close()
    auth().openPublish({kind:type,name:item.imported||item.name==='当前草稿'?'':item.name,data:P.part(item.data,type),
      onSuccess:()=>change('mine','published')})
  }
  // Preview only the selected category. Never upload the source file, its name or the other design.
  function importedPart(record){
    let data, layers
    if(record?.format==='maotao-custom-cat'&&record.version===1){
      if(kb)throw Error('这是一只小猫，请在小猫广场导入。')
      const source=record.customCat
      if(!/^#[0-9a-f]{6}$/i.test(source?.fur))throw Error('小猫配置不完整，请重新导出。')
      data=D.fromStudio(source)
      layers=Object.fromEntries(Object.entries(D.paintFields).map(([slot,key])=>[key,source.paintLayers?.[slot]]))
    }else{
      const source=record?.data
      if(record?.format!=='maotao/1'||!source)throw Error('请选择毛桃创作台导出的 JSON 方案。')
      if(kb){
        if(!['65','104'].includes(source.layout)||!Object.prototype.hasOwnProperty.call(P.capStyles,source.shape))throw Error('这份方案没有可导入的键盘。')
      }else{
        if(source.boardOnly)throw Error('这是键盘方案，请在键盘广场导入。')
        if(source.species!=='cat'||!Object.prototype.hasOwnProperty.call(coats,source.coat))throw Error('这份方案没有可导入的小猫。')
      }
      data=decode(record)
      layers=source
    }
    if(!kb&&Object.values(D.paintFields).some(key=>layers[key]&&layers[key]!==data[key]))
      throw Error('手绘图层损坏或尺寸过大，请检查原方案。')
    return clean(data)
  }
  $('#import-design').onclick=()=>$('#design-file').click()
  $('#design-file').onchange=async e=>{
    const file=e.target.files[0]
    e.target.value=''
    if(!file)return
    const ticket=revision
    if(file.size>12*1024*1024)return fail('请选择 12 MB 以内的方案。')
    try{
      const record=JSON.parse((await file.text()).replace(/^\uFEFF/,''))
      if(ticket!==revision)return
      const data=importedPart(record)
      openWork({id:'local-import-'+fingerprint(JSON.stringify(data)),name:kb?'导入的键盘':'导入的小猫',data,imported:true})
    }catch(error){
      if(ticket===revision)fail(error instanceof SyntaxError?'文件格式不正确，请选择毛桃导出的 JSON。':error.message)
    }
  }
  $('#submit').onclick=()=>{
    if(!auth())return fail('暂时无法加载账号服务，请刷新页面。')
    auth().requireAuth('登录后可以发布自己的'+(kb?'键盘':'小猫')+'。',()=>{
      change('mine','local')
    })
  }
  function shared(){
    if(!location.hash)return
    try{
      const id=location.hash.slice(1)
      if(id==='publish'){
        history.replaceState(null,'',baseURL())
        change('mine','local')
        return
      }
      if(id.length>6000)throw Error()
      if(id.startsWith('cloud-')&&cloudID.test(id.slice(6))){
        openWork({id:id.slice(6),cloud:true})
        return
      }
      const work=id.startsWith('work=')?unpack(JSON.parse(decodeURIComponent(id.slice(5))),'shared-'+fingerprint(id)):catalog.find(c=>c.id===id)
      if(!work)throw Error()
      openWork(work)
    }catch{fail('这个分享链接无法读取，可以继续浏览广场。')}
  }
  let started=false
  function start(){
    if(started)return
    started=true
    auth()?.configure({
      currentKind:()=>type,
      publish(kind){
        if(kind===type)change('mine','local')
        else location.href=$('[data-type='+kind+']').href+'#publish'
      }
    })
    let handle=auth()?.getUser()?.handle
    let profile=auth()?.getUser()
    auth()?.onChange(user=>{
      const next=user?.handle
      const switched=next!==handle
      if(!switched&&user?.nickname===profile?.nickname&&user?.avatar===profile?.avatar&&user?.publicId===profile?.publicId)return
      const wasSignedIn=switched&&!!handle
      handle=next
      profile=user
      if(switched){
        for(const item of catalog)repaint(item,{liked:false})
        refreshCurated()
        if(current&&detail.open)readyDetail(true)
      }
      if(current?.cloud&&detail.open){
        if(wasSignedIn)detail.close()
        else{
          const shown=current
          fetchWork(shown.id).then(latest=>{
            if(current!==shown)return
            Object.assign(shown,latest)
            engagement($('#detail .engagement'),shown)
          }).catch(e=>fail(e.message))
        }
      }
      if(scope!=='curated')render()
    })
    window.addEventListener('maotao:works',()=>{if(scope!=='curated')render()})
    window.addEventListener('hashchange',shared)
    render();shared();refreshCurated()
    window.addEventListener('online',refreshCurated)
  }
  if(auth())start()
  else{
    window.addEventListener('maotao:auth-ready',start,{once:true})
    document.addEventListener('DOMContentLoaded',start,{once:true})
  }
})();
