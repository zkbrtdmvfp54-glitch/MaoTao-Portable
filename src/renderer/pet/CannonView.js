import {cannonCanvas} from './PawBurst.js';
import {localStage} from './Cannon.js';

const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));

export function cannonView(stage,screen,session,onClose){
  const strip=document.getElementById('cannon-strip');
  const [fire,choose,close]=strip.querySelectorAll('button');
  const status=strip.querySelector('output');
  const local=cannonCanvas(stage);
  const listener=Promise.resolve(session.api?.onCannonDrop?.(({token,id})=>{
    if(token===session.token&&!session.closed)session.choose('drop',id);
  })).catch(()=>{});
  fire.onclick=()=>session.fire();
  choose.onclick=()=>session.choose();
  close.onclick=onClose;
  strip.hidden=false;
  let idle=false;
  function update(){
    const {shot,drag,age,reduced}=session;
    // Never send a ticket, path, or a native capability to another window.
    const active=Boolean(drag||shot);
    const frame={age,reduced,quiet:!active&&idle,aim:drag?session.sight:null};
    if(shot){
      const {start,end,launch,impact,bend,show,proxy}=shot;
      frame.shot={zoom:shot.zoom,start,end,launch,impact,bend,show,proxy,file:Boolean(shot.id),
        name:proxy?shot.name:''};
    }
    idle=!active;
    const desktop=screen?.cannon?.(frame);
    if(desktop)local.hide();
    else if(!frame.quiet)local.paint({scale:stage.clientWidth/420,frame});
    const space=session.space=desktop||localStage;
    const pad=100;
    const x=clamp(210,Math.max(pad,space.left+pad),Math.min(420-pad,space.right-pad));
    const y=space.bottom<318&&space.top<=2?6:clamp(space.bottom-60,Math.max(4,space.top+4),269);
    strip.style.left=x/4.2+'%';
    strip.style.top=y/3.4+'%';
    const label=session.label;
    if(label!==status.textContent)status.textContent=label;
    const locked=!!(session.busy||session.start);
    const firing=locked||!!(shot&&!shot.demo);
    const picking=locked||!!shot?.id||!session.canPick;
    if(fire.disabled!==firing)fire.disabled=firing;
    if(choose.disabled!==picking)choose.disabled=picking;
  }
  function destroy(){
    session.close();
    listener.then(off=>off?.());
    strip.hidden=true;
    fire.onclick=choose.onclick=close.onclick=null;
    local.destroy();
    screen?.cannon?.(null);
  }
  return {update,destroy};
}
