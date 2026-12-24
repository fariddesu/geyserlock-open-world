// Zero-asset procedural WebAudio synthesizer for GEYSERLOCK (engine hum, steam boost, valve chime, footsteps).

export function createAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;
  let muted = false;
  let started = false;

  function ensureStarted() {
    if (started || muted) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      ctx = new AudioCtx();
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 54;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 180;

      engineGain = ctx.createGain();
      engineGain.gain.value = 0.0;

      engineOsc.connect(filter);
      filter.connect(engineGain);
      engineGain.connect(ctx.destination);
      engineOsc.start();
      started = true;
    } catch {
      // Ignore audio initialization blocks in headless/non-gesture environments
    }
  }

  function updateEngine(speed, active) {
    if (!started || !ctx || !engineOsc || !engineGain) return;
    const now = ctx.currentTime;
    const targetGain = muted || !active ? 0.0 : Math.min(0.06, 0.015 + Math.abs(speed) * 0.0016);
    const targetFreq = 48 + Math.abs(speed) * 3.1;
    engineGain.gain.setTargetAtTime(targetGain, now, 0.08);
    engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.08);
  }

  function playTone(freq, duration, type = 'triangle', peak = 0.09, slideTo = null) {
    if (muted || !ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Safe fallback
    }
  }

  function playBoost() {
    playTone(130, 0.45, 'sawtooth', 0.09, 520);
    playTone(340, 0.35, 'sine', 0.06, 780);
  }

  function playValveCap() {
    playTone(260, 0.14, 'square', 0.07, 190);
    setTimeout(() => playTone(440, 0.22, 'triangle', 0.09, 660), 110);
    setTimeout(() => playTone(660, 0.36, 'sine', 0.09, 880), 230);
  }

  function playDiscover() {
    playTone(523.25, 0.16, 'triangle', 0.07);
    setTimeout(() => playTone(659.25, 0.24, 'triangle', 0.08), 110);
  }

  function playStep() {
    playTone(115, 0.06, 'sine', 0.04, 62);
  }

  function toggleMute() {
    muted = !muted;
    if (!muted) ensureStarted();
    return muted;
  }

  return {
    ensureStarted,
    updateEngine,
    playBoost,
    playValveCap,
    playDiscover,
    playStep,
    toggleMute,
  };
}
