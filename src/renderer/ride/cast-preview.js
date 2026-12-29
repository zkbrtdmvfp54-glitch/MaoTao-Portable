// Loopback fitting sheet. All illustrations are drawn from the live game atlas.
export async function showGallery(){
 const {prepare,book,cast,shadow}=window.RideGuests;
 const assets=await prepare();
 const extra={mint:['slime','薄荷芽'],fairy:['wing','棉花独角兽']};
 const list={...window.CoastDrive.critters,...extra};
 const ids=['mochi','taffy','acorn','bolt','mint','puff','lantern','bat','comet','fairy','stack','dolls'];
 const actions={slime:'跳跃',wing:'压弯',boxes:'二段跳'};
 const paper=['#ffe6c1','#ffe1ed','#f0dfc9','#cef0ed','#deefc6','#cde5ff','#ffdcbb','#ded9ff','#d0f3f5','#eedbff','#d3eaff','#ffe3d4'];
 document.title='毛桃 · 跑酷伙伴';
 const style=document.createElement('style');
 style.textContent=`
 html,body{overflow:auto;touch-action:pan-y}
 body{display:block;color:#29212b;background:#fcf7ef;height:auto;min-height:100%}
 .book{max-width:1170px;margin:auto;padding:34px 28px 48px}
 .book a,.book button{font:inherit;cursor:pointer;text-decoration:none;font-weight:700;position:static;box-shadow:none;border:0;background:none;color:inherit;padding:0}
 .book header,.book nav,.book .tools,.book .legend{display:flex;align-items:center;justify-content:space-between;gap:16px}
 .book header{border-bottom:1px solid #ddd3c6;padding-bottom:22px}
 .book h1{font-size:clamp(26px,4vw,39px);line-height:1.16;letter-spacing:-.03em;margin:6px 0 0}
 .book small{font:700 11px/1.5 monospace;letter-spacing:.12em;color:#94654b}
 .book .go,.book .toggle{border:1px solid #dacfc2;background:#fffdf8;border-radius:999px;padding:10px 17px;font-size:14px}
 .book .go{border-color:#243c39;color:#fffdf5;background:#243c39}
 .book .tools{margin:20px 0 10px;font-size:14px;color:#79685d;flex-wrap:wrap}
 .book nav{gap:9px;flex-wrap:wrap}
 .book .tiles{display:grid;grid-template-columns:repeat(4,1fr);gap:16px 14px}
 .book .tile{display:block;min-width:0;border-radius:23px;background:radial-gradient(ellipse at 50% 24%,#fff9,transparent 67%),var(--paper);overflow:hidden;text-align:center;padding:2px 10px 13px}
 .book .tile:hover,.book .tile:focus-visible{filter:none;outline:2px solid #634635;outline-offset:2px}
 .book canvas{max-width:100%;height:auto;display:block;pointer-events:none;margin:auto}
 .book .legend{margin:0 8px;gap:6px;font-size:16px}
 .book .legend span{font-size:12px;color:#6a4b45;font-weight:650;background:#fffcf5aa;border-radius:8px;padding:3px 8px}
 .book dialog{width:min(92vw,460px);border:none;padding:18px;border-radius:32px;color:#251f2a;text-align:center}
 .book dialog::backdrop{background:#2a201eb0;backdrop-filter:blur(8px)}
 .book dialog button:focus-visible,.book .toggle:focus-visible{outline:2px solid #523929}.book dialog button{background:#fff9ee;border-radius:18px;padding:9px 17px;margin:12px 4px 3px}
 .book dialog strong{font-size:22px;display:block}
 .book section{padding-top:14px}.book h2{font-size:19px;margin:17px 0 10px}.book nav.trial{justify-content:flex-start}
 @media(max-width:850px){.book .tiles{grid-template-columns:repeat(3,1fr)}}
 @media(max-width:660px){.book{padding:19px 14px}.book header{align-items:flex-start;flex-direction:column;gap:14px;padding-bottom:15px}.book .tiles{grid-template-columns:repeat(2,1fr);gap:10px}.book .tile{border-radius:16px;padding:4px 4px 10px}.book .legend{margin:0 4px;font-size:14px}.book .legend span{font-size:11px;padding:3px 5px}.book h1{font-size:30px}.book .tools{font-size:13px}.book .toggle,.book .go{font-size:13px;padding:10px 12px}}
 `;
 document.head.append(style);
 const root=document.createElement('main');root.className='book';
 root.innerHTML=`<header><div><small>MAOTAO DESK　/　RUN CLUB</small><h1>跑酷伙伴</h1></div>
 <nav><button class="toggle"></button><a class="toggle" href="./index.html">从头跑</a><a class="go" href="?trial=9000">9,000 米挑战 →</a></nav></header>
 <div class="tools"><span>点击放大，查看每个伙伴的动作</span><a href="/#games">返回技能广场</a></div><div class="tiles"></div>
 <section><h2>分段练习</h2><nav class="trial"><a class="toggle" href="?trial=900">新机关 · 900 米</a><a class="toggle" href="?trial=5500">5,500 米</a><a class="go" href="?trial=9000">9,000 米 · 5 倍速</a><a class="toggle" href="?trial=12500">12,500 米</a><a class="toggle" href="?trial=18000">18,000 米</a></nav><h2>奖励关</h2><nav class="trial"></nav></section>
 <dialog><canvas width="820" height="708"></canvas><strong></strong><button data-step="-1">上一个</button><button data-step="0">收起</button><button data-step="1">下一个</button></dialog>`;
 root.querySelector('nav.trial:last-child').replaceChildren(...window.CoastDrive.bonuses.map(mode=>{
   const el=document.createElement('a');el.className='toggle';el.href='?trial='+mode.id;el.textContent=mode.name;return el;
 }));
 document.body.replaceChildren(root);
 const panel=root.querySelector('dialog'),large=panel.querySelector('canvas'),toggle=root.querySelector('.toggle');
 const tiles=[],grid=root.querySelector('.tiles');
 let selected=0,play=!matchMedia('(prefers-reduced-motion: reduce)').matches,t=.39,prev=0;
 function pause(v){play=v;toggle.textContent=v?'暂停动作':'播放动作';if(v)requestAnimationFrame(frame)}
 toggle.onclick=()=>pause(!play);
 function zoom(i){
   selected=(i+ids.length)%ids.length;
   panel.style.background=paper[selected];
   panel.querySelector('strong').textContent=list[ids[selected]][1];
   if(!panel.open)panel.showModal();
   paint(large,selected,true);
 }
 panel.onclick=e=>{
   if(e.target===panel||e.target.dataset.step==='0')panel.close();
   else if(e.target.dataset.step)zoom(selected+(+e.target.dataset.step));
 };
 panel.onkeydown=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();zoom(selected+(e.key==='ArrowLeft'?-1:1))}};
 function paint(cv,i,big=false){
   const id=ids[i],[w,h]=book[id],c=cv.getContext('2d'),a=list[id][0];
   c.clearRect(0,0,cv.width,cv.height);
   const k=Math.min(cv.width*.91/(id==='comet'?146:w*.91),cv.height*.90/(h-14));
   const line=cv.height*(a==='wing'?.77:.89);
   const x=cv.width*(id==='comet'?.406:id==='acorn'?.46:.5);
   shadow(c,x,cv.height*.892,k*(a==='wing'?40:51),k*6.26,a==='wing'?.18:.32);
   if(!cast(c,id,t,i*.229,x,line,k))throw Error('无法读取伙伴动画 '+id);
 }
 ids.forEach((id,i)=>{
   const [kind,name]=list[id],button=document.createElement('button');
   button.className='tile';button.style.setProperty('--paper',paper[i]);button.setAttribute('aria-label','放大查看'+name);
   button.innerHTML='<canvas width="530" height="358"></canvas><span class="legend">'+name+'<span>'+actions[kind]+'</span></span>';
   button.onclick=()=>zoom(i);grid.append(button);
   tiles.push(button.firstChild);paint(button.firstChild,i);
 });
 function frame(now){
   if(!play)return;
   if(now-prev>=32){
     t+=Math.min(.08,(now-prev)/1000);prev=now;
     if(panel.open)paint(large,selected,true);
     else tiles.forEach((cv,i)=>{const b=cv.getBoundingClientRect();if(b.bottom>0&&b.top<innerHeight)paint(cv,i)});
   }
   requestAnimationFrame(frame);
 }
 pause(play);
 document.body.dataset.gallery=assets.every(Boolean)?'ready':'missing';
}
