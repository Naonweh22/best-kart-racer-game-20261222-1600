// Staged screenshot scenes (?shot=grid|race|item|finish): the real game state
// posed at its best moments so the cover shows grid, items, laps and finish.
import { pointAt, FINISH_S, TRACK_LEN } from './track.js';
import { rankKarts } from './karts.js';

function place(state, kart, progress, lane, opts = {}) {
  const p = pointAt(FINISH_S + progress, lane);
  kart.x = p.x; kart.y = p.y; kart.angle = p.angle + (opts.angleOff || 0);
  kart.trackIndex = p.index; kart.progress = progress;
  kart.lap = opts.lap || Math.floor(Math.max(0, progress) / TRACK_LEN) + 1;
  const sp = opts.speed || 0;
  kart.vx = Math.cos(kart.angle) * sp; kart.vy = Math.sin(kart.angle) * sp;
  kart.item = opts.item || null;
  kart.boost = opts.boost || 0; kart.shield = opts.shield || 0;
  kart.spin = opts.spin || 0; kart.drifting = !!opts.drift;
  kart.driftCharge = opts.driftCharge || 0;
  kart.steerVis = opts.steer || 0;
}
export function stageShot(state, name) {
  const k = state.karts;
  state.raceTime = 34.6;
  if (name === 'grid') {
    state.phase = 'racing'; state.raceTime = 0.8;
    state.banner = 'GREEN LIGHT — 5 LAPS!'; state.bannerUntil = 1e9;
    k.forEach((kart, i) => place(state, kart, -70 - Math.floor(i / 2) * 78,
      i % 2 ? 42 : -42, { lap: 1, speed: 240, boost: i === 0 ? 0.7 : 0 }));
    // item boxes visible just up the road
    state.boxes.slice(0, 3).forEach((b, i) => {
      const p = pointAt(FINISH_S + 330, [-58, 0, 58][i]); b.x = p.x; b.y = p.y; b.active = true;
    });
    state.cam = { x: k[0].x + 230, y: k[0].y + 6, zoom: 0.84 };
  } else if (name === 'race') {
    state.phase = 'racing';
    const base = TRACK_LEN * 2.42;
    place(state, k[0], base, -18, { lap: 3, speed: 470, item: 'comet', boost: 0.8, drift: true, driftCharge: 0.95, steer: 0.8 });
    place(state, k[7], base + 150, 34, { lap: 3, speed: 430, item: 'shield' });
    place(state, k[3], base + 60, 52, { lap: 3, speed: 440 });
    place(state, k[1], base - 120, 40, { lap: 3, speed: 420, item: 'boost' });
    place(state, k[2], base - 210, -48, { lap: 3, speed: 405 });
    place(state, k[5], base - 330, 10, { lap: 3, speed: 390, item: 'slick' });
    place(state, k[4], base - 470, -30, { lap: 3, speed: 380 });
    place(state, k[6], base - 600, 44, { lap: 3, speed: 370 });
    k[0].bestLap = 11.4; k[0].lastLap = 12.1;
    state.banner = 'LAP 3 / 5 — DRIFT BOOST!'; state.bannerUntil = 1e9;
    state.cam = { x: k[0].x + 90, y: k[0].y, zoom: 0.88 };
    burst(state, k[0].x - 40, k[0].y + 30, '#ffffff', 16, 9);
  } else if (name === 'item') {
    state.phase = 'racing';
    const base = TRACK_LEN * 4.30;
    place(state, k[0], base, 6, { lap: 5, speed: 455, shield: 5, item: 'storm' });
    place(state, k[7], base + 190, -26, { lap: 5, speed: 120, spin: 0.9 });
    place(state, k[3], base + 90, 48, { lap: 5, speed: 430, item: 'comet' });
    place(state, k[1], base - 150, -44, { lap: 5, speed: 425 });
    place(state, k[2], base - 260, 30, { lap: 5, speed: 410, item: 'slick' });
    place(state, k[5], base - 400, -12, { lap: 5, speed: 395 });
    place(state, k[4], base - 540, 40, { lap: 5, speed: 385 });
    place(state, k[6], base - 680, -38, { lap: 5, speed: 375, item: 'boost' });
    state.raceTime = 58.6;
    k[0].bestLap = 11.2; k[0].lastLap = 11.8;
    const cometAt = pointAt(FINISH_S + base + 118, -12);
    state.comets.push({ x: cometAt.x, y: cometAt.y, angle: cometAt.angle, owner: k[0], target: k[7], life: 5 });
    const slickAt = pointAt(FINISH_S + base - 84, 44);
    state.slicks.push({ x: slickAt.x, y: slickAt.y, owner: k[2], life: 12, arm: 0 });
    state.banner = 'FINAL LAP — COMET HIT!'; state.bannerUntil = 1e9;
    state.cam = { x: k[0].x - 70, y: k[0].y - 30, zoom: 0.86 };
  } else if (name === 'finish') {
    state.phase = 'racing';
    const base = TRACK_LEN * 5 - 26;
    place(state, k[0], base, -14, { lap: 5, speed: 520, boost: 1.0, item: null });
    place(state, k[7], base - 170, 36, { lap: 5, speed: 450, item: 'comet' });
    place(state, k[3], base - 290, -44, { lap: 5, speed: 438 });
    place(state, k[1], base - 430, 18, { lap: 5, speed: 425, item: 'shield', shield: 4 });
    place(state, k[2], base - 570, -30, { lap: 5, speed: 412 });
    place(state, k[5], base - 720, 42, { lap: 5, speed: 400 });
    place(state, k[4], base - 880, -16, { lap: 5, speed: 388, item: 'boost' });
    place(state, k[6], base - 1040, 28, { lap: 5, speed: 378 });
    k[0].bestLap = 11.2; k[0].lastLap = 11.6;
    state.raceTime = 62.4;
    state.banner = '🏁 CROSSING FIRST!'; state.bannerUntil = 1e9;
    state.cam = { x: k[0].x + 150, y: k[0].y - 24, zoom: 0.88 };
    for (let i = 0; i < 70; i++) {
      const p = pointAt(FINISH_S + (i % 14) * 22 - 60, -80 + (i * 37) % 160);
      state.particles.push({ x: p.x, y: p.y - (i * 53) % 150, vx: 0, vy: 30,
        life: 2, maxLife: 2, size: 4 + (i % 4),
        color: ['#ffd93d', '#ff5d8f', '#6be3ff', '#7bed9f', '#ffffff'][i % 5] });
    }
  }
  state.standings = rankKarts(state.karts);
}
function burst(state, x, y, color, n, size) {
  for (let i = 0; i < n; i++) {
    state.particles.push({ x: x + Math.cos(i * 2.4) * 26, y: y + Math.sin(i * 2.4) * 18,
      vx: -60, vy: 12, life: 1.4, maxLife: 1.4, size: size - (i % 4), color });
  }
}
