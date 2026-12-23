// Nim. Take as many matches as you like from one row. Whoever takes the last
// match wins the round.
import { WHITE, RED, YELLOW, PURPLE, PLAYERS, halftone, box, disc, text, burst, face, buttonRow, buttonAt } from '../js/comic.js';
import { onTap } from '../js/touch.js';

const ROWS = 4, MOST = 7, WINS = 3;

/** Four different rows, never a set-up that the first player can't win from. */
export function newRows() {
  for (;;) {
    const rows = [1, 2, 3, 4, 5, 6, 7].sort(() => Math.random() - 0.5).slice(0, ROWS);
    if (rows.reduce((a, b) => a ^ b) && rows.reduce((a, b) => a + b) > 13) return rows.sort((a, b) => a - b);
  }
}

export default function create({ canvas, tone, cheer, signal, first, finish }) {
  let w = 0, h = 0, area = { top: 0, step: 0, gap: 0 };
  let rows = newRows().map((n) => Array(n).fill(true));
  let turn = first, opener = first, row = -1, picked = new Set(), wait = 0, winner = -1, over = false;
  const wins = [0, 0];
  const spot = (r, i) => [w / 2 + (i - (rows[r].length - 1) / 2) * area.gap, area.top + (r + 0.5) * area.step];

  onTap(canvas, signal, (px, py) => {
    if (over || wait > 0) return;
    const [x, y] = turn ? [w - px, h - py] : [px, py];
    if (buttonAt(1, w / 2 - 74, h - 70, 148, 50, x, y) === 0) return take();
    const r = Math.floor((py - area.top) / area.step);
    if (r < 0 || r >= ROWS) return;
    const i = rows[r].findIndex((there, n) => there && Math.abs(spot(r, n)[0] - px) < area.gap / 2);
    if (i < 0) return;
    if (r !== row) picked = new Set();
    row = r;
    if (!picked.delete(i)) picked.add(i);
    tone(picked.has(i) ? 520 : 380, 450, 0.05, 0.18);
  });

  function take() {
    if (!picked.size) return;
    for (const i of picked) rows[row][i] = false;
    picked = new Set();
    row = -1;
    tone(300, 520, 0.12, 0.24);
    if (rows.flat().some(Boolean)) {
      turn = 1 - turn;
      return;
    }
    winner = turn;
    wins[winner]++;
    cheer();
    if (wins[winner] === WINS) {
      over = true;
      finish({ winner, score: [...wins], hold: 1500 });
    } else wait = 1.6;
  }

  return {
    resize(width, height) {
      [w, h] = [width, height];
      area = { top: 96, step: (h - 192) / ROWS, gap: Math.min(50, (w - 30) / MOST) };
    },
    update(dt) {
      if (wait <= 0 || (wait -= dt) > 0) return;
      rows = newRows().map((n) => Array(n).fill(true));
      winner = -1;
      opener = turn = 1 - opener;
    },
    draw(g) {
      halftone(g, w, h, PURPLE);
      rows.forEach((line, r) => {
        g.fillStyle = r % 2 ? 'rgb(255 255 255 / .18)' : 'rgb(255 255 255 / .38)';
        g.fillRect(0, area.top + r * area.step, w, area.step);
        line.forEach((there, i) => {
          if (!there) return;
          const [x, y] = spot(r, i), on = r === row && picked.has(i), tall = Math.min(area.step * 0.66, 88), lift = on ? (turn ? 7 : -7) : 0;
          box(g, x - 6, y - tall / 2 + lift, 12, tall, on ? YELLOW : '#ffd598', { line: 3, shadow: 3 });
          disc(g, x, y - tall / 2 + lift, 10, RED, { line: 3 });
        });
      });
      for (const p of [0, 1]) {
        g.save();
        face(g, w, h, p);
        const mine = p === turn && winner < 0;
        if (mine) buttonRow(g, [picked.size ? `Take ${picked.size}` : 'Pick a row'], w / 2 - 74, h - 70, 148, 50, { on: picked.size ? 0 : -1, off: picked.size ? [] : [0], size: 25 });
        else text(g, winner < 0 ? 'Wait' : winner === p ? 'Last one!' : 'So close', w / 2, h - 44, 28);
        for (let n = 0; n < WINS; n++) disc(g, w - 18 - n * 21, h - 44, 9, n < wins[p] ? PLAYERS[p] : WHITE, { line: 3 });
        g.restore();
      }
      if (winner >= 0) {
        g.save();
        face(g, w, h, winner);
        burst(g, w / 2, h / 2, 130, winner ? 'YELLOW!' : 'RED!', { fill: PLAYERS[winner] });
        g.restore();
      }
    },
  };
}
