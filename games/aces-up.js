// Aces Up. Throw away any top card when a higher one of its suit is also on top.
// Finish with just the four aces.
import { SKY } from '../js/comic.js';
import { shuffledDeck } from '../js/cards.js';
import { solitaire } from '../js/solitaire.js';

export default function create(ctx) {
  const stock = { cards: shuffledDeck(), at: 0, tap: true };
  const gone = { cards: [], at: 4, home: true };
  const table = Array.from({ length: 4 }, (_, i) => ({ cards: [], at: i + 0.5, table: true }));
  const deal = () => {
    for (const pile of table) {
      const card = stock.cards.pop();
      card.up = true;
      pile.cards.push(card);
    }
  };
  deal();
  const worth = (card) => (card.rank === 1 ? 14 : card.rank);

  return solitaire(ctx, [stock, gone, ...table], {
    columns: 5,
    color: SKY,
    canLift: (pile, index) => pile.table && index === pile.cards.length - 1,
    fits([card], pile, from) {
      if (pile.table) return !pile.cards.length && from.cards.length > 1;
      return pile === gone && table.some((p) => p !== from && p.cards.at(-1)?.suit === card.suit && worth(p.cards.at(-1)) > worth(card));
    },
    order: () => [gone, ...table],
    press(_, change) {
      if (!stock.cards.length) return;
      change();
      deal();
      ctx.tone(420, 300, 0.12, 0.18);
    },
    won: () => gone.cards.length === 48,
    note: (pile) => (pile === stock ? 'None' : pile === gone ? 'Out' : ''),
  });
}
