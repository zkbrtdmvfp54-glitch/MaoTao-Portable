// Shared SVG preview renderer matching Keyboard Cat's menu cards.

const COATS = {
  silvertabby: { fur: '#d2d7dd', pat: '#434952', calico: '#262426', chest: '#fafbfc', inner: '#edb9bf', nose: '#db9396', eyeL: '#d8b042', eyeR: '#d8b042', tabby: true, lightMuzzle: true, lightBib: true, showInnerEar: true, showNoseMouth: true, blushOn: true },
  solidblack: { fur: '#151515', pat: '#3a3538', calico: '#262426', chest: '#262626', inner: '#2b2426', nose: '#151515', eyeL: '#eab838', eyeR: '#eab838' },
  black: { fur: '#faf7f0', pat: '#1b1a1c', calico: '#e48b3b', chest: '#faf7f0', inner: '#4a4548', nose: '#d89498', eyeL: '#edae42', eyeR: '#edae42', tuxedo: true, lightBib: true, showInnerEar: true, showNoseMouth: true, blushOn: true },
  orange: { fur: '#ebb064', pat: '#c97b34', calico: '#262426', chest: '#fff8ec', inner: '#efb09e', nose: '#df918d', eyeL: '#99b854', eyeR: '#99b854', tabby: true, lightMuzzle: true, lightBib: true, showInnerEar: true, showNoseMouth: true, blushOn: true },
  bluegrey: { fur: '#8d98a6', pat: '#6f7987', calico: '#262426', chest: '#a2adb9', inner: '#cfa0a6', nose: '#b88388', eyeL: '#e59c34', eyeR: '#e59c34', showInnerEar: true, showNoseMouth: true, blushOn: true },
  white: { fur: '#faf8f2', pat: '#e0dbd0', calico: '#e48b3b', chest: '#ffffff', inner: '#f2c5bc', nose: '#dca1aa', eyeL: '#45a3dc', eyeR: '#e6b839', showInnerEar: true, showNoseMouth: true, blushOn: true },
  calico: { fur: '#faf7ef', pat: '#e48b3b', calico: '#262426', chest: '#fffaf1', inner: '#edb8a8', nose: '#d98d87', eyeL: '#e8bd37', eyeR: '#e8bd37', calicoPatches: true, lightMuzzle: true, lightBib: true, showInnerEar: true, showNoseMouth: true, blushOn: true },
  siamese: { fur: '#f0dfc4', pat: '#49332d', calico: '#262426', chest: '#fff3df', inner: '#ba8279', nose: '#9f6d5b', eyeL: '#43a7e7', eyeR: '#43a7e7', points: true, lightBib: true, showInnerEar: true, showNoseMouth: true, blushOn: true },
  ragdoll: { fur: '#fcfaf5', pat: '#5f4b41', calico: '#262426', chest: '#ffffff', inner: '#ddb8ae', nose: '#e09fa6', eyeL: '#3b8ee6', eyeR: '#3b8ee6', points: true, tuxedo: true, lightMuzzle: true, lightBib: true, longHair: true, showInnerEar: true, showNoseMouth: true, blushOn: true },
  lihua: { fur: '#947b5c', pat: '#36291e', calico: '#262426', chest: '#f2e8d8', inner: '#d9a49c', nose: '#c9847c', eyeL: '#9ac448', eyeR: '#9ac448', tabby: true, lightMuzzle: true, lightBib: true, showInnerEar: true, showNoseMouth: true, blushOn: true },
  goldenshaded: { fur: '#fdf2dc', pat: '#c98234', calico: '#262426', chest: '#fff9ed', inner: '#f0b8ae', nose: '#e0928f', eyeL: '#6fc044', eyeR: '#6fc044', shaded: true, lightMuzzle: true, lightBib: true, showInnerEar: true, showNoseMouth: true, blushOn: true },
  silvershaded: { fur: '#fafbfc', pat: '#7d8692', calico: '#262426', chest: '#ffffff', inner: '#f0bcc3', nose: '#e2989e', eyeL: '#7bc844', eyeR: '#7bc844', shaded: true, lightMuzzle: true, lightBib: true, showInnerEar: true, showNoseMouth: true, blushOn: true }
};

const DESKTOP_HOOD_PREVIEWS = {
  pighood: `<path d="M15 36c0-11 7-18 17-18s17 7 17 18" fill="none" stroke="#f1a7b7" stroke-width="6.5" stroke-linecap="round"/><path d="M20 21l-3-8 9 4m18 4 3-8-9 4" fill="$fill" stroke="#8d5261" stroke-width="1.4" stroke-linejoin="round"/><ellipse cx="32" cy="34" rx="6" ry="3.7" fill="#f6c0cb" stroke="#9c5d6b" stroke-width="1.1"/><circle cx="30" cy="34" r=".9" fill="#9c5d6b"/><circle cx="34" cy="34" r=".9" fill="#9c5d6b"/>`,
  orangehood: `<path d="M14 36c0-12 7-19 18-19s18 7 18 19" fill="none" stroke="$fill" stroke-width="7" stroke-linecap="round"/><path d="M32 18q-1-6 3-9m-3 9q-7-7-11-3m11 3q6-8 11-5" fill="none" stroke="#4f9147" stroke-width="2.6" stroke-linecap="round"/>`,
  persimmonhood: `<path d="M14 36c0-12 7-19 18-19s18 7 18 19" fill="none" stroke="$fill" stroke-width="7" stroke-linecap="round"/><path d="M32 19l-2-5m2 5 5-4m-5 4-6-3m6 3 2-6" fill="none" stroke="#4f9147" stroke-width="2.4" stroke-linecap="round"/>`,
  carrothood: `<path d="M14 36c0-12 7-19 18-19s18 7 18 19" fill="none" stroke="#e87937" stroke-width="7" stroke-linecap="round"/><path d="M32 18q-1-8 3-12m-3 12q-7-8-12-6m12 6q7-9 12-6m-12 6q-2-6-8-10" fill="none" stroke="#4f9846" stroke-width="2.5" stroke-linecap="round"/>`,
  trashbaghood: `<path d="M14 36c0-12 7-20 18-20s18 8 18 20" fill="none" stroke="#858994" stroke-width="7" stroke-linecap="round"/><path d="M25 17l3-5 4 3 4-3 4 5" fill="$fill" stroke="#4d515b" stroke-width="1.4" stroke-linejoin="round"/>`,
  toastring: `<path d="M15 36c0-10 4-14 9-14 3-7 13-7 16 0 5 0 9 4 9 14" fill="none" stroke="$fill" stroke-width="7" stroke-linecap="round"/><path d="M20 34c2-6 5-9 12-9s10 3 12 9" fill="none" stroke="#fff1cd" stroke-width="2.2" stroke-linecap="round"/>`,
  toasthood: `<path d="M15 36c0-10 4-14 9-14 3-7 13-7 16 0 5 0 9 4 9 14" fill="none" stroke="$fill" stroke-width="7" stroke-linecap="round"/><path d="M20 34c2-6 5-9 12-9s10 3 12 9" fill="none" stroke="#fff1cd" stroke-width="2.2" stroke-linecap="round"/><circle cx="23" cy="21" r="1" fill="#bc8142"/><circle cx="41" cy="21" r="1" fill="#bc8142"/>`,
  chickenring: `<path d="M14 36c0-12 7-19 18-19s18 7 18 19" fill="none" stroke="$fill" stroke-width="7" stroke-linecap="round"/><path d="M23 19q-5-7 0-9m3 8q-2-8 4-10m3 9q2-8 8-7" fill="none" stroke="#eeb64b" stroke-width="2.5" stroke-linecap="round"/>`,
  applegreen: `<path d="M14 36c0-11 7-18 18-18s18 7 18 18" fill="none" stroke="$fill" stroke-width="7" stroke-linecap="round"/><path d="M32 18q-2-7 3-10m-3 10q-6-7-11-4" fill="none" stroke="#5a8e3c" stroke-width="2.6" stroke-linecap="round"/><path d="M36 12q7-5 9 1-4 5-9-1z" fill="#75b24c" stroke="#4f7e37" stroke-width="1"/>`,
  applered: `<path d="M14 36c0-11 7-18 18-18s18 7 18 18" fill="none" stroke="$fill" stroke-width="7" stroke-linecap="round"/><path d="M32 18q-2-7 3-10m-3 10q-6-7-11-4" fill="none" stroke="#5a8e3c" stroke-width="2.6" stroke-linecap="round"/><path d="M36 12q7-5 9 1-4 5-9-1z" fill="#75b24c" stroke="#4f7e37" stroke-width="1"/>`,
  chestnutring: `<path d="M14 36c0-12 7-19 18-19s18 7 18 19" fill="none" stroke="#8e5537" stroke-width="7" stroke-linecap="round"/><path d="M17 31q6-10 15-11 10 1 15 11" fill="none" stroke="#c78a55" stroke-width="2.5" stroke-linecap="round"/><path d="M27 20q5-7 10 0" fill="none" stroke="#5d8c3d" stroke-width="2" stroke-linecap="round"/>`,
  dragonyellow: `<path d="M15 36c0-11 7-18 17-18s17 7 17 18" fill="none" stroke="$fill" stroke-width="7" stroke-linecap="round"/><path d="M20 21l-4-9 10 5m18 4 4-9-10 5" fill="$fill" stroke="#70553c" stroke-width="1.3" stroke-linejoin="round"/>`,
  dragonpink: `<path d="M15 36c0-11 7-18 17-18s17 7 17 18" fill="none" stroke="$fill" stroke-width="7" stroke-linecap="round"/><path d="M20 21l-4-9 10 5m18 4 4-9-10 5" fill="$fill" stroke="#70553c" stroke-width="1.3" stroke-linejoin="round"/>`
};

let uidCounter = 0;

export function catPreviewSvg(coatId, slot, item) {
  if (item?.id === 'none') {
    return '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="20" fill="none" stroke="#e45c6a" stroke-width="5"/><line x1="18" y1="46" x2="46" y2="18" stroke="#e45c6a" stroke-width="5" stroke-linecap="round"/></svg>';
  }
  const c = COATS[coatId] || COATS.silvertabby;
  const st = '#1c1d1a';
  const fillCol = item?.defaultHex || '#e04a42';
  const uid = ++uidCounter;
  const shdId = `p${uid}`;
  const isCoat = slot === 'coat';
  const isBust = slot === 'neck' || isCoat;
  const dy = slot === 'head' ? 9 : isCoat ? 3 : 0;

  const defs = c.shaded
    ? `<defs><linearGradient id="${shdId}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${c.pat}"/><stop offset="56%" stop-color="${c.fur}"/></linearGradient></defs>`
    : '';
  const headFill = c.shaded ? `url(#${shdId})` : c.fur;
  const earL = c.calicoPatches || c.points || c.tuxedo || c.shaded ? c.pat : c.fur;
  const earR = c.calicoPatches ? c.calico : (c.points || c.tuxedo || c.shaded ? c.pat : c.fur);

  const halo = isCoat ? '' : `<g transform="translate(0,${dy})"><path d="M16.5 23L15 10l9.5 6zM47.5 23L49 10l-9.5 6z" fill="#fff" stroke="#fff" stroke-width="4.4" stroke-linejoin="round"/><ellipse cx="32" cy="28" rx="17" ry="14.5" fill="#fff" stroke="#fff" stroke-width="4.4"/></g>`;
  const bustWhite = isBust && !isCoat ? `<path d="M16 62c1-13 5-20 16-20s15 7 16 20z" fill="#fff" stroke="#fff" stroke-width="4.4" stroke-linejoin="round"/>` : '';
  const bust = isBust ? `<path d="M16 62c1-13 5-20 16-20s15 7 16 20z" fill="${c.fur}" stroke="${st}" stroke-width="1.8"/>${c.tuxedo ? `<path d="M16 62c1-13 5-20 16-20s15 7 16 20l-6 0c-1-10-4-15-10-15s-9 5-10 15z" fill="${c.pat}"/>` : ''}${c.lightBib ? `<ellipse cx="32" cy="54" rx="10" ry="8" fill="${c.chest}"/>` : ''}` : '';

  const patterns = [
    c.calicoPatches ? `<path d="M15.5 25c1.5-6.5 7-9.5 11-7-1.8 4.8-5.5 7.2-11 7z" fill="${c.pat}"/><path d="M48.5 25c-1.5-6.5-7-9.5-11-7 1.8 4.8 5.5 7.2 11 7z" fill="${c.calico}"/>` : '',
    c.tuxedo ? `<path d="M15 26C16.2 17.5 23.2 13.5 32 13.5s15.8 4 17 12.5c-5-1.2-10-3.2-17-7.8-7 4.6-12 6.6-17 7.8z" fill="${c.pat}"/>` : '',
    c.points ? `<ellipse cx="32" cy="29.5" rx="9.5" ry="7" fill="${c.pat}" opacity="0.86"/>` : '',
    c.tabby ? `<path d="M27.2 15.8v4.6M32 15.1v5.3M36.8 15.8v4.6" stroke="${c.pat}" stroke-width="1.7" stroke-linecap="round"/><path d="M17.5 28h4M18 31h3.5M46.5 28h-4M46 31h-3.5" stroke="${c.pat}" stroke-width="1.4" stroke-linecap="round"/>` : '',
    c.lightMuzzle && !c.tuxedo && !c.points ? `<ellipse cx="32" cy="34.5" rx="8.8" ry="4.8" fill="${c.chest}" opacity="0.94"/>` : '',
    c.blushOn ? `<ellipse cx="21.2" cy="31.5" rx="3.4" ry="1.9" fill="#f3a6b2" opacity="0.58"/><ellipse cx="42.8" cy="31.5" rx="3.4" ry="1.9" fill="#f3a6b2" opacity="0.58"/>` : ''
  ].join('');

  const head = `<g transform="translate(0,${dy})">
    <path d="M16.5 23L15 10l9.5 6z" fill="${earL}" stroke="${st}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M47.5 23L49 10l-9.5 6z" fill="${earR}" stroke="${st}" stroke-width="1.8" stroke-linejoin="round"/>
    ${c.showInnerEar ? `<path d="M18 20.5L17.2 13.2l5.2 3.6z" fill="${c.inner}"/><path d="M46 20.5l.8-7.3-5.2 3.6z" fill="${c.inner}"/>` : ''}
    <ellipse cx="32" cy="28" rx="17" ry="14.5" fill="${headFill}" stroke="${st}" stroke-width="1.8"/>
    ${patterns}
    <circle cx="25.5" cy="27.5" r="3.6" fill="${c.eyeL}"/><ellipse cx="25.5" cy="27.5" rx="1.6" ry="2.2" fill="#141414"/>
    <circle cx="38.5" cy="27.5" r="3.6" fill="${c.eyeR}"/><ellipse cx="38.5" cy="27.5" rx="1.6" ry="2.2" fill="#141414"/>
    <circle cx="24.3" cy="26.3" r="1.15" fill="#fff"/><circle cx="37.3" cy="26.3" r="1.15" fill="#fff"/>
    ${c.showNoseMouth ? `<ellipse cx="32" cy="31.6" rx="2.1" ry="1.45" fill="${c.nose}"/><path d="M27.6 34.4q2.2 2.4 4.4 0q2.2 2.4 4.4 0" fill="none" stroke="${st}" stroke-width="1.35" stroke-linecap="round"/>` : ''}
  </g>`;

  let neckBack = '', neckOv = '', headOv = '';
  const id = item?.id;
  if (slot === 'neck' && id) {
    if (id === 'bell') neckOv = `<path d="M18.5 44.5c6 3.8 21 3.8 27 0" fill="none" stroke="#e04a42" stroke-width="4" stroke-linecap="round"/><circle cx="32" cy="51.5" r="5" fill="#ffda47" stroke="#2e1c0e" stroke-width="1.4"/>`;
    else if (id === 'bowtie') neckOv = `<path d="M32 48l-9.5-5v10L32 48zm0 0l9.5-5v10L32 48z" fill="${fillCol}" stroke="#331b18" stroke-width="1.4"/><circle cx="32" cy="48" r="3" fill="${fillCol}" stroke="#331b18" stroke-width="1.3"/>`;
    else if (id === 'bib') neckOv = `<path d="M21 47c0 10.5 22 10.5 22 0z" fill="${fillCol}" stroke="#4a2d33" stroke-width="1.3"/><ellipse cx="31.5" cy="52" rx="3.2" ry="1.8" fill="#fff"/>`;
    else if (id === 'lace') neckOv = `<g fill="${fillCol}" stroke="#8a7e72" stroke-width="1.2"><circle cx="20" cy="46.5" r="3.8"/><circle cx="26" cy="48.5" r="4"/><circle cx="32" cy="49.2" r="4"/><circle cx="38" cy="48.5" r="4"/><circle cx="44" cy="46.5" r="3.8"/></g>`;
    else if (id === 'pearl') neckOv = `<g fill="${fillCol}" stroke="#8a7e72" stroke-width="1.1"><circle cx="21" cy="46" r="2.5"/><circle cx="26" cy="48" r="2.6"/><circle cx="32" cy="49" r="2.8"/><circle cx="38" cy="48" r="2.6"/><circle cx="43" cy="46" r="2.5"/></g>`;
    else if (id === 'scarf') neckOv = `<path d="M17 45c6 4.5 24 4.5 30 0" fill="none" stroke="${fillCol}" stroke-width="6.5" stroke-linecap="round"/><path d="M34 46l5 13h7.5l-5-13z" fill="${fillCol}" stroke="#4a1c1a" stroke-width="1.3"/>`;
    else if (id === 'tie') neckOv = `<path d="M29.5 45.5h5l-1 4h-3z" fill="${fillCol}" stroke="#141c2c" stroke-width="1.2"/><path d="M30 49.5h4l2 10.5-4 3.5-4-3.5z" fill="${fillCol}" stroke="#141c2c" stroke-width="1.2"/>`;
    else if (id === 'omamori') neckOv = `<path d="M19 45c6 3.5 20 3.5 26 0" fill="none" stroke="#f3c44b" stroke-width="2"/><rect x="27.5" y="48.5" width="9" height="12" rx="1.6" fill="${fillCol}" stroke="#4a1417" stroke-width="1.2"/>`;
    else if (id === 'workbadge') neckOv = `<path d="M19 45c6 3.5 20 3.5 26 0" fill="none" stroke="${fillCol}" stroke-width="2"/><rect x="24.5" y="49" width="15" height="10.5" rx="1.5" fill="#fff" stroke="#2a3e54" stroke-width="1.2"/><rect x="24.5" y="49" width="15" height="3" fill="${fillCol}"/>`;
    else if (id === 'camera') neckOv = `<path d="M19 45c6 3.5 20 3.5 26 0" fill="none" stroke="${fillCol}" stroke-width="2"/><rect x="24" y="49" width="16" height="10" rx="2" fill="${fillCol}" stroke="#2e1c12" stroke-width="1.2"/><circle cx="32" cy="54.8" r="3.4" fill="#1f2630" stroke="#e6ebf0" stroke-width="1.2"/>`;
    else if (id === 'magiccape' || id === 'xmascape') neckOv = `<path d="M10 58c1-9 5-13 9-14 7 3.5 19 3.5 26 0 4 1 8 5 9 14-12 3.5-32 3.5-44 0z" fill="${fillCol}" stroke="#2b181b" stroke-width="1.4"/>`;
    else if (id === 'butterflywings') neckOv = `<path d="M22 47C15 39 5 35 4 42c-1 5 5 8 11 9-5 2-6 8-1 9 4 1 7-3 8-8z" fill="${fillCol}" stroke="#2b6794" stroke-width="1.3"/><path d="M42 47c7-8 17-12 18-5 1 5-5 8-11 9 5 2 6 8 1 9-4 1-7-3-8-8z" fill="${fillCol}" stroke="#2b6794" stroke-width="1.3"/>`;
    else if (id === 'snowwings') neckOv = `<path d="M22 47L4 31l6 12-5 3 9 5-4 6 12-5z" fill="${fillCol}" stroke="#2f72a8" stroke-width="1.2"/><path d="M42 47l18-16-6 12 5 3-9 5 4 6-12-5z" fill="${fillCol}" stroke="#2f72a8" stroke-width="1.2"/>`;
    else if (id === 'angelwings') neckOv = `<path d="M22 47C16 40 8 38 5 42c-1 2.5 2 4.5 5 5-3 1.5-2 4.5 2 5-2 1.5 0 4 4 3.5z" fill="${fillCol}" stroke="#8c7e70" stroke-width="1.3"/><path d="M42 47c6-7 14-9 17-5 1 2.5-2 4.5-5 5 3 1.5 2 4.5-2 5 2 1.5 0 4-4 3.5z" fill="${fillCol}" stroke="#8c7e70" stroke-width="1.3"/>`;
    else if (id === 'cone') { neckBack = `<ellipse cx="32" cy="46.5" rx="22.5" ry="9.5" fill="#e9e6f0" stroke="#1b1e26" stroke-width="1.4"/>`; neckOv = `<path d="M9.5 46.5A22.5 8 0 0 0 54.5 46.5A22.5 3.4 0 0 1 9.5 46.5Z" fill="#fff" stroke="#1b1e26" stroke-width="1.4"/>`; }
    else if (id === 'donut') { neckBack = `<ellipse cx="32" cy="47" rx="21.5" ry="8.5" fill="#a87a4a" stroke="#1b1e26" stroke-width="1.4"/>`; neckOv = `<path d="M10.5 47A21.5 8.5 0 0 0 53.5 47A21.5 3.2 0 0 1 10.5 47Z" fill="#c89a6a" stroke="#1b1e26" stroke-width="1.4"/>`; }
    else if (id === 'xmas_tree') neckOv = `<path d="M16 46h32l5 12H11l5-12z" fill="#1c5230" stroke="#122d1b" stroke-width="1.4" stroke-linejoin="round"/><path d="M18 45h28l3 7H15l3-7z" fill="#287344" stroke="#122d1b" stroke-width="1.3" stroke-linejoin="round"/><path d="M29 46l3 2 3-2v4l-3-2-3 2z" fill="#d9383a" stroke="#541216" stroke-width="1"/><circle cx="23" cy="52" r="1.6" fill="#ffea45"/><circle cx="41" cy="52" r="1.6" fill="#fff6c8"/>`;
  }

  if (slot === 'head' && id) {
    if (id === 'chefhat') headOv = `<path d="M22 24h20v-4c4-1 5-6 1-8-2-3-7-4-11-2-4-2-9-1-11 2-4 2-3 7 1 8z" fill="#fffdf8" stroke="#2a2420" stroke-width="1.5" stroke-linejoin="round"/><rect x="22" y="21" width="20" height="4" fill="#f1e9dc" stroke="#2a2420" stroke-width="1.3"/>`;
    else if (id === 'crown') headOv = `<path d="M22 25l2-9 5.5 4.5L32 14l2.5 6.5L40 16l2 9z" fill="${fillCol}" stroke="#7c5612" stroke-width="1.6" stroke-linejoin="round"/><circle cx="32" cy="14" r="1.8" fill="#e04d65"/>`;
    else if (id === 'headphones') headOv = `<path d="M15 35c0-11 8-18 17-18s17 7 17 18" fill="none" stroke="#242326" stroke-width="6" stroke-linecap="round"/><path d="M15 35c0-11 8-18 17-18s17 7 17 18" fill="none" stroke="${fillCol}" stroke-width="3.8" stroke-linecap="round"/><rect x="11" y="30" width="6" height="12" rx="3" fill="${fillCol}" stroke="#242326" stroke-width="1.4"/><rect x="47" y="30" width="6" height="12" rx="3" fill="${fillCol}" stroke="#242326" stroke-width="1.4"/>`;
    else if (id === 'retro') headOv = `<path d="M15 35c0-11 8-18 17-18s17 7 17 18" fill="none" stroke="#9aa4af" stroke-width="2"/><rect x="11.5" y="31" width="5.5" height="11" rx="2.5" fill="${fillCol}" stroke="#242326" stroke-width="1.4"/><rect x="47" y="31" width="5.5" height="11" rx="2.5" fill="${fillCol}" stroke="#242326" stroke-width="1.4"/>`;
    else if (id === 'xmas') headOv = `<path d="M20 24c4-11 15-15 24-9l-2 5-22 4z" fill="${fillCol}" stroke="#541a16" stroke-width="1.5"/><ellipse cx="32" cy="24" rx="14" ry="3.8" fill="#fbf9f3" stroke="#541a16" stroke-width="1.3"/><circle cx="44.5" cy="16" r="3.4" fill="#fbf9f3" stroke="#541a16" stroke-width="1.3"/>`;
    else if (id === 'xmas_star') headOv = `<path d="M20 24l12-10 12 10z" fill="#1c5230" stroke="#122d1b" stroke-width="1.4"/><path d="M23 18l9-7 9 7z" fill="#287344" stroke="#122d1b" stroke-width="1.3"/><path d="M20 24h24" stroke="#f4c443" stroke-width="2.4" stroke-linecap="round"/><polygon points="32,4 34,8.5 39,9 35,12 36.2,17 32,14.3 27.8,17 29,12 25,9 30,8.5" fill="#ffea45" stroke="#7a590c" stroke-width="1.1"/>`;
    else if (id === 'birthday') headOv = `<path d="M23 24L32 7l9 17z" fill="${fillCol}" stroke="#33404f" stroke-width="1.5"/><line x1="26" y1="18" x2="38" y2="18" stroke="#ee8fb4" stroke-width="2.5"/><circle cx="32" cy="6.5" r="2.6" fill="#f2c94c" stroke="#33404f" stroke-width="1.1"/>`;
    else if (id === 'flower') headOv = `<g transform="translate(22 25)"><circle cx="0" cy="-4.5" r="3" fill="#fff9eb" stroke="#6e552c" stroke-width="1"/><circle cx="4.3" cy="-1.4" r="3" fill="#fff9eb" stroke="#6e552c" stroke-width="1"/><circle cx="2.7" cy="3.6" r="3" fill="#fff9eb" stroke="#6e552c" stroke-width="1"/><circle cx="-2.7" cy="3.6" r="3" fill="#fff9eb" stroke="#6e552c" stroke-width="1"/><circle cx="-4.3" cy="-1.4" r="3" fill="#fff9eb" stroke="#6e552c" stroke-width="1"/><circle cx="0" cy="0" r="2.6" fill="#f6ba42"/></g>`;
    else if (id === 'glasses') headOv = `<circle cx="25.5" cy="36.5" r="5.6" fill="rgba(235,246,255,0.22)" stroke="${fillCol}" stroke-width="1.8"/><circle cx="38.5" cy="36.5" r="5.6" fill="rgba(235,246,255,0.22)" stroke="${fillCol}" stroke-width="1.8"/><path d="M31.1 35.8c.6-.8 1.2-.8 1.8 0" fill="none" stroke="${fillCol}" stroke-width="1.6"/>`;
    else if (id === 'sprout') headOv = `<path d="M32 25c0-5 1-8 1-11" stroke="#4f9549" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="26.5" cy="13.5" rx="5.5" ry="3.2" transform="rotate(-22 26.5 13.5)" fill="${fillCol}" stroke="#3e7839" stroke-width="1.3"/><ellipse cx="38" cy="14.2" rx="5" ry="2.9" transform="rotate(20 38 14.2)" fill="${fillCol}" stroke="#3e7839" stroke-width="1.3"/>`;
    else if (id === 'beret') headOv = `<path d="M32 16l2-3.5" stroke="#4a1c1a" stroke-width="2.2" stroke-linecap="round"/><ellipse cx="33" cy="21" rx="13" ry="6.2" transform="rotate(-10 33 21)" fill="${fillCol}" stroke="#4a1c1a" stroke-width="1.6"/>`;
    else if (id === 'star') headOv = `<path d="M23 21l2.2 4.4 4.8.7-3.5 3.4.8 4.8-4.3-2.3-4.3 2.3.8-4.8-3.5-3.4 4.8-.7z" fill="${fillCol}" stroke="#8a6016" stroke-width="1.3"/>`;
    else if (id === 'fish') headOv = `<ellipse cx="37" cy="45" rx="7.5" ry="3.6" fill="${fillCol}" stroke="#3a2416" stroke-width="1.4"/><polygon points="44,45 49,41.5 49,48.5" fill="${fillCol}" stroke="#3a2416" stroke-width="1.3"/><circle cx="33" cy="44.3" r="1" fill="#1c1917"/>`;
    else if (id === 'shades') headOv = `<circle cx="25" cy="36.5" r="5.8" fill="#181a1f" stroke="#262628" stroke-width="2.2"/><circle cx="39" cy="36.5" r="5.8" fill="#181a1f" stroke="#262628" stroke-width="2.2"/><line x1="30.8" y1="35.5" x2="33.2" y2="35.5" stroke="#262628" stroke-width="2.2"/>`;
    else if (id === 'wizard') headOv = `<ellipse cx="33" cy="24" rx="16" ry="4.2" transform="rotate(-8 33 24)" fill="${fillCol}" stroke="#191d36" stroke-width="1.5"/><path d="M23 23l8-15 8 2-1 14z" fill="${fillCol}" stroke="#191d36" stroke-width="1.5"/>`;
    else if (id === 'dizzy') headOv = `<ellipse cx="32" cy="14" rx="16" ry="4.5" fill="none" stroke="#ffdf40" stroke-width="1.8"/><path d="M18 11l1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.2-2.4 1.2.5-2.6-1.9-1.8 2.6-.4z" fill="${fillCol}" stroke="#7a590c" stroke-width="1"/><path d="M44 9l1.3 2.5 2.8.4-2 2 .5 2.7-2.6-1.3-2.6 1.3.5-2.7-2-2 2.8-.4z" fill="${fillCol}" stroke="#7a590c" stroke-width="1"/>`;
    else if (id === 'halo') headOv = `<ellipse cx="32" cy="13" rx="12.5" ry="4" fill="none" stroke="${fillCol}" stroke-width="3.6"/>`;
    else if (id === 'shark') headOv = `<path d="M13 38c0-13 8-22 19-22s19 9 19 22c0 6-3 10-7 12-4-12-20-12-24 0-4-2-7-6-7-12z" fill="${fillCol}" stroke="#2e4152" stroke-width="1.6"/><path d="M30 16l3-8 4 8z" fill="${fillCol}" stroke="#2e4152" stroke-width="1.4"/>`;
    else if (id === 'bunny') headOv = `<ellipse cx="23" cy="13" rx="4.2" ry="9.5" transform="rotate(-12 23 13)" fill="${fillCol}" stroke="#5c524b" stroke-width="1.5"/><ellipse cx="42" cy="16" rx="4.2" ry="9" transform="rotate(36 42 16)" fill="${fillCol}" stroke="#5c524b" stroke-width="1.5"/><path d="M15 37c0-11 7-19 17-19s17 8 17 19" fill="none" stroke="${fillCol}" stroke-width="5.5"/>`;
    else if (id === 'bear') headOv = `<circle cx="19" cy="20" r="6" fill="${fillCol}" stroke="#543215" stroke-width="1.5"/><circle cx="45" cy="20" r="6" fill="${fillCol}" stroke="#543215" stroke-width="1.5"/><path d="M15 37c0-11 7-19 17-19s17 8 17 19" fill="none" stroke="${fillCol}" stroke-width="5.5"/>`;
    else if (id === 'egg') headOv = `<path d="M14 37c-1-12 7-20 18-20s19 8 18 20" fill="none" stroke="#fffdf7" stroke-width="6.5" stroke-linecap="round"/><ellipse cx="32" cy="16" rx="8.5" ry="5.5" fill="${fillCol}" stroke="#9e6216" stroke-width="1.4"/>`;
    else if (id === 'panda') headOv = `<circle cx="19" cy="20" r="6" fill="${fillCol}"/><circle cx="45" cy="20" r="6" fill="${fillCol}"/><path d="M15 37c0-11 7-19 17-19s17 8 17 19" fill="none" stroke="#fcfbf8" stroke-width="5.5"/>`;
    else if (id === 'chick') headOv = `<circle cx="32" cy="12" r="3.4" fill="#e84a42"/><path d="M15 37c0-11 7-19 17-19s17 8 17 19" fill="none" stroke="${fillCol}" stroke-width="5.5"/><polygon points="29.5,21 34.5,21 32,24.5" fill="#f58c2c"/>`;
    else if (id === 'frog') headOv = `<circle cx="22" cy="17" r="5.5" fill="${fillCol}" stroke="#315726" stroke-width="1.4"/><circle cx="22" cy="17" r="2.5" fill="#fff"/><circle cx="42" cy="17" r="5.5" fill="${fillCol}" stroke="#315726" stroke-width="1.4"/><circle cx="42" cy="17" r="2.5" fill="#fff"/><path d="M15 37c0-11 7-19 17-19s17 8 17 19" fill="none" stroke="${fillCol}" stroke-width="5.5"/>`;
    else if (id === 'puppy') headOv = `<ellipse cx="13" cy="30" rx="4.2" ry="9" transform="rotate(14 13 30)" fill="#a46a3c" stroke="#57381f" stroke-width="1.4"/><ellipse cx="51" cy="30" rx="4.2" ry="9" transform="rotate(-14 51 30)" fill="#a46a3c" stroke="#57381f" stroke-width="1.4"/><path d="M15 37c0-11 7-19 17-19s17 8 17 19" fill="none" stroke="${fillCol}" stroke-width="5.5"/>`;
    else if (DESKTOP_HOOD_PREVIEWS[id]) headOv = DESKTOP_HOOD_PREVIEWS[id].replace(/\$fill/g, fillCol);
    else if (id === 'saltedfish') headOv = `<path d="M15 37c0-11 7-19 17-19s17 8 17 19" fill="none" stroke="${fillCol}" stroke-width="6"/><polygon points="48,24 57,17 55,25 57,32" fill="#567791" stroke="#2e4252" stroke-width="1.3"/><circle cx="25" cy="21" r="2.6" fill="#fff"/><circle cx="25" cy="21" r="1.1" fill="#1e1d20"/>`;
    else if (id === 'crystalcrown') headOv = `<path d="M22 25l3-10 4.5 5L32 12l2.5 8 4.5-5 3 10z" fill="${fillCol}" stroke="#3c789e" stroke-width="1.5"/>`;
    else if (id === 'hollybow') headOv = `<ellipse cx="26" cy="21" rx="6" ry="3.8" transform="rotate(-18 26 21)" fill="${fillCol}" stroke="#4a1416" stroke-width="1.3"/><ellipse cx="38" cy="21" rx="6" ry="3.8" transform="rotate(18 38 21)" fill="${fillCol}" stroke="#4a1416" stroke-width="1.3"/><circle cx="32" cy="21.5" r="2.2" fill="#e83b46"/>`;
    else if (id === 'heartarrow') headOv = `<line x1="8" y1="31" x2="56" y2="23" stroke="#f3c44b" stroke-width="2.4"/><polygon points="56,23 50,20 51,27" fill="#f3c44b"/><path d="M14 28c-2-3-6-2-6 1 0 3 6 7 6 7s6-4 6-7c0-3-4-4-6-1z" fill="${fillCol}" stroke="#5c1626" stroke-width="1.2"/>`;
    else if (id === 'rose') headOv = `<path d="M33 44c5 0 11 1 15 0" stroke="#468c48" stroke-width="2" fill="none"/><circle cx="48" cy="43.5" r="4.5" fill="${fillCol}" stroke="#421119" stroke-width="1.3"/>`;
  }
  const vb = isCoat ? '7 4 50 50' : '0 0 64 64';
  return `<svg viewBox="${vb}" aria-hidden="true">${defs}${bustWhite}${halo}${bust}${neckBack}${head}${neckOv}${headOv}</svg>`;
}

export function toppingIconSvg(id) {
  const icons = {
    tomato: '<circle cx="24" cy="24" r="14" fill="#d94f3f" stroke="#7d201a" stroke-width="1.8"/><circle cx="24" cy="24" r="10" fill="#e66b5c"/><circle cx="20" cy="20" r="1.6" fill="#f7dda2"/><circle cx="28" cy="22" r="1.6" fill="#f7dda2"/><circle cx="23" cy="29" r="1.6" fill="#f7dda2"/>',
    cheese: '<rect x="13" y="18" width="10" height="10" rx="2" fill="#f4d988" stroke="#9e741f" stroke-width="1.5"/><rect x="24" y="14" width="11" height="11" rx="2" fill="#fae29c" stroke="#9e741f" stroke-width="1.5"/><rect x="20" y="25" width="12" height="10" rx="2" fill="#f2cf72" stroke="#9e741f" stroke-width="1.5"/>',
    basil: '<ellipse cx="20" cy="25" rx="9" ry="5" transform="rotate(-35 20 25)" fill="#3e8e54" stroke="#1e4d2b" stroke-width="1.5"/><ellipse cx="29" cy="22" rx="9" ry="5" transform="rotate(28 29 22)" fill="#4ca664" stroke="#1e4d2b" stroke-width="1.5"/>',
    mushroom: '<path d="M12 24c0-8 5-12 12-12s12 4 12 12H12z" fill="#e7d9b9" stroke="#6e5a44" stroke-width="1.6"/><rect x="20" y="24" width="8" height="11" rx="2" fill="#d9c6a0" stroke="#6e5a44" stroke-width="1.6"/>',
    olive: '<circle cx="24" cy="24" r="11" fill="none" stroke="#362c25" stroke-width="6"/><circle cx="24" cy="24" r="11" fill="none" stroke="#54473d" stroke-width="2"/>',
    pepperoni: '<circle cx="24" cy="24" r="14" fill="#c94b3c" stroke="#6b1d15" stroke-width="1.8"/><circle cx="19" cy="19" r="2" fill="#8f291e"/><circle cx="29" cy="22" r="2.2" fill="#8f291e"/><circle cx="22" cy="29" r="1.8" fill="#8f291e"/>',
    onion: '<circle cx="24" cy="24" r="12" fill="none" stroke="#a6648b" stroke-width="3.5"/><circle cx="24" cy="24" r="7" fill="none" stroke="#c995b4" stroke-width="2.2"/>',
    pepper: '<path d="M15 28c0-9 5-14 14-14" fill="none" stroke="#46995a" stroke-width="5.5" stroke-linecap="round"/><path d="M20 33c6 0 13-5 13-13" fill="none" stroke="#e06543" stroke-width="4.5" stroke-linecap="round"/>',
    corn: '<circle cx="19" cy="20" r="4" fill="#f0ce5e" stroke="#9e7a19" stroke-width="1.2"/><circle cx="29" cy="20" r="4" fill="#f5d976" stroke="#9e7a19" stroke-width="1.2"/><circle cx="24" cy="27" r="4.2" fill="#f0ce5e" stroke="#9e7a19" stroke-width="1.2"/><circle cx="17" cy="29" r="3.6" fill="#ebd05b" stroke="#9e7a19" stroke-width="1.2"/><circle cx="31" cy="29" r="3.6" fill="#ebd05b" stroke="#9e7a19" stroke-width="1.2"/>',
    ham: '<path d="M12 20c4-6 18-6 24 0-2 10-8 14-12 14s-10-4-12-14z" fill="#e09482" stroke="#854537" stroke-width="1.6"/>',
    pineapple: '<polygon points="15,16 32,14 34,30 14,32" fill="#efc34f" stroke="#996e14" stroke-width="1.6"/><path d="M16 24h16M24 15v16" stroke="#c99524" stroke-width="1.2"/>',
    chicken: '<rect x="14" y="16" width="11" height="10" rx="3" fill="#bd8252" stroke="#633c1c" stroke-width="1.5"/><rect x="23" y="23" width="12" height="11" rx="3" fill="#cfa072" stroke="#633c1c" stroke-width="1.5"/>',
    shrimp: '<path d="M16 28c-2-8 4-15 12-15 5 0 7 4 5 7-2 2-6 1-7-2" fill="none" stroke="#e87966" stroke-width="6.5" stroke-linecap="round"/><path d="M14 28l-2 5 5-2" fill="#d45542"/>'
  };
  return `<svg viewBox="0 0 48 48" aria-hidden="true">${icons[id] || icons.tomato}</svg>`;
}

export function pizzaIconSvg(recipe, unlocked = true) {
  if (!unlocked) {
    return `<svg viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="24" r="19" fill="#d9cfc0" stroke="#9e9284" stroke-width="1.6"/>
      <circle cx="24" cy="24" r="14.5" fill="#e6ddd0" stroke="#b5aa9c" stroke-width="1.2" stroke-dasharray="3 2"/>
      <text x="24" y="29" text-anchor="middle" font-size="14" font-weight="800" fill="#8b7f72">?</text>
    </svg>`;
  }
  const toppingsMap = {
    margherita: '<circle cx="18" cy="18" r="3.4" fill="#d94f3f"/><circle cx="30" cy="20" r="3.4" fill="#d94f3f"/><circle cx="22" cy="30" r="3.4" fill="#d94f3f"/><ellipse cx="26" cy="25" rx="3.2" ry="1.8" transform="rotate(-25 26 25)" fill="#4c8c4a"/>',
    pepperoni: '<circle cx="18" cy="18" r="3.6" fill="#c73d32" stroke="#7d201a" stroke-width="1"/><circle cx="30" cy="19" r="3.6" fill="#c73d32" stroke="#7d201a" stroke-width="1"/><circle cx="24" cy="28" r="3.6" fill="#c73d32" stroke="#7d201a" stroke-width="1"/>',
    'olive-mushroom': '<circle cx="18" cy="19" r="2.8" fill="none" stroke="#362c25" stroke-width="2.4"/><circle cx="29" cy="27" r="2.8" fill="none" stroke="#362c25" stroke-width="2.4"/><circle cx="28" cy="18" r="3" fill="#e7d9b9" stroke="#6e5a44" stroke-width="1"/><circle cx="19" cy="29" r="3" fill="#e7d9b9" stroke="#6e5a44" stroke-width="1"/>',
    'rome-tomato': '<circle cx="18" cy="18" r="3.2" fill="#d94f3f"/><circle cx="29" cy="28" r="3.2" fill="#d94f3f"/><ellipse cx="27" cy="18" rx="3.5" ry="2" fill="#3e8e54"/><ellipse cx="18" cy="28" rx="3.5" ry="2" fill="#3e8e54"/>',
    'double-cheese': '<rect x="16" y="16" width="5" height="5" rx="1" fill="#fae29c"/><rect x="27" y="18" width="5" height="5" rx="1" fill="#fae29c"/><rect x="21" y="27" width="5" height="5" rx="1" fill="#fae29c"/><circle cx="24" cy="23" r="3" fill="#c73d32"/>',
    hawaiian: '<rect x="15" y="16" width="5" height="4.5" rx="1" fill="#efc34f" stroke="#a67a19" stroke-width=".9"/><rect x="27" y="18" width="5" height="4.5" rx="1" fill="#efc34f" stroke="#a67a19" stroke-width=".9"/><ellipse cx="22" cy="27" rx="3.4" ry="2.2" fill="#d98c79"/>',
    garden: '<circle cx="18" cy="19" r="3" fill="none" stroke="#4f994b" stroke-width="2.2"/><circle cx="29" cy="27" r="3" fill="none" stroke="#4f994b" stroke-width="2.2"/><circle cx="28" cy="18" r="2.6" fill="#b77b9d"/><circle cx="18" cy="29" r="2.8" fill="#d94f3f"/>',
    seafood: '<path d="M16 19c1.5-3 5-3 6 0-1 2-3.5 2-6 0z" fill="#e87966" stroke="#993d2d" stroke-width=".9"/><path d="M26 26c1.5-3 5-3 6 0-1 2-3.5 2-6 0z" fill="#e87966" stroke="#993d2d" stroke-width=".9"/><circle cx="28" cy="18" r="2" fill="#f0ce5e"/><circle cx="19" cy="28" r="2" fill="#f0ce5e"/>',
    chicken: '<rect x="16" y="16" width="5.5" height="4.5" rx="1.2" fill="#bd8252" stroke="#6b4221" stroke-width=".9"/><rect x="26" y="25" width="5.5" height="4.5" rx="1.2" fill="#bd8252" stroke="#6b4221" stroke-width=".9"/><circle cx="29" cy="18" r="2.8" fill="#9c836e"/><circle cx="18" cy="28" r="2.8" fill="#9c836e"/>',
    mexican: '<circle cx="18" cy="19" r="3.2" fill="#c73d32"/><circle cx="29" cy="27" r="3.2" fill="#c73d32"/><path d="M25 16c3-1 5 1 4 4" fill="none" stroke="#3c8a3e" stroke-width="2.2" stroke-linecap="round"/><circle cx="23" cy="24" r="2" fill="#f0ce5e"/>',
    'ham-corn': '<ellipse cx="18" cy="18" rx="3.6" ry="2.4" fill="#d98c79" stroke="#8a4d3f" stroke-width=".9"/><ellipse cx="29" cy="26" rx="3.6" ry="2.4" fill="#d98c79" stroke="#8a4d3f" stroke-width=".9"/><circle cx="28" cy="17" r="2" fill="#f0ce5e"/><circle cx="19" cy="28" r="2" fill="#f0ce5e"/>',
    'onion-pepperoni': '<circle cx="18" cy="18" r="3" fill="none" stroke="#b77b9d" stroke-width="2"/><circle cx="28" cy="27" r="3" fill="none" stroke="#b77b9d" stroke-width="2"/><circle cx="29" cy="18" r="3.2" fill="#c73d32"/><circle cx="19" cy="28" r="3.2" fill="#c73d32"/>',
    'bell-pepper': '<path d="M16 20c3-2 5 0 4 3" fill="none" stroke="#46995a" stroke-width="2.4" stroke-linecap="round"/><rect x="25" y="17" width="5" height="4.5" rx="1" fill="#bd8252"/><circle cx="22" cy="28" r="2.2" fill="#f0ce5e"/>',
    'shrimp-pineapple': '<path d="M16 19c1.5-3 5-3 6 0-1 2-3.5 2-6 0z" fill="#e87966"/><rect x="26" y="24" width="5" height="4.5" rx="1" fill="#efc34f"/><rect x="17" y="26" width="4.5" height="4" rx="1" fill="#efc34f"/>',
    supreme: '<circle cx="18" cy="18" r="3" fill="#c73d32"/><ellipse cx="29" cy="19" rx="3" ry="2" fill="#d98c79"/><circle cx="24" cy="28" r="2.6" fill="none" stroke="#362c25" stroke-width="2"/><path d="M17 28c2-2 4 0 3 3" fill="none" stroke="#46995a" stroke-width="2" stroke-linecap="round"/>',
    'creamy-chicken': '<rect x="16" y="17" width="5" height="4.5" rx="1" fill="#bd8252"/><circle cx="28" cy="19" r="2.2" fill="#f0ce5e"/><circle cx="21" cy="28" r="2.2" fill="#f0ce5e"/><circle cx="29" cy="27" r="2.8" fill="#e7d9b9"/>',
    'garlic-shrimp': '<path d="M16 19c1.5-3 5-3 6 0-1 2-3.5 2-6 0z" fill="#e87966"/><path d="M25 27c1.5-3 5-3 6 0-1 2-3.5 2-6 0z" fill="#e87966"/><ellipse cx="28" cy="18" rx="3.2" ry="1.8" fill="#3e8e54"/>',
    'tropical-feast': '<path d="M16 18c1.5-3 5-3 6 0-1 2-3.5 2-6 0z" fill="#e87966"/><rect x="26" y="17" width="5" height="4.5" rx="1" fill="#efc34f"/><ellipse cx="22" cy="28" rx="3.4" ry="2" fill="#d98c79"/><circle cx="30" cy="27" r="2" fill="#f0ce5e"/>'
  };
  return `<svg viewBox="0 0 48 48" aria-hidden="true">
    <circle cx="24" cy="24" r="19" fill="#d4924c" stroke="#2c1d13" stroke-width="1.8"/>
    <circle cx="24" cy="24" r="15.2" fill="#f3cb68" stroke="#b57128" stroke-width="1"/>
    <path d="M24 9v30M9 24h30M13.4 13.4l21.2 21.2M34.6 13.4L13.4 34.6" stroke="#d49c3b" stroke-width=".9" opacity=".55"/>
    ${toppingsMap[recipe?.id] || toppingsMap.margherita}
  </svg>`;
}
