// Penalty Shootout. One player flicks the ball, the other slides the gloves.
// Five kicks each, then sudden death.
import { INK, WHITE, RED, YELLOW, GREEN, PLAYERS, halftone, disc, box, text, burst, face } from '../js/comic.js';
import { onTwoFingers } from '../js/touch.js';

const W = 360, BALL = 14, GLOVES = 78, POST_L = 42, POST_R = W - 42, KICKS = 5;
const STEP = 1 / 240, KEEPER = 330; // fastest the gloves slide

export default function create({ canvas, tone, cheer, signal, first, finish }) {
  let H = 640, scale = 1, carry = 0, over = false;
  let kicker = first, phase = 'aim', clock = 0, word = '';
  let swipe = null, want = W / 2, gloves = W / 2;
  const kicks = [[], []]; // true for each goal
  const ball = { x: 0, y: 0, vx: 0, vy: 0 };

  // Everything is worked out as if the kicker were at the bottom.
  const seen = (p, x, y) => (kicker === 0 ? [x / scale, y / scale] : [W - x / scale, H - y / scale]);
  const line = () => 66; // the goal line
  function setUp() {
    phase = 'aim';
    clock = 0;
    swipe = null;
    want = gloves = W / 2;
    Object.assign(ball, { x: W / 2, y: H * 0.7, vx: 0, vy: 0 });
  }

  onTwoFingers(canvas, signal, {
    move(p, px, py) {
      const [x, y] = seen(p, px, py);
      if (p !== kicker) want = Math.max(POST_L, Math.min(POST_R, x));
      else if (phase === 'aim' && clock > 0.35) {
        swipe ??= { x, y };
        const dx = x - swipe.x, dy = y - swipe.y;
        if (dy > 0) swipe = { x, y }; // still winding up
        if (dy < -55) kick(Math.atan2(dx, -dy));
      }
    },
    lift(p) { if (p === kicker) swipe = null; },
  });

  function kick(angle) {
    const a = Math.max(-0.55, Math.min(0.55, angle)), speed = 860 + Math.random() * 160;
    ball.vx = Math.sin(a) * speed;
    ball.vy = -Math.cos(a) * speed;
    phase = 'fly';
    tone(180, 90, 0.12, 0.35);
  }

  function result(goal, says) {
    phase = 'done';
    clock = 0;
    word = says;
    kicks[kicker].push(goal);
    if (goal) cheer();
    else tone(300, 110, 0.25, 0.25);
    const [a, b] = kicks.map((k) => k.filter(Boolean).length), [na, nb] = kicks.map((k) => k.length);
    const left = (n) => Math.max(0, Math.max(KICKS, na, nb) - n);
    if (a > b + left(nb) || b > a + left(na)) {
      over = true;
      finish({ winner: a > b ? 0 : 1, score: [a, b], hold: 1600 });
    }
  }

  function step() {
    clock += STEP;
    if (phase === 'done') {
      ball.y = Math.max(ball.y + ball.vy * STEP * 0.3, 26);
      if (clock > 1.5) {
        kicker = 1 - kicker;
        setUp();
      }
      return;
    }
    gloves += Math.max(-KEEPER * STEP, Math.min(KEEPER * STEP, want - gloves));
    if (phase !== 'fly') return;
    ball.x += ball.vx * STEP;
    ball.y += ball.vy * STEP;
    if (Math.abs(ball.y - (line() + 16)) < 9 && Math.abs(ball.x - gloves) < GLOVES / 2 + BALL * 0.6) {
      ball.vy *= -0.4;
      result(false, 'SAVED!');
    } else if (ball.y < line() - 6) {
      const inside = ball.x > POST_L + 4 && ball.x < POST_R - 4;
      result(inside, inside ? 'GOAL!' : 'WIDE!');
    }
  }

  return {
    resize(w, h) {
      scale = w / W;
      H = h / scale;
      setUp();
    },
    update(dt) {
      carry += dt;
      while (carry >= STEP) {
        carry -= STEP;
        if (!over) step();
      }
    },
    draw(g) {
      g.save();
      g.scale(scale, scale);
      halftone(g, W, H, GREEN);
      g.save();
      face(g, W, H, kicker);
      g.strokeStyle = WHITE;
      g.lineWidth = 5;
      g.strokeRect(14, line(), W - 28, H * 0.4);
      g.beginPath();
      g.arc(W / 2, H * 0.7, 5, 0, Math.PI * 2);
      g.stroke();
      box(g, POST_L, 12, POST_R - POST_L, line() - 12, 'rgb(255 255 255 / .5)', { line: 0 });
      g.strokeStyle = 'rgb(17 17 17 / .3)';
      g.lineWidth = 1.5;
      g.beginPath();
      for (let x = POST_L; x <= POST_R; x += 23) { g.moveTo(x, 12); g.lineTo(x, line()); }
      for (let y = 12; y <= line(); y += 18) { g.moveTo(POST_L, y); g.lineTo(POST_R, y); }
      g.stroke();
      for (const x of [POST_L - 5, POST_R - 5]) box(g, x, 8, 10, line() - 2, WHITE, { line: 3 });
      const keeper = PLAYERS[1 - kicker];
      box(g, gloves - 16, line() + 2, 32, 26, keeper, { shadow: 3 });
      for (const s of [-1, 1]) disc(g, gloves + s * (GLOVES / 2 - 11), line() + 16, 13, keeper, { shadow: 3 });
      disc(g, ball.x, ball.y, BALL, WHITE, { shadow: 3 });
      g.beginPath();
      g.arc(ball.x, ball.y, 5, 0, Math.PI * 2);
      g.fillStyle = INK;
      g.fill();
      if (phase === 'aim') {
        text(g, 'Flick to shoot', W / 2, H - 82, 32, { fill: WHITE, outline: 8 });
        text(g, 'Slide to save', W / 2, H * 0.36, 28, { fill: WHITE, outline: 8, turn: Math.PI });
      }
      if (phase === 'done') {
        burst(g, W / 2, H * 0.55, 105, word, { fill: word === 'GOAL!' ? RED : YELLOW });
      }
      g.restore();
      for (const p of [0, 1]) {
        g.save();
        face(g, W, H, p);
        const shown = Math.max(KICKS, kicks[0].length, kicks[1].length), from = Math.max(0, shown - 8);
        for (let n = from; n < shown; n++) {
          const k = kicks[p][n], x = W - 24 - (shown - 1 - n) * 27, y = H - (p === kicker ? 26 : 124);
          disc(g, x, y, 11, k === undefined ? 'rgb(255 255 255 / .6)' : k ? PLAYERS[p] : '#777', { line: 3 });
          if (k === false) text(g, 'X', x, y + 1, 15, { fill: WHITE });
        }
        g.restore();
      }
      g.restore();
    },
  };
}
