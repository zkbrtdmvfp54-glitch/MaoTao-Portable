// High-craft 15-state animated chibi-mochi cat mouse cursor pack (8-frame supersampled renderer + Windows .ani encoder)

import {drawHotspot,pointerColor,pointerRim} from './kitten/pointer.js';

export const CURSOR_STATES = [
  { id: 'pointer',   ocr: 32512, name: '默认', sub: '正常选择 · 8 帧', hx: 0.14, hy: 0.14 },
  { id: 'link',      ocr: 32649, name: '链接', sub: '放大镜链接 · 8 帧', hx: 0.16, hy: 0.16 },
  { id: 'text',      ocr: 32513, name: '文本', sub: '抱杆输入 · 8 帧', hx: 0.32, hy: 0.50 },
  { id: 'busy',      ocr: 32514, name: '忙碌', sub: '花球应援 · 8 帧', hx: 0.16, hy: 0.16 },
  { id: 'work',      ocr: 32650, name: '后台', sub: '吹泡打盹 · 8 帧', hx: 0.18, hy: 0.18 },
  { id: 'help',      ocr: 32651, name: '帮助', sub: '歪头问号 · 8 帧', hx: 0.16, hy: 0.16 },
  { id: 'cross',     ocr: 32515, name: '精确', sub: '星光准星 · 8 帧', hx: 0.24, hy: 0.24 },
  { id: 'hand',      ocr: 32631, name: '手写', sub: '蜡笔手写 · 8 帧', hx: 0.20, hy: 0.72 },
  { id: 'no',        ocr: 32648, name: '禁止', sub: '委屈禁止 · 8 帧', hx: 0.50, hy: 0.50 },
  { id: 'alternate', ocr: 32516, name: '候选', sub: '摇尾候选 · 8 帧', hx: 0.16, hy: 0.16 },
  { id: 'horz',      ocr: 32644, name: '水平', sub: '叼鱼横拉 · 8 帧', hx: 0.50, hy: 0.50 },
  { id: 'vert',      ocr: 32645, name: '垂直', sub: '叼鱼竖拉 · 8 帧', hx: 0.50, hy: 0.50 },
  { id: 'dgn1',      ocr: 32642, name: '对角1', sub: '星星斜拉1 · 8 帧', hx: 0.50, hy: 0.50 },
  { id: 'dgn2',      ocr: 32643, name: '对角2', sub: '星星斜拉2 · 8 帧', hx: 0.50, hy: 0.50 },
  { id: 'move',      ocr: 32646, name: '移动', sub: '弯月移动 · 8 帧', hx: 0.50, hy: 0.50 }
];

const COAT_HEX = {
  solidblack:   { fur: '#26272e', hi: '#3f414d', eye: '#ffd447', rim: '#16161b', blush: '#f79cb4' },
  black:        { fur: '#2e313a', hi: '#4a4e5c', eye: '#ffd447', rim: '#16171d', blush: '#f79cb4' },
  maotao:       { fur: '#f4bc80', hi: '#ffd7aa', eye: '#79a83c', rim: '#5e3b1c', blush: '#f58ea2' },
  orange:       { fur: '#ed9e4c', hi: '#ffc27a', eye: '#79a83c', rim: '#693c14', blush: '#f28482' },
  bluegrey:     { fur: '#8492a3', hi: '#a7b4c4', eye: '#f5be41', rim: '#363f4a', blush: '#f29eb4' },
  white:        { fur: '#fcfaf4', hi: '#ffffff', eye: '#5eb0eb', rim: '#4d463e', blush: '#f7a1b5' },
  calico:       { fur: '#f9f1e2', hi: '#fffaf0', eye: '#82a840', rim: '#4a3828', blush: '#f497ab' },
  siamese:      { fur: '#ead9c0', hi: '#f7ebd9', eye: '#52a4e8', rim: '#4a3525', blush: '#f29cad' },
  ragdoll:      { fur: '#f4eee4', hi: '#fffcf7', eye: '#52a4e8', rim: '#4e463d', blush: '#f5a1b6' },
  devon:        { fur: '#cfc0ab', hi: '#e3d6c3', eye: '#91b546', rim: '#4a4035', blush: '#f29cad' },
  silvertabby:  { fur: '#bcc4cd', hi: '#d7dde5', eye: '#84b046', rim: '#3b424c', blush: '#f29eb4' },
  lihua:        { fur: '#a18b70', hi: '#bfa98d', eye: '#84b046', rim: '#3d3226', blush: '#ef96a8' },
  goldenshaded: { fur: '#e8bd74', hi: '#fad698', eye: '#6ba848', rim: '#5e431c', blush: '#f495a6' },
  silvershaded: { fur: '#dce1e7', hi: '#f1f4f7', eye: '#5ba876', rim: '#464e57', blush: '#f5a1b5' },
  mainecoon:    { fur: '#a68568', hi: '#c2a285', eye: '#dba43b', rim: '#423020', blush: '#ef96a8' },
  custom:       { fur: '#f5aac0', hi: '#ffc9d9', eye: '#ffd447', rim: '#5e2c3a', blush: '#ff7fa3' }
};

function drawSparkle4(ctx, x, y, r, color = '#ffd966') {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rr = i % 2 === 0 ? r : r * 0.34;
    if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawRoundedTriangle(ctx, x, y, r, rot = -0.68, tint) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const pts = [
    [0, -r * 0.62],
    [r * 0.56, r * 0.44],
    [-r * 0.56, r * 0.44]
  ];
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const p0 = pts[i], p1 = pts[(i + 1) % 3], p2 = pts[(i + 2) % 3];
    const mx = (p0[0] + p1[0]) * 0.5, my = (p0[1] + p1[1]) * 0.5;
    if (i === 0) ctx.moveTo(mx, my);
    const nx = (p1[0] + p2[0]) * 0.5, ny = (p1[1] + p2[1]) * 0.5;
    ctx.quadraticCurveTo(p1[0], p1[1], nx, ny);
  }
  ctx.closePath();
  const grad = ctx.createLinearGradient(0, -r * 0.6, 0, r * 0.5);
  grad.addColorStop(0, tint ? '#fffefa' : '#fff9e6');
  if(tint)grad.addColorStop(.64,tint);
  grad.addColorStop(1,tint || '#ffd9a0');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = tint && pointerRim(tint)!=='#ffffff' ? '#433743' : tint || '#e58e42';
  if(tint&&pointerRim(tint)==='#ffffff'){
    ctx.lineWidth=Math.max(2.55,r*.3);ctx.strokeStyle='#fff';ctx.stroke();ctx.strokeStyle=tint;
  }
  ctx.lineWidth = Math.max(1.5, r * 0.16);
  ctx.stroke();
  ctx.restore();
}

function drawFish(ctx, x, y, s, phase) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(phase * 2) * 0.12);
  // Tail fin
  ctx.beginPath();
  ctx.moveTo(s * 0.55, 0);
  ctx.lineTo(s * 1.05, -s * 0.42);
  ctx.lineTo(s * 1.05, s * 0.42);
  ctx.closePath();
  ctx.fillStyle = '#7ec3f5'; ctx.fill();
  ctx.strokeStyle = '#336b99'; ctx.lineWidth = Math.max(1.3, s * 0.16); ctx.lineJoin = 'round'; ctx.stroke();
  // Plump oval body
  ctx.beginPath();
  ctx.ellipse(0, 0, s * 0.68, s * 0.44, 0, 0, Math.PI * 2);
  const g = ctx.createLinearGradient(0, -s * 0.44, 0, s * 0.44);
  g.addColorStop(0, '#a8dbff'); g.addColorStop(1, '#68b3ec');
  ctx.fillStyle = g; ctx.fill(); ctx.stroke();
  // Specular + eye
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.ellipse(-s * 0.12, -s * 0.18, s * 0.22, s * 0.09, -0.15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1f364d';
  ctx.beginPath(); ctx.arc(-s * 0.34, -s * 0.04, s * 0.11, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawPomPom(ctx, x, y, r) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  const lobes = 7;
  for (let i = 0; i < lobes; i++) {
    const a1 = (i / lobes) * Math.PI * 2;
    const a2 = ((i + 0.5) / lobes) * Math.PI * 2;
    const a3 = ((i + 1) / lobes) * Math.PI * 2;
    if (i === 0) ctx.moveTo(Math.cos(a1) * r * 0.72, Math.sin(a1) * r * 0.72);
    ctx.quadraticCurveTo(Math.cos(a2) * r * 1.22, Math.sin(a2) * r * 1.22, Math.cos(a3) * r * 0.72, Math.sin(a3) * r * 0.72);
  }
  ctx.closePath();
  const g = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r * 1.1);
  g.addColorStop(0, '#ffd4e3'); g.addColorStop(1, '#f484aa');
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = '#c94b78'; ctx.lineWidth = Math.max(1.4, r * 0.18); ctx.stroke();
  ctx.restore();
}

// Chibi pillowy mochi cat (wide 1.4:1 silhouette, soft rounded ears, stub paws, specular eyes & rosy cheeks)
function drawMochiCat(ctx, cx, cy, r, phase, pal, style, opts = {}) {
  const sqX = 1 + Math.sin(phase) * 0.055;
  const sqY = 1 - Math.sin(phase) * 0.055;
  const hop = Math.abs(Math.sin(phase * 0.5)) * r * 0.075;
  const w = r * 1.16, h = r * 0.84;

  ctx.save();
  ctx.translate(cx, cy - hop);
  if (opts.tilt) ctx.rotate(opts.tilt);
  ctx.scale(sqX, sqY);

  // Soft ground shadow
  if (opts.shadow !== false) {
    ctx.fillStyle = 'rgba(30, 26, 22, 0.12)';
    ctx.beginPath();
    ctx.ellipse(0, h * 0.84, w * 0.78, h * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cute wagging nub tail
  if (opts.tail !== false) {
    const wag = Math.sin(phase * 2) * 0.28;
    ctx.save();
    ctx.translate(w * 0.78, h * 0.24);
    ctx.rotate(wag);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(r * 0.52, -r * 0.06, r * 0.42, -r * 0.44);
    ctx.lineCap = 'round';
    ctx.strokeStyle = pal.rim; ctx.lineWidth = Math.max(3.2, r * 0.30); ctx.stroke();
    ctx.strokeStyle = pal.fur; ctx.lineWidth = Math.max(1.8, r * 0.18); ctx.stroke();
    ctx.restore();
  }

  // Wide pillowy mochi silhouette with soft rounded nub ears
  const traceBody = () => {
    ctx.beginPath();
    ctx.moveTo(-w * 0.88, h * 0.56);
    ctx.bezierCurveTo(-w * 1.06, h * 0.12, -w * 0.96, -h * 0.46, -w * 0.74, -h * 0.78);
    // Left soft rounded ear
    ctx.bezierCurveTo(-w * 0.66, -h * 1.18, -w * 0.36, -h * 1.14, -w * 0.24, -h * 0.76);
    // Top forehead bridge
    ctx.quadraticCurveTo(0, -h * 0.86, w * 0.24, -h * 0.76);
    // Right soft rounded ear
    ctx.bezierCurveTo(w * 0.36, -h * 1.14, w * 0.66, -h * 1.18, w * 0.74, -h * 0.78);
    ctx.bezierCurveTo(w * 0.96, -h * 0.46, w * 1.06, h * 0.12, w * 0.88, h * 0.56);
    // Flat squishy mochi belly
    ctx.bezierCurveTo(w * 0.66, h * 0.86, -w * 0.66, h * 0.86, -w * 0.88, h * 0.56);
    ctx.closePath();
  };

  // Soft shaded fur gradient (no white outer halo)
  traceBody();
  const bodyGrad = ctx.createLinearGradient(0, -h, 0, h * 0.85);
  bodyGrad.addColorStop(0, pal.hi);
  bodyGrad.addColorStop(0.55, pal.fur);
  bodyGrad.addColorStop(1, pal.fur);
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // Subtle top glossy highlight arc
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.beginPath();
  ctx.ellipse(-w * 0.12, -h * 0.62, w * 0.62, h * 0.34, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Crisp ink outline
  traceBody();
  ctx.strokeStyle = pal.rim;
  ctx.lineWidth = Math.max(1.8, r * (style === 'doodle' ? 0.16 : 0.11));
  ctx.stroke();

  // Tiny chubby paws poking out at bottom
  if (opts.paws !== false) {
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(dir * w * 0.46, h * 0.68, r * 0.18, r * 0.13, dir * 0.2, 0, Math.PI * 2);
      ctx.fillStyle = pal.fur; ctx.fill();
      ctx.strokeStyle = pal.rim; ctx.lineWidth = Math.max(1.4, r * 0.09); ctx.stroke();
    }
  }

  // Rosy kawaii cheek blush
  ctx.fillStyle = pal.blush;
  ctx.globalAlpha = 0.52;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(dir * w * 0.50, h * 0.22, r * 0.16, r * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Expressive pill eyes with tiny white specular catchlight
  const blink = opts.blink || (Math.sin(phase) > 0.93);
  for (const dir of [-1, 1]) {
    const ex = dir * w * 0.26 + (opts.lookX || 0) * r * 0.09;
    const ey = h * 0.02 + (opts.lookY || 0) * r * 0.07;
    if (opts.happy) {
      ctx.strokeStyle = pal.eye; ctx.lineWidth = Math.max(1.8, r * 0.13); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(ex, ey + r * 0.08, r * 0.15, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    } else if (blink) {
      ctx.strokeStyle = pal.eye; ctx.lineWidth = Math.max(1.8, r * 0.12); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(ex - r * 0.12, ey); ctx.lineTo(ex + r * 0.12, ey); ctx.stroke();
    } else {
      ctx.fillStyle = pal.eye;
      ctx.beginPath();
      ctx.ellipse(ex, ey, r * 0.095, r * 0.21, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - r * 0.025, ey - r * 0.075, r * 0.042, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Tiny cute 'ω' mouth when cheering/happy
  if (opts.happy) {
    ctx.strokeStyle = pal.blush; ctx.lineWidth = Math.max(1.2, r * 0.08); ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-r * 0.06, h * 0.22, r * 0.06, 0.1, Math.PI - 0.1);
    ctx.arc(r * 0.06, h * 0.22, r * 0.06, 0.1, Math.PI - 0.1);
    ctx.stroke();
  }

  ctx.restore();
}

// The two collections remember their coat link separately. Neither changes the pet.
export function cursorOptions(prefs = {}) {
  const pack = prefs.cursorPack === 'follow' ? 'follow' : 'classic';
  const linked = prefs.cursorLinkCoat !== false;
  const size = Number(prefs.cursorSize);
  return {pack, linked, color:pointerColor(prefs.cursorColor), coat: linked ? prefs.coat || 'solidblack' : 'solidblack',
    style: prefs.cursorStyle === 'doodle' ? 'doodle' : 'mochi',
    size: [32,48,64,80,96].includes(size) ? size : 48};
}
export function encodeCursorPack(opts) {
  if(opts?.pack==='follow'){
    // Only the arrow becomes a precise dot. Text, busy and resize
    // cursors stay native. The OS places the hotspot, never the pet.
    const cv=document.createElement('canvas');cv.width=cv.height=32;
    const c=cv.getContext('2d');
    drawHotspot(c,16,16,1,opts.color,opts.size);
    return {32512:Array.from(wrapPngAsCur(pngDataUrlToBytes(cv.toDataURL()),32,16,16))};
  }
  return Object.fromEntries(CURSOR_STATES.map(def=>[def.ocr, Array.from(buildAniBytes(def,opts))]));
}

export function drawCursorFrame(ctx, stateId, frameIdx, totalFrames, opts = {}) {
  const size = ctx.canvas.width;
  const phase = (frameIdx / totalFrames) * Math.PI * 2;
  const drawCat = drawMochiCat;
  const pal = COAT_HEX[opts.coat] || COAT_HEX.solidblack;
  const style = opts.style || 'mochi';
  const code=pointerColor(opts.color), tint=code==='auto'?null:code;

  ctx.clearRect(0, 0, size, size);
  const s = size / 64;

  switch (stateId) {
    case 'pointer':
      drawRoundedTriangle(ctx, 13 * s, 13 * s, 12.5 * s, -0.68 + Math.sin(phase) * 0.08, tint);
      drawCat(ctx, 37 * s, 40 * s, 16.5 * s, phase, pal, style);
      break;

    case 'link':
      drawRoundedTriangle(ctx, 12 * s, 13 * s, 11.5 * s, -0.68, tint);
      drawCat(ctx, 33 * s, 42 * s, 15.5 * s, phase, pal, style, { lookX: 1, lookY: -0.7 });
      // Glossy sky-blue magnifying glass
      ctx.save();
      ctx.translate(46 * s, 26 * s + Math.sin(phase) * 2.2 * s);
      ctx.beginPath(); ctx.moveTo(6 * s, 6 * s); ctx.lineTo(12 * s, 12 * s);
      ctx.strokeStyle = '#3d6b99'; ctx.lineWidth = 4.2 * s; ctx.lineCap = 'round'; ctx.stroke();
      ctx.strokeStyle = '#8cc8f7'; ctx.lineWidth = 2.0 * s; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 9.5 * s, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(168, 220, 255, 0.65)'; ctx.fill();
      ctx.strokeStyle = '#4c8ec9'; ctx.lineWidth = 2.6 * s; ctx.stroke();
      ctx.beginPath(); ctx.arc(-2.5 * s, -2.5 * s, 4.5 * s, Math.PI * 1.1, Math.PI * 1.65);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.8 * s; ctx.lineCap = 'round'; ctx.stroke();
      ctx.restore();
      break;

    case 'text':
      drawCat(ctx, 41 * s, 37 * s, 14.5 * s, phase, pal, style, { tail: false, paws: false, lookX: -1 });
      // Rounded warm-orange I-beam
      ctx.save();
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(21 * s, 11 * s); ctx.lineTo(21 * s, 53 * s);
      ctx.moveTo(14 * s, 11 * s); ctx.lineTo(28 * s, 11 * s);
      ctx.moveTo(14 * s, 53 * s); ctx.lineTo(28 * s, 53 * s);
      ctx.strokeStyle = tint || '#e89548'; ctx.lineWidth = 4.4 * s; ctx.stroke();
      ctx.strokeStyle = tint ? pointerRim(tint) : '#fff4d6'; ctx.lineWidth = 1.6 * s; ctx.stroke();
      // Little paw gripping the I-beam!
      ctx.beginPath(); ctx.arc(24 * s, 42 * s, 4.2 * s, 0, Math.PI * 2);
      ctx.fillStyle = pal.fur; ctx.fill(); ctx.strokeStyle = pal.rim; ctx.lineWidth = 1.6 * s; ctx.stroke();
      ctx.restore();
      break;

    case 'busy':
      drawRoundedTriangle(ctx, 13 * s, 13 * s, 11.5 * s, -0.68, tint);
      drawCat(ctx, 36 * s, 40 * s, 15.5 * s, phase * 2, pal, style, { happy: true, tail: false });
      drawPomPom(ctx, 19 * s, 34 * s + Math.sin(phase * 2) * 5 * s, 8.2 * s);
      drawPomPom(ctx, 53 * s, 34 * s - Math.sin(phase * 2) * 5 * s, 8.2 * s);
      break;

    case 'work':
      drawCat(ctx, 36 * s, 42 * s, 15.5 * s, phase, pal, style, { blink: true });
      // Glossy sleepy nose bubble
      ctx.save();
      const br = (5.5 + Math.sin(phase) * 2.4) * s;
      ctx.beginPath(); ctx.arc(38 * s, 30 * s, br, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(155, 214, 255, 0.72)'; ctx.fill();
      ctx.strokeStyle = '#4f94cf'; ctx.lineWidth = 1.7 * s; ctx.stroke();
      ctx.beginPath(); ctx.arc(36.5 * s, 28.5 * s, br * 0.35, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fill();
      ctx.restore();
      // 4 rotating warm-gold dots
      for (let i = 0; i < 4; i++) {
        const a = phase + i * Math.PI * 0.5;
        ctx.beginPath();
        ctx.arc(16 * s + Math.cos(a) * 6.5 * s, 16 * s + Math.sin(a) * 6.5 * s, (2.2 + (i === 0 ? 1.1 : 0)) * s, 0, Math.PI * 2);
        ctx.fillStyle = tint || (i % 2 === 0 ? '#f59e0b' : '#fde08d'); ctx.fill();
        ctx.strokeStyle = '#fffdf8'; ctx.lineWidth = 1.2 * s; ctx.stroke();
      }
      break;

    case 'help':
      drawRoundedTriangle(ctx, 13 * s, 13 * s, 11.5 * s, -0.68, tint);
      drawCat(ctx, 33 * s, 42 * s, 15.5 * s, phase, pal, style, { tilt: 0.08 });
      ctx.save();
      ctx.font = `900 ${Math.round(23 * s)}px "Segoe UI", sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const qy = 20 * s + Math.sin(phase) * 2.5 * s;
      ctx.fillStyle = '#5aa2db'; ctx.fillText('?', 49 * s, qy);
      ctx.restore();
      break;

    case 'cross':
      drawCat(ctx, 39 * s, 41 * s, 15 * s, phase, pal, style);
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI * 0.5;
        drawRoundedTriangle(ctx, 16 * s + Math.cos(a) * 8.5 * s, 16 * s + Math.sin(a) * 8.5 * s, 5.5 * s, a + Math.PI * 0.5, tint);
      }
      drawSparkle4(ctx, 48 * s, 16 * s, (4.5 + Math.sin(phase) * 1.8) * s, '#ffd447');
      break;

    case 'hand':
      drawCat(ctx, 38 * s, 38 * s, 15.5 * s, phase, pal, style, { tail: false });
      // Cute blue crayon
      ctx.save();
      ctx.translate(17 * s, 39 * s + Math.sin(phase) * 2.2 * s);
      ctx.rotate(0.42);
      ctx.fillStyle = tint || '#7ac2f5'; ctx.strokeStyle = tint ? pointerRim(tint) : '#336b99'; ctx.lineWidth = 2 * s; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.roundRect(-4.5 * s, -12 * s, 9 * s, 21 * s, 3 * s); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-4.5 * s, 9 * s); ctx.lineTo(0, 15 * s); ctx.lineTo(4.5 * s, 9 * s); ctx.closePath();
      ctx.fillStyle = '#fff3d6'; ctx.fill(); ctx.stroke();
      ctx.restore();
      break;

    case 'no':
      drawCat(ctx, 32 * s, 36 * s, 15 * s, phase, pal, style, { tail: false, blink: true });
      ctx.save();
      ctx.strokeStyle = tint || '#f28ca8'; ctx.lineWidth = 4.5 * s;
      ctx.beginPath(); ctx.arc(32 * s, 32 * s, 22 * s, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(16.5 * s, 16.5 * s); ctx.lineTo(47.5 * s, 47.5 * s); ctx.stroke();
      ctx.restore();
      break;

    case 'alternate':
      drawRoundedTriangle(ctx, 13 * s, 13 * s, 11.5 * s, -0.68, tint);
      drawCat(ctx, 34 * s, 40 * s, 15.5 * s, phase * 1.5, pal, style);
      drawSparkle4(ctx, 54 * s, 24 * s, (4 + Math.sin(phase * 2) * 1.5) * s, '#ffd447');
      break;

    case 'horz':
      drawCat(ctx, 32 * s, 34 * s, 14 * s, phase, pal, style, { tail: false });
      drawRoundedTriangle(ctx, 8.5 * s - Math.sin(phase) * 2 * s, 34 * s, 7.5 * s, -Math.PI / 2, tint);
      drawRoundedTriangle(ctx, 55.5 * s + Math.sin(phase) * 2 * s, 34 * s, 7.5 * s, Math.PI / 2, tint);
      drawFish(ctx, 31 * s, 43 * s, 8.5 * s, phase);
      break;

    case 'vert':
      drawCat(ctx, 32 * s, 33 * s, 14 * s, phase, pal, style, { tail: false });
      drawRoundedTriangle(ctx, 32 * s, 8.5 * s - Math.sin(phase) * 2 * s, 7.5 * s, 0, tint);
      drawRoundedTriangle(ctx, 32 * s, 55.5 * s + Math.sin(phase) * 2 * s, 7.5 * s, Math.PI, tint);
      drawFish(ctx, 31 * s, 42 * s, 8.5 * s, phase);
      break;

    case 'dgn1':
    case 'dgn2': {
      const sign = stateId === 'dgn1' ? 1 : -1;
      ctx.save();
      ctx.translate(32 * s, 32 * s);
      ctx.rotate(Math.sin(phase) * 0.14);
      const pts = [];
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        const rr = (i % 2 === 0 ? 18 : 11) * s;
        pts.push([Math.cos(a) * rr, Math.sin(a) * rr]);
      }
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const p0 = pts[i], p1 = pts[(i + 1) % 10], p2 = pts[(i + 2) % 10];
        const mx = (p0[0] + p1[0]) * 0.5, my = (p0[1] + p1[1]) * 0.5;
        if (i === 0) ctx.moveTo(mx, my);
        ctx.quadraticCurveTo(p1[0], p1[1], (p1[0] + p2[0]) * 0.5, (p1[1] + p2[1]) * 0.5);
      }
      ctx.closePath();
      const sg = ctx.createLinearGradient(0, -18 * s, 0, 18 * s);
      sg.addColorStop(0, '#fff4bd'); sg.addColorStop(1, '#ffd46b');
      ctx.fillStyle = sg; ctx.fill();
      ctx.strokeStyle = '#df9a34'; ctx.lineWidth = 2.2 * s; ctx.stroke();
      // Cute face on star
      ctx.fillStyle = '#4a321a';
      ctx.beginPath(); ctx.arc(-4.2 * s, -0.5 * s, 2.0 * s, 0, Math.PI * 2); ctx.arc(4.2 * s, -0.5 * s, 2.0 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f598aa';
      ctx.beginPath(); ctx.ellipse(-7.5 * s, 2.5 * s, 2.4 * s, 1.3 * s, 0, 0, Math.PI * 2); ctx.ellipse(7.5 * s, 2.5 * s, 2.4 * s, 1.3 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      const d = 19.5 * s + Math.sin(phase) * 2 * s;
      drawRoundedTriangle(ctx, 32 * s - d, 32 * s - d * sign, 7.5 * s, sign > 0 ? -Math.PI * 0.25 : -Math.PI * 0.75, tint);
      drawRoundedTriangle(ctx, 32 * s + d, 32 * s + d * sign, 7.5 * s, sign > 0 ? Math.PI * 0.75 : Math.PI * 0.25, tint);
      break;
    }

    case 'move':
      // Plump golden crescent moon
      ctx.save();
      ctx.translate(31 * s, 32 * s);
      ctx.beginPath();
      ctx.arc(0, 0, 14.5 * s, 0.38, Math.PI * 1.72, false);
      ctx.arc(5.5 * s, -1.5 * s, 10.5 * s, Math.PI * 1.52, 0.55, true);
      ctx.closePath();
      const mg = ctx.createLinearGradient(-12 * s, -14 * s, 10 * s, 14 * s);
      mg.addColorStop(0, '#fff3b0'); mg.addColorStop(1, '#f7c548');
      ctx.fillStyle = mg; ctx.fill();
      ctx.strokeStyle = '#d98f26'; ctx.lineWidth = 2.0 * s; ctx.stroke();
      ctx.restore();
      drawCat(ctx, 36 * s, 34 * s, 9.8 * s, phase, pal, style, { tail: false, shadow: false });
      drawRoundedTriangle(ctx, 32 * s, 8.5 * s, 6.8 * s, 0, tint);
      drawRoundedTriangle(ctx, 32 * s, 55.5 * s, 6.8 * s, Math.PI, tint);
      drawRoundedTriangle(ctx, 8.5 * s, 32 * s, 6.8 * s, -Math.PI / 2, tint);
      drawRoundedTriangle(ctx, 55.5 * s, 32 * s, 6.8 * s, Math.PI / 2, tint);
      break;
  }
}

function pngDataUrlToBytes(dataUrl) {
  const b64 = dataUrl.split(',')[1] || '';
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function wrapPngAsCur(pngBytes, size, hotX, hotY) {
  const buf = new Uint8Array(22 + pngBytes.length);
  const dv = new DataView(buf.buffer);
  dv.setUint16(0, 0, true);
  dv.setUint16(2, 2, true);
  dv.setUint16(4, 1, true);
  buf[6] = size >= 256 ? 0 : size;
  buf[7] = size >= 256 ? 0 : size;
  buf[8] = 0; buf[9] = 0;
  dv.setUint16(10, Math.round(hotX), true);
  dv.setUint16(12, Math.round(hotY), true);
  dv.setUint32(14, pngBytes.length, true);
  dv.setUint32(18, 22, true);
  buf.set(pngBytes, 22);
  return buf;
}

export function buildAniBytes(stateDef, opts = {}) {
  const size = Number(opts.size) || 48;
  const totalFrames = 8;
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const ctx = cv.getContext('2d');
  const curFrames = [];
  for (let i = 0; i < totalFrames; i++) {
    drawCursorFrame(ctx, stateDef.id, i, totalFrames, opts);
    const png = pngDataUrlToBytes(cv.toDataURL('image/png'));
    curFrames.push(wrapPngAsCur(png, size, stateDef.hx * size, stateDef.hy * size));
  }
  const anihSize = 36;
  let framListPayload = 4;
  for (const f of curFrames) framListPayload += 8 + f.length + (f.length % 2);
  const riffPayload = 4 + (8 + anihSize) + (8 + framListPayload);
  const out = new Uint8Array(8 + riffPayload);
  const dv = new DataView(out.buffer);
  const writeStr = (off, s) => { for (let i = 0; i < s.length; i++) out[off + i] = s.charCodeAt(i); };

  let o = 0;
  writeStr(o, 'RIFF'); dv.setUint32(o + 4, riffPayload, true); o += 8;
  writeStr(o, 'ACON'); o += 4;
  writeStr(o, 'anih'); dv.setUint32(o + 4, anihSize, true); o += 8;
  dv.setUint32(o + 0, 36, true);
  dv.setUint32(o + 4, totalFrames, true);
  dv.setUint32(o + 8, totalFrames, true);
  dv.setUint32(o + 12, size, true);
  dv.setUint32(o + 16, size, true);
  dv.setUint32(o + 20, 32, true);
  dv.setUint32(o + 24, 1, true);
  dv.setUint32(o + 28, 7, true);
  dv.setUint32(o + 32, 1, true);
  o += 36;

  writeStr(o, 'LIST'); dv.setUint32(o + 4, framListPayload, true); o += 8;
  writeStr(o, 'fram'); o += 4;
  for (const f of curFrames) {
    writeStr(o, 'icon'); dv.setUint32(o + 4, f.length, true); o += 8;
    out.set(f, o); o += f.length;
    if (f.length % 2) o += 1;
  }
  return out;
}

let liveTimer = 0;
export function applyLiveWebCursor(enabled, opts = {}) {
  clearInterval(liveTimer);
  liveTimer = 0;
  if (!enabled) {
    document.documentElement.style.cursor = '';
    return;
  }
  const size = Math.min(64, Number(opts.size) || 48);
  const def = CURSOR_STATES[0];
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const ctx = cv.getContext('2d');
  const urls = [];
  for (let i = 0; i < 8; i++) {
    drawCursorFrame(ctx, 'pointer', i, 8, opts);
    urls.push(`url("${cv.toDataURL('image/png')}") ${Math.round(def.hx * size)} ${Math.round(def.hy * size)}, auto`);
  }
  let idx = 0;
  document.documentElement.style.cursor = urls[0];
  liveTimer = setInterval(() => {
    idx = (idx + 1) % urls.length;
    document.documentElement.style.cursor = urls[idx];
  }, 115);
}
