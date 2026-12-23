// Hangman for two. You share one hidden word and take turns guessing letters.
// Wrong guesses cost only you. Finish the word to win the round; first to 3.
import { INK, WHITE, RED, GREEN, PINK, YELLOW, PLAYERS, halftone, box, text, burst, face } from '../js/comic.js';
import { onTap } from '../js/touch.js';

const WIN = 3, LIVES = 6;
const KEYS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
const WORDS = {
  Animal: 'ELEPHANT GIRAFFE PENGUIN DOLPHIN KANGAROO SQUIRREL HEDGEHOG OCTOPUS LEOPARD RACCOON CROCODILE FLAMINGO CHEETAH HAMSTER BUTTERFLY JELLYFISH PORCUPINE WALRUS LOBSTER CHIPMUNK',
  Food: 'PANCAKE SPAGHETTI AVOCADO SANDWICH CUPCAKE BURRITO PRETZEL MUSHROOM PINEAPPLE CHOCOLATE BLUEBERRY OMELETTE POPCORN CINNAMON DUMPLING BROCCOLI WAFFLE CUCUMBER CHEESECAKE LEMONADE',
  Place: 'LIBRARY AIRPORT CASTLE VOLCANO HOSPITAL MUSEUM DESERT HARBOR THEATER JUNGLE LIGHTHOUSE STADIUM BAKERY AQUARIUM PYRAMID ISLAND WATERFALL FARMHOUSE',
  Thing: 'UMBRELLA TELESCOPE BACKPACK KEYBOARD CANDLE SCISSORS LADDER BLANKET COMPASS MAGNET TOASTER PILLOW SUITCASE TREASURE ROCKET LANTERN BICYCLE PARACHUTE SKATEBOARD CALENDAR',
  Activity: 'SWIMMING CAMPING PAINTING JUGGLING BOWLING FISHING SKIING DANCING COOKING GARDENING HIKING WRESTLING KNITTING SURFING SINGING ARCHERY',
};
const ALL = Object.entries(WORDS).flatMap(([kind, words]) => words.split(' ').map((word) => ({ kind, word })));

export default function create({ canvas, tone, cheer, signal, first, finish }) {
  let w = 0, h = 0;
  let turn = first, starter = first, wait = 0, winner = -1, over = false;
  const score = [0, 0], used = new Set();
  let puzzle, guessed, wrong, message;

  function newRound() {
    do puzzle = ALL[Math.floor(Math.random() * ALL.length)]; while (used.has(puzzle.word));
    used.add(puzzle.word);
    guessed = new Set();
    wrong = [0, 0];
    winner = -1;
    message = '';
    turn = starter;
  }
  newRound();

  // The board turns to face whoever is guessing.
  const keyTop = () => h - 232;
  const keyAt = (x, y) => {
    const row = Math.floor((y - keyTop()) / 50);
    if (row < 0 || row > 2) return '';
    const kw = (w - 16) / 10;
    return KEYS[row][Math.floor((x - (w - KEYS[row].length * kw) / 2) / kw)] ?? '';
  };

  onTap(canvas, signal, (px, py) => {
    if (over || wait) return;
    const key = turn ? keyAt(w - px, h - py) : keyAt(px, py);
    if (!key || guessed.has(key)) return;
    guessed.add(key);
    if (puzzle.word.includes(key)) {
      tone(440, 660, 0.1, 0.2);
      message = 'Yes! Go again';
      if ([...puzzle.word].every((c) => guessed.has(c))) endRound(turn);
      return;
    }
    tone(260, 140, 0.16, 0.22);
    wrong[turn]++;
    if (wrong[turn] === LIVES) endRound(1 - turn);
    else {
      message = '';
      turn = 1 - turn;
    }
  });

  function endRound(player) {
    winner = player;
    score[player]++;
    wait = 2.4;
    cheer();
    if (score[player] < WIN) return;
    over = true;
    finish({ winner: player, score: [...score], hold: 2000 });
  }

  function gallows(g, x, y, s, misses, color) {
    const part = (n, draw) => {
      if (misses < n) return;
      g.beginPath();
      draw();
      g.stroke();
    };
    g.strokeStyle = INK;
    g.lineWidth = 5;
    g.lineCap = g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(x - s * 0.6, y + s);
    g.lineTo(x + s * 0.2, y + s);
    g.moveTo(x - s * 0.35, y + s);
    g.lineTo(x - s * 0.35, y - s);
    g.lineTo(x + s * 0.35, y - s);
    g.lineTo(x + s * 0.35, y - s * 0.75);
    g.stroke();
    const cx = x + s * 0.35;
    if (misses) {
      g.beginPath();
      g.arc(cx, y - s * 0.52, s * 0.21, 0, Math.PI * 2);
      g.fillStyle = color;
      g.fill();
      g.stroke();
    }
    part(2, () => { g.moveTo(cx, y - s * 0.3); g.lineTo(cx, y + s * 0.25); });
    part(3, () => { g.moveTo(cx, y - s * 0.15); g.lineTo(cx - s * 0.28, y + s * 0.08); });
    part(4, () => { g.moveTo(cx, y - s * 0.15); g.lineTo(cx + s * 0.28, y + s * 0.08); });
    part(5, () => { g.moveTo(cx, y + s * 0.25); g.lineTo(cx - s * 0.24, y + s * 0.65); });
    part(6, () => { g.moveTo(cx, y + s * 0.25); g.lineTo(cx + s * 0.24, y + s * 0.65); });
  }

  return {
    resize(width, height) { [w, h] = [width, height]; },

    update(dt) {
      if (!wait || over) return;
      wait = Math.max(0, wait - dt);
      if (wait) return;
      starter = 1 - starter;
      newRound();
    },

    draw(g) {
      g.save();
      face(g, w, h, turn);
      halftone(g, w, h, PINK);
      const s = Math.min(62, (h - 380) / 2.6), y = 26 + s;
      for (const p of [0, 1]) {
        const x = w * (p === turn ? 0.27 : 0.73);
        gallows(g, x, y, s, wrong[p], PLAYERS[p]);
        box(g, x - 74, y + s + 12, 148, 34, PLAYERS[p], { line: 3.5, shadow: p === turn ? 4 : 0 });
        text(g, `${p === turn ? 'You' : 'Them'}  ${score[p]}/${WIN}`, x, y + s + 30, 21);
      }

      const { word, kind } = puzzle, step = Math.min(36, (w - 24) / word.length);
      const mid = (y + s + 46 + keyTop()) / 2;
      text(g, winner >= 0 ? `The word was ${word}` : `${kind}, ${word.length} letters`, w / 2, mid - 32, 23);
      [...word].forEach((c, i) => {
        const x = w / 2 + (i - (word.length - 1) / 2) * step;
        g.fillStyle = INK;
        g.fillRect(x - step * 0.42, mid + 24, step * 0.84, 5);
        if (guessed.has(c)) text(g, c, x, mid + 6, step * 1.05);
        else if (winner >= 0) text(g, c, x, mid + 6, step * 1.05, { fill: '#d4142f' });
      });

      const kw = (w - 16) / 10;
      KEYS.forEach((row, r) => [...row].forEach((key, i) => {
        const x = (w - row.length * kw) / 2 + i * kw, ky = keyTop() + r * 50;
        const done = guessed.has(key), hit = done && word.includes(key);
        box(g, x + 2, ky + 2, kw - 4, 43, done ? (hit ? GREEN : '#cf8fa8') : WHITE, { line: 3, shadow: done ? 0 : 2.5 });
        text(g, key, x + kw / 2, ky + 25, 26, { fill: done && !hit ? 'rgb(17 17 17 / .45)' : INK });
      }));
      box(g, w / 2 - 85, h - 68, 170, 44, PLAYERS[turn], { shadow: 5 });
      text(g, message || 'Your guess', w / 2, h - 45, 25);
      g.restore();
      if (winner >= 0) {
        for (const p of [0, 1]) {
          g.save();
          face(g, w, h, p);
          burst(g, w / 2, h * 0.8, 100, p === winner ? 'ROUND!' : 'OH NO!', { fill: p === winner ? RED : YELLOW });
          g.restore();
        }
      }
    },
  };
}
