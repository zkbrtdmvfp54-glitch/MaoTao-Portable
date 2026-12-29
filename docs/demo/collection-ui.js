// Preview a pairing without writing over a visitor's saved DIY work.
export function mountCollection({COATS,switchCoat,stageViewport,catApi,showToast,reducedMotion}){
  const $=s=>document.querySelector(s);
  const rail=$('#quick-coats'),state=$('.try-state');
  const behavior=reducedMotion.matches?'instant':'smooth';
  const picks=window.MaoCollection.picks;
  let selection,controller;
  function element(tag,text){
    const node=document.createElement(tag);
    if(text)node.textContent=text;
    return node;
  }
  function cover(id,mini){
    const img=element('img');
    img.src='./assets/collection/'+id+'.webp?v=cat-2.3.1-3a1db94be5';
    img.alt='';img.draggable=false;
    img.width=mini?144:800;img.height=mini?144:720;
    if(!mini)img.loading='lazy';
    return img;
  }
  function select(id){
    state.hidden=true;
    selection=null;
    for(const button of rail.children){
      const active=button.dataset.coat===id;
      button.setAttribute('aria-pressed',String(active));
      if(active && (button.offsetLeft<rail.scrollLeft||button.offsetLeft+button.offsetWidth>rail.scrollLeft+rail.clientWidth)){
        rail.scrollTo({left:button.offsetLeft-(rail.clientWidth-button.offsetWidth)/2,behavior});
      }
    }
  }
  for(const {id,name,plus} of COATS){
    if(plus)continue;
    // The first visible group is already in the HTML for a stable first paint.
    let b=rail.querySelector('[data-coat="'+id+'"]');
    if(!b){
      b=element('button');
      b.dataset.coat=id;b.title=name;
      b.append(cover(id,true),element('span',name.replace('（毛桃）','')));
      rail.append(b);
    }
    b.disabled=!catApi;
    b.onclick=()=>switchCoat(id,{handover:true});
  }
  const arrows=[...document.querySelectorAll('.coat-picker [data-shift]')];
  const edges=()=>{
    arrows[0].disabled=rail.scrollLeft<2;
    arrows[1].disabled=rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-2;
  };
  arrows.forEach(b=>b.onclick=()=>rail.scrollBy({left:rail.clientWidth*Number(b.dataset.shift),behavior}));
  rail.addEventListener('scroll',edges,{passive:true});
  new ResizeObserver(edges).observe(rail);
  select('silvertabby');
  function edit(data){
    try{
      sessionStorage.setItem('maotao.pair',JSON.stringify(MaoDesign.encode(data)));
      location.href='./demo/creator.html?from=pair'+(data.boardOnly?'#keyboard':'');
    }catch{showToast('请允许浏览器保存本地方案后重试')}
  }
  function applied(data){
    select(data.boardOnly ? data.coat : null);
    selection=data;
    const pick=picks.find(p=>p.data.pattern===data.pattern && data.coat==='custom');
    $('#try-name').textContent=(pick?.name||COATS.find(c=>c.id===data.coat&&!c.plus)?.name||'我的小猫')+' × '+(pick?.data.theme===data.theme?pick.board:MaoDesign.themes[data.theme][0]);
    state.hidden=false;
  }
  $('#try-edit').onclick=()=>{if(selection)edit(selection)};
  $('#try-clear').onclick=()=>switchCoat('silvertabby',{restore:true});
  for(const item of picks){
    const box=element('article'),button=element('button'),art=element('span'),row=element('div');
    box.style.setProperty('--pair-bg',item.bg);
    button.className='pair-try';
    art.className='pair-art';
    art.append(cover(item.id,false));
    button.setAttribute('aria-label','试用搭配 '+item.name+' 和 '+item.board);
    button.append(art,element('strong',item.name),element('span',item.board));
    const editButton=element('button','继续 DIY');
    editButton.onclick=()=>edit(item.data);
    const launch=element('button','试用搭配');
    const play=()=>{
      if(!controller){location.href='./plaza.html#'+item.id;return}
      catApi.wakeUp();
      controller.preview(item.data);
      $('#preview').scrollIntoView({behavior,block:'start'});
      showToast('试试按键或摸摸头');
    };
    button.onclick=launch.onclick=play;
    row.append(launch,editButton);
    box.append(button,row);
    $('#collection .pair-grid').append(box);
  }
  return {select,applied,ready(value){controller=value}};
}
