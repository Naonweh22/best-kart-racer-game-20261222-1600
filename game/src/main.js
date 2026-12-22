// Aurora Kart Cup — race state machine and main loop. Menu on the grid,
// countdown, 5 laps against seven rivals, podium, race again.
import { VIEW, RACE, ITEMS } from './config.js';
import { makeItemBoxes, makeBoostPads, makeScenery, pointAt, FINISH_S } from './track.js';
import { makeKarts, stepKart, bumpKarts, rankKarts, speedOf } from './karts.js';
import { aiInput } from './ai.js';
import { updateItems, fireItem } from './items.js';
import { drawWorld } from './render.js';
import { drawHud } from './hud.js';
import { bindInput, playerInput, consumeClick, mouse } from './input.js';
import { initAudio, sfx, updateAudio, setMuted, isMuted } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');

const state = {
  view: VIEW, laps: RACE.laps, phase: 'menu', time: 0, raceTime: 0,
  countdown: 0, lastBeep: 99, karts: makeKarts(), standings: [],
  boxes: makeItemBoxes(), pads: makeBoostPads(), scenery: makeScenery(),
  comets: [], slicks: [], particles: [], events: [],
  banner: '', bannerColor: '#ffd93d', bannerUntil: 0,
  mouse, menuButton: null, cam: { x: 0, y: 560, zoom: 0.86 },
  useItem: (k) => fireItem(state, k),
};
state.standings = rankKarts(state.karts);
const player = () => state.karts[0];

function resetRace() {
  state.karts = makeKarts();
  state.boxes = makeItemBoxes();
  state.comets = []; state.slicks = []; state.particles = []; state.events = [];
  state.raceTime = 0; state.banner = ''; state.bannerUntil = 0;
  state.standings = rankKarts(state.karts);
  snapCamera();
}
function startRace() {
  initAudio(); sfx('click');
  resetRace();
  state.phase = 'countdown';
  state.countdown = RACE.countdown;
  state.lastBeep = 99;
  statusEl.textContent = 'Race starting. Five laps against seven rivals.';
}
function snapCamera() {
  const p = player();
  state.cam.x = p.x + 150; state.cam.y = p.y - 20; state.cam.zoom = 0.88;
}
function showBanner(text, color = '#ffd93d', secs = 2.2) {
  state.banner = text; state.bannerColor = color; state.bannerUntil = state.time + secs;
}
function spawnParticles(x, y, color, n, speed, size, life = 0.8) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = speed * (0.35 + Math.random() * 0.85);
    state.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 24,
      life: life * (0.6 + Math.random() * 0.7), maxLife: life, size: size * (0.6 + Math.random() * 0.8), color });
  }
}
function handleEvents() {
  for (const e of state.events) {
    if (e.type === 'pickup') {
      spawnParticles(e.x, e.y, ITEMS[e.item].color, 16, 150, 5);
      if (e.kart.isPlayer) { sfx('pickup'); showBanner(ITEMS[e.item].icon + ' ' + ITEMS[e.item].label + '!', ITEMS[e.item].color, 1.5); }
    } else if (e.type === 'use') {
      if (e.kart.isPlayer || e.item === 'storm') sfx(e.item === 'boost' ? 'boost' : e.item);
      if (e.item === 'boost') spawnParticles(e.x, e.y, '#ffb03a', 18, 190, 6);
    } else if (e.type === 'hit' || e.type === 'storm') {
      spawnParticles(e.x, e.y, e.result === 'blocked' ? '#6be3ff' : '#ffd93d', 24, 220, 6, 1.0);
      if (e.kart.isPlayer) {
        sfx(e.result === 'blocked' ? 'blocked' : 'hit');
        showBanner(e.result === 'blocked' ? '◍ SHIELD BLOCKED IT!' : '💫 YOU SPUN OUT!', '#ff8a8a', 1.8);
      } else if (e.result === 'spun') showBanner('💫 ' + e.kart.name + ' spun!', '#cfe6ff', 1.4);
    } else if (e.type === 'pad' && e.kart.isPlayer) sfx('boost');
    else if (e.type === 'cometTrail') {
      state.particles.push({ x: e.x, y: e.y, vx: 0, vy: 0, life: 0.4, maxLife: 0.4, size: 7, color: '#ff9a76' });
    }
  }
  state.events = [];
}
function stepRace(dt) {
  state.raceTime += dt;
  for (const k of state.karts) {
    let input;
    if (k.finished || !k.isPlayer || state.phase === 'finished') input = aiInput(k, state, dt);
    else input = playerInput(VIEW);
    const lapEvent = stepKart(k, input, dt, state.raceTime);
    if (k.drifting && Math.random() < 0.75) {
      spawnParticles(k.x - Math.cos(k.angle) * 26, k.y - Math.sin(k.angle) * 26,
        k.driftCharge >= 0.85 ? '#ffd93d' : '#ffffff', 2, 55, 7, 0.55);
    }
    if (k.boost > 0 && Math.random() < 0.8) {
      spawnParticles(k.x - Math.cos(k.angle) * 40, k.y - Math.sin(k.angle) * 40, '#ff9f1c', 2, 70, 6, 0.4);
    }
    if (lapEvent === 'lap' && !k.finished) {
      if (k.lap > state.laps) {
        k.finished = true; k.finishTime = state.raceTime;
        spawnParticles(k.x, k.y, '#ffd93d', 42, 260, 6, 1.3);
        if (k.isPlayer) {
          state.phase = 'finished'; sfx('finish');
          statusEl.textContent = 'Finished in place ' + k.place + '.';
        }
      } else if (k.isPlayer) {
        sfx('lap');
        showBanner(k.lap === state.laps ? '🏁 FINAL LAP!' : 'LAP ' + k.lap + ' / ' + state.laps,
          k.lap === state.laps ? '#ff8a5c' : '#ffd93d', 2.4);
      }
    }
  }
  bumpKarts(state.karts);
  updateItems(state, dt);
  handleEvents();
  state.standings = rankKarts(state.karts);
}
function update(dt) {
  state.time += dt;
  for (const p of state.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 60 * dt; p.life -= dt; }
  state.particles = state.particles.filter((p) => p.life > 0);
  if (state.phase === 'countdown') {
    state.countdown -= dt;
    const n = Math.ceil(state.countdown);
    if (n !== state.lastBeep && n >= 1 && n <= 3) { state.lastBeep = n; sfx('beep'); }
    if (state.countdown <= 0) {
      state.phase = 'racing'; sfx('go');
      showBanner('GO! GO! GO!', '#7bed9f', 1.4);
      for (const k of state.karts) k.lapStart = 0;
    }
  } else if (state.phase === 'racing' || state.phase === 'finished') {
    stepRace(dt);
  }
  // camera: menu frames the grid, racing follows the player with speed zoom
  const p = player();
  let tx, ty, tz;
  if (state.phase === 'menu') { const g = pointAt(FINISH_S - 90, 0); tx = g.x + 120; ty = g.y - 60; tz = 0.84; }
  else {
    const lead = 0.32;
    tx = p.x + p.vx * lead; ty = p.y + p.vy * lead;
    tz = 0.94 - Math.min(0.17, speedOf(p) / 610 * 0.17);
  }
  const ease = Math.min(1, dt * 3.2);
  state.cam.x += (tx - state.cam.x) * ease;
  state.cam.y += (ty - state.cam.y) * ease;
  state.cam.zoom += (tz - state.cam.zoom) * ease;
  updateAudio(state, dt);
}
function draw() {
  const scale = Math.min(canvas.width / VIEW.w, canvas.height / VIEW.h);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0b2a3a'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale,
    (canvas.width - VIEW.w * scale) / 2, (canvas.height - VIEW.h * scale) / 2);
  drawWorld(ctx, state, state.cam);
  drawHud(ctx, state);
}
function resize() {
  canvas.width = Math.round(window.innerWidth * Math.min(2, window.devicePixelRatio || 1));
  canvas.height = Math.round(window.innerHeight * Math.min(2, window.devicePixelRatio || 1));
}
window.addEventListener('resize', resize);
resize();

bindInput(canvas, VIEW, (code) => {
  initAudio();
  if (code === 'Space' || code === 'KeyE') {
    if (state.phase === 'racing') fireItem(state, player());
    else if (state.phase === 'menu') startRace();
  } else if (code === 'Enter') {
    if (state.phase === 'menu' || state.phase === 'finished') startRace();
  } else if (code === 'KeyP' || code === 'Escape') {
    if (state.phase === 'racing') state.phase = 'paused';
    else if (state.phase === 'paused') state.phase = 'racing';
  } else if (code === 'KeyM') setMuted(!isMuted());
  else if (code === 'KeyR' && state.phase === 'racing') {
    const p = player();
    const spot = pointAt(FINISH_S + Math.max(-60, p.progress), 0);
    p.x = spot.x; p.y = spot.y; p.angle = spot.angle; p.vx = 0; p.vy = 0; p.spin = 0;
    showBanner('BACK ON TRACK', '#cfe6ff', 1.2);
  }
});
setInterval(() => {
  if (!consumeClick()) return;
  initAudio();
  const b = state.menuButton;
  const inButton = b && mouse.x > b.x && mouse.x < b.x + b.w && mouse.y > b.y && mouse.y < b.y + b.h;
  if ((state.phase === 'menu' || state.phase === 'finished') && inButton) startRace();
  else if (state.phase === 'racing') fireItem(state, player());
}, 60);

if (shotName) {
  stageShot(state, shotName);
  state.time = 12.5;
  draw();
  statusEl.textContent = 'Aurora Kart Cup screenshot scene: ' + shotName;
  window.__shotReady = true;
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (state.phase !== 'paused') update(dt);
    draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
