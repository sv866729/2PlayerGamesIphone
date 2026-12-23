// Bowling. Slide to line up, then flick forward. Five frames each, with the
// usual bonuses for strikes and spares.
import { INK, WHITE, RED, YELLOW, SKY, PLAYERS, halftone, disc, box, text, burst, face } from '../js/comic.js';
import { slide, collide } from '../js/discs.js';

const FRAMES = 5, LANE = 150, R = 14, PIN = 7, STEP = 1 / 240;

/** Total for a list of frames, each a list of pins knocked down per roll. */
export function total(frames) {
  const rolls = frames.flat();
  let sum = 0, at = 0;
  for (const frame of frames.slice(0, FRAMES)) {
    const [a = 0, b = 0] = frame;
    const bonus = a === 10 ? 3 : a + b === 10 && frame.length > 1 ? 3 : frame.length;
    sum += rolls.slice(at, at + bonus).reduce((x, y) => x + y, 0);
    at += frame.length;
  }
  return sum;
}
/** Is this frame finished? The last one gives extra rolls for a strike or spare. */
export function done(frame, last) {
  const [a, b] = frame;
  if (last && (a === 10 || a + b === 10)) return frame.length === 3;
  return a === 10 || frame.length === 2;
}

export default function create({ canvas, tone, cheer, signal, first, finish }) {
  let w = 0, h = 0, scale = 1, L = 0, carry = 0, clock = 0;
  let turn = first, phase = 'aim', word = '', over = false, hits = 0;
  const cards = [[[]], [[]]];
  let pins = [], finger = null;
  const ball = { x: 0, y: 0, vx: 0, vy: 0, r: R, mass: 6 };

  const frame = () => cards[turn].at(-1);
  function rackPins() {
    pins = [];
    for (let row = 0; row < 4; row++) for (let i = 0; i <= row; i++) {
      const x = (i - row / 2) * 31, y = 108 - row * 26;
      pins.push({ x, y, hx: x, hy: y, vx: 0, vy: 0, r: PIN, down: false });
    }
  }
  function ready() {
    phase = 'aim';
    Object.assign(ball, { x: 0, y: L - 46, vx: 0, vy: 0 });
  }
  rackPins();

  /* Input is turned round for the player at the top. */
  const place = (e) => {
    const area = canvas.getBoundingClientRect(), s = turn ? -1 : 1;
    return { x: (s * (e.clientX - area.left - w / 2)) / scale, y: (s * (e.clientY - area.top - h / 2)) / scale };
  };
  canvas.addEventListener('pointerdown', (e) => {
    if (finger || phase !== 'aim' || over) return;
    finger = { id: e.pointerId, ...place(e), from: ball.x };
  }, { signal });
  canvas.addEventListener('pointermove', (e) => {
    if (finger?.id !== e.pointerId || phase !== 'aim') return;
    const at = place(e), dx = at.x - finger.x, dy = at.y - finger.y;
    if (dy > -14) {
      ball.x = Math.max(R - LANE / 2, Math.min(LANE / 2 - R, finger.from + dx));
      finger.turnX = at.x;
    } else if (dy < -60) {
      const angle = Math.max(-0.28, Math.min(0.28, Math.atan2(at.x - (finger.turnX ?? finger.x), -dy) * 0.45));
      ball.vx = Math.sin(angle) * 560;
      ball.vy = -Math.cos(angle) * 560;
      phase = 'roll';
      clock = 0;
      tone(110, 90, 0.5, 0.2);
    }
  }, { signal });
  for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, (e) => { if (finger?.id === e.pointerId) finger = null; }, { signal });

  function step() {
    clock += STEP;
    if (phase === 'show') {
      if (clock > 1.5) next();
      return;
    }
    if (phase !== 'roll') return;
    ball.x += ball.vx * STEP;
    ball.y += ball.vy * STEP;
    const gutter = Math.abs(ball.x) > LANE / 2 - 2;
    if (gutter) { // stay in the gutter to the end
      ball.x = Math.sign(ball.x) * (LANE / 2 + 11);
      ball.vx = 0;
    }
    slide(pins, STEP, 120, 1.4);
    const up = pins.filter((p) => p.y > -40 && Math.abs(p.x) < LANE / 2 + 20);
    collide(gutter || ball.y < -30 ? up : [ball, ...up], 0.75, () => { if (hits++ % 2 === 0) tone(700 + Math.random() * 300, 400, 0.05, 0.16); });
    for (const p of pins) if (Math.hypot(p.x - p.hx, p.y - p.hy) > 3) p.down = true;
    if (clock > 1.3 && (ball.y < -40 || clock > 4) && (clock > 3.2 || pins.every((p) => Math.hypot(p.vx, p.vy) < 6))) count();
  }

  function count() {
    const fell = pins.filter((p) => p.down).length;
    pins = pins.filter((p) => !p.down).map((p) => ({ ...p, x: p.hx, y: p.hy, vx: 0, vy: 0 }));
    const f = frame();
    f.push(fell);
    word = fell === 10 && !(f.length === 2 && f[0] !== 10) ? 'STRIKE!' : !pins.length ? 'SPARE!' : fell ? `${fell} DOWN` : 'GUTTER';
    if (!pins.length) cheer();
    phase = 'show';
    clock = 0;
    if (cards.every((c) => c.length === FRAMES && done(c.at(-1), true))) {
      over = true;
      const score = cards.map(total);
      finish({ winner: score[0] === score[1] ? null : score[0] > score[1] ? 0 : 1, score, hold: 1700 });
    }
  }

  function next() {
    if (done(frame(), cards[turn].length === FRAMES)) {
      turn = 1 - turn;
      if (cards[turn].at(-1).length) cards[turn].push([]);
      rackPins();
    } else if (!pins.length) {
      rackPins();
    }
    finger = null;
    ready();
  }

  return {
    resize(width, height) {
      [w, h] = [width, height];
      scale = Math.min((w - 90) / (LANE + 44), 1.6);
      L = (h - 112) / scale;
      if (phase === 'aim') ready();
    },
    update(dt) {
      carry += dt;
      while (carry >= STEP) {
        carry -= STEP;
        if (!over) step();
      }
    },
    draw(g) {
      halftone(g, w, h, SKY);
      g.save();
      face(g, w, h, turn);
      g.save();
      g.translate(w / 2, 10);
      g.scale(scale, scale);
      box(g, -LANE / 2 - 22, 0, LANE + 44, L, '#777', { line: 4, shadow: 4 });
      box(g, -LANE / 2, 0, LANE, L, '#ffdca3', { line: 2.5 });
      g.strokeStyle = 'rgb(17 17 17 / .16)';
      g.lineWidth = 1.5;
      g.beginPath();
      for (let n = 1; n < 6; n++) {
        g.moveTo(-LANE / 2 + n * 25, 0);
        g.lineTo(-LANE / 2 + n * 25, L);
      }
      g.stroke();
      g.fillStyle = RED;
      g.fillRect(-LANE / 2 + 2, L - 86, LANE - 4, 3);
      for (const n of [-2, -1, 0, 1, 2]) {
        const y = L * 0.62 + Math.abs(n) * 12;
        g.beginPath();
        g.moveTo(n * 25, y - 9);
        g.lineTo(n * 25 + 5, y + 5);
        g.lineTo(n * 25 - 5, y + 5);
        g.closePath();
        g.fillStyle = INK;
        g.fill();
      }
      for (const p of pins) {
        if (p.y < 4) continue;
        disc(g, p.x, p.y, PIN + 2, WHITE, { line: 2.5, shadow: 2 });
        disc(g, p.x, p.y, 3.5, RED, { line: 0 });
      }
      if (ball.y > R) {
        disc(g, ball.x, ball.y, R, PLAYERS[turn], { line: 3.5, shadow: 3 });
        for (const [x, y] of [[-3, -5], [3, -5], [0, 1]]) disc(g, ball.x + x, ball.y + y, 1.8, INK, { line: 0 });
      }
      g.restore();
      if (phase === 'aim') text(g, 'Slide, then flick', w / 2, h * 0.47, 32, { fill: WHITE, outline: 8 });
      if (phase === 'show') burst(g, w / 2, h * 0.45, 115, word, { fill: word === 'STRIKE!' || word === 'SPARE!' ? RED : YELLOW });
      g.restore();
      // Score strips for both players, along each one's own edge.
      for (const p of [0, 1]) {
        g.save();
        face(g, w, h, p);
        if (p === turn) {
          const now = Math.min(cards[p].length, FRAMES);
          box(g, w / 2 - 88, h - 60, 176, 44, PLAYERS[p], { shadow: 4 });
          text(g, `Frame ${now}   Score ${total(cards[p])}`, w / 2, h - 37, 23);
        } else {
          box(g, w - 66, h - 46, 58, 36, PLAYERS[p], { line: 3 });
          text(g, `${total(cards[p])}`, w - 37, h - 27, 24);
        }
        g.restore();
      }
    },
  };
}
