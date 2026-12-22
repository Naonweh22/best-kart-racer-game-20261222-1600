// All sound is synthesised live: engine hum, drift squeal, item chimes,
// countdown beeps and a little marimba loop. No audio files, no network.
let ctx = null, master = null, engine = null, engineGain = null, muted = false, musicTimer = 0, noteI = 0;
const SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33,
  523.25, 659.25, 783.99, 1046.5, 880.0, 783.99, 659.25, 587.33];
export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    engine = ctx.createOscillator(); engine.type = 'sawtooth'; engine.frequency.value = 70;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 520;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engine.connect(filter); filter.connect(engineGain); engineGain.connect(master);
    engine.start();
  } catch (e) { ctx = null; }
}
export function setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : 0.5; }
export function isMuted() { return muted; }
function tone(freq, dur, type = 'sine', vol = 0.22, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}
export function sfx(name) {
  if (!ctx) return;
  if (name === 'pickup') { tone(880, 0.12, 'triangle', 0.25); tone(1318, 0.18, 'triangle', 0.22, null, 0.07); }
  else if (name === 'boost') tone(320, 0.45, 'sawtooth', 0.14, 980);
  else if (name === 'comet') tone(1200, 0.4, 'sine', 0.18, 300);
  else if (name === 'shield') tone(660, 0.3, 'sine', 0.2, 990);
  else if (name === 'slick') tone(240, 0.25, 'sine', 0.2, 90);
  else if (name === 'storm') { tone(1400, 0.3, 'square', 0.08, 200); tone(90, 0.5, 'sine', 0.3, 45, 0.05); }
  else if (name === 'hit') tone(180, 0.4, 'square', 0.16, 60);
  else if (name === 'blocked') tone(990, 0.2, 'triangle', 0.22, 1320);
  else if (name === 'beep') tone(440, 0.16, 'square', 0.16);
  else if (name === 'go') tone(880, 0.5, 'square', 0.2);
  else if (name === 'lap') { tone(784, 0.14, 'triangle', 0.24); tone(1046, 0.22, 'triangle', 0.24, null, 0.1); }
  else if (name === 'finish') [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.4, 'triangle', 0.26, null, i * 0.13));
  else if (name === 'click') tone(700, 0.07, 'triangle', 0.18);
}
export function updateAudio(state, dt) {
  if (!ctx || muted) return;
  const p = state.karts[0];
  const speed = Math.hypot(p.vx, p.vy);
  const racing = state.phase === 'racing' || state.phase === 'countdown';
  engine.frequency.value = 65 + speed * 0.42 + (p.boost > 0 ? 55 : 0);
  engineGain.gain.value += ((racing ? 0.028 + speed / 610 * 0.05 : 0) - engineGain.gain.value) * Math.min(1, dt * 6);
  if (state.phase === 'racing') {
    musicTimer -= dt;
    if (musicTimer <= 0) {
      musicTimer = 0.24;
      tone(SCALE[noteI % SCALE.length], 0.22, 'triangle', 0.055);
      if (noteI % 4 === 0) tone(130.81, 0.5, 'sine', 0.09);
      noteI++;
    }
  }
}
