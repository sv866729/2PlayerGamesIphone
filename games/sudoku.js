// Sudoku. Every puzzle is made on the spot and has exactly one answer.
import { INK, WHITE, RED, YELLOW, PINK, halftone, box, text } from '../js/comic.js';
import { onTap } from '../js/touch.js';

const CELLS = [...Array(81).keys()];
const GIVEN = 34; // numbers left on the board at the start: a medium puzzle
const PEERS = CELLS.map((i) => CELLS.filter((j) => j !== i && (
  i % 9 === j % 9 || Math.floor(i / 9) === Math.floor(j / 9)
  || (Math.floor((i % 9) / 3) === Math.floor((j % 9) / 3) && Math.floor(i / 27) === Math.floor(j / 27)))));

const shuffle = (list) => {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
};

/** Fill `grid` in place. Returns how many answers were found, stopping at `limit`. */
export function solve(grid, limit, random = false) {
  let spot = -1, options = null;
  for (const i of CELLS) { // try the square with the fewest choices
    if (grid[i]) continue;
    const used = new Set(PEERS[i].map((p) => grid[p]));
    const open = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => !used.has(n));
    if (!options || open.length < options.length) [spot, options] = [i, open];
    if (open.length < 2) break;
  }
  if (spot < 0) return 1;
  let found = 0;
  for (const n of random ? shuffle(options) : options) {
    grid[spot] = n;
    found += solve(grid, limit - found, random);
    if (found >= limit) return found;
  }
  grid[spot] = 0;
  return found;
}

export function newPuzzle() {
  const grid = Array(81).fill(0);
  solve(grid, 1, true);
  let left = 81;
  for (const i of shuffle([...CELLS])) {
    if (left === GIVEN) break;
    const n = grid[i];
    grid[i] = 0;
    if (solve([...grid], 2) === 1) left--;
    else grid[i] = n;
  }
  return grid;
}

export default function create({ canvas, tone, signal, setScore, finish }) {
  let w = 0, h = 0, cell = 0, left = 0, top = 0, pad = 0;
  const given = newPuzzle();
  const grid = [...given];
  const notes = CELLS.map(() => new Set());
  const history = []; // [spot, number, notes]
  let picked = given.indexOf(0), noting = false, over = false, time = 0, shown = 0;

  const clashes = (i) => grid[i] && PEERS[i].some((p) => grid[p] === grid[i]);
  const used = (n) => grid.filter((v) => v === n).length;
  const TOOLS = ['Notes', 'Erase', 'Undo'];

  onTap(canvas, signal, (px, py) => {
    if (over) return;
    const x = Math.floor((px - left) / cell), y = Math.floor((py - top) / cell);
    if (x >= 0 && y >= 0 && x < 9 && y < 9) {
      picked = y * 9 + x;
      tone(420, 440, 0.04, 0.1);
    } else if (py >= pad - 4 && py < pad + 50 && x >= 0 && x < 9) {
      enter(x + 1);
    } else if (py >= pad + 50) {
      const tool = TOOLS[Math.floor(((px - left) / (cell * 9)) * 3)];
      if (tool === 'Notes') noting = !noting;
      if (tool === 'Erase') enter(0);
      if (tool === 'Undo') undo();
    }
  });
  addEventListener('keydown', (e) => { if (/^[0-9]$/.test(e.key) && !over) enter(Number(e.key)); }, { signal });

  function enter(n) {
    if (given[picked]) {
      tone(170, 140, 0.09, 0.14);
      return;
    }
    history.push([picked, grid[picked], new Set(notes[picked])]);
    if (n && noting) {
      grid[picked] = 0;
      if (!notes[picked].delete(n)) notes[picked].add(n);
    } else {
      grid[picked] = grid[picked] === n ? 0 : n; // the same number again clears it
      if (!n) notes[picked].clear();
    }
    tone(n ? 480 : 300, n ? 560 : 240, 0.06, 0.16);
    if (grid.includes(0) || CELLS.some(clashes)) return;
    over = true;
    [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.18, 0.2, 'triangle', i * 0.1));
    finish({ score: Math.max(1, shown), title: 'Solved!', hold: 1000 });
  }

  function undo() {
    const last = history.pop();
    if (!last) return;
    [picked, grid[last[0]], notes[last[0]]] = [last[0], last[1], last[2]];
    tone(360, 280, 0.07, 0.16);
  }

  return {
    resize(width, height) {
      w = width;
      h = height;
      cell = Math.min((w - 20) / 9, (h - 132) / 9);
      left = (w - cell * 9) / 2;
      const spare = h - cell * 9 - 104;
      top = spare * 0.35;
      pad = top + cell * 9 + spare * 0.35;
    },

    update(dt) {
      if (over) return;
      time += dt;
      if (Math.floor(time) !== shown) setScore(shown = Math.floor(time));
    },

    draw(g) {
      halftone(g, w, h, PINK);
      const size = cell * 9;
      box(g, left - 4, top - 4, size + 8, size + 8, WHITE, { shadow: 5 });
      for (const i of CELLS) {
        const x = left + (i % 9) * cell, y = top + Math.floor(i / 9) * cell;
        const same = grid[i] && grid[i] === grid[picked];
        const tint = over ? null : i === picked ? YELLOW : same ? '#ffd76b' : PEERS[picked].includes(i) ? '#fff3b8' : given[i] ? '#eeeeee' : null;
        if (tint) {
          g.fillStyle = tint;
          g.fillRect(x, y, cell, cell);
        }
        if (grid[i]) {
          text(g, String(grid[i]), x + cell / 2, y + cell / 2 + 1, cell * 0.74, { fill: clashes(i) ? '#d4142f' : given[i] ? INK : '#0a5cff' });
        } else {
          for (const n of notes[i]) {
            text(g, String(n), x + (((n - 1) % 3) + 0.5) * cell / 3, y + (Math.floor((n - 1) / 3) + 0.55) * cell / 3, cell * 0.32, { fill: '#444' });
          }
        }
      }
      for (let n = 0; n <= 9; n++) {
        const thick = n % 3 === 0;
        g.strokeStyle = thick ? INK : 'rgb(17 17 17 / .35)';
        g.lineWidth = thick ? 3.5 : 1.2;
        g.beginPath();
        g.moveTo(left + n * cell, top);
        g.lineTo(left + n * cell, top + size);
        g.moveTo(left, top + n * cell);
        g.lineTo(left + size, top + n * cell);
        g.stroke();
      }

      for (let n = 1; n <= 9; n++) {
        const spent = used(n) >= 9;
        box(g, left + (n - 1) * cell + 1.5, pad, cell - 3, 46, spent ? '#e8c3d2' : noting ? YELLOW : WHITE, { line: 3, shadow: spent ? 0 : 3 });
        text(g, String(n), left + (n - 0.5) * cell, pad + 24, noting ? 21 : 29, { fill: spent ? 'rgb(17 17 17 / .4)' : INK });
      }
      const wide = (size - 20) / 3;
      TOOLS.forEach((tool, n) => {
        const x = left + n * (wide + 10), on = tool === 'Notes' && noting;
        box(g, x, pad + 56, wide, 42, on ? YELLOW : WHITE, { shadow: on ? 0 : 4 });
        text(g, on ? 'Notes: on' : tool, x + wide / 2, pad + 78, 22);
      });
    },
  };
}
