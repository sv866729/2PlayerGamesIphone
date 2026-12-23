// FreeCell. Every card is face up and nearly every deal can be won. The four
// spaces at the top left each hold one card.
import { SKY } from '../js/comic.js';
import { shuffledDeck, isRed } from '../js/cards.js';
import { solitaire, homePiles, fitsHome } from '../js/solitaire.js';

export default function create(ctx) {
  const cells = Array.from({ length: 4 }, (_, at) => ({ cards: [], at }));
  const homes = homePiles(4);
  const table = Array.from({ length: 8 }, (_, at) => ({ cards: [], at, table: true }));
  shuffledDeck().forEach((card, i) => {
    card.up = true;
    table[i % 8].cards.push(card);
  });

  const follows = (card, under) => isRed(card) !== isRed(under) && card.rank === under.rank - 1;
  /** A run moves one card at a time through the free spaces, so they limit its length. */
  const longest = (to) => {
    const free = cells.filter((p) => !p.cards.length).length;
    const empty = table.filter((p) => !p.cards.length && p !== to).length;
    return (free + 1) * 2 ** empty;
  };

  return solitaire(ctx, [...cells, ...homes, ...table], {
    columns: 8,
    color: SKY,
    canLift: (pile, index) => !pile.home
      && pile.cards.slice(index + 1).every((card, i) => follows(card, pile.cards[index + i])),

    fits(cards, pile) {
      if (pile.home) return fitsHome(cards, pile);
      if (!pile.table) return cards.length === 1 && !pile.cards.length;
      return cards.length <= longest(pile) && (!pile.cards.length || follows(cards[0], pile.cards.at(-1)));
    },

    order(pile, index) {
      const full = table.filter((p) => p.cards.length), empty = table.filter((p) => !p.cards.length);
      const spare = pile.table ? cells : [];
      return [...homes, ...full, ...(pile.table && index === 0 ? [] : empty), ...spare];
    },

    // Once no card lies on a lower one, everything can go straight home.
    solved: () => table.every(({ cards }) => cards.every((c, i) => !i || c.rank <= cards[i - 1].rank)),
  });
}
