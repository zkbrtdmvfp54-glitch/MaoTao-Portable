import {watchGraphicsNotice} from '../pet/RenderHealth.js';
import { icon } from '../desk-ui.js';
import { catalogue } from './catalog.js';
import { skillAccount } from './account.js';
import { skillSession, byCode } from './store.js';
import { publishReminder, reminderClock } from './reminders.js';

const $=id=>document.getElementById(id);
const count=n=>Number(n||0).toLocaleString('zh-CN');
const initialHint=skillAccount.preview?'本地体验 · 只同步到此体验版':'同一账号下载后自动添加，也可输入技能码。';

function bindTabs(change){
  const tabs=[...document.querySelectorAll('.qc-tabs [role=tab]')];
  const scroller=$('qc-scroll');
  let active=0;
  function go(next,focus=false){
    if(next!==active){
      for(const [i,t] of tabs.entries()){
        t.setAttribute('aria-selected',String(i===next));
        t.tabIndex=i===next?0:-1;
        $(t.getAttribute('aria-controls')).hidden=i!==next;
      }
      scroller.scrollTop=0;
      active=next;
      change(tabs[next].id);
    }
    if(focus)tabs[next].focus({preventScroll:true});
  }
  tabs.forEach((tab,i)=>{
    tab.onclick=()=>go(i);
    tab.onkeydown=e=>{
      const n=tabs.length;
      const target=({ArrowRight:(i+1)%n,ArrowLeft:(i+n-1)%n,Home:0,End:n-1})[e.key];
      if(target===undefined)return;
      e.preventDefault();go(target,true);
    };
  });
}

function guide(){
  let timer=0,start=0;
  function stop(message='准备好就开始'){
    clearInterval(timer);timer=0;
    const el=$('breath-ring');
    if(!el)return;
    el.classList.remove('inhale');
    $('breath-text').textContent=message;
    $('breath-toggle').textContent='开始';
  }
  function tick(){
    const seconds=Math.floor((performance.now()-start)/1000);
    if(seconds>=60){stop('好啦，继续加油！');return;}
    const i=seconds%10, breatheIn=i<4;
    $('breath-ring').classList.toggle('inhale',breatheIn);
    $('breath-text').textContent=(breatheIn?'吸气 ':'呼气 ')+(breatheIn?4-i:10-i)+'  ·  第 '+(1+Math.floor(seconds/10))+'/6 轮';
  }
  function toggle(){
    if(timer){stop();return;}
    start=performance.now();$('breath-toggle').textContent='停止';
    tick();timer=setInterval(tick,200);
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  return {toggle,stop};
}
function rowMarkup(def,item){
  let info,settings;
  if(def.minutes){
    info=item.enabled?'每 '+item.minutes+' 分钟':'已暂停';
    settings='<label>间隔 <input type="number" min="1" max="180" data-setting="minutes" value="'+item.minutes+'"> 分钟</label>'+
      '<button data-preview>试一下</button><button data-toggle>'+(item.enabled?'暂停':'启用')+'</button>';
  }else if(def.id==='daily'){
    info='<span id="key-goal"></span>';
    settings='<label>每日目标 <input type="number" min="1" max="1000000" step="1" data-setting="goal" value="'+item.goal+'"> 键</label>'+
      '<progress id="goal-meter" aria-label="今日打字进度" value="0" max="'+item.goal+'"></progress><span id="goal-caption"></span>';
  }else{
    info='跟咪呼吸';
    settings='<div class="skill-breath"><span id="breath-ring">'+icon('paw')+'</span><span id="breath-text">准备好就开始</span><button id="breath-toggle">开始</button></div>';
  }
  return '<div class="skill-row" data-skill="'+def.id+'">'+
    '<button type="button" class="skill-label" aria-expanded="false" aria-controls="skill-'+def.id+'">'+
    icon(def.icon)+'<b>'+def.name+'</b><small>'+info+'</small>'+icon('arrow')+'</button>'+
    '<div id="skill-'+def.id+'" class="skill-detail" hidden><div class="skill-settings">'+settings+'</div>'+
    '<button type="button" class="skill-delete">从本机移除</button></div></div>';
}
export function createSkillMenu({api,closeCoats,setPref}){
  const rows=$('skill-rows'),breath=guide();
  let current,selected='',noteTimer,refreshTimer,goal=0,shown=false;
  function notify(message){
    clearTimeout(noteTimer);
    $('skill-status').textContent=message;
    noteTimer=setTimeout(()=>{$('skill-status').textContent=initialHint;},7200);
  }
  $('skill-status').textContent=initialHint;
  const clock=reminderClock(id=>{
    if(!current?.prefs?.standbyMode&&!current?.prefs?.privacyMode)publishReminder(id);
  });
  function daily(){
    if(!goal||!$('key-goal'))return;
    const keys=current?.stats?.keys||0;
    $('key-goal').textContent=count(keys)+' 键';
    $('goal-meter').value=keys;
    $('goal-caption').textContent=keys>=goal?'今天的目标完成啦！':'还差 '+count(goal-keys)+' 键';
  }
  function select(id){
    if(selected==='breathe'&&selected!==id)breath.stop();
    selected=id;
    for(const row of rows.children){
      const expanded=id===row.dataset.skill;
      row.querySelector('.skill-label').setAttribute('aria-expanded',String(expanded));
      row.querySelector('.skill-detail').hidden=!expanded;
      row.querySelector('.skill-delete').textContent='从本机移除';
    }
  }
  function render(list,reset){
    if(reset){selected='';clearTimeout(noteTimer);$('skill-status').textContent=initialHint;}
    clock.set(list,reset);
    breath.stop();
    rows.innerHTML=list.map(item=>rowMarkup(catalogue.find(s=>s.id===item.id),item)).join('');
    $('skill-empty').hidden=!!list.length;
    $('skill-total').textContent=list.length?' · '+list.length:'';
    goal=list.find(r=>r.id==='daily')?.goal||0;
    if($('breath-toggle'))$('breath-toggle').onclick=breath.toggle;
    select(selected);
    daily();
  }
  const session=skillSession(skillAccount,localStorage,render,notify);
  function revision(edit){
    const shelf=session.active();
    if(!shelf)return;
    try{
      edit(shelf);
      render(shelf.list(),false);
    }catch{notify('保存失败，请检查设备存储空间。');}
  }
  function add(){
    const def=byCode($('skill-code').value);
    if(!def){notify('没有找到这个技能码，请从技能广场复制。');$('skill-code').focus();return;}
    revision(s=>{
      const existing=s.list().some(r=>r.id===def.id);
      s.install(def.code);
      $('skill-code').value='';
      notify(def.name+(existing?' 已经在技能栏里了':' 已添加到本机'));
      selected=def.id;
    });
    $('skill-'+def.id)?.scrollIntoView({block:'nearest'});
  }
  $('skill-add').onclick=add;
  $('skill-code').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();add();}};
  rows.addEventListener('click',e=>{
    const button=e.target.closest('button');
    if(!button)return;
    const id=button.closest('[data-skill]').dataset.skill;
    if(button.matches('.skill-label')){
      select(selected===id?'':id);
      if(selected)$('skill-'+id).scrollIntoView({block:'nearest'});
    }else if(button.matches('[data-toggle]')){
      revision(s=>s.edit(id,{enabled:!s.list().find(r=>r.id===id).enabled}));
    }else if(button.matches('[data-preview]')){
      publishReminder(id);notify('已发出提醒，看看小猫头顶吧。');
    }else if(button.matches('.skill-delete')){
      if(button.textContent!=='确认移除'){
        button.textContent='确认移除';
        setTimeout(()=>{button.textContent='从本机移除';},3600);
        return;
      }
      revision(s=>{s.edit(id,{removed:true});selected='';notify('已移除。到广场再次下载可恢复。');});
    }
  });
  rows.addEventListener('change',e=>{
    const input=e.target;
    if(!input.matches('input[data-setting]'))return;
    const key=input.dataset.setting,id=input.closest('[data-skill]').dataset.skill;
    const value=input.valueAsNumber;
    if(!input.checkValidity()||!Number.isInteger(value)){
      input.value=session.active().list().find(r=>r.id===id)[key];
      notify('请输入 '+input.min+' 到 '+input.max+' 之间的整数。');return;
    }
    // A change fires between the pointerdown and click of the next
    // button. Preserve that button (and focus) when saving a number.
    const shelf=session.active();
    const old=shelf.list().find(r=>r.id===id);
    if(value===old[key])return;
    try{
      shelf.edit(id,{[key]:value});
      if(key==='goal'){
        goal=value;
        $('goal-meter').max=goal;
        daily();
      }else{
        clock.set(shelf.list());
        if(old.enabled)input.closest('[data-skill]').querySelector('small').textContent='每 '+value+' 分钟';
      }
      notify('已保存');
    }catch{
      input.value=old[key];
      notify('保存失败，请检查设备存储空间。');
    }
  });
  $('skill-sync').onclick=async()=>{
    if(!skillAccount.getUser()&&!skillAccount.preview){
      skillAccount.requireAuth('登录后接收在官网添加的技能。',()=>session.attach());return;
    }
    $('skill-sync').disabled=true;
    try{await session.sync(true);}finally{$('skill-sync').disabled=false;}
  };
  $('open-plaza').onclick=async()=>{
    try{
      if(api?.openSkillPlaza)await api.openSkillPlaza();
      else if(api?.openExternalUrl)await api.openExternalUrl('https://maotao-desk.top/skills.html');
      else throw Error();
    }catch{notify('未能打开技能广场，请重试。');}
  };
  bindTabs(id=>{
    closeCoats();
    shown=id==='tab-skills';
    if(!shown){breath.stop();return;}
    daily();
    session.sync(false,true);
  });
  function attach(){session.attach().catch(()=>notify('未能读取本机技能。'));}
  skillAccount.onChange(attach);
  skillAccount.ready.then(attach);
  window.addEventListener('focus',()=>session.sync(false,shown));
  window.addEventListener('online',attach);
  if(skillAccount.preview)window.addEventListener('storage',e=>{
    if(e.key!==skillAccount.preview)return;
    clearTimeout(refreshTimer);
    refreshTimer=setTimeout(()=>session.sync(true),100);
  });
  const poll=setInterval(()=>{if(!document.hidden&&shown&&!skillAccount.preview)session.sync();},45000);
  window.addEventListener('pagehide',()=>{clock.stop();clearInterval(poll);clearTimeout(refreshTimer);},{once:true});
  $('sys-listen').onchange=()=>api?.menuCommand?.({type:'toggleInput'});
  watchGraphicsNotice($('sys-render-note'));
  $('sys-render').onchange=e=>setPref('lightRenderer',e.target.checked);
  $('sys-power').onchange=e=>setPref('powerSave',e.target.checked);
  $('sys-boot').onchange=async e=>{
    try{await api.setAutostart(e.target.checked);$('sys-note').textContent='';}
    catch{$('sys-boot').checked=!!current?.prefs?.launchAtStartup;$('sys-note').textContent='未能更改开机启动。';}
  };
  $('sys-quit').onclick=()=>api?.menuCommand?.({type:'quit'});
  return {
    update(state){
      current=state;
      $('sys-listen').checked=!!state.listening;
      $('sys-render').checked=!!state.prefs.lightRenderer;
      $('sys-power').checked=!!state.prefs.powerSave;
      $('sys-boot').checked=!!state.prefs.launchAtStartup;
      $('sys-version').textContent='毛桃 v'+(state.version||'—')+(skillAccount.preview?' 体验版':'');
      if(shown)daily();
    }
  };
}
