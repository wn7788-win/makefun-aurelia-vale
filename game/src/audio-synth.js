// All sound is synthesised with WebAudio: a gentle plucked melody that
// follows the time of day, birdsong by day, crickets by night, footsteps,
// a coin chime for deliveries and a soft neigh for Biscuit. Nothing loads.

export class AudioSynth {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.nextNote = 0;
    this.noteIndex = 0;
    this.muted = false;
  }

  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.nextNote = this.ctx.currentTime + 0.4;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(freq, dur, type = 'sine', gain = 0.12, when = 0, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    env.gain.setValueAtTime(0, t0);
    env.gain.linearRampToValueAtTime(gain, t0 + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(env).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  // A wandering pentatonic melody; lower and slower at night.
  update(daylight) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    if (now < this.nextNote) return;
    const scale = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3];
    const steps = [0, 2, 4, 3, 5, 4, 2, 1, 2, 4, 6, 5, 4, 3, 2, 0];
    const idx = steps[this.noteIndex % steps.length];
    this.noteIndex += 1;
    const base = daylight > 0.35 ? 1 : 0.75;
    this.tone(scale[idx] * base, 1.6, 'triangle', 0.055);
    this.tone(scale[idx] * base * 2, 0.9, 'sine', 0.018, 0.02);
    if (this.noteIndex % 4 === 0) this.tone(130.8 * base, 2.8, 'sine', 0.04);
    this.nextNote = now + (daylight > 0.35 ? 1.15 : 1.7) + Math.random() * 0.5;
    // Ambience sprinkled between notes.
    if (daylight > 0.5 && Math.random() < 0.4) this.bird();
    if (daylight <= 0.35 && Math.random() < 0.5) this.cricket();
  }

  bird() {
    const f = 2400 + Math.random() * 1400;
    this.tone(f, 0.14, 'sine', 0.02, 0, f * 1.35);
    this.tone(f * 1.1, 0.12, 'sine', 0.016, 0.18, f * 0.9);
  }

  cricket() {
    for (let i = 0; i < 3; i++) this.tone(4200, 0.05, 'sine', 0.008, i * 0.09);
  }

  step(mounted) {
    this.tone(mounted ? 95 : 130, 0.09, 'sine', mounted ? 0.05 : 0.025, 0, 60);
  }

  dash() { this.tone(500, 0.22, 'sine', 0.04, 0, 900); }
  coin() { this.tone(987.8, 0.35, 'triangle', 0.09); this.tone(1318.5, 0.5, 'triangle', 0.09, 0.09); }
  shard() { [880, 1108.7, 1318.5, 1760].forEach((f, i) => this.tone(f, 0.5, 'sine', 0.06, i * 0.07)); }
  discovery() { [523.3, 659.3, 784, 1046.5].forEach((f, i) => this.tone(f, 0.9, 'triangle', 0.07, i * 0.12)); }
  neigh() { this.tone(620, 0.5, 'sawtooth', 0.03, 0, 380); this.tone(740, 0.4, 'sawtooth', 0.02, 0.08, 460); }
  splash() { this.tone(300, 0.3, 'sine', 0.05, 0, 140); }
  talk() { this.tone(660, 0.08, 'triangle', 0.035); }
}
