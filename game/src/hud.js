// Screen layer: title menu, countdown, race HUD (place, lap counter, item slot,
// speed, minimap, drift charge), banners and the podium results table.
import { ITEMS, ORDINAL, fmtTime } from './config.js';
import { CENTER, BOUNDS, SHORTCUT } from './track.js';
import { roundRect } from './render.js';
import { speedOf } from './karts.js';

const FONT = 'system-ui, "Segoe UI", sans-serif';
function panel(ctx, x, y, w, h, fill = 'rgba(16,24,40,0.82)') {
  ctx.fillStyle = fill; roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 16); ctx.stroke();
}
export function drawHud(ctx, state) {
  const { view } = state, p = state.karts[0];
  if (state.phase === 'menu') return drawMenu(ctx, state);
  // place + lap counter, top-left
  panel(ctx, 22, 20, 252, 118);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd93d'; ctx.font = `900 58px ${FONT}`;
  ctx.fillText(ORDINAL[p.place - 1], 40, 82);
  ctx.fillStyle = '#cfe6ff'; ctx.font = `700 21px ${FONT}`;
  ctx.fillText('of ' + state.karts.length + ' racers', 152, 82);
  ctx.fillStyle = '#ffffff'; ctx.font = `900 30px ${FONT}`;
  ctx.fillText('LAP ' + Math.min(p.lap, state.laps) + ' / ' + state.laps, 40, 124);
  // clock + laps, top-right
  panel(ctx, view.w - 292, 20, 270, 118);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff'; ctx.font = `900 38px ${FONT}`;
  ctx.fillText(fmtTime(state.raceTime), view.w - 44, 70);
  ctx.fillStyle = '#cfe6ff'; ctx.font = `700 20px ${FONT}`;
  ctx.fillText('BEST LAP  ' + fmtTime(p.bestLap), view.w - 44, 102);
  ctx.fillText('LAST LAP  ' + (p.lastLap ? fmtTime(p.lastLap) : '--:--.-'), view.w - 44, 128);
  drawMinimap(ctx, state);
  drawItemSlot(ctx, state);
  drawSpeed(ctx, state);
  drawStandings(ctx, state);
  if (p.drifting || p.driftCharge > 0) {
    const full = p.driftCharge >= 0.85;
    panel(ctx, view.w / 2 - 150, view.h - 74, 300, 44);
    ctx.fillStyle = '#cfe6ff'; ctx.font = `900 18px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText(full ? 'MINI-TURBO READY — RELEASE!' : 'DRIFT CHARGING…', view.w / 2, view.h - 56);
    ctx.fillStyle = 'rgba(255,255,255,0.22)'; roundRect(ctx, view.w / 2 - 132, view.h - 48, 264, 10, 5); ctx.fill();
    ctx.fillStyle = full ? '#ffd93d' : '#6be3ff';
    roundRect(ctx, view.w / 2 - 132, view.h - 48, 264 * Math.min(1, p.driftCharge / 0.85), 10, 5); ctx.fill();
  }
  if (p.wrongWay && state.phase === 'racing') banner(ctx, view, '⚠ WRONG WAY!', '#ff5252', 0.9);
  if (state.banner && state.time < state.bannerUntil) {
    banner(ctx, view, state.banner, state.bannerColor || '#ffd93d', 1);
  }
  if (state.phase === 'countdown') drawCountdown(ctx, state);
  if (state.phase === 'paused') {
    ctx.fillStyle = 'rgba(6,16,28,0.55)'; ctx.fillRect(0, 0, view.w, view.h);
    banner(ctx, view, 'PAUSED — P to resume', '#ffffff', 1.1);
  }
  if (state.phase === 'finished') drawResults(ctx, state);
  ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.font = `600 16px ${FONT}`;
  ctx.fillText('WASD drive · SHIFT drift · SPACE/click item · P pause · M mute · R reset', 24, view.h - 18);
}
function banner(ctx, view, text, color, scale) {
  ctx.save(); ctx.translate(view.w / 2, 168); ctx.scale(scale, scale);
  ctx.font = `900 52px ${FONT}`; ctx.textAlign = 'center';
  const w = ctx.measureText(text).width + 72;
  panel(ctx, -w / 2, -52, w, 78, 'rgba(16,24,40,0.78)');
  ctx.fillStyle = color; ctx.fillText(text, 0, 4);
  ctx.restore();
}
function drawCountdown(ctx, state) {
  const { view } = state;
  const n = Math.ceil(state.countdown);
  const label = state.countdown > 0.35 ? String(Math.min(3, n)) : 'GO!';
  const frac = 1 - (state.countdown % 1);
  ctx.save(); ctx.translate(view.w / 2, view.h / 2 - 70);
  const s = label === 'GO!' ? 1.25 : 0.8 + frac * 0.45;
  ctx.scale(s, s);
  ctx.font = `900 150px ${FONT}`; ctx.textAlign = 'center';
  ctx.lineWidth = 16; ctx.strokeStyle = 'rgba(16,24,40,0.85)';
  ctx.strokeText(label, 0, 52);
  ctx.fillStyle = label === 'GO!' ? '#7bed9f' : '#ffd93d';
  ctx.fillText(label, 0, 52);
  ctx.restore();
  // start lights
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = state.countdown <= 3 - i ? '#ff5252' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(view.w / 2 - 56 + i * 56, 108, 21, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(16,24,40,0.8)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(view.w / 2 - 56 + i * 56, 108, 21, 0, 7); ctx.stroke();
  }
}
function drawMinimap(ctx, state) {
  const { view } = state;
  const x = view.w - 262, y = 156, w = 240, h = 196;
  panel(ctx, x, y, w, h, 'rgba(10,34,52,0.78)');
  const sx = (wx) => x + 14 + (wx - BOUNDS.minX) / (BOUNDS.maxX - BOUNDS.minX) * (w - 28);
  const sy = (wy) => y + 12 + (wy - BOUNDS.minY) / (BOUNDS.maxY - BOUNDS.minY) * (h - 24);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 7; ctx.lineJoin = 'round';
  ctx.beginPath();
  CENTER.forEach((p, i) => i % 6 === 0 && (i === 0 ? ctx.moveTo(sx(p.x), sy(p.y)) : ctx.lineTo(sx(p.x), sy(p.y))));
  ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = '#ffd93d'; ctx.lineWidth = 3; ctx.setLineDash([4, 4]);
  ctx.beginPath(); ctx.moveTo(sx(SHORTCUT.ax), sy(SHORTCUT.ay)); ctx.lineTo(sx(SHORTCUT.bx), sy(SHORTCUT.by));
  ctx.stroke(); ctx.setLineDash([]);
  for (const k of state.karts) {
    ctx.fillStyle = k.body; ctx.beginPath();
    ctx.arc(sx(k.x), sy(k.y), k.isPlayer ? 8 : 6, 0, 7); ctx.fill();
    ctx.strokeStyle = k.isPlayer ? '#ffffff' : 'rgba(16,24,40,0.7)';
    ctx.lineWidth = k.isPlayer ? 3 : 1.5;
    ctx.beginPath(); ctx.arc(sx(k.x), sy(k.y), k.isPlayer ? 8 : 6, 0, 7); ctx.stroke();
  }
  ctx.fillStyle = '#cfe6ff'; ctx.font = `800 15px ${FONT}`; ctx.textAlign = 'left';
  ctx.fillText('NEON HARBOR', x + 16, y + 24);
}
function drawItemSlot(ctx, state) {
  const { view } = state, p = state.karts[0];
  const x = 24, y = view.h - 176;
  panel(ctx, x, y, 196, 132, p.item ? 'rgba(38,32,8,0.88)' : 'rgba(16,24,40,0.72)');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#cfe6ff'; ctx.font = `800 16px ${FONT}`;
  ctx.fillText('ITEM — SPACE / CLICK', x + 98, y + 28);
  if (p.item) {
    const item = ITEMS[p.item];
    ctx.fillStyle = item.color; ctx.font = `900 58px ${FONT}`;
    ctx.fillText(item.icon, x + 98, y + 90);
    ctx.fillStyle = '#ffffff'; ctx.font = `900 20px ${FONT}`;
    ctx.fillText(item.label, x + 98, y + 120);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.font = `900 44px ${FONT}`;
    ctx.fillText('?', x + 98, y + 88);
    ctx.font = `700 17px ${FONT}`;
    ctx.fillText('grab a ? box!', x + 98, y + 118);
  }
  if (p.shield > 0) {
    ctx.fillStyle = '#6be3ff'; ctx.font = `900 17px ${FONT}`;
    ctx.fillText('◍ SHIELD UP', x + 98, y - 12);
  }
}
function drawSpeed(ctx, state) {
  const { view } = state, p = state.karts[0];
  const kmh = Math.round(speedOf(p) * 0.42);
  const x = view.w - 236, y = view.h - 150;
  panel(ctx, x, y, 212, 106);
  ctx.textAlign = 'center';
  ctx.fillStyle = p.boost > 0 ? '#ffd93d' : '#ffffff'; ctx.font = `900 56px ${FONT}`;
  ctx.fillText(String(kmh), x + 88, y + 66);
  ctx.fillStyle = '#cfe6ff'; ctx.font = `800 19px ${FONT}`;
  ctx.fillText('km/h', x + 168, y + 66);
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; roundRect(ctx, x + 20, y + 80, 172, 10, 5); ctx.fill();
  ctx.fillStyle = p.boost > 0 ? '#ff9f1c' : '#6be3ff';
  roundRect(ctx, x + 20, y + 80, 172 * Math.min(1, kmh / 260), 10, 5); ctx.fill();
}
function drawStandings(ctx, state) {
  const x = 24, y = 156;
  panel(ctx, x, y, 196, 34 + state.karts.length * 27, 'rgba(16,24,40,0.66)');
  ctx.textAlign = 'left'; ctx.fillStyle = '#cfe6ff'; ctx.font = `800 15px ${FONT}`;
  ctx.fillText('STANDINGS', x + 16, y + 24);
  state.standings.forEach((k, i) => {
    const ry = y + 50 + i * 27;
    ctx.fillStyle = k.body; ctx.beginPath(); ctx.arc(x + 24, ry - 6, 8, 0, 7); ctx.fill();
    ctx.fillStyle = k.isPlayer ? '#ffd93d' : '#ffffff';
    ctx.font = `${k.isPlayer ? 900 : 700} 18px ${FONT}`;
    ctx.fillText((i + 1) + '. ' + k.name.replace('YOU · ', ''), x + 42, ry);
    if (k.finished) { ctx.fillStyle = '#7bed9f'; ctx.fillText('🏁', x + 162, ry); }
  });
}
export function drawMenu(ctx, state) {
  const { view } = state;
  ctx.fillStyle = 'rgba(6,22,38,0.42)'; ctx.fillRect(0, 0, view.w, view.h);
  ctx.textAlign = 'center';
  ctx.font = `900 96px ${FONT}`;
  ctx.lineWidth = 18; ctx.strokeStyle = 'rgba(16,24,40,0.9)';
  ctx.strokeText('AURORA KART CUP', view.w / 2, 150);
  const grad = ctx.createLinearGradient(view.w / 2 - 420, 0, view.w / 2 + 420, 0);
  grad.addColorStop(0, '#ffd93d'); grad.addColorStop(0.5, '#ff8a5c'); grad.addColorStop(1, '#ff5d8f');
  ctx.fillStyle = grad; ctx.fillText('AURORA KART CUP', view.w / 2, 150);
  ctx.font = `900 34px ${FONT}`; ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 8;
  ctx.fillText('Neon Harbor Grand Prix · 8 racers · 5 laps · one shortcut', view.w / 2, 202);
  ctx.shadowBlur = 0;
  const bx = view.w / 2 - 190, by = 470;
  const hover = state.mouse.x > bx && state.mouse.x < bx + 380 && state.mouse.y > by && state.mouse.y < by + 86;
  ctx.fillStyle = hover ? '#ffcf3f' : '#e33e5a';
  roundRect(ctx, bx, by, 380, 86, 22); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; roundRect(ctx, bx, by, 380, 86, 22); ctx.stroke();
  ctx.fillStyle = hover ? '#4a2c10' : '#ffffff'; ctx.font = `900 42px ${FONT}`;
  ctx.fillText('🏁  START RACE', view.w / 2, by + 58);
  panel(ctx, view.w / 2 - 430, 586, 860, 150, 'rgba(16,24,40,0.80)');
  ctx.fillStyle = '#ffffff'; ctx.font = `700 23px ${FONT}`;
  ctx.fillText('WASD / arrows drive · SHIFT drift for a mini-turbo · SPACE or click fires your item', view.w / 2, 630);
  ctx.fillStyle = '#cfe6ff'; ctx.font = `600 21px ${FONT}`;
  ctx.fillText('Grab ? boxes for comebacks — trailing racers draw stronger items. Find the dirt shortcut!', view.w / 2, 666);
  ctx.fillText('Mouse: hold a screen half to steer.  P pause · M mute · R reset to track', view.w / 2, 700);
  state.menuButton = { x: bx, y: by, w: 380, h: 86 };
}
function drawResults(ctx, state) {
  const { view } = state, p = state.karts[0];
  ctx.fillStyle = 'rgba(6,22,38,0.45)'; ctx.fillRect(0, 0, view.w, view.h);
  const w = 620, h = 560, x = view.w / 2 - w / 2, y = 96;
  panel(ctx, x, y, w, h, 'rgba(16,24,40,0.92)');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd93d'; ctx.font = `900 54px ${FONT}`;
  ctx.fillText(p.place === 1 ? '🏆 YOU WIN!' : 'FINISH — ' + ORDINAL[p.place - 1], view.w / 2, y + 74);
  ctx.fillStyle = '#cfe6ff'; ctx.font = `700 22px ${FONT}`;
  ctx.fillText('Your time ' + fmtTime(p.finishTime) + ' · best lap ' + fmtTime(p.bestLap), view.w / 2, y + 112);
  state.standings.forEach((k, i) => {
    const ry = y + 168 + i * 44;
    if (k.isPlayer) { ctx.fillStyle = 'rgba(255,217,61,0.20)'; roundRect(ctx, x + 36, ry - 32, w - 72, 42, 10); ctx.fill(); }
    ctx.fillStyle = k.body; ctx.beginPath(); ctx.arc(x + 76, ry - 10, 13, 0, 7); ctx.fill();
    ctx.textAlign = 'left'; ctx.fillStyle = '#ffffff'; ctx.font = `${k.isPlayer ? 900 : 700} 26px ${FONT}`;
    ctx.fillText(ORDINAL[i] + '  ' + k.name, x + 104, ry);
    ctx.textAlign = 'right'; ctx.fillStyle = '#cfe6ff';
    ctx.fillText(k.finished ? fmtTime(k.finishTime) : 'racing…', x + w - 56, ry);
    ctx.textAlign = 'center';
  });
  const bx = view.w / 2 - 170, by = y + h - 82;
  ctx.fillStyle = '#e33e5a'; roundRect(ctx, bx, by, 340, 62, 18); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; roundRect(ctx, bx, by, 340, 62, 18); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = `900 30px ${FONT}`;
  ctx.fillText('RACE AGAIN  (Enter)', view.w / 2, by + 42);
  state.menuButton = { x: bx, y: by, w: 340, h: 62 };
}
