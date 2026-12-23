// Pyramid solitaire. Remove pairs that add up to 13 until the pyramid is gone.
// Kings go on their own. The deck goes round as often as you like.
import { INK, WHITE, YELLOW, ORANGE, halftone, box, text } from '../js/comic.js';
import { shuffledDeck, drawCard, drawSlot } from '../js/cards.js';
import { stopwatch } from '../js/clock.js';
import { onTap } from '../js/touch.js';

const ROWS = 7;

export default function create({ canvas, tone, cheer, signal, setScore, finish }) {
  let w = 0, h = 0, cw = 0, ch = 0, step = 0, deckY = 0;
  const clock = stopwatch(setScore);
  const deck = shuffledDeck();
  deck.forEach((c) => { c.up = true; });
  const spots = []; // the pyramid: { row, col, card }, card null once removed
  for (let row = 0; row < ROWS; row++) for (let col = 0; col <= row; col++) spots.push({ row, col, card: deck.pop() });
  let stock = deck, waste = [], picked = null, over = false; // picked: a card
  const history = [];

  const at = (row, col) => spots[(row * (row + 1)) / 2 + col];
  const open = (s) => s.card && (s.row === ROWS - 1 || (!at(s.row + 1, s.col).card && !at(s.row + 1, s.col + 1).card));
  const place = (s) => [w / 2 + (s.col - s.row / 2) * (cw + 4) - cw / 2, 14 + s.row * step];

  const save = () => history.push([spots.map((s) => s.card), [...stock], [...waste]]);
  function remove(cards) {
    save();
    for (const s of spots) if (cards.includes(s.card)) s.card = null;
    waste = waste.filter((c) => !cards.includes(c));
    picked = null;
    tone(480, 720, 0.1, 0.2);
    if (spots.some((s) => s.card)) return;
    over = true;
    cheer();
    finish({ score: clock.seconds, title: 'You win!', hold: 900 });
  }

  function choose(card) {
    if (card.rank === 13) remove([card]);
    else if (picked && picked !== card && picked.rank + card.rank === 13) remove([picked, card]);
    else {
      picked = picked === card ? null : card;
      tone(420, 460, 0.05, 0.12);
    }
  }

  onTap(canvas, signal, (x, y) => {
    if (over) return;
    if (y > h - 60) {
      const last = history.pop();
      if (!last) return;
      last[0].forEach((card, i) => { spots[i].card = card; });
      [, stock, waste] = last;
      picked = null;
      tone(360, 280, 0.07, 0.16);
      return;
    }
    if (y > deckY - 6 && y < deckY + ch + 10) {
      if (x < w / 2) {
        if (!stock.length && !waste.length) return;
        save();
        if (stock.length) waste.push(stock.pop());
        else [stock, waste] = [waste.reverse(), []];
        picked = null;
        tone(420, 380, 0.05, 0.15);
      } else if (waste.length && x < w / 2 + cw + 20) choose(waste.at(-1));
      return;
    }
    const s = spots.findLast((it) => {
      const [cx, cy] = place(it);
      return open(it) && x > cx - 2 && x < cx + cw + 2 && y > cy && y < cy + ch;
    });
    if (s) choose(s.card);
  });

  const card = (g, c, x, y) => {
    if (c === picked) box(g, x - 4, y - 4, cw + 8, ch + 8, YELLOW, { line: 2.5 });
    drawCard(g, c, x, y, cw, ch);
  };

  return {
    resize(width, height) {
      [w, h] = [width, height];
      cw = Math.min((w - 16) / ROWS - 4, h * 0.11);
      ch = cw * 1.42;
      const room = h - 62 - ch - 34;
      step = Math.min(ch * 0.62, (room - ch - 14) / (ROWS - 1));
      deckY = 14 + step * (ROWS - 1) + ch + Math.max(12, (room - step * (ROWS - 1) - ch) * 0.45);
    },
    update(dt) { if (!over) clock.tick(dt); },
    draw(g) {
      halftone(g, w, h, ORANGE);
      for (const s of spots) {
        if (!s.card) continue;
        const [x, y] = place(s);
        card(g, s.card, x, y);
        if (!open(s)) {
          g.fillStyle = 'rgb(17 17 17 / .22)';
          g.beginPath();
          g.roundRect(x + 1, y + 1, cw - 2, ch - 2, cw * 0.12);
          g.fill();
        }
      }
      const sx = w / 2 - cw - 10, wx = w / 2 + 10;
      if (stock.length) drawCard(g, { ...stock.at(-1), up: false }, sx, deckY, cw, ch);
      else {
        drawSlot(g, sx, deckY, cw, ch);
        if (waste.length) text(g, 'Again', sx + cw / 2, deckY + ch / 2, cw * 0.34);
      }
      if (waste.length) card(g, waste.at(-1), wx, deckY);
      else drawSlot(g, wx, deckY, cw, ch);
      text(g, `${stock.length} left`, sx - 34, deckY + ch / 2, 19);
      const usable = history.length > 0 && !over;
      box(g, w / 2 - 75, h - 58, 150, 46, usable ? YELLOW : WHITE, { shadow: usable ? 5 : 0 });
      text(g, 'Undo', w / 2, h - 34, 27, { fill: usable ? INK : '#777' });
    },
  };
}
