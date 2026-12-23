// Spider solitaire with two suits. Build runs from king down to ace in one suit
// and they leave the table. Eight runs win.
import { PURPLE } from '../js/comic.js';
import { shuffledDeck } from '../js/cards.js';
import { solitaire } from '../js/solitaire.js';

export default function create(ctx) {
  const homes = Array.from({ length: 8 }, (_, at) => ({ cards: [], at, home: true }));
  const stock = { cards: shuffledDeck([0, 0, 0, 0, 1, 1, 1, 1]), at: 9, tap: true };
  const table = Array.from({ length: 10 }, (_, at) => ({ cards: [], at, table: true }));
  for (let i = 0; i < 54; i++) table[i % 10].cards.push(stock.cards.pop());
  for (const pile of table) pile.cards.at(-1).up = true;

  const follows = (card, under) => card.suit === under.suit && card.rank === under.rank - 1;
  const run = (pile, index) => pile.cards[index].up && pile.cards.slice(index + 1).every((c, i) => c.up && follows(c, pile.cards[index + i]));

  function tidy(pile) {
    const from = pile.cards.length - 13;
    if (from >= 0 && pile.cards[from].rank === 13 && run(pile, from)) {
      homes.find((p) => !p.cards.length).cards.push(...pile.cards.splice(from));
      ctx.tone(523, 1047, 0.25, 0.22);
    }
    if (pile.cards.length) pile.cards.at(-1).up = true;
  }

  return solitaire(ctx, [...homes, stock, ...table], {
    columns: 10,
    color: PURPLE,
    canLift: (pile, index) => pile.table && run(pile, index),
    fits: (cards, pile) => pile.table && (!pile.cards.length || pile.cards.at(-1).rank === cards[0].rank + 1),
    order(pile, index) {
      const card = pile.cards[index], full = table.filter((p) => p.cards.length);
      const same = full.filter((p) => p.cards.at(-1).suit === card.suit);
      return [...same, ...full, ...(index ? table.filter((p) => !p.cards.length) : [])];
    },
    press(_, change) {
      if (!stock.cards.length || table.some((p) => !p.cards.length)) {
        ctx.tone(170, 140, 0.09, 0.14);
        return;
      }
      change();
      for (const pile of table) {
        const card = stock.cards.pop();
        card.up = true;
        pile.cards.push(card);
        tidy(pile);
      }
      ctx.tone(420, 300, 0.12, 0.18);
    },
    moved(from, to) {
      tidy(to);
      tidy(from);
    },
  });
}
