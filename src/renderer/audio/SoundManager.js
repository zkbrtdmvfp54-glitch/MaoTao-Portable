export const KEY_SWITCH_PROFILES = Object.freeze({
  blue: Object.freeze({ pitch: 1.08, bodyGain: 0.12, bodyEnd: 126, bodyDuration: 0.052, clickGain: 0.145, clickFrequency: 2550, clickQ: 2.5, noiseTail: 0.2 }),
  brown: Object.freeze({ pitch: 1, bodyGain: 0.13, bodyEnd: 112, bodyDuration: 0.048, clickGain: 0.09, clickFrequency: 1950, clickQ: 1.9, noiseTail: 0.25 }),
  red: Object.freeze({ pitch: 0.92, bodyGain: 0.12, bodyEnd: 92, bodyDuration: 0.043, clickGain: 0.045, clickFrequency: 1380, clickQ: 1.35, noiseTail: 0.34 }),
  silentRed: Object.freeze({ pitch: 0.84, bodyGain: 0.075, bodyEnd: 78, bodyDuration: 0.038, clickGain: 0.018, clickFrequency: 920, clickQ: 1.1, noiseTail: 0.45 }),
  silver: Object.freeze({ pitch: 1.22, bodyGain: 0.12, bodyEnd: 142, bodyDuration: 0.038, clickGain: 0.11, clickFrequency: 3150, clickQ: 2.8, noiseTail: 0.16 }),
  starPink: Object.freeze({ pitch: 1.04, bodyGain: 0.11, bodyEnd: 138, bodyDuration: 0.058, clickGain: 0.085, clickFrequency: 2860, clickQ: 2.2, noiseTail: 0.3, sparkle: true }),
  typewriter: Object.freeze({ pitch: 1.16, bodyGain: 0.14, bodyEnd: 155, bodyDuration: 0.055, clickGain: 0.18, clickFrequency: 3400, clickQ: 2.8, noiseTail: 0.15 }),
  paw: Object.freeze({ pitch: 0.72, bodyGain: 0.16, bodyEnd: 68, bodyDuration: 0.055, clickGain: 0.012, clickFrequency: 720, clickQ: 1.0, noiseTail: 0.48 }),
  bubble: Object.freeze({ pitch: 1.12, bodyGain: 0.11, bodyEnd: 480, bodyDuration: 0.048, clickGain: 0.015, clickFrequency: 1200, clickQ: 1.2, noiseTail: 0.3, bubble: true }),
  musicbox: Object.freeze({ pitch: 1.0, bodyGain: 0.04, bodyEnd: 220, bodyDuration: 0.045, clickGain: 0.01, clickFrequency: 2400, clickQ: 1.5, noiseTail: 0.25, chime: true }),
  mahjong: Object.freeze({ pitch: 0.88, bodyGain: 0.15, bodyEnd: 165, bodyDuration: 0.046, clickGain: 0.115, clickFrequency: 1720, clickQ: 2.3, noiseTail: 0.22 }),
  woodenfish: Object.freeze({ pitch: 0.94, bodyGain: 0.14, bodyEnd: 310, bodyDuration: 0.062, clickGain: 0.025, clickFrequency: 1120, clickQ: 3.1, noiseTail: 0.18 }),
  piano: Object.freeze({ pitch: 1.0, bodyGain: 0.05, bodyEnd: 196, bodyDuration: 0.055, clickGain: 0.012, clickFrequency: 1650, clickQ: 1.4, noiseTail: 0.28, chime: true }),
  meowKey: Object.freeze({ pitch: 1.18, bodyGain: 0.09, bodyEnd: 520, bodyDuration: 0.068, clickGain: 0.014, clickFrequency: 1480, clickQ: 1.6, noiseTail: 0.32, bubble: true })
});

export const MOUSE_SOUND_PROFILES = Object.freeze({
  off: null,
  crisp: Object.freeze({ type: 'sine', startFreq: 1180, endFreq: 380, gain: 0.09, dur: 0.018 }),
  silent: Object.freeze({ type: 'sine', startFreq: 560, endFreq: 210, gain: 0.032, dur: 0.016 }),
  paw: Object.freeze({ type: 'triangle', startFreq: 320, endFreq: 95, gain: 0.085, dur: 0.028 }),
  bubble: Object.freeze({ type: 'sine', startFreq: 420, endFreq: 860, gain: 0.06, dur: 0.045 }),
  musicbox: Object.freeze({ type: 'triangle', startFreq: 987.77, endFreq: 987.77, gain: 0.05, dur: 0.09 })
});

export class SoundManager {
  constructor() {
    this.enabled = true;
    this.ctx = null;
    this.lastPurr = -Infinity;
    this.lastKey = -Infinity;
    this.lastMeow = -Infinity;
    this.lastClick = -Infinity;
    this.lastEaster = -Infinity;
    this.keyEnabled = true;
    this.keySwitch = 'brown';
    this.keyPitch = 0;
    this.mouseSound = 'crisp';
    this.purrEnabled = true;
    this.volume = 0.7;
    this.activeVoices = 0;
    this.maxVoices = 4;
    this.noiseBuffers = new Map();
    this.handoverAudio = null;
    this.handoverAudioReady = false;
    if (typeof Audio !== 'undefined') {
      try {
        const src = new URL('../../../assets/pet/audio/handover-laowu.mp3', import.meta.url).href;
        const audio = new Audio(src);
        audio.preload = 'auto';
        audio.addEventListener('canplaythrough', () => { this.handoverAudioReady = true; }, { once: true });
        this.handoverAudio = audio;
      } catch {}
    }
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        this.ctx = new AC();
        this.output = this.ctx.createGain();
        this.output.gain.value = this.enabled ? this.volume : 0;
        if (typeof this.ctx.createDynamicsCompressor === 'function') {
          this.compressor = this.ctx.createDynamicsCompressor();
          this.compressor.threshold.value = -14;
          this.compressor.ratio.value = 6;
          this.compressor.attack.value = 0.003;
          this.compressor.release.value = 0.08;
          this.output.connect(this.compressor);
          this.compressor.connect(this.ctx.destination);
        } else {
          this.output.connect(this.ctx.destination);
        }
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  configure(prefs) {
    this.enabled = prefs.sound;
    this.keyEnabled = prefs.keySound;
    this.keySwitch = KEY_SWITCH_PROFILES[prefs.keySwitch] ? prefs.keySwitch : 'brown';
    this.keyPitch = Number.isFinite(prefs.keyPitch) ? Math.max(-0.25, Math.min(0.25, prefs.keyPitch)) : 0;
    this.mouseSound = Object.hasOwn(MOUSE_SOUND_PROFILES, prefs.mouseSound) ? prefs.mouseSound : 'crisp';
    this.purrEnabled = prefs.purrSound !== false;
    this.volume = prefs.volume;
    if (this.output) this.output.gain.setTargetAtTime(this.enabled ? this.volume : 0, this.ctx.currentTime, 0.012);
  }

  getNoiseBuffer(profileKey, noiseTail) {
    const cacheKey = `${profileKey}:${this.ctx.sampleRate}`;
    let buf = this.noiseBuffers.get(cacheKey);
    if (!buf) {
      const bufLen = Math.max(1, Math.floor(this.ctx.sampleRate * 0.024));
      buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < bufLen; i++) {
        ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * noiseTail));
      }
      this.noiseBuffers.set(cacheKey, buf);
    }
    return buf;
  }

  /** 选定键轴的机械声，按键位置会带来轻微音高变化。 */
  playKeyClick(normX = 0, row = 2, isSpace = false) {
    if (!this.enabled || !this.keyEnabled || performance.now() - this.lastKey < 36) return;
    if (this.activeVoices >= this.maxVoices) return;
    this.lastKey = performance.now();
    this.ensure();
    if (!this.ctx) return;

    this.activeVoices++;
    const now = this.ctx.currentTime;
    const profileKey = KEY_SWITCH_PROFILES[this.keySwitch] ? this.keySwitch : 'brown';
    const profile = KEY_SWITCH_PROFILES[profileKey];
    const pitchMul = 1 + (this.keyPitch || 0);
    const baseFreq = (isSpace ? 205 : (265 + normX * 42 + (2 - row) * 14)) * profile.pitch * pitchMul;
    const jitter = 0.96 + Math.random() * 0.08;

    // 1) Low body. Profiles change pitch, attack weight and decay for each switch family.
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(isSpace ? profile.bodyEnd * 0.72 : profile.bodyEnd, now + profile.bodyDuration);

    gain.gain.setValueAtTime(isSpace ? profile.bodyGain * 1.24 : profile.bodyGain, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + profile.bodyDuration + 0.006);

    osc.onended = () => { this.activeVoices = Math.max(0, this.activeVoices - 1); };
    osc.connect(gain).connect(this.output);
    osc.start(now);
    osc.stop(now + profile.bodyDuration + 0.01);

    // 2) Filtered contact noise (pre-allocated per switch profile to eliminate GC churn).
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(profileKey, profile.noiseTail);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime((isSpace ? profile.clickFrequency * 0.72 : profile.clickFrequency) * jitter, now);
    filter.Q.setValueAtTime(profile.clickQ, now);

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(isSpace ? profile.clickGain * 0.7 : profile.clickGain, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.026);

    noise.connect(filter).connect(nGain).connect(this.output);
    noise.start(now);

    if (profile.sparkle) {
      const tone = this.ctx.createOscillator();
      const toneGain = this.ctx.createGain();
      tone.type = 'sine';
      tone.frequency.setValueAtTime((isSpace ? 760 : 980 + normX * 90) * jitter, now);
      tone.frequency.exponentialRampToValueAtTime(520, now + 0.085);
      toneGain.gain.setValueAtTime(isSpace ? 0.018 : 0.026, now);
      toneGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      tone.connect(toneGain).connect(this.output);
      tone.start(now);
      tone.stop(now + 0.095);
    }
    if (profile.bubble) {
      const bOsc = this.ctx.createOscillator();
      const bGain = this.ctx.createGain();
      bOsc.type = 'sine';
      bOsc.frequency.setValueAtTime((isSpace ? 320 : 420 + normX * 80) * jitter, now);
      bOsc.frequency.exponentialRampToValueAtTime((isSpace ? 680 : 920 + normX * 110) * jitter, now + 0.065);
      bGain.gain.setValueAtTime(0.06, now);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      bOsc.connect(bGain).connect(this.output);
      bOsc.start(now);
      bOsc.stop(now + 0.08);
    }
    if (profile.chime) {
      const notes = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66];
      const idx = Math.max(0, Math.min(notes.length - 1, Math.floor((normX + 1) * 0.5 * notes.length)));
      const cOsc = this.ctx.createOscillator();
      const cGain = this.ctx.createGain();
      cOsc.type = 'triangle';
      cOsc.frequency.setValueAtTime((isSpace ? notes[0] : notes[idx]) * jitter, now);
      cGain.gain.setValueAtTime(0.055, now);
      cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      cOsc.connect(cGain).connect(this.output);
      cOsc.start(now);
      cOsc.stop(now + 0.20);
    }
  }

  /** 轻柔鼠标微动点击声（支持 5 种音色档位） */
  playMouseClick() {
    const profile = MOUSE_SOUND_PROFILES[this.mouseSound];
    if (!this.enabled || !profile || performance.now() - this.lastClick < 42 || this.activeVoices >= this.maxVoices) return;
    this.lastClick = performance.now();
    this.ensure();
    if (!this.ctx) return;

    this.activeVoices++;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = profile.type;
    osc.frequency.setValueAtTime(profile.startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(profile.endFreq, now + profile.dur);
    gain.gain.setValueAtTime(profile.gain, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + profile.dur + 0.005);

    osc.onended = () => { this.activeVoices = Math.max(0, this.activeVoices - 1); };
    osc.connect(gain).connect(this.output);
    osc.start(now);
    osc.stop(now + profile.dur + 0.01);
  }

  /** 快捷键彩蛋轻量提示音（带防刷屏节流与声部限流） */
  playEasterChime(kind = 'save') {
    const t = performance.now();
    if (!this.enabled || t - this.lastEaster < 180 || this.activeVoices >= this.maxVoices) return;
    this.lastEaster = t;
    this.ensure();
    if (!this.ctx) return;

    this.activeVoices++;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = kind === 'sweat' ? 'triangle' : 'sine';
    if (kind === 'save') {
      osc.frequency.setValueAtTime(659.25, now);
      osc.frequency.setValueAtTime(880.0, now + 0.065);
    } else if (kind === 'copy') {
      osc.frequency.setValueAtTime(783.99, now);
      osc.frequency.exponentialRampToValueAtTime(1046.5, now + 0.07);
    } else if (kind === 'paste') {
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.07);
    } else if (kind === 'undo') {
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.exponentialRampToValueAtTime(440.0, now + 0.09);
    } else {
      osc.frequency.setValueAtTime(420.0, now);
      osc.frequency.exponentialRampToValueAtTime(310.0, now + 0.08);
    }
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.onended = () => { this.activeVoices = Math.max(0, this.activeVoices - 1); };
    osc.connect(gain).connect(this.output);
    osc.start(now);
    osc.stop(now + 0.145);
  }

  /** 软萌小猫喵叫声 */
  playMeow(style = 'cute') {
    if (!this.enabled || performance.now() - this.lastMeow < 140) return;
    this.lastMeow = performance.now();
    this.ensure();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc1.type = 'triangle';
    osc2.type = 'sine';
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(2.4, now);

    if (style === 'surprised') {
      // 戳鼻子/肚子时的俏皮短促 "喵~!"
      osc1.frequency.setValueAtTime(540, now);
      osc1.frequency.exponentialRampToValueAtTime(980, now + 0.085);
      osc1.frequency.exponentialRampToValueAtTime(720, now + 0.19);
      osc2.frequency.setValueAtTime(1080, now);
      osc2.frequency.exponentialRampToValueAtTime(1480, now + 0.09);

      filter.frequency.setValueAtTime(1300, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.12, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain).connect(this.output);
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.22);
      osc2.stop(now + 0.22);
    } else {
      // 温柔撒娇长喵
      osc1.frequency.setValueAtTime(560, now);
      osc1.frequency.exponentialRampToValueAtTime(840, now + 0.11);
      osc1.frequency.exponentialRampToValueAtTime(520, now + 0.34);
      osc2.frequency.setValueAtTime(1120, now);
      osc2.frequency.exponentialRampToValueAtTime(1260, now + 0.11);
      osc2.frequency.exponentialRampToValueAtTime(960, now + 0.34);

      filter.frequency.setValueAtTime(1050, now);
      filter.frequency.linearRampToValueAtTime(1600, now + 0.12);
      filter.frequency.linearRampToValueAtTime(900, now + 0.34);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.045);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain).connect(this.output);
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.38);
      osc2.stop(now + 0.38);
    }
  }

  /** 抚摸时的轻柔呼噜声（温暖可听的猫喉共振 + 26Hz 颤振） */
  playPurr() {
    if (!this.enabled || !this.purrEnabled) return;
    const t = performance.now();
    if (t - this.lastPurr < 420) return;
    this.lastPurr = t;

    this.ensure();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    const now = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    const master = this.ctx.createGain();

    // 基频 78Hz + 温暖二倍泛音 156Hz（普通笔记本/桌面音箱也能清晰听到呼噜声）
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(78, now);
    osc1.frequency.linearRampToValueAtTime(72, now + 0.56);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(156, now);
    osc2.frequency.linearRampToValueAtTime(144, now + 0.56);

    // 26Hz 猫呼噜声特有的喉部振幅颤动
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(26, now);
    lfoGain.gain.setValueAtTime(0.11, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);
    filter.Q.setValueAtTime(1.8, now);

    master.gain.setValueAtTime(0.001, now);
    master.gain.linearRampToValueAtTime(0.24, now + 0.09);
    master.gain.linearRampToValueAtTime(0.21, now + 0.36);
    master.gain.exponentialRampToValueAtTime(0.001, now + 0.58);

    lfo.connect(lfoGain).connect(master.gain);
    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(master).connect(this.output);

    osc1.start(now);
    osc2.start(now);
    lfo.start(now);
    osc1.stop(now + 0.6);
    osc2.stop(now + 0.6);
    lfo.stop(now + 0.6);
  }

  /** 换花色接班时的“老吴老吴老吴”双猫对峙原声音效（带 Web Audio 兜底） */
  playHandoverArgue(role = 'incoming') {
    if (!this.enabled) return;
    if (this.handoverAudio) {
      if (role !== 'incoming') return; // 完整 2.4s 原声已涵盖新猫“老吴老吴老吴”与旧猫回怼
      try {
        this.handoverAudio.pause();
        this.handoverAudio.currentTime = 0;
        this.handoverAudio.volume = Math.max(0, Math.min(1, this.volume));
        const p = this.handoverAudio.play();
        if (p && typeof p.catch === 'function') p.catch(() => this._playHandoverSynth(role));
        return;
      } catch {}
    }
    this._playHandoverSynth(role);
  }

  _playHandoverSynth(role = 'incoming') {
    if (!this.enabled) return;
    this.ensure();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(2.6, now);

    if (role === 'incoming') {
      // 新猫气势十足的连珠炮 "哇呜-哇呜-哇呜!"
      const dur = 0.68;
      osc1.frequency.setValueAtTime(490, now);
      osc1.frequency.exponentialRampToValueAtTime(760, now + 0.14);
      osc1.frequency.exponentialRampToValueAtTime(560, now + 0.34);
      osc1.frequency.exponentialRampToValueAtTime(820, now + 0.50);
      osc1.frequency.exponentialRampToValueAtTime(580, now + dur);

      osc2.frequency.setValueAtTime(980, now);
      osc2.frequency.exponentialRampToValueAtTime(1420, now + 0.16);
      osc2.frequency.exponentialRampToValueAtTime(1120, now + dur);

      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(11.5, now);
      lfoGain.gain.setValueAtTime(52, now);
      lfo.connect(lfoGain).connect(osc1.frequency);

      filter.frequency.setValueAtTime(1150, now);
      filter.frequency.linearRampToValueAtTime(1750, now + 0.22);
      filter.frequency.linearRampToValueAtTime(1250, now + dur);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.095, now + 0.05);
      gain.gain.setValueAtTime(0.088, now + dur - 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain).connect(this.output);
      osc1.start(now);
      osc2.start(now);
      lfo.start(now);
      osc1.stop(now + dur + 0.03);
      osc2.stop(now + dur + 0.03);
      lfo.stop(now + dur + 0.03);
    } else {
      // 旧猫不服气但逐渐认怂的拖长音 "嗷呜呜~"
      const dur = 0.62;
      osc1.frequency.setValueAtTime(420, now);
      osc1.frequency.exponentialRampToValueAtTime(640, now + 0.15);
      osc1.frequency.exponentialRampToValueAtTime(340, now + dur);

      osc2.frequency.setValueAtTime(840, now);
      osc2.frequency.exponentialRampToValueAtTime(1180, now + 0.15);
      osc2.frequency.exponentialRampToValueAtTime(680, now + dur);

      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(8.5, now);
      lfoGain.gain.setValueAtTime(36, now);
      lfo.connect(lfoGain).connect(osc1.frequency);

      filter.frequency.setValueAtTime(980, now);
      filter.frequency.linearRampToValueAtTime(1420, now + 0.16);
      filter.frequency.linearRampToValueAtTime(820, now + dur);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.09, now + 0.06);
      gain.gain.setValueAtTime(0.08, now + dur - 0.16);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain).connect(this.output);
      osc1.start(now);
      osc2.start(now);
      lfo.start(now);
      osc1.stop(now + dur + 0.03);
      osc2.stop(now + dur + 0.03);
      lfo.stop(now + dur + 0.03);
    }
  }
}
