// audio.js — synthesized engine, wind, ring chimes and landing thumps. No files.
export function createAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;
  let muted = false;
  function ensure() {
    if (ctx || muted) return;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineGain = ctx.createGain();
      engineGain.gain.value = 0.0;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
      engineOsc.start();
    } catch { ctx = null; }
  }
  function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null) {
    if (!ctx || muted) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  }
  return {
    start: ensure,
    toggleMute() {
      muted = !muted;
      if (engineGain) engineGain.gain.value = 0;
      return muted;
    },
    engine(speed, throttle, flying) {
      if (!ctx || !engineOsc) return;
      engineOsc.frequency.value = 52 + throttle * 74 + speed * 0.12;
      engineGain.gain.value = muted || !flying ? 0 : 0.018 + throttle * 0.03;
    },
    ring(perfect, combo) {
      const base = perfect ? 880 : 660;
      tone(base + combo * 40, 0.22, 'sine', 0.14);
      tone((base + combo * 40) * 1.5, 0.3, 'sine', 0.09);
    },
    miss() { tone(220, 0.3, 'triangle', 0.1, 150); },
    scrape() { tone(140, 0.35, 'sawtooth', 0.12, 70); },
    warn() { tone(1180, 0.12, 'square', 0.05); },
    land(good) {
      tone(good ? 523 : 180, 0.5, 'triangle', 0.14, good ? 784 : 90);
      if (good) setTimeout(() => tone(1046, 0.6, 'sine', 0.1), 160);
    },
  };
}
