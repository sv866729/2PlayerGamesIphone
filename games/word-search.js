// Word Search. Drag along each hidden word. They run across, down and diagonally.
import { INK, WHITE, YELLOW, GREEN, SKY, PINK, PURPLE, ORANGE, halftone, box, text } from '../js/comic.js';
import { stopwatch } from '../js/clock.js';
import { WORDS } from '../js/words.js';

const N = 10, COUNT = 8;
const WAYS = [[1, 0], [0, 1], [1, 1], [1, -1]];
const pick = (list) => list[Math.floor(Math.random() * list.length)];

export function newGrid() {
  const kind = pick(Object.keys(WORDS));
  const pool = WORDS[kind].split(' ').filter((word) => word.length <= 9).sort(() => Math.random() - 0.5);
  const grid = Array(N * N).fill(''), words = [];
  for (const word of pool) {
    for (let go = 0; go < 80 && words.length < COUNT; go++) {
      const [dx, dy] = pick(WAYS), x = Math.floor(Math.random() * N), y = Math.floor(Math.random() * N);
      const ex = x + dx * (word.length - 1), ey = y + dy * (word.length - 1);
      if (ex < 0 || ey < 0 || ex >= N || ey >= N) continue;
      const spots = [...word].map((_, i) => (y + dy * i) * N + x + dx * i);
      if (!spots.every((s, i) => !grid[s] || grid[s] === word[i])) continue;
      spots.forEach((s, i) => { grid[s] = word[i]; });
      words.push(word);
      break;
    }
  }
  return { kind, words, grid: grid.map((c) => c || pick('ABCDEFGHIKLMNOPRSTUWY')) };
}

export default function create({ canvas, tone, cheer, signal, setScore, finish }) {
  let w = 0, h = 0, cell = 0, left = 0, top = 0, over = false;
  const { kind, words, grid } = newGrid(), clock = stopwatch(setScore);
  const found = new Map(); // word -> squares
  let drag = null; // { id, from, to }
  const COLORS = [YELLOW, GREEN, PINK, PURPLE, ORANGE, SKY];

  const square = (e) => {
    const area = canvas.getBoundingClientRect();
    return [(e.clientX - area.left - left) / cell, (e.clientY - area.top - top) / cell];
  };
  /** The straight line of squares nearest to where the finger went. */
  function line({ from: [fx, fy], to: [tx, ty] }) {
    const x = Math.floor(fx), y = Math.floor(fy), dx = tx - x - 0.5, dy = ty - y - 0.5;
    const turn = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)), sx = Math.round(Math.cos((turn * Math.PI) / 4)), sy = Math.round(Math.sin((turn * Math.PI) / 4));
    const spots = [];
    for (let n = 0; n <= Math.round(Math.max(Math.abs(dx), Math.abs(dy))); n++) {
      const cx = x + sx * n, cy = y + sy * n;
      if (cx < 0 || cy < 0 || cx >= N || cy >= N) break;
      spots.push(cy * N + cx);
    }
    return spots;
  }
  canvas.addEventListener('pointerdown', (e) => {
    const at = square(e);
    if (drag || over || at.some((v) => v < 0 || v >= N)) return;
    drag = { id: e.pointerId, from: at, to: at };
  }, { signal });
  canvas.addEventListener('pointermove', (e) => { if (drag?.id === e.pointerId) drag.to = square(e); }, { signal });
  canvas.addEventListener('pointercancel', (e) => { if (drag?.id === e.pointerId) drag = null; }, { signal });
  canvas.addEventListener('pointerup', (e) => {
    if (drag?.id !== e.pointerId) return;
    const spots = line(drag), said = spots.map((s) => grid[s]).join('');
    drag = null;
    const word = words.find((it) => !found.has(it) && (it === said || it === [...said].reverse().join('')));
    if (!word) return;
    found.set(word, spots);
    tone(480, 760, 0.12, 0.22);
    if (found.size < words.length) return;
    over = true;
    cheer();
    finish({ score: clock.seconds, title: 'All found!', hold: 1000 });
  }, { signal });

  function mark(g, spots, color) {
    const at = (s) => [left + ((s % N) + 0.5) * cell, top + (Math.floor(s / N) + 0.5) * cell];
    g.lineCap = 'round';
    for (const [c, thick] of [[INK, cell * 0.92], [color, cell * 0.74]]) {
      g.strokeStyle = c;
      g.lineWidth = thick;
      g.beginPath();
      g.moveTo(...at(spots[0]));
      const [x, y] = at(spots.at(-1));
      g.lineTo(x + 0.01, y);
      g.stroke();
    }
    g.lineCap = 'butt';
  }

  return {
    resize(width, height) {
      [w, h] = [width, height];
      cell = Math.min((w - 24) / N, (h - 190) / N);
      left = (w - cell * N) / 2;
      top = 52;
    },
    update(dt) { if (!over) clock.tick(dt); },
    draw(g) {
      halftone(g, w, h, SKY);
      text(g, `Theme: ${kind}`, w / 2, 24, 28);
      const size = cell * N;
      box(g, left - 5, top - 5, size + 10, size + 10, WHITE, { shadow: 5 });
      [...found.values()].forEach((spots, i) => mark(g, spots, COLORS[i % 5]));
      if (drag) mark(g, line(drag), SKY);
      grid.forEach((c, i) => text(g, c, left + ((i % N) + 0.5) * cell, top + (Math.floor(i / N) + 0.5) * cell + 1, cell * 0.68));
      const y0 = top + size + 32, gap = Math.min(30, (h - y0 - 6) / 4);
      words.forEach((word, i) => {
        const x = w * (i % 2 ? 0.74 : 0.26), y = y0 + Math.floor(i / 2) * gap, done = found.has(word);
        text(g, word, x, y, 23, { fill: done ? 'rgb(17 17 17 / .35)' : INK });
        if (!done) return;
        g.fillStyle = INK;
        g.fillRect(x - word.length * 5.5, y - 2, word.length * 11, 3);
      });
    },
  };
}
