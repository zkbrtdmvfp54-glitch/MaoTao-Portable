const HEAD_META = Object.freeze({
  toastring: { cost: 20, color: '#e8c66f' },
  chickenring: { cost: 20, color: '#df9b38' },
  applegreen: { cost: 20, color: '#94c845' },
  applered: { cost: 20, color: '#dc4543' },
  chestnutring: { cost: 20, color: '#9a5a37' },
  toasthood: { cost: 20, color: '#e5bb70' },
  dragonyellow: { cost: 25, color: '#e8c34c' },
  dragonpink: { cost: 25, color: '#e692b2' },
  pighood: { cost: 20, color: '#f1a7b7' },
  orangehood: { cost: 20, color: '#ef8736' },
  persimmonhood: { cost: 20, color: '#df7438' },
  trashbaghood: { cost: 20, color: '#858994' },
  carrothood: { cost: 20, color: '#e87937' }
});

const catHoods = window.CatHoods;
export const DESKTOP_HEAD_IDS = Object.freeze([...(catHoods?.DESKTOP_HEAD_IDS || [])]);

export function configureDesktopCatHoods() {
  window.CatHoodsConfig = { head: [...DESKTOP_HEAD_IDS] };
}

export function desktopHeadwearItems() {
  const names = new Map((catHoods?.LIST || []).map(item => [item.id, item.name]));
  return DESKTOP_HEAD_IDS.map(id => {
    const meta = HEAD_META[id] || { cost: 20, color: '#d8b77c' };
    return {
      id,
      name: names.get(id) || id,
      cost: meta.cost,
      defaultHex: meta.color,
      badge: '新品'
    };
  });
}

export function appendDesktopHeadwear(items) {
  const present = new Set(items.map(item => item.id));
  for (const item of desktopHeadwearItems()) {
    if (!present.has(item.id)) items.push(item);
  }
  return items;
}
