// A tiny WebAudio synth: thrust hum, scan ping, discovery chord and warning
// buzz. No audio files; the context starts on the first user gesture.

export class AudioSynth {
  constructor() {
    this.ctx = null;
    this.humGain = null;
  }

  ensureStarted() {
    if (this.ctx) { if (this.ctx.state === "suspended") this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const osc = this.ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.value = 58;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass"; filter.frequency.value = 240;
    this.humGain = this.ctx.createGain();
    this.humGain.gain.value = 0;
    osc.connect(filter); filter.connect(this.humGain); this.humGain.connect(this.ctx.destination);
    osc.start();
  }

  setThrust(level) {
    if (!this.ctx || !this.humGain) return;
    this.humGain.gain.setTargetAtTime(level * 0.05, this.ctx.currentTime, 0.08);
  }

  tone(freq, dur, type = "sine", vol = 0.12, when = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type; osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain); gain.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  }

  scanPing(progress) { this.tone(620 + progress * 420, 0.09, "sine", 0.07); }
  pickup() { this.tone(880, 0.12, "triangle", 0.1); this.tone(1320, 0.14, "triangle", 0.08, 0.06); }
  discoveryChord() {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.5, "triangle", 0.11, i * 0.07));
  }
  relicChord() {
    [392, 523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.8, "triangle", 0.12, i * 0.09));
  }
  warningBuzz() { this.tone(150, 0.22, "square", 0.08); this.tone(140, 0.22, "square", 0.08, 0.14); }
  jump() { this.tone(220, 0.4, "sawtooth", 0.06); this.tone(440, 0.5, "sawtooth", 0.05, 0.12); }
  land() { this.tone(330, 0.25, "triangle", 0.1); this.tone(247, 0.3, "triangle", 0.09, 0.1); }
}
