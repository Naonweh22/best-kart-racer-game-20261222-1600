// Kart bodies and arcade physics: throttle, steering, drift with mini-turbo,
// boost, one clean spin per hit, off-road drag and kart-to-kart bumps.
import { KART, RACERS } from './config.js';
import { gridSlot, nearestOnTrack, surfaceAt, FINISH_S, TRACK_LEN } from './track.js';

export function makeKarts() {
  return RACERS.map((r, i) => {
    const slot = gridSlot(i);
    return {
      id: i, name: r.name, body: r.body, trim: r.trim, helmet: r.helmet, skill: r.skill,
      isPlayer: i === 0, x: slot.x, y: slot.y, angle: slot.angle,
      vx: 0, vy: 0, steerVis: 0, wheelSpin: 0,
      lap: 1, progress: -70 - Math.floor(i / 2) * 78, place: i + 1,
      trackIndex: slot.index, lateral: 0, surface: 'road',
      item: null, itemTimer: 0, shield: 0, boost: 0, spin: 0, spinDir: 1,
      invuln: 0, drifting: false, driftCharge: 0, driftDir: 0,
      finished: false, finishTime: 0, lapStart: 0, bestLap: Infinity, lastLap: 0,
      aiLane: (i % 2 ? 34 : -34), aiThink: Math.random() * 0.4, aiItemAt: 0,
      offroadTime: 0, wrongWay: false,
    };
  });
}
export function speedOf(k) { return Math.hypot(k.vx, k.vy); }
export function forwardSpeed(k) { return k.vx * Math.cos(k.angle) + k.vy * Math.sin(k.angle); }

// input: {throttle -1..1, steer -1..1, drift bool}
export function stepKart(k, input, dt, raceTime) {
  const fx = Math.cos(k.angle), fy = Math.sin(k.angle);
  let fwd = k.vx * fx + k.vy * fy;
  let lat = -k.vx * fy + k.vy * fx;
  if (k.spin > 0) {
    k.spin -= dt;
    k.angle += k.spinDir * 9.5 * dt * Math.min(1, k.spin / 0.5 + 0.25);
    fwd *= Math.max(0, 1 - 2.6 * dt); lat *= Math.max(0, 1 - 2.6 * dt);
    k.drifting = false; k.driftCharge = 0;
  } else {
    const wantDrift = input.drift && Math.abs(input.steer) > 0.25 && fwd > 190;
    if (wantDrift && !k.drifting) { k.drifting = true; k.driftDir = Math.sign(input.steer); k.driftCharge = 0; }
    if (k.drifting) {
      if (!input.drift || fwd < 120) {
        if (k.driftCharge >= KART.driftChargeTime) k.boost = Math.max(k.boost, KART.miniTurboTime);
        k.drifting = false; k.driftCharge = 0;
      } else k.driftCharge += dt * (0.75 + Math.abs(input.steer) * 0.45);
    }
    const steerAuthority = Math.min(1, Math.abs(fwd) / 130) * (fwd < 0 ? -1 : 1);
    const rate = k.drifting ? KART.driftSteerRate : KART.steerRate;
    k.angle += input.steer * rate * steerAuthority * dt * (k.drifting ? 1 : 0.92);
    k.steerVis += (input.steer - k.steerVis) * Math.min(1, dt * 10);
    const cap = k.boost > 0 ? KART.boostSpeed : KART.maxSpeed * (k.isPlayer ? 1 : k.skill);
    if (input.throttle > 0) fwd += KART.accel * input.throttle * dt * (fwd < cap ? 1 : 0.12);
    else if (input.throttle < 0) fwd += (fwd > 12 ? -KART.brake : -KART.accel * 0.55) * dt;
    if (k.boost > 0) { k.boost -= dt; if (fwd < KART.boostSpeed) fwd += 520 * dt; }
    if (fwd > cap) fwd = Math.max(cap, fwd - 950 * dt);
    if (fwd < -KART.reverseSpeed) fwd = -KART.reverseSpeed;
  }
  const grip = k.drifting ? KART.driftGrip : KART.grip;
  lat *= Math.exp(-grip * dt);
  const drag = k.surface === 'offroad' ? KART.offroadDrag : k.surface === 'dirt' ? 0.85 : KART.drag;
  const dragScale = k.surface === 'road' ? 0.32 : k.surface === 'dirt' ? 0.55 : 1.25;
  fwd *= Math.exp(-drag * dt * (Math.abs(fwd) > 60 ? dragScale : 1));
  if (k.surface === 'offroad' && fwd > 185) fwd = Math.max(185, fwd - 420 * dt);
  const nfx = Math.cos(k.angle), nfy = Math.sin(k.angle);
  k.vx = nfx * fwd - nfy * lat;
  k.vy = nfy * fwd + nfx * lat;
  k.x += k.vx * dt; k.y += k.vy * dt;
  k.wheelSpin += fwd * dt / 11;
  if (k.shield > 0) k.shield -= dt;
  if (k.invuln > 0) k.invuln -= dt;
  return updateProgress(k, raceTime);
}
export function updateProgress(k, raceTime) {
  const near = nearestOnTrack(k.x, k.y, k.trackIndex);
  k.trackIndex = near.index; k.lateral = near.lateral;
  k.surface = surfaceAt(k.x, k.y, near);
  let rel = near.s - FINISH_S;
  if (rel < -TRACK_LEN / 2) rel += TRACK_LEN;
  if (rel > TRACK_LEN / 2) rel -= TRACK_LEN;
  const prev = k.progress;
  // Unwrap against previous progress so laps accumulate across the line.
  let candidate = (k.lap - 1) * TRACK_LEN + rel;
  while (candidate - prev > TRACK_LEN / 2) candidate -= TRACK_LEN;
  while (prev - candidate > TRACK_LEN / 2) candidate += TRACK_LEN;
  k.progress = candidate;
  k.wrongWay = (candidate - prev) < -0.4 && speedOf(k) > 90;
  const newLap = Math.floor(candidate / TRACK_LEN) + 1;
  if (newLap > k.lap && prev > -200) {
    k.lastLap = raceTime - k.lapStart;
    if (k.lastLap > 8) k.bestLap = Math.min(k.bestLap, k.lastLap);
    k.lapStart = raceTime;
    k.lap = newLap;
    return 'lap';
  }
  if (newLap < k.lap) k.lap = Math.max(1, newLap);
  return null;
}
export function hitKart(k, source) {
  if (k.invuln > 0 || k.spin > 0 || k.finished) return 'immune';
  if (k.shield > 0) { k.shield = 0; k.invuln = 1.2; return 'blocked'; }
  k.spin = KART.spinTime;           // exactly one spin, then brief immunity
  k.spinDir = source && source.x < k.x ? 1 : -1;
  k.invuln = KART.spinTime + 0.9;
  k.boost = 0; k.drifting = false; k.driftCharge = 0;
  return 'spun';
}
export function bumpKarts(karts) {
  for (let i = 0; i < karts.length; i++) for (let j = i + 1; j < karts.length; j++) {
    const a = karts[i], b = karts[j];
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = KART.radius * 1.72;
    if (d > 0.01 && d < min) {
      const push = (min - d) / 2, ux = dx / d, uy = dy / d;
      a.x -= ux * push; a.y -= uy * push; b.x += ux * push; b.y += uy * push;
      const rel = (b.vx - a.vx) * ux + (b.vy - a.vy) * uy;
      if (rel < 0) {
        a.vx += ux * rel * 0.55; a.vy += uy * rel * 0.55;
        b.vx -= ux * rel * 0.55; b.vy -= uy * rel * 0.55;
      }
    }
  }
}
export function rankKarts(karts) {
  const sorted = [...karts].sort((a, b) =>
    (b.finished - a.finished) || (a.finished && b.finished ? a.finishTime - b.finishTime : b.progress - a.progress));
  sorted.forEach((k, i) => { k.place = i + 1; });
  return sorted;
}
