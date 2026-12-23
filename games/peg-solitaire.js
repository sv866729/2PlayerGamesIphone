// Peg Solitaire. Jump pegs over each other to remove them. One point for each
// peg removed, and a bonus point for ending in the middle.
import { INK, RED, WHITE, YELLOW, ORANGE, GREEN, halftone, disc, box, text, fitBoard } from '../js/comic.js';
import { onTap } from '../js/touch.js';

const N = 7, MIDDLE = 24;
const real = (x, y) => x >= 0 && y >= 0 && x < N && y < N && ((x > 1 && x < 5) || (y > 1 && y < 5));
export const jumps = (pegs, from) => (!pegs[from] ? [] : [[2, 0], [-2, 0], [0, 2], [0, -2]].flatMap(([dx, dy]) => {
  const x = from % N, y = Math.floor(from / N), to = (y + dy) * N + x + dx;
  return real(x + dx, y + dy) && !pegs[to] && pegs[from + (dy / 2) * N + dx / 2] ? [to] : [];
}));

export default function create({ canvas, tone, cheer, signal, setScore, finish }) {
  let w = 0, h = 0, cell = 0, left = 0, top = 0, picked = -1, over = false;
  const pegs = Array.from({ length: N * N }, (_, i) => real(i % N, Math.floor(i / N)) && i !== MIDDLE);
  const history = [];
  const count = () => pegs.filter(Boolean).length;

  onTap(canvas, signal, (px, py) => {
    if (over) return;
    if (py > h - 62) {
      const last = history.pop();
      if (!last) return;
      last.forEach((v, i) => { pegs[i] = v; });
      picked = -1;
      setScore(32 - count());
      tone(360, 280, 0.07, 0.16);
      return;
    }
    const x = Math.floor((px - left) / cell), y = Math.floor((py - top) / cell);
    if (!real(x, y)) return;
    const spot = y * N + x;
    if (picked >= 0 && jumps(pegs, picked).includes(spot)) {
      history.push([...pegs]);
      pegs[picked] = pegs[(picked + spot) / 2] = false;
      pegs[spot] = true;
      picked = jumps(pegs, spot).length ? spot : -1;
      setScore(32 - count());
      tone(420, 620, 0.08, 0.22);
      if (pegs.some((_, i) => jumps(pegs, i).length)) return;
      over = true;
      const left2 = count(), perfect = left2 === 1 && pegs[MIDDLE];
      if (left2 < 4) cheer();
      finish({ score: 32 - left2 + (perfect ? 1 : 0), title: perfect ? 'Perfect!' : left2 === 1 ? 'One left!' : `${left2} pegs left`, hold: 1100 });
    } else if (pegs[spot]) {
      picked = spot === picked ? -1 : spot;
      tone(300, 330, 0.05, 0.12);
    }
  });

  return {
    resize(width, height) {
      [w, h] = [width, height];
      ({ cell, left, top } = fitBoard(w, h - 50, N, N, { side: 28, ends: 30 }));
    },
    update() {},
    draw(g) {
      halftone(g, w, h, ORANGE);
      disc(g, left + cell * 3.5, top + cell * 3.5, cell * 3.9, '#d99a5b', { line: 5, shadow: 5 });
      const go = picked >= 0 ? jumps(pegs, picked) : [];
      pegs.forEach((peg, i) => {
        const x = i % N, y = Math.floor(i / N);
        if (!real(x, y)) return;
        const cx = left + (x + 0.5) * cell, cy = top + (y + 0.5) * cell;
        disc(g, cx, cy, cell * (go.includes(i) ? 0.27 : 0.17), go.includes(i) ? GREEN : '#6e431c', { line: go.includes(i) ? 3 : 0 });
        if (!peg) return;
        disc(g, cx, cy, cell * 0.38, i === picked ? YELLOW : RED, { line: 3.5, shadow: 2 });
        disc(g, cx - cell * 0.12, cy - cell * 0.13, cell * 0.07, WHITE, { line: 0 });
      });
      const usable = history.length > 0 && !over;
      box(g, w / 2 - 75, h - 58, 150, 46, usable ? YELLOW : WHITE, { shadow: usable ? 5 : 0 });
      text(g, 'Undo', w / 2, h - 34, 27, { fill: usable ? INK : '#777' });
    },
  };
}
