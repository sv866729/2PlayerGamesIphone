// 2048. Swipe to slide every tile; equal tiles merge. Play until no move is left.
import { INK, WHITE, RED, YELLOW, BLUE, SKY, PINK, GREEN, PURPLE, ORANGE, halftone, box, text } from '../js/comic.js';
import { onSwipe } from '../js/touch.js';

const N = 4, SLIDE = 0.11; // seconds
const COLORS = {
  2: WHITE, 4: '#fff6a8', 8: ORANGE, 16: '#ff8a5c', 32: RED, 64: PINK,
  128: PURPLE, 256: SKY, 512: BLUE, 1024: GREEN, 2048: YELLOW,
};

export default function create({ canvas, tone, signal, setScore, finish }) {
  let w = 0, h = 0, cell = 0, left = 0, top = 0;
  let tiles = [];  // { value, x, y, fromX, fromY, fresh }
  let merged = []; // tiles sliding under the one they merged into
  let age = SLIDE, score = 0, moved = false, over = false;

  const tileAt = (x, y) => tiles.find((t) => t.x === x && t.y === y);

  function add() {
    const free = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!tileAt(x, y)) free.push([x, y]);
    const [x, y] = free[Math.floor(Math.random() * free.length)];
    tiles.push({ value: Math.random() < 0.9 ? 2 : 4, x, y, fromX: x, fromY: y, fresh: true });
  }

  function stuck() {
    return tiles.length === N * N && !tiles.some((t) => (
      tileAt(t.x + 1, t.y)?.value === t.value || tileAt(t.x, t.y + 1)?.value === t.value));
  }

  function slide([dx, dy]) {
    if (over) return;
    const next = [], gone = [];
    let changed = false, gained = 0;
    for (let lane = 0; lane < N; lane++) {
      // The tiles in this row or column, starting from the side they slide to.
      const line = tiles.filter((t) => (dx ? t.y : t.x) === lane)
        .sort((a, b) => (dx ? (b.x - a.x) * dx : (b.y - a.y) * dy));
      let spot = 0, last = null;
      for (const t of line) {
        const merge = last && !last.doubled && last.value === t.value;
        const at = merge ? spot - 1 : spot++;
        const along = (dx || dy) > 0 ? N - 1 - at : at;
        const moving = { value: t.value, fromX: t.x, fromY: t.y, x: dx ? along : lane, y: dx ? lane : along };
        if (moving.x !== t.x || moving.y !== t.y) changed = true;
        if (merge) {
          gone.push({ ...last }, moving);
          last.value *= 2;
          last.doubled = true;
          gained += last.value;
        } else {
          next.push(moving);
          last = moving;
        }
      }
    }
    if (!changed) return;
    tiles = next;
    merged = gone;
    moved = true;
    age = 0;
    add();
    if (gained) {
      score += gained;
      setScore(score);
      tone(330, 330 + Math.min(gained, 1024), 0.1, 0.2);
    } else {
      tone(220, 190, 0.05, 0.12);
    }
    if (stuck()) {
      over = true;
      const top = Math.max(...tiles.map((t) => t.value));
      finish({ score, title: top >= 2048 ? 'Amazing!' : 'No moves left', hold: 900 });
      age = SLIDE; // the loop stops now, so show the final board
    }
  }

  add();
  add();
  onSwipe(canvas, signal, slide);

  function drawTile(g, t, slid, size = 1) {
    const x = left + (t.fromX + (t.x - t.fromX) * slid) * cell;
    const y = top + (t.fromY + (t.y - t.fromY) * slid) * cell;
    const s = (cell - 12) * size, inset = (cell - s) / 2;
    box(g, x + inset, y + inset, s, s, COLORS[t.value] ?? INK, { shadow: 4 });
    const digits = String(t.value).length;
    text(g, String(t.value), x + cell / 2, y + cell / 2 + 2, cell * size * [0, 0.62, 0.56, 0.46, 0.37, 0.3, 0.26][digits], {
      fill: t.value > 2048 ? WHITE : INK,
    });
  }

  return {
    resize(width, height) {
      w = width;
      h = height;
      cell = Math.min(w - 48, h - 90) / N;
      left = (w - cell * N) / 2;
      top = (h - cell * N) / 2 - 10;
    },

    update(dt) { age += dt; },

    draw(g) {
      halftone(g, w, h, ORANGE);
      const size = cell * N;
      box(g, left - 8, top - 8, size + 16, size + 16, '#7c5230', { line: 5, shadow: 7 });
      g.fillStyle = 'rgb(255 255 255 / .16)';
      for (let y = 0; y < N; y++) {
        for (let x = 0; x < N; x++) g.fillRect(left + x * cell + 6, top + y * cell + 6, cell - 12, cell - 12);
      }
      const slid = Math.min(age / SLIDE, 1);
      const pop = Math.min(Math.max(age / SLIDE - 1, 0), 1); // merges and new tiles follow the slide
      if (slid < 1) merged.forEach((t) => drawTile(g, t, slid));
      for (const t of tiles) {
        if (t.fresh) {
          if (pop > 0 || !moved || over) drawTile(g, t, 1, moved && !over ? 0.4 + 0.6 * pop : 1);
        } else if (!t.doubled) {
          drawTile(g, t, slid);
        } else if (slid === 1) {
          drawTile(g, t, 1, 1 + 0.12 * Math.sin(pop * Math.PI));
        }
      }
      if (!moved) text(g, 'Swipe to slide the tiles', w / 2, top + size + 42, 28);
    },
  };
}
