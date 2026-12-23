// Go on a 9x9 board. Slide to line up a stone and let go to place it. Two
// passes in a row end the game, and everything still on the board counts.
import { INK, WHITE, SKY, PLAYERS, halftone, disc, box, turnSigns, fitBoard } from '../js/comic.js';

const N = 9, HEAD_START = 5.5; // points for whoever plays second

const near = (i) => [i % N ? i - 1 : -1, i % N < N - 1 ? i + 1 : -1, i - N, i + N].filter((s) => s >= 0 && s < N * N);

/** The connected group at `i`, and the colours (or -1 for empty) it touches. */
function group(board, i) {
  const spots = [i], touches = new Set();
  for (const s of spots) {
    for (const n of near(s)) {
      if (board[n] !== board[i]) touches.add(board[n]);
      else if (!spots.includes(n)) spots.push(n);
    }
  }
  return { spots, touches };
}

/** The board after a stone goes down, or null if it isn't allowed. */
export function place(board, i, player, seen) {
  if (board[i] !== -1) return null;
  const next = [...board];
  next[i] = player;
  for (const n of near(i)) {
    if (next[n] !== 1 - player) continue;
    const { spots, touches } = group(next, n);
    if (!touches.has(-1)) for (const s of spots) next[s] = -1;
  }
  if (!group(next, i).touches.has(-1) || seen.has(next.join())) return null;
  return next;
}

/** Who owns each point: stones, plus empty areas that touch one colour only. */
export function owners(board) {
  return board.map((p, i) => {
    if (p !== -1) return p;
    const { touches } = group(board, i);
    return touches.size === 1 ? [...touches][0] : -1;
  });
}

export default function create({ canvas, tone, cheer, signal, first, finish }) {
  let w = 0, h = 0, cell = 0, left = 0, top = 0;
  let board = Array(N * N).fill(-1), land = null;
  const seen = new Set([board.join()]);
  let turn = first, last = -1, passed = false, aim = null;

  const locate = (e) => {
    const area = canvas.getBoundingClientRect(), px = e.clientX - area.left, py = e.clientY - area.top;
    const x = Math.floor((px - left) / cell), y = Math.floor((py - top) / cell);
    const sign = turn ? py < top - 8 : py > top + cell * N + 8;
    return { spot: x < 0 || y < 0 || x >= N || y >= N ? -1 : y * N + x, sign: sign && Math.abs(px - w / 2) < 95 };
  };
  canvas.addEventListener('pointerdown', (e) => { if (!aim && !land) aim = { id: e.pointerId, ...locate(e), from: locate(e).sign }; }, { signal });
  canvas.addEventListener('pointermove', (e) => { if (aim?.id === e.pointerId) Object.assign(aim, locate(e)); }, { signal });
  canvas.addEventListener('pointercancel', (e) => { if (aim?.id === e.pointerId) aim = null; }, { signal });
  canvas.addEventListener('pointerup', (e) => {
    if (aim?.id !== e.pointerId) return;
    const { spot, sign, from } = aim;
    aim = null;
    if (from && sign) pass();
    else if (!from && spot >= 0) play(spot);
  }, { signal });

  function play(spot) {
    const next = place(board, spot, turn, seen);
    if (!next) {
      tone(150, 110, 0.12, 0.2);
      return;
    }
    const took = next.filter((p) => p === -1).length >= board.filter((p) => p === -1).length;
    tone(turn ? 392 : 330, took ? 700 : 280, took ? 0.2 : 0.08, 0.22);
    board = next;
    seen.add(board.join());
    last = spot;
    passed = false;
    turn = 1 - turn;
  }

  function pass() {
    tone(260, 200, 0.12, 0.2);
    if (!passed) {
      passed = true;
      turn = 1 - turn;
      return;
    }
    land = owners(board);
    const score = [0, 1].map((p) => land.filter((o) => o === p).length + (p === first ? 0 : HEAD_START));
    cheer();
    finish({ winner: score[0] > score[1] ? 0 : 1, score, hold: 2600 });
  }

  return {
    resize(width, height) {
      [w, h] = [width, height];
      ({ cell, left, top } = fitBoard(w, h, N, N, { side: 12 }));
    },
    update() {},
    draw(g) {
      halftone(g, w, h, SKY);
      const size = cell * N, at = (i) => [left + ((i % N) + 0.5) * cell, top + (Math.floor(i / N) + 0.5) * cell];
      box(g, left - 5, top - 5, size + 10, size + 10, '#ffd598', { line: 5, shadow: 6 });
      g.strokeStyle = 'rgb(17 17 17 / .65)';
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
      for (const i of [20, 24, 40, 56, 60]) disc(g, ...at(i), 4, INK, { line: 0 });
      board.forEach((p, i) => {
        if (p >= 0) disc(g, ...at(i), cell * 0.46, PLAYERS[p], { line: 3 });
        if (p >= 0 && i === last && !land) disc(g, ...at(i), cell * 0.12, INK, { line: 0 });
        if (land && p < 0 && land[i] >= 0) {
          const [x, y] = at(i);
          box(g, x - cell * 0.17, y - cell * 0.17, cell * 0.34, cell * 0.34, PLAYERS[land[i]], { line: 2.5 });
        }
      });
      if (aim?.spot >= 0 && !aim.from && board[aim.spot] === -1) {
        const [x, y] = at(aim.spot), ok = place(board, aim.spot, turn, seen);
        g.fillStyle = 'rgb(17 17 17 / .14)';
        g.fillRect(left, y - cell / 2, size, cell);
        g.fillRect(x - cell / 2, top, cell, size);
        disc(g, x, y, cell * 0.46, ok ? PLAYERS[turn] : '#999', { line: 3 });
        if (!ok) disc(g, x, y, cell * 0.16, WHITE, { line: 2 });
      }
      const words = (p) => (land ? 'Counting' : p !== turn ? (passed ? 'Passed' : 'Wait') : passed ? 'Pass to end' : 'Tap to pass');
      turnSigns(g, w, h, top - 5, top + size + 11, land ? -1 : turn, [0, 1].map(words));
    },
  };
}
