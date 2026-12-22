// Neon Harbor circuit: a closed Catmull-Rom spline, its geometry queries,
// the dirt shortcut, item-box rows, boost pads and deterministic scenery.
const CONTROL = [
  [-560, 640], [-140, 640], [300, 640], [620, 560], [770, 350], [705, 130],
  [465, 55], [385, -145], [525, -345], [765, -485], [700, -705], [375, -790],
  [55, -705], [-85, -520], [-45, -300], [-265, -160], [-565, -225],
  [-765, -75], [-725, 225], [-625, 465],
];
export const ROAD_HALF = 96;
export const SHORTCUT = { ax: 452, ay: 38, bx: 548, by: -322, half: 52 };
const SAMPLES = 720;

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
    (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}
export const CENTER = [];
for (let i = 0; i < SAMPLES; i++) {
  const seg = Math.floor(i / SAMPLES * CONTROL.length);
  const t = (i / SAMPLES * CONTROL.length) - seg;
  const n = CONTROL.length;
  const p = (k) => CONTROL[(seg + k + n) % n];
  CENTER.push({
    x: catmull(p(-1)[0], p(0)[0], p(1)[0], p(2)[0], t),
    y: catmull(p(-1)[1], p(0)[1], p(1)[1], p(2)[1], t),
  });
}
export const CUM = [0];
for (let i = 1; i <= SAMPLES; i++) {
  const a = CENTER[i - 1], b = CENTER[i % SAMPLES];
  CUM.push(CUM[i - 1] + Math.hypot(b.x - a.x, b.y - a.y));
}
export const TRACK_LEN = CUM[SAMPLES];

export function pointAt(dist, lane = 0) {
  let d = ((dist % TRACK_LEN) + TRACK_LEN) % TRACK_LEN;
  let lo = 0, hi = SAMPLES;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (CUM[mid + 1] < d) lo = mid + 1; else hi = mid; }
  const a = CENTER[lo % SAMPLES], b = CENTER[(lo + 1) % SAMPLES];
  const segLen = Math.max(1, CUM[lo + 1] - CUM[lo]);
  const t = (d - CUM[lo]) / segLen;
  const x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t;
  let tx = b.x - a.x, ty = b.y - a.y;
  const m = Math.hypot(tx, ty) || 1; tx /= m; ty /= m;
  return { x: x - ty * lane, y: y + tx * lane, tx, ty, angle: Math.atan2(ty, tx), index: lo % SAMPLES };
}
// Nearest centreline distance near a kart's last sample (window search, wraps).
export function nearestOnTrack(x, y, hintIndex) {
  let best = 1e18, bestI = hintIndex || 0;
  for (let k = -70; k <= 70; k++) {
    const i = ((hintIndex + k) % SAMPLES + SAMPLES) % SAMPLES;
    const p = CENTER[i], dx = x - p.x, dy = y - p.y, d = dx * dx + dy * dy;
    if (d < best) { best = d; bestI = i; }
  }
  const p = CENTER[bestI], q = CENTER[(bestI + 1) % SAMPLES];
  let tx = q.x - p.x, ty = q.y - p.y;
  const m = Math.hypot(tx, ty) || 1; tx /= m; ty /= m;
  const along = (x - p.x) * tx + (y - p.y) * ty;
  const lateral = -(x - p.x) * ty + (y - p.y) * tx;
  return { dist: Math.sqrt(best), index: bestI, s: CUM[bestI] + along, lateral, tx, ty };
}
export function distToSegment(x, y, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy;
  let t = len2 ? ((x - ax) * dx + (y - ay) * dy) / len2 : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(x - (ax + dx * t), y - (ay + dy * t));
}
export function surfaceAt(x, y, near) {
  if (near.dist <= ROAD_HALF) return 'road';
  if (distToSegment(x, y, SHORTCUT.ax, SHORTCUT.ay, SHORTCUT.bx, SHORTCUT.by) <= SHORTCUT.half) return 'dirt';
  return 'offroad';
}
// Start grid: two staggered columns behind the finish line (s = 0 at x=-560..-140 straight).
export const FINISH_S = TRACK_LEN * 0.075;
export function gridSlot(place) { // place 0 = pole
  const row = Math.floor(place / 2), col = place % 2;
  return pointAt(FINISH_S - 70 - row * 78, col === 0 ? -42 : 42);
}
// Item boxes: glowing rows across the road at four points of the lap.
export function makeItemBoxes() {
  const boxes = [];
  for (const frac of [0.16, 0.40, 0.63, 0.86]) {
    for (const lane of [-58, 0, 58]) {
      const p = pointAt(TRACK_LEN * frac, lane);
      boxes.push({ x: p.x, y: p.y, lane, active: true, timer: 0, phase: boxes.length * 0.7 });
    }
  }
  return boxes;
}
export function makeBoostPads() {
  const pads = [];
  for (const frac of [0.27, 0.55, 0.76]) {
    const p = pointAt(TRACK_LEN * frac, 0);
    pads.push({ x: p.x, y: p.y, angle: p.angle });
  }
  // one on the shortcut, the reward for finding it
  pads.push({ x: (SHORTCUT.ax + SHORTCUT.bx) / 2, y: (SHORTCUT.ay + SHORTCUT.by) / 2,
    angle: Math.atan2(SHORTCUT.by - SHORTCUT.ay, SHORTCUT.bx - SHORTCUT.ax) });
  return pads;
}
// Deterministic scenery placed clear of the road: palms, pines, rocks, tents, boats.
export function makeScenery() {
  let seed = 20261222;
  const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const items = [];
  for (let i = 0; i < 900 && items.length < 150; i++) {
    const x = -1150 + rand() * 2300, y = -1150 + rand() * 2150;
    let clear = true;
    for (let j = 0; j < SAMPLES; j += 12) {
      const p = CENTER[j];
      if (Math.hypot(x - p.x, y - p.y) < ROAD_HALF + 95) { clear = false; break; }
    }
    if (!clear) continue;
    if (distToSegment(x, y, SHORTCUT.ax, SHORTCUT.ay, SHORTCUT.bx, SHORTCUT.by) < 120) continue;
    const r = rand();
    items.push({ x, y, kind: r < 0.45 ? 'palm' : r < 0.72 ? 'pine' : r < 0.88 ? 'rock' : 'flowers',
      s: 0.75 + rand() * 0.8, rot: rand() * Math.PI * 2 });
  }
  const boats = [];
  for (let i = 0; i < 9; i++) boats.push({ x: -1250 + rand() * 2500, y: (rand() < 0.5 ? -1250 : 980) + rand() * 260,
    rot: rand() * Math.PI * 2, hue: ['#ff6b6b', '#ffd93d', '#6be3ff', '#f2f2f2'][i % 4] });
  return { items, boats };
}
export const BOUNDS = { minX: -1080, maxX: 1080, minY: -1080, maxY: 950 };
