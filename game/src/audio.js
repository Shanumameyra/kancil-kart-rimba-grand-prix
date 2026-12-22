// Synthesised sound: engine hum that follows speed, item chimes, drift
// squeal, shell whistle, spin wobble and a cheerful pentatonic loop.
// Everything is WebAudio oscillators — no audio files, no network.

export class GameAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicTimer = 0;
    this.noteIndex = 0;
  }

  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    // Engine: two detuned saws through a lowpass, pitch follows speed.
    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc2 = this.ctx.createOscillator();
    this.engineOsc2.type = 'square';
    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 700;
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;
    this.engineOsc.connect(this.engineFilter);
    this.engineOsc2.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.master);
    this.engineOsc.start();
    this.engineOsc2.start();
  }

  setEngine(speedPct, boosting, running) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const freq = 55 + speedPct * 165 + (boosting ? 38 : 0);
    this.engineOsc.frequency.setTargetAtTime(freq, t, 0.06);
    this.engineOsc2.frequency.setTargetAtTime(freq * 1.5 + 3, t, 0.06);
    this.engineFilter.frequency.setTargetAtTime(500 + speedPct * 1600, t, 0.08);
    this.engineGain.gain.setTargetAtTime(running && !this.muted ? 0.045 + speedPct * 0.05 : 0, t, 0.09);
  }

  tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain); gain.connect(this.master);
    osc.start(t); osc.stop(t + dur + 0.02);
  }

  pickup() { this.tone(880, 0.12, 'triangle', 0.18); this.tone(1318, 0.18, 'triangle', 0.16, null, 0.08); }
  boost() { this.tone(220, 0.5, 'sawtooth', 0.12, 880); }
  driftBoost(tier) { this.tone(330, 0.4, 'sawtooth', 0.13, tier > 1 ? 1320 : 880); }
  shellFire() { this.tone(1200, 0.45, 'sine', 0.14, 2400); }
  bananaDrop() { this.tone(520, 0.16, 'sine', 0.14, 260); }
  shieldUp() { this.tone(660, 0.25, 'triangle', 0.15, 990); }
  star() { [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.16, null, i * 0.09)); }
  spin() { this.tone(700, 0.7, 'square', 0.1, 140); }
  blocked() { this.tone(440, 0.2, 'triangle', 0.16, 660); }
  countdown(final) { this.tone(final ? 1046 : 587, final ? 0.55 : 0.22, 'square', 0.15); }
  lap(final) {
    const notes = final ? [784, 988, 1175] : [659, 880];
    notes.forEach((f, i) => this.tone(f, 0.24, 'triangle', 0.17, null, i * 0.11));
  }
  fanfare(won) {
    const notes = won ? [523, 659, 784, 1046, 784, 1046] : [523, 587, 659, 784];
    notes.forEach((f, i) => this.tone(f, 0.34, 'triangle', 0.18, null, i * 0.16));
  }

  // Bouncy jungle loop: pentatonic plucks over a soft bass pulse.
  updateMusic(dt, playing) {
    if (!this.ctx || this.muted || !playing) return;
    this.musicTimer -= dt;
    if (this.musicTimer > 0) return;
    this.musicTimer = 0.235;
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
    const pattern = [0, 2, 4, 2, 5, 4, 2, 1, 0, 2, 3, 2, 4, 2, 1, 0];
    const idx = pattern[this.noteIndex % pattern.length];
    this.tone(scale[idx], 0.2, 'triangle', 0.055);
    if (this.noteIndex % 4 === 0) this.tone(130.81, 0.42, 'sine', 0.11);
    if (this.noteIndex % 8 === 4) this.tone(196, 0.42, 'sine', 0.09);
    this.noteIndex++;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }
}
