// Pocket Pool. Pull back and let go to shoot. Pot all your colour, then the
// black. Potting your own ball earns another shot; a foul gives them two.
import { INK, WHITE, ORANGE, PLAYERS, halftone, disc, box, turnSigns } from '../js/comic.js';
import { onPull } from '../js/touch.js';
import { slide, collide, still } from '../js/discs.js';

const W = 250, H = 470, R = 8.5, STEP = 1 / 300, POWER = 900, BLACK = 2, CUE = 3;
const POCKETS = [[3, 3], [W - 3, 3], [-2, H / 2], [W + 2, H / 2], [3, H - 3], [W - 3, H - 3]];
const POT = 14.5;

export function rack() {
  // A triangle of 15 pointing at the cue ball, the black in the middle.
  const kinds = [0, 1, 0, 0, BLACK, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1];
  const balls = [{ kind: CUE, x: W / 2, y: H * 0.76 }];
  let n = 0;
  for (let row = 0; row < 5; row++) {
    for (let i = 0; i <= row; i++) {
      balls.push({ kind: kinds[n++], x: W / 2 + (i - row / 2) * (R * 2 + 0.4), y: H * 0.29 - row * (R * 1.76) });
    }
  }
  return balls.map((b) => ({ ...b, vx: 0, vy: 0, r: R }));
}

export default function create({ canvas, tone, cheer, signal, first, finish }) {
  let w = 0, h = 0, scale = 1, left = 0, top = 0, carry = 0;
  let balls = rack(), turn = first, shots = 1, moving = false, over = false, winner = null, foul = false;
  let touched = -1, potted = [], hits = 0;

  const cue = () => balls.find((b) => b.kind === CUE);
  const remaining = (p) => balls.filter((b) => b.kind === p).length;
  const target = (p) => (remaining(p) ? p : BLACK);
  let wanted = target(turn);

  const pull = onPull(canvas, signal, {
    ready: () => !moving && !over,
    shoot({ angle, power }) {
      if (power < 0.06) return;
      wanted = target(turn);
      Object.assign(cue(), { vx: Math.cos(angle) * power * POWER, vy: Math.sin(angle) * power * POWER });
      moving = true;
      foul = false;
      touched = -1;
      potted = [];
      tone(420, 300, 0.05, 0.12 + power * 0.2);
    },
  });

  function step() {
    slide(balls, STEP, 52, 0.55);
    collide(balls, 0.95, (a, b, hard) => {
      if (touched < 0 && (a.kind === CUE || b.kind === CUE)) touched = a.kind === CUE ? b.kind : a.kind;
      if (hard > 25 && hits++ % 2 === 0) tone(900, 700, 0.03, Math.min(0.2, hard / 2500));
    });
    balls = balls.filter((b) => {
      if (POCKETS.some(([x, y]) => Math.hypot(b.x - x, b.y - y) < POT)) {
        potted.push(b.kind);
        tone(200, 90, 0.16, 0.25);
        return false;
      }
      if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx) * 0.8; }
      if (b.x > W - R) { b.x = W - R; b.vx = -Math.abs(b.vx) * 0.8; }
      if (b.y < R) { b.y = R; b.vy = Math.abs(b.vy) * 0.8; }
      if (b.y > H - R) { b.y = H - R; b.vy = -Math.abs(b.vy) * 0.8; }
      return true;
    });
  }

  function endShot() {
    moving = false;
    balls.forEach((b) => { b.vx = b.vy = 0; });
    const scratched = potted.includes(CUE);
    foul = scratched || touched !== wanted;
    if (potted.includes(BLACK)) {
      over = true;
      winner = wanted === BLACK && !foul ? turn : 1 - turn;
      if (winner === turn) cheer();
      finish({ winner, hold: 1500 });
      return;
    }
    if (scratched) {
      const b = { kind: CUE, x: W / 2, y: H * 0.76, vx: 0, vy: 0, r: R };
      while (balls.some((o) => Math.hypot(o.x - b.x, o.y - b.y) < R * 2.1)) b.x = R * 2 + ((b.x + 7) % (W - R * 4));
      balls.push(b);
    }
    if (foul) {
      tone(240, 110, 0.25, 0.22);
      turn = 1 - turn;
      shots = 2;
    } else if (!potted.includes(turn) && --shots <= 0) {
      turn = 1 - turn;
      shots = 1;
    }
  }

  /** Where the cue ball would first touch something, for the aiming line. */
  function reach(from, angle) {
    const dx = Math.cos(angle), dy = Math.sin(angle);
    let far = Math.min(dx > 0 ? (W - R - from.x) / dx : dx < 0 ? (R - from.x) / dx : Infinity, dy > 0 ? (H - R - from.y) / dy : dy < 0 ? (R - from.y) / dy : Infinity);
    for (const b of balls) {
      if (b === from) continue;
      const along = (b.x - from.x) * dx + (b.y - from.y) * dy, off = Math.abs((b.x - from.x) * dy - (b.y - from.y) * dx);
      if (along > 0 && off < R * 2) far = Math.min(far, along - Math.sqrt(4 * R * R - off * off));
    }
    return Math.max(0, far);
  }

  return {
    resize(width, height) {
      [w, h] = [width, height];
      scale = Math.min((w - 48) / W, (h - 184) / H);
      left = (w - W * scale) / 2;
      top = (h - H * scale) / 2;
    },
    update(dt) {
      if (!moving) return;
      carry += dt;
      while (carry >= STEP && moving) {
        carry -= STEP;
        step();
        if (still(balls)) endShot();
      }
    },
    draw(g) {
      halftone(g, w, h, ORANGE);
      g.save();
      g.translate(left, top);
      g.scale(scale, scale);
      box(g, -14, -14, W + 28, H + 28, '#8d5a2b', { line: 4, shadow: 5 });
      box(g, 0, 0, W, H, '#3fc06a', { line: 3 });
      g.strokeStyle = 'rgb(255 255 255 / .55)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(0, H * 0.76);
      g.lineTo(W, H * 0.76);
      g.stroke();
      for (const [x, y] of POCKETS) disc(g, x, y, 14, INK, { line: 0 });
      const c = cue();
      if (pull.aim && c && !moving) {
        const { angle, power } = pull.aim, far = reach(c, angle), dx = Math.cos(angle), dy = Math.sin(angle);
        g.strokeStyle = WHITE;
        g.lineWidth = 2;
        g.setLineDash([5, 5]);
        g.beginPath();
        g.moveTo(c.x, c.y);
        g.lineTo(c.x + dx * far, c.y + dy * far);
        g.stroke();
        g.setLineDash([]);
        g.beginPath();
        g.arc(c.x + dx * far, c.y + dy * far, R - 1, 0, Math.PI * 2);
        g.stroke();
        const back = R + 5 + power * 42;
        for (const [color, thick] of [[INK, 8], ['#ffe2b8', 4]]) {
          g.strokeStyle = color;
          g.lineWidth = thick;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(c.x - dx * back, c.y - dy * back);
          g.lineTo(c.x - dx * (back + 130), c.y - dy * (back + 130));
          g.stroke();
        }
        g.lineCap = 'butt';
      }
      for (const b of balls) {
        disc(g, b.x, b.y, R, b.kind === CUE ? WHITE : b.kind === BLACK ? INK : PLAYERS[b.kind], { line: 2, shadow: 1.5 });
        if (b.kind !== CUE) disc(g, b.x - 2.5, b.y - 2.5, 2, WHITE, { line: 0 });
      }
      g.restore();
      const words = (p) => {
        if (over) return p === winner ? 'You got it!' : 'So close';
        if (p !== turn) return foul && !moving ? 'Foul!' : `Wait  ${remaining(p)}`;
        return remaining(p) ? `${shots > 1 ? '2 shots' : 'Your shot'}  ${remaining(p)}` : 'Pot black!';
      };
      turnSigns(g, w, h, top - 14 * scale, top + (H + 14) * scale + 5, over ? winner : turn, [0, 1].map(words));
    },
  };
}
