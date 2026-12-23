// Pig, the dice game. Roll as often as you dare, but a 1 wipes out the turn.
import { WHITE, YELLOW, PINK, PLAYERS, halftone, box, text, burst, face, buttonRow, buttonAt } from '../js/comic.js';
import { roll, drawDie } from '../js/dice.js';
import { onTap } from '../js/touch.js';

const GOAL = 100;

export default function create({ canvas, tone, cheer, signal, first, finish }) {
  let w = 0, h = 0, turn = first, die = 0, pot = 0, spin = 0, flash = 0, tick = 0, over = false;
  const score = [0, 0];

  onTap(canvas, signal, (px, py) => {
    if (over || spin > 0 || flash > 0) return;
    const [x, y] = turn ? [w - px, h - py] : [px, py];
    const hit = buttonAt(2, 74, h - 74, w - 88, 52, x, y);
    if (hit === 0) spin = 0.55;
    else if (hit === 1 && pot) {
      score[turn] += pot;
      pot = 0;
      if (score[turn] >= GOAL) {
        over = true;
        cheer();
        finish({ winner: turn, score: [...score], hold: 1500 });
        return;
      }
      tone(440, 660, 0.18, 0.25);
      swap();
    }
  });
  function swap() {
    turn = 1 - turn;
    pot = die = 0;
  }

  return {
    resize(width, height) { [w, h] = [width, height]; },
    update(dt) {
      if (spin > 0) {
        spin -= dt;
        if ((tick -= dt) <= 0) {
          tick = 0.07;
          die = roll();
          tone(300 + Math.random() * 200, 250, 0.03, 0.14);
        }
        if (spin > 0) return;
        die = roll();
        if (die === 1) {
          flash = 1.3;
          tone(220, 70, 0.4, 0.3);
        } else {
          pot += die;
          tone(520, 620, 0.08, 0.22);
        }
      } else if (flash > 0 && (flash -= dt) <= 0) swap();
    },
    draw(g) {
      halftone(g, w, h, PINK);
      const size = Math.min(118, h * 0.17);
      for (const p of [0, 1]) {
        g.save();
        face(g, w, h, p);
        const mine = p === turn && !over, total = Math.min(1, score[p] / GOAL), y = h - 122;
        text(g, `${score[p]}`, w / 2, h / 2 + size / 2 + (y - h / 2 - size / 2) * 0.62, 74, { fill: PLAYERS[p], outline: 12 });
        box(g, 14, y, w - 28, 28, WHITE);
        box(g, 14, y, Math.max(8, (w - 28) * total), 28, PLAYERS[p]);
        if (mine && pot) {
          g.fillStyle = 'rgb(17 17 17 / .3)';
          g.fillRect(14 + (w - 28) * total, y + 4, (w - 28) * (Math.min(1, (score[p] + pot) / GOAL) - total) - 4, 20);
        }
        text(g, `First to ${GOAL}`, w / 2, y + 15, 17);
        if (mine) buttonRow(g, ['Roll', pot ? `Bank ${pot}` : 'Bank'], 74, h - 74, w - 88, 52, { on: 0, size: 27, off: pot ? [] : [1] });
        else text(g, over ? (p === turn ? 'You win!' : 'So close') : 'Wait', w / 2, h - 46, 28);
        g.restore();
      }
      g.save();
      face(g, w, h, turn);
      if (flash > 0) burst(g, w / 2, h / 2, 125, 'OINK!', { fill: PLAYERS[turn] });
      else {
        const tilt = spin > 0 ? Math.sin(spin * 40) * 0.25 : 0;
        g.translate(w / 2, h / 2);
        g.rotate(tilt);
        drawDie(g, die, 0, 0, size, { fill: die ? WHITE : YELLOW });
        if (!die) text(g, 'ROLL', 0, 3, size * 0.36);
      }
      g.restore();
    },
  };
}
