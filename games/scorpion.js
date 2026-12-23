// Scorpion solitaire. Build four runs from king to ace, each in one suit, on the
// table itself. Any face-up card can move, with everything on it.
import { PINK } from '../js/comic.js';
import { shuffledDeck } from '../js/cards.js';
import { solitaire } from '../js/solitaire.js';

export default function create(ctx) {
  const deck = shuffledDeck();
  const stock = { cards: deck.splice(0, 3), at: 6, tap: true };
  const table = Array.from({ length: 7 }, (_, at) => ({ cards: deck.splice(0, 7), at, table: true }));
  table.forEach(({ cards }, n) => cards.forEach((card, i) => { card.up = n > 3 || i > 2; }));

  const whole = ({ cards }) => !cards.length || (cards.length === 13 && cards[0].rank === 13
    && cards.every((c, i) => c.up && c.suit === cards[0].suit && c.rank === 13 - i));

  return solitaire(ctx, [stock, ...table], {
    columns: 7,
    color: PINK,
    canLift: () => true,
    fits(cards, pile) {
      if (!pile.table) return false;
      const under = pile.cards.at(-1), [card] = cards;
      return under ? under.suit === card.suit && card.rank === under.rank - 1 : card.rank === 13;
    },
    order: (pile, index) => table.filter((p) => p.cards.length || index),
    press(_, change) {
      if (!stock.cards.length) return;
      change();
      for (const pile of table.slice(0, 3)) {
        const card = stock.cards.pop();
        card.up = true;
        pile.cards.push(card);
      }
      ctx.tone(420, 300, 0.12, 0.18);
    },
    moved(from) {
      if (from.table && from.cards.length) from.cards.at(-1).up = true;
    },
    won: () => !stock.cards.length && table.every(whole),
  });
}
