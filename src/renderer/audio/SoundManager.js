import {cannonSound} from './cannon-sound.js';
import { KEY_SWITCH_PROFILES, fetchKeyBank, readKeyBank, keySlot } from './key-bank.js';
export { KEY_SWITCH_PROFILES };

export const MOUSE_SOUND_PROFILES = Object.freeze({
  off: null,
  crisp: Object.freeze({ type: 'sine', startFreq: 1180, endFreq: 380, gain: 0.09, dur: 0.018 }),
  silent: Object.freeze({ type: 'sine', startFreq: 560, endFreq: 210, gain: 0.032, dur: 0.016 }),
  paw: Object.freeze({ type: 'triangle', startFreq: 320, endFreq: 95, gain: 0.085, dur: 0.028 }),
  bubble: Object.freeze({ type: 'sine', startFreq: 420, endFreq: 860, gain: 0.06, dur: 0.045 }),
  musicbox: Object.freeze({ type: 'triangle', startFreq: 987.77, endFreq: 987.77, gain: 0.05, dur: 0.09 })
});

export class SoundManager {
  constructor({ preloadHandover = true } = {}) {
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
    this.keyBank = null;
    this.keyBytes = null;
    this.keyLoading = null;
    this.keyVoices = new Set();
    this.keyRequest = 0;
    this.stroke = 0;
    this.handoverAudio = null;
    this.handoverAudioReady = false;
    if (preloadHandover && typeof Audio !== 'undefined') {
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
    this.volume = Number.isFinite(prefs.volume) ? Math.max(0, Math.min(1, prefs.volume)) : 0.7;
    const selection = Object.hasOwn(KEY_SWITCH_PROFILES, prefs.keySwitch) ? prefs.keySwitch : 'brown';
    if (selection !== this.keySwitch || !this.enabled || !this.keyEnabled || !this.volume) {
      this.stopKeys();
      this.stroke = 0;
    }
    this.keySwitch = selection;
    this.keyPitch = Number.isFinite(prefs.keyPitch) ? Math.max(-0.25, Math.min(0.25, prefs.keyPitch)) : 0;
    this.mouseSound = Object.hasOwn(MOUSE_SOUND_PROFILES, prefs.mouseSound) ? prefs.mouseSound : 'crisp';
    this.purrEnabled = prefs.purrSound !== false;
    if (this.output) this.output.gain.setTargetAtTime(this.enabled ? this.volume : 0, this.ctx.currentTime, 0.012);
    // Read ahead without opening an AudioContext before a user gesture.
    if (typeof window !== 'undefined' && this.enabled && this.keyEnabled && this.volume &&
        !this.keyBank && !this.keyBytes && !this.keyLoading) this.loadKeys();
  }

  loadKeys() {
    if (!this.keyLoading) {
      this.keyLoading = fetchKeyBank().then(bytes => {
        this.keyBytes = bytes;
        return true;
      }).catch(() => {
        this.keyLoading = null;
        return false;
      });
    }
    return this.keyLoading;
  }

  releaseKey(voice, fade) {
    if (!this.keyVoices.delete(voice)) return;
    this.activeVoices--;
    if (fade) {
      const t = this.ctx.currentTime;
      voice.gain.gain.setTargetAtTime(0, t, 0.002);
      voice.source.stop(Math.min(t + 0.009, voice.end));
    }
  }

  stopKeys() {
    ++this.keyRequest;
    this.lastKey = -Infinity;
    for (const voice of this.keyVoices) this.releaseKey(voice, true);
  }

  playKeyClick(normX = 0, row = 2, isSpace = false, preview = false) {
    if (!this.enabled || !this.keyEnabled || !this.volume) return false;
    const profile = KEY_SWITCH_PROFILES[this.keySwitch];
    const now = performance.now();
    if (preview) this.stopKeys();
    if (now - this.lastKey < (profile.interval || 36)) return false;
    this.ensure();
    if (!this.ctx) return false;
    this.lastKey = now;
    const request = ++this.keyRequest;
    if (!this.keyBank && !this.keyBytes) {
      // Slow disk on first key: skip stale presses instead of replaying a backlog.
      return this.loadKeys().then(ok => {
        if (!ok || request !== this.keyRequest || (!preview && performance.now() - now > 180)) return false;
        return this.strike(profile, normX, row, isSpace);
      });
    }
    return this.strike(profile, normX, row, isSpace);
  }

  strike(profile, x, row, space) {
    if (!this.keyBank) {
      try {
        this.keyBank = readKeyBank(this.keyBytes, this.ctx);
        this.keyBytes = null;
      } catch { return false; }
    }
    // Preserve new attacks during trills. Only retire a keyboard voice, never
    // steal the mouse or a pet reaction, and never keep a chorus of meows.
    if (this.keyVoices.size >= (profile.limit || this.maxVoices) || this.activeVoices >= this.maxVoices) {
      if (!this.keyVoices.size) return false;
      this.releaseKey(this.keyVoices.values().next().value, true);
    }
    const slot = keySlot(profile, x, row, space, this.stroke++, this.keyPitch);
    const t = this.ctx.currentTime;
    const source = this.ctx.createBufferSource();
    const gain = this.ctx.createGain();
    source.buffer = this.keyBank;
    source.playbackRate.value = slot.rate;
    source.connect(gain);
    gain.connect(this.output);
    const voice = { source, gain, end: t + slot.duration / slot.rate };
    this.keyVoices.add(voice);
    this.activeVoices++;
    source.onended = () => {
      this.releaseKey(voice, false);
      source.disconnect();
      gain.disconnect();
    };
    source.start(t, slot.offset);
    source.stop(voice.end);
    return true;
  }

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

  /** 抚摸时的柔和呼噜声，用低频共鸣与轻微喉音脉动合成。 */
  playCannon(kind) {
    if (!this.enabled || !this.volume || this.activeVoices >= this.maxVoices) return;
    this.ensure();
    const ctx = this.ctx;
    if (!ctx?.createBuffer || !this.output) return;
    const cache = this.cannonBuffers ??= new Map();
    if (!cache.has(kind)) {
      const samples = cannonSound(kind);
      const buffer = ctx.createBuffer(1, samples.length, 44100);
      buffer.getChannelData(0).set(samples);
      cache.set(kind, buffer);
    }
    const voice = ctx.createBufferSource();
    voice.buffer = cache.get(kind);
    voice.connect(this.output);
    this.activeVoices++;
    voice.onended = () => { this.activeVoices = Math.max(0, this.activeVoices-1); voice.disconnect(); };
    voice.start();
  }

  playPurr() {
    if (!this.enabled || !this.purrEnabled) return;
    const t = performance.now();
    if (t - this.lastPurr < 520) return;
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

    // 柔和基频与二倍泛音提供可听的低沉共鸣，避免锯齿波带来的刺耳高频。
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(58, now);
    osc1.frequency.linearRampToValueAtTime(55, now + 0.72);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(116, now);
    osc2.frequency.linearRampToValueAtTime(110, now + 0.72);

    // 轻微 26Hz 振幅脉动模拟喉部的连续震颤。
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(25.5, now);
    lfoGain.gain.setValueAtTime(0.035, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(270, now);
    filter.Q.setValueAtTime(0.65, now);

    master.gain.setValueAtTime(0.001, now);
    master.gain.linearRampToValueAtTime(0.14, now + 0.13);
    master.gain.linearRampToValueAtTime(0.12, now + 0.58);
    master.gain.exponentialRampToValueAtTime(0.001, now + 0.82);

    lfo.connect(lfoGain).connect(master.gain);
    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(master).connect(this.output);

    osc1.start(now);
    osc2.start(now);
    lfo.start(now + 0.1);
    osc1.stop(now + 0.84);
    osc2.stop(now + 0.84);
    lfo.stop(now + 0.84);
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
