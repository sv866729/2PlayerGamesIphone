// The card table behind every solitaire game: layout, dragging, tapping,
// gliding cards, undo, the clock and the finish. Each game supplies the rules.
import { INK, WHITE, YELLOW, halftone, box, text } from './comic.js';
import { drawCard, drawSlot } from './cards.js';

const DRAG = 7; // px a finger moves before a tap becomes a drag

/**
 * piles: [{ cards, at, table, suit, home }], last card on top. `at` is the
 *   column; `table` piles fan downwards, the rest sit in the top row.
 * rules:
 *   columns, color
 *   canLift(pile, index)          may this card, with those on top of it, move?
 *   fits(cards, pile, from)       may they land on this pile?
 *   order(pile, index)            piles to try, best first, when a card is tapped
 *   press(pile, change)           optional: handle a tap on a whole pile (a stock);
 *                                 call change() just before changing anything
 *   moved(from, to)               optional: after a move, such as turning a card up
 *   solved()                      optional: true once the rest plays itself out
 *   loose(pile)                   optional: indexes free to go home while it does
 *   won()                         optional: when that is not simply every card home
 *   note(pile)                    optional: words for an empty pile
 */
export function solitaire({ canvas, tone, signal, setScore, finish }, piles, rules) {
  const homes = piles.filter((p) => p.home);
  const total = piles.reduce((n, p) => n + p.cards.length, 0);
  const history = [];
  let w = 0, h = 0, cw = 0, ch = 0, bar = 0, tableTop = 0;
  const gap = rules.columns > 7 ? 4 : 5, top = 12;
  let time = 0, shown = 0, started = false, over = false, autoWait = 0;
  let press = null; // { id, x, y, dx, dy, pile, index, dragging, button }

  /* ---------- Where cards sit ---------- */
  const pileX = (pile) => gap + pile.at * (cw + gap);

  /** Top edge of each card in a table pile, squeezed so tall piles fit. */
  function fan(cards) {
    const room = bar - 10 - tableTop - ch;
    const steps = cards.slice(0, -1).map((c) => ch * (c.up ? 0.4 : 0.14));
    const squeeze = Math.min(1, room / (steps.reduce((a, b) => a + b, 0) || 1));
    let y = tableTop;
    return cards.map((_, i) => (i ? (y += steps[i - 1] * squeeze) : y));
  }

  function eachCard(visit) {
    for (const pile of piles) {
      const x = pileX(pile), ys = pile.table ? fan(pile.cards) : null;
      pile.cards.forEach((card, i) => visit(card, x, ys ? ys[i] : top, pile, i));
    }
  }

  /* ---------- Moves ---------- */
  function change() {
    started = true;
    history.push(piles.map((pile) => pile.cards.map((card) => [card, card.up])));
  }

  function undo() {
    const past = history.pop();
    if (!past) return;
    past.forEach((saved, i) => {
      piles[i].cards.length = 0;
      for (const [card, up] of saved) {
        card.up = up;
        piles[i].cards.push(card);
      }
    });
    tone(360, 280, 0.07, 0.16);
  }

  function move(from, index, to) {
    change();
    to.cards.push(...from.cards.splice(index));
    rules.moved?.(from, to);
    if (to.home) tone(520, 720, 0.1, 0.2);
    else tone(300, 250, 0.06, 0.2);
    checkWin();
  }

  function send(pile, index) {
    const cards = pile.cards.slice(index);
    const to = rules.order(pile, index).find((p) => p !== pile && rules.fits(cards, p, pile));
    if (to) move(pile, index, to);
    else tone(170, 140, 0.09, 0.14);
  }

  function checkWin() {
    if (over || !(rules.won?.() ?? homes.reduce((n, p) => n + p.cards.length, 0) === total)) return;
    over = true;
    eachCard((card, x, y) => Object.assign(card, { x, y }));
    [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.18, 0.2, 'triangle', i * 0.1));
    finish({ score: Math.max(1, shown), title: 'You win!', hold: 1000 });
  }

  function autoStep() {
    for (const pile of piles) {
      if (pile.home || !pile.cards.length) continue;
      for (const i of rules.loose?.(pile) ?? [pile.cards.length - 1]) {
        const card = pile.cards[i];
        const home = homes.find((p) => rules.fits([card], p, pile));
        if (!home) continue;
        pile.cards.splice(i, 1);
        card.up = true;
        home.cards.push(card);
        tone(440 + card.rank * 30, 480 + card.rank * 30, 0.06, 0.16);
        checkWin();
        return;
      }
    }
  }
  const solved = () => started && (rules.solved?.() ?? false);

  /* ---------- Touch ---------- */
  const place = (e) => {
    const area = canvas.getBoundingClientRect();
    return [e.clientX - area.left, e.clientY - area.top];
  };
  canvas.addEventListener('pointerdown', (e) => {
    if (press || over || solved()) return;
    const [x, y] = place(e);
    press = { id: e.pointerId, x, y, dx: 0, dy: 0, pile: null, index: -1, dragging: false, button: y >= bar };
    if (press.button) return;
    if (rules.press && y < top + ch + 6) {
      press.pile = piles.find((p) => !p.table && p.tap && x >= pileX(p) - gap / 2 && x <= pileX(p) + cw + gap) ?? null;
      if (press.pile) return;
    }
    eachCard((card, cx, cy, pile, i) => { // later cards lie on top, so the last hit wins
      if (card.up && x >= cx - gap / 2 && x <= cx + cw + gap / 2 && y >= cy && y <= cy + ch + 4) {
        press.pile = pile;
        press.index = i;
      }
    });
    if (press.index >= 0 && !rules.canLift(press.pile, press.index)) press.index = -1;
  }, { signal });
  canvas.addEventListener('pointermove', (e) => {
    if (press?.id !== e.pointerId) return;
    const [x, y] = place(e);
    press.dx = x - press.x;
    press.dy = y - press.y;
    if (press.index >= 0 && Math.hypot(press.dx, press.dy) > DRAG) press.dragging = true;
  }, { signal });
  canvas.addEventListener('pointerup', (e) => {
    if (press?.id !== e.pointerId) return;
    const { pile, index, dragging, button } = press;
    if (dragging) {
      const to = dropPile(pile, index);
      letGo();
      if (to) move(pile, index, to);
      return;
    }
    press = null;
    if (button) undo();
    else if (pile?.tap) {
      rules.press(pile, change);
      checkWin();
    }
    else if (index >= 0) send(pile, index);
  }, { signal });
  canvas.addEventListener('pointercancel', (e) => { if (press?.id === e.pointerId) letGo(); }, { signal });

  const lifted = (pile, i) => press?.dragging && pile === press.pile && i >= press.index;

  /** Leave dragged cards where the finger let go, so they glide from there. */
  function letGo() {
    eachCard((card, x, y, pile, i) => {
      if (lifted(pile, i)) Object.assign(card, { x: x + press.dx, y: y + press.dy });
    });
    press = null;
  }

  /** The legal pile that the dragged card covers most. */
  function dropPile(from, index) {
    const cards = from.cards.slice(index);
    let x = 0, y = 0;
    eachCard((c, cx, cy) => { if (c === cards[0]) [x, y] = [cx + press.dx, cy + press.dy]; });
    let best = null, most = 0;
    for (const pile of piles) {
      if (pile === from || !rules.fits(cards, pile, from)) continue;
      const px = pileX(pile), py = pile.table ? tableTop : top;
      const bottom = pile.table ? (fan(pile.cards).at(-1) ?? tableTop) + ch * 1.4 : top + ch;
      const wide = Math.min(x, px) + cw - Math.max(x, px);
      const tall = Math.min(y + ch, bottom) - Math.max(y, py);
      if (wide > 0 && tall > 0 && wide * tall > most) [best, most] = [pile, wide * tall];
    }
    return best;
  }

  return {
    resize(width, height) {
      w = width;
      h = height;
      cw = (w - gap * (rules.columns + 1)) / rules.columns;
      ch = Math.min(cw * 1.42, h * 0.16);
      tableTop = top + ch + 16;
      bar = h - 62;
      eachCard((card, x, y) => Object.assign(card, { x, y }));
    },

    update(dt) {
      const ease = 1 - Math.exp(-22 * dt);
      eachCard((card, x, y) => {
        card.x += (x - card.x) * ease;
        card.y += (y - card.y) * ease;
        if (Math.abs(card.x - x) + Math.abs(card.y - y) < 0.5) [card.x, card.y] = [x, y];
      });
      if (!started || over) return;
      time += dt;
      if (Math.floor(time) !== shown) setScore(shown = Math.floor(time));
      if (solved() && (autoWait -= dt) <= 0) {
        autoWait = 0.09;
        autoStep();
      }
    },

    draw(g) {
      halftone(g, w, h, rules.color);
      for (const pile of piles) {
        const y = pile.table ? tableTop : top;
        drawSlot(g, pileX(pile), y, cw, ch, pile.suit);
        const note = !pile.cards.length && rules.note?.(pile);
        if (note) text(g, note, pileX(pile) + cw / 2, y + ch / 2, cw * 0.34);
      }

      // Still cards first, then those gliding, then those under the finger.
      const gliding = [], dragged = [];
      eachCard((card, x, y, pile, i) => {
        if (lifted(pile, i)) dragged.push([card, x + press.dx, y + press.dy]);
        else if (card.x !== x || card.y !== y) gliding.push([card, card.x, card.y]);
        else if (pile.table || i >= pile.cards.length - 3) drawCard(g, card, x, y, cw, ch);
      });
      for (const [card, x, y] of gliding) drawCard(g, card, x, y, cw, ch);
      for (const [card, x, y] of dragged) drawCard(g, card, x, y, cw, ch, { shadow: 5 });

      const usable = history.length > 0 && !over;
      box(g, w / 2 - 75, bar + 4, 150, 46, usable ? YELLOW : WHITE, { shadow: usable ? 5 : 0 });
      text(g, 'Undo', w / 2, bar + 28, 27, { fill: usable ? INK : '#777' });
    },
  };
}

/** One home pile per suit, built up from the ace. */
export const homePiles = (firstColumn) => [0, 1, 2, 3].map((suit) => ({ cards: [], at: firstColumn + suit, suit, home: true }));
export const fitsHome = (cards, pile) => cards.length === 1 && cards[0].suit === pile.suit && cards[0].rank === pile.cards.length + 1;
