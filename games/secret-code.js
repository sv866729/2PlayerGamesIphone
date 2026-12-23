// Secret Code. Every letter of a proverb has been swapped for another. Work out
// which is which to read it.
import { INK, WHITE, YELLOW, GREEN, SKY, halftone, box, text } from '../js/comic.js';
import { stopwatch } from '../js/clock.js';
import { onTap } from '../js/touch.js';

// Traditional sayings, so nobody owns the words.
export const SAYINGS = [
  'A STITCH IN TIME SAVES NINE', 'THE EARLY BIRD CATCHES THE WORM', 'TOO MANY COOKS SPOIL THE BROTH',
  'ACTIONS SPEAK LOUDER THAN WORDS', 'A ROLLING STONE GATHERS NO MOSS', 'BIRDS OF A FEATHER FLOCK TOGETHER',
  'EVERY CLOUD HAS A SILVER LINING', 'MANY HANDS MAKE LIGHT WORK', 'BETTER LATE THAN NEVER',
  'PRACTICE MAKES PERFECT', 'LOOK BEFORE YOU LEAP', 'THE GRASS IS ALWAYS GREENER ON THE OTHER SIDE',
  'YOU CANNOT TEACH AN OLD DOG NEW TRICKS', 'WHEN THE CAT IS AWAY THE MICE WILL PLAY', 'ALL THAT GLITTERS IS NOT GOLD',
  'AN APPLE A DAY KEEPS THE DOCTOR AWAY', 'ROME WAS NOT BUILT IN A DAY', 'WHERE THERE IS SMOKE THERE IS FIRE',
  'DO NOT COUNT YOUR CHICKENS BEFORE THEY HATCH', 'A WATCHED POT NEVER BOILS', 'STRIKE WHILE THE IRON IS HOT',
  'TWO HEADS ARE BETTER THAN ONE', 'OUT OF SIGHT OUT OF MIND', 'DO NOT PUT ALL YOUR EGGS IN ONE BASKET',
];
const AZ = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'], KEYS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

/** A code in which no letter stands for itself. */
export function newCode() {
  for (;;) {
    const mixed = AZ.map((c) => [Math.random(), c]).sort((a, b) => a[0] - b[0]).map(([, c]) => c);
    if (mixed.every((c, i) => c !== AZ[i])) return Object.fromEntries(AZ.map((c, i) => [c, mixed[i]]));
  }
}
let lately = '';

export default function create({ canvas, tone, cheer, signal, setScore, finish }) {
  let w = 0, h = 0, over = false, spots = [], cw = 0, ch = 0;
  const choices = SAYINGS.filter((s) => s !== lately);
  const saying = lately = choices[Math.floor(Math.random() * choices.length)];
  const code = newCode(), secret = [...saying].map((c) => code[c] ?? ' '), clock = stopwatch(setScore);
  const letters = [...new Set(saying.replaceAll(' ', ''))];
  const guess = {}, given = new Set(); // guess: secret letter -> your letter
  for (const c of letters.sort(() => Math.random() - 0.5).slice(0, 2)) { // two to get started
    guess[code[c]] = c;
    given.add(code[c]);
  }
  const nextGap = (from) => {
    for (let n = 1; n <= secret.length; n++) {
      const c = secret[(from + n) % secret.length];
      if (c !== ' ' && !guess[c]) return (from + n) % secret.length;
    }
    return from;
  };
  let picked = nextGap(-1);

  function layout() {
    const longest = Math.max(...saying.split(' ').map((s) => s.length));
    const perLine = Math.max(longest, 12);
    cw = Math.min(30, (w - 20) / perLine);
    const lines = [[]];
    for (const word of saying.split(' ')) {
      const used = lines.at(-1).reduce((n, s) => n + s.length + 1, 0);
      if (used && used + word.length > perLine) lines.push([]);
      lines.at(-1).push(word);
    }
    const room = h - 210;
    ch = Math.min(66, room / lines.length);
    spots = [];
    let i = 0;
    lines.forEach((words, row) => {
      const line = words.join(' ');
      [...line].forEach((_, k) => { spots[i++] = [w / 2 + (k - (line.length - 1) / 2) * cw, (room - ch * lines.length) / 2 + 10 + row * ch]; });
      i++; // the space that the line break replaced
    });
  }

  const keyTop = () => h - 200, kw = () => (w - 16) / 10;
  onTap(canvas, signal, (px, py) => {
    if (over) return;
    if (py < keyTop()) {
      const i = spots.findIndex((s, n) => s && secret[n] !== ' ' && Math.abs(px - s[0]) <= cw / 2 + 1 && py >= s[1] - 4 && py <= s[1] + ch);
      if (i >= 0) picked = i;
      return;
    }
    const row = Math.floor((py - keyTop()) / 48);
    if (row > 2) {
      type('');
      return;
    }
    const key = KEYS[row][Math.floor((px - (w - KEYS[row].length * kw()) / 2) / kw())];
    if (key) type(key);
  });
  addEventListener('keydown', (e) => { if (/^[a-z]$/i.test(e.key) && !over) type(e.key.toUpperCase()); }, { signal });

  function type(key) {
    const c = secret[picked];
    if (given.has(c)) {
      tone(170, 140, 0.09, 0.14);
      return;
    }
    for (const other of Object.keys(guess)) if (guess[other] === key && !given.has(other)) delete guess[other];
    if (Object.entries(guess).some(([, v]) => v === key)) return; // already given
    if (key) guess[c] = key;
    else delete guess[c];
    tone(key ? 460 : 300, key ? 520 : 240, 0.05, 0.15);
    if (secret.every((s, i) => s === ' ' || guess[s] === saying[i])) {
      over = true;
      cheer();
      finish({ score: clock.seconds, title: 'Cracked it!', hold: 1800 });
    } else if (key) picked = nextGap(picked);
  }

  return {
    resize(width, height) {
      [w, h] = [width, height];
      layout();
    },
    update(dt) { if (!over) clock.tick(dt); },
    draw(g) {
      halftone(g, w, h, SKY);
      secret.forEach((c, i) => {
        if (c === ' ' || !spots[i]) return;
        const [x, y] = spots[i], same = c === secret[picked] && !over;
        g.fillStyle = over ? GREEN : i === picked ? YELLOW : same ? '#fff3b8' : given.has(c) ? '#dddddd' : WHITE;
        g.fillRect(x - cw / 2 + 1, y, cw - 2, ch * 0.52);
        g.strokeStyle = INK;
        g.lineWidth = 2;
        g.strokeRect(x - cw / 2 + 1, y, cw - 2, ch * 0.52);
        if (guess[c]) text(g, guess[c], x, y + ch * 0.27, Math.min(cw, ch * 0.5) * 0.95);
        text(g, c, x, y + ch * 0.7, Math.min(cw * 0.62, ch * 0.3), { fill: 'rgb(17 17 17 / .6)' });
      });
      const used = new Set(Object.values(guess));
      KEYS.forEach((row, r) => [...row].forEach((key, i) => {
        const x = (w - row.length * kw()) / 2 + i * kw(), y = keyTop() + r * 48, done = used.has(key);
        box(g, x + 2, y + 2, kw() - 4, 41, done ? '#9cc4d4' : WHITE, { line: 3, shadow: done ? 0 : 2.5 });
        text(g, key, x + kw() / 2, y + 24, 25, { fill: done ? 'rgb(17 17 17 / .5)' : INK });
      }));
      box(g, w / 2 - 70, h - 50, 140, 40, WHITE, { shadow: 4 });
      text(g, 'Erase', w / 2, h - 28, 24);
    },
  };
}
