// Shuffleboard. Both players shoot at the same bands in the middle of the table
// from their own end. Pull back, let go, and knock the other pucks away.
import { INK, WHITE, SKY, YELLOW, ORANGE, PLAYERS, halftone, disc, box, text, burst, face } from '../js/comic.js';
import { onPull } from '../js/touch.js';
import { slide, collide, still } from '../js/discs.js';

const PUCKS = 4, ROUNDS = 2, R = 17, DRAG = 190, STEP = 1 / 240;
const BANDS = [[118, 1, SKY], [72, 2, ORANGE], [27, 3, YELLOW]]; // half-height, points, colour

/** Points for a puck resting `off` from the halfway line. */
export const points = (off) => BANDS.reduce((best, [reach, n]) => (Math.abs(off) <= reach ? n : best), 0);

export default function create({ canvas, tone, cheer, signal, first, finish }) {
  let w = 0, h = 0, table = { x: 0, y: 0, w: 0, h: 0 };
  let turn = first, round = 1, shot = 0, phase = 'aim', wait = 0, carry = 0;
  let pucks = []; // x and y run from the middle of the table
  const totals = [0, 0], gained = [0, 0];

  const home = () => (table.h / 2 - 34) * (turn ? -1 : 1);
  const angleFor = (angle) => { // keep shots pointing up the table
    const ahead = turn ? Math.PI / 2 : -Math.PI / 2;
    const off = Math.atan2(Math.sin(angle - ahead), Math.cos(angle - ahead));
    return ahead + Math.max(-0.6, Math.min(0.6, off));
  };
  const pull = onPull(canvas, signal, {
    ready: () => phase === 'aim',
    full: 130,
    shoot({ angle, power }) {
      const a = angleFor(angle), reach = (0.1 + power * 0.85) * (table.h - 34);
      const speed = Math.sqrt(2 * DRAG * reach);
      pucks.push({ x: 0, y: home(), vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r: R, p: turn });
      phase = 'slide';
      tone(200, 120, 0.25, 0.22);
    },
  });

  function step() {
    slide(pucks, STEP, DRAG, 0);
    collide(pucks, 0.9, (a, b, hard) => tone(500, 300, 0.05, Math.min(0.3, 0.08 + hard / 1500)));
    const before = pucks.length;
    pucks = pucks.filter((d) => Math.abs(d.x) < table.w / 2 && Math.abs(d.y) < table.h / 2);
    if (pucks.length < before) tone(160, 60, 0.3, 0.25);
    if (!still(pucks)) return;
    for (const d of pucks) d.vx = d.vy = 0;
    // A puck left sitting on a starting spot would block the next shot.
    pucks = pucks.filter((d) => Math.abs(d.y) < table.h / 2 - 34 - R);
    if (++shot < PUCKS * 2) {
      turn = 1 - turn;
      phase = 'aim';
      return;
    }
    for (const p of [0, 1]) {
      gained[p] = pucks.filter((d) => d.p === p).reduce((sum, d) => sum + points(d.y), 0);
      totals[p] += gained[p];
    }
    phase = 'count';
    wait = 2.6;
    tone(440, 660, 0.25, 0.25);
    if (round < ROUNDS) return;
    phase = 'over';
    if (totals[0] !== totals[1]) cheer();
    finish({ winner: totals[0] === totals[1] ? null : totals[0] > totals[1] ? 0 : 1, score: [...totals], hold: 2600 });
  }

  return {
    resize(width, height) {
      [w, h] = [width, height];
      const wide = Math.min(w - 140, 300);
      table = { x: (w - wide) / 2, y: 12, w: wide, h: h - 24 };
    },
    update(dt) {
      if (phase === 'count' && (wait -= dt) <= 0) {
        round++;
        shot = 0;
        pucks = [];
        turn = 1 - first; // the other player starts the second round
        phase = 'aim';
      }
      carry = Math.min(carry + dt, 0.1);
      while (carry >= STEP) {
        carry -= STEP;
        if (phase === 'slide') step();
      }
    },
    draw(g) {
      halftone(g, w, h, '#8d5a2b');
      box(g, table.x - 7, table.y - 7, table.w + 14, table.h + 14, '#5e3817', { shadow: 6 });
      box(g, table.x, table.y, table.w, table.h, '#ffe2b8', { line: 3 });
      g.save();
      g.translate(w / 2, h / 2);
      for (const [reach, n, color] of BANDS) {
        box(g, -table.w / 2, -reach, table.w, reach * 2, color, { line: 3 });
        for (const p of n === 3 ? [] : [0, 1]) {
          g.save();
          if (p) g.rotate(Math.PI);
          for (const s of [-1, 1]) text(g, `${n}`, s * (table.w / 2 - 18), reach - 22, 26, { fill: 'rgb(17 17 17 / .45)' });
          g.restore();
        }
      }
      for (const s of [-1, 1]) text(g, '3', s * (table.w / 2 - 18), 2, 30, { fill: 'rgb(17 17 17 / .45)', turn: s > 0 ? 0 : Math.PI });
      for (const d of pucks) {
        disc(g, d.x, d.y, R, PLAYERS[d.p], { line: 3.5, shadow: 3 });
        const n = phase === 'count' || phase === 'over' ? points(d.y) : -1;
        if (n < 0) disc(g, d.x, d.y, R * 0.45, WHITE, { line: 2.5 });
        else text(g, `${n}`, d.x, d.y + 1, 22, { fill: WHITE, outline: 5, turn: d.p ? Math.PI : 0 });
      }
      if (phase === 'aim') {
        disc(g, 0, home(), R, PLAYERS[turn], { line: 3.5, shadow: 3 });
        disc(g, 0, home(), R * 0.45, WHITE, { line: 2.5 });
        if (pull.aim) {
          const a = angleFor(pull.aim.angle);
          for (let i = 1; i <= 10; i++) {
            if (i / 10 > pull.aim.power + 0.05) break;
            disc(g, Math.cos(a) * (R + i * 13), home() + Math.sin(a) * (R + i * 13), 5.5 - i * 0.25, i > 8 ? PLAYERS[0] : INK, { line: i > 8 ? 1.5 : 0 });
          }
        }
      }
      g.restore();
      for (const p of [0, 1]) {
        g.save();
        face(g, w, h, p);
        const x = w - 32;
        box(g, x - 26, h - 66, 48, 48, PLAYERS[p], { shadow: 3 });
        text(g, `${totals[p]}`, x - 2, h - 41, 30);
        const used = Math.floor(shot / 2) + (shot % 2 && p !== turn ? 1 : 0) + (phase === 'slide' && p === turn ? 1 : 0);
        for (let i = 0; i < PUCKS - Math.min(PUCKS, used); i++) disc(g, x - 2, h - 90 - i * 24, 9, PLAYERS[p], { line: 2.5 });
        if (phase === 'aim' && p === turn && !pull.aim) text(g, 'Pull back', w / 2, h - 100, 26, { fill: WHITE, outline: 7 });
        if (phase === 'count' || phase === 'over') burst(g, w / 2, h - 105, 78, `+${gained[p]}`, { fill: PLAYERS[p] });
        g.restore();
      }
    },
  };
}
