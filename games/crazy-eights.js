// Crazy Eights. Match the suit or the number, eights are wild, and the first
// to empty their hand wins. The phone is passed over between turns.
import { INK, WHITE, YELLOW, PINK, PLAYERS, halftone, box, text, shape, face, curtain } from '../js/comic.js';
import { SUITS, RED_INK, shuffledDeck, drawCard, drawSlot, isRed } from '../js/cards.js';
import { onTap } from '../js/touch.js';

const HAND = 7, DRAWS = 3, COLS = 5, NAMES = ['Spades', 'Hearts', 'Clubs', 'Diamonds'];

export const fits = (card, rank, suit) => card.rank === 8 || card.rank === rank || card.suit === suit;

export default function create({ canvas, tone, cheer, signal, first, finish }) {
  let w = 0, h = 0, cw = 44, ch = 62;
  const deck = shuffledDeck();
  for (const card of deck) card.up = true;
  const hands = [0, 1].map(() => deck.splice(0, HAND));
  const start = deck.findIndex((c) => c.rank !== 8);
  const pile = deck.splice(start, 1);
  let suit = pile[0].suit, turn = first, phase = 'cover', draws = 0, passes = 0, wait = 0, news = '';
  const order = (a, b) => a.suit - b.suit || a.rank - b.rank;
  hands.forEach((hand) => hand.sort(order));

  const canPlay = () => hands[turn].some((c) => fits(c, pile.at(-1).rank, suit));
  const stock = () => {
    if (!deck.length && pile.length > 1) {
      deck.push(...pile.splice(0, pile.length - 1));
      deck.sort(() => Math.random() - 0.5);
    }
    return deck.length;
  };
  // Everything is laid out as the player whose turn it is sees it.
  const spots = () => {
    const hand = hands[turn], rows = Math.ceil(hand.length / COLS), y0 = h * 0.5 + 34;
    const step = Math.min(ch + 7, (h - 74 - ch - y0) / Math.max(1, rows - 1));
    return hand.map((_, i) => {
      const inRow = Math.min(COLS, hand.length - COLS * Math.floor(i / COLS));
      return [w / 2 + ((i % COLS) - inRow / 2) * (cw + 6) + 3, y0 + Math.floor(i / COLS) * step];
    });
  };
  const middle = () => ({ y: h * 0.27, bw: cw * 1.3, bh: ch * 1.3 });

  function next() {
    turn = 1 - turn;
    phase = 'cover';
    draws = 0;
  }
  function play(i) {
    const [card] = hands[turn].splice(i, 1);
    pile.push(card);
    suit = card.suit;
    passes = 0;
    tone(420, 640, 0.1, 0.22);
    if (!hands[turn].length) return end(turn);
    if (card.rank === 8) phase = 'suit';
    else rest('');
  }
  function rest(words) { // a moment to see what happened before the cover comes down
    news = words;
    phase = 'rest';
    wait = 0.8;
  }
  function end(winner) {
    phase = 'over';
    if (winner !== null) cheer();
    finish({ winner, hold: 1500 });
  }

  onTap(canvas, signal, (px, py) => {
    const [x, y] = turn ? [w - px, h - py] : [px, py];
    if (phase === 'cover') {
      phase = 'play';
      tone(500, 500, 0.05, 0.15);
    } else if (phase === 'suit') {
      const i = Math.floor((x - 14) / ((w - 28) / 4));
      if (i < 0 || i > 3 || y < h * 0.5 + 40 || y > h * 0.5 + 150) return;
      suit = i;
      tone(600, 800, 0.1, 0.2);
      rest(`They picked ${NAMES[suit].toLowerCase()}`);
    } else if (phase === 'play') {
      const { y: my, bw, bh } = middle();
      if (y < h * 0.5 && Math.abs(y - my) < bh / 2 + 12 && x < w / 2 + 6) return draw(x > w / 2 - bw - 34);
      const at = spots();
      for (let i = at.length - 1; i >= 0; i--) {
        if (x < at[i][0] - 3 || x > at[i][0] + cw + 3 || y < at[i][1] || y > at[i][1] + ch) continue;
        if (fits(hands[turn][i], pile.at(-1).rank, suit)) play(i);
        else tone(150, 110, 0.12, 0.2);
        return;
      }
    }
  });

  function draw(hit) {
    if (!hit) return;
    if (canPlay()) return void tone(150, 110, 0.12, 0.2);
    if (draws < DRAWS && stock()) {
      hands[turn].push(deck.pop());
      hands[turn].sort(order);
      draws++;
      tone(300, 420, 0.08, 0.2);
      return;
    }
    passes++;
    tone(260, 200, 0.12, 0.2);
    if (passes > 1 && !stock()) {
      const [a, b] = hands.map((x) => x.length);
      return end(a === b ? null : a < b ? 0 : 1);
    }
    rest('They passed');
  }

  return {
    resize(width, height) {
      [w, h] = [width, height];
      cw = Math.min(66, (w - 54) / COLS);
      ch = cw * 1.4;
    },
    update(dt) {
      if (phase === 'rest' && (wait -= dt) <= 0) next();
    },
    draw(g) {
      if (phase === 'cover') {
        curtain(g, w, h, turn, ['Your turn', news, 'Tap to see your cards'].filter(Boolean));
        return;
      }
      halftone(g, w, h, PINK);
      g.save();
      face(g, w, h, turn);
      const { y, bw, bh } = middle(), gap = 14, mine = phase === 'play', stuck = mine && !canPlay();
      box(g, w / 2 - 95, 16, 190, 40, PLAYERS[1 - turn], { shadow: 4 });
      text(g, `They have ${hands[1 - turn].length} card${hands[1 - turn].length > 1 ? 's' : ''}`, w / 2, 38, 22);
      if (stuck) {
        g.fillStyle = YELLOW;
        g.fillRect(w / 2 - bw - gap - 7, y - bh / 2 - 7, bw + 14, bh + 14);
      }
      if (deck.length) drawCard(g, { up: false }, w / 2 - bw - gap, y - bh / 2, bw, bh, { shadow: 4 });
      else drawSlot(g, w / 2 - bw - gap, y - bh / 2, bw, bh);
      if (stuck) {
        const more = draws < DRAWS && (deck.length || pile.length > 1);
        text(g, more ? 'DRAW' : 'PASS', w / 2 - gap - bw / 2, y - 8, 30, { fill: WHITE, outline: 7 });
        if (more) text(g, `${DRAWS - draws} left`, w / 2 - gap - bw / 2, y + 20, 18, { fill: WHITE, outline: 5 });
      }
      drawCard(g, pile.at(-1), w / 2 + gap, y - bh / 2, bw, bh, { shadow: 4 });
      const words = phase === 'over' ? (hands[turn].length ? 'No moves left' : 'All gone!')
        : phase === 'suit' ? 'Pick a suit' : stuck ? 'Nothing fits' : `Match ${NAMES[suit].toLowerCase()} or a ${[, 'ace', 2, 3, 4, 5, 6, 7, 8, 9, 10, 'jack', 'queen', 'king'][pile.at(-1).rank]}`.replace('a ace', 'an ace').replace('a 8', 'an 8');
      text(g, words, w / 2, h * 0.5 + 4, 27, { fill: WHITE, outline: 7 });
      if (phase === 'suit') {
        const wide = (w - 28) / 4;
        for (let i = 0; i < 4; i++) {
          box(g, 14 + i * wide + 4, h * 0.5 + 40, wide - 8, 100, WHITE, { shadow: 4 });
          drawSuit(g, i, 14 + (i + 0.5) * wide, h * 0.5 + 90);
        }
      } else {
        const at = spots();
        hands[turn].forEach((card, i) => {
          drawCard(g, card, ...at[i], cw, ch, { shadow: 2 });
          if (mine && !fits(card, pile.at(-1).rank, suit)) {
            g.fillStyle = 'rgb(17 17 17 / .28)';
            g.fillRect(at[i][0] + 2, at[i][1] + 2, cw - 4, ch - 4);
          }
        });
      }
      g.restore();
    },
  };

  function drawSuit(g, i, x, y) {
    const color = isRed({ suit: i }) ? RED_INK : INK;
    shape(g, SUITS[i], x, y - 10, 44, color, 0);
    text(g, NAMES[i], x, y + 32, 17, { fill: color });
  }
}
