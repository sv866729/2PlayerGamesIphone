// Four in a Row. Slide to choose a column, let go to drop. Line up four to win.
import { INK, WHITE, BLUE, PINK, PLAYERS, halftone, disc, turnSigns } from '../js/comic.js';

const COLS = 7, ROWS = 6;
const LINES = [[1, 0], [0, 1], [1, 1], [1, -1]];

export default function create({ canvas, tone, signal, first, finish }) {
  let w = 0, h = 0, cell = 0, left = 0, top = 0;
  const grid = Array.from({ length: ROWS }, () => Array(COLS).fill(-1)); // row 0 is the top
  let turn = first, moves = 0, over = false;
  let falling = null; // { col, row, y, speed }
  let aim = null;     // column under the finger
  let winning = [];

  /* ---------- Input ---------- */
  const columnAt = (e) => {
    const x = e.clientX - canvas.getBoundingClientRect().left;
    return Math.max(0, Math.min(COLS - 1, Math.floor((x - left) / cell)));
  };
  let finger = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (finger !== null) return;
    finger = e.pointerId;
    aim = columnAt(e);
  }, { signal });
  canvas.addEventListener('pointermove', (e) => { if (e.pointerId === finger) aim = columnAt(e); }, { signal });
  canvas.addEventListener('pointerup', (e) => {
    if (e.pointerId !== finger) return;
    drop(columnAt(e));
    finger = aim = null;
  }, { signal });
  canvas.addEventListener('pointercancel', (e) => { if (e.pointerId === finger) finger = aim = null; }, { signal });

  /* ---------- Rules ---------- */
  function drop(col) {
    if (over || falling) return;
    const row = grid.findLastIndex((r) => r[col] === -1);
    if (row < 0) {
      tone(160, 120, 0.12, 0.15);
      return;
    }
    falling = { col, row, y: -1, speed: 0 };
  }

  function lineThrough(col, row) {
    for (const [dx, dy] of LINES) {
      const run = [[col, row]];
      for (const dir of [1, -1]) {
        for (let n = 1; grid[row + dy * dir * n]?.[col + dx * dir * n] === turn; n++) {
          run.push([col + dx * dir * n, row + dy * dir * n]);
        }
      }
      if (run.length >= 4) return run;
    }
    return [];
  }

  function land() {
    const { col, row } = falling;
    falling = null;
    grid[row][col] = turn;
    moves++;
    tone(240, 150, 0.09, 0.25);
    winning = lineThrough(col, row);
    if (winning.length) {
      over = true;
      [523, 659, 784].forEach((f, i) => tone(f, f, 0.16, 0.2, 'triangle', i * 0.09));
      finish({ winner: turn, hold: 1600 });
    } else if (moves === COLS * ROWS) {
      over = true;
      finish({ winner: null, hold: 1200 });
    } else {
      turn = 1 - turn;
    }
  }

  const cx = (col) => left + (col + 0.5) * cell;
  const cy = (row) => top + (row + 0.5) * cell;

  return {
    resize(width, height) {
      w = width;
      h = height;
      cell = Math.min((w - 28) / COLS, (h - 190) / (ROWS + 1));
      left = (w - cell * COLS) / 2;
      top = (h - cell * (ROWS + 1)) / 2 + cell; // a spare row above for the waiting piece
    },

    update(dt) {
      if (!falling) return;
      falling.speed += 60 * dt;
      falling.y += falling.speed * dt;
      if (falling.y >= falling.row) land();
    },

    draw(g) {
      halftone(g, w, h, PINK);
      const bw = cell * COLS, bh = cell * ROWS, r = cell * 0.4;
      g.fillStyle = INK;
      g.fillRect(left - 1, top - 1, bw + 13, bh + 13);
      g.fillStyle = WHITE;
      g.fillRect(left, top, bw, bh);
      if (aim !== null && !falling && !over) {
        g.fillStyle = 'rgb(17 17 17 / .16)';
        g.fillRect(left + aim * cell, top, cell, bh);
      }

      grid.forEach((line, y) => line.forEach((p, x) => p >= 0 && disc(g, cx(x), cy(y), r + 3, PLAYERS[p])));
      if (falling) disc(g, cx(falling.col), cy(falling.y), r + 3, PLAYERS[turn]);
      else if (!over) disc(g, cx(aim ?? 3), cy(-1), r, PLAYERS[turn], { shadow: 4 });

      // The board front, with a hole at every square.
      g.beginPath();
      g.rect(left, top, bw, bh);
      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          g.moveTo(cx(x) + r, cy(y));
          g.arc(cx(x), cy(y), r, 0, Math.PI * 2);
        }
      }
      g.fillStyle = BLUE;
      g.fill('evenodd');
      g.strokeStyle = INK;
      g.lineWidth = 4;
      g.stroke();
      for (const [x, y] of winning) disc(g, cx(x), cy(y), r * 0.45, WHITE);

      const words = (p) => {
        if (winning.length) return p === turn ? 'Four!' : 'So close';
        if (over) return 'Board full';
        return p === turn ? 'Your turn' : 'Wait';
      };
      turnSigns(g, w, h, top - cell, top + bh + 8, over && !winning.length ? -1 : turn, [0, 1].map(words));
    },
  };
}
