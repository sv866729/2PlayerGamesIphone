// Tower (the Tower of Hanoi). Move the whole stack to the right-hand post, one
// disc at a time, never putting a bigger disc on a smaller one.
import { INK, WHITE, RED, YELLOW, GREEN, PURPLE, ORANGE, SKY, halftone, box, text } from '../js/comic.js';
import { stopwatch } from '../js/clock.js';

const DISCS = 5, BEST = 2 ** DISCS - 1, COLORS = [RED, ORANGE, YELLOW, GREEN, PURPLE];

export default function create({ canvas, tone, cheer, signal, setScore, finish }) {
  let w = 0, h = 0, over = false, moves = 0;
  const posts = [[...Array(DISCS).keys()].reverse(), [], []], clock = stopwatch(setScore); // sizes, biggest first
  let held = null; // { from, id, x, y, sx, sy, moved }

  const spot = (e) => {
    const area = canvas.getBoundingClientRect();
    return [e.clientX - area.left, e.clientY - area.top];
  };
  const postAt = (x) => Math.max(0, Math.min(2, Math.floor((x / w) * 3)));
  const fits = (size, post) => !posts[post].length || posts[post].at(-1) > size;

  function drop(to) {
    const { from } = held, size = posts[from].at(-1);
    held = null;
    if (to === from) return;
    if (!fits(size, to)) {
      tone(170, 120, 0.12, 0.2);
      return;
    }
    posts[to].push(posts[from].pop());
    moves++;
    tone(260 + size * 40, 220 + size * 40, 0.08, 0.25);
    if (posts[2].length < DISCS) return;
    over = true;
    cheer();
    finish({ score: clock.seconds, title: moves === BEST ? 'Perfect!' : 'Tower built!', hold: 900 });
  }

  // Drag a disc across, or tap one post and then another.
  canvas.addEventListener('pointerdown', (e) => {
    if (over || held?.id != null) return;
    const [x, y] = spot(e), post = postAt(x);
    if (held) { // the second tap of a pair
      drop(post);
      return;
    }
    if (posts[post].length) held = { from: post, id: e.pointerId, x, y, sx: x, sy: y, moved: false };
  }, { signal });
  canvas.addEventListener('pointermove', (e) => {
    if (held?.id !== e.pointerId) return;
    [held.x, held.y] = spot(e);
    if (Math.hypot(held.x - held.sx, held.y - held.sy) > 10) held.moved = true;
  }, { signal });
  canvas.addEventListener('pointerup', (e) => {
    if (held?.id !== e.pointerId) return;
    if (held.moved) drop(postAt(held.x));
    else held.id = null;
  }, { signal });
  canvas.addEventListener('pointercancel', (e) => { if (held?.id === e.pointerId) held = null; }, { signal });

  return {
    resize(width, height) { [w, h] = [width, height]; },
    update(dt) { if (!over) clock.tick(dt); },
    draw(g) {
      halftone(g, w, h, SKY);
      const base = h * 0.68, third = w / 3, thick = Math.min(38, h * 0.06), tall = thick * (DISCS + 1.4);
      const lit = held && !held.moved ? held.from : -1;
      for (let p = 0; p < 3; p++) {
        box(g, third * (p + 0.5) - 6, base - tall, 12, tall, '#8d5a2b', { line: 3.5 });
        if (p === 2) text(g, 'Goal', third * 2.5, base + 48, 26, { fill: YELLOW, outline: 7 });
      }
      box(g, 6, base, w - 12, 20, '#d99a5b', { shadow: 5 });
      const disc = (size, x, y) => {
        const wide = third * (0.36 + (size / (DISCS - 1)) * 0.58);
        box(g, x - wide / 2, y, wide, thick - 3, COLORS[size], { line: 3.5, shadow: 2 });
      };
      posts.forEach((post, p) => post.forEach((size, i) => {
        const top = held?.from === p && i === post.length - 1;
        if (top && held.moved) return;
        disc(size, third * (p + 0.5), top && lit === p ? base - tall - thick : base - (i + 1) * thick);
      }));
      if (held?.moved) disc(posts[held.from].at(-1), held.x, held.y - thick);
      text(g, `Moves: ${moves}`, w / 2, 40, 32, { fill: WHITE, outline: 8 });
      text(g, `Best possible: ${BEST}`, w / 2, 74, 22, { fill: INK });
    },
  };
}
