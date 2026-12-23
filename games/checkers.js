// Checkers. Tap a piece, then where it goes. If you can jump, you must, and a
// piece keeps jumping while it can. Reach the far side to make a king.
import { INK, WHITE, PURPLE, YELLOW, GREEN, PLAYERS, halftone, disc, box, shape, turnSigns } from '../js/comic.js';
import { onTap } from '../js/touch.js';

const N = 8, SLIDE = 0.14;
const DULL = 80; // turns in a row without a jump or a plain piece moving: a draw
const CROWN = new Path2D('M2 20V6l6 5 4-8 4 8 6-5v14z');

export function newBoard() {
  return Array.from({ length: N * N }, (_, i) => {
    const y = Math.floor(i / N), dark = (i + y) % 2 === 1;
    if (!dark || (y > 2 && y < 5)) return null;
    return { player: y < 3 ? 1 : 0, king: false };
  });
}

/** Every legal step for a player; `only` limits it to one piece (mid-jump). */
export function legalMoves(board, player, only = -1) {
  const steps = [], jumps = [];
  board.forEach((piece, from) => {
    if (piece?.player !== player || (only >= 0 && from !== only)) return;
    const x = from % N, y = Math.floor(from / N);
    const forward = player === 0 ? -1 : 1;
    for (const dy of piece.king ? [-1, 1] : [forward]) {
      for (const dx of [-1, 1]) {
        const at = (n) => (x + dx * n >= 0 && x + dx * n < N && y + dy * n >= 0 && y + dy * n < N ? (y + dy * n) * N + x + dx * n : -1);
        const near = at(1), far = at(2);
        if (near >= 0 && !board[near]) steps.push({ from, to: near, over: -1 });
        else if (far >= 0 && board[near].player !== player && !board[far]) jumps.push({ from, to: far, over: near });
      }
    }
  });
  return jumps.length || only >= 0 ? jumps : steps;
}

/** Make a move. True if the same piece must jump again. */
export function applyMove(board, { from, to, over }) {
  const piece = board[from];
  board[from] = null;
  board[to] = piece;
  if (over >= 0) board[over] = null;
  const crowned = !piece.king && Math.floor(to / N) === (piece.player === 0 ? 0 : N - 1);
  if (crowned) piece.king = true; // being crowned ends the turn
  return over >= 0 && !crowned && legalMoves(board, piece.player, to).length > 0;
}

export default function create({ canvas, tone, signal, first, finish }) {
  let w = 0, h = 0, cell = 0, left = 0, top = 0;
  const board = newBoard();
  let turn = first, moves = legalMoves(board, turn);
  let picked = -1, chain = false, dull = 0, winner = -1, over = false;
  let slide = null; // { to, dx, dy, age }

  onTap(canvas, signal, (px, py) => {
    const x = Math.floor((px - left) / cell), y = Math.floor((py - top) / cell);
    if (over || x < 0 || y < 0 || x >= N || y >= N) return;
    const spot = y * N + x;
    const move = moves.find((m) => m.from === picked && m.to === spot);
    if (move) play(move);
    else if (!chain) {
      picked = moves.some((m) => m.from === spot) ? spot : -1;
      if (picked >= 0) tone(420, 460, 0.05, 0.12);
    }
  });

  function play(move) {
    const plain = !board[move.from].king;
    const again = applyMove(board, move);
    slide = { to: move.to, dx: (move.from % N) - (move.to % N), dy: Math.floor(move.from / N) - Math.floor(move.to / N), age: 0 };
    dull = plain || move.over >= 0 ? 0 : dull + 1;
    tone(move.over >= 0 ? 520 : 280, move.over >= 0 ? 240 : 230, 0.09, 0.24);
    chain = again;
    if (again) {
      picked = move.to;
      moves = legalMoves(board, turn, move.to);
      return;
    }
    picked = -1;
    const next = legalMoves(board, 1 - turn);
    if (!next.length || dull >= DULL) {
      over = true;
      winner = next.length ? null : turn;
      slide = null; // the loop stops now, so show the final board
      if (winner !== null) [523, 659, 784].forEach((f, i) => tone(f, f, 0.16, 0.2, 'triangle', i * 0.09));
      finish({ winner, hold: 1400 });
      return;
    }
    turn = 1 - turn;
    moves = next;
  }

  return {
    resize(width, height) {
      w = width;
      h = height;
      cell = Math.min((w - 28) / N, (h - 190) / N);
      left = (w - cell * N) / 2;
      top = (h - cell * N) / 2;
    },

    update(dt) {
      if (slide && (slide.age += dt) >= SLIDE) slide = null;
    },

    draw(g) {
      halftone(g, w, h, PURPLE);
      const size = cell * N;
      box(g, left - 5, top - 5, size + 10, size + 10, WHITE, { line: 5, shadow: 6 });
      const targets = moves.filter((m) => m.from === picked).map((m) => m.to);
      for (let i = 0; i < N * N; i++) {
        const y = Math.floor(i / N), x = i % N;
        if ((x + y) % 2 === 0) continue;
        g.fillStyle = targets.includes(i) ? GREEN : '#5b4a78';
        g.fillRect(left + x * cell, top + y * cell, cell, cell);
      }
      const canMove = new Set(over ? [] : moves.map((m) => m.from));
      const drawPiece = (piece, i) => {
        const part = slide?.to === i ? 1 - slide.age / SLIDE : 0;
        const x = left + ((i % N) + 0.5 + (part && slide.dx * part)) * cell;
        const y = top + (Math.floor(i / N) + 0.5 + (part && slide.dy * part)) * cell;
        const r = cell * 0.4;
        if (canMove.has(i)) disc(g, x, y, r + 3, i === picked ? GREEN : WHITE, { line: 0 });
        disc(g, x, y, r, PLAYERS[piece.player], { line: 3 });
        if (piece.king) {
          g.save();
          g.translate(x, y);
          if (piece.player === 1) g.rotate(Math.PI);
          shape(g, CROWN, 0, 0, r * 1.15, piece.player ? WHITE : YELLOW, 2.5);
          g.restore();
        } else {
          disc(g, x, y, r * 0.55, PLAYERS[piece.player], { line: 2 });
        }
      };
      board.forEach((piece, i) => piece && slide?.to !== i && drawPiece(piece, i));
      if (slide) drawPiece(board[slide.to], slide.to);

      const words = (p) => {
        if (over) return winner === null ? 'Draw!' : p === winner ? 'You got it!' : 'So close';
        if (p !== turn) return 'Wait';
        return chain ? 'Jump again!' : moves[0].over >= 0 ? 'You must jump' : 'Your turn';
      };
      turnSigns(g, w, h, top - 5, top + size + 11, winner === null ? -1 : turn, [0, 1].map(words));
    },
  };
}
