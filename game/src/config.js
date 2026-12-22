// Aurora Kart Cup tuning: racers, items, race rules. One place for every number.
export const VIEW = { w: 1280, h: 800 };
export const RACE = { laps: 5, racers: 8, countdown: 3.2 };
export const KART = {
  radius: 21, maxSpeed: 430, boostSpeed: 610, reverseSpeed: 150,
  accel: 330, brake: 520, drag: 0.55, offroadDrag: 2.4,
  steerRate: 2.55, driftSteerRate: 3.5, grip: 7.5, driftGrip: 2.1,
  driftChargeTime: 0.85, miniTurboTime: 0.9, spinTime: 1.15,
};
export const RACERS = [
  { name: 'YOU · Nova', body: '#ffcf3f', trim: '#e33e5a', helmet: '#fff3d6', skill: 1.0 },
  { name: 'Pippa', body: '#ff5d8f', trim: '#7c2d5e', helmet: '#ffe3ef', skill: 0.965 },
  { name: 'Bruno', body: '#4da3ff', trim: '#173f7a', helmet: '#dff1ff', skill: 0.955 },
  { name: 'Sable', body: '#9b6bff', trim: '#3b2370', helmet: '#eadfff', skill: 0.975 },
  { name: 'Mango', body: '#ff8a3d', trim: '#8a3b12', helmet: '#fff0dd', skill: 0.945 },
  { name: 'Fern', body: '#43d17c', trim: '#14532d', helmet: '#e2ffe9', skill: 0.96 },
  { name: 'Cobalt', body: '#2fd4c4', trim: '#0b4f57', helmet: '#dcfffa', skill: 0.95 },
  { name: 'Rocco', body: '#f2f2f2', trim: '#c62828', helmet: '#ffe1e1', skill: 0.985 },
];
export const ITEMS = {
  boost:  { label: 'Starfruit Boost', icon: '★', color: '#ffd93d' },
  comet:  { label: 'Comet Chaser',    icon: '☄', color: '#ff7a59' },
  shield: { label: 'Bubble Shield',   icon: '◍', color: '#6be3ff' },
  slick:  { label: 'Ink Slick',       icon: '●', color: '#b388ff' },
  storm:  { label: 'Storm Bell',      icon: '⚡', color: '#ffe95e' },
};
// Comeback weighting: trailing racers draw stronger items, the leader mostly defence.
export function rollItem(place, total, rand) {
  const t = total <= 1 ? 0 : (place - 1) / (total - 1); // 0 leader .. 1 last
  const table = [
    ['boost', 26 + 30 * t], ['comet', 10 + 26 * t], ['shield', 30 - 14 * t],
    ['slick', 26 - 8 * t], ['storm', 2 + 16 * t * t],
  ];
  let sum = 0; for (const [, w] of table) sum += w;
  let r = rand() * sum;
  for (const [id, w] of table) { r -= w; if (r <= 0) return id; }
  return 'boost';
}
export const ORDINAL = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];
export function fmtTime(sec) {
  if (!isFinite(sec)) return '--:--.-';
  const m = Math.floor(sec / 60), s = sec - m * 60;
  return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1);
}
