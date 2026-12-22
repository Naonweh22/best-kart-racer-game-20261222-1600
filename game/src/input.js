// Keyboard + mouse: WASD/arrows drive, Shift drifts, Space or click fires the
// item, holding the mouse on a screen half steers, P pauses, M mutes, R resets.
export const keys = new Set();
export const mouse = { x: 0, y: 0, down: false, clicked: false };
export function bindInput(canvas, view, onKey) {
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) onKey(e.code);
    keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => { keys.clear(); mouse.down = false; });
  const toView = (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) / r.width * view.w;
    mouse.y = (e.clientY - r.top) / r.height * view.h;
  };
  canvas.addEventListener('mousemove', toView);
  canvas.addEventListener('mousedown', (e) => { toView(e); mouse.down = true; mouse.clicked = true; });
  window.addEventListener('mouseup', () => { mouse.down = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}
export function playerInput(view) {
  let steer = 0, throttle = 0;
  if (keys.has('ArrowLeft') || keys.has('KeyA')) steer -= 1;
  if (keys.has('ArrowRight') || keys.has('KeyD')) steer += 1;
  if (keys.has('ArrowUp') || keys.has('KeyW')) throttle += 1;
  if (keys.has('ArrowDown') || keys.has('KeyS')) throttle -= 1;
  if (mouse.down && throttle === 0 && steer === 0) {
    // mouse driving: hold a half to steer, kart auto-accelerates
    throttle = 1;
    steer = mouse.x < view.w / 2 ? -0.85 : 0.85;
    if (Math.abs(mouse.x - view.w / 2) < 90) steer = 0;
  }
  const drift = keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('KeyK');
  return { throttle, steer, drift };
}
export function consumeClick() { const c = mouse.clicked; mouse.clicked = false; return c; }
