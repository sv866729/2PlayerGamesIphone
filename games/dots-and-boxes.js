// Dots and Boxes. Tap between two dots to draw a line. Close a box to claim it
// and go again. Most boxes wins.
import { INK, WHITE, ORANGE, PLAYERS, halftone, disc, turnSigns } from '../js/comic.js';
import { onTap } from '../js/touch.js';

const COLS = 5, ROWS = 6;

export default function create({ canvas, tone, signal, first, finish }) {
  let w = 0, h = 0, cell = 0, left = 0, top = 0;
  let turn = first, over = false;
  const score = [0, 0];

  // Each line runs right or down from dot (x, y) and knows the boxes beside it.
  const lines = [];
  const boxes = Array.from({ length: COLS * ROWS }, () => ({ owner: -1, open: 4 }));
  const boxAt = (x, y) => (x >= 0 && y >= 0 && x < COLS && y < ROWS ? [y * COLS + x] : []);
  for (let y = 0; y <= ROWS; y++) {
    for (let x = 0; x <= COLS; x++) {
      if (x < COLS) lines.push({ x, y, dx: 1, dy: 0, owner: -1, beside: [...boxAt(x, y - 1), ...boxAt(x, y)] });
      if (y < ROWS) lines.push({ x, y, dx: 0, dy: 1, owner: -1, beside: [...boxAt(x - 1, y), ...boxAt(x, y)] });
    }
  }

  onTap(canvas, signal, (px, py) => {
    if (over) return;
    const x = (px - left) / cell, y = (py - top) / cell;
    let near = null, best = 0.5; // in squares: how far from a line's middle a tap may land
    for (const line of lines) {
      const d = Math.hypot(line.x + line.dx / 2 - x, line.y + line.dy / 2 - y);
      if (d < best) [near, best] = [line, d];
    }
    if (!near || near.owner !== -1) return;
    near.owner = turn;
    let claimed = 0;
    for (const i of near.beside) {
      if (--boxes[i].open === 0) {
        boxes[i].owner = turn;
        claimed++;
      }
    }
    if (!claimed) {
      tone(300, 260, 0.06, 0.2);
      turn = 1 - turn;
      return;
    }
    score[turn] += claimed;
    tone(523, 784, 0.14, 0.22);
    if (score[0] + score[1] === boxes.length) {
      over = true;
      const winner = score[0] === score[1] ? null : score[0] > score[1] ? 0 : 1;
      finish({ winner, score: [...score], hold: 1200 });
    }
  });

  return {
    resize(width, height) {
      w = width;
      h = height;
      cell = Math.min((w - 56) / COLS, (h - 200) / ROWS);
      left = (w - cell * COLS) / 2;
      top = (h - cell * ROWS) / 2;
    },

    update() {},

    draw(g) {
      halftone(g, w, h, ORANGE);
      const pad = 16;
      g.fillStyle = INK;
      g.fillRect(left - pad + 6, top - pad + 6, cell * COLS + pad * 2, cell * ROWS + pad * 2);
      g.fillRect(left - pad - 4, top - pad - 4, cell * COLS + pad * 2 + 8, cell * ROWS + pad * 2 + 8);
      g.fillStyle = WHITE;
      g.fillRect(left - pad, top - pad, cell * COLS + pad * 2, cell * ROWS + pad * 2);

      boxes.forEach((b, i) => {
        if (b.owner < 0) return;
        g.fillStyle = PLAYERS[b.owner];
        g.fillRect(left + (i % COLS) * cell, top + Math.floor(i / COLS) * cell, cell, cell);
      });
      g.lineCap = 'round';
      for (const line of lines) {
        const x = left + line.x * cell, y = top + line.y * cell;
        const passes = line.owner < 0 ? [['#dcdcdc', 3]] : [[INK, 12], [PLAYERS[line.owner], 5]];
        for (const [color, size] of passes) {
          g.strokeStyle = color;
          g.lineWidth = size;
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + line.dx * cell, y + line.dy * cell);
          g.stroke();
        }
      }
      for (let y = 0; y <= ROWS; y++) {
        for (let x = 0; x <= COLS; x++) disc(g, left + x * cell, top + y * cell, 8, INK, { line: 0 });
      }
      turnSigns(g, w, h, top - pad - 4, top + cell * ROWS + pad + 6, over ? -1 : turn,
        [0, 1].map((p) => `${p === turn && !over ? 'Your turn' : 'Boxes'}  ${score[p]}`));
    },
  };
}
