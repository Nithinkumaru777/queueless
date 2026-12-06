// Synthesized Indian Railway / Hospital Hall two-tone chime using Web Audio API
// Requires zero external mp3 assets and never fails offline.

let sharedAudioCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function enableAudioContext() {
  const ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') {
    return ctx.resume().catch(() => {});
  }
  return Promise.resolve();
}

export function playStationChime() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    // Warm Ding-Dong triad (G5 -> E5 -> C5 gentle station bell)
    const notes = [
      { freq: 783.99, start: 0, duration: 0.42, gain: 0.14 },
      { freq: 659.25, start: 0.22, duration: 0.65, gain: 0.12 },
    ];

    notes.forEach(({ freq, start, duration, gain }) => {
      const osc = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const env = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + start);

      harmonic.type = 'triangle';
      harmonic.frequency.setValueAtTime(freq * 2, now + start);

      const harmonicGain = ctx.createGain();
      harmonicGain.gain.setValueAtTime(0.03, now + start);

      env.gain.setValueAtTime(0.0001, now + start);
      env.gain.exponentialRampToValueAtTime(gain, now + start + 0.025);
      env.gain.exponentialRampToValueAtTime(0.0001, now + start + duration);

      osc.connect(env);
      harmonic.connect(harmonicGain);
      harmonicGain.connect(env);
      env.connect(ctx.destination);

      osc.start(now + start);
      harmonic.start(now + start);
      osc.stop(now + start + duration + 0.04);
      harmonic.stop(now + start + duration + 0.04);
    });
  } catch {
    // Audio blocked prior to user gesture; safely ignore
  }
}

export function playFlapTick() {
  try {
    const ctx = getAudioContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.03);
    env.gain.setValueAtTime(0.035, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
    osc.connect(env);
    env.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.035);
  } catch {
    // ignore
  }
}

let hasUserInteracted = false;
if (typeof window !== 'undefined') {
  const markInteracted = () => {
    hasUserInteracted = true;
  };
  window.addEventListener('pointerdown', markInteracted, { once: true, passive: true });
  window.addEventListener('keydown', markInteracted, { once: true, passive: true });
}

export function triggerTurnVibration(pattern = [140, 70, 180]) {
  try {
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
    const activated =
      hasUserInteracted || Boolean(navigator.userActivation?.hasBeenActive);
    if (!activated) return;
    navigator.vibrate(pattern);
  } catch {
    // ignore unsupported devices
  }
}
