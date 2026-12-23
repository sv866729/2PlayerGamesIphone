// Dominoes. Match the numbers at either end of the line. First to play every
// tile wins; if nobody can go, the fewest dots left wins. Hands stay secret.
import { INK, WHITE, GREEN, YELLOW, SKY, PLAYERS, halftone, disc, text, box, curtain, face } from '../js/comic.js';
import { onTap } from '../js/touch.js';

const HAND = 7;
const PIPS = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, 1], [-1, 1], [1, -1]],
  [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]]];

export function newDeal() {
  const tiles = [];
  for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) tiles.push([a, b]);
  for (let i = tiles.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
  }
  return { hands: [tiles.splice(0, HAND), tiles.splice(0, HAND)], stock: tiles };
}

export default function create({ canvas, tone, cheer, signal, first, finish }) {
  let w = 0, h = 0;
  const { hands, stock } = newDeal();
  const line = []; // tiles turned so neighbours match: [[left, right], ...]
  let turn = first, hidden = true, picked = -1, passes = 0, over = false, news = '';

  const ends = () => (line.length ? [line[0][0], line.at(-1)[1]] : []);
  /** Which ends a tile fits: 0 for the left, 1 for the right. */
  const fits = (tile) => (line.length ? [0, 1].filter((e) => tile.includes(ends()[e])) : [1]);
  const canPlay = () => hands[turn].some((t) => fits(t).length);

  /* ---------- Layout, as seen by the player whose turn it is ---------- */
  const perRow = () => (hands[turn].length > 14 ? 9 : 7);
  function handSpot(i) {
    const n = perRow(), rows = Math.ceil(hands[turn].length / n), size = Math.min(44, (w - 20) / n - 5);
    const row = Math.floor(i / n), count = Math.min(n, hands[turn].length - row * n);
    return { x: w / 2 + ((i % n) - (count - 1) / 2) * (size + 5), y: h - 88 - (rows - row - 0.5) * (size * 2 + 6), size };
  }
  /** The line snakes back and forth, five tiles to a row. */
  function lineSpot(i) {
    const s = Math.min(34, (w - 36) / 10), row = Math.floor(i / 5), back = row % 2;
    const col = back ? 4 - (i % 5) : i % 5;
    return { x: w / 2 + (col - 2) * (s * 2 + 3), y: 74 + row * (s + 10), size: s, back };
  }
  const buttonY = () => h - 62;

  onTap(canvas, signal, (px, py) => {
    if (over) return;
    const [x, y] = turn ? [w - px, h - py] : [px, py];
    if (hidden) {
      hidden = false;
      return;
    }
    if (picked >= 0 && fits(hands[turn][picked]).length === 2 && Math.abs(y - endsY()) < 30) {
      play(picked, x < w / 2 ? 0 : 1);
      return;
    }
    if (Math.abs(y - buttonY() - 22) < 28 && Math.abs(x - w / 2) < 110 && !canPlay()) {
      drawOrPass();
      return;
    }
    const i = hands[turn].findIndex((_, n) => {
      const s = handSpot(n);
      return Math.abs(x - s.x) < s.size / 2 + 3 && Math.abs(y - s.y) < s.size + 3;
    });
    if (i < 0) return;
    const open = fits(hands[turn][i]);
    if (!open.length) tone(170, 140, 0.09, 0.14);
    else if (open.length === 1 || ends()[0] === ends()[1]) play(i, open.at(-1));
    else {
      picked = i === picked ? -1 : i;
      tone(420, 460, 0.05, 0.12);
    }
  });
  const endsY = () => { const s = handSpot(0); return s.y - s.size - 34; };

  function play(i, end) {
    const [[a, b]] = hands[turn].splice(i, 1);
    if (!line.length) line.push([a, b]);
    else if (end === 0) line.unshift(b === ends()[0] ? [a, b] : [b, a]);
    else line.push(a === ends()[1] ? [a, b] : [b, a]);
    tone(320, 240, 0.08, 0.25);
    passes = 0;
    news = '';
    if (!hands[turn].length) {
      endGame(turn);
      return;
    }
    next();
  }

  function drawOrPass() {
    if (stock.length) {
      hands[turn].push(stock.pop());
      tone(360, 420, 0.06, 0.16);
      return;
    }
    passes++;
    news = 'They had to pass';
    if (passes < 2) {
      next();
      return;
    }
    const dots = hands.map((hand) => hand.flat().reduce((a, b) => a + b, 0));
    endGame(dots[0] === dots[1] ? null : dots[0] < dots[1] ? 0 : 1);
  }

  function next() {
    turn = 1 - turn;
    picked = -1;
    hidden = true;
  }

  function endGame(winner) {
    over = true;
    if (winner !== null) cheer();
    finish({ winner, hold: 1800 });
  }

  function tile(g, x, y, s, [a, b], { flat = false, glow = null } = {}) {
    g.save();
    g.translate(x, y);
    if (flat) g.rotate(-Math.PI / 2);
    for (const [fill, dx] of [[INK, 3], [glow ?? WHITE, 0]]) {
      g.beginPath();
      g.roundRect(-s / 2 + dx, -s + dx, s, s * 2, s * 0.16);
      g.fillStyle = fill;
      g.fill();
    }
    g.strokeStyle = INK;
    g.lineWidth = 2.5;
    g.stroke();
    g.beginPath();
    g.moveTo(-s * 0.36, 0);
    g.lineTo(s * 0.36, 0);
    g.stroke();
    [[a, -s / 2], [b, s / 2]].forEach(([n, y0]) => {
      for (const [px, py] of PIPS[n]) disc(g, px * s * 0.26, y0 + py * s * 0.26, s * 0.095, INK, { line: 0 });
    });
    g.restore();
  }

  return {
    resize(width, height) { [w, h] = [width, height]; },
    update() {},
    draw(g) {
      if (hidden && !over) {
        curtain(g, w, h, turn, ['Your turn', news || 'Keep your tiles secret', 'Tap to see them']);
        return;
      }
      g.save();
      face(g, w, h, turn);
      halftone(g, w, h, SKY);
      text(g, `Them: ${hands[1 - turn].length} tiles`, w * 0.27, 26, 22);
      text(g, `To draw: ${stock.length}`, w * 0.76, 26, 22);
      if (!line.length) text(g, 'Play any tile', w / 2, 120, 30, { fill: WHITE, outline: 8 });
      line.forEach((t, i) => {
        const s = lineSpot(i), end = i === 0 || i === line.length - 1;
        tile(g, s.x, s.y, s.size, s.back ? [t[1], t[0]] : t, { flat: true, glow: end ? '#d5fbc9' : null });
      });
      hands[turn].forEach((t, i) => {
        const s = handSpot(i), ok = fits(t).length > 0;
        g.globalAlpha = ok || over ? 1 : 0.55;
        tile(g, s.x, s.y - (i === picked ? 8 : 0), s.size, t, { glow: i === picked ? YELLOW : null });
        g.globalAlpha = 1;
      });
      if (picked >= 0 && !over) {
        ends().forEach((n, e) => {
          box(g, w / 2 + (e ? 8 : -138), endsY() - 22, 130, 44, GREEN, { shadow: 4 });
          text(g, `${e ? 'Last' : 'First'}: ${n}`, w / 2 + (e ? 73 : -73), endsY() + 2, 23);
        });
      }
      const stuck = !over && !canPlay();
      box(g, w / 2 - 85, buttonY(), 170, 44, stuck ? YELLOW : PLAYERS[turn], { shadow: 5 });
      text(g, over ? 'All done' : stuck ? (stock.length ? 'Draw a tile' : 'Pass') : picked >= 0 ? 'Which end?' : 'Your turn', w / 2, buttonY() + 24, 25);
      g.restore();
    },
  };
}
