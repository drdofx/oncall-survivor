class SynthAudio {
  constructor() {
    this.enabled = true;
    this.ctx = null;
    this.tones = new Set();
  }

  stop() {
    for (const tone of this.tones) tone.stop();
    this.tones.clear();
  }

  ensure() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
    return this.ctx;
  }

  beep(freq, dur, type = "sine", gainVal = 0.08, slideTo = null, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(gainVal, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    this.tones.add(osc);
    osc.onended = () => this.tones.delete(osc);
    osc.start(t);
    osc.stop(t + dur);
  }
}
