(() => {
  const D=window.MaoDesign, P=window.MaoPlaza, $=s=>document.querySelector(s);
  const kb=new URLSearchParams(location.search).get('type')==='keyboard';
  const type=kb?'keyboard':'pet', title=kb?'键盘广场':'小猫广场';
  const styles=kb?P.capStyles:P.catStyles, catalog=P.items[type];
  const coats={solidblack:'液态黑猫',black:'黑猫',orange:'橘猫',bluegrey:'英短蓝猫',white:'白猫',calico:'三花猫',siamese:'暹罗猫',ragdoll:'布偶猫',devon:'德文猫',silvertabby:'银虎斑',lihua:'狸花猫',goldenshaded:'金渐层',silvershaded:'银渐层',mainecoon:'缅因猫',maotao:'毛桃',custom:'自定义'};
  const repo='zkbrtdmvfp54-glitch/MaoTao-Portable';
  const detail=$('#detail'), entry=$('#entry'), grid=$('#grid'), model=$('#model');
  const get=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
  const decode=raw=>D.decode(raw,Object.keys(coats));
  const style=d=>kb?d.shape:d.length==='short'?'short':d.length==='auto'?'auto':d.furStyle;
  const describe=d=>[kb?(d.layout==='65'?'65%':'104 键'):coats[d.coat],styles[style(d)]||({auto:'自然毛长',short:'短毛'})[style(d)]].join(' · ');
  const libraryKey='maotao.library.v1', savedKey='maotao.plaza.'+type;
  const clean=(data)=>P.merge(D.defaults(),data,type,Object.keys(coats));
  const fail=msg=>{(detail.open?$('#hint'):$('#note')).textContent=msg};
  const baseURL=()=>{const u=new URL(location.href);u.hash='';return u};
  let scope='curated', current, community, revision=0, api, loading;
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
        if(!kb&&raw.species!=='cat')continue;
        const data=clean(raw), str=JSON.stringify(data);
        if(seen.has(str))continue;
        seen.add(str);
        const hash=fingerprint(str);
        result.push({id:'local-'+hash,name:item.name==='当前草稿'?item.name:String(item.name).split(' · ')[kb?1:0]||item.name,data});
      }catch{}
    }
    return result;
  }
  // Community records contain only the reviewed component, never HTML or image URLs.
  function unpack(record,id){
    if(!record || record.type!==type || !record.data || typeof record.name!=='string' ||
      !record.name.trim() || record.name.length>24 || D.hasPaint(record.data) ||
      (!kb && record.data.species!=='cat') || (kb && !record.data.shape))throw Error('无效作品');
    return {name:record.name,id,data:clean(record.data)};
  }
  async function loadCommunity(){
    if(community)return;
    const res=await fetch('https://api.github.com/repos/'+repo+'/issues?state=all&labels=maotao-gallery&per_page=100',{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(6500)});
    if(!res.ok)throw Error();
    const list=await res.json();
    community=[];
    for(const issue of list){
      if(issue.pull_request || !issue.locked || !issue.labels.some(l=>l.name==='maotao-gallery'))continue;
      try{
        const data=issue.body.match(/^MAOTAO-1\r?\n([^\r\n]+)/m)[1];
        if(data.length<=5000)community.push({...unpack(JSON.parse(data),'post-'+issue.number),author:issue.user.login});
      }catch{}
    }
  }
  function pin(item,btn){
    const on=favorites.has(item.id);
    if(btn){
      btn.setAttribute('aria-pressed',String(on));
      btn.setAttribute('aria-label',(on?'取消收藏':'收藏')+item.name);
    }
  }
  function favorite(item,btn){
    const on=favorites.has(item.id);
    if(on)favorites.delete(item.id);else favorites.set(item.id,item);
    try{localStorage.setItem(savedKey,JSON.stringify([...favorites.values()].map(x=>x.bg?{id:x.id}:x)))}
    catch{if(on)favorites.set(item.id,item);else favorites.delete(item.id);fail('本机空间不足，未更改收藏。');return}
    if(scope==='saved')render();else pin(item,btn);
  }
  function empty(text,label,fn){
    $('#empty').hidden=false;
    $('#empty p').textContent=text;
    $('#empty button').textContent=label;
    $('#empty button').onclick=fn;
  }
  function change(next){
    scope=next;
    $('#query').value=$('#layout').value=$('#filter').value='';
    render();
  }
  async function render(){
    const token=++revision;
    grid.replaceChildren();$('#empty').hidden=true;
    for(const btn of document.querySelectorAll('[data-scope]'))btn.setAttribute('aria-pressed',String(btn.dataset.scope===scope));
    $('#note').textContent=scope==='mine'?'这里是创作台在此浏览器保存的草稿和作品，仅自己可见。':'';
    if(scope==='community'){
      $('#note').textContent='正在读取投稿…';
      try{await loadCommunity()}catch{
        if(token===revision){$('#note').textContent='';empty('暂时无法连接社区，精选和本机作品仍可使用。','重新加载',render)}
        return;
      }
      if(token!==revision)return;
      $('#note').textContent='';
    }
    const source=scope==='mine'?mine():scope==='saved'?[...favorites.values()].reverse():scope==='community'?community:catalog;
    const q=$('#query').value.toLowerCase().trim(), f=$('#filter').value,l=$('#layout').value;
    const list=source.filter(({data:d,name,author})=>(!f||style(d)===f)&&(!l||l===d.layout)&&
      (name+' '+describe(d)+' '+(author||'')).toLowerCase().includes(q));
    if(!list.length){
      if(q||f||l)empty('没找到匹配的作品。','清除筛选',()=>change(scope));
      else if(scope==='mine')empty('在创作台保存作品，就能在这里找到它。','去创作',()=>location.href=creator.href);
      else if(scope==='community')empty('还没有审核通过的投稿。','我要投稿',()=>$('#submit').click());
      else empty('点作品右上角的爱心，收藏喜欢的款式。','浏览精选',()=>change('curated'));
      return;
    }
    const queue=[];
    list.forEach((item,i)=>{
      const card=$('#tile').content.firstElementChild.cloneNode(true);
      if(i===0&&scope==='curated'&&!q&&!f&&!l)card.classList.add('lead');
      if(kb && item.data.layout==='104')card.classList.add('full');
      const image=card.querySelector('img'),btn=card.querySelector('.favorite');
      card.style.setProperty('--bg',item.bg||catalog[(i+1)%catalog.length].bg);
      if(item.bg)image.src='./assets/plaza/'+item.id+'.webp';
      else{image.hidden=true;queue.push({image,item})}
      if(i<4)image.loading='eager';
      card.querySelector('b').textContent=card.querySelector('strong').textContent=item.name;
      card.querySelector('small').textContent=describe(item.data);
      card.querySelector('.open').onclick=()=>openWork(item);
      pin(item,btn);btn.onclick=()=>favorite(item,btn);
      grid.append(card);
    });
    if(queue.length)thumbnails(queue,token);
  }
  for(const btn of document.querySelectorAll('[data-scope]'))btn.onclick=()=>change(btn.dataset.scope);
  $('#query').oninput=$('#layout').onchange=$('#filter').onchange=render;
  function script(src){
    return new Promise((resolve,reject)=>{
      const el=document.createElement('script');
      el.src='./demo/'+src+'.js';el.onload=resolve;el.onerror=reject;document.head.append(el);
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
    if(detail.open)return;
    const holder=document.createElement('div');
    holder.className='offstage';document.body.append(holder);holder.append(model);
    try{
      await renderer();
      for(const {image,item} of queue){
        if(revision!==token||detail.open)return;
        show(item);await frame();await frame();
        if(revision!==token||detail.open)return;
        image.src=api.captureSnapshot();image.hidden=false;
      }
    }catch{fail('此浏览器无法加载 3D 预览，仍可下载方案。')}
    finally{
      if(holder.contains(model)){$('.scene').append(model);api?.setPreviewPaused(true)}
      holder.remove();
    }
  }
  async function openWork(item){
    current=item;
    $('.scene').append(model);
    $('.scene').style.setProperty('--bg',item.bg||'#e4ddce');
    $('#poster').hidden=!item.bg;model.style.opacity='0';
    if(item.bg)$('#poster').src='./assets/plaza/'+item.id+'.webp';
    $('#detail h2').textContent=item.name;
    $('#description').textContent=describe(item.data)+(item.author?' · @'+item.author:'');
    $('#hint').textContent='正在加载 3D 预览…';
    $('#spin').setAttribute('aria-pressed','false');
    $('#spin').disabled=$('#strike').disabled=true;
    $('#strike').hidden=!kb;
    $('#send').hidden=!!item.bg||!!item.author;
    detail.showModal();
    try{
      await renderer();
      if(!detail.open||current!==item)return;
      show(item);await frame();await frame();
      if(!detail.open||current!==item)return;
      $('#poster').hidden=true;model.style.opacity='1';
      $('#spin').disabled=$('#strike').disabled=false;
      $('#hint').textContent=kb?'拖动旋转，按键盘试敲。':'拖动旋转，滚轮缩放。';
    }catch{fail('无法启动 3D，可继续下载或套用方案。')}
  }
  let drag;
  function spin(value){api.design.view.spin=value;$('#spin').setAttribute('aria-pressed',String(value))}
  $('#spin').onclick=()=>spin(!api.design.view.spin);
  model.onpointerdown=e=>{
    if(!api)return;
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
    if(!kb||!detail.open||entry.open||e.ctrlKey||e.altKey||e.metaKey||e.repeat||!/^(Key[A-Z]|Digit\d|Space|Arrow\w+)$/.test(e.code))return;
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
  for(const dialog of [entry,detail]){
    dialog.querySelector('.close').onclick=()=>dialog.close();
    dialog.onclick=e=>{if(e.target!==dialog)return;
      const r=dialog.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()};
  }
  detail.onclose=()=>{
    held.clear();sync();api?.setPreviewPaused(true);
    if(location.hash)history.replaceState(null,'',baseURL());
    if(grid.querySelector('img[hidden]'))render();
  };
  $('#apply').onclick=()=>{
    try{
      const design=P.merge(get(D.key,null)?.data||D.defaults(),current.data,type,Object.keys(coats));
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
  $('#export').onclick=()=>{
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([JSON.stringify(D.encode(clean(current.data)))],{type:'application/json'}));
    a.download='毛桃-'+current.name+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  };
  function record(item,name=item.name){
    return JSON.stringify({type,name,data:P.part(item.data,type)});
  }
  $('#share').onclick=async()=>{
    const u=baseURL();
    u.hash=current.bg?current.id:'work='+encodeURIComponent(record(current));
    if(D.hasPaint(current.data)||u.href.length>6000){fail('手绘或较大的作品请下载方案文件分享。');return}
    try{await navigator.clipboard.writeText(u.href);fail('已复制作品链接。')}
    catch{window.prompt('复制作品链接',u.href)}
  };
  let submission;
  function submit(item){
    submission=item;
    const ready=item&&!D.hasPaint(item.data)&&record(item).length<=1200;
    $('#rules').textContent=!item?'先在创作台设计作品，返回「我的作品」选择草稿投稿。':ready?'将公开当前'+(kb?'键盘':'小猫')+'的外观参数。':'手绘或较大的方案请先下载文件分享，暂不支持公开投稿。';
    $('#entry form').hidden=!ready;
    $('#work-name').value=item?.name==='当前草稿'?'':item?.name||'';
    $('#start-work').hidden=!!item;
    $('#start-work').href=creator.href;
    entry.showModal();
  }
  $('#send').onclick=()=>submit(current);
  $('#submit').onclick=()=>{
    const proceed=()=>{change('mine');if(!mine().length)submit(null);else fail('选择一件自己的作品，点开预览后选择「投稿」。')};
    if(window.MaoAuth)window.MaoAuth.requireAuth('请先登录毛桃账号后再投稿作品',proceed);
    else proceed();
  };
  $('#entry form').onsubmit=e=>{
    e.preventDefault();
    const name=$('#work-name').value.trim();
    if(!name)return;
    const goIssue=()=>{
      const u=new URL('https://github.com/'+repo+'/issues/new');
      u.searchParams.set('title','['+title+'投稿] '+name);
      u.searchParams.set('body','MAOTAO-1\n'+record(submission,name));
      window.open(u.href,'_blank','noopener,noreferrer');
      entry.close();
    };
    if(window.MaoAuth)window.MaoAuth.requireAuth('请先登录毛桃账号后再投稿作品',goIssue);
    else goIssue();
  };
  render();
  if(location.hash){
    try{
      const id=location.hash.slice(1);
      if(id.length>6000)throw Error();
      const work=id.startsWith('work=')?unpack(JSON.parse(decodeURIComponent(id.slice(5))),'shared-'+fingerprint(id)):catalog.find(c=>c.id===id);
      if(!work)throw Error();
      openWork(work);
    }catch{fail('这个分享链接无法读取，可以继续浏览广场。')}
  }
})();
