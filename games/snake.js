// Snake. Swipe anywhere to turn; hitting a wall or yourself ends the run.
// The board is the same size on every iPhone so best scores compare.
const COLS = 15, ROWS = 21;
const SWIPE = 16; // px a finger moves before it counts as a turn
const DIRS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };

export default function create({ canvas, tone, signal, setScore, finish }) {
  let width = 0, height = 0, cell = 0, left = 0, top = 0;
  let snake = [[7, 10], [6, 10], [5, 10], [4, 10]]; // head first
  let lastTail = snake.at(-1);
  let dir = DIRS.ArrowRight;
  const turns = [];
  let food = [11, 10];
  let score = 0, progress = 0, started = false, over = false;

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

  let finger = null;
  canvas.addEventListener('pointerdown', (e) => {
    finger = { id: e.pointerId, x: e.clientX, y: e.clientY };
  }, { signal });
  canvas.addEventListener('pointermove', (e) => {
    if (finger?.id !== e.pointerId) return;
    const dx = e.clientX - finger.x, dy = e.clientY - finger.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE) return;
    // Measure the next turn from here, so one long drag can steer many times.
    finger.x = e.clientX;
    finger.y = e.clientY;
    turn(Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]);
  }, { signal });
  for (const type of ['pointerup', 'pointercancel']) {
    canvas.addEventListener(type, (e) => { if (finger?.id === e.pointerId) finger = null; }, { signal });
  }
  addEventListener('keydown', (e) => DIRS[e.key] && turn(DIRS[e.key]), { signal });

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
      g.clearRect(0, 0, width, height);
      g.fillStyle = '#7a4fc9';
      g.beginPath();
      g.roundRect(left - 4, top - 4, cell * COLS + 8, cell * ROWS + 8, 14);
      g.fill();
      g.fillStyle = '#7247c0';
      for (let y = 0; y < ROWS; y++) {
        for (let x = y % 2; x < COLS; x += 2) g.fillRect(left + x * cell, top + y * cell, cell, cell);
      }

      if (food) {
        const [x, y] = px(food);
        g.fillStyle = '#ff6b5b';
        g.beginPath();
        g.arc(x, y, cell * 0.36, 0, Math.PI * 2);
        g.fill();
      }

      // One thick line, with both ends sliding between squares.
      const t = started && !over ? progress : 1;
      const head = px(mix(snake[1], snake[0], t));
      const line = [head, ...snake.slice(1).map(px), px(mix(lastTail, snake.at(-1), t))];
      g.strokeStyle = '#c6f04d';
      g.lineWidth = cell * 0.74;
      g.lineCap = g.lineJoin = 'round';
      g.beginPath();
      line.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.stroke();

      g.fillStyle = '#26123f';
      for (const side of [-1, 1]) {
        g.beginPath();
        g.arc(
          head[0] + (dir[0] * 0.08 - dir[1] * side * 0.18) * cell,
          head[1] + (dir[1] * 0.08 + dir[0] * side * 0.18) * cell,
          cell * 0.08, 0, Math.PI * 2,
        );
        g.fill();
      }

      if (!started) {
        g.fillStyle = '#f3f8f4';
        g.font = '800 24px ui-rounded, "SF Pro Rounded", system-ui, sans-serif';
        g.textAlign = 'center';
        g.fillText('Swipe to start', width / 2, top + cell * 7);
      }
    },
  };
}
