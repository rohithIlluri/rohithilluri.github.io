/** Generative strings in A minor, 80 BPM. Plain WebAudio, created on first press. */
const BEAT = 60 / 80, BAR = BEAT * 4;
const N = (s) => 440 * 2 ** (({ C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 })[s[0]] / 12 + (Number(s[1]) - 4));
const SCORE = [
  ['A3 C4 E4', 'A2', [['E5', 4, 0]]], ['F3 A3 C4', 'F2', [['D5', 2, 0], ['C5', 2, 2]]],
  ['C3 E3 G3', 'C2', [['C5', 4, 0]]], ['G3 B3 D4', 'G2', [['B4', 4, 0]]],
  ['A3 C4 E4', 'A2', [['A4', 3, 0], ['C5', 1, 3]]], ['F3 A3 C4', 'F2', [['E5', 4, 0]]],
  ['G3 B3 D4', 'G2', [['D5', 2, 0], ['E5', 2, 2]]], ['A3 C4 E4', 'A2', [['A4', 4, 0]]],
];

export class Sound {
  on = false; bar = 0; next = 0;
  static get supported() { return 'AudioContext' in window; }

  setup() {
    const c = (this.ctx = new AudioContext());
    this.master = c.createGain(); this.master.gain.value = 0;
    const limit = c.createDynamicsCompressor(); limit.threshold.value = -10; limit.ratio.value = 12;
    this.meter = c.createAnalyser(); this.meter.fftSize = 256; this.bins = new Uint8Array(128);
    const len = c.sampleRate * 3.2, ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3; }
    const verb = c.createConvolver(); verb.buffer = ir; const wet = c.createGain(); wet.gain.value = 0.55;
    this.master.connect(limit); this.master.connect(verb).connect(wet).connect(limit);
    limit.connect(this.meter); limit.connect(c.destination);
    document.addEventListener('visibilitychange', () => { if (this.on) document.hidden ? c.suspend() : c.resume(); });
  }
  voice(freq, at, dur, { type = 'sawtooth', spread = 0, cut, vol, attack, release }) {
    const c = this.ctx, g = c.createGain(), f = c.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = cut;
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + attack);
    g.gain.setValueAtTime(vol, at + Math.max(attack, dur)); g.gain.linearRampToValueAtTime(0, at + Math.max(attack, dur) + release);
    f.connect(g).connect(this.master);
    for (const d of spread ? [-spread, 0, spread] : [0]) {
      const o = c.createOscillator(); o.type = type; o.frequency.value = freq; o.detune.value = d;
      o.connect(f); o.start(at); o.stop(at + Math.max(attack, dur) + release + 0.1);
    }
  }
  schedule() {
    while (this.next < this.ctx.currentTime + 0.6) {
      const [pad, bass, mel] = SCORE[this.bar % 8], t = this.next;
      this.voice(N(bass), t, BEAT * 2, { type: 'triangle', cut: 260, vol: 0.34, attack: 0.05, release: 1.2 });
      for (const p of pad.split(' ')) {
        this.voice(N(p), t, BAR, { spread: 11, cut: 620, vol: 0.05, attack: 1.4, release: 2.4 });
        if (this.bar >= 8) this.voice(N(p) * 2, t, BAR, { type: 'sine', cut: 4000, vol: 0.03, attack: 1.8, release: 2.6 });
      }
      for (const [n, d, o] of mel) this.voice(N(n), t + o * BEAT, d * BEAT, { spread: 7, cut: 2300, vol: 0.05, attack: 0.28, release: 1.4 });
      this.bar++; this.next += BAR;
    }
  }
  toggle() {
    if (!this.ctx) this.setup();
    const c = this.ctx, g = this.master.gain; this.on = !this.on;
    clearTimeout(this.sleep); /* a quick off-on must not be silenced by the pending stop */
    clearInterval(this.timer);
    g.cancelScheduledValues(c.currentTime); g.setTargetAtTime(this.on ? 0.9 : 0, c.currentTime, this.on ? 0.7 : 0.35);
    if (this.on) {
      c.resume(); this.next = Math.max(this.next, c.currentTime + 0.08);
      this.schedule(); this.timer = setInterval(() => this.schedule(), 150);
    } else this.sleep = setTimeout(() => c.suspend(), 1800);
    return this.on;
  }
  /** Low-end energy, 0..1. */
  level() {
    if (!this.on) return 0;
    this.meter.getByteFrequencyData(this.bins);
    return Math.max(0, (this.bins[0] + this.bins[1] + this.bins[2]) / 765 - 0.45) * 1.6;
  }
}
