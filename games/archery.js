// Archery. The target slides and the wind blows, so aim off to allow for both.
// Drag to aim, let go to shoot. Six arrows each.
import { INK, WHITE, RED, YELLOW, BLUE, SKY, GREEN, PLAYERS, halftone, disc, box, text, face } from '../js/comic.js';

const ARROWS = 6, FLIGHT = 0.55;
const BANDS = [WHITE, '#3a3a3a', BLUE, RED, YELLOW]; // two points each, from the outside in

export default function create({ canvas, tone, cheer, signal, first, finish }) {
  let w = 0, h = 0, R = 0, clock = 0, over = false;
  let turn = first, wind = 0, speed = 0, finger = null, arrow = null, wait = 0, word = '';
  const score = [0, 0], shot = [0, 0], stuck = [[], []];

  function newWind() {
    wind = Math.round((Math.random() * 2 - 1) * 5);
    speed = 0.7 + Math.random() * 0.35 + shot[turn] * 0.09;
  }
  newWind();
  const targetX = () => w / 2 + Math.sin(clock * speed) * (w / 2 - R - 14);
  const targetY = () => h * 0.27;

  const place = (e) => {
    const area = canvas.getBoundingClientRect(), x = e.clientX - area.left, y = e.clientY - area.top;
    return turn ? { x: w - x, y: h - y } : { x, y };
  };
  const sight = () => [finger.x + Math.sin(clock * 2.7) * 5, finger.y - 80 + Math.cos(clock * 2.1) * 5];
  canvas.addEventListener('pointerdown', (e) => { if (!finger && !arrow && !wait && !over) finger = { id: e.pointerId, ...place(e) }; }, { signal });
  canvas.addEventListener('pointermove', (e) => { if (finger?.id === e.pointerId) Object.assign(finger, place(e)); }, { signal });
  canvas.addEventListener('pointercancel', (e) => { if (finger?.id === e.pointerId) finger = null; }, { signal });
  canvas.addEventListener('pointerup', (e) => {
    if (finger?.id !== e.pointerId) return;
    const [x, y] = sight();
    finger = null;
    arrow = { x, y, age: 0 };
    tone(500, 180, 0.12, 0.2);
  }, { signal });

  function land() {
    const x = arrow.x + wind * 9, y = arrow.y, dx = x - targetX(), dy = y - targetY(), far = Math.hypot(dx, dy) / R;
    const n = far >= 1 ? 0 : 10 - Math.floor(far * 10);
    arrow = null;
    if (n) stuck[turn].push([dx, dy]);
    score[turn] += n;
    shot[turn]++;
    word = n === 10 ? 'Bullseye! 10' : n ? `+${n}` : 'Missed';
    tone(n ? 220 : 140, 90, 0.12, 0.3);
    if (n > 8) tone(523, 880, 0.2, 0.2, 'triangle', 0.1);
    wait = 1.1;
    if (shot[0] + shot[1] < ARROWS * 2) return;
    over = true;
    cheer();
    finish({ winner: score[0] === score[1] ? null : score[0] > score[1] ? 0 : 1, score: [...score], hold: 1600 });
  }

  function drawArrow(g, x, y, size) {
    g.strokeStyle = INK;
    g.lineWidth = 5 * size;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x, y + 34 * size);
    g.stroke();
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(x, y + 22 * size);
      g.lineTo(x + s * 9 * size, y + 30 * size);
      g.lineTo(x + s * 9 * size, y + 42 * size);
      g.lineTo(x, y + 34 * size);
      g.closePath();
      g.fillStyle = PLAYERS[turn];
      g.fill();
      g.lineWidth = 2.5 * size;
      g.stroke();
    }
  }

  return {
    resize(width, height) {
      [w, h] = [width, height];
      R = Math.min(w * 0.23, h * 0.15);
    },
    update(dt) {
      if (over) return;
      if (!wait) clock += dt;
      if (arrow && (arrow.age += dt) >= FLIGHT) land();
      if (wait && (wait = Math.max(0, wait - dt)) === 0) {
        word = '';
        turn = 1 - turn;
        newWind();
      }
    },
    draw(g) {
      g.save();
      face(g, w, h, turn);
      halftone(g, w, h, SKY);
      g.fillStyle = GREEN;
      g.fillRect(0, h * 0.52, w, h);
      g.fillStyle = INK;
      g.fillRect(0, h * 0.52 - 4, w, 4);
      const tx = targetX(), ty = targetY();
      for (const s of [-1, 1]) {
        g.strokeStyle = INK;
        g.lineWidth = 9;
        g.beginPath();
        g.moveTo(tx + s * R * 0.3, ty);
        g.lineTo(tx + s * R * 0.8, h * 0.57);
        g.stroke();
      }
      BANDS.forEach((color, i) => {
        disc(g, tx, ty, R * (1 - i * 0.2), color, { line: i ? 2 : 4, shadow: i ? 0 : 4 });
        g.beginPath();
        g.arc(tx, ty, R * (0.9 - i * 0.2), 0, Math.PI * 2);
        g.lineWidth = 1;
        g.strokeStyle = i === 1 ? WHITE : INK;
        g.stroke();
      });
      for (const [dx, dy] of stuck[turn]) disc(g, tx + dx, ty + dy, 5, PLAYERS[turn], { line: 2.5 });
      if (arrow) {
        const t = arrow.age / FLIGHT;
        drawArrow(g, w / 2 + (arrow.x + wind * 9 * t * t - w / 2) * t, h - 150 + (arrow.y - h + 150) * t, 1.8 - t * 1.1);
      }
      if (finger) {
        const [x, y] = sight();
        for (const [color, thick] of [[INK, 7], [WHITE, 3.5]]) {
          g.strokeStyle = color;
          g.lineWidth = thick;
          g.beginPath();
          g.arc(x, y, 17, 0, Math.PI * 2);
          g.moveTo(x - 26, y);
          g.lineTo(x + 26, y);
          g.moveTo(x, y - 26);
          g.lineTo(x, y + 26);
          g.stroke();
        }
      }
      // Wind: an arrow that grows with its strength.
      const wy = h * 0.61;
      text(g, wind ? `Wind ${Math.abs(wind)}` : 'No wind', w / 2, wy, 28, { fill: WHITE, outline: 7 });
      if (wind) {
        const s = Math.sign(wind), len = 14 + Math.abs(wind) * 9, x = w / 2 - (s * len) / 2, y = wy + 32;
        g.beginPath();
        for (const [px, py] of [[0, -5], [len, -5], [len, -13], [len + 17, 0], [len, 13], [len, 5], [0, 5]]) g.lineTo(x + s * px, y + py);
        g.closePath();
        g.fillStyle = YELLOW;
        g.fill();
        g.strokeStyle = INK;
        g.lineWidth = 3.5;
        g.stroke();
      }
      text(g, word || (finger || arrow || over ? '' : 'Hold, aim, let go'), w / 2, h * 0.76, word ? 42 : 29, { fill: word ? YELLOW : WHITE, outline: 9 });
      for (let n = 0; n < ARROWS; n++) disc(g, w / 2 + (n - 2.5) * 22, h - 76, 7, n < ARROWS - shot[turn] ? PLAYERS[turn] : 'rgb(17 17 17 / .2)', { line: 2.5 });
      box(g, w / 2 - 85, h - 58, 170, 44, PLAYERS[turn], { shadow: 5 });
      text(g, `Score ${score[turn]}`, w / 2, h - 35, 28);
      text(g, `Them: ${score[1 - turn]}`, w / 2, 24, 22);
      g.restore();
    },
  };
}
