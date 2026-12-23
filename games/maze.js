// Maze. Drag to lead the ball to the flag. Three mazes, each bigger than the last.
import { INK, WHITE, RED, YELLOW, GREEN, halftone, disc, box, text, burst } from '../js/comic.js';
import { stopwatch } from '../js/clock.js';

const SIZES = [[8, 11], [11, 15], [14, 19]];
const WAYS = [[0, -1], [1, 0], [0, 1], [-1, 0]];

/** open[i] lists the squares you can step to from square i. Every square joins up. */
export function newMaze(cols, rows) {
  const open = Array.from({ length: cols * rows }, () => []), trail = [0], seen = new Set([0]);
  while (trail.length) {
    const at = trail.at(-1), x = at % cols, y = Math.floor(at / cols);
    const next = WAYS.flatMap(([dx, dy]) => {
      const cx = x + dx, cy = y + dy, i = cy * cols + cx;
      return cx < 0 || cy < 0 || cx >= cols || cy >= rows || seen.has(i) ? [] : [i];
    });
    if (!next.length) {
      trail.pop();
      continue;
    }
    const to = next[Math.floor(Math.random() * next.length)];
    open[at].push(to);
    open[to].push(at);
    seen.add(to);
    trail.push(to);
  }
  return open;
}

export default function create({ canvas, tone, cheer, signal, setScore, finish }) {
  let w = 0, h = 0, cell = 0, left = 0, top = 0, level = 0, over = false, wait = 0;
  let cols, rows, open, at, path; // path: squares walked, with backtracking rubbed out
  const clock = stopwatch(setScore);
  let finger = null, want = null;

  function build() {
    [cols, rows] = SIZES[level];
    open = newMaze(cols, rows);
    at = 0;
    path = [0];
    layout();
  }
  function layout() {
    cell = Math.min((w - 24) / cols, (h - 80) / rows);
    left = (w - cell * cols) / 2;
    top = (h - 44 - cell * rows) / 2 + 6;
  }
  build();

  const follow = (e) => {
    const area = canvas.getBoundingClientRect();
    want = [(e.clientX - area.left - left) / cell, (e.clientY - area.top - top) / cell];
    walk();
  };
  /** Step toward the finger for as long as the way is open. */
  function walk() {
    for (let n = 0; n < 40 && want && !wait && !over; n++) {
      const dx = want[0] - (at % cols) - 0.5, dy = want[1] - Math.floor(at / cols) - 0.5;
      const across = [Math.sign(dx), 0, Math.abs(dx)], down = [0, Math.sign(dy), Math.abs(dy)];
      const tries = (across[2] > down[2] ? [across, down] : [down, across]).filter((t) => t[2] > 0.5);
      const step = tries.map(([sx, sy]) => at + sy * cols + sx).find((to) => open[at].includes(to));
      if (step === undefined) return;
      at = step;
      if (path.at(-2) === at) path.pop();
      else path.push(at);
      if (at < cols * rows - 1) continue;
      want = finger = null;
      if (level === SIZES.length - 1) {
        over = true;
        cheer();
        finish({ score: clock.seconds, title: 'You made it!', hold: 900 });
      } else {
        wait = 1;
        tone(523, 1047, 0.25, 0.22);
      }
    }
  }
  canvas.addEventListener('pointerdown', (e) => { if (finger === null) { finger = e.pointerId; follow(e); } }, { signal });
  canvas.addEventListener('pointermove', (e) => { if (finger === e.pointerId) follow(e); }, { signal });
  for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, (e) => { if (finger === e.pointerId) finger = want = null; }, { signal });

  return {
    resize(width, height) {
      [w, h] = [width, height];
      layout();
    },
    update(dt) {
      if (over) return;
      if (wait) {
        wait = Math.max(0, wait - dt);
        if (!wait) {
          level++;
          build();
        }
      } else clock.tick(dt);
    },
    draw(g) {
      halftone(g, w, h, GREEN);
      const mid = (i) => [left + ((i % cols) + 0.5) * cell, top + (Math.floor(i / cols) + 0.5) * cell];
      box(g, left - 3, top - 3, cell * cols + 6, cell * rows + 6, WHITE, { line: 4, shadow: 5 });
      g.strokeStyle = '#ffb3bf';
      g.lineWidth = cell * 0.34;
      g.lineCap = g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(...mid(path[0]));
      for (const i of path) g.lineTo(...mid(i));
      g.stroke();
      g.strokeStyle = INK;
      g.lineWidth = Math.max(2.5, cell * 0.11);
      g.beginPath();
      open.forEach((ways, i) => {
        const x = left + (i % cols) * cell, y = top + Math.floor(i / cols) * cell;
        if ((i + 1) % cols && !ways.includes(i + 1)) { g.moveTo(x + cell, y); g.lineTo(x + cell, y + cell); }
        if (i + cols < cols * rows && !ways.includes(i + cols)) { g.moveTo(x, y + cell); g.lineTo(x + cell, y + cell); }
      });
      g.stroke();
      const [fx, fy] = mid(cols * rows - 1), s = cell * 0.36;
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(fx - s * 0.6, fy + s);
      g.lineTo(fx - s * 0.6, fy - s);
      g.lineTo(fx + s, fy - s * 0.45);
      g.lineTo(fx - s * 0.6, fy + s * 0.1);
      g.fillStyle = YELLOW;
      g.fill();
      g.stroke();
      disc(g, ...mid(at), cell * 0.33, RED, { line: 2.5 });
      text(g, `Maze ${level + 1} of ${SIZES.length}`, w / 2, top + cell * rows + 30, 26, { fill: WHITE, outline: 7 });
      if (wait) burst(g, w / 2, h / 2, 105, 'NEXT!', { fill: RED });
    },
  };
}
