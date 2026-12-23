// Mine Finder. Dig every safe square. A number counts the mines touching it.
// Tap digs or flags, depending on the switch; holding a square always flags it.
import { INK, WHITE, RED, YELLOW, BLUE, SKY, halftone, disc, box, text, burst } from '../js/comic.js';

const COLS = 9, ROWS = 12, MINES = 16;
const HOLD = 0.35; // seconds
const NUMBERS = [, '#0a5cff', '#0b7a2f', '#d4142f', '#5b2bb5', '#8a3b00', '#00707a', INK, '#555'];

export default function create({ canvas, tone, signal, setScore, finish }) {
  let w = 0, h = 0, cell = 0, left = 0, top = 0, controls = 0;
  const cells = Array.from({ length: COLS * ROWS }, (_, i) => ({
    x: i % COLS, y: Math.floor(i / COLS), mine: false, open: false, flag: false, near: 0,
  }));
  let started = false, over = false, flagging = false, time = 0, shown = 0;
  let press = null; // { id, x, y, target, age }
  let boom = null;

  const at = (x, y) => (x >= 0 && y >= 0 && x < COLS && y < ROWS ? cells[y * COLS + x] : null);
  const around = (c) => [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => at(c.x + dx, c.y + dy))).filter((n) => n && n !== c);

  /* ---------- Rules ---------- */
  // Mines are laid after the first dig, never on or beside it.
  function lay(firstCell) {
    const safe = new Set([firstCell, ...around(firstCell)]);
    const spots = cells.filter((c) => !safe.has(c));
    for (let n = 0; n < MINES; n++) {
      spots.splice(Math.floor(Math.random() * spots.length), 1)[0].mine = true;
    }
    for (const c of cells) c.near = around(c).filter((n) => n.mine).length;
    started = true;
  }

  function open(first) {
    const queue = [first];
    while (queue.length) {
      const c = queue.pop();
      if (c.open || c.flag) continue;
      c.open = true;
      if (c.mine) {
        boom = c;
        return;
      }
      if (!c.near) queue.push(...around(c));
    }
  }

  function dig(c) {
    if (c.flag) return;
    if (!started) lay(c);
    if (c.open) {
      // A finished number: digging it opens the rest of its neighbours.
      const next = around(c);
      if (!c.near || next.filter((n) => n.flag).length !== c.near) return;
      for (const n of next) if (!boom) open(n);
    } else {
      open(c);
    }
    if (boom) {
      over = true;
      tone(200, 40, 0.6, 0.35, 'sawtooth');
      finish({ score: shown, won: false, title: 'Boom!', hold: 1400 });
    } else if (cells.every((n) => n.open || n.mine)) {
      over = true;
      [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.16, 0.2, 'triangle', i * 0.09));
      finish({ score: Math.max(1, shown), title: 'All clear!', hold: 1000 });
    } else {
      tone(420, 360, 0.05, 0.16);
    }
  }

  function flag(c) {
    if (c.open) return;
    c.flag = !c.flag;
    tone(c.flag ? 620 : 420, c.flag ? 780 : 340, 0.07, 0.18);
  }

  /* ---------- Input ---------- */
  function targetAt(x, y) {
    if (y >= controls - 6) return x < w / 2 ? 'dig' : 'flag';
    return at(Math.floor((x - left) / cell), Math.floor((y - top) / cell));
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (over || press) return;
    const area = canvas.getBoundingClientRect();
    const x = e.clientX - area.left, y = e.clientY - area.top;
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, target: targetAt(x, y), age: 0 };
  }, { signal });
  canvas.addEventListener('pointermove', (e) => {
    if (press?.id === e.pointerId && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 18) press.target = null;
  }, { signal });
  canvas.addEventListener('pointerup', (e) => {
    if (press?.id !== e.pointerId) return;
    const { target } = press;
    press = null;
    if (!target || over) return;
    if (typeof target === 'string') flagging = target === 'flag';
    else if (flagging && !target.open) flag(target);
    else dig(target);
  }, { signal });
  canvas.addEventListener('pointercancel', (e) => { if (press?.id === e.pointerId) press = null; }, { signal });

  /* ---------- Drawing ---------- */
  function drawFlag(g, x, y, s) {
    g.strokeStyle = INK;
    g.lineWidth = Math.max(2, s * 0.1);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(x - s * 0.18, y + s * 0.34);
    g.lineTo(x - s * 0.18, y - s * 0.32);
    g.lineTo(x + s * 0.3, y - s * 0.12);
    g.lineTo(x - s * 0.18, y + s * 0.08);
    g.fillStyle = RED;
    g.fill();
    g.stroke();
  }

  function drawMine(g, x, y, s) {
    g.strokeStyle = INK;
    g.lineWidth = s * 0.1;
    g.beginPath();
    for (let a = 0; a < 4; a++) {
      const dx = Math.cos((a * Math.PI) / 4) * s * 0.38, dy = Math.sin((a * Math.PI) / 4) * s * 0.38;
      g.moveTo(x - dx, y - dy);
      g.lineTo(x + dx, y + dy);
    }
    g.stroke();
    disc(g, x, y, s * 0.27, INK, { line: 0 });
    disc(g, x - s * 0.08, y - s * 0.08, s * 0.07, WHITE, { line: 0 });
  }

  return {
    resize(width, height) {
      w = width;
      h = height;
      cell = Math.floor(Math.min((w - 24) / COLS, (h - 88) / ROWS));
      left = (w - cell * COLS) / 2;
      const spare = h - cell * ROWS - 52;
      top = spare / 3;
      controls = top + cell * ROWS + spare / 3;
    },

    update(dt) {
      if (press) {
        press.age += dt;
        if (press.age > HOLD && press.target && typeof press.target === 'object') {
          flag(press.target);
          press.target = null;
        }
      }
      if (!started || over) return;
      time += dt;
      if (Math.floor(time) !== shown) setScore(shown = Math.floor(time));
    },

    draw(g) {
      halftone(g, w, h, SKY);
      box(g, left - 5, top - 5, cell * COLS + 10, cell * ROWS + 10, INK, { shadow: 4 });
      for (const c of cells) {
        const x = left + c.x * cell, y = top + c.y * cell;
        const mx = x + cell / 2, my = y + cell / 2;
        const held = press?.target === c;
        g.fillStyle = c.open ? (c.mine ? RED : WHITE) : held ? '#ffffff' : (c.x + c.y) % 2 ? '#4fb9ff' : BLUE;
        g.fillRect(x + 1, y + 1, cell - 2, cell - 2);
        if (c.mine && over && (boom || c.open)) drawMine(g, mx, my, cell);
        else if (c.flag) drawFlag(g, mx, my, cell);
        else if (c.open && c.near) text(g, String(c.near), mx, my + 1, cell * 0.72, { fill: NUMBERS[c.near] });
      }

      const bw = (cell * COLS - 14) / 2;
      const left2 = left + bw + 14;
      box(g, left, controls, bw, 48, flagging ? WHITE : YELLOW, { shadow: flagging ? 0 : 5 });
      text(g, 'Dig', left + bw / 2, controls + 25, 27);
      box(g, left2, controls, bw, 48, flagging ? YELLOW : WHITE, { shadow: flagging ? 5 : 0 });
      text(g, `Flag  ${MINES - cells.filter((c) => c.flag).length}`, left2 + bw / 2 + 12, controls + 25, 27);
      drawFlag(g, left2 + bw / 2 - 48, controls + 24, 34);

      if (boom) {
        const x = left + (boom.x + 0.5) * cell, y = top + (boom.y + 0.5) * cell;
        burst(g, Math.max(110, Math.min(w - 110, x)), Math.max(90, y - 70), 95, 'BOOM!');
      }
    },
  };
}
