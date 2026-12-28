(()=>{
  const $=id=>document.getElementById(id);
  const native=location.href==='about:blank'&&window.chrome?.webview;
  const send=msg=>{if(native)native.postMessage(msg)};
  const P=LambPointer,A=NativeCursor,G=MeadowGold,L=LambLife;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const pageKey='pasture.menu.v2',moneyKey='pasture.coins.v1';
  const load=key=>{try{return JSON.parse(localStorage.getItem(key))}catch{return null}};
  const prefs=native?window.__pasturePrefs:load(pageKey);
  const state=G.read(native?window.__pastureSave:load(moneyKey));
  SpringWear.recolor(state.tone);
  const initial=(prefs||'').split('|');
  const opts={size:P.sizes.includes(+initial[3])?+initial[3]:48,
    color:P.colors[+initial[4]]?+initial[4]:0,bar:initial[2]==='hide'?'hide':'walk',
    marker:initial[8]==='pin'||initial.length===8?'pin':'system',
    skin:initial[5]==='dot'?'dot':'sheep',auto:initial[6]!=='0'};
  let enabled=false,active=false,page='home',timer,version=0,paused=false;
  const item=id=>SpringWear.items.find(v=>v.id===id);
  const theme=()=>({...opts,item:state.equipped});
  const coin='<svg aria-hidden="true"><use href="#i-coin"/></svg>';
  const follower=native?LiveSheep.create():null;
  let yaw=.16,pitch=0,zoom=1,spin=false,prev=performance.now(),dirty=true;
  let showItem=state.equipped==='none'?'shishi':state.equipped,drag=null;
  const voice=new LambVoice($('baa'));
  const notice=(text,d=2300)=>{
    $('note').textContent=text;$('note').hidden=false;
    clearTimeout(timer);timer=setTimeout(()=>$('note').hidden=true,d);
  };
  function cacheState(){
    const data=JSON.stringify(state);
    if(native)send('wallet|'+data);
    else try{localStorage.setItem(moneyKey,data)}catch{notice('当前浏览器无法保存进度。')}
  }
  function settings(){
    const msg=['prefs',enabled?1:0,opts.bar,opts.size,opts.color,opts.skin,opts.auto?1:0,reduced.matches?1:0,opts.marker].join('|');
    if(native)send(msg);
    else try{localStorage.setItem(pageKey,msg)}catch{}
  }
  let month=G.today().slice(0,7),monthData,lastMonthKey='',stampAt=-1,calendarReturn='home',walletReturn='home';
  const initialCalendar=!native&&(document.body.dataset.entry==='calendar'||location.hash==='#calendar');
  const initialBook=!native&&(document.body.dataset.entry==='book'||location.hash==='#book');
  const shelf=createPinShelf({$,go:pageTo,layout,segment,state,reduced,available:()=>!paused&&!document.hidden});
  const currentMonth=()=>G.today().slice(0,7);
  function calendarPage(move=false,justSigned=false){
    const now=G.today(),v=monthData=G.monthView(state,month,now);
    const thisMonth=now.slice(0,7)===month,locked=state.daily.day>now||state.stamps.at(-1)>now;
    const key=month+':'+now+':'+state.stamps.length+':'+String(locked);
    if(lastMonthKey!==key){
      $('dateGrid').replaceChildren();
      $('dateGrid').classList.toggle('six',v.days+v.offset>35);
      for(const day of v.cells){
        const canStamp=day.today&&!day.marked&&!locked;
        const date=document.createElement(canStamp||day.marked?'button':'span');
        date.className='day'+(day.future?' future':'')+(day.marked?' marked':'');
        date.dataset.date=day.key;
        if(day.n===1)date.style.gridColumn=String(v.offset+1);
        date.textContent=day.n;
        if(day.today)date.setAttribute('aria-current','date');
        const label=day.key+(day.marked?'，已打卡，查看当日徽章':canStamp?'，今天，点击打卡':day.future?'，尚未到来':'，未打卡');
        date.setAttribute('aria-label',label);date.title=label;
        if(day.marked)date.insertAdjacentHTML('beforeend','<i aria-hidden="true" class="mark"><svg><use href="#i-stamp"/></svg></i>');
        if(canStamp)date.onclick=checkIn;
        else if(day.marked)date.onclick=()=>shelf.day(day.key);
        $('dateGrid').append(date);
      }
      $('month').textContent=v.title;
      $('previousMonth').disabled=month<='1900-01';
      $('nextMonth').disabled=month>='9998-12';
      $('streak').textContent=v.streak;
      $('monthCount').textContent=(thisMonth?'本月':Number(month.slice(5))+' 月')+'打卡 '+v.count+' 天';
      if(move&&!reduced.matches)$('dateGrid').animate([{opacity:.28,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:155,easing:'ease-out'});
      if(justSigned&&!reduced.matches){
        const stamp=$('dateGrid').querySelector('[aria-current=date] .mark');
        stamp?.animate([{opacity:0,transform:'translateY(-10px) rotate(-12deg) scale(1.7)'},{opacity:1,transform:'rotate(14deg) scale(.87)',offset:.66},{transform:'rotate(10deg) scale(1)'}],{duration:400,easing:'ease-out'});
        $('streak').animate([{transform:'scale(1)'},{transform:'scale(1.11)'},{transform:'scale(1)'}],{duration:330});
      }
      lastMonthKey=key;dirty=true;
    }
    const button=$('stampToday'),reward=G.room(state)>0&&G.total(state)<14;
    button.disabled=thisMonth&&(v.signed||locked);
    button.classList.toggle('done',button.disabled);
    button.innerHTML=!thisMonth?'回到今天':v.signed?'<svg aria-hidden="true"><use href="#i-yes"/></svg>今天已打卡':locked?'请检查系统日期':
      '打卡领徽章'+(reward?'<span class="prize">'+coin+'+1</span>':'');
    $('calInfo').textContent='累计打卡 '+state.stamps.length+' 天';
    $('calInfo').title=v.signed?'点日期重看当日徽章':!reward?'今日仍可领取徽章':'每次打卡都有日期纪念章';
    if(page==='calendar')layout();
  }
  function showMonth(target){
    if(!target||target<'1900-01'||target>'9998-12')return;
    shelf.cancelReveal();month=target;calendarPage(true);
  }
  function checkIn(){
    const now=G.today();
    if(month!==currentMonth()){showMonth(currentMonth());return}
    if(state.stamps.includes(now))return;
    const n=G.award(state,'stamp',null,now);
    if(!state.stamps.includes(now)){calendarPage();return}
    cacheState();stampAt=performance.now();dirty=true;
    calendarPage(false,true);updateWallet();
    shelf.reveal(now,()=>page==='calendar'&&month===now.slice(0,7));
    if(n&&!reduced.matches)$('balance').animate([{transform:'scale(1)'},{transform:'scale(1.15)',offset:.46},{transform:'scale(1)'}],{duration:430});
  }
  function calendarEvents(){
    $('previousMonth').onclick=()=>showMonth(monthData.previous);
    $('nextMonth').onclick=()=>showMonth(monthData.next);
    $('backToday').onclick=()=>showMonth(currentMonth());
    $('stampToday').onclick=checkIn;
    $('openBook').onclick=()=>pageTo('book');
    $('calLedger').onclick=()=>pageTo('wallet');
    $('ledgerCalendar').onclick=()=>pageTo('calendar');
    $('month').parentElement.onkeydown=e=>{
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'||e.key==='Home'){
        e.preventDefault();showMonth(e.key==='Home'?currentMonth():e.key==='ArrowLeft'?monthData.previous:monthData.next);
      }
    };
  }
  function paintCalendar(now){
    const el=$('calScene'),w=el.clientWidth,h=el.clientHeight;
    if(!w||!h)return;
    const ratio=Math.min(2.5,Math.max(2,devicePixelRatio||1));
    if(el.width!==Math.round(w*ratio)||el.height!==Math.round(h*ratio)){
      el.width=Math.round(w*ratio);el.height=Math.round(h*ratio);
    }
    const c=el.getContext('2d',{willReadFrequently:true});
    c.setTransform(ratio,0,0,ratio,0,0);
    const moving=!reduced.matches,t=moving?now*.001:.28;
    const fade=c.createLinearGradient(0,0,w,h);fade.addColorStop(0,'#dcf1e3');fade.addColorStop(.66,'#def0e6');fade.addColorStop(1,'#c4e5dc');
    c.fillStyle=fade;c.fillRect(0,0,w,h);
    const shape=(path,color)=>{c.fillStyle=color;c.fill(new Path2D(path))};
    c.save();c.scale(w/344,h/136);
    c.save();c.translate(Math.sin(t*.46)*3,0);
    shape('M130 25Q133 18 141 20C146 7 167 9 170 20Q181 18 184 26Q185 30 178 30H135Q127 30 130 25Z','#fafff8aa');
    shape('M302 48Q304 42 311 44C318 32 330 37 332 43Q345 41 342 50H305Q299 50 302 48Z','#fafff8b8');c.restore();
    shape('M0 121C77 123 139 79 230 92Q293 96 344 61V136H0Z','#bddfc2');
    shape('M0 126C80 116 150 128 210 101C254 81 298 100 344 93V136H0Z','#a6d3ad');
    shape('M0 127Q140 133 176 116C237 88 301 113 344 103V136H0Z','#93c89f');
    for(const [x,y,r] of [[151,114,3.9],[326,108,3.4],[122,128,2.5],[300,124,2.7],[181,106,2.4]]){
      c.save();c.translate(x,y);c.rotate(.14*Math.sin(t*2+x));
      c.fillStyle='#fffcdf';
      for(let k=0;k<5;k++){
        c.rotate(1.256637);c.beginPath();c.ellipse(0,-r*.65,r*.43,r*.65,0,0,6.284);c.fill();
      }
      c.fillStyle='#edaf35';c.beginPath();c.arc(0,0,r*.39,0,6.284);c.fill();c.restore();
    }
    c.restore();
    const dt=stampAt<0?99:(now-stampAt)*.001;
    const act=moving&&dt<1.47?'jump':'idle';
    const x=w*.742,z=Math.min(h*(state.equipped==='none'?.856:.76),w*.359),y=h*.85-z*.435;
    const a=L.state(act,act==='idle'?0:dt,t,[-.3,0],!moving);
    a.yaw-=.195;
    SpringPrint.shadow(c,x,y+z*.457,z*(.392-a.hop*.52),z*.049,.98-a.hop*3);
    L.render(c,x,y,z,a,state.equipped,[1,2,w-2,h-2],{rim:true,live:1});
    L.grass(c,x-.5*z,h*.89,Math.min(19,.177*z),-.19,1,Math.sin(t*2.1));
    if(moving&&dt<1.34){
      const k=dt/1.34;
      c.save();c.globalAlpha=Math.max(0,1-k*k);
      for(let i=0;i<12;i++){
        const v=i%2===0?-1:1,phase=i*4.166;
        c.save();c.translate(x+v*z*(.28+.4*k+.067*Math.cos(phase)),y+z*(.024+.21*Math.sin(phase)-(.47+.12*Math.cos(phase))*Math.sin(k*3.6)));
        c.rotate(phase+k*6);c.fillStyle=['#fff9e2','#edaa34','#fc8176','#4aa579'][i%4];c.beginPath();c.roundRect(-2,-3,4,6,1.9);c.fill();c.restore();
      }
      c.restore();
    }
  }
  function actionPrices(){
    if(G.rollover(state))cacheState();
    let available=0;
    for(const b of $('moves').children){
      const id=b.dataset.action,n=G.forecast(state,id),done=state.daily.tried.includes(id);
      available+=n;
      const info=b.querySelector('small');
      info.classList.toggle('done',!n);
      info.innerHTML=n?coin+'+'+n:done?'今日已玩':'自由互动';
      b.setAttribute('aria-label',L.actions[id][0]+(n?'，完成可得 '+n+' 枚金币':done?'，今日已玩':'，自由互动'));
    }
    $('movesHint').textContent=(!G.room(state)?'已攒够全部配饰和新款储备。':available?'标注的是这次做完能拿到的金币。':'今天的主动互动奖励已领完。')+
      (native?'动作在桌面上完成。':'此页仅作离线预览。');
  }
  function updateWallet(){
    if(G.rollover(state))cacheState();
    $('count').textContent=$('gold').textContent=String(state.gold);
    $('balance').title=(page==='calendar'?'奖励明细':'打卡日历')+' · 今日获得 '+G.total(state)+' / 14 枚';
    $('balance').setAttribute('aria-label',$('balance').title+'，余额 '+state.gold+' 枚');
    $('stampShortcut').hidden=page!=='home';
    $('stampShortcut').textContent=state.stamps.includes(G.today())?'已打卡':'打卡';
    $('balance').classList.toggle('unstamped',page!=='home'&&page!=='calendar'&&!state.stamps.includes(G.today()));
    if(page==='calendar')calendarPage();
    $('earned').textContent='今日 +'+G.total(state)+' / 14';
    $('ledger').replaceChildren();
    for(const [label,got,limit,hint] of G.rows(state)){
      const line=document.createElement('div');line.className='row'+(got===limit?' done':'');
      line.innerHTML='<div>'+label+'<p>'+hint+'</p></div><b>'+got+' / '+limit+'</b>';
      $('ledger').append(line);
    }
    $('time').textContent='活动 '+Math.floor(state.daily.seconds/60)+' 分钟 · 已购 '+state.items.length+' / '+Object.keys(G.costs).length+' · 余额上限 '+G.limit(state)+' 枚';
    $('time').title='余额上限为未购配饰总价 + '+G.reserve+' 枚新款储备。之前攒下的金币会保留。';
    const room=G.room(state);
    $('guide').textContent=!room?'已存够剩余款式和新款储备，暂停入账。原有金币保留。':
      room<14?'再攒 '+room+' 枚，即可买齐并留出 '+G.reserve+' 枚新款储备。':
      '自动互动首次得 1 枚，活动满 30 分钟后再完成一次可得 1 枚。';
    $('earnNow').textContent=!room||G.total(state)>=14?'自由互动':'去互动';
    if(page==='actions')actionPrices();
    if(page==='closet')shop();
  }
  function award(kind,value){
    const n=G.award(state,kind,kind==='use'?+value:value);
    cacheState();updateWallet();
    if(n){
      if(native)send('bonus|'+n);
      else notice('获得 '+n+' 枚金币');
    }else if(!native&&kind==='manual')notice('今日这项奖励已领，试试别的动作吧。');
  }
  function layout(){
    if(!native)return;
    const panel=$('panel');
    send('size|'+Math.ceil([...panel.children].filter(el=>el.id!=='note'&&!el.hidden).reduce((s,el)=>s+el.offsetHeight,0)+43));
  }
  function pageTo(next){
    shelf.cancelReveal();
    if(page==='jewel'&&next!=='jewel')shelf.leave();
    if(next==='calendar'&&page!=='book'&&page!=='jewel'){
      if(page!=='calendar'&&page!=='wallet')calendarReturn=page;
      month=currentMonth();
    }
    if(next==='wallet'&&page!=='wallet')walletReturn=page;
    page=next;
    const badge=next==='book'||next==='jewel';
    document.body.classList.toggle('onCalendar',next==='calendar'||badge);
    for(const id of ['home','actions','wallet','closet','calendar','book','jewel'])$(id).hidden=id!==next;
    const home=next==='home';
    $('back').hidden=$('title').hidden=home;document.querySelector('.brand').hidden=!home;
    $('title').textContent=({calendar:'打卡日历',book:'徽章册',jewel:'徽章详情',wallet:'我的金币',actions:'桌面互动',closet:'3D 衣橱'})[next]||'';
    $('balance').hidden=badge||next==='wallet';$('stampShortcut').hidden=next!=='home';$('note').hidden=true;
    if(next!=='home')updateWallet();
    if(next==='book')shelf.album();
    if(next==='closet'){
      showItem=state.equipped==='none'?showItem:state.equipped;
      shop();icons();dirty=true;
    }else{spin=false;$('spin').setAttribute('aria-pressed','false');}
    if(home){paintOptions();updateWallet()}
    if(!reduced.matches)$(next).animate([{opacity:.38,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:150,easing:'ease-out'});
    // The pin description measures the finished view once all text is present.
    if(next!=='jewel'&&next!=='book')layout();
  }
  const selected=()=>{
    for(const b of $('pins').children)b.setAttribute('aria-pressed',String(+b.dataset.pin===opts.color));
  };
  function segment(id,v){
    const section=$(id);
    let indicator=section.querySelector('i');
    const isNew=!indicator;if(!indicator){indicator=document.createElement('i');section.append(indicator)}
    for(const b of section.querySelectorAll('button')){
      const chosen=b.dataset.choice===String(v);
      b.setAttribute('aria-pressed',String(chosen));
      if(chosen&&b.offsetWidth){
        if(isNew)indicator.style.transition='none';
        indicator.style.width=b.offsetWidth+'px';indicator.style.transform='translateX('+b.offsetLeft+'px)';
        if(isNew)requestAnimationFrame(()=>indicator.style.removeProperty('transition'));
      }
    }
  }
  function paintOptions(){
    const dot=opts.skin==='dot';
    const original=!dot&&opts.marker==='system';
    $('skinName').textContent=dot?'纯色圆点':'小羊跟随';
    $('inkRow').hidden=original;
    $('sizeTitle').textContent=dot?'圆点大小':'小羊大小';
    $('status').textContent=(native?(active?'使用中':enabled?'正在应用':'未启用'):'离线预览')+' · '+opts.size+' px';
    $('power').setAttribute('aria-checked',String(enabled));
    const title=enabled?(original?'停止跟随':'恢复原指针'):(original?'启用小羊跟随':'应用到系统鼠标');
    $('power').title=title;$('power').setAttribute('aria-label',title);
    $('automatic').setAttribute('aria-checked',String(opts.auto));
    for(const el of document.querySelectorAll('.animal'))el.hidden=dot;
    document.querySelector('.quick').classList.toggle('only',dot);
    $('how').textContent=!native?'浏览器仅供预览，应用系统指针请打开小牧场.exe。':
      !enabled?(original?'开启跟随，保留你现在的鼠标样式。':'开启后，普通箭头会变成彩色小点。'):
      dot?'保留系统的文本、链接和缩放光标。':
      reduced.matches?'已减少动态效果，切换到互动可以喂草。':
      '小羊会追着指针跑。快速画圈，它会转晕。';
    segment('skin',opts.skin);segment('marker',opts.marker);segment('pixels',opts.size);segment('bar',opts.bar);selected();dirty=true;
  }
  function rebuild(){
    version++;
    if(!enabled||!native)return;
    try{
      // Install just the native circular hot spot. All body poses render
      // on the same live skeleton. Exports still use fully formed ANI files.
      const pin=A.encode(theme(),'dot');
      const ids=[...L.ids,'dizzy','click','plus1','plus2','plus3','plus4','plus5'];
      send(['theme',version,ids.map(id=>id+':'+A.time[id]).join(',')].join('|'));
      send(['asset',version,'dot',pin.width,pin.ticks,A.b64(pin.bytes)].join('|'));
    }catch(e){console.error(e);notice('无法生成指针，已保留原光标。');enable(false)}
  }
  function enable(on){
    enabled=!!on;active=false;paintOptions();settings();rebuild();layout();
  }
  function change(key,value){
    if(opts[key]===value)return;
    opts[key]=value;settings();paintOptions();
    if(['skin','marker','size','color'].includes(key))rebuild();
    layout();
  }
  function makeControls(){
    P.colors.forEach(([color,name],i)=>{
      const b=document.createElement('button');b.dataset.pin=i;b.title=name;
      b.setAttribute('aria-label',name);b.style.setProperty('--pin-ink',color);
      b.onclick=()=>change('color',i);$('pins').append(b);
    });
    for(const n of P.sizes){
      const b=document.createElement('button');b.textContent=n;b.dataset.choice=n;
      b.setAttribute('aria-label',n+' 像素');$('pixels').append(b);
    }
    for(const [id,key] of [['skin','skin'],['marker','marker'],['pixels','size'],['bar','bar']]){
      for(const b of $(id).querySelectorAll('button'))b.onclick=()=>change(key,key==='size'?+b.dataset.choice:b.dataset.choice);
    }
    $('power').onclick=()=>enable(!enabled);
    $('automatic').onclick=()=>change('auto',!opts.auto);
    const tuft=document.createElement('canvas');tuft.width=tuft.height=80;
    LambLife.grass(tuft.getContext('2d'),40,70,61,.01,1,.2);
    $('tuft').append(tuft);
    $('back').onclick=()=>pageTo(page==='jewel'?shelf.back():page==='book'?'calendar':
      page==='calendar'?calendarReturn:page==='wallet'?walletReturn:'home');
    $('more').onclick=()=>pageTo('actions');
    $('earnNow').onclick=()=>{
      if(opts.skin==='dot'){pageTo('home');notice('切回动态小羊即可互动，圆点模式也累计使用时长。');return}
      pageTo('actions');
    };
    $('balance').onclick=()=>pageTo(page==='calendar'?'wallet':'calendar');
    $('dress').onclick=$('goDress').onclick=()=>pageTo('closet');
    $('feed').onclick=()=>interact('graze');
    for(const id of L.ids){
      const b=document.createElement('button');b.dataset.action=id;
      b.innerHTML=L.icon(id)+'<span>'+L.actions[id][0]+'<small></small></span>';
      b.onclick=()=>interact(id);$('moves').append(b);
    }
    $('hide').onclick=()=>send('hide');$('exit').onclick=()=>send('exit');
    $('hide').hidden=$('exit').hidden=$('power').hidden=!native;
    $('dragRegion').onpointerdown=e=>{if(!e.target.closest('button')&&e.button===0)send('drag')};
    $('export').onclick=saveFile;
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape'){if(page!=='home')$('back').click();else if(native)send('hide')}
    });
  }
  async function saveFile(){
    const b=$('export');if(b.disabled)return;
    const snapshot=theme();
    b.disabled=true;
    try{
      const data=await A.generate(snapshot,snapshot.skin==='dot'?'dot':'idle');
      const name=(snapshot.skin==='dot'?'圆点':('小羊-'+(item(snapshot.item)?.name||'原版')))+'-'+P.colors[snapshot.color][1]+'-'+snapshot.size+'.'+data.ext;
      if(native)send('export|'+name+'|'+A.b64(data.bytes));
      else{
        const url=URL.createObjectURL(new Blob([data.bytes],{type:'application/octet-stream'}));
        const a=document.createElement('a');a.download=name;a.href=url;document.body.append(a);a.click();a.remove();
        setTimeout(()=>URL.revokeObjectURL(url),6000);
      }
    }catch(e){notice('导出失败，请重试。')}finally{b.disabled=false}
  }
  let sampleAct='idle',start=0,hover=false;
  function interact(id){
    if(native){
      if(!enabled||opts.skin==='dot'){
        pageTo('home');notice('先开启动态小羊，再让它在桌面上互动。');return;
      }
      pageTo('home');send('action|'+id);return;
    }
    pageTo('home');sampleAct=id;start=performance.now();
    if(id==='baa')voice.play('mini');
  }
  function paintSample(now){
    if(page!=='home')return;
    const c=$('sample').getContext('2d',{willReadFrequently:true});
    c.clearRect(0,0,180,176);c.save();c.translate(90,80);
    const z=opts.size,scale=Math.min(4.22,137/z);
    c.scale(scale,scale);
    let id=sampleAct;
    if(id!=='idle'&&now-start>=L.actions[id][1]*1000){
      award('manual',id);sampleAct=id='idle';voice.stop();
    }
    if(opts.skin!=='dot'||id!=='idle'){
      const t=(now-start)/1000;
      const a=L.state(id,t,now*.001,[hover?.46:0,0],reduced.matches);
      a.yaw+=id==='idle'?.15:0;
      L.render(c,0,0,z,a,state.equipped,[-88/scale,-79/scale,89/scale,94/scale],{rim:true,live:1});
    }
    if(opts.skin==='sheep'&&opts.marker==='system'){
      c.save();c.scale(1/scale,1/scale);c.translate(38,31);
      const tip=new Path2D('M0 0 L4 36 L13 27 L20 40 L27 36 L20 24 L33 22 Z');
      c.lineJoin='round';c.lineWidth=4;c.strokeStyle='#fff';c.stroke(tip);c.fillStyle='#242630';c.fill(tip);c.restore();
    }else P.dot(c,0,opts.skin==='dot'?0:Math.min(88/scale,z*.469+5),opts.color,z);
    c.restore();
  }
  function shop(){
    const got=state.items.includes(showItem),worn=state.equipped===showItem,info=item(showItem);
    $('itemName').textContent=info.name;
    $('tones').hidden=showItem!=='shishi';
    for(const b of $('tones').children)b.setAttribute('aria-pressed',String(+b.dataset.index===state.tone));
    $('off').hidden=state.equipped==='none';
    const missing=G.costs[showItem]-state.gold;
    $('buy').disabled=worn;
    $('buy').textContent=worn?'已佩戴':got?'佩戴到指针':missing>0?'还差 '+missing+' 枚 · 查看赚取方式':'用 '+G.costs[showItem]+' 枚金币购买并佩戴';
    $('trial').textContent=got?'左右旋转，上下俯仰，滚轮缩放。':showItem==='shishi'?'免费试戴，一次购买解锁全部五种配色。':'免费试戴，购买后才会佩戴到指针。';
    for(const b of $('rack').children){
      const id=b.dataset.item,ok=state.items.includes(id);
      b.setAttribute('aria-pressed',String(id===showItem));b.dataset.owned=String(ok);
      b.querySelector('.price').innerHTML=ok?(id===state.equipped?'佩戴中':'已购'):coin+G.costs[id];
    }
  }
  function icons(){
    for(const b of $('rack').children){
      const cv=b.querySelector('canvas'),ctx=cv.getContext('2d',{willReadFrequently:true});
      const r=cv.getBoundingClientRect();if(!r.width)return;
      cv.width=Math.round(r.width*2);cv.height=Math.round(r.height*2);
      ctx.scale(2,2);SpringWear.icon(ctx,b.dataset.item,r.width,r.height);
    }
  }
  function equip(id){
    state.equipped=id;cacheState();updateWallet();shop();rebuild();
    notice(id==='none'?'已取下饰品':'已佩戴'+item(id).name);dirty=true;layout();
  }
  function closetSetup(){
    for(const info of SpringWear.items){
      const b=document.createElement('button');b.dataset.item=info.id;
      b.innerHTML='<span class="price"></span><canvas aria-hidden="true"></canvas><span>'+info.name+'</span>';
      b.onclick=()=>{showItem=info.id;shop();dirty=true;layout()};$('rack').append(b);
    }
    SpringWear.recipes.forEach((r,i)=>{
      const b=document.createElement('button');b.dataset.index=i;b.title=r.name;
      b.setAttribute('aria-label',r.name+'狮帽');
      b.style.setProperty('--pin-ink',i===1?'linear-gradient(145deg,#fff4d6 46%,#5773a4 47%)':r.base);
      b.onclick=()=>{
        state.tone=i;SpringWear.recolor(i);icons();shop();cacheState();
        if(state.equipped==='shishi')rebuild();dirty=true;
      };
      $('tones').append(b);
    });
    $('buy').onclick=()=>{
      if(state.equipped===showItem)return;
      if(!state.items.includes(showItem)&&!G.buy(state,showItem)){pageTo('wallet');return}
      equip(showItem);
    };
    $('off').onclick=()=>equip('none');
    const hero=$('model');
    const redraw=()=>{
      $('spin').setAttribute('aria-pressed',String(spin));
      $('reset').textContent=Math.round(zoom*100)+'%';
      hero.dataset.yaw=Math.round(yaw*180/Math.PI);hero.dataset.pitch=Math.round(pitch*180/Math.PI);
      dirty=true;
    };
    const reset=()=>{yaw=pitch=0;zoom=1;spin=false;redraw()};
    hero.ondblclick=$('reset').onclick=reset;
    $('spin').onclick=()=>{spin=!spin;redraw()};
    hero.onpointerdown=e=>{
      if(e.button!==0)return;
      hero.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,yaw,pitch};
      spin=false;redraw();
    };
    hero.onpointermove=e=>{
      if(!drag)return;
      yaw=drag.yaw+(e.clientX-drag.x)*6.32/hero.clientWidth;
      pitch=K1.clamp(drag.pitch+(e.clientY-drag.y)*.009,-.505,.705);redraw();
    };
    hero.onlostpointercapture=hero.onpointercancel=hero.onpointerup=()=>drag=null;
    hero.onwheel=e=>{
      e.preventDefault();zoom=K1.clamp(zoom*Math.exp(-.00137*e.deltaY),.66,1.58);redraw();
    };
    hero.onkeydown=e=>{
      if(!['Home','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
      e.preventDefault();spin=false;
      if(e.key==='Home'){reset();return}
      const angle=e.shiftKey?.01745:.17453;
      if(e.key==='ArrowLeft'||e.key==='ArrowRight')yaw+=(e.key==='ArrowLeft'?-1:1)*angle;
      else pitch=K1.clamp(pitch+angle*(e.key==='ArrowUp'?1:-1),-.505,.705);
      redraw();
    };
  }
  function paintModel(t){
    const el=$('model'),w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;
    const ratio=Math.min(2,Math.max(1.5,devicePixelRatio||1));
    if(el.width!==Math.round(w*ratio)||el.height!==Math.round(h*ratio)){el.width=Math.round(w*ratio);el.height=Math.round(h*ratio)}
    const c=el.getContext('2d',{willReadFrequently:true});
    c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,w,h);
    const z=Math.min(w*.574,h*.798)*zoom;
    const m=L.state('idle',t,t,[0,0],reduced.matches).m;
    SpringPrint.shadow(c,w*.5,h*.912,z*.39,z*.051,1.1);
    SpringWear.draw(c,w*.5,h*.548,z,m,yaw,showItem,{pitch,live:drag||spin?1:0},true);
    el.dataset.item=showItem;el.dataset.yaw=Math.round(180*yaw/Math.PI);
  }
  function loop(now){
    requestAnimationFrame(loop);if(paused||document.hidden)return;
    const dt=K1.clamp((now-prev)/1000,0,.08);
    if(!dirty&&((!spin&&reduced.matches&&sampleAct==='idle')||dt<(drag||spin?.0065:page==='closet'?.031:.045)))return;
    prev=now;
    if(page==='closet'){if(spin)yaw+=.64*dt;paintModel(now*.001)}
    if(page==='home')paintSample(now);
    if(page==='calendar')paintCalendar(now);
    dirty=false;
  }
  function receive(e){
    const [,cmd,a,b]=String(e.data).match(/^([^|]+)(?:\|([^|]*))?(?:\|(.*))?$/)||[];
    if(cmd==='flush'){cacheState();send('flushed')}
    if(cmd==='draw'){
      if(enabled&&opts.skin==='sheep'){
        try{follower.present(String(e.data),theme(),version,send)}
        catch(error){console.error(error);send('drawerror|'+version)}
      }
      return;
    }
    if(cmd==='active'){active=enabled&&a==='1';paintOptions()}
    if(cmd==='reward')award(a,b);
    if(cmd==='sound')voice.play('desk');
    if(cmd==='silence')voice.stop();
    if(cmd==='menu'){paused=false;dirty=true;pageTo(a||'home');requestAnimationFrame(()=>{if(page==='closet')icons();layout()})}
    if(cmd==='off'){enabled=active=false;rebuild();paintOptions();if(a)notice(a)}
    if(cmd==='toggle')enable(!enabled);
    if(cmd==='hide'){paused=true;drag=null;spin=false;shelf.hidden()}
    if(cmd==='bar')change('bar',a);
    if(cmd==='action')interact(a);
    if(cmd==='notice')notice(a);
  }
  document.body.classList.toggle('native',!!native);
  if(native){
    native.addEventListener('message',receive);
    native.addEventListener('sharedbufferreceived',event=>follower.attach(event,native));
  }
  $('sample').onpointerenter=()=>{hover=true;dirty=true};
  $('sample').onpointerleave=()=>{hover=false;dirty=true};
  makeControls();closetSetup();calendarEvents();updateWallet();pageTo(initialBook?'book':initialCalendar?'calendar':'home');
  reduced.addEventListener('change',()=>{settings();rebuild();dirty=true});
  window.addEventListener('resize',()=>{paintOptions();if(page==='closet')icons();shelf.resume();dirty=true});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){updateWallet();shelf.resume();dirty=true}else shelf.hidden()});
  setInterval(()=>{if(!paused&&!document.hidden&&G.rollover(state)){month=currentMonth();cacheState();updateWallet()}},10000);
  requestAnimationFrame(loop);settings();send('ready');
})();
