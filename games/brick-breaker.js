// Brick Breaker. Slide to move the paddle, let go to launch. Clear the wall to
// reach the next one; each is a little faster.
import { INK, WHITE, RED, YELLOW, BLUE, PINK, GREEN, PURPLE, ORANGE, halftone, disc, box, text, burst } from '../js/comic.js';

// The court is always 360 units wide; its length follows the screen.
const W = 360, BALL = 9, PADDLE = 78, THICK = 17, INSET = 84;
const COLS = 8, MARGIN = 10, BW = (W - MARGIN * 2) / COLS, BH = 23, WALL_TOP = 48;
const STEP = 1 / 240;
const ROW_COLORS = [RED, ORANGE, YELLOW, BLUE, PURPLE, PINK];
// '1' and '2' are the hits a brick takes; '.' is a gap.
const WALLS = [
  ['11111111', '11111111', '11111111', '11111111'],
  ['1.1.1.1.', '.1.1.1.1', '1.1.1.1.', '.1.1.1.1', '22222222'],
  ['...11...', '..1221..', '.122221.', '12222221', '.111111.'],
  ['22.11.22', '11.22.11', '22.11.22', '11.22.11', '22.11.22'],
  ['11111111', '12222221', '12111121', '12222221', '11111111'],
];

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export default function create({ canvas, tone, signal, setScore, finish }) {
  let H = 0, scale = 1, carry = 0;
  let score = 0, lives = 3, level = 1, over = false;
  let bricks = [], held = true, banner = 1.4;
  let paddle = W / 2, finger = null;
  const ball = { x: 0, y: 0, vx: 0, vy: 0 };
  const speed = () => Math.min(330 + level * 22, 520);

  function build() {
    bricks = WALLS[(level - 1) % WALLS.length].flatMap((row, y) => [...row].flatMap((hits, x) => (
      hits === '.' ? [] : [{ x: MARGIN + x * BW, y: WALL_TOP + y * BH, hits: Number(hits), color: ROW_COLORS[y % ROW_COLORS.length] }])));
  }
  build();

  /* ---------- Input ---------- */
  const slide = (e) => {
    const x = (e.clientX - canvas.getBoundingClientRect().left) / scale;
    paddle = clamp(x, PADDLE / 2, W - PADDLE / 2);
  };
  canvas.addEventListener('pointerdown', (e) => {
    if (finger !== null) return;
    finger = e.pointerId;
    slide(e);
  }, { signal });
  canvas.addEventListener('pointermove', (e) => { if (e.pointerId === finger) slide(e); }, { signal });
  canvas.addEventListener('pointerup', (e) => {
    if (e.pointerId !== finger) return;
    finger = null;
    if (held && !over) launch();
  }, { signal });
  canvas.addEventListener('pointercancel', (e) => { if (e.pointerId === finger) finger = null; }, { signal });

  function launch() {
    held = false;
    aim((Math.random() < 0.5 ? -1 : 1) * (0.25 + Math.random() * 0.3));
    tone(440, 660, 0.08, 0.2);
  }

  /** Send the ball up at an angle from straight up. */
  function aim(angle) {
    ball.vx = Math.sin(angle) * speed();
    ball.vy = -Math.cos(angle) * speed();
  }

  /* ---------- Physics ---------- */
  function hitBrick() {
    for (const b of bricks) {
      const nx = clamp(ball.x, b.x, b.x + BW), ny = clamp(ball.y, b.y, b.y + BH);
      if (Math.hypot(ball.x - nx, ball.y - ny) >= BALL) continue;
      // Bounce off whichever face the ball is least far through.
      const deepX = BW / 2 + BALL - Math.abs(ball.x - (b.x + BW / 2));
      const deepY = BH / 2 + BALL - Math.abs(ball.y - (b.y + BH / 2));
      if (deepX < deepY) ball.vx = Math.abs(ball.vx) * Math.sign(ball.x - (b.x + BW / 2));
      else ball.vy = Math.abs(ball.vy) * Math.sign(ball.y - (b.y + BH / 2));
      b.hits--;
      score += 10;
      setScore(score);
      tone(b.hits ? 380 : 560, b.hits ? 340 : 700, 0.06, 0.18);
      if (!b.hits) bricks.splice(bricks.indexOf(b), 1);
      if (!bricks.length) {
        level++;
        held = true;
        banner = 1.4;
        [523, 659, 784].forEach((f, i) => tone(f, f, 0.16, 0.2, 'triangle', i * 0.09));
        build();
      }
      return;
    }
  }

  function step() {
    if (held) {
      ball.x = paddle;
      ball.y = H - INSET - BALL - 1;
      return;
    }
    ball.x += ball.vx * STEP;
    ball.y += ball.vy * STEP;
    if ((ball.x < BALL && ball.vx < 0) || (ball.x > W - BALL && ball.vx > 0)) {
      ball.vx *= -1;
      tone(260, 220, 0.04, 0.1);
    }
    if (ball.y < BALL && ball.vy < 0) {
      ball.vy *= -1;
      tone(260, 220, 0.04, 0.1);
    }
    const past = ball.y + BALL - (H - INSET);
    if (ball.vy > 0 && past > 0 && past < THICK + BALL && Math.abs(ball.x - paddle) < PADDLE / 2 + BALL * 0.7) {
      // Where it lands on the paddle sets the angle it leaves at.
      aim(clamp((ball.x - paddle) / (PADDLE / 2), -1, 1) * 1.05);
      tone(330, 300, 0.05, 0.18);
    }
    hitBrick();
    if (ball.y > H + BALL) {
      lives--;
      held = true;
      tone(300, 90, 0.35, 0.25, 'sawtooth');
      if (!lives) {
        over = true;
        finish({ score, hold: 1100 });
      }
    }
  }

  return {
    resize(w, h) {
      const old = H;
      scale = w / W;
      H = h / scale;
      if (old && !held) ball.y *= H / old;
    },

    update(dt) {
      banner = Math.max(0, banner - dt);
      carry += dt;
      while (carry >= STEP && !over) {
        carry -= STEP;
        step();
      }
    },

    draw(g) {
      g.save();
      g.scale(scale, scale);
      halftone(g, W, H, GREEN);
      text(g, `Wall ${level}`, 46, 24, 25);
      for (let n = 0; n < 3; n++) disc(g, W - 24 - n * 24, 23, 9, n < lives ? WHITE : 'rgb(17 17 17 / .15)', { line: 3 });
      for (const b of bricks) {
        box(g, b.x + 1, b.y + 1, BW - 2, BH - 2, b.color, { line: 3 });
        if (b.hits > 1) {
          g.strokeStyle = WHITE;
          g.lineWidth = 3;
          g.strokeRect(b.x + 6.5, b.y + 6.5, BW - 13, BH - 13);
        }
      }
      box(g, paddle - PADDLE / 2, H - INSET, PADDLE, THICK, RED, { shadow: 4 });
      if (!over) disc(g, ball.x, ball.y, BALL, WHITE, { line: 3 });
      if (banner && level > 1) burst(g, W / 2, H * 0.55, 95, 'SMASH!');
      else if (held && !over) text(g, 'Slide, then let go', W / 2, H * 0.62, 32, { fill: WHITE, outline: 8 });
      if (over) burst(g, W / 2, H * 0.6, 95, 'SPLAT!', { fill: RED });
      g.restore();
    },
  };
}
