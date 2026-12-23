// Tic-Tac-Toe. Rounds go by fast, so the first to win three takes the match.
import { INK, WHITE, SKY, PLAYERS, halftone, box, turnSigns } from '../js/comic.js';
import { onTap } from '../js/touch.js';

const WIN = 3;
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

export default function create({ canvas, tone, signal, first, finish }) {
  let w = 0, h = 0, cell = 0, left = 0, top = 0;
  let cells = Array(9).fill(-1);
  let starter = first, turn = first;
  let line = [], wait = 0, over = false;
  const score = [0, 0];

  onTap(canvas, signal, (x, y) => {
    const col = Math.floor((x - left) / cell), row = Math.floor((y - top) / cell);
    if (over || wait || col < 0 || col > 2 || row < 0 || row > 2) return;
    const i = row * 3 + col;
    if (cells[i] !== -1) return;
    cells[i] = turn;
    tone(turn ? 392 : 330, turn ? 440 : 370, 0.09, 0.22);
    line = LINES.find((l) => l.every((c) => cells[c] === turn)) ?? [];
    if (line.length) {
      score[turn]++;
      [523, 659, 784].forEach((f, n) => tone(f, f, 0.16, 0.2, 'triangle', n * 0.09));
      if (score[turn] === WIN) {
        over = true;
        finish({ winner: turn, score: [...score], hold: 1300 });
      }
      wait = 1.4;
    } else if (!cells.includes(-1)) {
      wait = 1.2;
    } else {
      turn = 1 - turn;
    }
  });

  function nextRound() {
    cells = Array(9).fill(-1);
    line = [];
    starter = 1 - starter;
    turn = starter;
  }

  // Marks are drawn twice: a fat ink stroke, then the colour on top.
  function mark(g, i) {
    const x = left + ((i % 3) + 0.5) * cell, y = top + (Math.floor(i / 3) + 0.5) * cell;
    const s = cell * 0.26;
    g.lineCap = 'round';
    for (const [color, size] of [[INK, cell * 0.24], [PLAYERS[cells[i]], cell * 0.14]]) {
      g.strokeStyle = color;
      g.lineWidth = size;
      g.beginPath();
      if (cells[i] === 0) {
        g.moveTo(x - s, y - s);
        g.lineTo(x + s, y + s);
        g.moveTo(x + s, y - s);
        g.lineTo(x - s, y + s);
      } else {
        g.arc(x, y, s * 1.05, 0, Math.PI * 2);
      }
      g.stroke();
    }
  }

  return {
    resize(width, height) {
      w = width;
      h = height;
      cell = Math.min((w - 44) / 3, (h - 190) / 3);
      left = (w - cell * 3) / 2;
      top = (h - cell * 3) / 2;
    },

    update(dt) {
      if (!wait) return;
      wait = Math.max(0, wait - dt);
      if (!wait && !over) nextRound();
    },

    draw(g) {
      halftone(g, w, h, SKY);
      const size = cell * 3;
      box(g, left - 6, top - 6, size + 12, size + 12, WHITE, { line: 6, shadow: 7 });
      g.fillStyle = '#9df08b';
      for (const i of line) g.fillRect(left + (i % 3) * cell, top + Math.floor(i / 3) * cell, cell, cell);
      g.strokeStyle = INK;
      g.lineWidth = 6;
      g.lineCap = 'butt';
      g.beginPath();
      for (const n of [1, 2]) {
        g.moveTo(left + n * cell, top);
        g.lineTo(left + n * cell, top + size);
        g.moveTo(left, top + n * cell);
        g.lineTo(left + size, top + n * cell);
      }
      g.stroke();
      cells.forEach((p, i) => p >= 0 && mark(g, i));

      const words = (p) => {
        if (line.length) return p === turn ? 'Got it!' : 'Next one!';
        if (wait) return 'Draw!';
        return p === turn ? 'Your turn' : 'Wait';
      };
      turnSigns(g, w, h, top - 6, top + size + 13, turn, [0, 1].map((p) => `${words(p)}  ${score[p]}/${WIN}`));
    },
  };
}
