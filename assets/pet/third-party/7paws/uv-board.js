(() => {
  'use strict';
  const parts={head:'头部',body:'身体',tail:'尾巴',armL:'左前腿',armR:'右前腿'};
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const tube=slot=>slot!=='head'&&slot!=='body';
  // All transforms use texture coordinates with an upper-left origin.
  const project=(map,u,v)=>[map.flip?1-(u-map.left)/map.width:(u-map.left)/map.width,(v-map.top)/map.height];
  function guide(ctx,slot,map,landmarks=[]){
    const {width:w,height:h}=ctx.canvas;
    const unit=w/440;
    const xy=(u,v)=>{const [x,y]=project(map,u,v);return [x*w,y*h]};
    const center=map.left+map.width/2;
    const wrap=u=>u+Math.round(center-u);
    ctx.save();
    function path(points,emphasis=false,closed=false){
      ctx.beginPath();
      for(const [u,v] of points)ctx.lineTo(...xy(u,v));
      if(closed)ctx.closePath();
      ctx.setLineDash(closed?[]:emphasis?[6*unit,4*unit]:[2*unit,4*unit]);
      ctx.lineWidth=(emphasis?3:1.8)*unit;
      ctx.strokeStyle=emphasis?'#fffaf0aa':'#fffaf044';ctx.stroke();
      ctx.lineWidth=(emphasis?1.35:.85)*unit;
      ctx.strokeStyle=emphasis?'#784422cf':'#40322165';ctx.stroke();
    }
    function label(u,v,text){
      const [x,y]=xy(wrap(u),v);
      ctx.font='550 '+12.5*unit+'px system-ui';
      const r=ctx.measureText(text).width/2+7*unit;
      if(x<r||x>w-r||y<10*unit||y>h-10*unit)return;
      ctx.fillStyle='#fffaf0e6';ctx.beginPath();
      ctx.roundRect(x-r,y-10*unit,2*r,20*unit,6*unit);ctx.fill();
      ctx.fillStyle='#583b26';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,x,y);
    }
    for(let i=0;i<16;i++){
      const u=wrap(i/16);
      path([[u,0],[u,1]],i%4===0);
    }
    for(let i=1;i<12;i++)path([[map.left,i/12],[map.left+map.width,i/12]],i===6);
    if(slot==='head'){
      for(const shape of landmarks)for(const shift of [-1,0,1]){
        path(shape.map(([u,v])=>[u+shift,v]),true,true);
      }
      label(.25,.20,'额头');label(.25,.75,'下巴');label(.75,.45,'后脑');
      if(map.width<.65){label(.09,.61,'脸颊');label(.41,.61,'脸颊')}
    }else if(slot==='body'){
      label(.25,.39,'胸口');label(.25,.76,'腹部');label(.75,.36,'后背');label(.75,.81,'尾根');
      if(map.width<.63)label(.75,.934,'后臀下缘');
    }else{
      label(center,.10,slot==='tail'?'尾尖':'腕部');
      label(center,.90,slot==='tail'?'尾根':'肩部');
      label(slot==='tail'?.08:.25,.5,'正面');
      label(slot==='tail'?.5:.75,.5,'背面');
    }
    ctx.restore();
  }
  window.MaoUV={guide,create};
  function create({api,brush,canvas,begin,move,end,clear,download,importPNG}){
    let slot='head',windowId='front',zoom=1,cx=.25,cy=.5,showGrid=true,showBase=true;
    let large=false,hand=false,drag,root,pad,map,base,marks,space=false;
    const $=s=>root.querySelector(s);
    const group=(attr,list)=>Object.entries(list).map(([k,text])=>
      '<button type="button" data-'+attr+'="'+k+'">'+text+'</button>').join('');
    const markup=()=>`<div id="uv">
      <div class="uv-tabs">${group('slot',parts)}</div>
      <div class="uv-line"><div class="uv-pills">${group('region',{front:'正面',back:'背面',all:'全图'})}</div>
        <button data-uv="less" aria-label="缩小画板">−</button><button data-uv="reset" title="复位视图"></button>
        <button data-uv="more" aria-label="放大画板">＋</button><button data-uv="large"></button></div>
      <div class="uv-paper"><canvas id="uv-board" width="1024" height="704" aria-label="UV 贴图画板"></canvas>
        <i class="uv-cursor"></i><i class="uv-cursor mirror"></i></div>
      <div class="uv-line uv-info"><button data-uv="grid">参考线</button><button data-uv="base">原花色</button>
        <span id="uv-location">512 × 512</span></div>
      <div class="uv-tabs uv-tools">${group('uv',{pen:'画笔 B',erase:'橡皮 E',hand:'抓手 H',symmetry:'对称'})}</div>
    </div>`;
    function region(id){
      windowId=id;zoom=1;cy=.5;
      cx=id==='all'?.5:id==='back'?.75:.25;
      if(slot==='tail'&&id!=='all')cx=id==='back'?.5:0;
    }
    function switchSlot(next){
      slot=next;region(tube(slot)?'all':'front');
      base=api.getBaseTextureCanvas(slot);
      marks=slot==='head'?api.getPaintLandmarks():[];
    }
    function render(){
      if(!pad?.isConnected)return;
      const width=(windowId==='all'?1:.5)/zoom;
      const height=(windowId==='all'?1:slot==='head'?.76:1)/zoom;
      cy=clamp(cy,height/2,1-height/2);
      cx=(cx+1)%1;
      map={left:cx-width/2,top:cy-height/2,width,height,flip:windowId!=='all'&&
        (slot==='body'||slot.startsWith('arm')?windowId==='front':windowId==='back')};
      const g=pad.getContext('2d'),w=pad.width,h=pad.height;
      g.clearRect(0,0,w,h);g.save();
      if(map.flip){g.translate(w,0);g.scale(-1,1)}
      for(const source of [showBase&&base,canvas(slot)]){
        if(!source)continue;
        for(let k=-1;k<=1;k++)g.drawImage(source,(k-map.left)*w/width,-map.top*h/height,w/width,h/height);
      }
      g.restore();
      if(showGrid)guide(g,slot,map,marks);
      const states={base:showBase,grid:showGrid,hand,pen:!hand&&!brush.eraser,erase:!hand&&brush.eraser,symmetry:brush.mirror};
      root.querySelectorAll('button').forEach(b=>{
        const {uv,slot:s,region:r}=b.dataset;
        if(s||r||uv in states)b.setAttribute('aria-pressed',String(s?s===slot:r?r===windowId:states[uv]));
      });
      $('[data-uv=reset]').textContent=Math.round(zoom*100)+'%';
      $('[data-uv=large]').textContent=large?'收起':'放大';
      $('[data-uv=less]').disabled=zoom<=1;
      $('[data-uv=more]').disabled=zoom>=5;
      pad.closest('main').classList.toggle('uv-large',large);
      pad.closest('main').classList.toggle('uv-hand',hand||space);
    }
    function point(e){
      const b=pad.getBoundingClientRect(),x=(e.clientX-b.left)/b.width,y=(e.clientY-b.top)/b.height;
      if(x<0||y<0||x>1||y>1)return;
      return {slot,u:((map.left+map.width*(map.flip?1-x:x))%1+1)%1,v:map.top+map.height*y};
    }
    function hover(p,drawing=false){
      if(!pad?.isConnected)return;
      if(p&&p.slot!==slot){
        if(drawing){switchSlot(p.slot);render()}else p=null;
      }
      $('#uv-location').textContent=p?'U '+p.u.toFixed(2)+'  V '+p.v.toFixed(2):'512 × 512';
      root.querySelectorAll('.uv-cursor').forEach((el,i)=>{
        const u=p&&(i?(1.5-p.u)%1:p.u);
        el.hidden=!p||hand||space||!!i&&(!brush.mirror||tube(slot));
        if(el.hidden)return;
        const [x,y]=project(map,u+Math.round(cx-u),p.v);
        const aspect=slot==='body'?api.bodyBrushAspect(p.u,p.v):1;
        el.style.cssText='left:'+x*100+'%;top:'+y*100+'%;width:'+brush.width*aspect/512/map.width*100+'%;height:'+brush.width/512/map.height*100+'%';
      });
    }
    function tool(id){
      hand=id==='hand';brush.eraser=id==='erase';
      render();hover();
    }
    function command(id){
      if(drag)return;
      if(['pen','erase','hand'].includes(id))return tool(id);
      if(id==='symmetry')brush.mirror=!brush.mirror;
      if(id==='grid')showGrid=!showGrid;
      if(id==='base')showBase=!showBase;
      if(id==='large')large=!large;
      if(id==='more'||id==='less')zoom=clamp(zoom+(id==='more'?.5:-.5),1,5);
      if(id==='reset')region(windowId);
      if(id==='clear')clear(slot);
      if(id==='export')download('毛桃-'+parts[slot]+'-UV.png',canvas(slot).toDataURL());
      if(id==='import')$('#uv-input').click();
      render();hover();
    }
    function mount(){
      root=document.getElementById('tools');pad=$('#uv-board');
      if(!pad){document.querySelector('main').classList.remove('uv-large','uv-hand');return}
      base=api.getBaseTextureCanvas(slot);marks=slot==='head'?api.getPaintLandmarks():[];
      root.querySelectorAll('[data-uv],[data-region],[data-slot]').forEach(b=>b.onclick=()=>{
        if(drag)return;
        const {slot:s,region:r,uv}=b.dataset;
        if(s)switchSlot(s);
        if(r)region(r);
        command(uv);
      });
      $('#uv-input').onchange=e=>{const f=e.target.files[0];if(f)importPNG(slot,f);e.target.value=''};
      pad.onpointerdown=e=>{
        if(drag||e.button!==0)return;
        const p=point(e);if(!p)return;
        const pan=space||hand;
        if(!pan&&!begin(e,p))return;
        pad.setPointerCapture(e.pointerId);
        drag={id:e.pointerId,x:e.clientX,y:e.clientY,cx,cy,pan};hover(p);
      };
      pad.onpointermove=e=>{
        if(drag&&drag.id!==e.pointerId)return;
        const p=point(e);hover(p);
        if(!drag)return;
        if(drag.pan){
          cx=drag.cx-(e.clientX-drag.x)/pad.clientWidth*map.width*(map.flip?-1:1);
          cy=drag.cy-(e.clientY-drag.y)/pad.clientHeight*map.height;render();
        }else move(p);
      };
      pad.onpointercancel=pad.onlostpointercapture=pad.onpointerup=e=>{
        if(drag?.id!==e.pointerId)return;
        if(!drag.pan)end(e);
        drag=null;hover();
      };
      pad.onpointerleave=()=>hover();
      pad.onwheel=e=>{e.preventDefault();command(e.deltaY>0?'less':'more')};
      render();hover();
    }
    function shortcut(e){
      if(!pad?.isConnected||e.altKey||e.ctrlKey||e.metaKey)return false;
      if(e.code==='Space'&&!e.target.matches('button:focus-visible')){space=true;render();return true}
      if(e.code==='Escape'&&large){command('large');return true}
      const id={KeyB:'pen',KeyE:'erase',KeyH:'hand'}[e.code];if(id)command(id);
      return !!id;
    }
    function release(){if(space){space=false;render()}}
    window.addEventListener('keyup',e=>{if(e.code==='Space')release()});
    window.addEventListener('blur',release);
    return {markup,mount,render,hover,shortcut,tool,canPaint:()=>!hand&&!space,
      files:()=>'<div class="uv-files">'+group('uv',{import:'导入 PNG',export:'导出笔迹',clear:'清空此处'})+'</div><input id="uv-input" type="file" accept="image/png" hidden>'};
  }
})();
