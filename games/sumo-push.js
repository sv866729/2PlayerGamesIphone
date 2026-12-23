// Sumo Push. Drag to charge about and shove the other wrestler out of the ring,
// which shrinks as the round goes on. First to 3.
import { INK, WHITE, RED, BLUE, PLAYERS, halftone, disc, text, burst } from '../js/comic.js';
import { onTwoFingers } from '../js/touch.js';
import { slide, collide } from '../js/discs.js';

const WIN = 3, W = 360, R = 34, STEP = 1 / 240, FORCE = 1250, REACH = 55;

export default function create({ canvas, tone, cheer, signal, finish }) {
  let H = 640, scale = 1, carry = 0, clock = 0, phase = 'ready', winner = -1, ring = 0;
  const score = [0, 0], push = [null, null]; // push: { x, y, fx, fy } finger start, and lean -1 to 1
  const men = [0, 1].map(() => ({ x: 0, y: 0, vx: 0, vy: 0, r: R }));
  const full = () => Math.min(W / 2 - 14, H / 2 - 70);

  function setUp() {
    phase = 'ready';
    clock = 0;
    ring = full();
    men.forEach((m, p) => Object.assign(m, { x: W / 2, y: H / 2 + (p ? -1 : 1) * ring * 0.5, vx: 0, vy: 0 }));
  }

  onTwoFingers(canvas, signal, {
    move(p, x, y) {
      push[p] ??= { x, y, fx: 0, fy: 0 };
      const dx = (x - push[p].x) / REACH, dy = (y - push[p].y) / REACH, far = Math.max(1, Math.hypot(dx, dy));
      push[p].fx = dx / far;
      push[p].fy = dy / far;
    },
    lift(p) { push[p] = null; },
  });

  function step() {
    clock += STEP;
    if (phase === 'ready') {
      if (clock > 0.9) { phase = 'push'; clock = 0; tone(200, 330, 0.15, 0.25); }
      return;
    }
    if (phase === 'won') {
      if (clock > 1.5) setUp();
      return;
    }
    ring = full() * Math.max(0.45, 1 - Math.max(0, clock - 6) * 0.028);
    men.forEach((m, p) => {
      if (!push[p]) return;
      m.vx += push[p].fx * FORCE * STEP;
      m.vy += push[p].fy * FORCE * STEP;
    });
    slide(men, STEP, 30, 2.6);
    collide(men, 0.85, (a, b, hard) => { if (hard > 60) tone(150, 90, 0.09, Math.min(0.35, hard / 900)); });
    const out = men.map((m) => Math.hypot(m.x - W / 2, m.y - H / 2) - ring);
    if (Math.max(...out) < 0) return;
    winner = out[0] > out[1] ? 1 : 0;
    score[winner]++;
    phase = 'won';
    clock = 0;
    cheer();
    if (score[winner] === WIN) finish({ winner, score: [...score], hold: 1300 });
  }

  function wrestler(g, m, p) {
    g.save();
    g.translate(m.x, m.y);
    if (p) g.rotate(Math.PI);
    disc(g, 0, 0, R, PLAYERS[p], { line: 4.5, shadow: 4 });
    disc(g, 0, -R * 0.72, 10, INK, { line: 0 }); // topknot
    for (const s of [-1, 1]) {
      disc(g, s * 11, -4, 4, INK, { line: 0 });
      disc(g, s * R * 0.92, 8, 9, PLAYERS[p], { line: 3.5 });
    }
    g.strokeStyle = INK;
    g.lineWidth = 4;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-18, -14);
    g.lineTo(-6, -10);
    g.moveTo(18, -14);
    g.lineTo(6, -10);
    g.moveTo(-8, 13);
    g.lineTo(8, 13);
    g.stroke();
    g.restore();
  }

  return {
    resize(w, h) {
      scale = w / W;
      H = h / scale;
      setUp();
    },
    update(dt) {
      carry += dt;
      while (carry >= STEP && !score.includes(WIN)) {
        carry -= STEP;
        step();
      }
    },
    draw(g) {
      g.save();
      g.scale(scale, scale);
      halftone(g, W, H, BLUE);
      disc(g, W / 2, H / 2, full() + 5, 'rgb(17 17 17 / .15)', { line: 0 });
      disc(g, W / 2, H / 2, ring, '#ffe2b8', { line: 7 });
      disc(g, W / 2, H / 2, ring - 10, '#ffd598', { line: 0 });
      g.fillStyle = WHITE;
      for (const s of [-1, 1]) g.fillRect(W / 2 - 24, H / 2 + s * 14 - 3, 48, 6);
      men.forEach((m, p) => wrestler(g, m, p));
      score.forEach((n, p) => text(g, `${n}`, W - 34, H / 2 + (p ? -1 : 1) * (H / 2 - 40), 50, { fill: PLAYERS[p], outline: 9, turn: p ? Math.PI : 0 }));
      if (phase === 'ready') for (const p of [0, 1]) text(g, 'Get ready', W / 2, H / 2 + (p ? -1 : 1) * (H / 2 - 36), 32, { fill: WHITE, outline: 8, turn: p ? Math.PI : 0 });
      if (phase === 'won') burst(g, W / 2, H / 2 + (winner ? -1 : 1) * 150, 100, 'RING OUT!', { fill: RED, turn: winner ? Math.PI : 0 });
      g.restore();
    },
  };
}
