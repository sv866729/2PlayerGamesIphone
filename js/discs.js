// Sliding discs that knock each other about: pool balls, pucks, pins, wrestlers.
// Each is { x, y, vx, vy, r, mass? }.

/** Move everything one small step, slowing by `drag` (constant) and `fade` (with speed). */
export function slide(discs, step, drag, fade) {
  for (const d of discs) {
    d.x += d.vx * step;
    d.y += d.vy * step;
    const speed = Math.hypot(d.vx, d.vy);
    if (!speed) continue;
    const keep = Math.max(0, speed - (drag + speed * fade) * step) / speed;
    d.vx *= keep;
    d.vy *= keep;
  }
}

/** Bounce overlapping discs apart. `bounce` is 0 (dead) to 1 (lively). */
export function collide(discs, bounce, hit = () => {}) {
  for (let i = 0; i < discs.length; i++) {
    for (let j = i + 1; j < discs.length; j++) {
      const a = discs[i], b = discs[j];
      let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d >= a.r + b.r) continue;
      if (!d) [dx, d] = [1, 1];
      const nx = dx / d, ny = dy / d, ma = a.mass ?? 1, mb = b.mass ?? 1;
      const over = a.r + b.r - d, share = mb / (ma + mb);
      a.x -= nx * over * share;
      a.y -= ny * over * share;
      b.x += nx * over * (1 - share);
      b.y += ny * over * (1 - share);
      const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (closing <= 0) continue;
      const push = (1 + bounce) * closing;
      a.vx -= push * share * nx;
      a.vy -= push * share * ny;
      b.vx += push * (1 - share) * nx;
      b.vy += push * (1 - share) * ny;
      hit(a, b, closing);
    }
  }
}

export const still = (discs) => discs.every((d) => Math.hypot(d.vx, d.vy) < 2);
