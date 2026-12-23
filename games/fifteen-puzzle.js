// 15 Puzzle. Slide the tiles back into order. Tapping moves a whole row at once.
import { INK, WHITE, YELLOW, BLUE, halftone, box, text, fitBoard } from '../js/comic.js';
import { stopwatch } from '../js/clock.js';
import { onTap } from '../js/touch.js';

const N = 4;
const solved = (b) => b.every((v, i) => v === (i + 1) % (N * N));

export function newBoard() {
  const b = [...Array(N * N).keys()].map((i) => (i + 1) % (N * N));
  let gap = N * N - 1, last = -1;
  for (let n = 0; n < 400 || solved(b); n++) { // real moves only, so it can always be solved
    const next = [gap - N, gap + N, gap % N ? gap - 1 : -1, gap % N < N - 1 ? gap + 1 : -1].filter((s) => s >= 0 && s < N * N && s !== last);
    const from = next[Math.floor(Math.random() * next.length)];
    [b[gap], b[from]] = [b[from], 0];
    [last, gap] = [gap, from];
  }
  return b;
}

export default function create({ canvas, tone, cheer, signal, setScore, finish }) {
  let w = 0, h = 0, cell = 0, left = 0, top = 0, over = false, moves = 0;
  const board = newBoard(), clock = stopwatch(setScore);
  const shown = board.map((_, i) => [i % N, Math.floor(i / N)]); // where each number is drawn
  board.forEach((v, i) => { shown[v] = [i % N, Math.floor(i / N)]; });

  onTap(canvas, signal, (px, py) => {
    const x = Math.floor((px - left) / cell), y = Math.floor((py - top) / cell);
    if (over || x < 0 || y < 0 || x >= N || y >= N) return;
    let gap = board.indexOf(0);
    const gx = gap % N, gy = Math.floor(gap / N);
    if ((x === gx) === (y === gy)) return;
    const step = x === gx ? Math.sign(y - gy) * N : Math.sign(x - gx), spot = y * N + x;
    while (gap !== spot) {
      board[gap] = board[gap + step];
      gap += step;
      board[gap] = 0;
    }
    moves++;
    tone(300, 250, 0.05, 0.2);
    if (!solved(board)) return;
    over = true;
    board.forEach((v, i) => { shown[v] = [i % N, Math.floor(i / N)]; });
    cheer();
    finish({ score: clock.seconds, title: 'Solved!', hold: 900 });
  });

  return {
    resize(width, height) {
      [w, h] = [width, height];
      ({ cell, left, top } = fitBoard(w, h, N, N, { side: 22, ends: 60 }));
    },
    update(dt) {
      if (over) return;
      clock.tick(dt);
      const ease = 1 - Math.exp(-24 * dt);
      board.forEach((v, i) => {
        shown[v][0] += (i % N - shown[v][0]) * ease;
        shown[v][1] += (Math.floor(i / N) - shown[v][1]) * ease;
      });
    },
    draw(g) {
      halftone(g, w, h, BLUE);
      box(g, left - 9, top - 9, cell * N + 18, cell * N + 18, INK, { shadow: 5 });
      board.forEach((v, i) => {
        if (!v) return;
        const [x, y] = shown[v];
        box(g, left + x * cell + 2, top + y * cell + 2, cell - 4, cell - 4, v === i + 1 ? YELLOW : v % 2 ? WHITE : '#ff8a9b', { line: 3 });
        text(g, String(v), left + (x + 0.5) * cell, top + (y + 0.5) * cell + 2, cell * 0.56);
      });
      text(g, `Moves: ${moves}`, w / 2, top + cell * N + 38, 28, { fill: WHITE, outline: 7 });
    },
  };
}
