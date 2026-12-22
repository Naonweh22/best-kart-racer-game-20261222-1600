// World rendering: sunset harbour, island circuit with kerbs and a checkered
// finish, item boxes, boost pads, scenery, and eight colour-distinct karts.
import { CENTER, ROAD_HALF, SHORTCUT, FINISH_S, pointAt } from './track.js';
import { ITEMS } from './config.js';

function path(ctx, pts, close = true) {
  ctx.beginPath();
  pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
  if (close) ctx.closePath();
}
function offsetLine(lane) {
  return CENTER.filter((_, i) => i % 3 === 0).map((p, i, arr) => {
    const q = CENTER[((i * 3 + 3) % CENTER.length)];
    let tx = q.x - p.x, ty = q.y - p.y;
    const m = Math.hypot(tx, ty) || 1;
    return { x: p.x - ty / m * lane, y: p.y + tx / m * lane };
  });
}
export function drawWorld(ctx, state, cam) {
  const { view } = state;
  // sea
  const sea = ctx.createLinearGradient(0, 0, 0, view.h);
  sea.addColorStop(0, '#0e5a74'); sea.addColorStop(0.55, '#0a7d8c'); sea.addColorStop(1, '#0b4a63');
  ctx.fillStyle = sea; ctx.fillRect(0, 0, view.w, view.h);
  ctx.save();
  ctx.translate(view.w / 2, view.h / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);
  drawSeaSparkle(ctx, state, cam);
  for (const b of state.scenery.boats) drawBoat(ctx, b, state.time);
  // island: sand then grass under the road ribbon
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  path(ctx, CENTER.filter((_, i) => i % 3 === 0));
  ctx.strokeStyle = '#ecd29a'; ctx.lineWidth = ROAD_HALF * 2 + 300; ctx.stroke();
  ctx.strokeStyle = '#58b368'; ctx.lineWidth = ROAD_HALF * 2 + 190; ctx.stroke();
  ctx.strokeStyle = '#4aa75c'; ctx.lineWidth = ROAD_HALF * 2 + 120; ctx.stroke();
  drawShortcut(ctx, state);
  // kerbs: alternating red / white segments hugging both edges
  for (const lane of [-ROAD_HALF - 7, ROAD_HALF + 7]) {
    const pts = offsetLine(lane);
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = Math.floor(i / 2) % 2 ? '#f5f5f5' : '#e33e5a';
      ctx.lineWidth = 15; ctx.stroke();
    }
  }
  // asphalt with a lighter racing line
  path(ctx, CENTER.filter((_, i) => i % 3 === 0));
  ctx.strokeStyle = '#3a4152'; ctx.lineWidth = ROAD_HALF * 2; ctx.stroke();
  ctx.strokeStyle = '#454e63'; ctx.lineWidth = ROAD_HALF * 2 - 46; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 4;
  ctx.setLineDash([26, 30]); ctx.stroke(); ctx.setLineDash([]);
  for (const pad of state.pads) drawBoostPad(ctx, pad, state.time);
  for (const s of state.slicks) drawSlick(ctx, s);
  for (const box of state.boxes) if (box.active) drawItemBox(ctx, box, state.time);
  for (const item of state.scenery.items) drawScenery(ctx, item);
  drawShortcutSign(ctx);
  drawFinishLine(ctx);
  drawGrandstand(ctx, state);
  drawLighthouse(ctx, state);
  drawParticles(ctx, state.particles);
  const order = [...state.karts].sort((a, b) => a.y - b.y);
  for (const k of order) drawKart(ctx, k, state);
  for (const c of state.comets) drawComet(ctx, c, state.time);
  ctx.restore();
  drawVignette(ctx, view);
}
function drawSeaSparkle(ctx, state, cam) {
  ctx.strokeStyle = 'rgba(255,255,255,0.20)'; ctx.lineWidth = 3;
  for (let i = 0; i < 46; i++) {
    const x = cam.x - 900 + ((i * 397 + Math.sin(state.time * 0.7 + i) * 26) % 1800 + 1800) % 1800;
    const y = cam.y - 620 + ((i * 263) % 1240);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 34 + (i % 4) * 12, y); ctx.stroke();
  }
}
function drawBoat(ctx, b, time) {
  ctx.save(); ctx.translate(b.x, b.y + Math.sin(time + b.x) * 4); ctx.rotate(b.rot);
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(4, 8, 46, 15, 0, 0, 7); ctx.fill();
  ctx.fillStyle = b.hue; ctx.beginPath();
  ctx.moveTo(-44, 0); ctx.lineTo(30, -14); ctx.lineTo(48, 0); ctx.lineTo(30, 14); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(0, -44); ctx.lineTo(26, 0); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function drawShortcut(ctx, state) {
  ctx.save(); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(SHORTCUT.ax, SHORTCUT.ay); ctx.lineTo(SHORTCUT.bx, SHORTCUT.by);
  ctx.strokeStyle = '#c99a5b'; ctx.lineWidth = SHORTCUT.half * 2; ctx.stroke();
  ctx.strokeStyle = '#b8894a'; ctx.lineWidth = SHORTCUT.half * 2 - 34; ctx.stroke();
  ctx.strokeStyle = 'rgba(90,58,25,0.55)'; ctx.lineWidth = 5; ctx.setLineDash([16, 22]); ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}
function drawShortcutSign(ctx) {
  ctx.save();
  // cones + sign at the entrance so the cut reads as a choice, not a glitch
  for (const [x, y] of [[SHORTCUT.ax - 58, SHORTCUT.ay + 8], [SHORTCUT.ax + 52, SHORTCUT.ay - 26],
                        [SHORTCUT.bx - 54, SHORTCUT.by + 16], [SHORTCUT.bx + 56, SHORTCUT.by - 10]]) {
    ctx.fillStyle = '#ff7a1a'; ctx.beginPath();
    ctx.moveTo(x, y - 16); ctx.lineTo(x + 12, y + 12); ctx.lineTo(x - 12, y + 12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(x - 7, y - 2, 14, 5);
  }
  ctx.translate(SHORTCUT.ax - 96, SHORTCUT.ay - 44); ctx.rotate(-0.12);
  ctx.fillStyle = '#5b3a1e'; ctx.fillRect(-4, 0, 8, 42);
  ctx.fillStyle = '#ffd93d'; roundRect(ctx, -86, -34, 172, 38, 9); ctx.fill();
  ctx.fillStyle = '#4a2c10'; ctx.font = '900 24px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.fillText('SHORTCUT →', 0, -7);
  ctx.restore();
}
export function drawFinishLine(ctx) {
  const p = pointAt(FINISH_S, 0);
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
  const rows = 2, cols = 12, cell = (ROAD_HALF * 2) / cols;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    ctx.fillStyle = (r + c) % 2 ? '#16181d' : '#ffffff';
    ctx.fillRect(-cell * 0.7 + r * cell * 0.7, -ROAD_HALF + c * cell, cell * 0.7, cell);
  }
  // gantry banner over the line
  ctx.fillStyle = '#26324a';
  ctx.fillRect(-10, -ROAD_HALF - 58, 20, 58); ctx.fillRect(-10, ROAD_HALF, 20, 58);
  ctx.restore();
  ctx.save(); ctx.translate(p.x, p.y - ROAD_HALF - 86);
  ctx.fillStyle = '#e33e5a'; roundRect(ctx, -190, -30, 380, 56, 14); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; roundRect(ctx, -190, -30, 380, 56, 14); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = '900 34px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('★ AURORA CUP ★', 0, 12);
  ctx.restore();
}
function drawGrandstand(ctx, state) {
  const p = pointAt(FINISH_S + 60, -ROAD_HALF - 150);
  ctx.save(); ctx.translate(p.x, p.y);
  ctx.fillStyle = 'rgba(0,0,0,0.2)'; roundRect(ctx, -196, -58, 400, 128, 16); ctx.fill();
  ctx.fillStyle = '#2b3a55'; roundRect(ctx, -204, -72, 400, 128, 16); ctx.fill();
  const hues = ['#ff6b6b', '#ffd93d', '#6be3ff', '#f2f2f2', '#ff9ff3', '#7bed9f'];
  for (let r = 0; r < 5; r++) for (let c = 0; c < 26; c++) {
    ctx.fillStyle = hues[(r * 7 + c * 3) % hues.length];
    const bob = Math.sin(state.time * 5 + c * 1.3 + r) * 2.2;
    ctx.beginPath(); ctx.arc(-182 + c * 14.6, -46 + r * 21 + bob, 5.4, 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#e33e5a'; roundRect(ctx, -204, -96, 400, 30, 10); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '900 21px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('NEON HARBOR GRAND PRIX', -4, -74);
  ctx.restore();
}
function drawLighthouse(ctx, state) {
  ctx.save(); ctx.translate(-1010, -880);
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(10, 66, 58, 18, 0, 0, 7); ctx.fill();
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? '#e33e5a' : '#ffffff';
    const w = 40 - i * 4;
    ctx.fillRect(-w / 2, 58 - i * 30, w, 30);
  }
  ctx.fillStyle = '#26324a'; ctx.fillRect(-16, -104, 32, 22);
  const glow = 0.55 + Math.sin(state.time * 2.2) * 0.3;
  ctx.fillStyle = `rgba(255,240,170,${glow})`;
  ctx.beginPath(); ctx.arc(0, -93, 11, 0, 7); ctx.fill();
  ctx.fillStyle = '#e33e5a'; ctx.beginPath();
  ctx.moveTo(-22, -104); ctx.lineTo(0, -132); ctx.lineTo(22, -104); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function drawBoostPad(ctx, pad, time) {
  ctx.save(); ctx.translate(pad.x, pad.y); ctx.rotate(pad.angle);
  ctx.fillStyle = '#123a5e'; roundRect(ctx, -44, -58, 88, 116, 12); ctx.fill();
  const pulse = 0.65 + Math.sin(time * 7) * 0.35;
  ctx.fillStyle = `rgba(107,227,255,${pulse})`;
  for (let i = 0; i < 3; i++) {
    const x = -26 + i * 26;
    ctx.beginPath();
    ctx.moveTo(x - 10, -40); ctx.lineTo(x + 14, 0); ctx.lineTo(x - 10, 40);
    ctx.lineTo(x - 22, 40); ctx.lineTo(x + 2, 0); ctx.lineTo(x - 22, -40);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function drawSlick(ctx, s) {
  ctx.save(); ctx.translate(s.x, s.y);
  ctx.fillStyle = 'rgba(38,24,64,0.88)';
  ctx.beginPath(); ctx.ellipse(0, 0, 34, 24, 0.4, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(179,136,255,0.5)';
  ctx.beginPath(); ctx.ellipse(-9, -6, 15, 8, 0.4, 0, 7); ctx.fill();
  ctx.restore();
}
function drawItemBox(ctx, box, time) {
  const bob = Math.sin(time * 3.4 + box.phase) * 5;
  ctx.save(); ctx.translate(box.x, box.y + bob);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(0, 24 - bob, 24, 8, 0, 0, 7); ctx.fill();
  const hues = ['#ff6b6b', '#ffd93d', '#6be3ff', '#7bed9f', '#ff9ff3'];
  ctx.rotate(Math.sin(time * 2 + box.phase) * 0.18);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = hues[(i + Math.floor(time * 4 + box.phase)) % 5];
    ctx.fillRect(-25 + i * 10, -25, 10, 50);
  }
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; roundRect(ctx, -27, -27, 54, 54, 10); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.font = '900 36px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 5;
  ctx.fillText('?', 0, 13);
  ctx.restore();
}
function drawScenery(ctx, s) {
  ctx.save(); ctx.translate(s.x, s.y); ctx.scale(s.s, s.s); ctx.rotate(s.rot);
  if (s.kind === 'palm') {
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(8, 10, 34, 13, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 12); ctx.quadraticCurveTo(6, -8, 14, -22); ctx.stroke();
    ctx.strokeStyle = '#2e9e57'; ctx.lineWidth = 7;
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(14, -22);
      ctx.quadraticCurveTo(14 + Math.cos(a) * 26, -22 + Math.sin(a) * 26 - 8,
        14 + Math.cos(a) * 44, -22 + Math.sin(a) * 44 + 8);
      ctx.stroke();
    }
    ctx.fillStyle = '#6b4423'; ctx.beginPath(); ctx.arc(10, -18, 6, 0, 7); ctx.arc(19, -16, 6, 0, 7); ctx.fill();
  } else if (s.kind === 'pine') {
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(6, 12, 30, 12, 0, 0, 7); ctx.fill();
    for (const [r, col] of [[34, '#1f7a45'], [25, '#27965a'], [15, '#35b56c']]) {
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.arc(-8, -9, 9, 0, 7); ctx.fill();
  } else if (s.kind === 'rock') {
    ctx.fillStyle = '#8d99ae'; ctx.beginPath();
    ctx.moveTo(-26, 14); ctx.lineTo(-14, -16); ctx.lineTo(10, -22); ctx.lineTo(28, 6); ctx.lineTo(16, 16);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#aeb9cc'; ctx.beginPath();
    ctx.moveTo(-14, -16); ctx.lineTo(10, -22); ctx.lineTo(4, 2); ctx.lineTo(-10, 4); ctx.closePath(); ctx.fill();
  } else {
    const hues = ['#ff6b9d', '#ffd93d', '#ffffff', '#ff9f43'];
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = hues[i % 4];
      ctx.beginPath(); ctx.arc(Math.cos(i * 2.4) * 20, Math.sin(i * 2.4) * 15, 5, 0, 7); ctx.fill();
    }
  }
  ctx.restore();
}
export function drawKart(ctx, k, state) {
  ctx.save(); ctx.translate(k.x, k.y);
  ctx.fillStyle = 'rgba(0,0,0,0.30)'; ctx.beginPath(); ctx.ellipse(5, 10, 40, 24, 0, 0, 7); ctx.fill();
  ctx.rotate(k.angle);
  // exhaust flames while boosting
  if (k.boost > 0) {
    const flick = 26 + Math.sin(state.time * 42 + k.id * 3) * 10;
    for (const off of [-11, 11]) {
      const grad = ctx.createLinearGradient(-34, off, -34 - flick - 22, off);
      grad.addColorStop(0, '#fff3b0'); grad.addColorStop(0.45, '#ff9f1c'); grad.addColorStop(1, 'rgba(255,80,40,0)');
      ctx.fillStyle = grad; ctx.beginPath();
      ctx.moveTo(-32, off - 7); ctx.lineTo(-34 - flick - 22, off); ctx.lineTo(-32, off + 7);
      ctx.closePath(); ctx.fill();
    }
  }
  // wheels
  for (const [wx, wy, front] of [[24, -25, 1], [24, 25, 1], [-24, -27, 0], [-24, 27, 0]]) {
    ctx.save(); ctx.translate(wx, wy); if (front) ctx.rotate(k.steerVis * 0.42);
    ctx.fillStyle = '#191c22'; roundRect(ctx, -13, -8, 26, 16, 6); ctx.fill();
    ctx.fillStyle = '#cfd6e4'; ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, 7); ctx.fill();
    ctx.restore();
  }
  // body: nose, side pods, seat, spoiler — colour is the racer's identity
  ctx.fillStyle = k.body;
  ctx.beginPath();
  ctx.moveTo(42, 0); ctx.quadraticCurveTo(38, -19, 14, -21); ctx.lineTo(-26, -23);
  ctx.quadraticCurveTo(-40, -20, -40, 0); ctx.quadraticCurveTo(-40, 20, -26, 23);
  ctx.lineTo(14, 21); ctx.quadraticCurveTo(38, 19, 42, 0); ctx.fill();
  ctx.fillStyle = k.trim;
  ctx.beginPath(); ctx.moveTo(42, 0); ctx.quadraticCurveTo(36, -13, 16, -14);
  ctx.lineTo(16, 14); ctx.quadraticCurveTo(36, 13, 42, 0); ctx.fill();
  roundRect(ctx, -46, -27, 12, 54, 5); ctx.fill();           // rear wing
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  roundRect(ctx, 2, -19, 26, 7, 3); ctx.fill();
  roundRect(ctx, 2, 12, 26, 7, 3); ctx.fill();
  ctx.fillStyle = '#26324a'; roundRect(ctx, -24, -15, 30, 30, 9); ctx.fill(); // seat
  // driver: suit + helmet with visor
  ctx.fillStyle = k.trim; ctx.beginPath(); ctx.arc(-9, 0, 13, 0, 7); ctx.fill();
  ctx.fillStyle = k.helmet; ctx.beginPath(); ctx.arc(-7, 0, 11.5, 0, 7); ctx.fill();
  ctx.fillStyle = k.body; ctx.beginPath(); ctx.arc(-7, 0, 11.5, -0.9, 0.9); ctx.fill();
  ctx.fillStyle = '#1c2733'; roundRect(ctx, 0, -7, 7, 14, 3); ctx.fill();
  // steering wheel
  ctx.strokeStyle = '#191c22'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(10, 0, 8, 0, 7); ctx.stroke();
  ctx.restore();
  // shield bubble + spin stars + held-item badge read at a glance
  if (k.shield > 0) {
    ctx.save(); ctx.translate(k.x, k.y);
    ctx.fillStyle = 'rgba(107,227,255,0.20)'; ctx.beginPath(); ctx.arc(0, 0, 52, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(180,245,255,0.9)'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(0, 0, 52, 0, 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(0, 0, 44, -2.4, -1.5); ctx.stroke();
    ctx.restore();
  }
  if (k.spin > 0) {
    ctx.save(); ctx.translate(k.x, k.y - 46);
    ctx.fillStyle = '#ffd93d'; ctx.font = '900 24px system-ui, sans-serif'; ctx.textAlign = 'center';
    for (let i = 0; i < 3; i++) {
      const a = state.time * 9 + i * 2.1;
      ctx.fillText('★', Math.cos(a) * 26, Math.sin(a) * 8);
    }
    ctx.restore();
  }
  if (k.item && !k.isPlayer) {
    ctx.save(); ctx.translate(k.x, k.y - 52);
    ctx.fillStyle = 'rgba(20,26,40,0.85)'; ctx.beginPath(); ctx.arc(0, 0, 15, 0, 7); ctx.fill();
    ctx.strokeStyle = ITEMS[k.item].color; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 15, 0, 7); ctx.stroke();
    ctx.fillStyle = ITEMS[k.item].color; ctx.font = '900 17px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(ITEMS[k.item].icon, 0, 6);
    ctx.restore();
  }
  if (k.isPlayer && state.phase !== 'menu') {
    ctx.save(); ctx.translate(k.x, k.y - 64 + Math.sin(state.time * 4) * 4);
    ctx.fillStyle = '#ffd93d'; ctx.beginPath();
    ctx.moveTo(0, 14); ctx.lineTo(-13, -8); ctx.lineTo(13, -8); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.restore();
  }
}
function drawComet(ctx, c, time) {
  ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.angle);
  const grad = ctx.createLinearGradient(-70, 0, 16, 0);
  grad.addColorStop(0, 'rgba(255,122,89,0)'); grad.addColorStop(1, '#ffb59e');
  ctx.fillStyle = grad; ctx.beginPath();
  ctx.moveTo(14, 0); ctx.lineTo(-72, -13); ctx.lineTo(-56, 0); ctx.lineTo(-72, 13); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ff7a59'; ctx.beginPath(); ctx.arc(0, 0, 17, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff1e6'; ctx.beginPath(); ctx.arc(5, -5, 7, 0, 7); ctx.fill();
  ctx.fillStyle = '#7a2d1a'; ctx.font = '900 19px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('☄', 0, 7);
  ctx.restore();
}
export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function drawVignette(ctx, view) {
  const g = ctx.createRadialGradient(view.w / 2, view.h / 2, view.h * 0.42, view.w / 2, view.h / 2, view.h * 0.95);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(4,20,32,0.34)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, view.w, view.h);
}
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
