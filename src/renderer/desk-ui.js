// Compact line icons shared by the three desktop panels.
const paths = {
  wing:'M12 11C7 2 1 2 2 8c.5 3 2 4 5 5-6 4-1 11 5 3 6 8 11 1 5-3 3-1 4.5-2 5-5 1-6-5-6-10 3Zm0 0V7L9 4m3 3 3-3m-3 7v5',
  wok:'M2 12h15q-1 7-7.5 7T2 12ZM16.5 13l5-5M6 21h7M6 8q-2-1 0-4m4 5q-2-2 0-6m4 5q-2-1 0-4',
  tank:'M3 5h18v13q0 2-2 2H5q-2 0-2-2ZM2 5h20M5 9q3 2 6 0t6 0l3 .6M7 14q3-4 6-1l3-1v4l-3-1q-3 3-6-1Z',
  bath:'M2 13h20M4 13v2a5 5 0 0 0 5 5h6a5 5 0 0 0 5-5v-2M7 20l-1 2m11-2 1 2M5 13V5a3 3 0 1 1 6 0M9 6h4M11 9v1m4-1 1 1',
  treat:'M3 18 15 4l5 5L6 21zM13 7l4 4m-10 3 3 3m6-14 5 5M3 21l1-2',
  move:'M4 12h16M12 4v16M8 7l4-4 4 4m-8 10 4 4 4-4M7 8l-4 4 4 4m10-8 4 4-4 4',
  dismiss:'M6 6l12 12M18 6 6 18',
  rod:'M3 21 16 5q2-3 5 0v10m0 2a2 2 0 0 1-4 0v-1M8 15a3 3 0 1 0 4-4',
  cat:'M4 11V4l5 3q3-1 6 0l5-3v9a8 8 0 0 1-16 0z M8.5 12v1m7-1v1m-5 3 1.5 1 1.5-1',
  mouth:'M10.5 13.5 3 21 M21 9A6 6 0 1 1 9 9a6 6 0 0 1 12 0z M9.5 9c1-4 7-4.5 7.3-.8.2 2.9-3.5 3.1-3.5 1.2 M11 16l-3-3',
  tail:'M10 21a7 7 0 0 1-2-13.7C14 5.5 17 12 13 14s-5-3-2-3M10 21c14 1 11-12 9-14M15.5 4.5l2.3-.5 1-2 1 2 2.2.4-1.6 1.7.4 2.3-2-1-2.1 1 .4-2.3Z',
  face:'M2 12l2-6 3-1M22 12l-2-6-3-1 M9 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0M22 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0 M9 12q3-3 6 0',
  body:'M8 4Q12 11 16 4l6 4-3 5-2-1v9H7v-9l-2 1-3-5Z M7 18h10',
  wing:'M12 19C3 19 1 11 2 4Q11 6 12 14Q13 6 22 4C23 11 21 19 12 19ZM12 19v-6M4 12l4 2m12-2-4 2',
  aura:'M10 3c0 5-3 8-8 8 5 0 8 3 8 8 0-5 3-8 8-8-5 0-8-3-8-8z M19 2v5m-2.5-2.5h5 M18 16v6m-3-3h6',
  crown:'M3 7l5 4 4-7 4 7 5-4-2 11H5z M6 21h12',
  neck:'M10 12C3 3 2 6 3 16c.2 3 4 0 7-2m4-2c7-9 8-6 7 4-.2 3-4 0-7-2M10 11h4v4h-4z M11 15l-3 5m5-5 3 5',
  desk:'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2Z M6 9h.3m3.7 0h.3m3.5 0h.3m3.6 0h.3M6 12h.3m3.7 0h.3m3.5 0h.3m3.6 0h.3M8 15h8',
  mouse:'M12 2a7 7 0 0 1 7 7v6a7 7 0 0 1-14 0V9a7 7 0 0 1 7-7z M12 2v7M5 10h14',
  gamepad:'M7 6q-3 0-4 5l-1 5q0 5 4 2l3-3h6l3 3q4 3 4-2l-1-5q-1-5-4-5z M6 11h4m-2-2v4m8-2h.15M18 9h.15',
  mug:'M3 8h14v6a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6z M17 9h1a3.4 3.4 0 0 1 0 7h-1M7 3v2m4-2v2',
  presets:'m3 8 9-5 9 5-9 5z M3 12l9 5 9-5M3 16l9 5 9-5',
  shop:'M5 7h14l2 13H3z M8 9V6a4 4 0 0 1 8 0v3 M9.5 13q2.5 3 5 0',
  paw:'M8 14c-5 4-2 8 2 6q2-1 4 0c4 2 7-2 2-6q-4-5-8 0 M4 8a1.6 2.3 0 1 0 .01 0m5-5a1.6 2.5 0 1 0 .01 0m6 0a1.6 2.5 0 1 0 .01 0m5 5a1.6 2.3 0 1 0 .01 0',
  cursor:'M4 3l16 7-7 2 4 8-3 1-4-8-5 5z',
  paint:'M11 3a9 9 0 1 0 0 18c5 0-2-6 4-6h2c7 0 5-12-6-12zM7 10h.4m3-3h.4m4 1h.4M6 14h.4',
  timer:'M12 6a8 8 0 1 0 .01 0M9 2h6m-3 0v4m0 4v4l3 2M18 7l2-2',
  sound:'M10 17V5l10-2v12M10 17a3.5 2.7 0 1 1-7 0 3.5 2.7 0 1 1 7 0M20 15a3.5 2.7 0 1 1-7 0 3.5 2.7 0 1 1 7 0M10 9l10-2',
  screen:'M3 4h18v13H3zM8 21h8m-4-4v4',
  eye:'M2 12q10-15 20 0-10 15-20 0ZM9 12a3 3 0 1 1 6 0 3 3 0 1 1-6 0',
  out:'M5 19 19 5M6 5h13v13',
  sync:'M20 4v6h-6M4 20v-6h6M4 9a8.3 8.3 0 0 1 15.8.2M20 15a8.3 8.3 0 0 1-15.8-.2',
  sparkle:'M10 4q0 8 8 9-8 1-8 9-1-8-8-9 7-1 8-9ZM19 2v6m-3-3h6',
  exit:'M12 3v8M7.1 5.3a8.7 8.7 0 1 0 9.8 0',
  hotkey:'M9 9V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3z',
  window:'M4 4h16q1 0 1 1v14q0 1-1 1H4q-1 0-1-1V5q0-1 1-1Z M3 9h18m-12 0v11M6 6.5h.3',
  notes:'M5 3h14q2 0 2 2v10l-6 6H5q-2 0-2-2V5q0-2 2-2Z M15 21v-6h6 M7 8h9m-9 4h5',
  stats:'M5 20V9m7 11V4m7 16v-7 M3 20h18',
  magnet:'M4 4h5v9a3 3 0 0 0 6 0V4h5v9a8 8 0 0 1-16 0Z M4 8h5m6 0h5',
  moon:'M20 15A9 9 0 0 1 9 3a9.25 9.25 0 1 0 11 12Z M17 3v5m-2.5-2.5h5',
  camera:'M3 7h4l2-3h6l2 3h4v13H3z M12 9a4 4 0 1 0 .01 0',
  snow:'M12 2v20M3.34 7l17.32 10M3.34 17 20.66 7 M9 4l3 3 3-3M9 20l3-3 3 3M4 11l3-2-1-4m12 0-1 4 3 2M4 13l3 2-1 4m12 0-1-4 3-2',
  fish:'M2 12q7-11 15-2l5-3v10l-5-3Q9 23 2 12z M7 11h.1 M12 8v8',
  kitchen:'M6 12a4.5 4.5 0 0 1 1-9 6 6 0 0 1 10 0 4.5 4.5 0 0 1 1 9v8H6z M6 16h12',
  settings:'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10 M7 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0M13 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0M7 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  heart:'M12 20S2 14 2 8.5A5.25 5.25 0 0 1 12 6a5.25 5.25 0 0 1 10 2.5C22 14 12 20 12 20z',
  rotate:'M21 11c0 7-18 7-18 0S19 4 21 10M7 13l3 3-3 3',
  reset:'M4 10a8 8 0 1 1 1 7 M4 4v6h6',
  edit:'M4 16 16 4a2 2 0 0 1 4 4L8 20l-5 1z M14 6l4 4',
  arrow:'M9 6l6 6-6 6', check:'M4 12l5 5L20 6',
  volume:'M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8m3-11q6 7 0 14',
  mute:'M3 9h4l5-5v16l-5-5H3z M16 10l5 5m0-5-5 5',
  focus:'M12 3a9 9 0 1 0 .01 0 M10 8v8l6-4z',
  chords:'M3 10v4m4-8v12m5-15v18m5-14v10m4-7v4'
};
export const icon = name => '<svg class="mt-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="'+(paths[name] || paths.cat)+'"/></svg>';
export const token = '<i class="mt-token" aria-hidden="true"></i>';
export const brand = '<svg class="mt-logo" viewBox="0 0 40 40" aria-hidden="true"><path fill="currentColor" d="M4 22 6 6Q7 2 15 10a19 19 0 0 1 10 0Q34 2 34 6l2 16C38 40 2 40 4 22"/><g fill="#ffce7e"><ellipse cx="14" cy="21" rx="2.2" ry="3.6"/><ellipse cx="26" cy="21" rx="2.2" ry="3.6"/></g><path d="m17 26 3 1 3-1" fill="none" stroke="#fee2b4" stroke-width="1.6" stroke-linecap="round"/></svg>';
export function decorate(root=document) {
  root.querySelectorAll('[data-icon]').forEach(el=>{el.innerHTML=icon(el.dataset.icon)});
  root.querySelectorAll('[data-brand]').forEach(el=>{el.innerHTML=brand});
}
export function balance(el,amount) {
  if (!el) return;
  const next=Number(amount)||0;
  const prev=Number(el.dataset.balance);
  if (prev===next) return;
  el.dataset.balance=String(next);
  el.textContent=next.toLocaleString('zh-CN');
  if (!Number.isFinite(prev) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const parent=el.closest('.mt-wallet');
  if (!parent) return;
  const badge=document.createElement('span');
  badge.className='mt-change';
  badge.textContent=(next>prev?'+':'')+(next-prev);
  parent.querySelector('.mt-change')?.remove();
  parent.appendChild(badge);
  parent.classList.remove('is-changing');
  requestAnimationFrame(()=>parent.classList.add('is-changing'));
  setTimeout(()=>{badge.remove();if(!parent.querySelector('.mt-change'))parent.classList.remove('is-changing')},1450);
}

export const COATS = [
  { id: 'maotao', name: '毛桃', color: '#f3b778' },
  { id: 'silvertabby', name: '银虎斑', color: '#a8b0b8' },
  { id: 'solidblack', name: '液态黑猫', color: '#1f1f23' },
  { id: 'black', name: '奶牛猫', color: '#33363c' },
  { id: 'orange', name: '橘猫', color: '#e89d4c' },
  { id: 'bluegrey', name: '英短蓝猫', color: '#7a8796' },
  { id: 'white', name: '小白猫', color: '#f8f6f0' },
  { id: 'calico', name: '三花猫', color: '#e69b5c' },
  { id: 'siamese', name: '暹罗猫', color: '#d8c5ae' },
  { id: 'ragdoll', name: '布偶猫', color: '#ede7dc' },
  { id: 'devon', name: '德文卷毛', color: '#c4b8a6' },
  { id: 'lihua', name: '狸花猫', color: '#8f7d65' },
  { id: 'goldenshaded', name: '金渐层', color: '#deb068' },
  { id: 'silvershaded', name: '银渐层', color: '#cfd4d9' },
  { id: 'mainecoon', name: '缅因猫', color: '#9c7e63' },
  { id: 'custom', name: '我的捏猫', color: '#f2a7b8' }
];

export function coatPortrait(coat) {
  return '<img class="mt-portrait" width="32" height="32" src="wardrobe-assets/coat-'+coat.id+'.webp" alt="">';
}

export function companionCoatInfo(id) {
  return COATS.find(coat => coat.id === id) || COATS.find(coat => coat.id === 'calico');
}
