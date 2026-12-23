// Shut the Box. Roll the dice, then flip tiles that add up to the roll. Shut as
// many as you can before you get stuck.
import { INK, WHITE, RED, YELLOW, GREEN, halftone, box, text, burst } from '../js/comic.js';
import { drawDie, roll } from '../js/dice.js';
import { onTap } from '../js/touch.js';

/** Can some of these tiles add up to exactly `sum`? */
export function canMake(tiles, sum) {
  if (!sum) return true;
  return tiles.some((n, i) => n <= sum && canMake(tiles.slice(i + 1), sum - n));
}

export default function create({ canvas, tone, cheer, signal, setScore, finish }) {
  let w = 0, h = 0, over = false, rolling = 0, dice = [], picked = [];
  let open = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const total = () => dice.reduce((a, b) => a + b, 0), chosen = () => picked.reduce((a, b) => a + b, 0);
  const shut = () => 45 - open.reduce((a, b) => a + b, 0);

  const tileW = () => Math.min(40, (w - 20) / 9), tileY = () => h * 0.2, tall = () => Math.min(104, h * 0.19);
  onTap(canvas, signal, (px, py) => {
    if (over || rolling) return;
    if (!dice.length) {
      if (py > h * 0.45) rolling = 0.6;
      return;
    }
    const i = Math.floor((px - (w - tileW() * 9) / 2) / tileW()), n = i + 1;
    if (py < tileY() - 26 || py > tileY() + tall() + 14 || !open.includes(n)) return;
    if (picked.includes(n)) picked = picked.filter((v) => v !== n);
    else if (canMake(open.filter((v) => v !== n && !picked.includes(v)), total() - chosen() - n) && chosen() + n <= total()) picked.push(n);
    else {
      tone(170, 140, 0.09, 0.14);
      return;
    }
    tone(380 + n * 30, 420 + n * 30, 0.05, 0.16);
    if (chosen() < total()) return;
    open = open.filter((v) => !picked.includes(v));
    picked = [];
    dice = [];
    setScore(shut());
    tone(200, 120, 0.12, 0.3);
    if (open.length) return;
    over = true;
    cheer();
    finish({ score: 45, title: 'Box shut!', hold: 1000 });
  });

  return {
    resize(width, height) { [w, h] = [width, height]; },
    update(dt) {
      if (!rolling || over) return;
      const before = Math.floor(rolling * 14);
      rolling = Math.max(0, rolling - dt);
      // One die is enough once only low tiles are left.
      const count = open.some((n) => n > 6) ? 2 : 1;
      if (Math.floor(rolling * 14) !== before || !rolling) {
        dice = Array.from({ length: count }, roll);
        tone(200 + Math.random() * 120, 160, 0.03, 0.12);
      }
      if (rolling || canMake(open, total())) return;
      over = true;
      tone(300, 90, 0.4, 0.22);
      finish({ score: shut(), title: 'Stuck!', hold: 1700 });
    },
    draw(g) {
      halftone(g, w, h, GREEN);
      const tw = tileW(), x0 = (w - tw * 9) / 2, y = tileY(), t = tall();
      box(g, x0 - 5, y - 30, tw * 9 + 10, t + 50, '#8d5a2b', { shadow: 5 });
      for (let n = 1; n <= 9; n++) {
        const x = x0 + (n - 1) * tw, up = open.includes(n), on = picked.includes(n);
        if (up) {
          box(g, x + 2, y - (on ? 20 : 8), tw - 4, t, on ? YELLOW : '#ffe2b8', { line: 3 });
          text(g, String(n), x + tw / 2, y + t * 0.42 - (on ? 20 : 8), Math.min(34, tw * 0.85));
        } else box(g, x + 2, y + t - 12, tw - 4, 16, '#6e431c', { line: 2.5 });
      }
      const mid = h * 0.62;
      if (dice.length) {
        dice.forEach((n, i) => drawDie(g, n, w / 2 + (i - (dice.length - 1) / 2) * 96, mid, 76));
        if (!rolling && !over) text(g, picked.length ? `${total() - chosen()} more to make ${total()}` : `Make ${total()}`, w / 2, mid + 80, 32, { fill: WHITE, outline: 8 });
      } else if (!over) {
        box(g, w / 2 - 100, mid - 36, 200, 72, RED, { shadow: 6 });
        text(g, 'Roll', w / 2, mid + 2, 42);
      }
      if (over && open.length) burst(g, w / 2, mid + 90, 80, 'STUCK!', { fill: RED });
      text(g, `Shut: ${shut()} of 45`, w / 2, h - 34, 26, { fill: INK });
    },
  };
}
