import { paperCamera, paperPoint, cameraScale } from './PaperAssets.js';
import { drawLightCat, drawLightPaw } from './LightCat.js';
import { drawPaperMug, drawPaperMouse } from './PaperDesk.js';
import { PaperGamepad } from './PaperGamepad.js';
import { atmosphere } from './PaperWardrobe.js';
import { surface } from './RenderHealth.js';
import { clamp } from '../geometry.js';

const CELL = 4;
const GRID_WIDTH = 105;
const GRID_HEIGHT = 85;
const EDGE_PEEK_CLEARANCE = CELL;
const inside = (x, y, [left, top, width, height]) =>
  x >= left && x < left + width && y >= top && y < top + height;

export class PetRenderer {
  constructor(canvas, assets, state, model = null) {
    this.canvas = canvas;
    this.assets = assets;
    this.state = state;
    this.model = model;
    this.paperPad = new PaperGamepad(state);
    this.context = canvas.getContext('2d', { alpha: true });
    this.scale();
    window.addEventListener('resize', () => this.scale());
  }
  scale() {
    const ratio = Math.min(window.devicePixelRatio || 1, this.model ? 3 : 1.5);
    const width = Math.max(1, Math.round(this.canvas.clientWidth * ratio));
    const height = Math.max(1, Math.round(this.canvas.clientHeight * ratio));
    if (this.canvas.width !== width) this.canvas.width = width;
    if (this.canvas.height !== height) this.canvas.height = height;
  }
  edgePeekAmount() {
    return clamp(this.state.edgePeekBlend ?? Number(Boolean(this.state.edgePeek)), 0, 1);
  }
  edgePeekClip() {
    const side = this.state.edgePeekSide || this.state.edgePeek;
    const peek = this.edgePeekAmount();
    if ((side !== 'left' && side !== 'right') || peek <= 0.01) return null;
    const boundary = side === 'right'
      ? 420 - (200 + EDGE_PEEK_CLEARANCE) * peek
      : (200 + EDGE_PEEK_CLEARANCE) * peek;
    return side === 'right' ? { left: 0, right: boundary } : { left: boundary, right: 420 };
  }
  clipEdgePeek(context) {
    const bounds = this.edgePeekClip();
    if (!bounds) return null;
    context.beginPath();
    context.rect(bounds.left, 0, bounds.right - bounds.left, 340);
    context.clip();
    return bounds;
  }
  silhouette() {
    const peek = this.edgePeekAmount();
    if (this.state.edgePeek || peek > 0.01) {
      const sample = surface(420, 340);
      const context = sample.getContext('2d', { willReadFrequently: true });
      const clip = this.clipEdgePeek(context);
      if (this.model?.canvas) {
        this.model.renderNow?.();
        context.drawImage(this.model.canvas, 0, 0, 420, 340);
      } else {
        if (peek < 1) {
          context.save();
          context.globalAlpha = 1 - peek;
          paperCamera(context);
          this.drawCat(context, performance.now());
          context.restore();
        }
        if (peek > 0) {
          context.save();
          context.globalAlpha = peek;
          this.drawEdgePeek(context, performance.now());
          context.restore();
        }
      }
      if (peek > 0.01) this.drawEdgePaw(context, performance.now());
      const rgba = context.getImageData(0, 0, 420, 340).data;
      const mask = new Uint8Array(GRID_WIDTH * GRID_HEIGHT);
      for (let y = 0; y < GRID_HEIGHT; y++) {
        for (let x = 0; x < GRID_WIDTH; x++) {
          const source = ((y * CELL + 2) * 420 + x * CELL + 2) * 4 + 3;
          if (rgba[source] >= 96) mask[y * GRID_WIDTH + x] = 1;
        }
      }
      const edgeMask = mask.slice();
      for (let y = 0; y < GRID_HEIGHT; y++) {
        for (let x = 0; x < GRID_WIDTH; x++) {
          if (!edgeMask[y * GRID_WIDTH + x]) continue;
          for (let dy = -2; dy <= 2; dy++) {
            for (let dx = -2; dx <= 2; dx++) {
              const nx = x + dx, ny = y + dy;
              if (nx >= 0 && nx < GRID_WIDTH && ny >= 0 && ny < GRID_HEIGHT) mask[ny * GRID_WIDTH + nx] = 1;
            }
          }
        }
      }
      if (clip) {
        for (let y = 0; y < GRID_HEIGHT; y++) {
          for (let x = 0; x < GRID_WIDTH; x++) {
            const centerX = x * CELL + CELL / 2;
            if (centerX < clip.left || centerX >= clip.right) mask[y * GRID_WIDTH + x] = 0;
          }
        }
      }
      this.mask = mask;
      return mask;
    }
    if (this.model?.canvas) {
      const sample = surface(GRID_WIDTH, GRID_HEIGHT);
      const context = sample.getContext('2d', { willReadFrequently: true });
      this.model.renderNow?.();
      context.drawImage(this.model.canvas, 0, 0, GRID_WIDTH, GRID_HEIGHT);
      const rgba = context.getImageData(0, 0, GRID_WIDTH, GRID_HEIGHT).data;
      const regions = this.model.regions();
      this.modelRegions = regions;
      const desktop = this.state.prefs.keyboard && !this.state.playtime?.active;
      const keyboard = desktop ? regions[3] : null;
      const mouse = desktop ? regions[4] : null;
      const mask = new Uint8Array(GRID_WIDTH * GRID_HEIGHT);
      for (let y = 0; y < GRID_HEIGHT; y++) {
        for (let x = 0; x < GRID_WIDTH; x++) {
          if (rgba[(y * GRID_WIDTH + x) * 4 + 3] < 96) continue;
          const px = (x + 0.5) * CELL;
          const py = (y + 0.5) * CELL;
          const index = y * GRID_WIDTH + x;
          mask[index] = mouse && inside(px, py, mouse) ? 3
            : keyboard && inside(px, py, keyboard) ? 2 : 1;
        }
      }
      this.includeOverlayInMask(mask);
      this.mask = mask;
      return mask;
    }
    const canvas = surface(GRID_WIDTH, GRID_HEIGHT);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const mask = new Uint8Array(GRID_WIDTH * GRID_HEIGHT);
    ctx.scale(1 / CELL, 1 / CELL);

    const add = (value, draw) => {
      ctx.clearRect(0, 0, 420, 340);
      ctx.save();
      paperCamera(ctx);
      draw();
      ctx.restore();
      const rgba = ctx.getImageData(0, 0, GRID_WIDTH, GRID_HEIGHT).data;
      for (let i = 0; i < mask.length; i++) {
        if (rgba[i * 4 + 3] >= 120) mask[i] = value;
      }
    };
    add(1, () => this.drawCat(ctx, performance.now()));
    if (this.state.prefs.keyboard) {
      if (this.paperPad.masking()) add(2, () => this.paperPad.silhouette(ctx));
      else {
        add(2, () => {
          drawPaperMug(ctx,this.state.prefs,0,true);
          this.state.keyboard.draw(ctx,this.state.prefs);
        });
        add(3, () => drawPaperMouse(ctx,this.state,true));
      }
    }
    this.includeOverlayInMask(mask);
    this.mask = mask;
    return mask;
  }
  includeOverlayInMask(mask) {
    if (typeof document === 'undefined') return;
    const sceneEl = document.querySelector('#pet-scene');
    if (!sceneEl) return;
    const sRect = sceneEl.getBoundingClientRect();
    if (sRect.width <= 0 || sRect.height <= 0) return;
    const overlays = '#pet-note-cloud.visible .pet-note-tag, #pet-note-envelope.visible, #pet-note-actions:not([hidden]), #pet-daydream.visible, #play-prompt:not([hidden]), #wand-strip:not([hidden]), #cannon-strip:not([hidden])';
    for (const el of document.querySelectorAll(overlays)) {
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) continue;
      const x0 = Math.max(0, Math.floor(((r.left - sRect.left) / sRect.width) * GRID_WIDTH) - 1);
      const x1 = Math.min(GRID_WIDTH - 1, Math.ceil(((r.right - sRect.left) / sRect.width) * GRID_WIDTH) + 1);
      const y0 = Math.max(0, Math.floor(((r.top - sRect.top) / sRect.height) * GRID_HEIGHT) - 1);
      const y1 = Math.min(GRID_HEIGHT - 1, Math.ceil(((r.bottom - sRect.top) / sRect.height) * GRID_HEIGHT) + 1);
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          if (!mask[y * GRID_WIDTH + x]) mask[y * GRID_WIDTH + x] = 1;
        }
      }
    }
  }
  zone({ x, y }) {
    if (x < 0 || x >= 420 || y < 0 || y >= 340) return 'none';
    if (this.state.edgePeek || this.edgePeekAmount() > 0.01) {
      return this.mask?.[Math.floor(y / CELL) * GRID_WIDTH + Math.floor(x / CELL)] ? 'body' : 'none';
    }
    if (this.model?.pickToy?.(x, y)) return 'toy';
    const kind = this.mask?.[Math.floor(y / CELL) * GRID_WIDTH + Math.floor(x / CELL)];
    if (kind === 2) return 'desk';
    if (kind === 3) return 'mouse';
    if (this.model) {
      if (this.model.pickTail?.(x, y)) return 'tail';
      if (this.model.pickNose?.(x, y)) return 'nose';
      if (this.model.pickHead(x, y)) return 'head';
      return kind === 1 ? 'body' : 'none';
    }
    if (kind !== 1) return 'none';
    ({x,y}=paperPoint(x,y));
    const [nx, ny, radius] = this.assets.hotspots.nose;
    if (Math.hypot(x - nx, y - ny) < radius) return 'nose';
    if (x >= 259 && y >= 118) return 'tail';
    return y < this.assets.hotspots.headMaxY ? 'head' : 'body';
  }
  drawEdgePeek(ctx, now) {
    const palettes = {
      solidblack: { fur: '#211f23', line: '#100f12', inner: '#211f23', muzzle: '#211f23', eye: '#eab838', spot: null },
      maotao: { fur: '#d2d7dd', line: '#606772', inner: '#efc2c6', muzzle: '#fafbfc', eye: '#87c948', spot: '#4f555e' },
      mainecoon: { fur: '#9d7452', line: '#5c412e', inner: '#e4b2aa', muzzle: '#fbf6ee', eye: '#eba030', spot: '#4b3526' },
      calico: { fur: '#faf5eb', line: '#3d3838', inner: '#edb8bd', muzzle: '#fff8ef', eye: '#d4a13d', spot: '#df843c' },
      ragdoll: { fur: '#f9f6ef', line: '#6d5a50', inner: '#e8c0c0', muzzle: '#fffaf2', eye: '#66a8e5', spot: '#725b50' },
      orange: { fur: '#e9a558', line: '#9d5e2d', inner: '#f1c1b5', muzzle: '#fff1dc', eye: '#99b854', spot: '#b96f2e' },
      black: { fur: '#f8f4ed', line: '#29272b', inner: '#b87b83', muzzle: '#fffaf2', eye: '#edae42', spot: '#29272b' },
      bluegrey: { fur: '#8d98a6', line: '#4d5561', inner: '#cfa0a6', muzzle: '#939eac', eye: '#e59c34', spot: null },
      siamese: { fur: '#eadbc3', line: '#4c3832', inner: '#87645b', muzzle: '#f6ebdb', eye: '#55a9e5', spot: '#513b34' },
      white: { fur: '#fffdf7', line: '#938c85', inner: '#eab8bd', muzzle: '#ffffff', eye: '#55a9e5', spot: null },
      devon: { fur: '#ebe4e8', line: '#6d626c', inner: '#e4b6bc', muzzle: '#f4eef2', eye: '#8dc454', spot: '#a698a5' },
      silvertabby: { fur: '#d2d7dd', line: '#565d68', inner: '#edb9bf', muzzle: '#fafbfc', eye: '#d8b042', spot: '#434952' },
      lihua: { fur: '#947b5c', line: '#4d3c2c', inner: '#d9a49c', muzzle: '#f2e8d8', eye: '#9ac448', spot: '#36291e' },
      goldenshaded: { fur: '#fdf2dc', line: '#8c5d2c', inner: '#f0b8ae', muzzle: '#fff9ed', eye: '#6fc044', spot: '#c98234' },
      silvershaded: { fur: '#fafbfc', line: '#59616c', inner: '#f0bcc3', muzzle: '#ffffff', eye: '#7bc844', spot: '#7d8692' }
    };
    const cc = this.state.prefs.customCat || {};
    const customPalette = {
      fur: cc.fur || '#ebb064',
      line: cc.lineColor && cc.lineColor !== 'auto' ? cc.lineColor : '#5e564e',
      inner: cc.innerColor || '#efb09e',
      muzzle: cc.chestColor || '#fff8ec',
      eye: cc.eyeLeft || '#99b854',
      spot: (cc.tabby || cc.spots || cc.shaded || cc.tuxedo || cc.calicoPatches) ? (cc.patternColor || '#c97b34') : null
    };
    const color = this.state.prefs.coat === 'custom' ? customPalette : (palettes[this.state.prefs.coat] || palettes.maotao);
    const t = now / 250;
    const side = this.state.edgePeekSide || this.state.edgePeek;
    const peekDirection = side === 'left' ? -1 : 1;

    ctx.save();
    ctx.translate(210 - peekDirection * 22, 122 + Math.sin(t * 0.6) * 2);
    ctx.rotate(-peekDirection * 0.18);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.shadowColor = '#17151b50';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 5;

    for (const direction of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(direction * 38, -22);
      ctx.quadraticCurveTo(direction * 52, -49, direction * 55, -76);
      ctx.quadraticCurveTo(direction * 57, -86, direction * 44, -80);
      ctx.lineTo(direction * 12, -53);
      ctx.closePath();
      ctx.fillStyle = color.fur;
      ctx.strokeStyle = color.line;
      ctx.lineWidth = 5;
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.moveTo(direction * 40, -36);
      ctx.lineTo(direction * 48, -67);
      ctx.lineTo(direction * 22, -49);
      ctx.closePath();
      ctx.fillStyle = color.inner;
      ctx.fill();
      if (this.state.prefs.coat === 'maotao' || this.state.prefs.coat === 'mainecoon' || (this.state.prefs.coat === 'custom' && this.state.prefs.customCat?.earTufts)) {
        ctx.fillStyle = this.state.prefs.coat === 'mainecoon' ? '#2f2119' : '#2c3138';
        ctx.beginPath();
        ctx.moveTo(direction * 49, -78);
        ctx.lineTo(direction * 57, -92);
        ctx.lineTo(direction * 45, -83);
        ctx.closePath();
        ctx.fill();
      }
      ctx.shadowBlur = 10;
    }

    ctx.beginPath();
    ctx.ellipse(0, 0, 62, 54, 0, 0, Math.PI * 2);
    ctx.fillStyle = color.fur;
    ctx.strokeStyle = color.line;
    ctx.lineWidth = 5;
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    if (color.spot) {
      ctx.beginPath();
      ctx.ellipse(side === 'left' ? 30 : -30, -21, 20, 29, side === 'left' ? -0.25 : 0.25, 0, Math.PI * 2);
      ctx.fillStyle = color.spot;
      ctx.globalAlpha = 0.72;
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    ctx.fillStyle = color.muzzle;
    ctx.beginPath();
    ctx.ellipse(-13, 19, 22, 15, -0.12, 0, Math.PI * 2);
    ctx.ellipse(13, 19, 22, 15, 0.12, 0, Math.PI * 2);
    ctx.fill();

    for (const eyeX of [-24, 24]) {
      ctx.fillStyle = '#fff9ee';
      ctx.beginPath();
      ctx.ellipse(eyeX, 1, 8.5, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = color.eye;
      ctx.beginPath();
      ctx.ellipse(eyeX + 1, 3, 5, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#27242a';
      ctx.beginPath();
      ctx.ellipse(eyeX + 1.5, 4, 2.2, 4.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(eyeX - 0.5, 0.3, 1.9, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#dc8994';
    ctx.beginPath();
    ctx.moveTo(-6, 18);
    ctx.quadraticCurveTo(0, 14, 6, 18);
    ctx.quadraticCurveTo(3, 25, 0, 25);
    ctx.quadraticCurveTo(-4, 24, -6, 18);
    ctx.fill();
    ctx.strokeStyle = color.line;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 24);
    ctx.lineTo(0, 30);
    ctx.quadraticCurveTo(-6, 35, -12, 31);
    ctx.moveTo(0, 30);
    ctx.quadraticCurveTo(6, 35, 12, 31);
    ctx.stroke();
    ctx.restore();

  }
  drawEdgePaw(ctx, now) {
    const palettes = {
      solidblack: { fur: '#211f23', line: '#100f12', pad: '#b97988' },
      maotao: { fur: '#d2d7dd', line: '#606772', pad: '#efc2c6' },
      mainecoon: { fur: '#9d7452', line: '#5c412e', pad: '#e4b2aa' },
      calico: { fur: '#faf5eb', line: '#3d3838', pad: '#edb8bd' },
      ragdoll: { fur: '#f9f6ef', line: '#6d5a50', pad: '#e8c0c0' },
      orange: { fur: '#e9a558', line: '#9d5e2d', pad: '#f1c1b5' },
      black: { fur: '#f8f4ed', line: '#29272b', pad: '#b87b83' },
      bluegrey: { fur: '#8d98a6', line: '#4d5561', pad: '#cfa0a6' },
      siamese: { fur: '#eadbc3', line: '#4c3832', pad: '#87645b' },
      white: { fur: '#fffdf7', line: '#938c85', pad: '#eab8bd' },
      devon: { fur: '#ebe4e8', line: '#6d626c', pad: '#e4b6bc' },
      silvertabby: { fur: '#d2d7dd', line: '#565d68', pad: '#edb9bf' },
      lihua: { fur: '#947b5c', line: '#4d3c2c', pad: '#d9a49c' },
      goldenshaded: { fur: '#fdf2dc', line: '#8c5d2c', pad: '#f0b8ae' },
      silvershaded: { fur: '#fafbfc', line: '#59616c', pad: '#f0bcc3' },
      custom: { fur: this.state.prefs.customCat?.fur || '#ebb064', line: '#5e564e', pad: this.state.prefs.customCat?.innerColor || '#efb09e' }
    };
    const color = palettes[this.state.prefs.coat] || palettes.maotao;
    const side = this.state.edgePeekSide || this.state.edgePeek;
    const opacity = this.edgePeekAmount();
    if (!side || opacity <= 0.01) return;
    const edge = side === 'left' ? 200 : 220;
    const centerX = edge + (side === 'left' ? -4 : 4);
    const centerY = 190 + Math.sin(now / 230) * 1.8;

    // Only the small paw crosses the screen edge; the arm stays hidden behind it.
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.translate(centerX, centerY);
    ctx.rotate(side === 'left' ? -0.18 : 0.18);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.shadowColor = '#17151b44';
    ctx.shadowBlur = 5;
    ctx.fillStyle = color.fur;
    ctx.strokeStyle = color.line;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 17, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = color.pad;
    for (const [x, y, rx, ry] of [[-8, -8, 4.2, 4.6], [0, -10, 4.2, 4.8], [8, -8, 4.2, 4.6], [0, 3, 6, 4.5]]) {
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  syncPaperSky(now, peek) {
    // The desktop's real atmosphere already uses a transparent 2D canvas.
    // Keep it above the pet and outside both sticker outlines and hit tests.
    const s=this.state,p=s.prefs,host=this.canvas.parentElement;
    const id=(this.model || !host) ? 'none' : p.ambientEffect||'none';
    if (id !== this.paperSkyId) {
      this.paperSky?.destroy();
      this.paperSky=null;
      this.paperSkyId=id;
      if(id!=='none'){
        try { this.paperSky=window.MaoCollectibles?.makeAtmosphere(host,id); }
        catch { /* The lightweight shapes remain usable. */ }
      }
    }
    if(!this.paperSky)return;
    const w=this.canvas.clientWidth,h=this.canvas.clientHeight;
    this.paperSky.frame(now,w,h,Math.min(1.5,window.devicePixelRatio||1),w/2,h*.453,
      w*.095,p.reduceMotion,p.powerSave,!s.edgePeek && peek<.01 && !s.focusMode && !s.dragging,s.typeEnergy);
  }
  draw(now) {
    const ctx = this.context;
    const { width, height } = this.canvas;
    const [baseW, baseH] = this.assets.canvas;
    ctx.setTransform(width / baseW, 0, 0, height / baseH, 0, 0);
    ctx.clearRect(0, 0, baseW, baseH);
    const shakeAmp = (this.state.shake || 0) * 2.4;
    if (shakeAmp > 0.05) {
      ctx.translate(Math.sin(now * 0.09) * shakeAmp, Math.cos(now * 0.13) * shakeAmp * 0.7);
    }
    const clip = this.edgePeekClip();
    if (this.model?.canvas) {
      if (clip) {
        const leftPct = ((clip.left / baseW) * 100).toFixed(2);
        const rightPct = (((baseW - clip.right) / baseW) * 100).toFixed(2);
        this.model.canvas.style.clipPath = `inset(0 ${rightPct}% 0 ${leftPct}%)`;
      } else if (this.model.canvas.style.clipPath) {
        this.model.canvas.style.clipPath = '';
      }
      if (shakeAmp > 0.05) {
        const sx = (Math.sin(now * 0.09) * shakeAmp).toFixed(2);
        const sy = (Math.cos(now * 0.13) * shakeAmp * 0.7).toFixed(2);
        this.model.canvas.style.transform = `translate(${sx}px, ${sy}px)`;
      } else if (this.model.canvas.style.transform) {
        this.model.canvas.style.transform = '';
      }
    }
    if (clip) {
      ctx.save();
      this.clipEdgePeek(ctx);
    }
    const peek = this.edgePeekAmount();
    if(!this.model || this.paperSky)this.syncPaperSky(now,peek);
    if (this.model) {
      this.model.draw(ctx);
      if (peek > 0.01) this.drawEdgePaw(ctx, now);
      if (this.state.prefs.keyboard && !this.state.dragging && !this.state.playtime?.active) {
        this.state.effects.drawKeyRipples(ctx);
        this.state.effects.drawMouseClicks?.(ctx);
      }
    } else if (this.state.edgePeek || peek > 0.01) {
      if (peek < 1) {
        ctx.save();
        ctx.globalAlpha = 1 - peek;
        paperCamera(ctx);
        this.drawCat(ctx, now);
        ctx.restore();
      }
      if (peek > 0.01) {
        ctx.save();
        ctx.globalAlpha = peek;
        this.drawEdgePeek(ctx, now);
        ctx.restore();
        this.drawEdgePaw(ctx, now);
      }
    } else {
      paperCamera(ctx);
      const desk = this.state.prefs.keyboard && !this.state.dragging;
      if (!this.state.dragging && !this.paperSky && !this.state.focusMode) atmosphere(ctx, this.state.prefs.ambientEffect, this.state.prefs.reduceMotion ? 0 : now);
      this.drawCat(ctx, now);
      if (desk) {
        const keyboard = () => {
          drawPaperMug(ctx,this.state.prefs,now);
          drawPaperMouse(ctx,this.state);
          this.state.keyboard.draw(ctx,this.state.prefs);
        };
        if (this.paperPad.tick(now)) this.paperPad.render(ctx,keyboard);
        else {
          keyboard();
          drawLightPaw(ctx, this.state, this.state.leftPaw);
          drawLightPaw(ctx, this.state, this.state.rightPaw);
        }
      }
    }
    if (!this.model && this.state.prefs.keyboard && !this.state.dragging && !this.paperPad.masking()) {
      this.state.effects.drawKeyRipples(ctx);
      this.state.effects.drawMouseClicks?.(ctx);
    }
    if (!this.state.edgePeek) {
      if (!this.state.playtime?.care) this.drawFocusTimer(ctx);
      if (!this.state.playtime?.active) this.state.effects.drawFloatingLetters(ctx,this.model?1:cameraScale);
      this.state.effects.drawParticles(ctx);
    }
    if (clip) ctx.restore();
  }
  drawFocusTimer(ctx) {
    const state = this.state;
    if (!state.focusMode) return;
    const total = Math.max(0, Math.ceil(state.focusRemaining));
    const minutes = Math.floor(total / 60);
    const seconds = total % 60;
    const digits = String(minutes).padStart(2, '0') + ':' + String(seconds).padStart(2, '0');
    const patterns = [
      [1, 1, 1, 1, 1, 1, 0], [0, 1, 1, 0, 0, 0, 0],
      [1, 1, 0, 1, 1, 0, 1], [1, 1, 1, 1, 0, 0, 1],
      [0, 1, 1, 0, 0, 1, 1], [1, 0, 1, 1, 0, 1, 1],
      [1, 0, 1, 1, 1, 1, 1], [1, 1, 1, 0, 0, 0, 0],
      [1, 1, 1, 1, 1, 1, 1], [1, 1, 1, 1, 0, 1, 1]
    ];
    const digitW = 11, digitH = 19, thick = 2.5, gap = 2.5, colonW = 4;
    const width = digitW * 4 + gap * 3 + colonW + 6;
    const x = (420 - width) / 2;
    const y = 291;
    ctx.save();
    ctx.shadowColor = 'rgba(18, 20, 18, 0.85)';
    ctx.shadowBlur = 2.5;
    ctx.strokeStyle = 'rgba(18, 20, 18, 0.82)';
    ctx.lineWidth = 1.4;
    ctx.fillStyle = '#76efba';
    const segments = [
      [thick, 0, digitW - thick * 2, thick],
      [digitW - thick, thick, thick, digitH / 2 - thick],
      [digitW - thick, digitH / 2, thick, digitH / 2 - thick],
      [thick, digitH - thick, digitW - thick * 2, thick],
      [0, digitH / 2, thick, digitH / 2 - thick],
      [0, thick, thick, digitH / 2 - thick],
      [thick, digitH / 2 - thick / 2, digitW - thick * 2, thick]
    ];
    let cx = x;
    for (const char of digits) {
      if (char === ':') {
        ctx.strokeRect(cx + 1, y + 5, 2, 2);
        ctx.fillRect(cx + 1, y + 5, 2, 2);
        ctx.strokeRect(cx + 1, y + 12, 2, 2);
        ctx.fillRect(cx + 1, y + 12, 2, 2);
        cx += colonW + 4;
        continue;
      }
      for (let i = 0; i < 7; i++) {
        if (!patterns[Number(char)][i]) continue;
        const [sx, sy, sw, sh] = segments[i];
        ctx.beginPath();
        ctx.roundRect(cx + sx, y + sy, sw, sh, Math.min(thick / 2, 1.2));
        ctx.stroke();
        ctx.fill();
      }
      cx += digitW + gap;
    }
    ctx.restore();
  }
  drawCat(ctx, now) {
    drawLightCat(ctx, this.state, now);
    if (this.state.focusMode || this.state.prefs.accessory === 'headphones') this.drawFocusHeadphones(ctx);
  }
  drawFocusHeadphones(ctx) {
    ctx.save();
    ctx.lineCap = 'round';
    // Outlined slender headband arching lightly over the crown without pressing on it
    ctx.beginPath();
    ctx.moveTo(154, 102);
    ctx.bezierCurveTo(150, 48, 174, 34, 210, 34);
    ctx.bezierCurveTo(246, 34, 270, 48, 266, 102);
    ctx.strokeStyle = '#242326';
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.strokeStyle = '#83b29a';
    ctx.lineWidth = 6.5;
    ctx.stroke();
    // Compact rounded earcups seated on the lower temples
    for (const [cx, cy, rot] of [[154, 104, -0.1], [266, 104, 0.1]]) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.fillStyle = '#83b29a';
      ctx.strokeStyle = '#242326';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 7.5, 13.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
}
