export function stripTransientTrial(save) {
  if (!save || typeof save !== 'object') return save;
  const clone = { ...save };
  delete clone._trial;
  return clone;
}

export function attachTransientTrial(save, trial) {
  const clean = stripTransientTrial(save);
  return trial ? { ...clean, _trial: { ...trial } } : clean;
}

export function extractTransientTrial(payload) {
  const t = payload && typeof payload === 'object' ? payload._trial : null;
  if (!t || typeof t !== 'object' || typeof t.group !== 'string' || typeof t.slot !== 'string' || typeof t.id !== 'string') {
    return null;
  }
  return {
    group: t.group,
    slot: t.slot,
    id: t.id,
    name: typeof t.name === 'string' ? t.name : t.id,
    cost: Number.isFinite(t.cost) ? t.cost : 0
  };
}

export function selectWardrobeItem({ item, group, slot, owned }) {
  if (!item || !group || !slot) return { mode: 'noop', trial: null };
  if (owned) return { mode: 'equip', trial: null };
  return {
    mode: 'trial',
    trial: {
      group,
      slot,
      id: item.id,
      name: item.name,
      cost: Number.isFinite(item.cost) ? item.cost : 0
    }
  };
}

export function confirmWardrobeTrial({ trial, coins, unlockedList }) {
  if (!trial) return { ok: false, reason: 'no_trial' };
  const owned = Array.isArray(unlockedList) && unlockedList.includes(trial.id);
  if (owned) return { ok: true, coins, unlocked: unlockedList, costPaid: 0 };
  const cost = Number.isFinite(trial.cost) ? trial.cost : 0;
  if (!Number.isFinite(coins) || coins < cost) {
    return { ok: false, reason: 'insufficient_coins', coins, cost };
  }
  return {
    ok: true,
    coins: coins - cost,
    unlocked: [...(unlockedList || []), trial.id],
    costPaid: cost
  };
}

export function createTrialBannerElement({ trial, coins, onConfirm, onCancel }) {
  if (!trial) return null;
  const canAfford = Number.isFinite(coins) && coins >= (trial.cost || 0);
  const bar = document.createElement('div');
  bar.className = 'trial-banner';
  bar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;margin:0 0 10px;border-radius:12px;background:#fff5e0;border:1px solid #f0c975;color:#4b3828;font-size:12px;font-weight:700;';

  const label = document.createElement('span');
  label.textContent = canAfford
    ? `试穿中：${trial.name}（🪙 ${trial.cost}）`
    : `试穿中：${trial.name}（🪙 ${trial.cost} · 余额不足）`;
  label.style.cssText = 'flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';

  const actions = document.createElement('span');
  actions.style.cssText = 'display:inline-flex;gap:6px;flex-shrink:0;';

  const confirmBtn = document.createElement('button');
  confirmBtn.type = 'button';
  confirmBtn.dataset.trialAction = 'confirm';
  confirmBtn.disabled = !canAfford;
  confirmBtn.textContent = canAfford ? `确认购买 (${trial.cost})` : '余额不足';
  confirmBtn.style.cssText = `padding:4px 9px;border-radius:8px;border:none;font-size:11px;font-weight:700;cursor:${canAfford ? 'pointer' : 'not-allowed'};background:${canAfford ? '#e07e26' : '#d6cfc4'};color:#fff;`;

  const cancelBtn = document.createElement('button');
  cancelBtn.type = 'button';
  cancelBtn.dataset.trialAction = 'cancel';
  cancelBtn.textContent = '取消试穿';
  cancelBtn.style.cssText = 'padding:4px 9px;border-radius:8px;border:1px solid rgba(75,56,40,0.22);background:#fff;color:#4b3828;font-size:11px;font-weight:700;cursor:pointer;';

  if (typeof onConfirm === 'function') confirmBtn.addEventListener('click', onConfirm);
  if (typeof onCancel === 'function') cancelBtn.addEventListener('click', onCancel);

  actions.append(confirmBtn, cancelBtn);
  bar.append(label, actions);
  return bar;
}
