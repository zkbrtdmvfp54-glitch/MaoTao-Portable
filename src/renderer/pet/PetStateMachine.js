import { paperPoint } from './PaperAssets.js';
import { clamp, lerp } from '../geometry.js';
import { createPaw, springStep, strike, updatePaw } from './PawMotion.js';
import { WellnessMonitor } from './WellnessAndLoop.js';

// Screen projection of the rig's two raised wrists while typing.
const hoverLeft = paperPoint(190.5,215);
const hoverRight = paperPoint(229.5,215);
export class PetStateMachine {
  constructor(assets, keyboard, sound, effects, status) {
    Object.assign(this, { assets, keyboard, sound, effects, status });
    const { layers } = assets;
    this.leftPaw = createPaw(...layers.left.anchor);
    this.rightPaw = createPaw(...layers.right.anchor);
    [this.mouseX, this.mouseY] = layers.mouse.anchor;
    this.targetMouseX = this.mouseX;
    this.targetMouseY = this.mouseY;
    this.prefs = {};
    this.lastActivity = performance.now();
    this.nextBlink = this.lastActivity + 2800;
    this.nextZzz = 0;
    this.tilt = this.targetTilt = this.tiltVel = 0;
    this.sleepBlend = this.poke = this.petEnergy = this.blink = this.lean = this.mousePress = 0;
    this.tailPhase = this.spaceToggle = this.typeEnergy = 0;
    this.lastMouse = -Infinity;
    this.wakeUntil = 0;
    this.sleeping = this.manualSleep = this.dragging = false;
    this.edgePeek = null;
    this.edgePeekSide = null;
    this.edgePeekBlend = 0;
    this.edgePeekTransition = null;
    this.lastVisual = this.lastActivity;
    this.model = null;
    this.lastPointer = null;
    this.focusMode = false;
    this.standbyMode = false;
    this.focusRemaining = 25 * 60;
    this.onFocusComplete = null;
    this.lastLinkedLetter = '';
    this.eventBus = null;
    this.keyTimestamps = [];
    this.typingCps = 0;
    this.frenzy = false;
    this.frenzyCandidateSince = 0;
    this.lastFrenzyBadgeAt = -Infinity;
    this.shake = 0;
    this.easterUntil = 0;
    this.lastEasterByKind = new Map();
    this.backspaceTimes = [];
    this.enterTimes = [];
    this.lastCursorMoveAt = this.lastActivity;
    this.lastIdleTickAt = this.lastActivity;
    this.wellness = new WellnessMonitor();
    this.fsmState = 'IDLE_BREATHE';
  }
  onSystemResume(now = performance.now()) {
    this.playtime?.stop();
    this.lastActivity = now;
    this.lastCursorMoveAt = now;
    this.lastIdleTickAt = now;
    this.clearPaws();
    this.keyTimestamps.length = 0;
    this.frenzy = false;
    this.frenzyCandidateSince = 0;
    this.shake = 0;
    if (!this.manualSleep) this.wake(now);
    this.model?.notifyActivity?.();
  }
  setEventBus(bus) {
    this.eventBus = bus || null;
  }
  emitEvent(type, detail) {
    this.eventBus?.emit?.(type, detail);
  }
  currentFsmState() {
    const now = performance.now();
    if (this.dragging) return 'DRAGGING';
    if (this.edgePeek) return 'EDGE_PEEK';
    if (this.poke > 0) return 'POKE_ANGRY';
    if (now < this.easterUntil) return 'SHORTCUT_EASTER';
    if (this.petEnergy > 0.12) return 'PETTING_HAPPY';
    if (this.frenzy && this.typeEnergy > 0.02) return 'TYPING_FRENZY';
    if (this.typeEnergy > 0.02) return 'TYPING_NORMAL';
    if (this.focusMode) return 'FOCUS_POMODORO';
    if (this.sleeping) return 'SLEEPING';
    return 'IDLE_BREATHE';
  }
  linkedVisualLabel(keyObj) {
    const leftPool = 'QWERASDFZXCVTGB';
    const rightPool = 'YUIOPHJKLNM';
    const allPool = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const pool = keyObj.id === 'Space' ? allPool
      : keyObj.uCenter < 0 ? leftPool : rightPool;
    let letter = pool[Math.floor(Math.random() * pool.length)];
    if (letter === this.lastLinkedLetter && pool.length > 1) {
      letter = pool[(pool.indexOf(letter) + 1 + Math.floor(Math.random() * (pool.length - 1))) % pool.length];
    }
    this.lastLinkedLetter = letter;
    return letter;
  }
  onGamepadInput(label) {
    if (this.playtime?.input(false)) return;
    if (typeof label !== 'string' || !label || this.standbyMode || this.dragging || this.edgePeek) return;
    if (!this.prefs.keyboard || this.prefs.showKeyChips === false || this.prefs.privacyMode) return;
    const now = performance.now();
    this.wake(now);
    this.lastVisual = now;
    this.wellness?.recordActivity(now);
    const kbBox = this.assets.layers.keyboard.box;
    const spread = (Math.random() - 0.5) * Math.min(24, kbBox[2] * 0.12);
    this.effects.spawnFloatingLetter(
      label.slice(0, 2),
      clamp(kbBox[0] + kbBox[2] * 0.5 + spread, kbBox[0] + 18, kbBox[0] + kbBox[2] - 18),
      kbBox[1] + 2,
      'gamepad',
      this.prefs.keyBubbleStyle || 'classic'
    );
    this.emitEvent('pet:gamepad-input', { label });
  }
  setModel(model) {
    this.model = model;
    this.keyboard.setDesk?.(this.prefs, !model);
    if (!model) {
      // Neutral paws sit at the back of the desk, matching the 3D rest pose.
      Object.assign(this.leftPaw, createPaw(192,254));
      Object.assign(this.rightPaw, createPaw(228,254));
    }
    this.model?.setOnHandoverStage?.(stage => {
      if (stage === 'argue-in') this.sound.playHandoverArgue?.('incoming');
      else if (stage === 'argue-out') this.sound.playHandoverArgue?.('outgoing');
    });
  }
  setDragging(enabled) {
    const next = Boolean(enabled);
    if (this.dragging === next) return;
    this.dragging = next;
    if (next) {
      this.effects.floatingLetters.length = 0;
      this.effects.keyRipples.length = 0;
    }
    this.model?.setDragging?.(next);
  }
  setEdgePeek(side) {
    const next = side === 'left' || side === 'right' ? side : null;
    if (this.edgePeek === next) return;
    const now = performance.now();
    if (next) this.edgePeekSide = next;
    this.edgePeek = next;
    this.edgePeekTransition = {
      from: this.edgePeekBlend,
      to: next ? 1 : 0,
      start: now,
      duration: next ? 240 : 260
    };
    if (this.edgePeek) {
      this.sleeping = false;
      this.manualSleep = false;
      this.clearPaws();
      this.effects.floatingLetters.length = 0;
      this.effects.keyRipples.length = 0;
    } else {
      this.lastActivity = now;
    }
    this.model?.setEdgePeek?.(this.edgePeek);
  }
  dragMove(dx, dy) {
    if (!this.dragging) return;
    this.model?.dragImpulse?.(dx, dy);
  }
  configure(prefs) {
    const wasFocusMode = this.focusMode;
    const wasStandbyMode = this.standbyMode;
    if (Boolean(this.prefs.leftMouse) !== Boolean(prefs.leftMouse)) {
      this.mouseX = this.targetMouseX = prefs.leftMouse ? 350 : 70;
      this.lean = 0;
    }
    this.prefs = prefs;
    this.keyboard.setDesk?.(prefs,!this.model);
    this.focusMode = Boolean(prefs.focusMode);
    this.standbyMode = Boolean(prefs.standbyMode);
    this.model?.setStandbyMode?.(this.standbyMode);
    if (this.standbyMode && !wasStandbyMode) {
      this.sleeping = false;
      this.clearPaws();
      this.keyboard.keys.forEach(key => { key.press = key.glow = 0; });
      this.effects.floatingLetters.length = 0;
      this.effects.keyRipples.length = 0;
    }
    if (this.focusMode !== wasFocusMode) {
      const mins = Number.isInteger(prefs.focusMinutes) ? prefs.focusMinutes : 25;
      this.focusRemaining = mins * 60;
      this.model?.setFocusMode(this.focusMode);
      if (this.focusMode) {
        this.wake();
        this.status(`专注模式开始 · ${String(mins).padStart(2, '0')}:00`);
      }
    }
    if (this.keyboard.mode !== prefs.view) this.keyboard.setMode(prefs.view);
    this.sound.configure(prefs);
    this.effects.theme = prefs.theme;
    if (!prefs.keyboard) {
      this.clearPaws();
      this.effects.floatingLetters.length = 0;
      this.effects.keyRipples.length = 0;
      for (const key of this.keyboard.keys) key.press = key.glow = 0;
    }
    this.lastVisual = performance.now();
  }
  petName() {
    return this.prefs.coat === 'maotao' ? '毛桃' : '猫咪';
  }
  clearPaws() {
    Object.assign(this.leftPaw, createPaw(this.leftPaw.restX, this.leftPaw.restY));
    Object.assign(this.rightPaw, createPaw(this.rightPaw.restX, this.rightPaw.restY));
    this.lean = this.mousePress = 0;
    this.lastMouse = -Infinity;
  }
  wake(now = performance.now()) {
    this.lastActivity = now;
    this.model?.notifyActivity?.();
    if (!this.sleeping && !this.model?.isSleeping?.()) return;
    this.manualSleep = false;
    this.model?.trigger('wake');
    this.sleeping = false;
    this.wakeUntil = now + 380;
    this.nextBlink = now + 1700;
    this.status(`${this.petName()}醒来啦`);
  }
  setSleep(manual = false) {
    this.playtime?.stop();
    this.manualSleep = Boolean(manual);
    this.model?.trigger(manual ? 'manual-sleep' : 'sleep');
    this.sleeping = true;
    this.poke = this.petEnergy = this.typeEnergy = 0;
    this.nextZzz = 0;
    this.clearPaws();
    this.status(`${this.petName()}睡着了`);
  }
  perform(action) {
    if (this.playtime?.start(action)) return;
    if (action !== 'input-on' && action !== 'input-off') this.playtime?.stop();
    switch (action) {
      case 'pet': this.pet(true); break;
      case 'poke': this.poked('nose'); break;
      case 'yarn': this.playToy(); break;
      case 'spin':
        this.wake();
        this.model?.playSpin?.();
        this.status(`${this.petName()}转圈给你看`);
        break;
      case 'angry':
        this.wake();
        this.model?.trigger('anger');
        this.status(`${this.petName()}装作生气`);
        break;
      case 'curious':
        this.wake();
        this.model?.playCurious?.();
        this.status(`${this.petName()}好奇地看着你`);
        break;
      case 'butterfly': this.playButterfly(); break;
      case 'wash': this.playWash(); break;
      case 'yawn': this.playYawn(); break;
      case 'tilt': this.wake(); this.model?.playTilt?.(); this.status(`${this.petName()}歪着头看你`); break;
      case 'ear': this.wake(); this.model?.playEar?.(); this.status(`${this.petName()}抖了抖耳朵`); break;
      case 'slowBlink': this.wake(); this.model?.playSlowBlink?.(); this.status(`${this.petName()}温柔地冲你眨眼`); break;
      case 'sleep': (this.sleeping || this.model?.isSleeping?.()) ? this.wake() : this.setSleep(true); break;
      case 'input-on': this.status('跨应用联动已开启'); break;
      case 'input-off': this.status('跨应用联动已暂停'); break;
    }
  }
  pet(withMeow, kind = 'tap') {
    if (this.dragging) return;
    this.model?.trigger('pet');
    this.wake();
    this.poke = 0;
    this.petEnergy = clamp(this.petEnergy + (kind === 'long_press' ? 0.65 : 0.95), 1.15, 2.5);
    this.clearPaws();
    const [headX, headY] = this.model?.headTop?.() ?? [166, 102];
    this.petComboCount = (this.petComboCount || 0) + 1;
    const isStarBonus = this.petComboCount % 5 === 0;
    if (isStarBonus) {
      this.effects.spawnStarlightReward?.(headX, headY - 4, { bonus: true });
    }
    this.effects.spawnHeartBubbles(headX, headY - 3);
    this.effects.spawnKaomojiBubble('face', headX + 2, headY - 3, {
      delay: 0.28, color: '#f3f0e9', size: 17, expression: 'happy'
    });
    if (withMeow) {
      this.effects.spawnKaomojiBubble('purr', headX - 2, headY - 3, {
        delay: 0.96, color: '#f3f0e9', size: 13
      });
      this.sound.playMeow();
    }
    this.sound.playPurr();
    this.emitEvent('pet:petted', { kind, energy: Number(this.petEnergy.toFixed(2)), starBonus: isStarBonus });
    this.status(isStarBonus ? `${this.petName()}超开心，掉落星光小鱼干 ✦` : kind === 'long_press' ? `${this.petName()}舒服地呼噜噜` : `${this.petName()}眯起眼睛蹭了蹭你`);
  }
  poked(part) {
    const mood = this.prefs.personality || 'balanced';
    const angry = part === 'belly' || part === 'tail' || (mood === 'feisty' && part === 'nose');
    this.model?.trigger(angry ? 'anger' : 'poke');
    this.wake();
    this.petEnergy = 0;
    this.poke = mood === 'timid' ? 0.72 : 0.55;
    this.clearPaws();
    const [headX, headY] = this.model?.headTop?.() ?? [166, 102];
    this.effects.spawnKaomojiBubble('face', headX, headY - 3, {
      color: angry ? '#e8c4b1' : '#f3f0e9', size: 16,
      expression: angry ? 'angry' : 'surprised'
    });
    this.sound.playMeow('surprised');
    this.status(part === 'nose' ? '戳到了小鼻子' : part === 'tail' ? '被抓到尾巴啦' : '戳到了软肚子');
  }
  playToy() {
    if (this.dragging) return;
    this.wake();
    this.model?.playToy();
    this.sound.playPurr();
    const [headX, headY] = this.model?.headTop?.() ?? [166, 102];
    this.effects.spawnHeartBubbles(headX, headY - 3);
    this.status(`${this.petName()}追着毛线球玩`);
  }
  playButterfly() {
    if (this.dragging) return;
    this.wake();
    this.model?.playButterfly?.();
    this.sound.playPurr();
    const [headX, headY] = this.model?.headTop?.() ?? [166, 102];
    this.effects.spawnHeartBubbles(headX, headY - 3);
    this.status(`${this.petName()}追着蝴蝶玩`);
  }
  playWash() {
    if (this.dragging) return;
    this.wake();
    this.model?.playWash?.();
    this.sound.playPurr();
    this.status(`${this.petName()}舔爪子洗脸中`);
  }
  playYawn() {
    if (this.dragging) return;
    this.wake();
    this.model?.playYawn?.();
    this.status(`${this.petName()}打了个大哈欠`);
  }
  cursor(x, y, followMouse, nativePoint) {
    if (this.playtime?.tool) {
      this.playtime.aim(nativePoint || {x,y});
      this.lastActivity=this.lastVisual=performance.now();
      return;
    }
    if (this.edgePeek || this.playtime?.active) return;
    const now = performance.now();
    if (this.dragging) return;
    if (!this.model && !this.edgePeek) ({x,y}=paperPoint(x,y));
    const moved = !this.lastPointer || Math.hypot(x - this.lastPointer.x, y - this.lastPointer.y) >= 1;
    if (moved) {
      if (!this.manualSleep) this.wake(now);
      this.lastVisual = now;
      this.lastCursorMoveAt = now;
    }
    this.model?.setCursor(x, y);
    if (moved && this.lastPointer) {
      this.model?.pointerMoved(x - this.lastPointer.x, y - this.lastPointer.y);
    }
    if (moved) this.lastPointer = { x, y };
    const mirror = this.prefs.mirrorMouse ? -1 : 1;
    this.targetTilt = clamp(((x - 199) * mirror) / 8000, -0.026, 0.026);
    if (followMouse && this.prefs.keyboard) {
      this.lastMouse = now;
      this.targetMouseX = (this.prefs.leftMouse ? 350 : 70) + clamp(((x - 199) * mirror) / 19, -7, 7);
      this.targetMouseY = 287 + clamp(((y - 139) * mirror) / 22, -5, 5);
    }
  }
  mouse(toyMouse, side = 'left') {
    const now = performance.now();
    this.wake(now);
    this.model?.tapMouse(side);
    this.sound.playMouseClick();
    this.lastVisual = now;
    if (!this.prefs.keyboard || !toyMouse || this.dragging || this.petEnergy > 0.12 || this.poke > 0) return;
    this.lastMouse = now;
    this.mousePress = 1;
    this.emitEvent('pet:mouse', { side });
    const mBox = this.model?.regions?.()?.[4];
    const mx = mBox ? mBox[0] + mBox[2] * 0.5 : this.mouseX;
    const my = mBox ? mBox[1] + mBox[3] * 0.42 : this.mouseY - 6;
    this.effects.spawnMouseClick?.(mx, my, side);
    this.effects.spawnKeyRipple(this.mouseX + (side === 'right' ? 7 : -4), this.mouseY - 6, 'accent');
  }
  key(keyObj, label, linked = false, meta = {}) {
    if (this.model?.host) this.model.host.dataset.keyGate = JSON.stringify({
      keyboard: !!this.prefs.keyboard, standby: this.standbyMode, dragging: this.dragging,
      linked, petting: this.petEnergy > 0.12, poked: this.poke > 0
    });
    if (!keyObj || this.standbyMode || this.dragging || this.edgePeek) return;
    const now = performance.now();
    this.wake(now);
    if (!this.prefs.keyboard) return;
    if (!linked && (this.petEnergy > 0.12 || this.poke > 0)) return;
    this.keyTimestamps.push(now);
    if (this.keyTimestamps.length > 64) this.keyTimestamps.shift();
    this.wellness?.recordActivity(now);
    this.typeEnergy = 1;
    this.emitEvent('pet:keystroke', { keyId: keyObj.id, cps: Number(this.typingCps.toFixed(1)), isFrenzy: this.frenzy });
    const heavySlam = this.handleShortcutEaster(keyObj, meta, now);
    this.model?.tapKey(keyObj.id);
    const space = keyObj.id === 'Space';
    this.sound.playKeyClick(keyObj.uCenter, keyObj.row, space);
    this.keyboard.pressKey(keyObj);
    this.effects.spawnKeyRipple(keyObj.cx, keyObj.cy, keyObj.type);
    const allowChips = this.prefs.showKeyChips !== false && !this.prefs.privacyMode;
    const isGamepad = this.prefs.gamepadMode === 'gamepad';
    const gpMap = { KeyW: '↑', ArrowUp: '↑', KeyS: '↓', ArrowDown: '↓', KeyA: '←', ArrowLeft: '←', KeyD: '→', ArrowRight: '→' };
    const gpFace = ['X', 'Y', 'A', 'B', '↑', '↓', '←', '→'];
    const visualLabel = allowChips
      ? (isGamepad ? (gpMap[keyObj.id] || gpFace[(keyObj.id.charCodeAt(0) + keyObj.row) % gpFace.length]) : (label || (linked ? this.linkedVisualLabel(keyObj) : null)))
      : null;
    if (visualLabel) {
      const kbBox = this.assets.layers.keyboard.box;
      const spread = linked ? (Math.random() - 0.5) * kbBox[2] * 0.28 : (Math.random() - 0.5) * 10;
      const spawnX = clamp(keyObj.cx + spread, kbBox[0] + 18, kbBox[0] + kbBox[2] - 18);
      const spawnY = kbBox[1] + 2 + (Math.random() - 0.5) * 6;
      this.effects.spawnFloatingLetter(
        visualLabel,
        spawnX,
        spawnY,
        isGamepad ? `gp_${visualLabel}` : keyObj.type,
        this.prefs.keyBubbleStyle || 'classic'
      );
    }

    const fire = (paw, x) => {
      const side = paw === this.leftPaw ? 'left' : 'right';
      strike(paw, x, keyObj.cy, this.assets.states['type_' + side].duration);
    };
    const holdingMouse = this.lean > 0.34 || this.mousePress > 0;
    if (heavySlam && !holdingMouse) {
      this.shake = 1.0;
      fire(this.leftPaw, keyObj.cx - 14);
      fire(this.rightPaw, keyObj.cx + 14);
      this.effects.spawnKeyRipple(keyObj.cx, keyObj.cy, 'space');
    } else if (space) {
      if (holdingMouse) return this.prefs.leftMouse ? fire(this.leftPaw,keyObj.cx-14) : fire(this.rightPaw,keyObj.cx+14);
      this.spaceToggle = (this.spaceToggle + 1) % 3;
      if (this.spaceToggle !== 1) fire(this.leftPaw, keyObj.cx - 16);
      if (this.spaceToggle !== 0) fire(this.rightPaw, keyObj.cx + 16);
    } else {
      const left = this.model ? keyObj.uCenter < (holdingMouse ? -0.42 : -0.02) :
        keyObj.cx < 210 + (holdingMouse ? (this.prefs.leftMouse ? 44 : -44) : 0);
      fire(left ? this.leftPaw : this.rightPaw, keyObj.cx);
    }
  }
  handleShortcutEaster(keyObj, meta, now) {
    if (this.prefs.easterEggsEnabled === false) return false;
    const [headX, headY] = this.model?.headTop?.() ?? [166, 102];
    const canTrigger = kind => now - (this.lastEasterByKind.get(kind) || -Infinity) >= 1200;
    const trigger = (kind, durationMs = 850) => {
      this.lastEasterByKind.set(kind, now);
      this.easterUntil = Math.max(this.easterUntil, now + durationMs);
      this.emitEvent('pet:shortcut', { action: kind });
    };

    // Privacy Redline: never inspect specific Ctrl+letter combinations when privacyMode is enabled.
    if (!this.prefs.privacyMode && meta?.ctrl) {
      if (keyObj.id === 'KeyC' && canTrigger('copy')) {
        trigger('copy', 800);
        this.effects.spawnEasterBadge?.(headX, headY - 6, 'COPY!', '#7C5D3B');
        this.sound.playEasterChime?.('copy');
        return false;
      }
      if (keyObj.id === 'KeyV' && canTrigger('paste')) {
        trigger('paste', 800);
        this.effects.spawnEasterBadge?.(headX, headY - 6, 'PASTE!', '#B85D43');
        this.sound.playEasterChime?.('paste');
        return true;
      }
      if (keyObj.id === 'KeyS' && canTrigger('save')) {
        trigger('save', 1000);
        this.model?.slowBlink?.();
        this.model?.playEar?.();
        this.effects.spawnEasterBadge?.(headX, headY - 6, 'SAVED✓', '#4F8A5B');
        this.effects.spawnParticle?.('stardust', headX + 18, headY - 8, { color: '#F3C669', size: 4.5 });
        this.sound.playEasterChime?.('save');
        return false;
      }
      if (keyObj.id === 'KeyZ' && canTrigger('undo')) {
        trigger('undo', 850);
        this.model?.playTilt?.();
        this.effects.spawnEasterBadge?.(headX, headY - 6, 'UNDO?', '#5B76A8');
        this.sound.playEasterChime?.('undo');
        return false;
      }
    }

    // Backspace burst (>= 4 presses in 1.2s)
    if (keyObj.id === 'Backspace') {
      const cut = now - 1200;
      this.backspaceTimes.push(now);
      while (this.backspaceTimes.length && this.backspaceTimes[0] < cut) this.backspaceTimes.shift();
      if (this.backspaceTimes.length >= 4 && canTrigger('backspace_burst')) {
        this.backspaceTimes.length = 0;
        trigger('backspace_burst', 950);
        this.effects.spawnSweatDrops?.(headX, headY);
        this.effects.spawnKaomojiBubble?.('face', headX, headY - 4, { color: '#f3f0e9', size: 15, expression: 'angry' });
        this.sound.playEasterChime?.('sweat');
      }
      return false;
    }

    // Heavy Enter / Space slam
    if (keyObj.id === 'Enter') {
      const cut = now - 650;
      this.enterTimes.push(now);
      while (this.enterTimes.length && this.enterTimes[0] < cut) this.enterTimes.shift();
      if (this.enterTimes.length >= 2 || this.frenzy) return true;
    } else if (keyObj.id === 'Space' && this.frenzy) {
      return true;
    }
    return false;
  }
  update(dt, now) {
    if (this.edgePeekTransition) {
      const transition = this.edgePeekTransition;
      const progress = clamp((now - transition.start) / transition.duration, 0, 1);
      const eased = progress * progress * (3 - 2 * progress);
      this.edgePeekBlend = transition.from + (transition.to - transition.from) * eased;
      if (progress >= 1) {
        this.edgePeekBlend = transition.to;
        this.edgePeekTransition = null;
        if (!this.edgePeek) this.edgePeekSide = null;
      }
    }
    if (this.focusMode) {
      this.focusRemaining = Math.max(0, this.focusRemaining - dt);
      if (this.focusRemaining === 0) {
        this.focusMode = false;
        this.model?.setFocusMode(false);
        this.status('专注时间结束，休息一下吧');
        this.emitEvent('onFocusComplete', { minutes: this.prefs.focusMinutes || 25 });
        this.onFocusComplete?.();
      }
    }
    if (!this.dragging && !this.typeEnergy && now - this.lastIdleTickAt >= 10000) {
      this.lastIdleTickAt = now;
      this.emitEvent('onIdleTick', { idleMs: Math.round(now - this.lastActivity), sleeping: this.sleeping });
      const remind = this.wellness?.evaluate(now);
      if (remind && !this.sleeping && !this.standbyMode) {
        const [headX, headY] = this.model?.headTop?.() ?? [166, 102];
        this.effects.spawnHeadBubble?.('bubble', headX, headY - 8, { text: remind.text, decay: 0.45, vy: -14 });
        if (remind.kind === 'lateNight') this.model?.playYawn?.();
        this.emitEvent('onMilestoneReached', { kind: remind.kind, text: remind.text });
      }
    }
    if (!this.standbyMode && !this.focusMode && !this.sleeping && !this.dragging
        && now - this.lastActivity > this.prefs.sleepMinutes * 60000) this.setSleep();
    const expBlend = lambda => 1 - Math.exp(-lambda * dt);
    this.sleepBlend = lerp(this.sleepBlend, Number(this.sleeping), expBlend(5));
    // Smooth gaze recenter when cursor has been idle for > 2s
    const gazeIdle = now - this.lastCursorMoveAt > 2000;
    if (gazeIdle) {
      this.targetTilt = lerp(this.targetTilt, 0, expBlend(2.5));
    }
    [this.tilt, this.tiltVel] = springStep(this.tilt, this.tiltVel || 0, this.targetTilt, 140, 18, dt);
    this.poke = Math.max(0, this.poke - dt);
    this.petEnergy = Math.max(0, this.petEnergy - 1.05 * dt);
    this.typeEnergy = Math.max(0, this.typeEnergy - 2.8 * dt);
    this.mousePress = Math.max(0, this.mousePress - 7 * dt);
    this.shake = this.shake > 0.01 ? this.shake * Math.exp(-dt * 28) : 0;
    // Sliding-window CPS & frenzy hysteresis (enter >= 5.5 CPS for 300ms, exit < 3.0 CPS)
    const cutoff = now - 2000;
    while (this.keyTimestamps.length && this.keyTimestamps[0] < cutoff) {
      this.keyTimestamps.shift();
    }
    this.typingCps = this.keyTimestamps.length / 2.0;
    if (!this.frenzy) {
      if (this.typingCps >= 5.5) {
        if (!this.frenzyCandidateSince) this.frenzyCandidateSince = now;
        else if (now - this.frenzyCandidateSince >= 300) {
          this.frenzy = true;
          this.emitEvent('pet:combo', { level: 'frenzy', cps: Number(this.typingCps.toFixed(1)) });
          if (this.prefs.easterEggsEnabled !== false && now - this.lastFrenzyBadgeAt >= 3000) {
            this.lastFrenzyBadgeAt = now;
            const [headX, headY] = this.model?.headTop?.() ?? [166, 102];
            this.effects.spawnEasterBadge?.(headX, headY - 6, 'COMBO!', '#D97B38');
            this.effects.spawnParticle?.('stardust', headX - 14, headY - 6, { color: '#F3C669', size: 4 });
            this.effects.spawnParticle?.('stardust', headX + 14, headY - 8, { color: '#F4A59E', size: 4 });
          }
        }
      } else {
        this.frenzyCandidateSince = 0;
      }
    } else if (this.typingCps < 3.0) {
      this.frenzy = false;
      this.frenzyCandidateSince = 0;
    }
    this.tailPhase += dt * (this.sleeping ? 0.8 : 2 + this.petEnergy + this.typeEnergy + (this.frenzy ? 1.4 : 0));
    const free = !this.sleeping && !this.dragging && this.petEnergy <= 0.12 && this.poke === 0;
    const wantsMouse = free && this.prefs.keyboard && now - this.lastMouse < 510 && this.typeEnergy === 0;
    this.lean = lerp(this.lean, Number(wantsMouse), expBlend(12));
    this.mouseX = lerp(this.mouseX, this.targetMouseX, expBlend(14));
    this.mouseY = lerp(this.mouseY, this.targetMouseY, expBlend(14));
    const nextFsm = this.currentFsmState();
    if (nextFsm !== this.fsmState) {
      const prevFsm = this.fsmState;
      this.fsmState = nextFsm;
      this.emitEvent('pet:state_change', { from: prevFsm, to: nextFsm });
    }
    const mouseTarget = wantsMouse || this.lean > 0.04 ? { x: this.mouseX, y: this.mouseY } : null;
    const mouseOnRight = !!this.prefs.leftMouse;
    const lastKey=this.keyTimestamps[this.keyTimestamps.length-1];
    const hover=!this.model && free && !this.prefs.reduceMotion && !mouseTarget &&
      this.prefs.keyboard && this.prefs.gamepadMode!=='gamepad' && now-lastKey<900;
    this.leftPaw.hover = hover ? hoverLeft : null;
    this.rightPaw.hover = hover ? hoverRight : null;
    updatePaw(this.leftPaw,dt,!mouseOnRight && this.leftPaw.timer<=0 ? mouseTarget : null,!mouseOnRight,this.lean,this.mousePress);
    updatePaw(this.rightPaw,dt,mouseOnRight && this.rightPaw.timer<=0 ? mouseTarget : null,mouseOnRight,this.lean,this.mousePress);
    this.blink = 0;
    if (free && now >= this.nextBlink) {
      const p = (now - this.nextBlink) / 180;
      if (p >= 1) this.nextBlink = now + 2700 + Math.random() * 2900;
      else this.blink = Math.sin(p * Math.PI);
    }
    if (this.sleeping && now > this.nextZzz) {
      this.effects.spawnParticle('zzz', 257, 75, { text: 'Zzz' });
      this.nextZzz = now + 1550;
    }
    this.keyboard.update(dt);
    this.effects.update(dt, now);
  }
  frameInterval(now) {
    const active = this.dragging || this.playtime?.tool || this.poke || this.petEnergy || this.typeEnergy
      || this.edgePeekTransition
      || this.focusMode || this.model?.isHandoverActive?.()
      || this.leftPaw.timer || this.rightPaw.timer || this.lean > 0.08 || now < this.wakeUntil
      || (now >= this.nextBlink && now < this.nextBlink + 190 && !this.sleeping)
      || this.effects.floatingLetters.length || (this.effects.mouseClicks?.length ?? 0) || now - this.lastVisual < 135;
    if (this.prefs.powerSave) return active ? 1000 / 30 : 1000 / 15;
    if (this.prefs.idleFpsThrottle === false) return 1000 / 60;
    return active ? 1000 / 60 : 1000 / 30;
  }
  slowBlink() {
    this.sleeping = false;
    this.manualSleep = false;
    this.petEnergy = Math.max(this.petEnergy, 0.72);
    this.blink = 1;
    this.lastActivity = performance.now();
    this.model?.slowBlink?.();
    const [x, y] = this.model?.headTop?.() ?? this.assets.hotspots.head ?? [210, 56];
    this.effects.spawnHeartBubbles?.(x, y);
    this.sound.playPurr?.();
    this.status('对你慢眨了眨眼');
  }
}
