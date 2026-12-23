// Yukon solitaire. No deck: any face-up card can move, with everything on it.
import { GREEN } from '../js/comic.js';
import { shuffledDeck, isRed } from '../js/cards.js';
import { solitaire, homePiles, fitsHome } from '../js/solitaire.js';

export default function create(ctx) {
  const deck = shuffledDeck(), homes = homePiles(3);
  const table = Array.from({ length: 7 }, (_, at) => ({ cards: [], at, table: true }));
  table.forEach(({ cards }, n) => {
    for (let i = 0; i < (n ? n + 5 : 1); i++) {
      const card = deck.pop();
      card.up = i >= n;
      cards.push(card);
    }
  });

  return solitaire(ctx, [...homes, ...table], {
    columns: 7,
    color: GREEN,
    canLift: (pile) => !pile.home,
    fits(cards, pile) {
      if (pile.home) return fitsHome(cards, pile);
      const under = pile.cards.at(-1), [card] = cards;
      return under ? isRed(under) !== isRed(card) && card.rank === under.rank - 1 : card.rank === 13;
    },
    order(pile, index) {
      const full = table.filter((p) => p.cards.length), empty = table.filter((p) => !p.cards.length);
      return [...homes, ...full, ...(index ? empty : [])];
    },
    moved(from) {
      if (from.table && from.cards.length) from.cards.at(-1).up = true;
    },
    solved: () => table.every(({ cards }) => cards.every((c, i) => c.up && (!i || c.rank <= cards[i - 1].rank))),
  });
}
