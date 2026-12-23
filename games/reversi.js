// Reversi. Place a piece so it traps a line of theirs; the line flips to you.
// Most pieces at the end wins.
import { INK, SKY, GREEN, PLAYERS, halftone, disc, box, turnSigns } from '../js/comic.js';
import { onTap } from '../js/touch.js';

const N = 8, FLIP = 0.28;
const AROUND = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];

export function newBoard() {
  const board = Array(N * N).fill(-1);
  board[27] = board[36] = 1;
  board[28] = board[35] = 0;
  return board;
}

/** The pieces that would flip if `player` played at `spot`. */
export function flips(board, player, spot) {
  if (board[spot] !== -1) return [];
  const x = spot % N, y = Math.floor(spot / N);
  return AROUND.flatMap(([dx, dy]) => {
    const run = [];
    for (let cx = x + dx, cy = y + dy; cx >= 0 && cy >= 0 && cx < N && cy < N; cx += dx, cy += dy) {
      const owner = board[cy * N + cx];
      if (owner === -1) return [];
      if (owner === player) return run;
      run.push(cy * N + cx);
    }
    return [];
  });
}

const spots = (board, player) => board.map((_, i) => i).filter((i) => flips(board, player, i).length);

export default function create({ canvas, tone, signal, first, finish }) {
  let w = 0, h = 0, cell = 0, left = 0, top = 0;
  const board = newBoard();
  let turn = first, open = spots(board, turn), over = false;
  let passed = -1;   // the player who just had to miss a turn
  let last = -1;
  let turning = new Map(); // spot -> seconds since its flip began (negative = waiting)
  const count = (p) => board.filter((o) => o === p).length;

  onTap(canvas, signal, (px, py) => {
    const x = Math.floor((px - left) / cell), y = Math.floor((py - top) / cell);
    if (over || x < 0 || y < 0 || x >= N || y >= N) return;
    const spot = y * N + x;
    if (!open.includes(spot)) return;
    const taken = flips(board, turn, spot);
    board[spot] = turn;
    last = spot;
    turning = new Map();
    for (const i of taken) {
      board[i] = turn;
      const away = Math.max(Math.abs((i % N) - x), Math.abs(Math.floor(i / N) - y));
      turning.set(i, -0.05 * away);
    }
    tone(300, 420, 0.1, 0.22);
    passed = -1;
    const theirs = spots(board, 1 - turn);
    if (theirs.length) {
      turn = 1 - turn;
      open = theirs;
      return;
    }
    open = spots(board, turn);
    if (open.length) {
      passed = 1 - turn;
      return;
    }
    over = true;
    turning = new Map(); // the loop stops now, so show the final board
    const score = [count(0), count(1)];
    [523, 659, 784].forEach((f, i) => tone(f, f, 0.16, 0.2, 'triangle', i * 0.09));
    finish({ winner: score[0] === score[1] ? null : score[0] > score[1] ? 0 : 1, score, hold: 1600 });
  });

  return {
    resize(width, height) {
      w = width;
      h = height;
      cell = Math.min((w - 28) / N, (h - 190) / N);
      left = (w - cell * N) / 2;
      top = (h - cell * N) / 2;
    },

    update(dt) {
      for (const [i, age] of turning) {
        if (age + dt >= FLIP) turning.delete(i);
        else turning.set(i, age + dt);
      }
    },

    draw(g) {
      halftone(g, w, h, SKY);
      const size = cell * N;
      box(g, left - 5, top - 5, size + 10, size + 10, GREEN, { line: 5, shadow: 6 });
      g.strokeStyle = INK;
      g.lineWidth = 2;
      g.beginPath();
      for (let n = 1; n < N; n++) {
        g.moveTo(left + n * cell, top);
        g.lineTo(left + n * cell, top + size);
        g.moveTo(left, top + n * cell);
        g.lineTo(left + size, top + n * cell);
      }
      g.stroke();
      board.forEach((owner, i) => {
        const x = left + ((i % N) + 0.5) * cell, y = top + (Math.floor(i / N) + 0.5) * cell;
        if (owner < 0) {
          if (!over && open.includes(i)) disc(g, x, y, cell * 0.17, PLAYERS[turn], { line: 2 });
          return;
        }
        const age = turning.get(i);
        const part = age === undefined ? 1 : Math.max(age, 0) / FLIP;
        g.save();
        g.translate(x, y);
        g.scale(Math.max(Math.abs(1 - 2 * part), 0.08), 1);
        disc(g, 0, 0, cell * 0.42, PLAYERS[part < 0.5 ? 1 - owner : owner], { line: 3 });
        g.restore();
        if (i === last) disc(g, x, y, cell * 0.08, INK, { line: 0 });
      });
      const words = (p) => (over ? 'Pieces' : p === turn ? 'Your turn' : p === passed ? 'No move' : 'Wait');
      turnSigns(g, w, h, top - 5, top + size + 11, over ? -1 : turn, [0, 1].map((p) => `${words(p)}  ${count(p)}`));
    },
  };
}
