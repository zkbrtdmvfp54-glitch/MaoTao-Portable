const WIDTH = 420;
const HEIGHT = 340;

const companionKeys = ['companionEnabled', 'companionCoat', 'companionFurLength'];
function companionOptions(prefs) {
  return {
    companionEnabled: Boolean(prefs.companionEnabled),
    companionCoat: prefs.companionCoat || 'calico',
    companionFurLength: prefs.companionFurLength || 'auto'
  };
}

export class SevenPawsRenderer {
  constructor(host, preferences, onFrameError) {
    if (typeof window.createCat !== 'function' || !window.THREE) {
      throw new Error('7paws 的本地 3D 渲染资源未加载');
    }
    this.host = host;
    this.lastPaint = performance.now();
    const prior = new Set(host.querySelectorAll('canvas'));
    try {
      this.api = window.createCat(host, {
      onFrameError,
      onFramePainted: t => { this.lastPaint = t; },
      coat: preferences.coat || 'maotao',
      furLength: preferences.furLength || 'auto',
      eyeColor: preferences.eyeColor || 'auto',
      eyeHighlight: preferences.eyeHighlight || 'sparkle',
      eyeStyle: preferences.eyeStyle || 'auto',
      accessory: preferences.accessory || 'crown',
      accessoryColor: preferences.accessoryColor || 'auto',
      neckAccessory: preferences.neckAccessory || 'none',
      mouthAccessory: preferences.mouthAccessory || 'none',
      tailAccessory: preferences.tailAccessory || 'none',
      faceAccessory: preferences.faceAccessory || 'none',
      wingAccessory: preferences.wingAccessory || 'none',
      ambientEffect: preferences.ambientEffect || 'none',
      neckColor: preferences.neckColor || 'auto',
      keyboardStyle: preferences.keyboardStyle || 'cream',
      keyboardCustom: preferences.keyboardCustom || null,
      keyboardNeon: Boolean(preferences.keyboardNeon),
      mouseStyle: preferences.mouseStyle || 'classic',
      showMug: preferences.showMug !== false,
      showWhiskers: preferences.showWhiskers !== false,
      pawGloves: preferences.pawGloves || 'auto',
      ...companionOptions(preferences),
      customCat: preferences.customCat || null,
      sleepMinutes: preferences.sleepMinutes,
      focusMode: !!preferences.focusMode,
      idleFpsThrottle: preferences.idleFpsThrottle !== false,
      powerSaveMode: Boolean(preferences.powerSave),
      keyboardMaterial: preferences.keyboardMaterial || 'matte',
      keyboardRgbMode: preferences.keyboardRgbMode || 'wave',
      gamepadMode: preferences.gamepadMode || 'auto',
      gamepadStyle: preferences.gamepadStyle || 'cream',
      gamepadDeadzone: Number.isFinite(preferences.gamepadDeadzone) ? preferences.gamepadDeadzone : 0.15
    });
    if (!this.api) throw new Error('当前设备未能初始化 WebGL 3D 角色');
    this.canvas = [...host.querySelectorAll('canvas')].find(canvas => !prior.has(canvas));
    if (!this.canvas) throw new Error('7paws 没有创建 3D 画布');
    this.keys = new Set();
    this.buttons = new Set();
    this.keyTimers = new Map();
    this.buttonTimers = new Map();
    this.preferences = {};
    this.lastMouseSignal = 0;
    this.initialized = false;
    this.currentCoat = preferences.coat || 'maotao';
    this.setPreferences(preferences);
    this.initialized = true;
    this.createdLook = window.MaoDesign?.bind(this.api, () => this.setPreferences(this.preferences), design => {
      // A gallery board can contain somebody else's paid ornament. Use the
      // active wardrobe choice (including a temporary try-on) on the desktop.
      const {mugStyle='auto',mugColor='auto'}=this.preferences;
      if(!design.nativeBoard && design.mugStyle!==mugStyle)this.api.setOptions({mugStyle,mugColor});
    });
    } catch (error) {
      try { this.api?.destroy(); } catch {}
      for (const canvas of host.querySelectorAll('canvas')) if (!prior.has(canvas)) canvas.remove();
      throw error;
    }
  }

  setPreferences(preferences) {
    const changed = keys => keys.some(key => preferences[key] !== this.preferences[key] &&
      JSON.stringify(preferences[key]) !== JSON.stringify(this.preferences[key]));
    // A companion change should not repaint the main cat or interrupt its handover.
    if (this.initialized && changed(companionKeys) &&
        !changed(Object.keys({ ...this.preferences, ...preferences }).filter(key => !companionKeys.includes(key)))) {
      this.preferences = preferences;
      this.api.setOptions(companionOptions(preferences));
      this.api.notifyActivity?.();
      return;
    }
    const look = this.createdLook;
    if (look?.active) {
      // Switching off RGB may arrive after a freshly applied workshop board.
      // Only enabling RGB actually replaces that board.
      if (changed(['keyboardStyle', 'keyboardCustom']) || (preferences.keyboardNeon && changed(['keyboardNeon']))) {
        look.patchDesk({ nativeBoard: true });
      } else if (changed(['numpad', 'leftMouse', 'mugColor', 'mugStyle'])) {
        const patch = {};
        if (changed(['numpad'])) patch.layout = preferences.numpad ? '104' : '65';
        for (const key of ['leftMouse', 'mugColor', 'mugStyle']) {
          if (changed([key])) patch[key] = preferences[key];
        }
        look.patchDesk(patch);
      }
      if (look.active && !look.boardOnly && changed(['coat', 'furLength', 'eyeColor', 'eyeStyle', 'customCat'])) {
        if (!look.keepKeyboard()) look.clear(true);
      }
    }
    const nextCoat = preferences.coat || 'maotao';
    const coatChanged = this.initialized && nextCoat !== this.currentCoat;
    this.currentCoat = nextCoat;
    this.preferences = preferences;
    this.standbyMode = Boolean(preferences.standbyMode);
    this.privacyMode = Boolean(preferences.privacyMode);
    if (coatChanged) {
      this.clearInput();
      this.api.switchCoatWithHandover?.(nextCoat);
    }
    this.api.setOptions({
      showKeyboard: !!preferences.keyboard,
      showMouse: !!preferences.keyboard,
      mugStyle: preferences.mugStyle || 'auto',
      mugColor: preferences.mugColor || 'auto',
      followKeys: !!preferences.keyboard && !this.standbyMode && !this.privacyMode,
      showKeyLabels: false,
      leftMouse: !!preferences.leftMouse,
      coat: nextCoat,
      furLength: preferences.furLength || 'auto',
      eyeColor: preferences.eyeColor || 'auto',
      eyeHighlight: preferences.eyeHighlight || 'sparkle',
      eyeStyle: preferences.eyeStyle || 'auto',
      accessory: preferences.accessory || 'none',
      accessoryColor: preferences.accessoryColor || 'auto',
      neckAccessory: preferences.neckAccessory || 'none',
      mouthAccessory: preferences.mouthAccessory || 'none',
      tailAccessory: preferences.tailAccessory || 'none',
      faceAccessory: preferences.faceAccessory || 'none',
      wingAccessory: preferences.wingAccessory || 'none',
      ambientEffect: preferences.ambientEffect || 'none',
      neckColor: preferences.neckColor || 'auto',
      keyboardStyle: preferences.keyboardStyle || 'cream',
      keyboardCustom: preferences.keyboardCustom || null,
      keyboardNeon: Boolean(preferences.keyboardNeon),
      mouseStyle: preferences.mouseStyle || 'classic',
      showMug: preferences.showMug !== false,
      showWhiskers: preferences.showWhiskers !== false,
      pawGloves: preferences.pawGloves || 'auto',
      ...companionOptions(preferences),
      customCat: preferences.customCat || null,
      sleepMinutes: preferences.sleepMinutes
    });
    this.api.setLayout(preferences.numpad ? '104' : '65');
    this.api.setFocusMode(!!preferences.focusMode);
    this.api.setStandbyMode?.(this.standbyMode);
    this.api.setIdleFpsThrottle?.(preferences.idleFpsThrottle !== false);
    this.api.setPowerSaveMode?.(Boolean(preferences.powerSave));
    this.api.setKeyboardMaterial?.(preferences.keyboardMaterial || 'matte');
    this.api.setKeyboardRgbMode?.(preferences.keyboardRgbMode || 'wave');
    this.api.setGamepadOptions?.({
      mode: preferences.gamepadMode || 'auto',
      style: preferences.gamepadStyle || 'cream',
      deadzone: Number.isFinite(preferences.gamepadDeadzone) ? preferences.gamepadDeadzone : 0.15
    });
    this.createdLook?.refresh();
    // Trial headwear sits on top of the DIY look and disappears on cancel.
    if (preferences.previewHead && look?.active && !look.boardOnly) {
      this.api.setOptions({accessory: preferences.accessory, accessoryColor: preferences.accessoryColor || 'auto'});
    }
    this.host.dataset.coat = nextCoat;
    if (!preferences.keyboard) this.clearInput();
  }

  slowBlink() {
    this.api.slowBlink?.();
  }

  captureSnapshot() {
    return this.api.captureSnapshot?.() || null;
  }

  renderNow() {
    this.api.renderNow?.();
  }

  notifyActivity() {
    this.api.notifyActivity?.();
  }

  setOnHandoverStage(cb) {
    this.api.setOnHandoverStage?.(cb);
  }

  isHandoverActive() {
    return Boolean(this.api.isHandoverActive?.());
  }

  regions() {
    const raw = this.api.hitRegions();
    this.headRegion = raw[0]?.map((value, index) => value * (index % 2 === 0 ? WIDTH : HEIGHT)) ?? null;
    return raw.map(([x, y, width, height]) => [
      x * WIDTH, y * HEIGHT, width * WIDTH, height * HEIGHT
    ]);
  }

  setCursor(x, y) {
    this.api.setPointerNdc(x / WIDTH * 2 - 1, 1 - y / HEIGHT * 2);
  }

  pointerMoved(dx, dy) {
    if (!this.preferences.keyboard) return;
    const now = performance.now();
    if (now - this.lastMouseSignal < 16) return;
    this.lastMouseSignal = now;
    this.api.mouseMoved(dx, dy);
  }

  setFocusMode(enabled) {
    this.api.setFocusMode(Boolean(enabled));
  }

  setDragging(enabled) {
    this.api.setDragging?.(Boolean(enabled));
  }

  setEdgePeek(side) {
    this.api.setEdgePeek?.(side === 'left' || side === 'right' ? side : null);
  }

  dragImpulse(dx, dy) {
    this.api.dragImpulse?.(dx, dy);
  }

  pickToy(x, y) {
    return this.api.pickToy(x, y);
  }

  toyVisible() {
    return this.api.toyVisible();
  }

  playToy() {
    this.api.playToy();
  }

  playButterfly() {
    this.api.playButterfly?.();
  }

  playWash() {
    this.api.playWash?.();
  }

  playYawn() {
    this.api.playYawn?.();
  }

  playTilt() {
    this.api.playTilt?.();
  }

  playCurious() {
    this.api.playCurious?.();
  }

  playSpin() {
    this.api.playSpin?.();
  }

  playEar() {
    this.api.playEar?.();
  }

  playSlowBlink() {
    this.api.playSlowBlink?.();
  }

  pickTail(x, y) {
    return this.api.tailAt(x, y);
  }

  tapKey(code) {
    if (this.standbyMode || !this.preferences.keyboard || !/^[A-Za-z0-9]+$/.test(code)) return;
    if (this.privacyMode) {
      this.api.tap(Math.random() < 0.5 ? 'Left' : 'Right');
      return;
    }
    const codes = code === 'Space' ? ['Space', 'Space:second'] : [code];
    const repeated = codes.some(value => this.keys.has(value));
    if (repeated) {
      codes.forEach(value => this.keys.delete(value));
      this.api.setInput(new Set(this.keys), new Set(this.buttons));
    }
    codes.forEach(value => this.keys.add(value));
    this.api.setInput(new Set(this.keys), new Set(this.buttons));
    clearTimeout(this.keyTimers.get(code));
    this.keyTimers.set(code, setTimeout(() => {
      codes.forEach(value => this.keys.delete(value));
      this.keyTimers.delete(code);
      this.api.setInput(new Set(this.keys), new Set(this.buttons));
    }, 115));
  }

  tapMouse(side = 'left') {
    if (this.standbyMode) return;
    this.buttons.add(side);
    this.api.setInput(new Set(this.keys), new Set(this.buttons));
    this.api.setMouseActive();
    clearTimeout(this.buttonTimers.get(side));
    this.buttonTimers.set(side, setTimeout(() => {
      this.buttons.delete(side);
      this.buttonTimers.delete(side);
      this.api.setInput(new Set(this.keys), new Set(this.buttons));
    }, 135));
  }

  trigger(action) {
    if (action === 'sleep') this.api.fastForwardToSleep(false);
    else if (action === 'manual-sleep') this.api.fastForwardToSleep(true);
    else if (action === 'wake') this.api.wakeUp?.();
    else if (action === 'anger') this.api.anger();
    else if (action === 'pet') this.api.petHappy?.(1900);
    else {
      this.api.setMouseActive();
      if (action === 'poke') this.api.tap('Right');
    }
  }

  isSleeping() {
    return Boolean(this.api.isSleeping?.());
  }

  clearInput() {
    for (const timer of this.keyTimers.values()) clearTimeout(timer);
    for (const timer of this.buttonTimers.values()) clearTimeout(timer);
    this.keyTimers.clear();
    this.buttonTimers.clear();
    this.keys.clear();
    this.buttons.clear();
    this.api.clear();
  }

  pickHead(x, y) {
    if (this.api.headSideAt(x, y)) return true;
    const [left, top, width, height] = this.headRegion ?? [];
    return Number.isFinite(left) && x >= left && x <= left + width && y >= top && y <= top + height;
  }

  headTop() {
    return this.api.headTop();
  }

  pickNose(x, y) {
    return this.api.noseAt(x, y);
  }

  draw(context) {
    // 3D WebGL canvas renders directly at native DPR (z-index: 0); avoid 2D drawImage resampling blur.
    this.host.dataset.modelState = this.api.state();
  }

  destroy() {
    try { this.clearInput(); }
    finally {
      try { this.api.destroy(); }
      finally { this.canvas.remove(); }
    }
  }
}
