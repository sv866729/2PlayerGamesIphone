// Snakes and Ladders. Roll, climb, slide, and race to the last square.
import { INK, WHITE, GREEN, YELLOW, PLAYERS, halftone, disc, box, text, face, fitBoard } from '../js/comic.js';
import { roll, drawDie } from '../js/dice.js';
import { onTap } from '../js/touch.js';

const N = 10, HOP = 0.17, GLIDE = 0.6;
export const LADDERS = { 5: 26, 12: 33, 21: 41, 37: 64, 48: 73, 56: 76, 70: 91 };
export const SNAKES = { 24: 3, 39: 19, 47: 14, 72: 52, 81: 60, 86: 46, 94: 67, 98: 78 };
const SKIN = ['#c9a7ff', '#ff9ec4', '#8ee3ff', '#ffb35c'];

export default function create({ canvas, tone, cheer, signal, first, finish }) {
  let w = 0, h = 0, cell = 0, left = 0, top = 0;
  let turn = first, die = 0, spin = 0, steps = 0, clock = 0, glide = null, pause = 0, over = false;
  const at = [0, 0]; // square numbers; 0 is off the board

  const middle = (n) => {
    if (n < 1) return [left + cell / 2, top + (N + 0.5) * cell];
    const row = Math.floor((n - 1) / N), i = (n - 1) % N;
    return [left + ((row % 2 ? N - 1 - i : i) + 0.5) * cell, top + (N - 1 - row + 0.5) * cell];
  };
  const busy = () => over || spin > 0 || steps > 0 || glide || pause > 0;

  onTap(canvas, signal, (x, y) => {
    const mine = turn ? y < top - 6 : y > top + N * cell + 6;
    if (!busy() && mine && Math.abs(x - w / 2) < 110) spin = 0.5;
  });

  function landed() {
    const n = at[turn], to = LADDERS[n] ?? SNAKES[n];
    if (to) {
      glide = { from: n, to, t: 0 };
      if (to > n) tone(300, 900, 0.5, 0.25);
      else tone(700, 120, 0.6, 0.25);
    } else settle();
  }
  function settle() {
    if (at[turn] === N * N) {
      over = true;
      cheer();
      finish({ winner: turn, hold: 1500 });
    } else pause = 0.35;
  }

  return {
    resize(width, height) {
      [w, h] = [width, height];
      ({ cell, left, top } = fitBoard(w, h, N, N, { side: 10 }));
    },
    update(dt) {
      if (spin > 0) {
        die = roll();
        if ((spin -= dt) > 0) return;
        die = roll();
        steps = die;
        clock = HOP;
        tone(420, 520, 0.08, 0.22);
      } else if (steps > 0) {
        if ((clock -= dt) > 0) return;
        clock = HOP;
        at[turn]++;
        steps = at[turn] === N * N ? 0 : steps - 1;
        tone(480 + at[turn] * 3, 480, 0.04, 0.16);
        if (!steps) landed();
      } else if (glide) {
        if ((glide.t += dt / GLIDE) < 1) return;
        at[turn] = glide.to;
        glide = null;
        settle();
      } else if (pause > 0 && (pause -= dt) <= 0 && die !== 6) turn = 1 - turn;
    },
    draw(g) {
      halftone(g, w, h, GREEN);
      const size = cell * N;
      box(g, left - 4, top - 4, size + 8, size + 8, WHITE, { shadow: 5 });
      for (let n = 1; n <= N * N; n++) {
        const [x, y] = middle(n);
        g.fillStyle = n === N * N ? YELLOW : (n + Math.floor((n - 1) / N) * (N % 2)) % 2 ? '#fff' : '#d5efff';
        g.fillRect(x - cell / 2, y - cell / 2, cell, cell);
        text(g, `${n}`, x - cell * 0.22, y - cell * 0.27, cell * 0.33, { fill: 'rgb(17 17 17 / .7)' });
      }
      for (const [a, b] of Object.entries(LADDERS)) drawLadder(g, middle(+a), middle(b));
      Object.entries(SNAKES).forEach(([a, b], i) => drawSnake(g, middle(+a), middle(b), SKIN[i % SKIN.length], i % 2 ? 1 : -1));
      for (const p of [1 - turn, turn]) {
        let [x, y] = middle(at[p]);
        if (p === turn && glide) {
          const [ax, ay] = middle(glide.from), [bx, by] = middle(glide.to);
          [x, y] = [ax + (bx - ax) * glide.t, ay + (by - ay) * glide.t];
        }
        if (at[p] < 1) [x, y] = [left + cell * (p ? 9.3 : 8), top + size + 5 + cell * 0.45];
        const shared = at[0] === at[1] && at[p] > 0 ? (p ? 1 : -1) * cell * 0.2 : 0;
        disc(g, x + shared, y + cell * 0.06, cell * 0.33, PLAYERS[p], { line: 3, shadow: 2 });
      }
      for (const p of [0, 1]) {
        g.save();
        face(g, w, h, p);
        const y = (h + top + size + 5) / 2, mine = p === turn && !over;
        box(g, w / 2 - 86, y - 27, 172, 54, mine ? PLAYERS[p] : WHITE, { shadow: mine && !busy() ? 5 : 0 });
        if (mine && die && busy()) drawDie(g, die, w / 2, y, 40, { shadow: 0 });
        else text(g, over ? (at[p] === N * N ? 'You win!' : 'So close') : !mine ? `On ${at[p]}` : die === 6 ? 'Roll again!' : 'Tap to roll', w / 2, y + 2, 27);
        g.restore();
      }
    },
  };

  function drawLadder(g, [ax, ay], [bx, by]) {
    const long = Math.hypot(bx - ax, by - ay), nx = (-(by - ay) / long) * cell * 0.17, ny = ((bx - ax) / long) * cell * 0.17;
    const rungs = Math.round(long / (cell * 0.42));
    for (const [color, line] of [[INK, 7], ['#d99a5b', 3.5]]) {
      g.strokeStyle = color;
      g.lineWidth = line;
      g.lineCap = 'round';
      g.beginPath();
      for (const s of [-1, 1]) {
        g.moveTo(ax + nx * s, ay + ny * s);
        g.lineTo(bx + nx * s, by + ny * s);
      }
      for (let i = 1; i < rungs; i++) {
        const x = ax + ((bx - ax) * i) / rungs, y = ay + ((by - ay) * i) / rungs;
        g.moveTo(x - nx, y - ny);
        g.lineTo(x + nx, y + ny);
      }
      g.stroke();
      g.lineCap = 'butt';
    }
  }
  function drawSnake(g, [ax, ay], [bx, by], color, side) {
    const dx = bx - ax, dy = by - ay, long = Math.hypot(dx, dy), bend = (cell * 0.75 * side) / long;
    g.lineCap = 'round';
    for (const [paint, line] of [[INK, 11], [color, 6.5]]) {
      g.strokeStyle = paint;
      g.lineWidth = line;
      g.beginPath();
      g.moveTo(ax, ay);
      g.bezierCurveTo(ax + dx * 0.33 - dy * bend * 1.6, ay + dy * 0.33 + dx * bend * 1.6, ax + dx * 0.66 + dy * bend * 1.6, ay + dy * 0.66 - dx * bend * 1.6, bx, by);
      g.stroke();
    }
    g.lineCap = 'butt';
    disc(g, ax, ay, cell * 0.23, color, { line: 2.5 });
    for (const s of [-1, 1]) disc(g, ax + s * cell * 0.08, ay - cell * 0.03, 1.9, INK, { line: 0 });
  }
}
