// Eight Queens. Fill the board so no two queens share a row, column or diagonal.
// One queen is fixed, so there is a new answer to find each time.
import { INK, WHITE, RED, YELLOW, PURPLE, halftone, box, text, shape, fitBoard } from '../js/comic.js';
import { stopwatch } from '../js/clock.js';
import { onTap } from '../js/touch.js';

const N = 8, CROWN = new Path2D('M2 6l5 5 1-8 4 7 4-7 1 8 5-5-3 11h1v4H4v-4h1z');
const clash = (a, b) => {
  const dx = (a % N) - (b % N), dy = Math.floor(a / N) - Math.floor(b / N);
  return !dx || !dy || Math.abs(dx) === Math.abs(dy);
};

export default function create({ canvas, tone, cheer, signal, setScore, finish }) {
  let w = 0, h = 0, cell = 0, left = 0, top = 0, over = false;
  const fixed = Math.floor(Math.random() * N * N), clock = stopwatch(setScore); // every square is in some answer
  let queens = [fixed];
  const bad = (q) => queens.some((o) => o !== q && clash(o, q));

  onTap(canvas, signal, (px, py) => {
    const x = Math.floor((px - left) / cell), y = Math.floor((py - top) / cell);
    if (over || x < 0 || y < 0 || x >= N || y >= N) return;
    const spot = y * N + x;
    if (spot === fixed) return;
    if (queens.includes(spot)) queens = queens.filter((q) => q !== spot);
    else if (queens.length < N) queens.push(spot);
    else return;
    const wrong = queens.includes(spot) && bad(spot);
    tone(wrong ? 200 : 420, wrong ? 140 : 520, 0.08, 0.2);
    if (queens.length < N || queens.some(bad)) return;
    over = true;
    cheer();
    finish({ score: clock.seconds, title: 'Solved!', hold: 1000 });
  });

  return {
    resize(width, height) {
      [w, h] = [width, height];
      ({ cell, left, top } = fitBoard(w, h, N, N, { ends: 56 }));
    },
    update(dt) { if (!over) clock.tick(dt); },
    draw(g) {
      halftone(g, w, h, PURPLE);
      const size = cell * N;
      box(g, left - 5, top - 5, size + 10, size + 10, WHITE, { line: 5, shadow: 6 });
      for (let i = 0; i < N * N; i++) {
        const x = i % N, y = Math.floor(i / N), hit = queens.some((q) => clash(q, i));
        g.fillStyle = (x + y) % 2 ? '#8a7bb0' : '#f4efff';
        g.fillRect(left + x * cell, top + y * cell, cell, cell);
        if (hit && !queens.includes(i)) {
          g.fillStyle = 'rgb(17 17 17 / .25)';
          g.beginPath();
          g.arc(left + (x + 0.5) * cell, top + (y + 0.5) * cell, cell * 0.09, 0, Math.PI * 2);
          g.fill();
        }
      }
      for (const q of queens) shape(g, CROWN, left + ((q % N) + 0.5) * cell, top + (Math.floor(q / N) + 0.5) * cell, cell * 0.8, bad(q) ? RED : q === fixed ? '#bbbbbb' : YELLOW, 1.8);
      text(g, `Queens: ${queens.length} of ${N}`, w / 2, top + size + 34, 28, { fill: WHITE, outline: 7 });
      text(g, 'Dots are under attack', w / 2, top - 28, 23, { fill: INK });
    },
  };
}
