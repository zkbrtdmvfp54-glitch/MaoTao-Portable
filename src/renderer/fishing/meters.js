// The two meters share the renderer's clock. Pointer input and keyboard input
// use the same cast/strike path, so a short press cannot fire two casts.
export function createMeters(engine,cast) {
  const $=id=>document.getElementById(id);
  const wait=$('wait'),reel=$('reel'),aim=$('aim'),needle=$('needle'),status=$('status');
  const zone=$('zone'),fish=$('target'),pull=reel.querySelector('.track b');
  const time=wait.querySelector('.track b'),count=$('seconds'),meter=$('progress');
  const button=$('cast'),lane=$('lane');
  let pointer=null,shown=-1,left=false;
  function fire(e) {
    if (e.type==='pointerdown' && (e.button!==0 || !e.isPrimary || engine.full || engine.pending))return;
    if (e.type==='click' && e.detail && engine.casted && !engine.full && !engine.pending)return;
    cast();
  }
  for(const el of [button,aim]) {
    el.addEventListener('pointerdown',fire);
    el.addEventListener('click',fire);
  }
  function sync(aquarium) {
    const hidden=engine.autoMode||aquarium;
    wait.hidden=hidden||engine.state!=='WAITING';
    reel.hidden=hidden||engine.state!=='BITE';
    $('catch').hidden=hidden||engine.state!=='CAUGHT_SHOW';
    const action=engine.pending||engine.full,ready=!action&&!engine.casted;
    button.hidden=!action&&!ready;
    button.textContent=engine.pending?'结算':engine.full?'整理鱼篓':'抛竿';
    button.title=action?button.textContent:'浮漂进入金色区域时按下，或按空格';
    wait.classList.toggle('hit',engine.precision&&engine.casted);
    wait.classList.toggle('blocked',!!action);
    aim.hidden=!ready;
    count.hidden=!!action;
    time.parentElement.hidden=!!action||ready;
    status.textContent=engine.pending?'上次收获待结算':engine.full?'鱼篓已满':ready?'瞄准金区':engine.precision?'精准落点':'等待上钩';
    if(!reel.hidden) {
      zone.style.width=engine.reel.barWidth+'%';
      shown=-1;
    }
    update();
  }
  function update() {
    if (!wait.hidden) {
      if (!aim.hidden) {
        needle.style.transform='translateX('+engine.aim*100+'%)';
        wait.classList.toggle('precise',engine.inTarget);
      } else if(engine.casted) {
        const f=1-engine.waitRemaining/Math.max(.01,engine.castDuration);
        time.style.transform='scaleX('+Math.max(0,Math.min(1,f))+')';
      }
      const seconds=Math.max(0,Math.ceil(engine.waitRemaining));
      if(seconds!==shown){count.textContent=seconds+' s';shown=seconds;}
    } else if(!reel.hidden) {
      const r=engine.reel;
      // Moving by a fraction of its own width keeps the zone pixel-aligned at all DPIs.
      zone.style.transform='translateX('+100*r.barPos/r.barWidth+'%)';
      fish.style.transform='translateX('+r.fishPos+'%)';
      if(Math.abs(r.fishVel)>4 && left!==(r.fishVel<0)) {
        left=r.fishVel<0;
        fish.classList.toggle('left',left);
      }
      const n=Math.max(0,Math.min(100,Math.round(100*r.progress)));
      if(n!==shown) {meter.textContent=n+'%';shown=n;}
      pull.style.transform='scaleX('+Math.max(0,r.progress)+')';
      reel.classList.toggle('aligned',r.inZone);
      reel.classList.toggle('pressed',r.holding);
      reel.classList.toggle('low',!r.inZone&&r.progress<.28);
    }
  }
  lane.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||reel.hidden)return;
    const rect=lane.getBoundingClientRect();
    const r=engine.reel, x=100*(e.clientX-rect.left)/rect.width;
    const offset=x-r.barPos-r.barWidth/2;
    // Keep the exact point the player grabbed, even near the ends of the handle.
    pointer={id:e.pointerId,origin:e.clientX,rect,offset:Math.abs(offset)<=r.barWidth/2?offset:0};
  });
  function move(e) {
    if(!pointer || e.pointerId!==pointer.id || reel.hidden)return;
    const r=engine.reel;
    if (r.pointerAim==null && Math.abs(e.clientX-pointer.origin)<5)return;
    r.pointerAim=100*(e.clientX-pointer.rect.left)/pointer.rect.width-pointer.offset;
    $('biteText').textContent='拖动绿区跟住小鱼';
  }
  function release() {
    pointer=null;
    engine.reel.pointerAim=null;
    engine.reel.holding=false;
    $('biteText').textContent='按住向右，松开向左';
  }
  return {sync,update,move,release};
}
