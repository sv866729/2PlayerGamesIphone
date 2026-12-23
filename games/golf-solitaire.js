// Golf solitaire. Clear the table by playing cards one higher or lower than the
// last. Kings and aces join up. Turn the deck when stuck.
import { GREEN } from '../js/comic.js';
import { shuffledDeck } from '../js/cards.js';
import { solitaire } from '../js/solitaire.js';

export default function create(ctx) {
  const deck = shuffledDeck();
  const table = Array.from({ length: 7 }, (_, at) => ({ cards: deck.splice(0, 5), at, table: true }));
  const waste = { cards: deck.splice(0, 1), at: 3, home: true };
  const stock = { cards: deck, at: 6, tap: true };
  for (const pile of [waste, ...table]) for (const card of pile.cards) card.up = true;

  return solitaire(ctx, [stock, waste, ...table], {
    columns: 7,
    color: GREEN,
    canLift: (pile, index) => pile.table && index === pile.cards.length - 1,
    fits: ([card], pile) => pile === waste && [1, 12].includes(Math.abs(card.rank - waste.cards.at(-1).rank)),
    order: () => [waste],
    press(_, change) {
      if (!stock.cards.length) return;
      change();
      const card = stock.cards.pop();
      card.up = true;
      waste.cards.push(card);
      ctx.tone(420, 380, 0.05, 0.15);
    },
    won: () => table.every((p) => !p.cards.length),
    note: (pile) => (pile === stock ? 'None' : ''),
  });
}
