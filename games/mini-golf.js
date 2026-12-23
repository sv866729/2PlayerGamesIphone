// Mini Golf. Pull back anywhere and let go to putt. Players take turns until
// both balls are in; fewest strokes over six holes wins.
import { INK, WHITE, RED, BLUE, GREEN, SKY, ORANGE, PLAYERS, halftone, disc, box, text, burst, turnSigns } from '../js/comic.js';

const W = 300, H = 430; // course size in units
const BALL = 8, CUP = 12, MOST = 7; // most strokes counted on one hole
const STEP = 1 / 240, POWER = 640, FULL_PULL = 120; // px of pull for full power

// Walls, sand and water are [x, y, width, height]; bumpers are [x, y, radius].
// A gate is a wall that slides `swing` units to the right and back.
export const HOLES = [
  { tee: [150, 390], cup: [150, 60], walls: [[105, 215, 90, 22]] },
  { tee: [60, 390], cup: [60, 60], walls: [[0, 205, 195, 22]], sand: [[205, 60, 95, 70]] },
  { tee: [150, 395], cup: [150, 50], bumpers: [[150, 260, 24], [80, 175, 22], [220, 175, 22], [150, 110, 18]] },
  { tee: [150, 390], cup: [150, 55], water: [[65, 190, 170, 62]], sand: [[0, 60, 80, 60], [220, 60, 80, 60]] },
  { tee: [150, 390], cup: [150, 60], walls: [[0, 220, 85, 22], [215, 220, 85, 22]], gate: { rect: [85, 220, 58, 22], swing: 72 } },
  { tee: [45, 395], cup: [255, 45], walls: [[0, 305, 205, 20], [95, 205, 205, 20], [0, 105, 205, 20]], sand: [[225, 150, 75, 45]], bumpers: [[45, 165, 16]] },
];
const inside = ([x, y, w, h], b) => b.x > x && b.x < x + w && b.y > y && b.y < y + h;

export default function create({ canvas, tone, signal, first, finish }) {
  let w = 0, h = 0, scale = 1, left = 0, top = 0;
  let hole = 0, turn = first, clock = 0, carry = 0, over = false;
  let pull = null;    // { id, x, y, dx, dy }
  let rolling = false, wait = 0, splash = 0;
  const totals = [0, 0];
  let balls = [];
  const course = () => HOLES[hole];

  function setUp() {
    const [x, y] = course().tee;
    balls = [0, 1].map(() => ({ x, y, vx: 0, vy: 0, from: [x, y], strokes: 0, done: false }));
    turn = hole % 2 ? 1 - first : first;
    rolling = false;
  }
  setUp();

  const gateRect = () => {
    const { gate } = course();
    if (!gate) return null;
    const [x, y, gw, gh] = gate.rect;
    return [x + gate.swing * (0.5 - 0.5 * Math.cos(clock * 1.7)), y, gw, gh];
  };

  /* ---------- Input ---------- */
  canvas.addEventListener('pointerdown', (e) => {
    if (pull || rolling || wait || over) return;
    pull = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
  }, { signal });
  canvas.addEventListener('pointermove', (e) => {
    if (pull?.id !== e.pointerId) return;
    pull.dx = pull.x - e.clientX;
    pull.dy = pull.y - e.clientY;
  }, { signal });
  canvas.addEventListener('pointerup', (e) => {
    if (pull?.id !== e.pointerId) return;
    const { angle, power } = aim();
    pull = null;
    if (power < 0.06) return; // barely moved: treat it as a change of mind
    const b = balls[turn];
    b.from = [b.x, b.y];
    b.strokes++;
    b.vx = Math.cos(angle) * power * POWER;
    b.vy = Math.sin(angle) * power * POWER;
    rolling = true;
    tone(300 + power * 200, 200, 0.07, 0.15 + power * 0.15);
  }, { signal });
  canvas.addEventListener('pointercancel', (e) => { if (pull?.id === e.pointerId) pull = null; }, { signal });

  const aim = () => ({
    angle: Math.atan2(pull.dy, pull.dx),
    power: Math.min(Math.hypot(pull.dx, pull.dy) / FULL_PULL, 1),
  });

  /* ---------- Physics ---------- */
  function bounceOff(b, nx, ny, keep) {
    const into = b.vx * nx + b.vy * ny;
    if (into >= 0) return;
    b.vx -= (1 + keep) * into * nx;
    b.vy -= (1 + keep) * into * ny;
    if (into < -40) tone(260, 200, 0.05, Math.min(0.2, -into / 1500));
  }

  function hitRect(b, [x, y, rw, rh]) {
    const px = Math.max(x, Math.min(b.x, x + rw)), py = Math.max(y, Math.min(b.y, y + rh));
    let dx = b.x - px, dy = b.y - py, d = Math.hypot(dx, dy);
    if (d >= BALL) return;
    if (d < 0.001) { // a gate slid right over the ball: push it out the nearer way
      dx = 0;
      dy = b.y < y + rh / 2 ? -1 : 1;
      b.y = dy < 0 ? y - BALL : y + rh + BALL;
      d = 1;
    } else {
      b.x = px + (dx / d) * BALL;
      b.y = py + (dy / d) * BALL;
    }
    bounceOff(b, dx / d, dy / d, 0.72);
  }

  function roll(b) {
    const { walls = [], sand = [], water = [], bumpers = [], cup } = course();
    b.x += b.vx * STEP;
    b.y += b.vy * STEP;
    if (b.x < BALL) { b.x = BALL; bounceOff(b, 1, 0, 0.72); }
    if (b.x > W - BALL) { b.x = W - BALL; bounceOff(b, -1, 0, 0.72); }
    if (b.y < BALL) { b.y = BALL; bounceOff(b, 0, 1, 0.72); }
    if (b.y > H - BALL) { b.y = H - BALL; bounceOff(b, 0, -1, 0.72); }
    for (const rect of walls) hitRect(b, rect);
    if (course().gate) hitRect(b, gateRect());
    for (const [x, y, r] of bumpers) {
      const dx = b.x - x, dy = b.y - y, d = Math.hypot(dx, dy) || 1;
      if (d >= r + BALL) continue;
      b.x = x + (dx / d) * (r + BALL);
      b.y = y + (dy / d) * (r + BALL);
      bounceOff(b, dx / d, dy / d, 1.05);
    }
    const speed = Math.hypot(b.vx, b.vy);
    if (water.some((rect) => inside(rect, b))) { // back to where it was, plus a stroke
      [b.x, b.y] = b.from;
      b.vx = b.vy = 0;
      b.strokes++;
      splash = 1;
      tone(500, 120, 0.3, 0.2);
      return;
    }
    if (Math.hypot(b.x - cup[0], b.y - cup[1]) < CUP && speed < 330) {
      b.done = true;
      b.vx = b.vy = 0;
      tone(523, 1047, 0.2, 0.22);
      return;
    }
    const slow = (sand.some((rect) => inside(rect, b)) ? 620 : 95) + speed * 0.62;
    const keep = Math.max(0, speed - slow * STEP) / (speed || 1);
    b.vx *= keep;
    b.vy *= keep;
  }

  function endStroke() {
    rolling = false;
    const b = balls[turn];
    if (!b.done && b.strokes >= MOST) b.done = true;
    b.strokes = Math.min(b.strokes, MOST);
    if (balls.every((it) => it.done)) {
      balls.forEach((it, p) => { totals[p] += it.strokes; it.counted = true; });
      wait = 1.9;
      if (hole === HOLES.length - 1) {
        over = true;
        [523, 659, 784].forEach((f, i) => tone(f, f, 0.16, 0.2, 'triangle', i * 0.09));
        finish({ winner: totals[0] === totals[1] ? null : totals[0] < totals[1] ? 0 : 1, score: [...totals], hold: 1600 });
      }
      return;
    }
    if (!balls[1 - turn].done) turn = 1 - turn;
  }

  return {
    resize(width, height) {
      w = width;
      h = height;
      scale = Math.min((w - 28) / W, (h - 176) / H);
      left = (w - W * scale) / 2;
      top = (h - H * scale) / 2;
    },

    update(dt) {
      splash = Math.max(0, splash - dt);
      if (wait) {
        wait = Math.max(0, wait - dt);
        if (!wait && !over) {
          hole++;
          setUp();
        }
        return;
      }
      carry += dt;
      while (carry >= STEP) {
        carry -= STEP;
        clock += STEP;
        for (const b of balls) if (!b.done) roll(b);
        const b = balls[turn];
        if (rolling && (b.done || Math.hypot(b.vx, b.vy) < 2)) {
          endStroke();
          if (wait) return;
        }
      }
    },

    draw(g) {
      halftone(g, w, h, SKY);
      const { walls = [], sand = [], water = [], bumpers = [], cup } = course();
      g.save();
      g.translate(left, top);
      g.scale(scale, scale);
      box(g, -7, -7, W + 14, H + 14, ORANGE, { line: 4, shadow: 6 });
      box(g, -2, -2, W + 4, H + 4, GREEN, { line: 2 });
      for (const [list, color] of [[sand, '#ffe9a8'], [water, BLUE]]) {
        for (const [x, y, rw, rh] of list) {
          g.beginPath();
          g.roundRect(x, y, rw, rh, 16);
          g.fillStyle = color;
          g.fill();
          g.strokeStyle = INK;
          g.lineWidth = 3;
          g.stroke();
        }
      }
      disc(g, cup[0], cup[1], CUP, INK, { line: 0 });
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(cup[0], cup[1]);
      g.lineTo(cup[0], cup[1] - 38);
      g.stroke();
      g.fillStyle = RED;
      g.beginPath();
      g.moveTo(cup[0], cup[1] - 38);
      g.lineTo(cup[0] + 24, cup[1] - 30);
      g.lineTo(cup[0], cup[1] - 21);
      g.closePath();
      g.fill();
      g.stroke();
      for (const rect of walls) box(g, ...rect, ORANGE, { line: 3, shadow: 3 });
      if (course().gate) box(g, ...gateRect(), RED, { line: 3, shadow: 3 });
      for (const [x, y, r] of bumpers) {
        disc(g, x, y, r, '#ff9ec4', { shadow: 3 });
        disc(g, x, y, r * 0.5, WHITE, { line: 3 });
      }

      const b = balls[turn];
      if (pull && Math.hypot(pull.dx, pull.dy) > 6) {
        const { angle, power } = aim();
        for (let n = 1; n <= 9; n++) {
          const d = 10 + n * 15 * power;
          disc(g, b.x + Math.cos(angle) * d, b.y + Math.sin(angle) * d, 4.5 - n * 0.25, WHITE, { line: 1.5 });
        }
      } else if (!rolling && !wait) {
        disc(g, b.x, b.y, BALL + 5, 'rgb(255 255 255 / .8)', { line: 0 });
      }
      [1 - turn, turn].forEach((p) => { // whoever is playing goes on top
        if (!balls[p].done) disc(g, balls[p].x, balls[p].y, BALL, PLAYERS[p], { line: 2.5, shadow: 2 });
      });
      if (splash) burst(g, W / 2, H / 2, 90, 'SPLASH!', { fill: BLUE, turn: turn ? Math.PI : 0 });
      if (wait && !over) burst(g, W / 2, H / 2, 95, `HOLE ${hole + 2}`, { fill: RED });
      if (hole === 0 && !rolling && !pull && balls.every((it) => !it.strokes)) {
        g.save();
        g.translate(W / 2, H / 2);
        if (turn) g.rotate(Math.PI);
        text(g, 'Pull back, let go', 0, 95, 30, { fill: WHITE, outline: 8 });
        g.restore();
      }
      g.restore();

      const strokes = (p) => totals[p] + (balls[p].counted ? 0 : balls[p].strokes);
      const words = (p) => (over ? 'Strokes' : wait || balls[p].done ? 'In!' : p === turn ? 'Your shot' : 'Wait');
      turnSigns(g, w, h, top - 7, top + H * scale + 13, over || wait ? -1 : turn, [0, 1].map((p) => `${words(p)}  ${strokes(p)}`));
    },
  };
}
