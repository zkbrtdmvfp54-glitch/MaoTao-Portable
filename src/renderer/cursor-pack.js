// 15-state animated chubby-cat mouse cursor pack (procedural 8-frame Canvas renderer + Windows .ani RIFF encoder)

export const CURSOR_STATES = [
  { id: 'pointer',   ocr: 32512, name: '默认', sub: '正常选择 · 8 帧', hx: 0.14, hy: 0.14 },
  { id: 'link',      ocr: 32649, name: '链接', sub: '链接选择 · 8 帧', hx: 0.16, hy: 0.16 },
  { id: 'text',      ocr: 32513, name: '文本', sub: '文本输入 · 8 帧', hx: 0.34, hy: 0.50 },
  { id: 'busy',      ocr: 32514, name: '忙碌', sub: '应援打气 · 8 帧', hx: 0.18, hy: 0.18 },
  { id: 'work',      ocr: 32650, name: '后台', sub: '后台泡泡 · 8 帧', hx: 0.18, hy: 0.18 },
  { id: 'help',      ocr: 32651, name: '帮助', sub: '帮助选择 · 8 帧', hx: 0.16, hy: 0.16 },
  { id: 'cross',     ocr: 32515, name: '精确', sub: '精确十字 · 8 帧', hx: 0.24, hy: 0.24 },
  { id: 'hand',      ocr: 32631, name: '手写', sub: '手写画笔 · 8 帧', hx: 0.22, hy: 0.72 },
  { id: 'no',        ocr: 32648, name: '禁止', sub: '不可用 · 8 帧',   hx: 0.50, hy: 0.50 },
  { id: 'alternate', ocr: 32516, name: '候选', sub: '摇尾候选 · 8 帧', hx: 0.16, hy: 0.16 },
  { id: 'horz',      ocr: 32644, name: '水平', sub: '水平调整 · 8 帧', hx: 0.50, hy: 0.50 },
  { id: 'vert',      ocr: 32645, name: '垂直', sub: '垂直调整 · 8 帧', hx: 0.50, hy: 0.50 },
  { id: 'dgn1',      ocr: 32642, name: '对角1', sub: '对角拉伸1 · 8 帧', hx: 0.50, hy: 0.50 },
  { id: 'dgn2',      ocr: 32643, name: '对角2', sub: '对角拉伸2 · 8 帧', hx: 0.50, hy: 0.50 },
  { id: 'move',      ocr: 32646, name: '移动', sub: '月亮移动 · 8 帧', hx: 0.50, hy: 0.50 }
];

const COAT_HEX = {
  solidblack: { fur: '#232328', eye: '#f5c242', rim: '#111114' },
  black:      { fur: '#2d3038', eye: '#f5c242', rim: '#14151a' },
  maotao:     { fur: '#f2b879', eye: '#7ea844', rim: '#5e3c1c' },
  orange:     { fur: '#eb9d4b', eye: '#7ea844', rim: '#6b3e14' },
  bluegrey:   { fur: '#7d8a99', eye: '#f2b84b', rim: '#37404a' },
  white:      { fur: '#faf8f2', eye: '#68b2e8', rim: '#4a453e' },
  calico:     { fur: '#f7efe0', eye: '#86a844', rim: '#4a3828' },
  siamese:    { fur: '#e8d7be', eye: '#5ba8e8', rim: '#4a3525' },
  ragdoll:    { fur: '#f2ece2', eye: '#59a6e8', rim: '#4e463d' },
  devon:      { fur: '#ccbda8', eye: '#94b54a', rim: '#4a4035' },
  silvertabby:{ fur: '#b6bec7', eye: '#88b04b', rim: '#3c434d' },
  lihua:      { fur: '#9c866c', eye: '#8ab046', rim: '#3d3226' },
  goldenshaded:{ fur: '#e5b970', eye: '#6da84b', rim: '#5e431c' },
  silvershaded:{ fur: '#d8dde3', eye: '#5ea878', rim: '#464e57' },
  mainecoon:  { fur: '#a38266', eye: '#d9a441', rim: '#423020' },
  custom:     { fur: '#f2a7b8', eye: '#f5c242', rim: '#5e2c3a' }
};

function drawTriangleTip(ctx, x, y, s, rot = -0.65) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.55);
  ctx.lineTo(s * 0.48, s * 0.42);
  ctx.lineTo(-s * 0.48, s * 0.42);
  ctx.closePath();
  ctx.fillStyle = '#fff5dc';
  ctx.strokeStyle = '#e89b48';
  ctx.lineWidth = Math.max(1.5, s * 0.16);
  ctx.lineJoin = 'round';
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawMiniArrow(ctx, x, y, s, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.55);
  ctx.lineTo(s * 0.52, s * 0.4);
  ctx.lineTo(-s * 0.52, s * 0.4);
  ctx.closePath();
  ctx.fillStyle = '#fff3d6';
  ctx.strokeStyle = '#e58e3c';
  ctx.lineWidth = Math.max(1.4, s * 0.18);
  ctx.lineJoin = 'round';
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawBlobCat(ctx, cx, cy, r, phase, pal, style, opts = {}) {
  const sqX = 1 + Math.sin(phase) * 0.065;
  const sqY = 1 - Math.sin(phase) * 0.065;
  const hop = Math.abs(Math.sin(phase * 0.5)) * r * 0.08;
  ctx.save();
  ctx.translate(cx, cy - hop);
  ctx.scale(sqX, sqY);

  // Outer warm-white sticker border
  const drawBodyPath = () => {
    ctx.beginPath();
    ctx.moveTo(-r * 0.85, r * 0.45);
    ctx.quadraticCurveTo(-r * 1.05, -r * 0.15, -r * 0.78, -r * 0.72);
    ctx.quadraticCurveTo(-r * 0.55, -r * 1.12, -r * 0.28, -r * 0.65);
    ctx.quadraticCurveTo(0, -r * 0.76, r * 0.28, -r * 0.65);
    ctx.quadraticCurveTo(r * 0.55, -r * 1.12, r * 0.78, -r * 0.72);
    ctx.quadraticCurveTo(r * 1.05, -r * 0.15, r * 0.85, r * 0.45);
    ctx.quadraticCurveTo(r * 0.55, r * 0.74, 0, r * 0.70);
    ctx.quadraticCurveTo(-r * 0.55, r * 0.74, -r * 0.85, r * 0.45);
    ctx.closePath();
  };

  drawBodyPath();
  ctx.strokeStyle = '#fffdf7';
  ctx.lineWidth = Math.max(3, r * 0.28);
  ctx.lineJoin = 'round';
  ctx.stroke();

  drawBodyPath();
  ctx.fillStyle = pal.fur;
  ctx.fill();
  ctx.strokeStyle = pal.rim;
  ctx.lineWidth = Math.max(1.8, r * (style === 'doodle' ? 0.16 : 0.12));
  ctx.stroke();

  // Tail (wagging!)
  if (opts.tail !== false) {
    const wag = Math.sin(phase * 2) * 0.25;
    ctx.save();
    ctx.translate(r * 0.78, r * 0.25);
    ctx.rotate(wag);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(r * 0.42, -r * 0.15, r * 0.32, -r * 0.52);
    ctx.strokeStyle = pal.rim;
    ctx.lineWidth = Math.max(3, r * 0.26);
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.strokeStyle = pal.fur;
    ctx.lineWidth = Math.max(1.6, r * 0.15);
    ctx.stroke();
    ctx.restore();
  }

  // Eyes (cute vertical golden ovals, blinking on frame 6)
  const blink = opts.blink || (Math.sin(phase) > 0.92);
  ctx.fillStyle = pal.eye;
  ctx.strokeStyle = pal.eye;
  ctx.lineWidth = Math.max(1.5, r * 0.11);
  ctx.lineCap = 'round';
  for (const dir of [-1, 1]) {
    const ex = dir * r * 0.30 + (opts.lookX || 0) * r * 0.08;
    const ey = -r * 0.08 + (opts.lookY || 0) * r * 0.06;
    if (opts.happy) {
      ctx.beginPath();
      ctx.arc(ex, ey + r * 0.05, r * 0.13, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else if (blink) {
      ctx.beginPath();
      ctx.moveTo(ex - r * 0.10, ey);
      ctx.lineTo(ex + r * 0.10, ey);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.ellipse(ex, ey, r * 0.085, r * 0.19, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawCursorFrame(ctx, stateId, frameIdx, totalFrames, opts = {}) {
  const size = ctx.canvas.width;
  const phase = (frameIdx / totalFrames) * Math.PI * 2;
  const pal = COAT_HEX[opts.coat] || COAT_HEX.solidblack;
  const style = opts.style || 'mochi';

  ctx.clearRect(0, 0, size, size);
  const s = size / 64;

  switch (stateId) {
    case 'pointer':
      drawTriangleTip(ctx, 13 * s, 13 * s, 14 * s, -0.65 + Math.sin(phase) * 0.08);
      drawBlobCat(ctx, 37 * s, 38 * s, 18 * s, phase, pal, style);
      break;

    case 'link':
      drawTriangleTip(ctx, 12 * s, 13 * s, 13 * s, -0.65);
      drawBlobCat(ctx, 34 * s, 40 * s, 17 * s, phase, pal, style, { lookX: 1, lookY: -0.6 });
      // Blue magnifying glass
      ctx.save();
      ctx.translate(45 * s, 26 * s + Math.sin(phase) * 2 * s);
      ctx.beginPath(); ctx.arc(0, 0, 9.5 * s, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(137, 189, 232, 0.55)'; ctx.fill();
      ctx.strokeStyle = '#5a9fd6'; ctx.lineWidth = 2.6 * s; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(6.5 * s, 6.5 * s); ctx.lineTo(12 * s, 12 * s);
      ctx.strokeStyle = '#4c7ba6'; ctx.lineWidth = 3.2 * s; ctx.lineCap = 'round'; ctx.stroke();
      ctx.restore();
      break;

    case 'text':
      drawBlobCat(ctx, 41 * s, 36 * s, 16 * s, phase, pal, style, { tail: false, lookX: -1 });
      // Warm-orange I-beam
      ctx.save();
      ctx.strokeStyle = '#e89b48'; ctx.lineWidth = 4.2 * s; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(22 * s, 12 * s); ctx.lineTo(22 * s, 52 * s);
      ctx.moveTo(15 * s, 12 * s); ctx.lineTo(29 * s, 12 * s);
      ctx.moveTo(15 * s, 52 * s); ctx.lineTo(29 * s, 52 * s);
      ctx.stroke();
      ctx.strokeStyle = '#fff5dc'; ctx.lineWidth = 1.8 * s; ctx.stroke();
      ctx.restore();
      break;

    case 'busy':
      drawTriangleTip(ctx, 13 * s, 13 * s, 13 * s, -0.65);
      drawBlobCat(ctx, 36 * s, 38 * s, 17 * s, phase * 2, pal, style, { happy: true, tail: false });
      // Two shaking pink cheer pom-poms
      for (const dir of [-1, 1]) {
        const py = 33 * s + Math.sin(phase * 2 + (dir > 0 ? Math.PI : 0)) * 5 * s;
        ctx.beginPath(); ctx.arc((36 + dir * 18) * s, py, 8.5 * s, 0, Math.PI * 2);
        ctx.fillStyle = '#f9a8c4'; ctx.fill();
        ctx.strokeStyle = '#e0638e'; ctx.lineWidth = 1.8 * s; ctx.stroke();
      }
      break;

    case 'work':
      drawBlobCat(ctx, 35 * s, 40 * s, 17 * s, phase, pal, style, { blink: true });
      // Sleepy blue bubble
      ctx.beginPath();
      ctx.arc(38 * s, 27 * s, (6 + Math.sin(phase) * 2.2) * s, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(137, 196, 244, 0.72)'; ctx.fill();
      ctx.strokeStyle = '#5a9fd6'; ctx.lineWidth = 1.8 * s; ctx.stroke();
      // 4 rotating dots
      for (let i = 0; i < 4; i++) {
        const a = phase + i * Math.PI * 0.5;
        ctx.beginPath();
        ctx.arc(16 * s + Math.cos(a) * 6 * s, 16 * s + Math.sin(a) * 6 * s, 2.8 * s, 0, Math.PI * 2);
        ctx.fillStyle = i % 2 === 0 ? '#f59e0b' : '#fcd34d'; ctx.fill();
      }
      break;

    case 'help':
      drawTriangleTip(ctx, 13 * s, 13 * s, 13 * s, -0.65);
      drawBlobCat(ctx, 34 * s, 40 * s, 17 * s, phase, pal, style);
      ctx.save();
      ctx.font = `900 ${Math.round(22 * s)}px "Segoe UI", sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const qy = 20 * s + Math.sin(phase) * 2.5 * s;
      ctx.lineWidth = 4 * s; ctx.strokeStyle = '#fff'; ctx.strokeText('?', 49 * s, qy);
      ctx.fillStyle = '#5a9fd6'; ctx.fillText('?', 49 * s, qy);
      ctx.restore();
      break;

    case 'cross':
      drawBlobCat(ctx, 38 * s, 39 * s, 16 * s, phase, pal, style);
      // 4-way crosshair at top-left
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI * 0.5;
        drawMiniArrow(ctx, 16 * s + Math.cos(a) * 8 * s, 16 * s + Math.sin(a) * 8 * s, 6.5 * s, a + Math.PI * 0.5);
      }
      break;

    case 'hand':
      drawBlobCat(ctx, 38 * s, 36 * s, 17 * s, phase, pal, style, { tail: false });
      // Blue crayon/pen
      ctx.save();
      ctx.translate(18 * s, 38 * s + Math.sin(phase) * 2 * s);
      ctx.rotate(0.35);
      ctx.fillStyle = '#6db6eb'; ctx.strokeStyle = '#3b73a6'; ctx.lineWidth = 2 * s;
      ctx.fillRect(-4 * s, -12 * s, 8 * s, 22 * s);
      ctx.strokeRect(-4 * s, -12 * s, 8 * s, 22 * s);
      ctx.restore();
      break;

    case 'no':
      drawBlobCat(ctx, 32 * s, 35 * s, 16 * s, phase, pal, style, { tail: false, blink: true });
      ctx.save();
      ctx.strokeStyle = '#f28ba8'; ctx.lineWidth = 4.5 * s;
      ctx.beginPath(); ctx.arc(32 * s, 32 * s, 22 * s, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(16 * s, 16 * s); ctx.lineTo(48 * s, 48 * s); ctx.stroke();
      ctx.restore();
      break;

    case 'alternate':
      drawTriangleTip(ctx, 14 * s, 14 * s, 13 * s, -0.65);
      drawBlobCat(ctx, 34 * s, 38 * s, 17 * s, phase * 1.5, pal, style);
      break;

    case 'horz':
      drawBlobCat(ctx, 32 * s, 34 * s, 15 * s, phase, pal, style, { tail: false });
      drawMiniArrow(ctx, 9 * s - Math.sin(phase) * 2 * s, 34 * s, 9 * s, -Math.PI / 2);
      drawMiniArrow(ctx, 55 * s + Math.sin(phase) * 2 * s, 34 * s, 9 * s, Math.PI / 2);
      // Little blue fish in mouth
      ctx.beginPath(); ctx.ellipse(32 * s, 41 * s, 7 * s, 4.5 * s, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#80c4f5'; ctx.fill(); ctx.strokeStyle = '#3c7cb0'; ctx.lineWidth = 1.5 * s; ctx.stroke();
      break;

    case 'vert':
      drawBlobCat(ctx, 32 * s, 33 * s, 15 * s, phase, pal, style, { tail: false });
      drawMiniArrow(ctx, 32 * s, 9 * s - Math.sin(phase) * 2 * s, 9 * s, 0);
      drawMiniArrow(ctx, 32 * s, 55 * s + Math.sin(phase) * 2 * s, 9 * s, Math.PI);
      ctx.beginPath(); ctx.ellipse(32 * s, 40 * s, 7 * s, 4.5 * s, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#80c4f5'; ctx.fill(); ctx.strokeStyle = '#3c7cb0'; ctx.lineWidth = 1.5 * s; ctx.stroke();
      break;

    case 'dgn1':
    case 'dgn2': {
      const sign = stateId === 'dgn1' ? 1 : -1;
      // Star cat
      ctx.save();
      ctx.translate(32 * s, 32 * s);
      ctx.rotate(Math.sin(phase) * 0.14);
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        const rr = (i % 2 === 0 ? 17 : 10) * s;
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fillStyle = '#ffe9a8'; ctx.fill();
      ctx.strokeStyle = '#e5a23c'; ctx.lineWidth = 2.4 * s; ctx.lineJoin = 'round'; ctx.stroke();
      ctx.fillStyle = '#4a3520';
      ctx.beginPath(); ctx.arc(-4 * s, -1 * s, 2 * s, 0, Math.PI * 2); ctx.arc(4 * s, -1 * s, 2 * s, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      const d = 19 * s + Math.sin(phase) * 2 * s;
      drawMiniArrow(ctx, 32 * s - d, 32 * s - d * sign, 9 * s, sign > 0 ? -Math.PI * 0.25 : -Math.PI * 0.75);
      drawMiniArrow(ctx, 32 * s + d, 32 * s + d * sign, 9 * s, sign > 0 ? Math.PI * 0.75 : Math.PI * 0.25);
      break;
    }

    case 'move':
      // Glowing crescent moon + mini cat + 4-way arrows
      ctx.save();
      ctx.beginPath(); ctx.arc(32 * s, 32 * s, 14 * s, 0.3, Math.PI * 1.85);
      ctx.fillStyle = '#ffe696'; ctx.fill();
      ctx.strokeStyle = '#e6a23c'; ctx.lineWidth = 2.2 * s; ctx.stroke();
      ctx.restore();
      drawBlobCat(ctx, 36 * s, 33 * s, 10 * s, phase, pal, style, { tail: false });
      drawMiniArrow(ctx, 32 * s, 9 * s, 8 * s, 0);
      drawMiniArrow(ctx, 32 * s, 55 * s, 8 * s, Math.PI);
      drawMiniArrow(ctx, 9 * s, 32 * s, 8 * s, -Math.PI / 2);
      drawMiniArrow(ctx, 55 * s, 32 * s, 8 * s, Math.PI / 2);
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

// Wrap a PNG frame into a valid Windows .CUR binary
function wrapPngAsCur(pngBytes, size, hotX, hotY) {
  const buf = new Uint8Array(22 + pngBytes.length);
  const dv = new DataView(buf.buffer);
  dv.setUint16(0, 0, true); // reserved
  dv.setUint16(2, 2, true); // type = CUR
  dv.setUint16(4, 1, true); // count = 1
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

// Build a valid Windows RIFF ACON (.ani) animated cursor binary from 8 .CUR frames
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
  // Compute sizes
  const anihSize = 36;
  let framListPayload = 4; // 'fram'
  for (const f of curFrames) framListPayload += 8 + f.length + (f.length % 2);
  const riffPayload = 4 + (8 + anihSize) + (8 + framListPayload);
  const out = new Uint8Array(8 + riffPayload);
  const dv = new DataView(out.buffer);
  const writeStr = (off, s) => { for (let i = 0; i < s.length; i++) out[off + i] = s.charCodeAt(i); };

  let o = 0;
  writeStr(o, 'RIFF'); dv.setUint32(o + 4, riffPayload, true); o += 8;
  writeStr(o, 'ACON'); o += 4;
  writeStr(o, 'anih'); dv.setUint32(o + 4, anihSize, true); o += 8;
  dv.setUint32(o + 0, 36, true);          // cbSize
  dv.setUint32(o + 4, totalFrames, true); // nFrames
  dv.setUint32(o + 8, totalFrames, true); // nSteps
  dv.setUint32(o + 12, size, true);       // iWidth
  dv.setUint32(o + 16, size, true);       // iHeight
  dv.setUint32(o + 20, 32, true);         // iBitCount
  dv.setUint32(o + 24, 1, true);          // nPlanes
  dv.setUint32(o + 28, 7, true);          // iDispRate (~117ms per frame = ~8.5fps smooth cartoon)
  dv.setUint32(o + 32, 1, true);          // AF_ICON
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

// Live in-browser animated cursor injector (works immediately on preview page!)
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
  }, 120);
}
