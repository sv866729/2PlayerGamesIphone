// Dice for the board and dice games.
import { INK, WHITE, box, disc } from './comic.js';

const PIPS = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, 1], [-1, 1], [1, -1]],
  [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]]];

export const roll = () => 1 + Math.floor(Math.random() * 6);

/** Spots for 0-6, centred on (x, y) and spread across `size`. */
export function drawPips(g, n, x, y, size, r = size * 0.095) {
  for (const [a, b] of PIPS[n]) disc(g, x + a * size * 0.26, y + b * size * 0.26, r, INK, { line: 0 });
}

export function drawDie(g, n, x, y, size, { shadow = 5, fill = WHITE } = {}) {
  box(g, x - size / 2, y - size / 2, size, size, fill, { line: Math.min(5, size * 0.09), shadow });
  drawPips(g, n, x, y, size);
}
