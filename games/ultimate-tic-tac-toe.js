// Ultimate Tic-Tac-Toe. Nine small boards make one big one. The square you pick
// decides which small board the other player must use next.
import { INK, WHITE, GREEN, PURPLE, PLAYERS, halftone, box, turnSigns, fitBoard } from '../js/comic.js';
import { onTap } from '../js/touch.js';

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const DRAWN = 2;

/** The winner of nine squares, DRAWN if full, or -1. */
export function result(squares) {
  for (const [a, b, c] of LINES) {
    if (squares[a] >= 0 && squares[a] < DRAWN && squares[a] === squares[b] && squares[a] === squares[c]) return squares[a];
  }
  return squares.includes(-1) ? -1 : DRAWN;
}

export default function create({ canvas, tone, cheer, signal, first, finish }) {
  let w = 0, h = 0, cell = 0, left = 0, top = 0;
  const boards = Array.from({ length: 9 }, () => Array(9).fill(-1));
  const won = Array(9).fill(-1);
  let turn = first, target = -1, last = null, over = false, winner = -1; // target -1: any open board

  const open = (b) => won[b] === -1 && (target === -1 || target === b);

  onTap(canvas, signal, (px, py) => {
    const x = Math.floor((px - left) / cell), y = Math.floor((py - top) / cell);
    if (over || x < 0 || y < 0 || x > 8 || y > 8) return;
    const b = Math.floor(y / 3) * 3 + Math.floor(x / 3), s = (y % 3) * 3 + (x % 3);
    if (!open(b) || boards[b][s] !== -1) return;
    boards[b][s] = turn;
    last = [b, s];
    tone(turn ? 392 : 330, turn ? 440 : 370, 0.09, 0.22);
    won[b] = result(boards[b]);
    if (won[b] === turn) tone(523, 784, 0.16, 0.22);
    winner = result(won);
    if (winner >= 0) {
      over = true;
      if (winner !== DRAWN) cheer();
      finish({ winner: winner === DRAWN ? null : winner, hold: 1600 });
      return;
    }
    target = won[s] === -1 ? s : -1;
    turn = 1 - turn;
  });

  function mark(g, player, x, y, size) {
    const s = size * 0.27;
    g.lineCap = 'round';
    for (const [color, thick] of [[INK, size * 0.25], [PLAYERS[player], size * 0.14]]) {
      g.strokeStyle = color;
      g.lineWidth = thick;
      g.beginPath();
      if (player === 0) {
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
      [w, h] = [width, height];
      ({ cell, left, top } = fitBoard(w, h, 9, 9));
    },
    update() {},
    draw(g) {
      halftone(g, w, h, PURPLE);
      const size = cell * 9;
      box(g, left - 5, top - 5, size + 10, size + 10, WHITE, { line: 5, shadow: 6 });
      for (let b = 0; b < 9; b++) {
        const bx = left + (b % 3) * cell * 3, by = top + Math.floor(b / 3) * cell * 3;
        g.fillStyle = over ? WHITE : won[b] !== -1 ? '#d9d2e6' : open(b) ? '#d5fbc9' : '#ece8f3';
        g.fillRect(bx, by, cell * 3, cell * 3);
        g.strokeStyle = 'rgb(17 17 17 / .45)';
        g.lineWidth = 1.5;
        g.beginPath();
        for (const n of [1, 2]) {
          g.moveTo(bx + n * cell, by + 6);
          g.lineTo(bx + n * cell, by + cell * 3 - 6);
          g.moveTo(bx + 6, by + n * cell);
          g.lineTo(bx + cell * 3 - 6, by + n * cell);
        }
        g.stroke();
        boards[b].forEach((p, s) => {
          if (p < 0) return;
          const x = bx + ((s % 3) + 0.5) * cell, y = by + (Math.floor(s / 3) + 0.5) * cell;
          if (last && last[0] === b && last[1] === s) {
            g.fillStyle = GREEN;
            g.fillRect(x - cell / 2 + 2, y - cell / 2 + 2, cell - 4, cell - 4);
          }
          g.globalAlpha = won[b] === -1 ? 1 : 0.3;
          mark(g, p, x, y, cell);
          g.globalAlpha = 1;
        });
        if (won[b] === 0 || won[b] === 1) mark(g, won[b], bx + cell * 1.5, by + cell * 1.5, cell * 3);
      }
      g.strokeStyle = INK;
      g.lineWidth = 5;
      g.beginPath();
      for (const n of [3, 6]) {
        g.moveTo(left + n * cell, top);
        g.lineTo(left + n * cell, top + size);
        g.moveTo(left, top + n * cell);
        g.lineTo(left + size, top + n * cell);
      }
      g.stroke();
      const words = (p) => (over ? (winner === DRAWN ? 'Draw!' : p === winner ? 'You got it!' : 'So close') : p !== turn ? 'Wait' : target < 0 ? 'Go anywhere' : 'Your turn');
      turnSigns(g, w, h, top - 5, top + size + 11, winner === DRAWN ? -1 : turn, [0, 1].map(words));
    },
  };
}
