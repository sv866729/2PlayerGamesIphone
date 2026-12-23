// Bubble Shooter. Drag to aim, let go to fire. Three or more of a colour pop, and
// anything left hanging drops. Too many misses and the ceiling comes down.
import { INK, WHITE, RED, YELLOW, BLUE, GREEN, PURPLE, ORANGE, SKY, halftone, disc, text, burst } from '../js/comic.js';

// The court is always 360 units wide; its length follows the screen.
const W = 360, R = 18, COLS = 10, ROW = R * Math.sqrt(3);
const TOP = 6, SHOOTER = 58, LIMIT = 118; // from the bottom: the shooter, and the line to defend
const SPEED = 950, STEP = 1 / 240, MISSES = 5;
const COLORS = [RED, YELLOW, BLUE, GREEN, PURPLE, ORANGE];

export default function create({ canvas, tone, signal, setScore, finish }) {
  let H = 0, scale = 1, carry = 0;
  let rows = [], shift = 0; // shift: whether row 0 is one of the indented rows
  let score = 0, wave = 1, misses = 0, over = false, banner = 0;
  let aim = null;   // { id, x, y } in court units
  let shot = null;  // { x, y, vx, vy, color }
  let falling = []; // popped and dropped bubbles, for show
  let now = 0, next = 0;

  /* ---------- The honeycomb ---------- */
  const indent = (row) => (row + shift) % 2;
  const width = (row) => COLS - indent(row);
  const spot = (row, col) => [R + col * 2 * R + indent(row) * R, TOP + R + row * ROW];
  const around = (row, col) => {
    const side = indent(row) ? 1 : -1;
    return [[row, col - 1], [row, col + 1], [row - 1, col], [row - 1, col + side], [row + 1, col], [row + 1, col + side]]
      .filter(([r, c]) => r >= 0 && c >= 0 && c < width(r));
  };
  const at = (row, col) => rows[row]?.[col] ?? -1;
  const palette = () => Math.min(4 + Math.floor(wave / 2), COLORS.length);
  const pick = () => {
    const left = [...new Set(rows.flat())].filter((c) => c >= 0);
    return left.length ? left[Math.floor(Math.random() * left.length)] : 0;
  };

  function newRow(row) {
    const line = Array(width(row)).fill(0).map(() => Math.floor(Math.random() * palette()));
    // Runs of a colour make for better shots than pure noise.
    return line.map((c, i) => (i && Math.random() < 0.4 ? line[i - 1] : c));
  }

  function build() {
    shift = 0;
    rows = [];
    for (let r = 0; r < Math.min(4 + wave, 7); r++) rows.push(newRow(r));
    misses = 0;
    now = pick();
    next = pick();
  }
  build();

  /** All bubbles joined to (row, col) for which `joins` holds. */
  function group(starts, joins) {
    const seen = new Set(starts.map(String)), list = [...starts];
    for (let i = 0; i < list.length; i++) {
      for (const n of around(...list[i])) {
        if (seen.has(String(n)) || at(...n) < 0 || !joins(at(...n))) continue;
        seen.add(String(n));
        list.push(n);
      }
    }
    return list;
  }

  function remove(list, popped) {
    for (const [r, c] of list) {
      const [x, y] = spot(r, c);
      falling.push({ x, y, vx: (Math.random() - 0.5) * 160, vy: popped ? -120 - Math.random() * 120 : 0, color: rows[r][c], age: 0 });
      rows[r][c] = -1;
    }
  }

  function settle() {
    // Land in the closest empty space.
    let best = null, near = Infinity;
    for (let r = 0; r <= rows.length; r++) {
      for (let c = 0; c < width(r); c++) {
        if (at(r, c) >= 0) continue;
        const [x, y] = spot(r, c), d = Math.hypot(x - shot.x, y - shot.y);
        if (d < near) [best, near] = [[r, c], d];
      }
    }
    const [row, col] = best;
    if (!rows[row]) rows[row] = Array(width(row)).fill(-1);
    const { color } = shot;
    rows[row][col] = color;
    shot = null;

    const same = group([[row, col]], (c) => c === color);
    if (same.length >= 3) {
      remove(same, true);
      const held = group((rows[0] ?? []).flatMap((c, i) => (c >= 0 ? [[0, i]] : [])), () => true);
      const safe = new Set(held.map(String));
      const loose = rows.flatMap((line, r) => line.flatMap((c, i) => (c >= 0 && !safe.has(`${r},${i}`) ? [[r, i]] : [])));
      remove(loose, false);
      score += same.length * 10 + loose.length * 20;
      setScore(score);
      tone(480, 480 + Math.min(same.length + loose.length, 15) * 45, 0.14, 0.22);
      misses = 0;
    } else {
      tone(240, 210, 0.05, 0.16);
      if (++misses === MISSES) {
        misses = 0;
        shift = 1 - shift;
        rows.unshift(newRow(0));
        tone(150, 110, 0.2, 0.25);
      }
    }
    while (rows.length && rows.at(-1).every((c) => c < 0)) rows.pop();

    if (!rows.length) {
      score += 200;
      setScore(score);
      wave++;
      banner = 1.4;
      [523, 659, 784].forEach((f, i) => tone(f, f, 0.16, 0.2, 'triangle', i * 0.09));
      build();
    } else if (spot(rows.length - 1, 0)[1] + R > H - LIMIT) {
      over = true;
      tone(300, 70, 0.4, 0.25, 'sawtooth');
      finish({ score, hold: 1100 });
    } else if (!rows.flat().includes(now)) {
      now = pick(); // that colour is gone, so don't hand out a wasted shot
    }
  }

  /* ---------- Input ---------- */
  const place = (e) => {
    const area = canvas.getBoundingClientRect();
    return { id: e.pointerId, x: (e.clientX - area.left) / scale, y: (e.clientY - area.top) / scale };
  };
  canvas.addEventListener('pointerdown', (e) => { if (!aim && !over) aim = place(e); }, { signal });
  canvas.addEventListener('pointermove', (e) => { if (aim?.id === e.pointerId) aim = place(e); }, { signal });
  canvas.addEventListener('pointerup', (e) => {
    if (aim?.id !== e.pointerId) return;
    const angle = aimAngle();
    aim = null;
    if (shot || over) return;
    if (angle === null) { // let go down by the shooter: swap the two bubbles
      [now, next] = [next, now];
      tone(360, 460, 0.06, 0.14);
      return;
    }
    shot = { x: W / 2, y: H - SHOOTER, vx: Math.sin(angle) * SPEED, vy: -Math.cos(angle) * SPEED, color: now };
    now = next;
    next = pick();
    tone(340, 520, 0.06, 0.16);
  }, { signal });
  canvas.addEventListener('pointercancel', (e) => { if (aim?.id === e.pointerId) aim = null; }, { signal });

  /** Angle from straight up, or null when the finger is down by the shooter. */
  function aimAngle() {
    const up = H - SHOOTER - aim.y;
    if (up < 24) return null;
    return Math.max(-1.35, Math.min(1.35, Math.atan2(aim.x - W / 2, up)));
  }

  /** Move something in flight one step. True once it has hit bubbles or the ceiling. */
  function fly(it, step) {
    it.x += it.vx * step;
    it.y += it.vy * step;
    if (it.x < R) { it.x = 2 * R - it.x; it.vx *= -1; }
    if (it.x > W - R) { it.x = 2 * (W - R) - it.x; it.vx *= -1; }
    if (it.y < TOP + R) return true;
    const near = Math.round((it.y - TOP - R) / ROW);
    for (let r = Math.max(0, near - 1); r <= near + 1; r++) {
      for (let c = 0; c < (rows[r]?.length ?? 0); c++) {
        if (rows[r][c] < 0) continue;
        const [x, y] = spot(r, c);
        if (Math.hypot(x - it.x, y - it.y) < R * 1.72) return true;
      }
    }
    return false;
  }

  function bubble(g, x, y, color, r = R) {
    disc(g, x, y, r - 0.5, COLORS[color], { line: 3 });
    g.fillStyle = 'rgb(255 255 255 / .75)';
    g.beginPath();
    g.arc(x - r * 0.32, y - r * 0.34, r * 0.2, 0, Math.PI * 2);
    g.fill();
  }

  return {
    resize(w, h) {
      scale = w / W;
      H = h / scale;
    },

    update(dt) {
      banner = Math.max(0, banner - dt);
      for (const f of falling) {
        f.age += dt;
        f.vy += 1100 * dt;
        f.x += f.vx * dt;
        f.y += f.vy * dt;
      }
      falling = falling.filter((f) => f.y < H + R);
      carry += dt;
      while (carry >= STEP) {
        carry -= STEP;
        if (shot && fly(shot, STEP)) settle();
      }
    },

    draw(g) {
      g.save();
      g.scale(scale, scale);
      halftone(g, W, H, SKY);
      g.strokeStyle = INK;
      g.lineWidth = 4;
      g.setLineDash([12, 10]);
      g.beginPath();
      g.moveTo(0, H - LIMIT + 4);
      g.lineTo(W, H - LIMIT + 4);
      g.stroke();
      g.setLineDash([]);

      const angle = aim && !shot && !over ? aimAngle() : null;
      if (angle !== null) {
        const ghost = { x: W / 2, y: H - SHOOTER, vx: Math.sin(angle), vy: -Math.cos(angle) };
        for (let n = 1; n < 700; n++) {
          if (fly(ghost, 3)) break;
          if (n % 7 === 0) disc(g, ghost.x, ghost.y, 4, WHITE, { line: 1.5 });
        }
      }
      rows.forEach((line, r) => line.forEach((c, i) => c >= 0 && bubble(g, ...spot(r, i), c)));
      for (const f of falling) bubble(g, f.x, f.y, f.color);
      if (shot) bubble(g, shot.x, shot.y, shot.color);
      bubble(g, W / 2, H - SHOOTER, now, R + 3);
      bubble(g, W / 2 + 62, H - SHOOTER + 14, next, R - 4);
      text(g, 'Swap', W / 2 + 112, H - SHOOTER + 15, 20);
      for (let n = 0; n < MISSES; n++) disc(g, 22 + n * 20, H - SHOOTER + 15, 7, n < MISSES - misses ? WHITE : 'rgb(17 17 17 / .15)', { line: 2.5 });
      text(g, 'Misses left', 62, H - SHOOTER + 38, 17);

      if (banner) burst(g, W / 2, H * 0.6, 95, `WAVE ${wave}`);
      else if (!score && !shot && !aim) text(g, 'Drag to aim, let go to fire', W / 2, H - LIMIT - 42, 27, { fill: WHITE, outline: 8 });
      if (over) burst(g, W / 2, H * 0.6, 95, 'SQUISH!', { fill: RED });
      g.restore();
    },
  };
}
