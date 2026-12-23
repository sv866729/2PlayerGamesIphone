// Five in a Row. Slide to line up your piece and let go to place it.
import { INK, WHITE, ORANGE, PLAYERS, halftone, disc, box, turnSigns, fitBoard } from '../js/comic.js';

const N = 11, LINES = [[1, 0], [0, 1], [1, 1], [1, -1]];

export function lineOfFive(board, spot) {
  const x = spot % N, y = Math.floor(spot / N), player = board[spot];
  for (const [dx, dy] of LINES) {
    const run = [spot];
    for (const way of [1, -1]) {
      for (let n = 1; ; n++) {
        const cx = x + dx * n * way, cy = y + dy * n * way;
        if (cx < 0 || cy < 0 || cx >= N || cy >= N || board[cy * N + cx] !== player) break;
        run.push(cy * N + cx);
      }
    }
    if (run.length >= 5) return run;
  }
  return [];
}

export default function create({ canvas, tone, cheer, signal, first, finish }) {
  let w = 0, h = 0, cell = 0, left = 0, top = 0;
  const board = Array(N * N).fill(-1);
  let turn = first, last = -1, line = [], over = false;
  let aim = null; // { id, spot }

  const spotAt = (e) => {
    const area = canvas.getBoundingClientRect();
    const x = Math.floor((e.clientX - area.left - left) / cell), y = Math.floor((e.clientY - area.top - top) / cell);
    return x < 0 || y < 0 || x >= N || y >= N ? -1 : y * N + x;
  };
  canvas.addEventListener('pointerdown', (e) => { if (!aim && !over) aim = { id: e.pointerId, spot: spotAt(e) }; }, { signal });
  canvas.addEventListener('pointermove', (e) => { if (aim?.id === e.pointerId) aim.spot = spotAt(e); }, { signal });
  canvas.addEventListener('pointercancel', (e) => { if (aim?.id === e.pointerId) aim = null; }, { signal });
  canvas.addEventListener('pointerup', (e) => {
    if (aim?.id !== e.pointerId) return;
    const { spot } = aim;
    aim = null;
    if (over || spot < 0 || board[spot] !== -1) return;
    board[spot] = turn;
    last = spot;
    tone(turn ? 392 : 330, turn ? 330 : 280, 0.08, 0.22);
    line = lineOfFive(board, spot);
    if (line.length || !board.includes(-1)) {
      over = true;
      if (line.length) cheer();
      finish({ winner: line.length ? turn : null, hold: 1600 });
      return;
    }
    turn = 1 - turn;
  }, { signal });

  return {
    resize(width, height) {
      [w, h] = [width, height];
      ({ cell, left, top } = fitBoard(w, h, N, N, { side: 12 }));
    },
    update() {},
    draw(g) {
      halftone(g, w, h, ORANGE);
      const size = cell * N, at = (i) => [left + ((i % N) + 0.5) * cell, top + (Math.floor(i / N) + 0.5) * cell];
      box(g, left - 5, top - 5, size + 10, size + 10, '#ffe2b8', { line: 5, shadow: 6 });
      g.strokeStyle = 'rgb(17 17 17 / .6)';
      g.lineWidth = 1.8;
      g.beginPath();
      for (let n = 0; n < N; n++) {
        const p = (n + 0.5) * cell;
        g.moveTo(left + cell / 2, top + p);
        g.lineTo(left + size - cell / 2, top + p);
        g.moveTo(left + p, top + cell / 2);
        g.lineTo(left + p, top + size - cell / 2);
      }
      g.stroke();
      board.forEach((p, i) => {
        if (p < 0) return;
        disc(g, ...at(i), cell * 0.44, PLAYERS[p], { line: 3 });
        if (line.includes(i)) disc(g, ...at(i), cell * 0.2, WHITE, { line: 2.5 });
        else if (i === last) disc(g, ...at(i), cell * 0.09, INK, { line: 0 });
      });
      if (aim?.spot >= 0 && board[aim.spot] === -1) {
        const [x, y] = at(aim.spot);
        g.fillStyle = 'rgb(17 17 17 / .14)';
        g.fillRect(left, y - cell / 2, size, cell);
        g.fillRect(x - cell / 2, top, cell, size);
        disc(g, x, y, cell * 0.44, PLAYERS[turn], { line: 3 });
      }
      const words = (p) => (over ? (line.length ? (p === turn ? 'Five!' : 'So close') : 'Board full') : p === turn ? 'Your turn' : 'Wait');
      turnSigns(g, w, h, top - 5, top + size + 11, over && !line.length ? -1 : turn, [0, 1].map(words));
    },
  };
}
