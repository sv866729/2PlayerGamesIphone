// Table Soccer. Slide a finger in your half: all your players move together and
// kick any ball that reaches them. First to 5.
import { INK, WHITE, RED, GREEN, PLAYERS, halftone, disc, box, text, burst } from '../js/comic.js';
import { onTwoFingers } from '../js/touch.js';

// The pitch is always 360 units wide; its length follows the screen.
const W = 360, BALL = 11, MAN = 36, DEEP = 18;
const GOAL_L = 112, GOAL_R = 248, WIN = 5;
const STEP = 1 / 240, KICK = 330, FASTEST = 760, SPEED_UP = 1.05;
// Rods as fractions of the pitch from their own goal, with how far each can slide.
const RODS = [
  { from: 0.07, men: [0], slide: 74 },
  { from: 0.22, men: [-64, 64], slide: 92 },
  { from: 0.6, men: [-105, 0, 105], slide: 54 },
];
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export default function create({ canvas, tone, signal, first, finish }) {
  let H = 0, scale = 1, time = 0, carry = 0, serveAt = 1.2, scorer = -1, target = first, kicks = 0;
  const score = [0, 0], want = [0, 0], slid = [0, 0], swing = [0, 0]; // slid: -1 (left) to 1 (right)
  const ball = { x: W / 2, y: 0, vx: 0, vy: 0, live: false };
  const rodY = (player, rod) => (player === 0 ? H * (1 - rod.from) : H * rod.from);

  onTwoFingers(canvas, signal, {
    move(player, x) { want[player] = clamp((x / scale - W / 2) / (W / 2 - 60), -1, 1); },
  });

  function launch(angle, up) {
    const speed = Math.min(KICK * SPEED_UP ** kicks, FASTEST);
    ball.vx = Math.sin(angle) * speed;
    ball.vy = Math.cos(angle) * speed * (up ? -1 : 1);
  }

  function goal(by) {
    score[by]++;
    scorer = by;
    target = 1 - by;
    ball.live = false;
    serveAt = time + 1.3;
    [523, 659, 784].forEach((f, i) => tone(f, f, 0.16, 0.2, 'triangle', i * 0.09));
    if (score[by] === WIN) finish({ winner: by, score: [...score], hold: 1000 });
  }

  function step() {
    time += STEP;
    for (const p of [0, 1]) {
      const before = slid[p];
      slid[p] += clamp(want[p] - slid[p], -9 * STEP, 9 * STEP);
      swing[p] += ((slid[p] - before) / STEP - swing[p]) * 0.05;
    }
    if (!ball.live) {
      if (time < serveAt) return;
      Object.assign(ball, { x: W / 2, y: H / 2, live: true });
      scorer = -1;
      kicks = 0;
      launch((Math.random() < 0.5 ? -1 : 1) * (0.3 + Math.random() * 0.5), target === 1);
      return;
    }
    ball.x += ball.vx * STEP;
    ball.y += ball.vy * STEP;
    if ((ball.x < BALL && ball.vx < 0) || (ball.x > W - BALL && ball.vx > 0)) {
      ball.vx *= -1;
      tone(260, 200, 0.05, 0.12);
    }
    const inMouth = ball.x > GOAL_L + BALL * 0.4 && ball.x < GOAL_R - BALL * 0.4;
    if (!inMouth && ((ball.y < BALL && ball.vy < 0) || (ball.y > H - BALL && ball.vy > 0))) {
      ball.vy *= -1;
      tone(260, 200, 0.05, 0.12);
    }
    if (ball.y < -BALL) return goal(0);
    if (ball.y > H + BALL) return goal(1);

    for (const p of [0, 1]) {
      const home = p === 0 ? 1 : -1; // the direction of this player's own goal
      if (ball.vy * home <= 0) continue; // players lift their feet for their own shots
      for (const rod of RODS) {
        if (Math.abs(ball.y - rodY(p, rod)) > BALL + DEEP / 2) continue;
        for (const man of rod.men) {
          const off = ball.x - (W / 2 + man + slid[p] * rod.slide);
          if (Math.abs(off) > MAN / 2 + BALL * 0.7) continue;
          kicks++;
          launch(clamp((off / (MAN / 2)) * 0.6 + swing[p] * 0.09, -1, 1), p === 0);
          tone(480, 330, 0.06, 0.22);
          return;
        }
      }
    }
  }

  return {
    resize(w, h) {
      const old = H;
      scale = w / W;
      H = h / scale;
      ball.y = old ? ball.y * (H / old) : H / 2;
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
      halftone(g, W, H, GREEN);
      g.strokeStyle = WHITE;
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(0, H / 2);
      g.lineTo(W, H / 2);
      g.moveTo(W / 2 + 48, H / 2);
      g.arc(W / 2, H / 2, 48, 0, Math.PI * 2);
      g.rect(80, -10, 200, 90);
      g.rect(80, H - 80, 200, 90);
      g.stroke();
      g.fillStyle = INK;
      g.fillRect(GOAL_L, 0, GOAL_R - GOAL_L, 10);
      g.fillRect(GOAL_L, H - 10, GOAL_R - GOAL_L, 10);

      score.forEach((n, i) => text(g, String(n), W - 30, H / 2 + (i ? -30 : 30), 46, {
        fill: PLAYERS[i], outline: 9, turn: i ? Math.PI : 0,
      }));
      for (const p of [0, 1]) {
        for (const rod of RODS) {
          const y = rodY(p, rod);
          g.fillStyle = INK;
          g.fillRect(0, y - 4.5, W, 9);
          g.fillStyle = '#d9dde0';
          g.fillRect(0, y - 2, W, 4);
          for (const man of rod.men) {
            const x = W / 2 + man + slid[p] * rod.slide;
            box(g, x - MAN / 2, y - DEEP / 2, MAN, DEEP, PLAYERS[p], { shadow: 3 });
            disc(g, x, y, 11, PLAYERS[p]);
          }
        }
      }
      if (scorer >= 0) burst(g, W / 2, H * (scorer ? 0.32 : 0.68), 100, 'GOAL!', { fill: RED, turn: scorer ? Math.PI : 0 });
      else disc(g, ball.x, ball.y, BALL, WHITE, { shadow: 3 });
      g.restore();
    },
  };
}
