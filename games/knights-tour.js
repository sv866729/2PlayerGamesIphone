// Knight's Tour. Visit every square once using a chess knight's L-shaped jumps.
import { INK, WHITE, RED, YELLOW, GREEN, BLUE, halftone, box, text, shape, fitBoard, disc } from '../js/comic.js';
import { onTap } from '../js/touch.js';

const N = 6, LEAPS = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
const HORSE = new Path2D('M7 21v-3c0-4 4-5 4-8l-4 2-2.5-2.5L9 5l1-3 3 2c5 1 6 6 5 14h1v3z');
export const jumps = (path) => (path.length ? LEAPS.flatMap(([dx, dy]) => {
  const at = path.at(-1), x = (at % N) + dx, y = Math.floor(at / N) + dy;
  return x < 0 || y < 0 || x >= N || y >= N || path.includes(y * N + x) ? [] : [y * N + x];
}) : [...Array(N * N).keys()]);

export default function create({ canvas, tone, cheer, signal, setScore, finish }) {
  let w = 0, h = 0, cell = 0, left = 0, top = 0, over = false;
  const path = [];

  onTap(canvas, signal, (px, py) => {
    if (over) return;
    if (py > h - 62) { // undo on one side, stop and score on the other
      if (px < w / 2 && path.length) {
        path.pop();
        setScore(path.length);
        tone(360, 280, 0.07, 0.16);
      } else if (px > w / 2 && path.length && !jumps(path).length) end();
      return;
    }
    const x = Math.floor((px - left) / cell), y = Math.floor((py - top) / cell);
    if (x < 0 || y < 0 || x >= N || y >= N || !jumps(path).includes(y * N + x)) return;
    path.push(y * N + x);
    setScore(path.length);
    tone(260 + path.length * 14, 300 + path.length * 14, 0.07, 0.2);
    if (path.length === N * N) end();
  });

  function end() {
    over = true;
    const all = path.length === N * N;
    if (all) cheer();
    finish({ score: path.length, title: all ? 'Full tour!' : 'Stuck', hold: all ? 1000 : 300 });
  }

  return {
    resize(width, height) {
      [w, h] = [width, height];
      ({ cell, left, top } = fitBoard(w, h - 56, N, N, { ends: 48 }));
    },
    update() {},
    draw(g) {
      halftone(g, w, h, BLUE);
      const size = cell * N, go = jumps(path), at = (i) => [left + ((i % N) + 0.5) * cell, top + (Math.floor(i / N) + 0.5) * cell];
      box(g, left - 5, top - 5, size + 10, size + 10, WHITE, { line: 5, shadow: 6 });
      for (let i = 0; i < N * N; i++) {
        const [x, y] = at(i), n = path.indexOf(i);
        g.fillStyle = n >= 0 ? '#ffd76b' : ((i % N) + Math.floor(i / N)) % 2 ? '#bfe3ff' : WHITE;
        g.fillRect(x - cell / 2, y - cell / 2, cell, cell);
        if (n >= 0) text(g, String(n + 1), x, y + 1, cell * 0.44, { fill: 'rgb(17 17 17 / .6)' });
        else if (path.length && go.includes(i)) disc(g, x, y, cell * 0.17, GREEN, { line: 3 });
      }
      if (path.length) shape(g, HORSE, ...at(path.at(-1)), cell * 0.86, RED, 1.8);
      const stuck = path.length > 0 && !go.length;
      text(g, !path.length ? 'Tap any square to start' : stuck && !over ? 'Stuck! Undo, or finish here' : `${N * N - path.length} squares left`, w / 2, top + size + 32, 25, { fill: WHITE, outline: 7 });
      const wide = (w - 38) / 2;
      box(g, 14, h - 58, wide, 46, path.length ? YELLOW : WHITE, { shadow: path.length ? 5 : 0 });
      text(g, 'Undo', 14 + wide / 2, h - 34, 27, { fill: path.length ? INK : '#777' });
      box(g, 24 + wide, h - 58, wide, 46, stuck ? YELLOW : WHITE, { shadow: stuck ? 5 : 0 });
      text(g, 'Finish', 24 + wide * 1.5, h - 34, 27, { fill: stuck ? INK : '#777' });
    },
  };
}
