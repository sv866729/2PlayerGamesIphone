// Tug of War. Tap your half as fast as you can. Drag the flag over your line
// to win a round; first to win two takes the match.
import { INK, WHITE, RED, BLUE, ORANGE, PLAYERS, halftone, disc, text, burst } from '../js/comic.js';

const WIN = 2, FINGERS = 2; // at most two fingers each, so nobody can drum with a whole hand

export default function create({ canvas, tone, signal, finish }) {
  let w = 0, h = 0;
  let flag = 0, speed = 0; // flag: -1 at the top line, 1 at the bottom line
  let phase = 'count', clock = 0, winner = -1;
  const score = [0, 0], heave = [0, 0];
  const fingers = new Map(); // pointer id -> player

  canvas.addEventListener('pointerdown', (e) => {
    const area = canvas.getBoundingClientRect();
    const player = e.clientY - area.top > area.height / 2 ? 0 : 1;
    if ([...fingers.values()].filter((p) => p === player).length >= FINGERS) return;
    fingers.set(e.pointerId, player);
    if (phase !== 'pull') return;
    // Pulls get stronger as a round goes on, so evenly matched players still finish.
    speed += (player === 0 ? 1 : -1) * 0.13 * (1 + clock * 0.06);
    heave[player] = 1;
    tone(player ? 240 : 190, player ? 200 : 160, 0.04, 0.12);
  }, { signal });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(type, (e) => fingers.delete(e.pointerId), { signal });
  }

  function endRound(player) {
    winner = player;
    score[player]++;
    phase = 'won';
    clock = 0;
    flag = player === 0 ? 1 : -1;
    [523, 659, 784].forEach((f, i) => tone(f, f, 0.16, 0.2, 'triangle', i * 0.09));
    if (score[player] === WIN) finish({ winner: player, score: [...score], hold: 1300 });
  }

  // A round face, always looking at its own player.
  function face(g, player, y) {
    const effort = heave[player], r = 42;
    g.save();
    g.translate(w / 2, y);
    if (player === 1) g.rotate(Math.PI);
    g.rotate(Math.sin(effort * 9) * 0.12 * effort);
    disc(g, 0, 0, r, PLAYERS[player], { line: 5, shadow: 4 });
    g.strokeStyle = g.fillStyle = INK;
    g.lineWidth = 5;
    g.lineCap = 'round';
    g.beginPath();
    for (const side of [-1, 1]) {
      g.moveTo(side * 24, -20);
      g.lineTo(side * 9, -13); // brows
    }
    g.stroke();
    for (const side of [-1, 1]) disc(g, side * 14, -4, 5, INK, { line: 0 });
    g.lineWidth = 4;
    g.fillStyle = WHITE;
    g.beginPath();
    g.rect(-16, 10, 32, 13);
    for (const x of [-5, 6]) {
      g.moveTo(x, 10);
      g.lineTo(x, 23);
    }
    g.fill();
    g.stroke();
    g.restore();
  }

  return {
    resize(width, height) {
      w = width;
      h = height;
    },

    update(dt) {
      clock += dt;
      heave.forEach((v, i) => { heave[i] = Math.max(0, v - dt * 5); });
      if (phase === 'count' && clock >= 2.4) {
        phase = 'pull';
        clock = 0;
        tone(660, 880, 0.2, 0.25);
      } else if (phase === 'won' && clock >= 1.8 && score[winner] < WIN) {
        phase = 'count';
        clock = flag = speed = 0;
      } else if (phase === 'pull') {
        speed *= Math.exp(-3.2 * dt);
        flag += speed * dt;
        if (flag >= 1) endRound(0);
        else if (flag <= -1) endRound(1);
      }
    },

    draw(g) {
      halftone(g, w, h, ORANGE);
      const reach = h * 0.17, middle = h / 2, y = middle + flag * reach;
      const gap = h * 0.31; // from the flag to each face

      [1, -1].forEach((side, player) => {
        const line = middle + side * reach;
        g.fillStyle = PLAYERS[player];
        g.fillRect(0, line - 7, w, 14);
        g.strokeStyle = INK;
        g.lineWidth = 4;
        g.strokeRect(-4, line - 7, w + 8, 14);
      });

      for (const [color, size] of [[INK, 20], ['#e9c98f', 12]]) {
        g.strokeStyle = color;
        g.lineWidth = size;
        g.beginPath();
        g.moveTo(w / 2, y - gap);
        g.lineTo(w / 2, y + gap);
        g.stroke();
      }
      g.strokeStyle = INK;
      g.lineWidth = 2.5;
      g.beginPath();
      for (let n = -gap + 8; n < gap - 8; n += 14) {
        g.moveTo(w / 2 - 6, y + n);
        g.lineTo(w / 2 + 6, y + n + 8);
      }
      g.stroke();

      g.fillStyle = BLUE;
      g.lineWidth = 5;
      g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(w / 2 - 8, y - 17);
      g.lineTo(w / 2 + 74, y - 17);
      g.lineTo(w / 2 + 56, y);
      g.lineTo(w / 2 + 74, y + 17);
      g.lineTo(w / 2 - 8, y + 17);
      g.closePath();
      g.fill();
      g.stroke();
      face(g, 0, y + gap);
      face(g, 1, y - gap);

      score.forEach((n, p) => text(g, String(n), w - 36, middle + (p ? -1 : 1) * (reach + 42), 58, {
        fill: PLAYERS[p], outline: 9, turn: p ? Math.PI : 0,
      }));

      for (const p of [0, 1]) {
        const turn = p ? Math.PI : 0, at = middle + (p ? -1 : 1) * reach * 0.56;
        if (phase === 'count') {
          const word = clock < 0.6 ? 'Tap fast!' : String(3 - Math.floor((clock - 0.6) / 0.6));
          text(g, word, w / 2, at, 56, { fill: WHITE, outline: 11, turn });
        } else if (phase === 'pull' && clock < 0.6) {
          text(g, 'Pull!', w / 2, at, 64, { fill: WHITE, outline: 12, turn });
        }
      }
      if (phase === 'won') {
        burst(g, w / 2, middle + (winner ? -1 : 1) * reach * 1.65, 100, 'HEAVE!', { fill: RED, turn: winner ? Math.PI : 0 });
      }
    },
  };
}
