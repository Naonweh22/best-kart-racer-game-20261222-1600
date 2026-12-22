// Items you pick up and fire: starfruit boost, homing comet, bubble shield,
// ink slick dropped behind, and the storm bell that slows the leader.
import { rollItem } from './config.js';
import { hitKart, speedOf } from './karts.js';

export function updateItems(state, dt) {
  for (const box of state.boxes) {
    if (!box.active) { box.timer -= dt; if (box.timer <= 0) box.active = true; continue; }
    for (const k of state.karts) {
      if (k.finished || k.item) continue;
      if (Math.hypot(k.x - box.x, k.y - box.y) < 44) {
        box.active = false; box.timer = 6;
        k.item = rollItem(k.place, state.karts.length, Math.random);
        k.aiItemAt = state.time + 1.2 + Math.random() * 2.4;
        state.events.push({ type: 'pickup', kart: k, item: k.item, x: box.x, y: box.y });
        break;
      }
    }
  }
  for (const pad of state.pads) {
    for (const k of state.karts) {
      if (Math.hypot(k.x - pad.x, k.y - pad.y) < 52 && speedOf(k) > 60) {
        if (k.boost < 0.55) { k.boost = 0.85; state.events.push({ type: 'pad', kart: k, x: pad.x, y: pad.y }); }
      }
    }
  }
  // homing comets chase the racer ahead of their owner
  for (const c of state.comets) {
    c.life -= dt;
    const target = c.target;
    if (target && !target.finished) {
      const want = Math.atan2(target.y - c.y, target.x - c.x);
      let diff = want - c.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      c.angle += Math.max(-2.6 * dt, Math.min(2.6 * dt, diff));
    }
    c.x += Math.cos(c.angle) * 560 * dt;
    c.y += Math.sin(c.angle) * 560 * dt;
    state.events.push({ type: 'cometTrail', x: c.x, y: c.y });
    for (const k of state.karts) {
      if (k === c.owner || c.life <= 0) continue;
      if (Math.hypot(k.x - c.x, k.y - c.y) < 40) {
        const result = hitKart(k, c.owner);
        state.events.push({ type: 'hit', kart: k, result, x: k.x, y: k.y });
        c.life = 0;
        break;
      }
    }
  }
  state.comets = state.comets.filter((c) => c.life > 0);
  for (const s of state.slicks) {
    s.life -= dt;
    if (s.arm > 0) { s.arm -= dt; continue; }
    for (const k of state.karts) {
      if (k === s.owner) continue;
      if (Math.hypot(k.x - s.x, k.y - s.y) < 36) {
        const result = hitKart(k, s.owner);
        state.events.push({ type: 'hit', kart: k, result, x: k.x, y: k.y });
        if (result === 'spun') s.life = 0;
        break;
      }
    }
  }
  state.slicks = state.slicks.filter((s) => s.life > 0);
}
export function fireItem(state, k) {
  if (!k.item || k.spin > 0 || k.finished) return false;
  const item = k.item; k.item = null;
  if (item === 'boost') k.boost = Math.max(k.boost, 1.5);
  else if (item === 'shield') k.shield = 7;
  else if (item === 'comet') {
    const ahead = state.standings.find((o) => o.progress > k.progress + 30) || state.standings[0];
    state.comets.push({ x: k.x + Math.cos(k.angle) * 34, y: k.y + Math.sin(k.angle) * 34,
      angle: k.angle, owner: k, target: ahead === k ? null : ahead, life: 6 });
  } else if (item === 'slick') {
    state.slicks.push({ x: k.x - Math.cos(k.angle) * 42, y: k.y - Math.sin(k.angle) * 42,
      owner: k, life: 14, arm: 0.7 });
  } else if (item === 'storm') {
    const leader = state.standings[0];
    if (leader && leader !== k) {
      const result = hitKart(leader, k);
      state.events.push({ type: 'storm', kart: leader, result, x: leader.x, y: leader.y });
    } else k.boost = Math.max(k.boost, 1.2);
  }
  state.events.push({ type: 'use', kart: k, item, x: k.x, y: k.y });
  return true;
}
