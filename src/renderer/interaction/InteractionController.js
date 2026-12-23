import { headSpan } from '../snow-profile.js';

const names = {
  ' ': 'Space', Enter: 'Enter', Backspace: '⌫', Delete: 'Del', Escape: 'Esc',
  Tab: 'Tab', Shift: 'Shift', Control: 'Ctrl', Alt: 'Alt', Meta: '⌘',
  CapsLock: 'Caps', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→'
};
export const EDGE_PEEK_LONG_PRESS_MS = 380;
const DRAG_START_DISTANCE = 7;
function labelFor(key, code) {
  return Object.hasOwn(names, key) ? names[key]
    : /^(Key|Digit)/.test(code) ? code.replace(/^(Key|Digit)/, '')
    : key.length === 1 ? key.toUpperCase() : key.slice(0, 5);
}

export class InteractionController {
  constructor(canvas, renderer, state, api, onTyping) {
    Object.assign(this, { canvas, renderer, state, api, onTyping });
    this.lastKey = -Infinity;
    this.privateFormUntil = 0;
    if (typeof window.BroadcastChannel === 'function') {
      const privacy = new window.BroadcastChannel('maotao.account.privacy.v1');
      privacy.onmessage = ({data}) => {
        // A short lease keeps input responsive even if a settings window is destroyed.
        this.privateFormUntil = performance.now() + (data === true ? 3800 : 160);
      };
      window.addEventListener('pagehide', () => privacy.close(), {once:true});
    }
    this.rubDistance = 0;
    this.edgePeek = null;
    // A snowball, sponge or treat can cross transparent pixels mid-stroke.
    // Native click-through must resume on release, even on a cancelled drag.
    if (api.petHold) {
      let captured = false;
      const hold = value => {
        if (captured === value) return;
        captured = value;
        api.petHold(value);
      };
      window.addEventListener('gotpointercapture', e => { if (e.target === canvas) hold(true); }, true);
      window.addEventListener('lostpointercapture', e => { if (e.target === canvas) hold(false); }, true);
      window.addEventListener('blur', () => hold(false));
      window.addEventListener('pagehide', () => hold(false));
    }
    canvas.addEventListener('pointerdown', event => this.down(event));
    canvas.addEventListener('pointermove', event => this.move(event));
    canvas.addEventListener('pointerup', event => this.up(event, true));
    canvas.addEventListener('lostpointercapture', event => this.up(event, false));
    canvas.addEventListener('pointerleave', () => { this.rub = null; this.rubDistance = 0; });
    canvas.addEventListener('contextmenu', event => {
      event.preventDefault();
      api.openMenu();
    });
    canvas.addEventListener('wheel', event => this.wheel(event), { passive: false });
    window.addEventListener('contextmenu', event => event.preventDefault());
    window.addEventListener('keydown', event => this.keydown(event));
    api.onCursor(point => {
      // The main process sends cursor position only. This is independent of the
      // opt-in keyboard hook and lets the cat track the cursor across the desktop.
      state.cursor(point.x, point.y, true, point);
    });
    api.onDragMove?.(delta => {
      if (delta && Number.isFinite(delta.dx)) state.dragMove?.(delta.dx, delta.dy || 0);
    });
    api.onEdgePeek?.(side => {
      this.edgePeek = side === 'left' || side === 'right' ? side : null;
      state.setEdgePeek?.(this.edgePeek);
    });
    api.onInput(input => this.input(input));
    api.onAction(action => {
      if (action === 'input-on') this.globalInput = true;
      if (action === 'input-off') this.globalInput = false;
      state.perform(action);
    });
  }
  wheel(event) {
    if (!event.ctrlKey || this.state.dragging) return;
    event.preventDefault();
    const now = performance.now();
    if (this.lastWheelAt && now - this.lastWheelAt < 80) return;
    this.lastWheelAt = now;
    const cur = Number.isFinite(this.state.prefs.scale) ? this.state.prefs.scale : 1;
    const step = event.deltaY < 0 ? 0.05 : -0.05;
    const next = Math.round(Math.max(0.5, Math.min(2.0, cur + step)) * 100) / 100;
    if (next !== cur) {
      this.api.menuCommand?.({ type: 'set', key: 'scale', value: next });
    }
  }
  point(event) {
    const rect = this.canvas.getBoundingClientRect();
    return { x: (event.clientX - rect.left) * 420 / rect.width, y: (event.clientY - rect.top) * 340 / rect.height };
  }
  down(event) {
    if (event.button !== 0 || this.pointer) return;
    const point = this.point(event);
    if (this.state.playtime?.down(event, point)) {
      this.api.count('clicks');
      return;
    }
    const zone = this.renderer.zone(point);
    if (zone === 'none') return;
    this.api.claimInputOwner?.();
    this.api.count('clicks');
    if (this.edgePeek) {
      this.canvas.setPointerCapture(event.pointerId);
      this.pointer = { zone, point, id: event.pointerId, dragging: false, tucked: true };
      this.api.edgePeekPress?.(true);
      this.peekPressTimer = setTimeout(() => {
        if (this.pointer?.id === event.pointerId && this.pointer.tucked && !this.pointer.dragging) this.beginDrag();
      }, EDGE_PEEK_LONG_PRESS_MS);
      return;
    }
    if (zone === 'toy') {
      this.api.count('pets');
      return this.state.playToy();
    }
    if (zone === 'mouse') return this.state.mouse(true);
    // Allow dragging from head, nose, body, tail or desk; quick click without drag triggers pet/poke.
    this.canvas.setPointerCapture(event.pointerId);
    this.pointer = { zone, point, id: event.pointerId, dragging: false, longPressed: false };
    if (zone === 'head') {
      this.longPressTimer = setTimeout(() => {
        if (this.pointer?.id === event.pointerId && !this.pointer.dragging) {
          this.pointer.longPressed = true;
          this.state.pet(false, 'long_press');
          this.api.count('pets');
          this.longPressInterval = setInterval(() => {
            if (this.pointer?.id === event.pointerId && !this.pointer.dragging) {
              this.state.pet(false, 'long_press');
              this.api.count('pets');
            } else {
              clearInterval(this.longPressInterval);
              this.longPressInterval = null;
            }
          }, 650);
        }
      }, 420);
    }
  }
  clearLongPress() {
    clearTimeout(this.longPressTimer);
    clearInterval(this.longPressInterval);
    this.longPressTimer = null;
    this.longPressInterval = null;
  }
  beginDrag() {
    this.clearLongPress();
    clearTimeout(this.peekPressTimer);
    this.peekPressTimer = null;
    this.pointer.dragging = true;
    this.state.setDragging(true);
    this.state.clearPaws();
    this.canvas.style.cursor = 'grabbing';
    if (this.pointer.tucked) this.api.dragStartFromEdgePeek?.();
    else this.api.dragStart(this.pointer.point);
  }
  move(event) {
    const point = this.point(event);
    if (this.state.playtime?.move(event, point)) return;
    if (this.pointer?.dragging) return;
    if (this.pointer) {
      const start = this.pointer.point;
      if (Math.hypot(point.x - start.x, point.y - start.y) > DRAG_START_DISTANCE) this.beginDrag();
      return;
    }
    const zone = this.renderer.zone(point);
    this.canvas.style.cursor = zone === 'desk' || zone === 'mouse' ? 'grab' : zone === 'none' ? 'default' : 'pointer';
    this.state.cursor(point.x, point.y, zone === 'mouse');
    if (zone === 'head') {
      if (this.rub) this.rubDistance += Math.hypot(this.rub.x - point.x, this.rub.y - point.y);
      if (this.rubDistance >= 26) {
        this.state.pet(false, 'rub');
        this.api.count('pets');
        this.rubDistance = 0;
      }
      this.rub = point;
    } else {
      this.rub = null;
      this.rubDistance = 0;
    }
  }
  up(event, clicked) {
    if (this.state.playtime?.up(event, clicked)) return;
    if (this.pointer?.id !== event.pointerId) return;
    this.clearLongPress();
    clearTimeout(this.peekPressTimer);
    this.peekPressTimer = null;
    const { zone, dragging, tucked, longPressed } = this.pointer;
    this.pointer = null;
    if (tucked) this.api.edgePeekPress?.(false);
    if (dragging) this.api.dragEnd(headSpan(this.renderer.model));
    else if (longPressed) { /* handled continuously while holding */ }
    else if (clicked && tucked) { this.state.pet(true, 'tap'); this.api.count('pets'); }
    else if (clicked && zone === 'head') {
      const now = performance.now();
      if (this.lastHeadTapAt && now - this.lastHeadTapAt < 360) {
        this.lastHeadTapAt = 0;
        this.state.slowBlink?.();
        this.api.count('pets');
      } else {
        this.lastHeadTapAt = now;
        this.state.pet(true, 'tap');
        this.api.count('pets');
      }
    }
    else if (clicked && zone === 'nose') this.state.poked('nose');
    else if (clicked && zone === 'body') this.state.poked('belly');
    else if (clicked && zone === 'tail') this.state.poked('tail');
    this.state.setDragging(false);
    this.state.lastActivity = performance.now();
    this.canvas.style.cursor = 'default';
  }
  keydown(event) {
    if (event.key === 'Escape' && this.state.playtime?.active) {
      this.state.playtime.returnHome();
      return;
    }
    if (this.state.standbyMode) return;
    this.api.claimInputOwner?.();
    const now = performance.now();
    if (event.repeat && now - this.lastKey < 28) return;
    if ((event.isComposing || event.key === 'Process') && !event.code.startsWith('Key')) return;
    this.lastKey = now;
    this.api.count('keys');
    this.input({ kind: 'local', code: event.code, key: event.key, ctrl: Boolean(event.ctrlKey || event.metaKey) });
  }
  input(input) {
    if (input.kind !== 'mouse') this.onTyping?.();
    if(this.state.playtime?.tool&&input.code==='Escape'){this.state.playtime.returnHome();return}
    if (this.state.playtime?.input(input.kind === 'mouse')) return;
    if (this.state.standbyMode) return;
    const kb = this.state.keyboard;
    if (input.kind === 'mouse') return this.state.mouse(true, input.side);
    if (performance.now() < this.privateFormUntil) return;
    if (input.kind === 'local') return this.state.key(
      kb.resolveKey(input.code, input.key), labelFor(input.key, input.code), false, { ctrl: Boolean(input.ctrl) }
    );
    // When not in privacy mode, map the exact in-memory keycap & label so paws and floating chips match the pressed key 1:1.
    if (input.code && !this.state.prefs.privacyMode) {
      return this.state.key(kb.resolveKey(input.code, input.label), input.label || labelFor('', input.code), true, { ctrl: Boolean(input.ctrl) });
    }
    // Generic targets in privacy mode avoid revealing the physical key in another application.
    const code = input.category === 'space' ? 'Space'
      : input.category === 'number' ? input.side === 'left' ? 'Digit3' : 'Digit8'
      : input.side === 'left' ? 'KeyD' : 'KeyK';
    this.state.key(kb.resolveKey(code), null, true, { ctrl: false });
  }
}
