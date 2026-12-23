// Klondike solitaire, dealing one card at a time with no limit on redeals.
// Drag cards, or tap one to send it to the best place. Fastest win is the best.
import { INK, WHITE, YELLOW, ORANGE, halftone, box, text } from '../js/comic.js';
import { shuffledDeck, isRed, drawCard, drawSlot } from '../js/cards.js';

const DRAG = 7; // px a finger moves before a tap becomes a drag

export default function create({ canvas, tone, signal, setScore, finish }) {
  let w = 0, h = 0, cw = 0, ch = 0, gap = 0, top = 0, tableTop = 0, bar = 0;
  let time = 0, shown = 0, started = false, over = false, autoWait = 0;
  let press = null; // { id, x, y, card, pile, dragging, dx, dy }
  const history = [];

  // Every pile is an array of cards; the last card is on top.
  const stock = shuffledDeck(), waste = [];
  const homes = [[], [], [], []];
  const table = Array.from({ length: 7 }, () => []);
  const piles = [stock, waste, ...homes, ...table];
  table.forEach((pile, n) => {
    for (let i = 0; i <= n; i++) pile.push(stock.pop());
    pile.at(-1).up = true;
  });

  /* ---------- Where things go ---------- */
  const columnX = (n) => gap + n * (cw + gap);
  const pileX = (pile) => {
    if (pile === stock) return columnX(6);
    if (pile === waste) return columnX(5);
    const home = homes.indexOf(pile);
    return columnX(home >= 0 ? home : table.indexOf(pile));
  };

  /** Top edge of each card in a table pile, squeezed to fit tall piles. */
  function fan(pile) {
    const room = bar - 10 - tableTop - ch;
    const down = ch * 0.14, up = ch * 0.4;
    const natural = pile.slice(0, -1).map((c) => (c.up ? up : down));
    const total = natural.reduce((a, b) => a + b, 0);
    const squeeze = Math.min(1, room / (total || 1));
    let y = tableTop;
    return pile.map((_, i) => (i ? (y += natural[i - 1] * squeeze) : y));
  }

  function eachSpot(visit) {
    for (const pile of piles) {
      const x = pileX(pile);
      const ys = table.includes(pile) ? fan(pile) : null;
      pile.forEach((card, i) => visit(card, x, ys ? ys[i] : top, pile, i));
    }
  }

  /* ---------- Rules ---------- */
  function fits(card, pile, alone) {
    const under = pile.at(-1);
    if (homes.includes(pile)) {
      if (!alone) return false;
      return under ? under.suit === card.suit && card.rank === under.rank + 1 : card.rank === 1 && homes.indexOf(pile) === card.suit;
    }
    if (!table.includes(pile)) return false;
    return under ? under.up && isRed(under) !== isRed(card) && card.rank === under.rank - 1 : card.rank === 13;
  }

  function remember() {
    started = true;
    history.push(piles.map((pile) => pile.map((card) => [card, card.up])));
  }

  function undo() {
    const past = history.pop();
    if (!past) return;
    past.forEach((saved, i) => {
      piles[i].length = 0;
      for (const [card, up] of saved) {
        card.up = up;
        piles[i].push(card);
      }
    });
    tone(360, 280, 0.07, 0.16);
  }

  function move(from, index, to) {
    remember();
    to.push(...from.splice(index));
    if (table.includes(from) && from.length) from.at(-1).up = true;
    if (homes.includes(to)) tone(520, 720, 0.1, 0.2);
    else tone(300, 250, 0.06, 0.2);
    checkWin();
  }

  function deal() {
    if (!stock.length && !waste.length) return;
    remember();
    if (stock.length) {
      const card = stock.pop();
      card.up = true;
      waste.push(card);
      tone(420, 380, 0.05, 0.15);
    } else {
      while (waste.length) {
        const card = waste.pop();
        card.up = false;
        stock.push(card);
      }
      tone(260, 330, 0.1, 0.15);
    }
  }

  /** Tap to send: home first, then onto another card, then an empty column. */
  function send(pile, index) {
    const card = pile[index], alone = index === pile.length - 1;
    const options = [...homes, ...table.filter((p) => p.length), ...table.filter((p) => !p.length)];
    const to = options.find((p) => p !== pile && fits(card, p, alone)
      // Shuffling a king between empty columns, or an ace between homes, goes nowhere.
      && !(!p.length && index === 0 && table.includes(pile) && table.includes(p))
      && !(homes.includes(pile) && homes.includes(p)));
    if (to) move(pile, index, to);
    else tone(170, 140, 0.09, 0.14);
  }

  function checkWin() {
    if (homes.some((p) => p.length < 13)) return;
    over = true;
    eachSpot((card, x, y) => Object.assign(card, { x, y }));
    [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.18, 0.2, 'triangle', i * 0.1));
    finish({ score: Math.max(1, shown), title: 'You win!', hold: 1000 });
  }

  // Once every table card is face up the game is won, so play it out.
  const solved = () => started && table.every((pile) => pile.every((c) => c.up));
  function autoStep() {
    for (const pile of [...table, waste, stock]) {
      const low = pile === waste || pile === stock ? 0 : Math.max(0, pile.length - 1);
      for (let i = low; i < pile.length; i++) {
        const home = homes[pile[i].suit];
        if (home.length !== pile[i].rank - 1) continue;
        const [card] = pile.splice(i, 1);
        card.up = true;
        home.push(card);
        tone(440 + home.length * 30, 480 + home.length * 30, 0.06, 0.16);
        checkWin();
        return;
      }
    }
  }

  /* ---------- Input ---------- */
  const place = (e) => {
    const area = canvas.getBoundingClientRect();
    return [e.clientX - area.left, e.clientY - area.top];
  };
  canvas.addEventListener('pointerdown', (e) => {
    if (press || over || solved()) return;
    const [x, y] = place(e);
    press = { id: e.pointerId, x, y, dx: 0, dy: 0, pile: null, index: -1, dragging: false };
    if (y >= bar) {
      press.button = true;
      return;
    }
    if (y < top + ch + 6 && x >= columnX(6) - gap / 2) {
      press.pile = stock;
      return;
    }
    eachSpot((card, cx, cy, pile, i) => { // later cards lie on top, so the last hit wins
      if (card.up && x >= cx - gap / 2 && x <= cx + cw + gap / 2 && y >= cy && y <= cy + ch + 4) {
        press.pile = pile;
        press.index = i;
      }
    });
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
      hold();
      press = null;
      if (to) move(pile, index, to);
      return;
    }
    press = null;
    if (button) undo();
    else if (pile === stock) deal();
    else if (index >= 0) send(pile, index);
  }, { signal });
  canvas.addEventListener('pointercancel', (e) => {
    if (press?.id !== e.pointerId) return;
    if (press.dragging) hold();
    press = null;
  }, { signal });

  const lifted = (pile, i) => press?.dragging && pile === press.pile && i >= press.index;

  /** Leave dragged cards where the finger let go, so they glide from there. */
  function hold() {
    eachSpot((card, x, y, pile, i) => {
      if (lifted(pile, i)) Object.assign(card, { x: x + press.dx, y: y + press.dy });
    });
  }

  /** The legal pile that the dragged card covers most. */
  function dropPile(from, index) {
    const card = from[index], alone = index === from.length - 1;
    let x = 0, y = 0;
    eachSpot((c, cx, cy) => { if (c === card) [x, y] = [cx + press.dx, cy + press.dy]; });
    let best = null, most = 0;
    for (const pile of [...homes, ...table]) {
      if (pile === from || !fits(card, pile, alone)) continue;
      const onTable = table.includes(pile);
      const px = pileX(pile), py = onTable ? tableTop : top;
      const bottom = onTable ? (fan(pile).at(-1) ?? tableTop) + ch * 1.4 : top + ch;
      const cover = Math.min(x + cw, px + cw) - Math.max(x, px);
      const tall = Math.min(y + ch, bottom) - Math.max(y, py);
      if (cover > 0 && tall > 0 && cover * tall > most) [best, most] = [pile, cover * tall];
    }
    return best;
  }

  return {
    resize(width, height) {
      w = width;
      h = height;
      gap = 5;
      cw = (w - gap * 8) / 7;
      ch = Math.min(cw * 1.42, h * 0.16);
      top = 12;
      tableTop = top + ch + 16;
      bar = h - 62;
      eachSpot((card, x, y) => Object.assign(card, { x, y }));
    },

    update(dt) {
      const ease = 1 - Math.exp(-22 * dt);
      eachSpot((card, x, y) => {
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
      halftone(g, w, h, ORANGE);
      homes.forEach((_, suit) => drawSlot(g, columnX(suit), top, cw, ch, suit));
      drawSlot(g, columnX(5), top, cw, ch);
      drawSlot(g, columnX(6), top, cw, ch);
      if (!stock.length && waste.length) text(g, 'Again', columnX(6) + cw / 2, top + ch / 2, cw * 0.34);
      for (let n = 0; n < 7; n++) drawSlot(g, columnX(n), tableTop, cw, ch);

      // Still cards first, then those gliding, then those under the finger.
      const gliding = [], dragged = [];
      eachSpot((card, x, y, pile, i) => {
        if (lifted(pile, i)) dragged.push([card, x + press.dx, y + press.dy]);
        else if (card.x !== x || card.y !== y) gliding.push([card, card.x, card.y]);
        else if (table.includes(pile) || i >= pile.length - 3) drawCard(g, card, x, y, cw, ch);
      });
      for (const [card, x, y] of gliding) drawCard(g, card, x, y, cw, ch);
      for (const [card, x, y] of dragged) drawCard(g, card, x, y, cw, ch, { shadow: 5 });

      const usable = history.length > 0 && !over;
      box(g, w / 2 - 75, bar + 4, 150, 46, usable ? YELLOW : WHITE, { shadow: usable ? 5 : 0 });
      text(g, 'Undo', w / 2, bar + 28, 27, { fill: usable ? INK : '#777' });
    },
  };
}
