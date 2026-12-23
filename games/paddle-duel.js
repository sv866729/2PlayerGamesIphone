// Paddle Duel. Slide a finger in your half to move your paddle. First to 7.
import { INK, WHITE, RED, GREEN, PLAYERS, halftone, disc, box, text, burst } from '../js/comic.js';
import { onTwoFingers } from '../js/touch.js';

// The court is always 360 units wide; its length follows the screen.
const W = 360, BALL = 13;
const PADDLE = 92, THICK = 20, INSET = 78; // paddles sit in from the edge, clear of thumbs
const WIN = 7;
const STEP = 1 / 240;
const SERVE = 340, FASTEST = 860, SPEED_UP = 1.06;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export default function create({ canvas, tone, signal, first, finish }) {
  let H = 0, scale = 1, time = 0, carry = 0, serveAt = 1;
  let scorer = -1;
  let target = first; // who the next serve heads towards
  const score = [0, 0];
  const paddles = [W / 2, W / 2];
  const ball = { x: W / 2, y: 0, vx: 0, vy: 0, live: false };

  onTwoFingers(canvas, signal, {
    move(player, x) { paddles[player] = clamp(x / scale, PADDLE / 2, W - PADDLE / 2); },
  });

  function serve() {
    const angle = (Math.random() - 0.5) * 0.9;
    const down = target === 0 ? 1 : -1;
    Object.assign(ball, {
      x: W / 2, y: H / 2, vx: Math.sin(angle) * SERVE, vy: Math.cos(angle) * SERVE * down, live: true,
    });
    scorer = -1;
  }

  function goal(by) {
    score[by]++;
    scorer = by;
    target = 1 - by;
    ball.live = false;
    serveAt = time + 1.2;
    [523, 659, 784].forEach((f, i) => tone(f, f, 0.16, 0.2, 'triangle', i * 0.09));
    if (score[by] === WIN) finish({ winner: by, score: [...score], hold: 1000 });
  }

  function step() {
    time += STEP;
    if (!ball.live) {
      if (time >= serveAt) serve();
      return;
    }
    ball.x += ball.vx * STEP;
    ball.y += ball.vy * STEP;
    if ((ball.x < BALL && ball.vx < 0) || (ball.x > W - BALL && ball.vx > 0)) {
      ball.vx *= -1;
      tone(260, 200, 0.05, 0.12);
    }
    paddles.forEach((px, i) => {
      const side = i === 0 ? 1 : -1; // the way the ball travels to reach this paddle
      const face = i === 0 ? H - INSET : INSET;
      const past = (ball.y - face) * side; // negative while still in front
      const off = ball.x - px;
      if (ball.vy * side <= 0 || past < -BALL || past > THICK / 2 || Math.abs(off) > PADDLE / 2 + BALL * 0.7) return;
      // Where it lands on the paddle sets the angle it leaves at.
      const angle = clamp(off / (PADDLE / 2), -1, 1) * 1;
      const speed = Math.min(Math.hypot(ball.vx, ball.vy) * SPEED_UP, FASTEST);
      ball.vx = Math.sin(angle) * speed;
      ball.vy = Math.cos(angle) * speed * -side;
      tone(520, 380, 0.06, 0.2);
    });
    if (ball.y < -BALL) goal(0);
    else if (ball.y > H + BALL) goal(1);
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
      g.strokeStyle = INK;
      g.lineWidth = 5;
      g.setLineDash([16, 12]);
      g.beginPath();
      g.moveTo(0, H / 2);
      g.lineTo(W, H / 2);
      g.stroke();
      g.setLineDash([]);
      score.forEach((n, i) => text(g, String(n), W - 36, H / 2 + (i ? -42 : 42), 58, {
        fill: PLAYERS[i], outline: 9, turn: i ? Math.PI : 0,
      }));
      paddles.forEach((px, i) => {
        box(g, px - PADDLE / 2, i ? INSET - THICK : H - INSET, PADDLE, THICK, PLAYERS[i], { shadow: 5 });
      });
      if (scorer >= 0) {
        burst(g, W / 2, H * (scorer ? 0.3 : 0.7), 100, 'POINT!', { fill: RED, turn: scorer ? Math.PI : 0 });
      } else {
        disc(g, ball.x, ball.y, BALL, WHITE, { shadow: 3 });
      }
      g.restore();
    },
  };
}
