// Memory Match. Turn over two cards. A pair is yours, and you go again.
import {
  INK, WHITE, RED, YELLOW, BLUE, SKY, PINK, GREEN, PURPLE, ORANGE, PLAYERS, halftone, box, shape, turnSigns,
} from '../js/comic.js';
import { onTap } from '../js/touch.js';

const COLS = 4, ROWS = 6, FLIP = 0.22, LOOK = 1.1; // seconds
const PICTURES = [
  ['M12 2l3 7 7 .5-5.5 4.8 1.8 7.200L12 17.500l-6.3 4 1.8-7.200L2 9.5 9 9z', YELLOW],        // star
  ['M12 21C5 15 2 12 2 8a5 5 0 0 1 10-2a5 5 0 0 1 10 2c0 4-3 7-10 13z', RED],                    // heart
  ['M15 2a10 10 0 1 0 7 14A9 9 0 0 1 15 2z', PURPLE],                                             // moon
  ['M13 1L4 14h6l-2 9 11-14h-7z', ORANGE],                                                         // bolt
  ['M12 2c4 6 7 9 7 13a7 7 0 0 1-14 0c0-4 3-7 7-13z', BLUE],                                      // drop
  ['M6 3h12l4 6-10 12L2 9z', SKY],                                                                 // gem
  ['M9 2h6v7h7v6h-7v7H9v-7H2V9h7z', GREEN],                                                        // plus
  ['M12 8a4 4 0 1 1 4 4a4 4 0 1 1-4 4a4 4 0 1 1-4-4a4 4 0 1 1 4-4z', PINK],                       // flower
  ['M2 20V6l6 5 4-8 4 8 6-5v14z', '#e0a100'],                                                      // crown
  ['M12 2l10 9h-3v10H5V11H2z', '#8a5a3c'],                                                         // house
  ['M2 12c4-7 11-7 15-2l5-4v12l-5-4c-4 5-11 5-15-2z', '#12b5a6'],                                  // fish
  ['M12 2l11 19H1z', INK],                                                                         // triangle
].map(([d, color]) => ({ path: new Path2D(d), color }));

export default function create({ canvas, tone, signal, first, finish }) {
  let w = 0, h = 0, cell = 0, left = 0, top = 0;
  let turn = first, look = 0, over = false;
  let shown = []; // the one or two cards being looked at
  const score = [0, 0];
  // face: 0 is face down, 1 is face up; it eases towards `up`.
  const cards = PICTURES.flatMap((picture) => [0, 1].map(() => ({ picture, up: false, face: 0, owner: -1 })));
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }

  onTap(canvas, signal, (px, py) => {
    const x = Math.floor((px - left) / cell), y = Math.floor((py - top) / cell);
    if (over || x < 0 || y < 0 || x >= COLS || y >= ROWS) return;
    if (shown.length === 2) hide(); // an impatient tap ends the look early
    const card = cards[y * COLS + x];
    if (card.up) return;
    card.up = true;
    shown.push(card);
    tone(360, 440, 0.06, 0.16);
    if (shown.length < 2) return;
    if (shown[0].picture !== shown[1].picture) {
      look = LOOK;
      return;
    }
    for (const c of shown) c.owner = turn;
    shown = [];
    score[turn]++;
    tone(523, 784, 0.16, 0.22);
    if (score[0] + score[1] < PICTURES.length) return;
    over = true;
    for (const c of cards) c.face = 1; // the loop stops now, so show the final board
    finish({ winner: score[0] === score[1] ? null : score[0] > score[1] ? 0 : 1, score: [...score], hold: 1200 });
  });

  function hide() {
    for (const c of shown) c.up = false;
    shown = [];
    look = 0;
    turn = 1 - turn;
  }

  return {
    resize(width, height) {
      w = width;
      h = height;
      cell = Math.min((w - 28) / COLS, (h - 180) / ROWS);
      left = (w - cell * COLS) / 2;
      top = (h - cell * ROWS) / 2;
    },

    update(dt) {
      for (const c of cards) c.face = Math.max(0, Math.min(1, c.face + (c.up ? dt : -dt) / FLIP));
      if (look && (look = Math.max(0, look - dt)) === 0) hide();
    },

    draw(g) {
      halftone(g, w, h, PINK);
      const s = cell - 12;
      cards.forEach((c, i) => {
        const x = left + ((i % COLS) + 0.5) * cell, y = top + (Math.floor(i / COLS) + 0.5) * cell;
        const front = c.face > 0.5;
        g.save();
        g.translate(x, y);
        g.scale(Math.max(Math.abs(c.face * 2 - 1), 0.05), 1);
        box(g, -s / 2, -s / 2, s, s, front ? (c.owner < 0 ? WHITE : PLAYERS[c.owner]) : BLUE, { shadow: c.owner < 0 ? 4 : 0 });
        if (front) {
          if (c.owner >= 0) {
            g.fillStyle = WHITE;
            g.beginPath();
            g.arc(0, 0, s * 0.38, 0, Math.PI * 2);
            g.fill();
          }
          shape(g, c.picture.path, 0, 0, s * (c.owner < 0 ? 0.66 : 0.5), c.picture.color);
        } else {
          g.strokeStyle = WHITE;
          g.lineWidth = 3;
          g.strokeRect(-s * 0.3, -s * 0.3, s * 0.6, s * 0.6);
        }
        g.restore();
      });
      turnSigns(g, w, h, top, top + cell * ROWS, over ? -1 : turn,
        [0, 1].map((p) => `${over ? 'Pairs' : p === turn ? 'Your turn' : 'Wait'}  ${score[p]}`));
    },
  };
}
