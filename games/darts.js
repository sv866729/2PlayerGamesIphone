// Darts. Drag to steady the sight, let go to throw. Count down from 201 with
// three darts a turn, and land on zero exactly.
import { INK, WHITE, RED, YELLOW, GREEN, PURPLE, PLAYERS, halftone, disc, box, text, burst, face } from '../js/comic.js';

const START = 201, DARTS = 3;
const RING = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];

/** Points for a dart at (x, y) on a board of radius 1, and what to call it. */
export function points(x, y) {
  const r = Math.hypot(x, y);
  if (r > 1) return [0, 'Miss'];
  if (r < 0.055) return [50, 'Bullseye!'];
  if (r < 0.125) return [25, 'Outer bull'];
  const slice = Math.floor(((Math.atan2(x, -y) / (Math.PI * 2)) * 20 + 20.5) % 20), n = RING[slice];
  if (r > 0.9) return [n * 2, `Double ${n}`];
  if (r > 0.54 && r < 0.65) return [n * 3, `Triple ${n}`];
  return [n, String(n)];
}

export default function create({ canvas, tone, cheer, signal, first, finish }) {
  let w = 0, h = 0, R = 0, cy = 0, clock = 0;
  let turn = first, before = START, darts = [], word = '', wait = 0, over = false, bust = false;
  let finger = null; // { id, x, y, held }
  const left = [START, START];
  const LIFT = 74; // the sight floats above the finger so it can be seen

  const place = (e) => {
    const area = canvas.getBoundingClientRect(), x = e.clientX - area.left, y = e.clientY - area.top;
    return turn ? { x: w - x, y: h - y } : { x, y };
  };
  canvas.addEventListener('pointerdown', (e) => { if (!finger && !wait && !over) finger = { id: e.pointerId, ...place(e), held: 0 }; }, { signal });
  canvas.addEventListener('pointermove', (e) => { if (finger?.id === e.pointerId) Object.assign(finger, place(e)); }, { signal });
  canvas.addEventListener('pointercancel', (e) => { if (finger?.id === e.pointerId) finger = null; }, { signal });
  canvas.addEventListener('pointerup', (e) => {
    if (finger?.id !== e.pointerId) return;
    const [x, y] = sight();
    finger = null;
    const [n, name] = points((x - w / 2) / R, (y - cy) / R);
    darts.push([(x - w / 2) / R, (y - cy) / R]);
    word = name;
    left[turn] -= n;
    tone(n ? 260 : 150, n ? 130 : 90, 0.07, 0.3);
    if (left[turn] === 0) {
      over = true;
      cheer();
      finish({ winner: turn, hold: 1600 });
    } else if (left[turn] < 0) {
      bust = true;
      left[turn] = before;
      wait = 1.5;
      tone(240, 90, 0.3, 0.2);
    } else {
      wait = darts.length === DARTS ? 1.3 : 0.25;
    }
  }, { signal });

  /** The sight drifts, more the longer it is held. */
  function sight() {
    const sway = R * (0.05 + Math.min(0.1, Math.max(0, finger.held - 1.5) * 0.03));
    return [finger.x + Math.sin(clock * 2.3) * sway + Math.sin(clock * 5.1) * sway * 0.4, finger.y - LIFT + Math.cos(clock * 1.9) * sway + Math.sin(clock * 4.3) * sway * 0.4];
  }

  function wedge(g, i, a, b, fill) {
    const from = ((i - 0.5) / 20) * Math.PI * 2 - Math.PI / 2, to = from + Math.PI / 10;
    g.beginPath();
    g.arc(w / 2, cy, R * b, from, to);
    g.arc(w / 2, cy, R * a, to, from, true);
    g.closePath();
    g.fillStyle = fill;
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 1.5;
    g.stroke();
  }

  return {
    resize(width, height) {
      [w, h] = [width, height];
      R = Math.min(w / 2 - 34, h * 0.29);
      cy = 64 + R + 30;
    },
    update(dt) {
      clock += dt;
      if (finger) finger.held += dt;
      if (!wait || over) return;
      wait = Math.max(0, wait - dt);
      if (wait || (darts.length < DARTS && !bust)) return;
      darts = [];
      word = '';
      bust = false;
      turn = 1 - turn;
      before = left[turn];
    },
    draw(g) {
      halftone(g, w, h, PURPLE);
      g.save();
      face(g, w, h, turn);
      disc(g, w / 2, cy, R + 27, INK, { line: 0, shadow: 5 });
      for (let i = 0; i < 20; i++) {
        const dark = i % 2 === 0;
        wedge(g, i, 0, 1, dark ? '#3a3a3a' : '#fff3dc');
        wedge(g, i, 0.54, 0.65, dark ? RED : GREEN);
        wedge(g, i, 0.9, 1, dark ? RED : GREEN);
        const a = (i / 20) * Math.PI * 2;
        text(g, String(RING[i]), w / 2 + Math.sin(a) * (R + 14), cy - Math.cos(a) * (R + 14), 18, { fill: WHITE });
      }
      disc(g, w / 2, cy, R * 0.125, GREEN, { line: 2 });
      disc(g, w / 2, cy, R * 0.055, RED, { line: 2 });
      for (const [x, y] of darts) {
        const px = w / 2 + x * R, py = cy + y * R;
        g.strokeStyle = INK;
        g.lineWidth = 6;
        g.beginPath();
        g.moveTo(px, py);
        g.lineTo(px + 11, py + 20);
        g.stroke();
        disc(g, px + 13, py + 24, 7, PLAYERS[turn], { line: 3 });
        disc(g, px, py, 3, WHITE, { line: 2 });
      }
      if (finger) {
        const [x, y] = sight();
        g.lineWidth = 7;
        for (const [color, thick] of [[INK, 7], [YELLOW, 3.5]]) {
          g.strokeStyle = color;
          g.lineWidth = thick;
          g.beginPath();
          g.arc(x, y, 14, 0, Math.PI * 2);
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            g.moveTo(x + dx * 5, y + dy * 5);
            g.lineTo(x + dx * 22, y + dy * 22);
          }
          g.stroke();
        }
      }
      const y = cy + R + 62;
      if (bust) burst(g, w / 2, y + 20, 80, 'BUST!', { fill: RED });
      else if (word) text(g, word, w / 2, y, 36, { fill: YELLOW, outline: 9 });
      else if (!finger && !over) text(g, 'Hold, aim, let go', w / 2, y, 29, { fill: WHITE, outline: 8 });
      for (let n = 0; n < DARTS; n++) disc(g, w / 2 + (n - 1) * 26, h - 76, 8, n < DARTS - darts.length ? PLAYERS[turn] : 'rgb(17 17 17 / .2)', { line: 3 });
      box(g, w / 2 - 85, h - 58, 170, 44, PLAYERS[turn], { shadow: 5 });
      text(g, `${left[turn]} to go`, w / 2, h - 35, 28);
      text(g, `Them: ${left[1 - turn]} to go`, w / 2, 26, 22);
      g.restore();
    },
  };
}
