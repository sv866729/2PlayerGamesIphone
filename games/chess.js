// Chess, with every rule: castling, en passant, promotion, and draws by
// stalemate, repetition, fifty quiet moves or too few pieces.
import { INK, WHITE, RED, GREEN, YELLOW, PLAYERS, halftone, box, shape, disc, turnSigns } from '../js/comic.js';
import { onTap } from '../js/touch.js';

const N = 8;
const PAWN = 1, KNIGHT = 2, BISHOP = 3, ROOK = 4, QUEEN = 5, KING = 6;
const TYPE = 7, SIDE = 8; // a piece is its type, plus 8 for player 1; 0 is empty
const typeOf = (p) => p & TYPE;
const owner = (p) => (p & SIDE ? 1 : 0);

const DIAGONAL = [[1, 1], [1, -1], [-1, 1], [-1, -1]], STRAIGHT = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const LEAPS = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
const REACH = { [KNIGHT]: LEAPS, [BISHOP]: DIAGONAL, [ROOK]: STRAIGHT, [QUEEN]: [...DIAGONAL, ...STRAIGHT], [KING]: [...DIAGONAL, ...STRAIGHT] };

/* ---------- Rules ---------- */
export function newGame(turn = 0) {
  const back = [ROOK, KNIGHT, BISHOP, QUEEN, KING, BISHOP, KNIGHT, ROOK];
  return {
    board: [
      ...back.map((t) => t + SIDE), ...Array(8).fill(PAWN + SIDE), ...Array(32).fill(0), ...Array(8).fill(PAWN), ...back,
    ],
    turn,
    // Corners whose rook, and its king, have never moved.
    corners: [0, 7, 56, 63],
    passant: -1, // the square a pawn just skipped
    quiet: 0,    // moves since a capture or pawn move
  };
}

function attacked(board, spot, by) {
  const x = spot % N, y = spot >> 3;
  const at = (cx, cy) => (cx >= 0 && cy >= 0 && cx < N && cy < N ? board[cy * N + cx] : 0);
  const mine = (p, ...types) => p && owner(p) === by && types.includes(typeOf(p));
  const pawnRow = y + (by === 0 ? 1 : -1);
  if (mine(at(x - 1, pawnRow), PAWN) || mine(at(x + 1, pawnRow), PAWN)) return true;
  if (LEAPS.some(([dx, dy]) => mine(at(x + dx, y + dy), KNIGHT))) return true;
  for (const [dirs, slider] of [[DIAGONAL, BISHOP], [STRAIGHT, ROOK]]) {
    for (const [dx, dy] of dirs) {
      if (mine(at(x + dx, y + dy), KING)) return true;
      let cx = x + dx, cy = y + dy;
      while (cx >= 0 && cy >= 0 && cx < N && cy < N && !board[cy * N + cx]) {
        cx += dx;
        cy += dy;
      }
      if (mine(at(cx, cy), slider, QUEEN)) return true;
    }
  }
  return false;
}

export const inCheck = ({ board }, player) => attacked(board, board.indexOf(KING + player * SIDE), 1 - player);

export function applyMove(game, { from, to, promote }) {
  const board = [...game.board];
  const piece = board[from], type = typeOf(piece);
  const capture = board[to] !== 0;
  board[to] = promote ? promote + (piece & SIDE) : piece;
  board[from] = 0;
  if (type === PAWN && to === game.passant) board[(from & ~7) + (to & 7)] = 0;
  if (type === KING && Math.abs(to - from) === 2) {
    const [corner, beside] = to > from ? [to + 1, to - 1] : [to - 2, to + 1];
    board[beside] = board[corner];
    board[corner] = 0;
  }
  const homes = type === KING ? (owner(piece) ? [0, 7] : [56, 63]) : [];
  return {
    board,
    turn: 1 - game.turn,
    corners: game.corners.filter((c) => c !== from && c !== to && !homes.includes(c)),
    passant: type === PAWN && Math.abs(to - from) === 16 ? (from + to) / 2 : -1,
    quiet: capture || type === PAWN ? 0 : game.quiet + 1,
  };
}

export function legalMoves(game) {
  const { board, turn } = game, moves = [];
  board.forEach((piece, from) => {
    if (!piece || owner(piece) !== turn) return;
    const x = from % N, y = from >> 3, type = typeOf(piece);
    const inside = (cx, cy) => cx >= 0 && cy >= 0 && cx < N && cy < N;
    if (type === PAWN) {
      const dy = turn === 0 ? -1 : 1;
      const add = (to) => {
        const last = (to >> 3) === (turn === 0 ? 0 : 7);
        for (const promote of last ? [QUEEN, ROOK, BISHOP, KNIGHT] : [0]) moves.push({ from, to, promote });
      };
      const ahead = from + dy * N;
      if (!board[ahead]) {
        add(ahead);
        if (y === (turn === 0 ? 6 : 1) && !board[ahead + dy * N]) add(ahead + dy * N);
      }
      for (const dx of [-1, 1]) {
        const to = ahead + dx;
        if (inside(x + dx, y + dy) && (to === game.passant || (board[to] && owner(board[to]) !== turn))) add(to);
      }
      return;
    }
    for (const [dx, dy] of REACH[type]) {
      for (let cx = x + dx, cy = y + dy; inside(cx, cy); cx += dx, cy += dy) {
        const to = cy * N + cx, there = board[to];
        if (!there || owner(there) !== turn) moves.push({ from, to, promote: 0 });
        if (there || type === KNIGHT || type === KING) break;
      }
    }
    if (type === KING && !attacked(board, from, 1 - turn)) {
      for (const [corner, dir] of [[y * N, -1], [y * N + 7, 1]]) {
        if (!game.corners.includes(corner) || (corner >> 3) !== (turn === 0 ? 7 : 0)) continue;
        let clear = true;
        for (let s = from + dir; s !== corner; s += dir) if (board[s]) clear = false;
        if (clear && !attacked(board, from + dir, 1 - turn)) moves.push({ from, to: from + dir * 2, promote: 0 });
      }
    }
  });
  return moves.filter((m) => !inCheck(applyMove(game, m), turn));
}

/** Neither side could ever checkmate: bare kings, or one lone knight or bishop. */
function tooFew(board) {
  const rest = board.filter((p) => p && typeOf(p) !== KING).map(typeOf);
  return !rest.length || (rest.length === 1 && (rest[0] === KNIGHT || rest[0] === BISHOP));
}

/* ---------- Pieces, drawn on a 24x24 grid ---------- */
const SHAPES = {
  [PAWN]: 'M12 3a4 4 0 0 1 2.5 7.2L16 17h2v4H6v-4h2l1.5-6.8A4 4 0 0 1 12 3z',
  [KNIGHT]: 'M7 21v-3c0-4 4-5 4-8l-4 2-2.5-2.5L9 5l1-3 3 2c5 1 6 6 5 14h1v3z',
  [BISHOP]: 'M12 2c1 0 1.5 1 1 2c3 2 4 5 4 7c0 2-1 3-2 4l1 3h2v3H6v-3h2l1-3c-1-1-2-2-2-4c0-2 1-5 4-7c-.5-1 0-2 1-2z',
  [ROOK]: 'M5 3h3v2h2.5V3h3v2H16V3h3v6l-2 2v6h2v4H5v-4h2v-6L5 9z',
  [QUEEN]: 'M2 6l5 5 1-8 4 7 4-7 1 8 5-5-3 11h1v4H4v-4h1z',
  [KING]: 'M10.5 1h3v2.5H16v3h-2.5V8c4-1 7.5 1 7.5 4c0 2-2 4-3 5h1v4H5v-4h1c-1-1-3-3-3-5c0-3 3.5-5 7.5-4V6.5H8v-3h2.5z',
};
const PATHS = Object.fromEntries(Object.entries(SHAPES).map(([type, d]) => [type, new Path2D(d)]));
const SLIDE = 0.16;

export default function create({ canvas, tone, signal, first, finish }) {
  let w = 0, h = 0, cell = 0, left = 0, top = 0;
  let game = newGame(first), moves = legalMoves(game);
  let picked = -1, choosing = null; // choosing: the four promotion moves on offer
  let last = null, slide = null, over = '', check = false;
  const seen = new Map();
  const position = () => `${game.board}|${game.turn}|${game.corners}|${game.passant}`;
  seen.set(position(), 1);

  const chooser = () => ({ size: 68, x: w / 2 - 136, y: h / 2 - 34 });

  onTap(canvas, signal, (px, py) => {
    if (over) return;
    if (choosing) {
      const { size, x, y } = chooser();
      const n = Math.floor((px - x) / size);
      const move = py >= y && py < y + size ? choosing[n] : null;
      choosing = null;
      if (move) play(move);
      return;
    }
    const x = Math.floor((px - left) / cell), y = Math.floor((py - top) / cell);
    if (x < 0 || y < 0 || x >= N || y >= N) return;
    const spot = y * N + x;
    const options = moves.filter((m) => m.from === picked && m.to === spot);
    if (options.length > 1) choosing = options;
    else if (options.length) play(options[0]);
    else {
      picked = moves.some((m) => m.from === spot) && spot !== picked ? spot : -1;
      if (picked >= 0) tone(420, 460, 0.05, 0.12);
    }
  });

  function play(move) {
    const before = game.board.filter(Boolean).length;
    game = applyMove(game, move);
    const took = game.board.filter(Boolean).length < before;
    tone(took ? 520 : 280, took ? 240 : 230, 0.09, 0.24);
    last = move;
    slide = { to: move.to, dx: (move.from % N) - (move.to % N), dy: (move.from >> 3) - (move.to >> 3), age: 0 };
    picked = -1;
    moves = legalMoves(game);
    check = inCheck(game, game.turn);
    const times = (seen.get(position()) ?? 0) + 1;
    seen.set(position(), times);
    if (!moves.length) over = check ? 'Checkmate!' : 'Stalemate';
    else if (times >= 3) over = 'Same 3 times';
    else if (game.quiet >= 100) over = '50 quiet moves';
    else if (tooFew(game.board)) over = 'Too few pieces';
    else if (check) tone(660, 880, 0.16, 0.2);
    if (!over) return;
    slide = null; // the loop stops now, so show the final board
    const mate = over === 'Checkmate!';
    if (mate) [523, 659, 784].forEach((f, i) => tone(f, f, 0.16, 0.2, 'triangle', i * 0.09));
    finish({ winner: mate ? 1 - game.turn : null, hold: 2200 });
  }

  // Each side's pieces face their own player.
  function drawPiece(g, piece, x, y, size) {
    g.save();
    g.translate(x, y);
    if (owner(piece)) g.rotate(Math.PI);
    shape(g, PATHS[typeOf(piece)], 0, 0, size, PLAYERS[owner(piece)], 1.8);
    g.restore();
  }

  return {
    resize(width, height) {
      w = width;
      h = height;
      cell = Math.min((w - 24) / N, (h - 180) / N);
      left = (w - cell * N) / 2;
      top = (h - cell * N) / 2;
    },

    update(dt) {
      if (slide && (slide.age += dt) >= SLIDE) slide = null;
    },

    draw(g) {
      halftone(g, w, h, GREEN);
      const size = cell * N;
      box(g, left - 5, top - 5, size + 10, size + 10, WHITE, { line: 5, shadow: 6 });
      const king = check ? game.board.indexOf(KING + game.turn * SIDE) : -1;
      for (let i = 0; i < N * N; i++) {
        const x = i % N, y = i >> 3, dark = (x + y) % 2 === 1;
        g.fillStyle = i === king ? '#ff9a3c' : i === picked ? '#5fd35f'
          : last && (i === last.from || i === last.to) ? (dark ? '#6fb4e8' : '#c4e6ff')
            : dark ? '#8a7bb0' : '#f4efff';
        g.fillRect(left + x * cell, top + y * cell, cell, cell);
      }
      const centre = (i) => [left + ((i % N) + 0.5) * cell, top + ((i >> 3) + 0.5) * cell];
      game.board.forEach((piece, i) => piece && slide?.to !== i && drawPiece(g, piece, ...centre(i), cell * 0.88));
      if (slide) {
        const part = 1 - slide.age / SLIDE, [x, y] = centre(slide.to);
        drawPiece(g, game.board[slide.to], x + slide.dx * part * cell, y + slide.dy * part * cell, cell * 0.88);
      }
      for (const to of new Set(moves.filter((m) => m.from === picked).map((m) => m.to))) {
        const [x, y] = centre(to);
        if (game.board[to]) {
          g.strokeStyle = '#2fae2f';
          g.lineWidth = 4;
          g.strokeRect(x - cell / 2 + 3, y - cell / 2 + 3, cell - 6, cell - 6);
        } else {
          disc(g, x, y, cell * 0.17, '#5fd35f', { line: 2 });
        }
      }

      if (choosing) {
        const { size: s, x, y } = chooser();
        box(g, x - 6, y - 6, s * 4 + 12, s + 12, WHITE, { line: 5, shadow: 6 });
        choosing.forEach((m, n) => drawPiece(g, m.promote + game.turn * SIDE, x + (n + 0.5) * s, y + s / 2, s * 0.85));
      }
      const words = (p) => {
        if (over) return over;
        if (p !== game.turn) return 'Wait';
        return choosing ? 'Pick a piece' : check ? 'Check!' : 'Your turn';
      };
      turnSigns(g, w, h, top - 5, top + size + 11, over ? (over === 'Checkmate!' ? 1 - game.turn : -1) : game.turn, [0, 1].map(words));
    },
  };
}
