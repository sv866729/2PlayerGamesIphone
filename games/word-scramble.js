// Word Scramble. Unscramble as many words as you can in two minutes.
import { INK, WHITE, RED, YELLOW, GREEN, ORANGE, halftone, box, text, burst, buttonRow, buttonAt } from '../js/comic.js';
import { WORDS } from '../js/words.js';
import { onTap } from '../js/touch.js';

const TIME = 120, TOOLS = ['Clear', 'Mix', 'Skip'];
const ALL = Object.entries(WORDS).flatMap(([kind, words]) => words.split(' ').filter((it) => it.length <= 8).map((word) => ({ kind, word })));
const mix = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);

export default function create({ canvas, tone, cheer, signal, setScore, finish }) {
  let w = 0, h = 0, left = TIME, solved = 0, wait = 0, over = false, answer = '';
  const deck = mix(ALL);
  let kind, word, tiles, used; // used: tile numbers in the order tapped

  function next() {
    if (!deck.length) deck.push(...mix(ALL));
    ({ kind, word } = deck.pop());
    do tiles = mix([...word]); while (tiles.join('') === word);
    used = [];
    answer = '';
  }
  next();

  const size = () => Math.min(54, (w - 24) / tiles.length - 4);
  const place = (i, y) => [w / 2 + (i - (tiles.length - 1) / 2) * (size() + 4) - size() / 2, y];
  const slotY = () => h * 0.3, tileY = () => h * 0.52;
  const hit = (px, py, y) => {
    if (py < y - 6 || py > y + size() + 10) return -1;
    return tiles.findIndex((_, i) => { const [x] = place(i, y); return px >= x - 2 && px <= x + size() + 2; });
  };

  onTap(canvas, signal, (px, py) => {
    if (over || wait) return;
    const tool = TOOLS[buttonAt(3, 14, h - 62, w - 28, 46, px, py)];
    if (tool === 'Clear') used = [];
    if (tool === 'Mix') {
      tiles = mix(tiles);
      used = [];
    }
    if (tool === 'Skip') {
      answer = word;
      wait = 1.2;
      tone(260, 160, 0.15, 0.18);
    }
    if (tool) return;
    const back = hit(px, py, slotY());
    if (back >= 0 && back < used.length) {
      used.splice(back, 1);
      tone(320, 260, 0.05, 0.14);
      return;
    }
    const i = hit(px, py, tileY());
    if (i < 0 || used.includes(i)) return;
    used.push(i);
    tone(400 + used.length * 30, 430 + used.length * 30, 0.05, 0.15);
    if (used.length < tiles.length) return;
    const said = used.map((n) => tiles[n]).join('');
    if (said === word) {
      setScore(++solved);
      wait = 0.8;
      cheer();
    } else {
      used = [];
      tone(200, 120, 0.2, 0.2);
    }
  });

  return {
    resize(width, height) { [w, h] = [width, height]; },
    update(dt) {
      if (over) return;
      left = Math.max(0, left - dt);
      if (wait && (wait = Math.max(0, wait - dt)) === 0) next();
      if (left) return;
      over = true;
      tone(300, 100, 0.4, 0.22);
      finish({ score: solved, title: "Time's up", hold: 600 });
    },
    draw(g) {
      halftone(g, w, h, ORANGE);
      box(g, 14, 16, w - 28, 24, WHITE);
      g.fillStyle = left < 15 ? RED : GREEN;
      g.fillRect(16, 18, (w - 32) * (left / TIME), 20);
      text(g, `${Math.ceil(left)}`, w / 2, 29, 22);
      text(g, `Theme: ${kind}`, w / 2, h * 0.2, 30, { fill: WHITE, outline: 7 });
      const s = size(), right = wait && !answer;
      tiles.forEach((c, i) => {
        const [x, y] = place(i, slotY()), letter = answer ? answer[i] : tiles[used[i]];
        g.fillStyle = 'rgb(17 17 17 / .15)';
        g.fillRect(x, y, s, s);
        if (letter) {
          box(g, x, y, s, s, right ? GREEN : answer ? '#ffb3bf' : YELLOW, { shadow: 3, line: 3.5 });
          text(g, letter, x + s / 2, y + s / 2 + 1, s * 0.7);
        } else {
          g.fillStyle = INK;
          g.fillRect(x, y + s - 4, s, 4);
        }
        if (used.includes(i) || answer) return;
        const [tx, ty] = place(i, tileY());
        box(g, tx, ty, s, s, WHITE, { shadow: 4, line: 3.5 });
        text(g, c, tx + s / 2, ty + s / 2 + 1, s * 0.7);
      });
      if (right) burst(g, w / 2, h * 0.6, 95, 'YES!', { fill: RED });
      buttonRow(g, TOOLS, 14, h - 62, w - 28, 46);
    },
  };
}
