// Touch helpers shared by the games. Listeners stop when `signal` aborts.
const place = (canvas, e) => {
  const box = canvas.getBoundingClientRect();
  return [e.clientX - box.left, e.clientY - box.top];
};

/** One finger per half of the screen: player 0 owns the bottom, 1 the top. */
export function onTwoFingers(canvas, signal, { move, lift = () => {} }) {
  const fingers = [null, null];
  canvas.addEventListener('pointerdown', (e) => {
    const [x, y] = place(canvas, e);
    const player = y > canvas.clientHeight / 2 ? 0 : 1;
    if (fingers[player] !== null) return;
    fingers[player] = e.pointerId;
    try { canvas.setPointerCapture(e.pointerId); } catch { /* finger already lifted */ }
    move(player, x, y);
  }, { signal });
  canvas.addEventListener('pointermove', (e) => {
    const player = fingers.indexOf(e.pointerId);
    if (player >= 0) move(player, ...place(canvas, e));
  }, { signal });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(type, (e) => {
      const player = fingers.indexOf(e.pointerId);
      if (player < 0) return;
      fingers[player] = null;
      lift(player);
    }, { signal });
  }
}

/** A quick press and release in one spot. */
export function onTap(canvas, signal, tap) {
  let start = null;
  canvas.addEventListener('pointerdown', (e) => { start = { id: e.pointerId, at: place(canvas, e) }; }, { signal });
  canvas.addEventListener('pointerup', (e) => {
    if (start?.id !== e.pointerId) return;
    const [x, y] = place(canvas, e);
    if (Math.hypot(x - start.at[0], y - start.at[1]) < 24) tap(...start.at);
    start = null;
  }, { signal });
}

const KEYS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
const SWIPE = 16; // px a finger moves before it counts

/** Swipes (and arrow keys) as [dx, dy]. With `repeat`, one long drag can turn many times. */
export function onSwipe(canvas, signal, swipe, { repeat = false } = {}) {
  let finger = null;
  canvas.addEventListener('pointerdown', (e) => {
    finger = { id: e.pointerId, x: e.clientX, y: e.clientY };
  }, { signal });
  canvas.addEventListener('pointermove', (e) => {
    if (finger?.id !== e.pointerId) return;
    const dx = e.clientX - finger.x, dy = e.clientY - finger.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE) return;
    finger = repeat ? { id: e.pointerId, x: e.clientX, y: e.clientY } : null;
    swipe(Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]);
  }, { signal });
  for (const type of ['pointerup', 'pointercancel']) {
    canvas.addEventListener(type, (e) => { if (finger?.id === e.pointerId) finger = null; }, { signal });
  }
  addEventListener('keydown', (e) => KEYS[e.key] && swipe(KEYS[e.key]), { signal });
}

/**
 * Pull back and let go, like a slingshot. Returns an object whose `aim` is
 * { angle, power 0-1 } while a finger is pulling, or null.
 */
export function onPull(canvas, signal, { ready, shoot, full = 120 }) {
  let finger = null;
  const state = { aim: null };
  const drop = () => { finger = state.aim = null; };
  canvas.addEventListener('pointerdown', (e) => {
    if (!finger && ready()) finger = { id: e.pointerId, x: e.clientX, y: e.clientY };
  }, { signal });
  canvas.addEventListener('pointermove', (e) => {
    if (finger?.id !== e.pointerId) return;
    const dx = finger.x - e.clientX, dy = finger.y - e.clientY, far = Math.hypot(dx, dy);
    state.aim = far < 10 ? null : { angle: Math.atan2(dy, dx), power: Math.min(far / full, 1) };
  }, { signal });
  canvas.addEventListener('pointerup', (e) => {
    if (finger?.id !== e.pointerId) return;
    const { aim } = state;
    drop();
    if (aim) shoot(aim);
  }, { signal });
  canvas.addEventListener('pointercancel', (e) => { if (finger?.id === e.pointerId) drop(); }, { signal });
  return state;
}
