const profiles = {
  blue: { pitch: 380, end: 160, tone: 'triangle', duration: .052, body: .095, noise: 3650, click: .15, snap: .024 },
  red: { pitch: 205, end: 82, tone: 'triangle', duration: .068, body: .17, noise: 1270, click: .063, snap: .022 },
  paw: { pitch: 640, end: 170, tone: 'sine', duration: .098, body: .14, noise: 850, click: .025, snap: .043 }
};

export class DeskAudio {
  constructor(sound) {
    this.sound = sound;
    this.profile = 'blue';
    this.noise = null;
  }

  strike({ space = false } = {}) {
    if (!this.sound.enabled) return;
    this.sound.ensure();
    const ctx = this.sound.ctx;
    if (!ctx) return;
    const p = profiles[this.profile];
    const t = ctx.currentTime + .018;
    const pitch = (space ? .79 : 1) * (.97 + Math.random() * .06);
    const output = ctx.destination;
    const amp = this.sound.volume;

    const body = ctx.createOscillator();
    const envelope = ctx.createGain();
    body.type = p.tone;
    body.frequency.setValueAtTime(p.pitch * pitch, t);
    body.frequency.exponentialRampToValueAtTime(p.end * pitch, t + p.duration * .85);
    envelope.gain.setValueAtTime(.001, t);
    envelope.gain.linearRampToValueAtTime(p.body * amp, t + .002);
    envelope.gain.exponentialRampToValueAtTime(.001, t + p.duration);
    body.connect(envelope).connect(output);
    body.start(t);
    body.stop(t + p.duration + .005);

    if (!this.noise) {
      this.noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * .05), ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    const click = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const decay = ctx.createGain();
    click.buffer = this.noise;
    filter.type = 'bandpass';
    filter.frequency.value = p.noise * pitch;
    filter.Q.value = this.profile === 'blue' ? 1.9 : .95;
    decay.gain.setValueAtTime(p.click * amp, t);
    decay.gain.exponentialRampToValueAtTime(.001, t + p.snap);
    click.connect(filter).connect(decay).connect(output);
    click.start(t);
    click.stop(t + p.snap);
  }
}
