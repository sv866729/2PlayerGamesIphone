// Mancala (Kalah rules). Pick up one of your pits and drop a stone in each pit
// that follows. End in your store to go again.
import { INK, WHITE, GREEN, SKY, PURPLE, ORANGE, RED, YELLOW, PLAYERS, halftone, disc, text, turnSigns } from '../js/comic.js';
import { onTap } from '../js/touch.js';

const PACE = 0.17; // seconds per stone
// Pits 0-5 and store 6 belong to player 0, pits 7-12 and store 13 to player 1.
export const store = (player) => (player === 0 ? 6 : 13);
const ownPit = (player, i) => (player === 0 ? i < 6 : i > 6 && i < 13);
export const newBoard = () => [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0];
export const following = (i, player) => { // the next pit, skipping the other player's store
  const next = (i + 1) % 14;
  return next === store(1 - player) ? (next + 1) % 14 : next;
};

/** After the last stone lands in `end`: any capture, then whose turn it is. */
export function settle(board, player, end) {
  let captured = 0;
  if (ownPit(player, end) && board[end] === 1 && board[12 - end] > 0) {
    captured = board[12 - end] + 1;
    board[12 - end] = board[end] = 0;
    board[store(player)] += captured;
  }
  const empty = [0, 1].some((p) => board.every((n, i) => !ownPit(p, i) || !n));
  if (empty) {
    board.forEach((n, i) => {
      if (i === 6 || i === 13) return;
      board[store(i < 6 ? 0 : 1)] += n;
      board[i] = 0;
    });
  }
  return { captured, over: empty, turn: end === store(player) ? player : 1 - player };
}

export default function create({ canvas, tone, cheer, signal, first, finish }) {
  let w = 0, h = 0, cw = 0, left = 0, middle = 0, tall = 0;
  const board = newBoard();
  let turn = first, over = false, hand = 0, at = -1, wait = 0, took = '', again = false;

  const place = (i) => {
    if (i === 6) return [left + 7.5 * cw, middle];
    if (i === 13) return [left + 0.5 * cw, middle];
    return i < 6 ? [left + (i + 1.5) * cw, middle + tall / 4] : [left + (13.5 - i) * cw, middle - tall / 4];
  };

  onTap(canvas, signal, (px, py) => {
    if (over || hand || Math.abs(py - middle) > tall / 2) return;
    const col = Math.floor((px - left) / cw);
    if (col < 1 || col > 6) return;
    const i = py > middle ? col - 1 : 13 - col;
    if (!ownPit(turn, i) || !board[i]) return;
    hand = board[i];
    board[i] = 0;
    at = i;
    wait = PACE;
    took = '';
    again = false;
  });

  return {
    resize(width, height) {
      [w, h] = [width, height];
      cw = (w - 24) / 8;
      left = 12;
      middle = h / 2;
      tall = Math.min(cw * 5.4, h - 190);
    },

    update(dt) {
      if (!hand || (wait -= dt) > 0) return;
      wait = PACE;
      at = following(at, turn);
      board[at]++;
      hand--;
      tone(at === store(turn) ? 620 : 380, at === store(turn) ? 700 : 340, 0.06, 0.2);
      if (hand) return;
      const end = settle(board, turn, at);
      if (end.captured) {
        took = `Took ${end.captured}!`;
        tone(523, 880, 0.18, 0.22);
      } else {
        again = end.turn === turn;
      }
      if (end.over) {
        over = true;
        const score = [board[6], board[13]];
        cheer();
        finish({ winner: score[0] === score[1] ? null : score[0] > score[1] ? 0 : 1, score, hold: 1600 });
      } else {
        turn = end.turn;
      }
    },

    draw(g) {
      halftone(g, w, h, GREEN);
      g.beginPath();
      g.roundRect(left - 2, middle - tall / 2 + 6, cw * 8 + 10, tall + 4, 26);
      g.fillStyle = INK;
      g.fill();
      g.beginPath();
      g.roundRect(left - 4, middle - tall / 2, cw * 8 + 8, tall, 26);
      g.fillStyle = '#d99a5b';
      g.fill();
      g.strokeStyle = INK;
      g.lineWidth = 5;
      g.stroke();
      const stones = [RED, YELLOW, SKY, PURPLE, WHITE, ORANGE];
      board.forEach((n, i) => {
        const [x, y] = place(i), isStore = i === 6 || i === 13;
        const pw = cw * 0.86, ph = isStore ? tall * 0.82 : tall * 0.4;
        g.beginPath();
        g.roundRect(x - pw / 2, y - ph / 2, pw, ph, pw / 2);
        g.fillStyle = isStore ? PLAYERS[i === 6 ? 0 : 1] : '#8d5a2b';
        g.fill();
        g.strokeStyle = !over && !hand && ownPit(turn, i) && n ? WHITE : INK;
        g.lineWidth = 3.5;
        g.stroke();
        const shown = Math.min(n, isStore ? 24 : 15), wide = 3;
        for (let k = 0; k < shown; k++) {
          const row = Math.floor(k / wide), rows = Math.ceil(shown / wide), count = Math.min(wide, shown - row * wide);
          disc(g, x + ((k % wide) - (count - 1) / 2) * cw * 0.23, y + (row - (rows - 1) / 2) * cw * 0.23, cw * 0.125, stones[(k * 7 + i) % 6], { line: 1.6 });
        }
        // Counts sit at each pit's outer edge, facing its owner.
        const mine = i <= 6 ? 0 : 1;
        text(g, String(n), x, y + (mine ? -1 : 1) * (ph / 2 - 13), 22, { fill: WHITE, outline: 5, turn: mine ? Math.PI : 0 });
      });
      if (hand) text(g, `${hand} in hand`, w / 2, middle, 22, { fill: WHITE, outline: 6, turn: turn ? Math.PI : 0 });
      const words = (p) => (over ? 'Stones' : p !== turn ? took || 'Wait' : again && !hand ? 'Go again!' : 'Your turn');
      turnSigns(g, w, h, middle - tall / 2, middle + tall / 2, over ? -1 : turn, [0, 1].map((p) => `${words(p)}  ${board[store(p)]}`));
    },
  };
}
