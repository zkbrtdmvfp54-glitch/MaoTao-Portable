const mb=n=>(n/1048576).toFixed(1)+' MB';

export function updateFlow(api,render){
  if(!api?.desktopUpdate)return null;
  let state={phase:'idle'},operation=0;
  const el=id=>document.getElementById(id);
  const active=()=>state.phase&&state.phase!=='idle';
  function meter(){
    const visible=state.phase==='download'||state.phase==='verify';
    el('upgrade-progress').hidden=!visible;
    if(!visible)return;
    const bar=el('upgrade-bar'),bytes=state.received||0;
    if(state.total){
      bar.max=state.total;
      bar.value=Math.min(state.total,bytes);
      el('upgrade-percent').textContent=Math.min(100,Math.floor(bytes*100/state.total))+'%';
    }else{
      bar.removeAttribute('value');
      el('upgrade-percent').textContent=mb(bytes);
    }
    el('upgrade-bytes').textContent=state.demo?'本地测试文件':mb(bytes)+(state.total?' / '+mb(state.total):'');
  }
  function set(report){
    if(!report||typeof report.phase!=='string')return;
    const repaint=report.phase!==state.phase||report.demo!==state.demo||report.version!==state.version;
    state=report;
    if(repaint)render();else meter();
  }
  async function send(op,version=''){
    const id=++operation;
    if(op==='download'||op==='install')set({phase:op==='download'?'connect':'install',version,demo:state.demo});
    try{
      const report=await api.desktopUpdate(op,version);
      if(id===operation)set(report);
    }catch(e){
      if(id===operation&&op!=='status')set({phase:'error',version,demo:state.demo,message:'更新服务暂不可用，请重试。'});
    }
  }
  api.onUpdateProgress?.(set);
  void send('status');
  function paint(button,hide,check){
    meter();
    if(!active())return false;
    const {phase,version,demo,message}=state;
    const label=demo?'本地演练 · ':'';
    const [title,desc]=({
      connect:['准备下载','正在确认当前系统的版本和签名。'],
      download:['正在下载','可以收起面板，下载会在后台继续。'],
      verify:['正在验签','正在核对安装包、签名和版本号。'],
      ready:['签名验证通过',demo?'下一步仅演练安装确认，不会重启或覆盖正式版。':'v'+version+' 已准备好。请先保存正在进行的游戏和创作，安装后会重启毛桃。'],
      install:['正在处理',demo?'正在重新核验测试包。':'即将关闭毛桃并开始安装。'],
      practice:['演练完成','已通过签名和版本复核。没有安装文件，当前版本保持不变。'],
      error:['更新未完成',message||'请检查网络后重试。']
    })[phase]||['版本更新',''];
    el('update-title').textContent=label+title;
    el('update-message').textContent=desc;
    if(phase==='ready'){
      button(demo?'模拟确认安装':'安装并重启','primary',()=>send('install',version));
      button('稍后','secondary',hide);
      button('丢弃','secondary',()=>send('cancel'));
    }else if(['connect','download','verify'].includes(phase)){
      button('后台下载','primary',hide);
      button('取消','secondary',()=>send('cancel'));
    }else if(phase==='error'){
      button('重试','primary',()=>send('download',version));
      button('重新检查','secondary',async()=>{await send('cancel');check();});
    }else if(phase==='practice'){
      el('update-release').hidden=true;
      button('完成','primary',()=>{hide();void send('cancel');});
    }
    return true;
  }
  return {active,paint,download:v=>send('download',v),get demo(){return state.demo;}};
}
