// Backgammon. Race all fifteen pieces home and off the board. The dice roll
// themselves; tap a piece, then where it goes.
import { INK, WHITE, GREEN, PLAYERS, halftone, disc, box, text, turnSigns } from '../js/comic.js';
import { onTap } from '../js/touch.js';

/*
 * Each player counts points from their own side: 24 is furthest from home,
 * 1-6 are home, 25 is the bar and 0 is off the board. My point n is the other
 * player's point 25 - n. men[player][point] is how many pieces are there.
 */
export function newMen() {
  const side = () => {
    const m = Array(26).fill(0);
    [m[24], m[13], m[8], m[6]] = [2, 5, 3, 5];
    return m;
  };
  return [side(), side()];
}

/** Where a piece lands with this die, or -1 if it can't. */
function landing(men, p, from, die) {
  if (!men[p][from] || (men[p][25] && from !== 25)) return -1;
  const to = from - die;
  if (to > 0) return men[1 - p][25 - to] > 1 ? -1 : to;
  for (let n = 7; n <= 25; n++) if (men[p][n]) return -1; // not everyone is home yet
  if (to < 0) for (let n = from + 1; n <= 6; n++) if (men[p][n]) return -1; // move those further back first
  return 0;
}

export function moved(men, p, { from, to }) {
  const next = [[...men[0]], [...men[1]]];
  next[p][from]--;
  next[p][to]++;
  if (to > 0 && next[1 - p][25 - to] === 1) {
    next[1 - p][25 - to] = 0;
    next[1 - p][25]++;
  }
  return next;
}

const singles = (men, p, dice) => [...new Set(dice)].flatMap((die) => (
  Array.from({ length: 25 }, (_, i) => i + 1).flatMap((from) => {
    const to = landing(men, p, from, die);
    return to < 0 ? [] : [{ from, to, die }];
  })));
const without = (dice, die) => dice.filter((_, i) => i !== dice.indexOf(die));

/** The most dice that can be played from here. */
function most(men, p, dice) {
  if (!dice.length) return 0;
  let best = 0;
  for (const m of singles(men, p, dice)) {
    best = Math.max(best, 1 + most(moved(men, p, m), p, without(dice, m.die)));
    if (best === dice.length) break;
  }
  return best;
}

/** Moves that keep to the rule: play as many dice as possible, or the higher if only one. */
export function legalMoves(men, p, dice) {
  const all = singles(men, p, dice), best = most(men, p, dice);
  const good = all.filter((m) => 1 + most(moved(men, p, m), p, without(dice, m.die)) === best);
  if (best === 1 && dice.length === 2 && dice[0] !== dice[1]) {
    const high = good.filter((m) => m.die === Math.max(...dice));
    if (high.length) return high;
  }
  return good;
}

const ROLL = 0.7, PAUSE = 1.1; // seconds

export default function create({ canvas, tone, cheer, signal, first, finish }) {
  let w = 0, h = 0, cw = 0, left = 0, top = 0, tall = 0;
  let men = newMen(), turn = first, dice = [], rolled = [], moves = [];
  let picked = -1, rolling = ROLL, stuck = 0, over = false;
  const die = () => 1 + Math.floor(Math.random() * 6);

  // Player 0's home is the bottom right. Columns 0-5, the bar at 6, 7-12, then the tray at 13.
  const column = (n) => { const k = n <= 12 ? 12 - n : n - 13; return k < 6 ? k : k + 1; };
  const spot = (p, point) => { // [column, bottom half?]
    if (point === 25) return [6, p === 0];
    if (point === 0) return [13, p === 0];
    const n = p === 0 ? point : 25 - point;
    return [column(n), n <= 12];
  };

  onTap(canvas, signal, (px, py) => {
    if (over || rolling || stuck || py < top || py > top + tall) return;
    const col = Math.floor((px - left) / cw), low = py > top + tall / 2;
    if (col < 0 || col > 13) return;
    const here = (point) => { const [c, l] = spot(turn, point); return c === col && (l === low || point === 0 || point === 25); };
    const go = moves.find((m) => m.from === picked && here(m.to));
    if (go) {
      men = moved(men, turn, go);
      dice = without(dice, go.die);
      picked = -1;
      tone(go.to ? 320 : 520, go.to ? 260 : 700, 0.08, 0.22);
      if (men[turn][0] === 15) {
        over = true;
        cheer();
        finish({ winner: turn, hold: 1600 });
        return;
      }
      think();
      return;
    }
    const from = moves.find((m) => here(m.from) && m.from !== picked)?.from ?? -1;
    picked = from;
    if (from > 0) tone(420, 460, 0.05, 0.12);
  });

  function think() {
    moves = dice.length ? legalMoves(men, turn, dice) : [];
    if (moves.length) {
      // From the bar, or with one choice of piece, pick it up for them.
      const froms = new Set(moves.map((m) => m.from));
      if (froms.size === 1) [picked] = froms;
      return;
    }
    if (dice.length) stuck = PAUSE; // nothing can move: show why before passing on
    else nextTurn();
  }

  function nextTurn() {
    turn = 1 - turn;
    dice = [];
    moves = [];
    picked = -1;
    rolling = ROLL;
  }

  return {
    resize(width, height) {
      [w, h] = [width, height];
      cw = (w - 16) / 14;
      left = 8;
      tall = Math.min(cw * 15, h - 176);
      top = (h - tall) / 2;
    },

    update(dt) {
      if (stuck && (stuck = Math.max(0, stuck - dt)) === 0) nextTurn();
      if (!rolling) return;
      rolling = Math.max(0, rolling - dt);
      if (Math.floor(rolling * 14) !== Math.floor((rolling + dt) * 14)) {
        rolled = [die(), die()];
        tone(200 + Math.random() * 120, 160, 0.03, 0.12);
      }
      if (rolling) return;
      rolled = [die(), die()];
      dice = rolled[0] === rolled[1] ? Array(4).fill(rolled[0]) : [...rolled];
      think();
    },

    draw(g) {
      halftone(g, w, h, GREEN);
      box(g, left - 4, top - 5, cw * 14 + 8, tall + 10, '#d99a5b', { line: 4, shadow: 5 });
      const reach = tall * 0.42, x0 = (c) => left + c * cw;
      for (const c of [6, 13]) {
        g.fillStyle = '#8d5a2b';
        g.fillRect(x0(c), top - 1, cw, tall + 2);
      }
      const targets = picked < 0 ? [] : moves.filter((m) => m.from === picked).map((m) => String(spot(turn, m.to)));
      for (let c = 0; c < 13; c++) {
        if (c === 6) continue;
        for (const low of [true, false]) {
          const edge = low ? top + tall : top, tip = low ? edge - reach : edge + reach;
          g.beginPath();
          g.moveTo(x0(c) + 1, edge);
          g.lineTo(x0(c) + cw / 2, tip);
          g.lineTo(x0(c) + cw - 1, edge);
          g.closePath();
          g.fillStyle = targets.includes(String([c, low])) ? '#5fd35f' : (c + (c > 6 ? 1 : 0) + (low ? 1 : 0)) % 2 ? '#fff3dc' : '#6b4a8c';
          g.fill();
          g.strokeStyle = INK;
          g.lineWidth = 1.5;
          g.stroke();
        }
      }
      if (targets.includes(String([13, turn === 0]))) {
        g.fillStyle = '#5fd35f';
        g.fillRect(x0(13), turn === 0 ? top + tall / 2 : top, cw, tall / 2);
      }
      const r = cw * 0.48, movable = new Set(over || rolling ? [] : moves.map((m) => m.from));
      for (const p of [0, 1]) {
        men[p].forEach((n, point) => {
          if (!n) return;
          const [c, low] = spot(p, point), x = x0(c) + cw / 2;
          if (point === 0) { // borne off: a neat stack of edges
            for (let k = 0; k < n; k++) box(g, x0(c) + 3, low ? top + tall - (k + 1) * 9 - 2 : top + k * 9 + 2, cw - 6, 9, PLAYERS[p], { line: 1.8 });
            return;
          }
          const gap = Math.min(r * 2, (point === 25 ? reach * 0.8 : reach) / Math.max(n - 1, 1));
          for (let k = 0; k < n; k++) {
            const y = point === 25
              ? top + tall / 2 + (low ? 1 : -1) * (r + 4 + k * gap)
              : low ? top + tall - r - k * gap : top + r + k * gap;
            if (k === n - 1 && p === turn && movable.has(point)) disc(g, x, y, r + 2.5, point === picked ? '#5fd35f' : WHITE, { line: 0 });
            disc(g, x, y, r, PLAYERS[p], { line: 2.5 });
          }
          if (n > 5) text(g, String(n), x, low ? top + tall - r : top + r, r * 1.3, {});
        });
      }

      // Dice sit on the side of whoever is playing. Used dice fade.
      const left2 = [...dice];
      const faces = rolled.length && rolled[0] === rolled[1] && !rolling ? Array(4).fill(rolled[0]) : rolled;
      faces.forEach((n, i) => {
        const unused = rolling || left2.includes(n);
        if (!rolling && unused) left2.splice(left2.indexOf(n), 1);
        const s = 32, x = x0(turn === 0 ? 10 : 3) - (faces.length * (s + 6)) / 2 + i * (s + 6) + 3, y = top + tall / 2 - s / 2;
        g.globalAlpha = unused ? 1 : 0.35;
        box(g, x, y, s, s, WHITE, { line: 3, shadow: unused ? 3 : 0 });
        for (const [a, b] of [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, 1], [-1, 1], [1, -1]],
          [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]]][n]) {
          disc(g, x + s / 2 + a * 8, y + s / 2 + b * 8, 3.4, INK, { line: 0 });
        }
        g.globalAlpha = 1;
      });
      const words = (p) => (over ? (p === turn ? 'All home!' : 'So close') : p !== turn ? 'Wait' : rolling ? 'Rolling' : stuck ? 'No move!' : men[p][25] ? 'Bring it in' : 'Your turn');
      turnSigns(g, w, h, top - 5, top + tall + 9, turn, [0, 1].map(words));
    },
  };
}
