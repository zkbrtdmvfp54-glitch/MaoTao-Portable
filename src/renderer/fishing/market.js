import { orders } from './fishery.js';

export function quote(e,kind,target) {
  switch(kind) {
    case 'order': {
      const order = orders(e.log).find(o=>o.id===target);
      return order && e.log[target]>=order.goal && !e.log.claimed.includes(target)?order.coins:0;
    }
    case 'sale': {
      if (!Array.isArray(target) || !target.length) return 0;
      const ids = new Set(target);
      const stock = e.inventory.filter(f=>ids.has(f.uid) && !e.protected(f) &&
        (target.length===1 || e.canSell(f)));
      return stock.length===target.length ? stock.reduce((total,f)=>total+f.sellPrice,0) : 0;
    }
    default: return 0;
  }
}

function applyTrade(e,{kind,target,amount}) {
  switch(kind) {
    case 'order':
      e.log.claimed.push(target);
      if (e.log.claimed.length===orders(e.log).length) {
        e.rainbowBait++;
        return '委托全完成 · 下一尾必出炫彩鱼';
      }
      return `委托完成 · +${amount} 小鱼干`;
    case 'sale': {
      const ids = new Set(target);
      e.inventory = e.inventory.filter(f=>!ids.has(f.uid));
      return `售出 ${ids.size} 尾 · +${amount} 小鱼干`;
    }
  }
}

function transactionId() {
  return Array.from(crypto.getRandomValues(new Uint32Array(4)),n=>n.toString(16).padStart(8,'0')).join('');
}

// Persist the intent before crediting the shared wardrobe. If the window is
// closed between IPC and localStorage, retry the same receipt on next open.
// Only this window mutates the bag. Its clock and bag actions pause in flight.
export async function trade(e,kind,target) {
  const notify = (message,success=false) => {
    e.onUpdate({type:'TRADE',message,success});
    return success;
  };
  if (e.busy || (e.pending && kind)) return false;
  if (!e.pending) {
    e.refreshDay();
    const amount = quote(e,kind,target);
    if (!amount) return notify('当前无法结算，请重新选择');
    if (!e.api?.fishingTrade) return notify('请在桌宠中结算小鱼干');
    e.pending = {kind,target,amount,id:transactionId()};
    if (!e.save()) {
      e.pending = null;
      return notify('暂时无法存档，未结算');
    }
  }
  const tx = e.pending;
  if (!tx || !tx.amount || quote(e,tx.kind,tx.target)!==tx.amount) {
    e.pending = null;
    e.save();
    return notify('已取消无效结算');
  }
  e.busy = true;
  e.onUpdate({type:'SETTLING'});
  try {
    const [ok,balance] = await e.api.fishingTrade(tx.id,tx.amount);
    if (typeof ok!=='boolean' || !Number.isSafeInteger(balance) || balance<0) throw Error('wallet');
    e.coins = balance;
    e.pending = null;
    const message = ok ? applyTrade(e,tx) : '结算失败，请重试';
    e.refreshDay();
    e.busy = false;
    if (!e.save()) return notify('存档空间不足，请恢复空间后重新打开渔场');
    return notify(message,ok);
  } catch {
    e.busy = false;
    return notify('结算中断，点击余额重试');
  }
}
