// Nine Men's Morris. Place nine pieces each, then slide them along the lines.
// Three in a line (a mill) lets you take one of theirs.
import { INK, WHITE, GREEN, SKY, PLAYERS, halftone, disc, box, turnSigns, fitBoard } from '../js/comic.js';
import { onTap } from '../js/touch.js';

// The 24 points as [x, y] on a 7x7 grid, and the 16 lines of three.
const POINTS = [
  [0, 0], [3, 0], [6, 0], [1, 1], [3, 1], [5, 1], [2, 2], [3, 2], [4, 2], [0, 3], [1, 3], [2, 3],
  [4, 3], [5, 3], [6, 3], [2, 4], [3, 4], [4, 4], [1, 5], [3, 5], [5, 5], [0, 6], [3, 6], [6, 6],
];
const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], [9, 10, 11], [12, 13, 14], [15, 16, 17], [18, 19, 20], [21, 22, 23],
  [0, 9, 21], [3, 10, 18], [6, 11, 15], [1, 4, 7], [16, 19, 22], [8, 12, 17], [5, 13, 20], [2, 14, 23],
];
const NEXT = POINTS.map((_, i) => LINES.flatMap(([a, b, c]) => (i === b ? [a, c] : i === a || i === c ? [b] : [])));
const DULL = 60; // moves in a row with no mill: a draw

export default function create({ canvas, tone, cheer, signal, first, finish }) {
  let w = 0, h = 0, cell = 0, left = 0, top = 0;
  const board = Array(24).fill(-1), hand = [9, 9];
  let turn = first, picked = -1, taking = false, last = -1, dull = 0, winner = -1, over = false;

  const men = (p) => board.filter((o) => o === p).length;
  const inMill = (i) => LINES.some((l) => l.includes(i) && l.every((n) => board[n] === board[i]));
  const flying = (p) => !hand[p] && men(p) === 3;
  const targets = (i) => (flying(board[i]) ? POINTS.map((_, n) => n) : NEXT[i]).filter((n) => board[n] === -1);
  const canMove = (p) => hand[p] > 0 || board.some((o, i) => o === p && targets(i).length);
  const takeable = () => {
    const theirs = board.flatMap((o, i) => (o === 1 - turn ? [i] : []));
    const loose = theirs.filter((i) => !inMill(i));
    return loose.length ? loose : theirs;
  };

  onTap(canvas, signal, (px, py) => {
    if (over) return;
    const x = (px - left) / cell - 0.5, y = (py - top) / cell - 0.5;
    let spot = -1, near = 0.75;
    POINTS.forEach(([a, b], i) => {
      const d = Math.hypot(a - x, b - y);
      if (d < near) [spot, near] = [i, d];
    });
    if (spot < 0) return;
    if (taking) {
      if (!takeable().includes(spot)) return;
      board[spot] = -1;
      taking = false;
      tone(500, 160, 0.16, 0.25);
      endTurn();
    } else if (hand[turn]) {
      if (board[spot] !== -1) return;
      hand[turn]--;
      arrive(spot);
    } else if (board[spot] === turn) {
      picked = spot === picked ? -1 : spot;
      tone(420, 460, 0.05, 0.12);
    } else if (picked >= 0 && targets(picked).includes(spot)) {
      board[picked] = -1;
      picked = -1;
      dull++;
      arrive(spot);
    }
  });

  function arrive(spot) {
    board[spot] = turn;
    last = spot;
    tone(300, 250, 0.08, 0.22);
    if (inMill(spot)) {
      taking = true;
      dull = 0;
      tone(523, 784, 0.16, 0.22);
    } else {
      endTurn();
    }
  }

  function endTurn() {
    const them = 1 - turn;
    if ((!hand[them] && men(them) < 3) || !canMove(them)) {
      over = true;
      winner = turn;
      cheer();
      finish({ winner, hold: 1600 });
    } else if (dull >= DULL) {
      over = true;
      winner = null;
      finish({ winner, hold: 1400 });
    } else {
      turn = them;
    }
  }

  return {
    resize(width, height) {
      [w, h] = [width, height];
      ({ cell, left, top } = fitBoard(w, h, 7, 7));
    },
    update() {},
    draw(g) {
      halftone(g, w, h, SKY);
      const size = cell * 7, at = (i) => [left + (POINTS[i][0] + 0.5) * cell, top + (POINTS[i][1] + 0.5) * cell];
      box(g, left - 5, top - 5, size + 10, size + 10, '#ffe2b8', { line: 5, shadow: 6 });
      g.strokeStyle = INK;
      g.lineWidth = 4;
      g.beginPath();
      for (const [a, , c] of LINES) {
        g.moveTo(...at(a));
        g.lineTo(...at(c));
      }
      g.stroke();
      const go = !over && picked >= 0 ? targets(picked) : [];
      const take = !over && taking ? takeable() : [];
      board.forEach((o, i) => {
        const [x, y] = at(i);
        if (o < 0) {
          disc(g, x, y, go.includes(i) ? cell * 0.24 : 8, go.includes(i) ? GREEN : INK, { line: 3 });
          return;
        }
        if (i === picked || take.includes(i)) disc(g, x, y, cell * 0.46, i === picked ? GREEN : WHITE, { line: 0 });
        disc(g, x, y, cell * 0.38, PLAYERS[o], { line: 3.5, shadow: 2 });
        if (i === last) disc(g, x, y, cell * 0.09, INK, { line: 0 });
      });
      const words = (p) => {
        if (over) return winner === null ? 'Draw!' : p === winner ? 'You got it!' : 'So close';
        if (p !== turn) return 'Wait';
        return taking ? 'Take one!' : hand[p] ? `Place  ${hand[p]}` : flying(p) ? 'Jump anywhere' : 'Slide a piece';
      };
      turnSigns(g, w, h, top - 5, top + size + 11, winner === null ? -1 : turn, [0, 1].map(words));
    },
  };
}
