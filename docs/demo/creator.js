(() => {
  const $=s=>document.querySelector(s),stage=$('#stage'),D=window.MaoDesign;
  const api=createCat(stage,{coat:'silvertabby',furLength:'long',accessory:'none',neckAccessory:'none',idleFpsThrottle:false});
  if(!api?.design){stage.textContent='当前环境未能加载 3D，请打开硬件加速后重试。';return}
  api.setOptions({sleepMinutes:0,showKeyboard:true,showMouse:false,showMug:false,followKeys:true,showKeyLabels:false});
  const engine=api.design,view=engine.view;
  const library='maotao.library.v1',draft='maotao.draft.v1',desktop=window.parent!==window;
  const history=[],future=[],brush={color:'#d47872',width:28,hardness:22,opacity:86,mirror:true,eraser:false,icon:'heart',tool:'one'};
  const canvases={}, fields=D.paintFields, loading=new Set();
  const uv=MaoUV.create({
    api,brush,canvas:slot=>canvases[slot],download,
    begin(e,p){
      if(pointer||loading.size)return false;
      pointer={id:e.pointerId,slots:new Set()};remember();draw(p);return true;
    },
    move(p){if(!pointer)return;if(p)draw(p);else pointer.last=null},
    end:finishPaint,
    clear(slot){
      if(loading.size||pointer)return;
      remember();d[fields[slot]]='';
      canvases[slot].getContext('2d').clearRect(0,0,512,512);
      api.setLivePaintCanvas(slot,null);update();uv.render();
    },
    async importPNG(slot,file){
      const stamp=version;
      try{
        if(file.type!=='image/png'||file.size>8000000)throw Error();
        const img=await createImageBitmap(file,{resizeWidth:512,resizeHeight:512});
        try{
          if(stamp!==version||pointer||loading.size)return;
          remember();
          const c=canvases[slot],g=c.getContext('2d');
          g.globalCompositeOperation='source-over';g.clearRect(0,0,512,512);g.drawImage(img,0,0);
          d[fields[slot]]=c.toDataURL();api.setLivePaintCanvas(slot,c);update();uv.render();
        }finally{img.close()}
      }catch{notify('请选择 8 MB 以内的 PNG 图片')}
    }
  });
  let d=D.defaults(),mode,tab=0,timer,auto,pointer,version=0,saveTimer;
  const apiCoats=engine.coats.filter(c=>c.id!=='custom');
  const notify=msg=>{clearTimeout(timer);$('output').textContent=msg;timer=setTimeout(()=>$('output').textContent='',2200)};
  const store=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{notify('本地空间不足，请导出文件保存');return false}};
  const read=(k,fallback)=>{try{return JSON.parse(localStorage.getItem(k))??fallback}catch{return fallback}};
  try{d=D.decode(read(draft,read(D.key,null)),api.coats)}catch{}
  const from=new URLSearchParams(location.search).get('from');
  if(from==='pair'){
    try{
      const raw=sessionStorage.getItem('maotao.pair');
      if(raw){
        const next=D.decode(JSON.parse(raw),api.coats);
        history.push(JSON.stringify(d));d=next;
        sessionStorage.removeItem('maotao.pair');
        notify('已载入搭配，可撤销回原草稿');
      }
    }catch{notify('未能载入搭配，已保留原草稿')}
  }
  if(from==='plaza'){
    try{
      const remix=JSON.parse(sessionStorage.getItem('maotao.remix'));
      if(remix && remix.type===(location.hash==='#keyboard'?'keyboard':'pet')){
        history.push(JSON.stringify(d));
        d=MaoPlaza.merge(d,remix.data,remix.type,api.coats);
        sessionStorage.removeItem('maotao.remix');
        notify('已载入广场作品，可撤销回原草稿');
      }
    }catch{notify('未能载入广场作品，已保留原草稿')}
  }
  const undoState=()=>{$('#undo').disabled=!history.length;$('#redo').disabled=!future.length};
  function remember(){history.push(JSON.stringify(d));if(history.length>36)history.shift();future.length=0;undoState()}
  function loadCanvases(){
    const stamp=++version;
    loading.clear();
    for(const [slot,field] of Object.entries(fields)){
      const c=canvases[slot]=document.createElement('canvas');c.width=c.height=512;
      api.setLivePaintCanvas(slot,null);
      if(!d[field])continue;
      loading.add(slot);
      const img=new Image();
      img.onload=()=>{
        if(stamp!==version)return;
        c.getContext('2d').drawImage(img,0,0,512,512);loading.delete(slot);
        api.setLivePaintCanvas(slot,c);uv.render();
      };
      img.onerror=()=>{if(stamp===version){loading.delete(slot);notify('手绘图层读取失败')}};
      img.src=d[field];
    }
  }
  function restore(next){
    d=next;loadCanvases();update(true);
  }
  function travel(from,to){if(!from.length)return;to.push(JSON.stringify(d));restore(JSON.parse(from.pop()))}
  const kbd=()=>mode==='keyboard';
  const deskControls=document.createElement('div');
  deskControls.id='desk-controls';deskControls.hidden=true;
  $('#preview').append(deskControls);
  if(desktop)window.addEventListener('message',e=>{
    if(e.source!==parent || e.origin!==location.origin || e.data?.type!=='maotao:desk')return;
    const {numpad,leftMouse,mugStyle,mugColor,work}=e.data;
    d=D.decode(D.encode({...d,layout:numpad?'104':'65',leftMouse,mugStyle,mugColor}),api.coats);
    if(work?.kind===mode&&work.data){
      remember();restore(MaoPlaza.merge(d,work.data,mode,api.coats));notify('已载入账号作品，可撤销回原草稿');
    }else update(true);
  });
  const pet=()=>engine.coats.find(c=>c.id===d.coat)?.name||'自定义猫咪';
  const title=()=>kbd()?D.themes[d.theme][0]:pet();
  const paths=[
    'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
    'M3 9l9-5 9 5-9 5zM3 13l9 5 9-5M3 17l9 5 9-5',
    'M3 5h18v14H3zM6 9h1m3 0h1m3 0h1m3 0h.1M7 14h10',
    'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
    'M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10',
    'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2',
    'M3 7h5m4 0h9M3 17h10m4 0h4M8 4h4v6H8zM13 14h4v6h-4z',
    'M3 12q9-14 18 0-9 14-18 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    'M4 18L17 4q4-3 4 2L8 20l-6 2zM14 8l3 3',
    'M3 10Q2-1 12 6q10-7 9 4v6q-9 10-18 0zM8 12v2m8-2v2M11 16h2'
  ];
  const tabs=()=>kbd()?[['模板','精选配色',0],['底座','外壳与配列',1],['按键','键帽与逐键上色',2],['个性键','个性键图案',3],['配饰','桌边点缀',4],['光效','按键灯光',5]]:
    [['品种','选择小猫花色',9],['体型','轮廓与比例',6],['长毛','长毛护理',1],['花色','花纹与五官',7],['手绘','手绘 · UV 画板',8],['配饰','头饰试戴',3]];
  const heading=(s,a='')=>'<h3>'+s+a+'</h3>';
  const button=(key,v,label,on,cls='')=>'<button data-key="'+key+'" data-v="'+v+'" class="'+cls+(on?' on':'')+'" aria-pressed="'+!!on+'">'+label+'</button>';
  const furStyles={velvet:'丝绒雕塑风',fluffy:'蓬松长毛风',cards:'绒毛插片风'};
  const choices=(k,options,selected=d[k],cls='mini')=>'<div class="options '+cls+'">'+Object.entries(options).map(([v,label])=>button(k,v,label,selected===v)).join('')+'</div>';
  const slider=(k,label,min=80,max=120,v=d[k],unit='%')=>'<label>'+label+'<input type="range" data-field="'+k+'" min="'+min+'" max="'+max+'" value="'+v+'"><b>'+v+unit+'</b></label>';
  const color=(k,text,v=d[k])=>'<label>'+text+'<input type="color" data-field="'+k+'" value="'+v+'"></label>';
  const action=(v,label,cls='wide')=>button('action',v,label,false,cls);
  const pickColor=()=>color('color','画笔颜色',brush.color)+'<div class="palette">'+['#d47872','#f8c59c','#fff0cd','#8db99e','#7eaedd','#bc99db','#856756','#433b44','#ffffff'].map(c=>button('ink',c,'',c===brush.color).replace('<button','<button aria-label="'+c+'" style="background:'+c+'"')).join('')+'</div>';
  const mugControls=()=>heading('桌面摆件')+
    choices('mugStyle',Object.fromEntries(Object.entries(window.MaoMugs).map(([k,m])=>[k,m.name])),d.mugStyle,'')+
    (window.MaoMugs[d.mugStyle]?.figure?'':heading('杯身颜色',button('mugColor','auto','恢复原色',d.mugColor==='auto'))+
    '<div class="palette">'+['#86bfe3','#9ac896','#ee9cae','#e4c7fc','#f7bb64','#c69674','#fcf0d8','#41445b'].map(c=>
    button('mugColor',c,'',d.mugColor===c).replace('<button','<button aria-label="杯身 '+c+'" style="background:'+c+'"')).join('')+'</div>'+
    color('mugColor','自选杯色',d.mugColor==='auto'?window.MaoMugs[d.mugStyle].color:d.mugColor));
  function tools(){
    const which=tabs()[tab][0];
    switch(which){
      case '模板':return heading('选择起始风格',action('random','随机灵感',''))+'<div class="options">'+D.themes.map(([name,...colors],i)=>button('theme',i,'<div class="swatches">'+colors.slice(0,4).map(c=>'<i style="background:'+c+'"></i>').join('')+'</div>'+name+'<small>'+({round:'圆形',soft:'圆角',square:'方形'})[colors[4]]+'键帽 · '+['彩色涟漪','蒸汽流光','落樱涟漪','茶叶呼吸','水光涟漪','敲击点亮','霓虹流光','微光呼吸'][i]+'</small>',i===d.theme,'sample')).join('')+'</div>';
      case '底座':return heading('键盘底座')+color('shell','底座颜色')+color('accent','边缘与强调键')+heading('键帽轮廓')+choices('shape',{round:'圆形',soft:'软圆角',square:'方形'});
      case '按键':return heading('配色模式')+choices('rainbow',{yes:'彩虹渐变',no:'分区配色'},d.rainbow?'yes':'no')+(!d.rainbow?color('main','字母键')+color('mods','功能键'):'')+color('accent','强调键')+heading('点击模型上的按键')+choices('tool',{one:'单键',row:'整行',drop:'吸色',erase:'擦除'},brush.tool)+pickColor()+action('clearKeys','还原逐键配色');
      case '个性键':return heading('选择图案，点击键帽放置')+choices('icon',{heart:'爱心',star:'星星',paw:'肉垫',erase:'移除'},brush.icon)+color('accent','图案与强调色')+action('clearIcons','移除全部图案');
      case '光效':return heading('试试敲击键盘或模拟打字')+choices('light',{ripple:'扩散涟漪',sweep:'流光扫过',pulse:'柔光呼吸',hit:'按键点亮',off:'关闭'},d.light,'')+(d.light!=='off'?color('shine','灯光颜色')+slider('strength','亮度',0,100):'')+
        (d.light==='ripple'&&d.rainbow?heading('涟漪配色')+choices('multi',{yes:'随键变色',no:'单色'},d.multi?'yes':'no'):'')+
        heading('主题粒子与挂件动效')+choices('ambient',{yes:'开启',no:'关闭'},d.ambient?'yes':'no');
      case '品种':{
        return heading('猫咪花色',action('random','随机灵感',''))+choices('coat',Object.fromEntries(apiCoats.map(c=>[c.id,'<i class="dot" style="background:linear-gradient(130deg,'+c.fur+' 50%,'+(c.stripe||c.chest||'#aaa')+' 50%)"></i>'+c.name.replace(/（.*）/,'')])),d.coat,'')+action('custom','自定义花色与五官');
      }
      case '体型':return heading('身体比例')+slider('headSize','头部')+slider('earSize','耳朵')+slider('bodyW','身体')+slider('eyeSize','眼睛')+action('proportion','还原体型');
      case '外观':return color('fur','主体色')+color('bib','拼色')+color('eye','眼睛')+slider('headSize','头部')+action('photo','上传图片吸色');
      case '长毛': {
        const notes={
          velvet:'顺滑的脸颊线条和缎面柔光，尾巴轮廓干净。',
          fluffy:'柔绒层层铺开，胸前围脖和尾巴更蓬松。',
          cards:'毛束沿脸颊和背部生长，尾尖保留手绘笔触。'
        };
        return heading('毛发长度')+choices('length',{auto:'随花色',short:'短毛',long:'长毛'})+
          heading('毛发渲染风格')+choices('furStyle',furStyles,d.length==='long'?d.furStyle:null)+
          (d.length==='long'?'<p>'+notes[d.furStyle]+'</p>'+heading('毛束质感')+choices('groom',{smooth:'柔顺',soft:'轻绒',plush:'蓬松'})+heading('分区毛量')+slider('volume','脸颊',50,150)+slider('chest','胸前围脖',50,150)+slider('ruff','侧腹与背部',50,150)+slider('tail','尾巴',50,150)+slider('crownFur','头顶绒毛',50,150)+action('groom','还原毛量'):'<p>选择任一风格开启长毛，保留上次的分区毛量。</p>');
      }
      case '花色':return heading('瞳孔形状')+choices('eyeStyle',{auto:'默认',round:'圆瞳',slit:'竖瞳',ring:'圆环',star:'星星',sleepy:'慵懒'})+heading('眼睛颜色')+choices('eyeColor',{auto:'随花色',gold:'金色',emerald:'翠绿',blue:'海蓝',odd:'异瞳',violet:'紫罗兰'})+heading('自定义毛色')+choices('pattern',{...Object.fromEntries(Object.entries(D.portraits).map(([id,p])=>[id,p.name])),cranberry:'莓果',ribbon:'草莓',taro:'香芋',floss:'棉花糖',frost:'初雪',plain:'纯色',tabby:'虎斑',spots:'斑点',points:'重点色',tuxedo:'奶牛',shaded:'渐层',calicoPatches:'三花',vanCap:'梵花'},d.coat==='custom'?d.pattern:'')+color('fur','底毛')+color('bib','胸口')+color('stripe','花纹')+(['cranberry','ribbon','taro','floss','frost'].includes(d.pattern)?color('eye','瞳孔'):'')+action('photo','上传图片吸色');
      case '手绘':return uv.markup()+pickColor()+slider('width','笔宽',2,100,brush.width,'px')+
        slider('hardness','硬度',0,100,brush.hardness)+slider('opacity','不透明度',1,100,brush.opacity)+
        uv.files()+action('clean','清空全部手绘')+
        '<p>在贴图或左侧小猫身上落笔。拖动空白处转动小猫，抓手可平移画板。对称时两条前腿联动，尾巴单独绘制。导出只包含当前部位的透明笔迹。</p>';
      case '配饰':return kbd()?mugControls()+heading('底座挂件')+choices('charm',{none:'无',prism:'浮光水晶',coffee:'咖啡甜点',dessert:'樱花甜点',bow:'蝴蝶结',paw:'肉垫',matcha:'茶叶',strawberry:'草莓',fish:'小鱼'},d.charm,''):heading('选择头部配饰')+choices('hat',{none:'无',crown:'小皇冠',headphones:'耳机',...d.species==='cat'?{glasses:'金边圆镜',ribbon:'缎带发结',shades:'墨镜',beret:'贝雷帽',wizard:'魔法帽',sprout:'小芽',halo:'光环',star:'星星',fish:'小鱼'}:{}},d.hat,'');
    }
  }
  function update(redraw=false){
    engine.apply(api,d,false,true);
    $('#name').textContent=title();
    $('#detail').textContent=!kbd()&&tabs()[tab]?.[0]==='手绘'?'在小猫或 UV 图上绘制 · 拖动空白处旋转':kbd()?(d.layout==='65'?'紧凑配列':'全尺寸配列')+'  ·  '+Object.keys(d.keys).length+' 枚自定义键':(d.species==='cat'?{auto:'自然毛长',short:'短毛',long:furStyles[d.furStyle]}[d.length]+'  ·  ':'')+'拖动旋转，滚轮缩放';
    clearTimeout(saveTimer);saveTimer=setTimeout(()=>store(draft,D.encode(d)),320);
    undoState();
    if(!redraw)return;
    const list=tabs();if(tab>=list.length)tab=0;
    $('#rail').innerHTML=list.map(([name,,i],j)=>button('tab',j,'<svg viewBox="0 0 24 24"><path d="'+paths[i]+'"/></svg>'+name,tab===j)).join('');
    $('#title').textContent=list[tab][1];$('#tools').innerHTML=tools();
    deskControls.hidden=!kbd();
    if(kbd())deskControls.innerHTML=choices('layout',{65:'紧凑',104:'全键'},d.layout,'')+
      choices('leftMouse',{yes:'左手',no:'右手'},d.leftMouse?'yes':'no','')+
      button('tab',4,'<i style="background:'+(d.mugColor==='auto'||window.MaoMugs[d.mugStyle].figure?window.MaoMugs[d.mugStyle].color:d.mugColor)+'"></i>摆件',tab===4);
    const painting=list[tab][0]==='手绘';
    stage.classList.toggle('paint',painting);
    document.querySelector('main').classList.toggle('painting',painting);
    uv.mount();
  }
  function angle(i){
    view.spin=false;$('#rotate').classList.remove('on');
    view.yaw=[0,-.785,0,Math.PI/2,Math.PI,0][i]+(kbd()?Math.PI:0);
    view.pitch=i===5?-1.33:i===2?1.56:kbd()?.76:.28;
    if(i===5)scale(1.55);
    else if(view.soles)scale(1);
    view.soles=i===5;
    document.querySelectorAll('[data-angle]').forEach(b=>b.classList.toggle('on',+b.dataset.angle===i));
  }
  function scale(z){view.zoom=Math.min(2.5,Math.max(.55,z));$('#percent').textContent=Math.round(view.zoom*100)+'%'}
  function select(m){
    stopPreview();mode=view.mode=m;tab=0;
    document.body.classList.toggle('editing-keyboard',kbd());
    api.setOptions({showMouse:kbd(),showMug:kbd()});$('[data-angle="5"]').hidden=kbd();api.wakeUp();angle(0);scale(1);
    document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('on',b.dataset.mode===m));
    update(true);$('#tools').scrollTop=0;
    if(kbd()&&!matchMedia('(prefers-reduced-motion: reduce)').matches)previewKeys();
  }
  function coat(id){
    const c=apiCoats.find(c=>c.id===id);
    d.studio=null;d.coat=id;if(c){d.fur=c.fur;d.bib=c.chest||'#fffaf0';d.stripe=c.stripe||'#907c6c'}
  }
  function command(v){
    if(v==='custom'){tab=3;return}
    if(v==='photo'){$('#photo').click();return}
    if(v==='happy'){api.petHappy();return}
    if(v==='sleep'){if(api.isSleeping())api.wakeUp();else api.fastForwardToSleep(true);return}
    remember();
    switch(v){
      case 'clean':for(const field of Object.values(fields))d[field]='';loadCanvases();break;
      case 'groom':d.groom='soft';d.volume=d.ruff=d.tail=d.chest=d.crownFur=100;break;
      case 'proportion':d.headSize=d.eyeSize=d.earSize=d.bodyW=100;break;
      case 'clearKeys':d.keys={};break;
      case 'clearIcons':d.icons={};break;
      case 'random':{
        const list=kbd()?D.themes:apiCoats;
        const i=(1+Math.floor(Math.random()*(list.length-1))+(kbd()?d.theme:apiCoats.findIndex(c=>c.id===d.coat)))%list.length;
        if(kbd())Object.assign(d,D.theme(i));else coat(list[i].id);
      }
    }
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    const {mode:m,key:k,v,angle:a,scale:z,bg}=b.dataset;
    if(m){if(auto)$('#type').click();return select(m)}
    if(a)return angle(+a);
    if(z)return scale(view.zoom+.1*z);
    if(bg){
      $('#preview').className=bg;
      document.querySelectorAll('[data-bg]').forEach(x=>x.classList.toggle('on',x===b));return;
    }
    if(!k)return;
    if(k==='tab'){stopPreview();tab=+v;$('#tools').scrollTop=0}
    else if(k==='action')command(v);
    else if(k==='ink'){brush.color=v;brush.eraser=false;uv.tool('pen')}
    else if(k in brush)brush[k]=typeof brush[k]==='boolean'?v==='yes':v;
    else{
      remember();
      if(k==='theme'){Object.assign(d,D.theme(+v));previewKeys()}
      else if(k==='coat')coat(v);
      else{
        d[k]=typeof d[k]==='boolean'?v==='yes':v;
        if(k==='furStyle')d.length='long';
        if(k==='pattern'){d.coat='custom';d.studio=null;if(Object.hasOwn(D.portraits,v))Object.assign(d,D.portraitData(v))}if(k==='charm')d.ambient=true;if(k==='light')previewKeys();
      }
    }
    update(true);
  });
  $('#tools').oninput=e=>{
    const el=e.target,k=el.dataset.field;if(!k)return;
    const val=el.type==='range'?+el.value:el.value;
    if(el.type==='range')el.nextElementSibling.textContent=val+(k==='width'?'px':'%');
    if(k in brush){brush[k]=val;if(k==='color')uv.tool('pen');return}
    if(!el.dataset.edit){remember();el.dataset.edit='1'}
    d[k]=val;if(k==='shine')d.multi=false;if(['stripe','bib','fur'].includes(k)&&d.species==='cat')d.coat='custom';
    update();
  };
  $('#tools').onchange=e=>{delete e.target.dataset.edit;if(e.target.type==='color')update(true)};
  $('#photo').onchange=async e=>{
    try{
      const img=await createImageBitmap(e.target.files[0],{resizeWidth:64,resizeHeight:64});
      const c=document.createElement('canvas');c.width=c.height=64;
      const g=c.getContext('2d');g.drawImage(img,0,0);img.close();
      const pix=g.getImageData(0,0,64,64).data,bins=new Map();
      for(let i=0;i<pix.length;i+=4){
        if(pix[i+3]<128)continue;
        const id=(pix[i]>>5)*64+(pix[i+1]>>5)*8+(pix[i+2]>>5);
        const a=bins.get(id)||[0,0,0,0];for(let j=0;j<3;j++)a[j]+=pix[i+j];a[3]++;bins.set(id,a);
      }
      const cols=[...bins.values()].sort((a,b)=>b[3]-a[3]).map(a=>a.slice(0,3).map(x=>Math.round(x/a[3])));
      if(!cols.length)throw Error();
      const str=a=>'#'+a.map(x=>x.toString(16).padStart(2,'0')).join('');
      remember();d.fur=str(cols[0]);d.stripe=str(cols.find(a=>a.some((x,i)=>Math.abs(x-cols[0][i])>64))||cols[0]);
      d.bib=str(cols[0].map(x=>Math.round(x*.35+165)));if(d.species==='cat')d.coat='custom';update(true);
    }catch{notify('无法从图片提取配色')}
    e.target.value='';
  };
  $('#percent').onclick=()=>{scale(1);angle(0)};
  $('#rotate').onclick=e=>{view.spin=!view.spin;e.target.classList.toggle('on',view.spin)};
  $('#undo').onclick=()=>travel(history,future);$('#redo').onclick=()=>travel(future,history);
  const pressed=new Set(),timed=new Set();
  const sync=()=>api.setInput(new Set([...pressed,...timed]),new Set());
  const hit=code=>{timed.add(code);sync();setTimeout(()=>{timed.delete(code);sync()},142)};
  let previewTimers=[];
  function stopPreview(){previewTimers.forEach(clearTimeout);previewTimers=[]}
  function previewKeys(){
    stopPreview();
    if(auto||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    previewTimers=['KeyJ','KeyS','KeyH','KeyL','KeyM','KeyA','KeyO'].map((code,i)=>setTimeout(()=>hit(code),260+i*235));
  }
  $('#type').onclick=e=>{
    stopPreview();
    if(auto){clearInterval(auto);auto=null}
    else{let i=0;const seq='MAOTAODESK';auto=setInterval(()=>hit('Key'+seq[i++%seq.length]),228)}
    e.target.classList.toggle('on',!!auto);e.target.textContent=auto?'停止打字':'模拟打字';
  };
  window.addEventListener('keydown',e=>{
    if(pointer||e.repeat||e.target.matches?.('input,textarea,select,[contenteditable]')||$('dialog[open]'))return;
    if(uv.shortcut(e)){e.preventDefault();return}
    if(e.ctrlKey||e.metaKey){if(e.code==='KeyZ'){e.preventDefault();$(e.shiftKey?'#redo':'#undo').click()}return}
    if(!e.altKey){stopPreview();pressed.add(e.code);sync()}
  });
  window.addEventListener('keyup',e=>{pressed.delete(e.code);sync()});
  window.addEventListener('blur',()=>{pressed.clear();sync()});
  function draw(p){
    const {last,slots}=pointer;
    function stroke(slot,mirror){
      const strokes=pointer.strokes??={};
      const line=strokes[slot]??=createMaoStroke(canvases[slot],brush);
      const x=q=>(mirror?(1.5-q.u)%1:q.u)*512;
      const from=last?.slot===p.slot?last:p;
      const aspect=slot==='body'?api.bodyBrushAspect(p.u,p.v):1;
      line(x(from),from.v*512,x(p),p.v*512,aspect);
      slots.add(slot);
    }
    stroke(p.slot,false);
    if(brush.mirror&&p.slot!=='tail'){
      const other={armL:'armR',armR:'armL'}[p.slot];
      stroke(other||p.slot,true);
      if(other)api.setLivePaintCanvas(other,canvases[other]);
    }
    pointer.last=p;api.setLivePaintCanvas(p.slot,canvases[p.slot]);
    uv.render();
  }
  function finishPaint(e){
    if(!pointer||pointer.id!==e.pointerId)return;
    for(const slot of pointer.slots)d[fields[slot]]=canvases[slot].toDataURL();
    pointer=null;update();uv.render();
  }
  function keyPaint(k){
    if(tab!==2&&tab!==3)return;
    if(tab===2&&brush.tool==='drop'){brush.color='#'+k.base.getHexString();update(true);return}
    remember();
    if(tab===3){
      if(brush.icon==='erase')delete d.icons[k.code];else d.icons[k.code]=brush.icon;
    }else if(brush.tool==='erase')delete d.keys[k.code];
    else if(brush.tool==='row'){for(const other of engine.keys())if(other.row===k.row)d.keys[other.code]=brush.color}
    else d.keys[k.code]=brush.color;
    update();
  }
  stage.onpointerdown=e=>{
    if(pointer||e.button!==0)return;
    stopPreview();e.stopPropagation();
    stage.setPointerCapture(e.pointerId);view.spin=false;$('#rotate').classList.remove('on');
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:view.yaw,pitch:view.pitch,slots:new Set()};
    if(stage.classList.contains('paint')&&uv.canPaint()&&!loading.size){
      const p=engine.pick(e,false);if(p){remember();uv.hover(p,true);draw(p)}
    }
  };
  stage.onpointermove=e=>{
    if(stage.classList.contains('paint')&&uv.canPaint()&&(!pointer||pointer.slots.size)){
      const p=engine.pick(e,false);uv.hover(p,!!pointer);
      if(pointer?.id===e.pointerId){if(p)draw(p);else pointer.last=null}
      return;
    }
    if(pointer?.id!==e.pointerId)return;
    const x=e.clientX-pointer.x,y=e.clientY-pointer.y;
    if(Math.hypot(x,y)<4&&!pointer.drag)return;
    pointer.drag=true;view.yaw=pointer.yaw-x*.009;view.pitch=Math.min(1.56,Math.max(kbd()?-.28:-1.55,pointer.pitch+y*.007));
    document.querySelectorAll('[data-angle]').forEach(b=>b.classList.remove('on'));
  };
  stage.onpointerleave=()=>uv.hover();
  stage.onlostpointercapture=stage.onpointercancel=stage.onpointerup=e=>{
    if(pointer?.id!==e.pointerId)return;
    if(pointer.slots.size){
      finishPaint(e);
    }else if(!pointer.drag&&e.type==='pointerup'){
      const k=engine.pick(e,true);
      if(k){if(kbd())keyPaint(k);hit(k.code)}
      else if(!kbd())api.petHappy();
    }
    pointer=null;
  };
  stage.onwheel=e=>{e.preventDefault();scale(view.zoom-Math.sign(e.deltaY)*.08)};
  stage.ondblclick=()=>{if(!stage.classList.contains('paint')&&!(kbd()&&[2,3].includes(tab)))$('#percent').click()};
  function close(){
    store(draft,D.encode(d));
    if(desktop)parent.postMessage('maotao:close',location.origin==='null'?'*':location.origin);
    else location.href='../index.html#preview';
  }
  $('#exit').onclick=close;
  $('#apply').textContent=desktop?'应用到桌宠':'应用到首屏 ↗';
  $('#apply').onclick=()=>{
    const applied=kbd()?D.withKeyboard(read(D.key,null),d,api.coats):{...d,boardOnly:false,nativeHat:false};
    if(!store(D.key,D.encode(applied)))return;
    if(desktop&&kbd())parent.postMessage({type:'maotao:keyboardApplied',layout:d.layout,leftMouse:d.leftMouse,
      mugStyle:d.mugStyle,mugColor:d.mugColor},location.origin==='null'?'*':location.origin);
    close();
  };
  function dialog(name){
    $('#dialogtitle').textContent=name;$('#content').replaceChildren();$('dialog').showModal();
  }
  function item(label,fn,parent=$('#content')){
    const el=document.createElement('button');el.textContent=label;el.onclick=fn;parent.append(el);
  }
  $('#close').onclick=()=>$('dialog').close();
  function publish(kind=mode,source=d){
    if(!window.MaoAuth){notify('账号功能尚未就绪，请稍后重试');return}
    if(loading.size||pointer){notify('请等手绘图案加载完成再发布');return}
    if($('dialog').open)$('dialog').close();
    if(source===d&&mode!==kind)select(kind);
    const data=MaoPlaza.part(source,kind);
    const name=kind==='keyboard'?D.themes[source.theme][0]:engine.coats.find(c=>c.id===source.coat)?.name||'我的小猫';
    MaoAuth.openPublish({kind,name,data,onSuccess:()=>notify('已发布，可在「我的发布」查看获赞和下载')});
  }
  const bindAccount=()=>MaoAuth.configure({
    currentKind:()=>mode,publish,
    load:work=>{
      const next=MaoPlaza.merge(d,work.data,work.kind,api.coats);
      remember();select(work.kind);restore(next);notify('已载入作品，可撤销回原草稿');
    }
  });
  if(window.MaoAuth)bindAccount();
  else window.addEventListener('maotao:auth-ready',bindAccount,{once:true});
  $('#publish').onclick=()=>publish();
  function shelf(){
    dialog('我的作品');
    const all=read(library,[]),label=kbd()?'键盘':'小猫';
    if(desktop)item(kbd()?'官网键盘 · 查看下载':'官网皮肤 · 查看下载',()=>{
      $('dialog').close();
      parent.postMessage({type:'maotao:downloads',kind:kbd()?'keyboard':'pet'},location.origin==='null'?'*':location.origin);
    });
    item('发布当前'+label+'到广场',()=>publish());
    item('我的发布 · 查看获赞与下载',()=>{
      if(!window.MaoAuth)return;
      $('dialog').close();MaoAuth.openWorks(mode);
    });
    const sub=document.createElement('p');
    sub.textContent='本机草稿 · 仅发布选中的'+label+'部分';
    $('#content').append(sub);
    item('＋ 保存当前方案到本机',()=>{
      const next=[{name:pet()+' · '+D.themes[d.theme][0],design:D.encode(d)},...all];
      if(store(library,next))shelf();
    });
    all.forEach(({name,design},i)=>{
      const row=document.createElement('div');row.className='row';$('#content').append(row);
      item(name,()=>{remember();restore(D.decode(design,api.coats));$('dialog').close()},row);
      item('发布'+label,()=>{try{publish(mode,D.decode(design,api.coats))}catch{notify('未能载入这份方案')}},row);
      item('删除',()=>{all.splice(i,1);store(library,all);shelf()},row);
    });
  }
  $('#library').onclick=shelf;
  $('#plaza').hidden=desktop;
  $('#plaza').onclick=()=>{
    if(store(draft,D.encode(d))) location.href='../plaza.html'+(kbd()?'?type=keyboard':'');
  };
  function download(name,href){const a=document.createElement('a');a.download=name;a.href=href;a.click()}
  $('#files').onclick=()=>{
    dialog('方案文件');
    item('导入本地方案',()=>$('#file').click());
    item('导出方案 · JSON',()=>{
      const url=URL.createObjectURL(new Blob([JSON.stringify(D.encode(d))],{type:'application/json'}));
      download('毛桃-'+title()+'.json',url);setTimeout(()=>URL.revokeObjectURL(url),3000);
    });
    item('导出透明预览 · PNG',()=>download(title()+'.png',api.captureSnapshot()));
    item('重置创作台',()=>{remember();restore(D.defaults());$('dialog').close()});
    item(desktop?'恢复桌宠原有设置':'恢复官网默认展示',()=>{localStorage.removeItem(D.key);close()});
  };
  $('#file').onchange=async e=>{
    try{
      const file=e.target.files[0];if(file.size>8500000)throw Error();
      const next=D.decode(JSON.parse(await file.text()),api.coats);
      remember();restore(next);$('dialog').close();notify('已载入方案');
    }catch{$('dialog').close();notify('未能读取毛桃方案，请检查文件')}
    e.target.value='';
  };
  window.addEventListener('pagehide',()=>store(draft,D.encode(d)));
  loadCanvases();select(location.hash==='#keyboard'?'keyboard':'pet');
  if(location.hash==='#pads')angle(5);
  if(location.hash==='#paint'){tab=tabs().findIndex(([name])=>name==='手绘');update(true)}
  $('[data-bg=linen]').click();
})();
