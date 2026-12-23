// Playing cards for the solitaire games.
import { INK, WHITE, BLUE, text, shape } from './comic.js';

// Suits alternate in colour: odd numbers are red.
export const SUITS = [
  'M12 2C5 9 2 11 2 15a5 5 0 0 0 9 3l-2 4h6l-2-4a5 5 0 0 0 9-3c0-4-3-6-10-13z',             // spade
  'M12 21C5 15 2 12 2 8a5 5 0 0 1 10-2a5 5 0 0 1 10 2c0 4-3 7-10 13z',                       // heart
  'M12 2a5 5 0 0 1 4.3 7.5A5 5 0 1 1 13 17l2 5H9l2-5a5 5 0 1 1-3.3-7.5A5 5 0 0 1 12 2z', // club
  'M12 1l8 11-8 11-8-11z',                                                                   // diamond
].map((d) => new Path2D(d));
const RANKS = [, 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
export const RED_INK = '#e0142f';

export const isRed = (card) => card.suit % 2 === 1;

/** Shuffled cards, each { suit: 0-3, rank: 1-13, up }. Two packs of two suits is [0, 0, 0, 0, 1, 1, 1, 1]. */
export function shuffledDeck(suits = [0, 1, 2, 3]) {
  const deck = [];
  for (const suit of suits) for (let rank = 1; rank <= 13; rank++) deck.push({ suit, rank, up: false });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function outline(g, x, y, w, h) {
  g.beginPath();
  g.roundRect(x, y, w, h, w * 0.12);
}

export function drawCard(g, card, x, y, w, h, { shadow = 0 } = {}) {
  if (shadow) {
    outline(g, x + shadow, y + shadow, w, h);
    g.fillStyle = 'rgb(17 17 17 / .55)';
    g.fill();
  }
  outline(g, x + 1, y + 1, w - 2, h - 2);
  g.fillStyle = card.up ? WHITE : BLUE;
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = 2.5;
  g.stroke();
  if (!card.up) {
    outline(g, x + w * 0.17, y + w * 0.17, w * 0.66, h - w * 0.34);
    g.strokeStyle = WHITE;
    g.lineWidth = 2;
    g.stroke();
    return;
  }
  const color = isRed(card) ? RED_INK : INK;
  text(g, RANKS[card.rank], x + w * 0.29, y + w * 0.27, w * 0.46, { fill: color });
  shape(g, SUITS[card.suit], x + w * 0.73, y + w * 0.25, w * 0.32, color, 0);
  shape(g, SUITS[card.suit], x + w * 0.5, y + h * 0.68, w * 0.56, color, 0);
}

/** An empty place for a pile, with an optional faint suit. */
export function drawSlot(g, x, y, w, h, suit = -1) {
  outline(g, x + 1, y + 1, w - 2, h - 2);
  g.fillStyle = 'rgb(17 17 17 / .1)';
  g.fill();
  g.strokeStyle = 'rgb(17 17 17 / .45)';
  g.lineWidth = 2.5;
  g.stroke();
  if (suit >= 0) shape(g, SUITS[suit], x + w / 2, y + h / 2, w * 0.5, 'rgb(17 17 17 / .3)', 0);
}
