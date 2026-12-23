// Sea Battle. Each player hides a fleet in private. After that both seas stay
// on show and players take turns firing; a hit earns another shot.
import { INK, WHITE, RED, YELLOW, BLUE, PLAYERS, halftone, disc, box, text, burst, gridLines, curtain, face } from '../js/comic.js';
import { onTap } from '../js/touch.js';

const N = 8, FLEET = [4, 3, 3, 2, 2];

/** A random fleet: a list of ships, each a list of squares. */
export function newFleet() {
  const ships = [], taken = new Set();
  for (const size of FLEET) {
    for (;;) {
      const across = Math.random() < 0.5;
      const x = Math.floor(Math.random() * (across ? N - size + 1 : N)), y = Math.floor(Math.random() * (across ? N : N - size + 1));
      const ship = Array.from({ length: size }, (_, n) => (across ? y * N + x + n : (y + n) * N + x));
      if (ship.some((s) => taken.has(s))) continue;
      ship.forEach((s) => taken.add(s));
      ships.push(ship);
      break;
    }
  }
  return ships;
}

export default function create({ canvas, tone, cheer, signal, first, finish }) {
  let w = 0, h = 0, cell = 0, left = 0;
  // Stages: cover then hide for each player, then battle.
  let stage = 'cover', player = first, turn = first, over = false, note = null; // note: { player, word, age }
  const fleets = [newFleet(), newFleet()];
  const shots = [new Set(), new Set()]; // shots[p]: squares player p has fired at
  const sunk = (p, ship) => ship.every((s) => shots[1 - p].has(s)); // a ship of p's fleet
  const afloat = (p) => fleets[p].filter((ship) => !sunk(p, ship)).length;

  // In battle each player fires at the grid nearest them, drawn facing them.
  const gridTop = () => h / 2 + 12;
  const hideTop = () => (h - cell * N) / 2 - 40;

  onTap(canvas, signal, (px, py) => {
    if (over) return;
    if (stage === 'cover') {
      stage = 'hide';
      return;
    }
    if (stage === 'hide') {
      const [x, y] = player ? [w - px, h - py] : [px, py];
      const by = hideTop() + cell * N + 24;
      if (y < by || y > by + 60) return;
      if (x < w / 2) {
        fleets[player] = newFleet();
        tone(300, 420, 0.1, 0.2);
      } else if (player === first) {
        player = 1 - first;
        stage = 'cover';
      } else {
        stage = 'battle';
      }
      return;
    }
    const mine = py > h / 2 ? 0 : 1;
    if (mine !== turn) return;
    const [x, y] = turn ? [w - px, h - py] : [px, py];
    const col = Math.floor((x - left) / cell), row = Math.floor((y - gridTop()) / cell);
    if (col < 0 || row < 0 || col >= N || row >= N) return;
    const s = row * N + col, them = 1 - turn;
    if (shots[turn].has(s)) return;
    shots[turn].add(s);
    const ship = fleets[them].find((it) => it.includes(s));
    if (!ship) {
      tone(300, 120, 0.2, 0.18);
      turn = them;
      return;
    }
    const down = sunk(them, ship);
    note = { player: turn, word: down ? 'SUNK!' : 'HIT!', age: 0 };
    tone(down ? 260 : 420, 60, down ? 0.45 : 0.25, 0.3, 'sawtooth');
    if (afloat(them)) return;
    over = true;
    cheer();
    finish({ winner: turn, hold: 1600 });
  });

  function drawShip(g, ship, y0, color) {
    const xs = ship.map((s) => s % N), ys = ship.map((s) => Math.floor(s / N));
    const x = left + Math.min(...xs) * cell + 4, y = y0 + Math.min(...ys) * cell + 4;
    const sw = (Math.max(...xs) - Math.min(...xs) + 1) * cell - 8, sh = (Math.max(...ys) - Math.min(...ys) + 1) * cell - 8;
    g.beginPath();
    g.roundRect(x, y, sw, sh, cell * 0.36);
    g.fillStyle = color;
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 3;
    g.stroke();
  }

  function sea(g, y0) {
    box(g, left - 4, y0 - 4, cell * N + 8, cell * N + 8, '#7cc8ff', { line: 4, shadow: 4 });
    gridLines(g, left, y0, cell, N, N, 1.5);
  }

  return {
    resize(width, height) {
      [w, h] = [width, height];
      cell = Math.min((w - 90) / N, (h / 2 - 62) / N);
      left = w - cell * N - 14; // clear of the pause button
    },

    update(dt) {
      if (note && (note.age += dt) > 0.9) note = null;
    },

    draw(g) {
      if (stage === 'cover') {
        curtain(g, w, h, player, ['Your turn to hide', 'No peeking, other player!', 'Tap when ready']);
        return;
      }
      if (stage === 'hide') {
        g.save();
        face(g, w, h, player);
        halftone(g, w, h, PLAYERS[player]);
        const y0 = hideTop();
        text(g, 'Your secret fleet', w / 2, y0 - 34, 34, { fill: WHITE, outline: 8 });
        sea(g, y0);
        for (const ship of fleets[player]) drawShip(g, ship, y0, WHITE);
        const by = y0 + cell * N + 28, bw = Math.min(150, w / 2 - 24);
        box(g, w / 2 - bw - 8, by, bw, 50, WHITE, { shadow: 5 });
        text(g, 'Shuffle', w / 2 - bw / 2 - 8, by + 27, 26);
        box(g, w / 2 + 8, by, bw, 50, '#9df08b', { shadow: 5 });
        text(g, 'Ready', w / 2 + bw / 2 + 8, by + 27, 26);
        g.restore();
        return;
      }
      halftone(g, w, h, BLUE);
      for (const p of [0, 1]) {
        g.save();
        face(g, w, h, p);
        const y0 = gridTop(), them = 1 - p;
        sea(g, y0);
        for (const ship of fleets[them]) if (sunk(them, ship) || over) drawShip(g, ship, y0, sunk(them, ship) ? '#ff8a5c' : WHITE);
        for (const s of shots[p]) {
          const x = left + ((s % N) + 0.5) * cell, y = y0 + (Math.floor(s / N) + 0.5) * cell;
          const hit = fleets[them].some((ship) => ship.includes(s));
          disc(g, x, y, cell * (hit ? 0.3 : 0.15), hit ? RED : WHITE, { line: 2.5 });
        }
        const active = p === turn && !over;
        box(g, w / 2 - 95, h - 43, 190, 36, active ? PLAYERS[p] : WHITE, { shadow: active ? 4 : 0, line: 3.5 });
        text(g, `${over ? 'Battle over' : active ? 'Fire!' : 'Wait'}  ${afloat(them)} left`, w / 2, h - 24, 19);
        if (note?.player === p) burst(g, w / 2, y0 + cell * N * 0.5, 85, note.word, { fill: YELLOW });
        g.restore();
      }
    },
  };
}
