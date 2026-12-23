// Mahjong Solitaire. Match pairs of free tiles. A tile is free when nothing lies
// on it and its left or right side is open. Every deal can be won.
import { INK, WHITE, RED, YELLOW, BLUE, GREEN, PURPLE, ORANGE, SKY, halftone, disc, text, buttonRow, buttonAt } from '../js/comic.js';
import { stopwatch } from '../js/clock.js';
import { onTap } from '../js/touch.js';

const COLS = 8, ROWS = 8;
/** Our own layout: a rounded slab with a smaller one on top, and a row on that. */
const LAYOUT = [];
for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
  const edge = Math.min(x, COLS - 1 - x) + Math.min(y, ROWS - 1 - y);
  if (edge > 0) LAYOUT.push({ x, y, z: 0 });
}
for (let y = 1; y < 7; y++) for (let x = 2; x < 6; x++) if (!((y === 1 || y === 6) && (x === 2 || x === 5))) LAYOUT.push({ x, y, z: 1 });
for (let y = 3; y < 5; y++) for (let x = 3; x < 5; x++) LAYOUT.push({ x, y, z: 2 });
LAYOUT.pop();
LAYOUT.pop(); // leaves an even number: 60 + 20 + 2

export const isFree = (tile, tiles) => {
  const at = (x, y, z) => tiles.some((t) => t.x === x && t.y === y && t.z === z);
  return !at(tile.x, tile.y, tile.z + 1) && !(at(tile.x - 1, tile.y, tile.z) && at(tile.x + 1, tile.y, tile.z));
};

/** Give the tiles faces by taking them off in pairs, so the deal can be won. */
export function dress(tiles, faces) {
  for (let go = 0; go < 200; go++) {
    let left = [...tiles];
    const order = [...faces];
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    while (left.length) {
      const free = left.filter((t) => isFree(t, left));
      if (free.length < 2) break;
      const a = free.splice(Math.floor(Math.random() * free.length), 1)[0], b = free[Math.floor(Math.random() * free.length)];
      a.face = b.face = order.pop();
      left = left.filter((t) => t !== a && t !== b);
    }
    if (!left.length) return true;
  }
  return false; // the last few tiles are stacked: no order works
}

const COLORS = [RED, BLUE, GREEN, PURPLE, ORANGE, '#333333'];

export default function create({ canvas, tone, cheer, signal, setScore, finish }) {
  let w = 0, h = 0, tw = 0, th = 0, left = 0, top = 0;
  const clock = stopwatch(setScore);
  let tiles = LAYOUT.map((t) => ({ ...t })), picked = null, over = false, hint = [];
  dress(tiles, tiles.slice(tiles.length / 2).map((_, i) => i % 21));
  const history = [];
  const TOOLS = ['Undo', 'Hint', 'Shuffle'];

  const place = (t) => [left + t.x * tw - t.z * 4, top + t.y * th - t.z * 5];
  const pairs = () => {
    const free = tiles.filter((t) => isFree(t, tiles));
    for (const a of free) for (const b of free) if (a !== b && a.face === b.face) return [a, b];
    return [];
  };

  onTap(canvas, signal, (x, y) => {
    if (over) return;
    const tool = TOOLS[buttonAt(3, 14, h - 58, w - 28, 44, x, y)];
    hint = [];
    if (tool === 'Undo' && history.length) {
      tiles.push(...history.pop());
      tiles.sort((a, b) => a.z - b.z || a.y - b.y || a.x - b.x);
      picked = null;
      tone(360, 280, 0.07, 0.16);
    } else if (tool === 'Hint') hint = pairs();
    else if (tool === 'Shuffle') shuffle();
    if (tool) return;
    const t = tiles.findLast((it) => {
      const [tx, ty] = place(it);
      return x > tx && x < tx + tw && y > ty && y < ty + th;
    });
    if (!t) return;
    if (!isFree(t, tiles)) tone(170, 140, 0.09, 0.14);
    else if (picked && picked !== t && picked.face === t.face) {
      history.push([picked, t]);
      tiles = tiles.filter((it) => it !== t && it !== picked);
      picked = null;
      tone(480, 720, 0.1, 0.2);
      if (tiles.length) return;
      over = true;
      cheer();
      finish({ score: clock.seconds, title: 'You win!', hold: 900 });
    } else {
      picked = picked === t ? null : t;
      tone(420, 460, 0.05, 0.12);
    }
  });

  function shuffle() {
    const faces = tiles.map((t) => t.face).sort((a, b) => a - b).filter((_, i) => i % 2 === 0);
    const before = tiles.map((t) => t.face);
    if (dress(tiles, faces)) history.length = 0;
    else tiles.forEach((t, i) => { t.face = before[i]; });
    picked = null;
    tone(300, 520, 0.2, 0.18);
  }

  /** 21 faces: rings of dots, bars and big numbers, seven of each. */
  function face(g, n, x, y, s) {
    const kind = Math.floor(n / 7), value = (n % 7) + 1, color = COLORS[(n * 5) % 6];
    if (kind === 0) {
      const ring = value > 1 ? value - (value % 2 && value > 3 ? 1 : 0) : 0;
      for (let i = 0; i < ring; i++) {
        const a = (i / ring) * Math.PI * 2 - Math.PI / 2;
        disc(g, x + Math.cos(a) * s * 0.3, y + Math.sin(a) * s * 0.36, s * 0.13, color, { line: 1.8 });
      }
      if (value !== ring) disc(g, x, y, s * (value === 1 ? 0.28 : 0.13), color, { line: 1.8 });
    } else if (kind === 1) {
      const top2 = Math.ceil(value / 2);
      for (let i = 0; i < value; i++) {
        const row = i < top2 ? 0 : 1, count = row ? value - top2 : top2, k = row ? i - top2 : i;
        g.fillStyle = color;
        g.strokeStyle = INK;
        g.lineWidth = 1.6;
        g.beginPath();
        g.roundRect(x + (k - (count - 1) / 2) * s * 0.23 - s * 0.075, y + (value === 1 ? -0.22 : row ? 0.05 : -0.46) * s, s * 0.15, s * 0.41, s * 0.07);
        g.fill();
        g.stroke();
      }
    } else {
      text(g, 'ABCDEFG'[value - 1], x, y + 1, s * 0.95, { fill: color });
    }
  }

  return {
    resize(width, height) {
      [w, h] = [width, height];
      tw = Math.min((w - 24) / COLS, (h - 110) / ROWS / 1.28);
      th = tw * 1.28;
      left = (w - tw * COLS) / 2 + 2;
      top = (h - 66 - th * ROWS) / 2 + 6;
    },
    update(dt) { if (!over) clock.tick(dt); },
    draw(g) {
      halftone(g, w, h, SKY);
      for (const t of tiles) {
        const [x, y] = place(t), free = isFree(t, tiles);
        g.fillStyle = INK;
        g.beginPath();
        g.roundRect(x + 2, y + 3, tw, th, 6);
        g.fill();
        g.beginPath();
        g.roundRect(x + 0.5, y + 0.5, tw - 1, th - 1, 6);
        g.fillStyle = t === picked ? YELLOW : hint.includes(t) ? '#9df08b' : free ? WHITE : '#cfc8bb';
        g.fill();
        g.strokeStyle = INK;
        g.lineWidth = 2.2;
        g.stroke();
        face(g, t.face, x + tw / 2, y + th / 2, tw * 0.82);
      }
      if (!over && !pairs().length) text(g, 'No pairs left: shuffle or undo', w / 2, h - 82, 23, { fill: WHITE, outline: 7 });
      buttonRow(g, TOOLS, 14, h - 58, w - 28, 44, { off: history.length ? [] : [0] });
    },
  };
}
