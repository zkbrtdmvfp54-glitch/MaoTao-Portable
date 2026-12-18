import {buddyNames,drawBuddy,drawPlow,plowNames} from './snowtale-art.js';
import {plowIds,snowOptions} from './snow-festival.js';

// Draw each selector from the actual overlay paths, once, at high DPI.
function icon(width,height,scale,draw){
  const canvas=document.createElement('canvas');
  canvas.width=width*3;canvas.height=height*3;
  const ctx=canvas.getContext('2d');
  ctx.translate(1.5*width,canvas.height-4);
  ctx.scale(3*scale,-3*scale);
  draw(ctx);
  canvas.setAttribute('aria-hidden','true');
  return canvas;
}

export function bindSnowOptions(setPref) {
  const $=id=>document.getElementById(id);
  let current;
  function choice(group,name,canvas,handler) {
    const b=document.createElement('button');
    b.type='button';b.title=name;
    if(canvas)b.append(canvas);
    const label=document.createElement('span');
    label.textContent=name;b.append(label);
    b.addEventListener('click',handler);
    $(group).append(b);
    return b;
  }
  const toys=buddyNames.map((name,i)=>{
    const b=choice('snow-crew',name,icon(44,38,.73,c=>drawBuddy(c,i,0)),()=>{
      const next=current.buddies.slice();
      next[i]=(next[i]+1)%4;
      setPref('snowBuddies',next);
    });
    b.append(document.createElement('b'));
    return b;
  });
  const trucks=[...plowIds,'off'].map((id,i)=>choice('snow-trucks',plowNames[i]||'关闭',
    id==='off'?null:icon(62,31,.72,c=>drawPlow(c,i,0)),()=>setPref('snowPlow',id)));
  $('snow-sleigh').onchange=e=>setPref('snowSleigh',e.target.checked);
  function send(message){
    const channel=new BroadcastChannel('maotao.desktop.snow');
    channel.postMessage(message);
    channel.close();
  }
  $('snow-quiet').onclick=async()=>{
    send({kind:'clearPlay'});
    await setPref('snowBuddies',[0,0,0,0,0,0]);
    await setPref('snowPlow','off');
    await setPref('snowSleigh',false);
  };
  for(const event of ['sleigh','plow']){
    $('send-'+event).onclick=()=>send({kind:'launch',event});
  }
  return prefs=>{
    current=snowOptions(prefs);
    for(const [i,b] of toys.entries()){
      const n=current.buddies[i];
      b.lastChild.textContent=n||'';
      b.setAttribute('aria-pressed',String(n>0));
      b.title=buddyNames[i]+' · '+n+' 只，点击调至 '+(n+1)%4+' 只';
      b.setAttribute('aria-label',b.title);
    }
    for(const [i,b] of trucks.entries())b.setAttribute('aria-pressed',String((plowIds[i]||'off')===current.plow));
    $('snow-sleigh').checked=current.sleigh;
    $('send-sleigh').disabled=!prefs.snowEnabled||!current.sleigh;
    $('send-plow').disabled=!prefs.snowEnabled||current.plow==='off';
    const n=current.buddies.reduce((a,b)=>a+b,0);
    $('crew-count').textContent=n+' 只'+(current.sleigh?' · 雪橇':'')+(current.plow!=='off'?' · 推雪机':'');
    $('winter-tip').textContent=!prefs.snowEnabled?'开启冬日飘雪后，玩偶和车辆才会出现在桌面。':
      prefs.snowMode==='local'?'小范围优先显示能放下的玩偶，全屏可展示更多。':'在积雪上滚出两个雪球，长按拖到一起就能堆雪人。';
  };
}
