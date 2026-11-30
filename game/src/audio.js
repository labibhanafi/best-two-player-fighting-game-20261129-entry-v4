// Ember Clash II — sound. One job: every sound effect as a tiny WebAudio
// synth (no audio files, no network), started on the first user gesture.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  ensure() {
    if (!this.ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.35;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.35;
    return this.muted;
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, vol, lowpass) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
  }

  hit() { this.noise(0.09, 0.5, 2400); this.tone(180, 0.08, 'square', 0.22, 70); }
  heavyHit() { this.noise(0.16, 0.65, 1600); this.tone(120, 0.16, 'square', 0.3, 45); }
  block() { this.tone(520, 0.07, 'triangle', 0.25, 340); this.noise(0.05, 0.2, 5000); }
  whiff() { this.noise(0.06, 0.12, 3000); }
  jump() { this.tone(280, 0.12, 'sine', 0.18, 520); }
  dash() { this.noise(0.1, 0.2, 4200); }
  superReady() { this.tone(660, 0.1, 'sine', 0.2, 990); this.tone(990, 0.14, 'sine', 0.18, 1320); }
  superFire() { this.noise(0.4, 0.6, 900); this.tone(90, 0.4, 'sawtooth', 0.3, 40); }
  ko() { this.tone(70, 0.7, 'sawtooth', 0.35, 30); this.noise(0.5, 0.5, 700); }
  roundStart() { this.tone(440, 0.09, 'square', 0.2); this.tone(660, 0.16, 'square', 0.22); }
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.18, 'triangle', 0.25), i * 110)); }
}
