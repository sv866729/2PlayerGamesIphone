// Number Code (Bulls and Cows). Find four different digits from the clues each
// guess gives you. Ten guesses.
import { INK, WHITE, RED, YELLOW, GREEN, PINK, halftone, disc, box, text } from '../js/comic.js';
import { stopwatch } from '../js/clock.js';
import { onTap } from '../js/touch.js';

const LENGTH = 4, TRIES = 10;
export function clues(secret, guess) {
  const right = guess.filter((n, i) => n === secret[i]).length;
  return [right, guess.filter((n) => secret.includes(n)).length - right];
}

export default function create({ canvas, tone, cheer, signal, setScore, finish }) {
  let w = 0, h = 0, over = false, entry = [];
  const clock = stopwatch(setScore), guesses = [];
  const secret = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => [Math.random(), n]).sort((a, b) => a[0] - b[0]).slice(0, LENGTH).map(([, n]) => n);

  // Two rows of digits, then Erase and Guess.
  const padTop = () => h - 172;
  onTap(canvas, signal, (px, py) => {
    if (over || py < padTop()) return;
    const row = Math.floor((py - padTop()) / 56), col = Math.floor(((px - 10) / (w - 20)) * 5);
    if (row > 1) {
      if (px < w / 2) {
        entry.pop();
        tone(300, 240, 0.05, 0.14);
      } else if (entry.length === LENGTH) check();
      return;
    }
    const n = (row * 5 + col + 1) % 10;
    if (col < 0 || col > 4 || entry.length === LENGTH || entry.includes(n)) return;
    entry.push(n);
    tone(400 + entry.length * 40, 440 + entry.length * 40, 0.05, 0.15);
  });

  function check() {
    const [right, near] = clues(secret, entry);
    guesses.push({ digits: entry, right, near });
    entry = [];
    if (right === LENGTH) {
      over = true;
      cheer();
      finish({ score: clock.seconds, title: `Got it in ${guesses.length}!`, hold: 1000 });
    } else if (guesses.length === TRIES) {
      over = true;
      tone(300, 90, 0.4, 0.22);
      finish({ won: false, title: `It was ${secret.join('')}`, hold: 900 });
    } else tone(260 + right * 120 + near * 50, 260 + right * 120 + near * 50, 0.12, 0.2);
  }

  return {
    resize(width, height) { [w, h] = [width, height]; },
    update(dt) { if (!over) clock.tick(dt); },
    draw(g) {
      halftone(g, w, h, PINK);
      const line = (padTop() - 44) / TRIES, s = Math.min(line - 4, 38), x0 = w / 2 - 2.4 * (s + 6) - 24;
      disc(g, w / 2 - 112, 18, 8, GREEN, { line: 2.5 });
      text(g, 'Right place', w / 2 - 56, 19, 19);
      disc(g, w / 2 + 14, 18, 8, WHITE, { line: 2.5 });
      text(g, 'Wrong place', w / 2 + 74, 19, 19);
      for (let r = 0; r < TRIES; r++) {
        const y = 36 + r * line, past = guesses[r], now = r === guesses.length && !over, digits = past?.digits ?? (now ? entry : []);
        for (let i = 0; i < LENGTH; i++) {
          const x = x0 + i * (s + 6);
          box(g, x, y, s, s, past ? WHITE : now ? YELLOW : 'rgb(255 255 255 / .35)', { line: past || now ? 3 : 1.5 });
          if (digits[i] !== undefined) text(g, String(digits[i]), x + s / 2, y + s / 2 + 1, s * 0.74);
        }
        if (!past) continue;
        for (let i = 0; i < past.right + past.near; i++) disc(g, x0 + 4 * (s + 6) + 16 + i * 21, y + s / 2, 8, i < past.right ? GREEN : WHITE, { line: 2.5 });
        if (!past.right && !past.near) text(g, 'None', x0 + 4 * (s + 6) + 36, y + s / 2, 20);
      }
      const kw = (w - 20) / 5;
      for (let i = 0; i < 10; i++) {
        const n = (i + 1) % 10, x = 10 + (i % 5) * kw, y = padTop() + Math.floor(i / 5) * 56, used = entry.includes(n);
        box(g, x + 3, y + 3, kw - 6, 46, used ? '#d98cab' : WHITE, { shadow: used ? 0 : 4 });
        text(g, String(n), x + kw / 2, y + 28, 30);
      }
      const wide = (w - 36) / 2, ready = entry.length === LENGTH;
      box(g, 13, h - 56, wide, 44, WHITE, { shadow: 4 });
      text(g, 'Erase', 13 + wide / 2, h - 32, 26);
      box(g, 23 + wide, h - 56, wide, 44, ready ? RED : WHITE, { shadow: ready ? 5 : 0 });
      text(g, 'Guess', 23 + wide * 1.5, h - 32, 26, { fill: ready ? INK : '#999' });
    },
  };
}
