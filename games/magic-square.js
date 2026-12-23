// Magic Square. Place 1 to 16 so every row, column and long diagonal adds to 34.
import { INK, WHITE, YELLOW, GREEN, PURPLE, halftone, box, text } from '../js/comic.js';
import { stopwatch } from '../js/clock.js';
import { onTap } from '../js/touch.js';

const N = 4, SUM = 34, GIVEN = 7;
// A square known for centuries. Turning, flipping, swapping and taking every
// number from 17 all keep it magic, which gives plenty of different puzzles.
const BASE = [16, 3, 2, 13, 5, 10, 11, 8, 9, 6, 7, 12, 4, 15, 14, 1];
export const LINES = [0, 1, 2, 3].flatMap((i) => [[0, 1, 2, 3].map((n) => i * N + n), [0, 1, 2, 3].map((n) => n * N + i)])
  .concat([[0, 5, 10, 15], [3, 6, 9, 12]]);
export function newSquare() {
  let s = [...BASE];
  const at = (f) => { s = s.map((_, i) => { const [x, y] = f(i % N, Math.floor(i / N)); return s[y * N + x]; }); };
  const coin = () => Math.random() < 0.5, swap = [0, 2, 1, 3], outer = [1, 0, 3, 2];
  if (coin()) at((x, y) => [y, x]);
  if (coin()) at((x, y) => [3 - x, y]);
  if (coin()) at((x, y) => [swap[x], swap[y]]);
  if (coin()) at((x, y) => [outer[x], outer[y]]);
  if (coin()) s = s.map((n) => 17 - n);
  return s;
}

export default function create({ canvas, tone, cheer, signal, setScore, finish }) {
  let w = 0, h = 0, cell = 0, left = 0, top = 0, padY = 0, over = false;
  const answer = newSquare(), clock = stopwatch(setScore);
  const fixed = new Set([...Array(16).keys()].sort(() => Math.random() - 0.5).slice(0, GIVEN));
  const grid = answer.map((n, i) => (fixed.has(i) ? n : 0));
  let picked = grid.indexOf(0);
  const sum = (line) => line.reduce((n, i) => n + grid[i], 0);
  const full = (line) => line.every((i) => grid[i]);

  onTap(canvas, signal, (px, py) => {
    if (over) return;
    const x = Math.floor((px - left) / cell), y = Math.floor((py - top) / cell);
    if (x >= 0 && y >= 0 && x < N && y < N) {
      const spot = y * N + x;
      if (fixed.has(spot)) return;
      if (spot === picked && grid[spot]) grid[spot] = 0; // a second tap takes it back
      picked = spot;
      tone(420, 440, 0.04, 0.1);
      return;
    }
    const col = Math.floor(((px - 10) / (w - 20)) * 8), row = Math.floor((py - padY) / 52);
    if (row < 0 || row > 1 || col < 0 || col > 7) return;
    const n = row * 8 + col + 1, was = grid.indexOf(n);
    if (fixed.has(was)) return;
    if (was >= 0) grid[was] = 0;
    grid[picked] = n;
    tone(480, 560, 0.06, 0.16);
    if (LINES.every((l) => full(l) && sum(l) === SUM)) {
      over = true;
      cheer();
      finish({ score: clock.seconds, title: 'Magic!', hold: 1000 });
    } else {
      const next = [...Array(16).keys()].map((i) => (picked + 1 + i) % 16).find((i) => !grid[i]);
      if (next !== undefined) picked = next;
    }
  });

  return {
    resize(width, height) {
      [w, h] = [width, height];
      cell = Math.min((w - 100) / N, (h - 210) / N);
      left = (w - cell * N) / 2 - 14;
      padY = h - 116;
      top = Math.max(38, (padY - cell * N - 40) / 2 + 8);
    },
    update(dt) { if (!over) clock.tick(dt); },
    draw(g) {
      halftone(g, w, h, PURPLE);
      grid.forEach((n, i) => {
        const x = left + (i % N) * cell, y = top + Math.floor(i / N) * cell;
        box(g, x + 2, y + 2, cell - 4, cell - 4, over ? GREEN : i === picked ? YELLOW : fixed.has(i) ? '#dddddd' : WHITE, { shadow: 3 });
        if (n) text(g, String(n), x + cell / 2, y + cell / 2 + 1, cell * 0.52, { fill: fixed.has(i) ? INK : '#0a5cff' });
      });
      // Running totals: green when right, red when a full line is wrong.
      const total = (line, x, y) => {
        const t = sum(line);
        text(g, String(t), x, y, 23, { fill: full(line) ? (t === SUM ? '#0c7a2c' : '#d4142f') : 'rgb(17 17 17 / .55)' });
      };
      for (let i = 0; i < N; i++) {
        total(LINES[i * 2], left + cell * N + 20, top + (i + 0.5) * cell);
        total(LINES[i * 2 + 1], left + (i + 0.5) * cell, top + cell * N + 20);
      }
      total(LINES[8], left + cell * N + 20, top + cell * N + 20);
      total(LINES[9], left - 16, top + cell * N + 20);
      text(g, `Every line adds to ${SUM}`, w / 2, top - 22, 25, { fill: WHITE, outline: 7 });
      const kw = (w - 20) / 8;
      for (let n = 1; n <= 16; n++) {
        const x = 10 + ((n - 1) % 8) * kw, y = padY + Math.floor((n - 1) / 8) * 52, used = grid.includes(n);
        box(g, x + 2, y + 2, kw - 4, 44, used ? '#a68fce' : WHITE, { line: 3, shadow: used ? 0 : 3 });
        text(g, String(n), x + kw / 2, y + 25, 24, { fill: used ? 'rgb(17 17 17 / .4)' : INK });
      }
    },
  };
}
