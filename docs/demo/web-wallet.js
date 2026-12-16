// Both the home wardrobe and the island use this browser's trial wallet.
// Never send demo gains or trial equipment to a desktop account.
const KEY = 'maotao.web.wardrobe.v1';

export function readWallet() {
  try {
    const p = JSON.parse(localStorage.getItem(KEY));
    if (Number.isSafeInteger(p?.fish) && p.fish >= 0 && Array.isArray(p.unlocked)) return p;
  } catch {}
  return { fish: 30, unlocked: ['head:none','head:crown','head:headphones','neck:none','neck:bell','desk:cream','desk:matcha'], keyProg: 0, petProg: 0 };
}
export function saveWallet(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); return true; }
  catch { return false; }
}
export function watchWallet(onChange) {
  addEventListener('storage', e => {
    if (e.key === KEY || e.key === null) onChange(readWallet());
  });
}
export function creditCatch(receipt, amount) {
  const state = readWallet();
  const recent = Array.isArray(state.receipts) ? state.receipts : [];
  if (!recent.includes(receipt)) {
    state.fish += amount;
    state.receipts = [...recent.slice(-31), receipt];
    if (!saveWallet(state)) throw Error('无法保存网页小鱼干');
  }
  return [true, state.fish];
}
