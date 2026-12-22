// Rival drivers: follow a racing line with lane offsets, brake for curvature,
// dodge ink slicks, use items, and rubber-band gently so comebacks stay alive.
import { pointAt, FINISH_S } from './track.js';
import { forwardSpeed } from './karts.js';

function wrapAngle(a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }

export function aiInput(k, state, dt) {
  k.aiThink -= dt;
  const player = state.karts[0];
  if (k.aiThink <= 0) {
    k.aiThink = 0.35 + Math.random() * 0.4;
    // pick a lane: mostly the racing line, sometimes an overtake swing
    const ahead = state.karts.find((o) => o !== k && o.progress > k.progress && o.progress - k.progress < 130);
    k.aiLane = ahead ? (ahead.lateral > 0 ? -46 : 46) : Math.sin(state.time * 0.24 + k.id * 2.1) * 38;
    // use items with intent
    if (k.item && state.time > k.aiItemAt) {
      const leader = state.standings[0];
      if (k.item === 'boost' && Math.abs(wrapAngle(k.angle - pointAt(FINISH_S + k.progress).angle)) < 0.35) state.useItem(k);
      else if (k.item === 'shield') state.useItem(k);
      else if (k.item === 'comet' && ahead) state.useItem(k);
      else if (k.item === 'slick' && state.karts.some((o) => o !== k && k.progress - o.progress > 0 && k.progress - o.progress < 150)) state.useItem(k);
      else if (k.item === 'storm' && leader !== k && leader.progress - k.progress > 260) state.useItem(k);
      else if (Math.random() < 0.12) state.useItem(k);
    }
  }
  const speed = Math.max(0, forwardSpeed(k));
  const look = 92 + speed * 0.38;
  let target = pointAt(FINISH_S + k.progress + look, k.aiLane);
  // steer around the nearest slick ahead
  for (const s of state.slicks) {
    const d = Math.hypot(s.x - k.x, s.y - k.y);
    if (d < 150 && d > 30) {
      const away = Math.atan2(k.y - s.y, k.x - s.x);
      target = { x: target.x + Math.cos(away) * 60, y: target.y + Math.sin(away) * 60 };
    }
  }
  const desired = Math.atan2(target.y - k.y, target.x - k.x);
  const diff = wrapAngle(desired - k.angle);
  const steer = Math.max(-1, Math.min(1, diff * 2.4));
  // curvature ahead decides throttle: lift and drift through hairpins
  const far = pointAt(FINISH_S + k.progress + look + 260, k.aiLane);
  const curve = Math.abs(wrapAngle(far.angle - target.angle));
  let throttle = 1;
  if (curve > 0.85 && speed > 300) throttle = 0.25;
  else if (curve > 0.55 && speed > 360) throttle = 0.6;
  if (Math.abs(diff) > 1.15 && speed > 200) throttle = -0.4;
  // gentle rubber-banding around the player keeps the pack honest, not scripted
  const gap = k.progress - player.progress;
  const band = gap > 900 ? 0.94 : gap < -900 ? 1.045 : 1;
  const drift = curve > 0.62 && speed > 285 && Math.abs(steer) > 0.55;
  return { throttle: throttle * band, steer, drift };
}
