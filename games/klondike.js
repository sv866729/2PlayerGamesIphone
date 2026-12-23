// Klondike solitaire, dealing one card at a time with no limit on redeals.
// Drag cards, or tap one to send it to the best place. Fastest win is the best.
import { ORANGE } from '../js/comic.js';
import { shuffledDeck, isRed } from '../js/cards.js';
import { solitaire, homePiles, fitsHome } from '../js/solitaire.js';

export default function create(ctx) {
  const stock = { cards: shuffledDeck(), at: 6, tap: true };
  const waste = { cards: [], at: 5 };
  const homes = homePiles(0);
  const table = Array.from({ length: 7 }, (_, at) => ({ cards: [], at, table: true }));
  table.forEach(({ cards }, n) => {
    for (let i = 0; i <= n; i++) cards.push(stock.cards.pop());
    cards.at(-1).up = true;
  });

  return solitaire(ctx, [stock, waste, ...homes, ...table], {
    columns: 7,
    color: ORANGE,
    canLift: (pile, index) => pile.table || index === pile.cards.length - 1,

    fits(cards, pile) {
      if (pile.home) return fitsHome(cards, pile);
      if (!pile.table) return false;
      const under = pile.cards.at(-1), [card] = cards;
      return under ? under.up && isRed(under) !== isRed(card) && card.rank === under.rank - 1 : card.rank === 13;
    },

    order(pile, index) {
      const full = table.filter((p) => p.cards.length), empty = table.filter((p) => !p.cards.length);
      // Moving a whole column to an empty one goes nowhere.
      return [...(pile.home ? [] : homes), ...full, ...(pile.table && index === 0 ? [] : empty)];
    },

    press(_, change) {
      if (!stock.cards.length && !waste.cards.length) return;
      change();
      if (stock.cards.length) {
        const card = stock.cards.pop();
        card.up = true;
        waste.cards.push(card);
        ctx.tone(420, 380, 0.05, 0.15);
      } else {
        while (waste.cards.length) {
          const card = waste.cards.pop();
          card.up = false;
          stock.cards.push(card);
        }
        ctx.tone(260, 330, 0.1, 0.15);
      }
    },

    moved(from) {
      if (from.table && from.cards.length) from.cards.at(-1).up = true;
    },

    // With every table card face up, and the deck free to cycle, the game is won.
    solved: () => table.every((pile) => pile.cards.every((c) => c.up)),
    loose: (pile) => (pile.table ? [pile.cards.length - 1] : [...pile.cards.keys()]),
    note: (pile) => (pile === stock && waste.cards.length ? 'Again' : ''),
  });
}
