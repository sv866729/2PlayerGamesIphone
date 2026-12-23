// Snake. Swipe anywhere to turn; hitting a wall or yourself ends the run.
import { INK, WHITE, RED, YELLOW, PURPLE, GREEN, halftone, disc, box, text, burst } from '../js/comic.js';
import { onSwipe } from '../js/touch.js';

// The board is the same size on every iPhone so best scores compare.
const COLS = 15, ROWS = 21;

export default function create({ canvas, tone, signal, setScore, finish }) {
  let width = 0, height = 0, cell = 0, left = 0, top = 0;
  let snake = [[7, 10], [6, 10], [5, 10], [4, 10]]; // head first
  let lastTail = snake.at(-1);
  let dir = [1, 0];
  const turns = [];
  let food = [11, 10];
  let score = 0, progress = 0, started = false, over = false, crashed = false;

  /* ---------- Input ---------- */
  function turn(next) {
    if (over) return;
    if (!started) {
      started = true;
      // Any first swipe works, even one pointing back along the body.
      if (next[0] === -dir[0] && next[1] === -dir[1]) snake.reverse();
      lastTail = snake.at(-1);
      dir = next;
      progress = 1;
      return;
    }
    const from = turns.at(-1) ?? dir;
    const sameAxis = (next[0] === 0) === (from[0] === 0);
    if (!sameAxis && turns.length < 2) turns.push(next);
  }

  onSwipe(canvas, signal, turn, { repeat: true });

  /* ---------- Rules ---------- */
  const at = (list, [x, y]) => list.some((c) => c[0] === x && c[1] === y);

  function placeFood() {
    const free = [];
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) if (!at(snake, [x, y])) free.push([x, y]);
    }
    return free[Math.floor(Math.random() * free.length)] ?? null;
  }

  function end(title) {
    over = true;
    finish({ score, title });
  }

  function step() {
    dir = turns.shift() ?? dir;
    const head = [snake[0][0] + dir[0], snake[0][1] + dir[1]];
    const eating = at([food], head);
    // The tail square empties this step, unless the snake is growing.
    const body = eating ? snake : snake.slice(0, -1);
    const outside = head[0] < 0 || head[1] < 0 || head[0] >= COLS || head[1] >= ROWS;
    if (outside || at(body, head)) {
      tone(300, 70, 0.4, 0.25, 'sawtooth');
      progress = 1;
      crashed = true;
      end();
      return;
    }
    lastTail = snake.at(-1);
    snake = [head, ...body];
    if (!eating) return;
    score++;
    setScore(score);
    tone(440, 880, 0.1, 0.2);
    food = placeFood();
    if (!food) end('You filled the board!');
  }

  /* ---------- Drawing ---------- */
  const px = ([x, y]) => [left + (x + 0.5) * cell, top + (y + 0.5) * cell];
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

  return {
    resize(w, h) {
      width = w;
      height = h;
      cell = Math.min((w - 20) / COLS, (h - 12) / ROWS);
      left = (w - cell * COLS) / 2;
      top = (h - cell * ROWS) / 2;
    },

    update(dt) {
      if (!started) return;
      progress += dt * Math.min(6.5 + score * 0.12, 13); // squares per second
      while (progress >= 1 && !over) {
        progress -= 1;
        step();
      }
    },

    draw(g) {
      halftone(g, width, height, YELLOW);
      box(g, left - 5, top - 5, cell * COLS + 10, cell * ROWS + 10, PURPLE, { line: 5, shadow: 5 });
      g.fillStyle = 'rgb(17 17 17 / .07)';
      for (let y = 0; y < ROWS; y++) {
        for (let x = y % 2; x < COLS; x += 2) g.fillRect(left + x * cell, top + y * cell, cell, cell);
      }
      if (food) disc(g, ...px(food), cell * 0.44, RED, { line: 3 });

      // One thick line, with both ends sliding between squares.
      const t = started && !over ? progress : 1;
      const head = px(mix(snake[1], snake[0], t));
      const line = [head, ...snake.slice(1).map(px), px(mix(lastTail, snake.at(-1), t))];
      g.lineCap = g.lineJoin = 'round';
      for (const [color, size] of [[INK, 0.94], [GREEN, 0.66]]) {
        g.strokeStyle = color;
        g.lineWidth = cell * size;
        g.beginPath();
        line.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
        g.stroke();
      }

      g.fillStyle = INK;
      for (const side of [-1, 1]) {
        g.beginPath();
        g.arc(
          head[0] + (dir[0] * 0.08 - dir[1] * side * 0.18) * cell,
          head[1] + (dir[1] * 0.08 + dir[0] * side * 0.18) * cell,
          cell * 0.08, 0, Math.PI * 2,
        );
        g.fill();
      }

      if (!started) text(g, 'Swipe to start', width / 2, top + cell * 6, 38, { fill: WHITE, outline: 8 });
      if (crashed) burst(g, Math.max(100, Math.min(width - 100, head[0])), Math.max(80, head[1]), 85, 'BONK!');
    },
  };
}
