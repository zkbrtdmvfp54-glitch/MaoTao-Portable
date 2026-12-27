// Only injected on loopback. No desktop event listeners or account sessions.
(()=>{
  const post=(op,args=[])=>fetch('/lab/sandbox',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,args})})
    .then(async res=>{const data=await res.json();if(!res.ok)throw Error(data.message);return data});
  const relay=kind=>parent.postMessage({action:'lab',kind},location.origin);
  const changes=new Set();
  function emit(data){for(const cb of changes)cb(data);return data}
  window.maotao=Object.freeze({
    getMenuState:()=>post('state'),getPreferences:async()=>(await post('state')).prefs,
    reviewHistory:()=>post('history'),reviewOutfit:(tier,wear)=>post('rank',[tier,wear]),
    checkIn:(date,level)=>post('claim',[date,level]),
    wardrobeLook:(action,id,name='',expected=0)=>post('look',[action,String(id),name,expected]),
    menuCommand:cmd=>post('menu',[cmd]).then(emit),
    onMenuState:cb=>{changes.add(cb);return ()=>changes.delete(cb)},
    openReview:()=>relay('journal'),openWardrobe:()=>relay('looks'),
    closeFishing:()=>relay('close'),closeWindow:()=>relay('close')
  });
})();
