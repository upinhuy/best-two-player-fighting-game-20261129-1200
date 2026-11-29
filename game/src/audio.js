// audio.js — synthesized WebAudio sound effects. No audio files: every sound is
// built from oscillators and filtered noise, so the game loads nothing over the network.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.musicTimer = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  noise(dur, vol, cutoff) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t);
  }

  jab() { this.noise(0.07, 0.35, 3200); this.tone(220, 0.07, 'square', 0.12, 90); }
  kick() { this.noise(0.1, 0.45, 1800); this.tone(150, 0.1, 'square', 0.18, 60); }
  special() { this.noise(0.25, 0.5, 900); this.tone(90, 0.3, 'sawtooth', 0.25, 320); this.tone(440, 0.2, 'sine', 0.12, 880); }
  block() { this.tone(520, 0.06, 'triangle', 0.2, 420); this.noise(0.05, 0.15, 5000); }
  jump() { this.tone(280, 0.12, 'sine', 0.12, 520); }
  ko() {
    this.noise(0.5, 0.6, 700);
    this.tone(110, 0.5, 'sawtooth', 0.3, 40);
    this.tone(660, 0.4, 'sine', 0.15, 990);
  }
  ui() { this.tone(660, 0.07, 'sine', 0.15, 880); }
  round() { this.tone(392, 0.15, 'square', 0.15); setTimeout(() => this.tone(523, 0.2, 'square', 0.15), 140); }
  win() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((n, i) => setTimeout(() => this.tone(n, 0.25, 'triangle', 0.2), i * 130));
  }
}
