// Synthesised sound effects (WebAudio) - no asset files, no licences. Must be started from a user click.
const Sfx = {
  ctx: null, master: null,
  init() { if (this.ctx) return; try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); this.master = this.ctx.createGain(); this.master.gain.value = 0.35; this.master.connect(this.ctx.destination); } catch (e) { } },
  tone(f0, dur, type = 'sine', vol = 0.5, f1 = f0, delay = 0) {
    if (!this.ctx) return; const t = this.ctx.currentTime + delay, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  },
  jump() { this.tone(300, 0.16, 'square', 0.18, 620); },
  land() { this.tone(120, 0.1, 'sine', 0.35, 60); },
  key() { [660, 880, 1320].forEach((f, i) => this.tone(f, 0.25, 'triangle', 0.4, f, i * 0.08)); },
  checkpoint() { [523, 659, 784].forEach((f, i) => this.tone(f, 0.2, 'sine', 0.35, f, i * 0.07)); },
  button() { this.tone(180, 0.2, 'square', 0.3, 90); this.tone(400, 0.25, 'triangle', 0.3, 800, 0.1); },
  note() { this.tone(500, 0.08, 'sine', 0.3, 700); },
  hit() { this.tone(220, 0.35, 'sawtooth', 0.35, 50); },
  door() { [196, 262, 330, 392, 523].forEach((f, i) => this.tone(f, 0.35, 'triangle', 0.35, f, i * 0.12)); },
  win() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.4, f, i * 0.13)); },
  thud(v = 0.6) { this.tone(70, 0.45, 'sine', v, 28); this.tone(45, 0.5, 'triangle', v * 0.7, 20, 0.02); },
  lose() { [330, 247, 196, 147].forEach((f, i) => this.tone(f, 0.45, 'sawtooth', 0.35, f * 0.9, i * 0.22)); this.thud(0.9); },
  locked() { this.tone(140, 0.15, 'square', 0.25, 120); },
};
