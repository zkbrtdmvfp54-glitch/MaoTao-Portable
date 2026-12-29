// One kitchen action may be in flight per window. A lost IPC response is
// retried with the same number, including after a restart. The native store
// owns products, prices and day boundaries.
export function createService(mode,api,storage=localStorage) {
  const key='maotao.pending.'+mode;
  let current=null,pending=null,flight=null;
  try{pending=JSON.parse(storage.getItem(key));}catch{}
  function run(order) {
    if(flight)return flight;
    flight=(async()=>{
      const status=await api.kitchenOrder(order);
      current=status;
      if(order) {
        pending=null;
        try{storage.removeItem(key);}catch{}
      }
      return status;
    })().finally(()=>{flight=null;});
    return flight;
  }
  async function refresh(recipes){
    const status=await run(null);
    if(!pending)return status;
    const seq=status.last?.seq||0;
    // Recover only an unsaved receipt for this exact book. A partial write
    // or an obsolete menu entry must not block the next visit to the shop.
    if(pending.seq!==seq+1 || !['finish','sell'].includes(pending.action) ||
        ![1,2,3].includes(pending.stars) || !recipes?.some(r=>r.id===pending.recipe) ||
        (pending.action==='sell'&&!sale(status,pending.recipe,pending.stars).amount)){
      pending=null;
      try{storage.removeItem(key);}catch{}
      return status;
    }
    return run(pending);
  }
  function send(action,recipe,stars) {
    if(flight||!current)throw Error('正在整理账本');
    if(pending&&(pending.action!==action||pending.recipe!==recipe||pending.stars!==stars))
      throw Error('请先重试上次操作');
    pending??={seq:(current.last?.seq||0)+1,action,recipe,stars};
    try{storage.setItem(key,JSON.stringify(pending));}catch{}
    return run(pending);
  }
  return {refresh,send,get status(){return current;},get busy(){return !!flight;},get pending(){return pending;}};
}

export function sale(status,recipe,stars) {
  const count=status?.items[recipe]?.stock[stars-1]||0;
  const amount=count?Math.max(0,Math.min(status.limit-status.earned,status.rates[stars-1])):0;
  return {count,amount};
}
