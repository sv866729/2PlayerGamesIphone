// Reaction Duel. Wait for the green flash, then hit your half first. Going early
// gives the point away. First to 5.
import { WHITE, RED, YELLOW, BLUE, PLAYERS, halftone, text, burst, face } from '../js/comic.js';

const WIN = 5, LATE = 3;
const FAKES = ['NOT YET', 'HOLD IT', 'STEADY', 'WAIT...'];

export default function create({ canvas, tone, cheer, signal, finish }) {
  let w = 0, h = 0;
  let phase = 'wait', left = 2.5, fakeAt = 0, fake = '', since = 0;
  let winner = -1, note = '';
  const score = [0, 0];

  function reset() {
    phase = 'wait';
    left = 1.6 + Math.random() * 3.6;
    fakeAt = Math.random() < 0.55 && left > 2.4 ? left * (0.35 + Math.random() * 0.3) : -1;
    fake = '';
  }
  reset();

  canvas.addEventListener('pointerdown', (e) => {
    const area = canvas.getBoundingClientRect();
    const player = e.clientY - area.top > area.height / 2 ? 0 : 1;
    if (phase === 'wait') point(1 - player, 'Too early!');
    else if (phase === 'go') point(player, `${Math.max(1, Math.round(performance.now() - since))} ms`);
  }, { signal });

  function point(player, words) {
    phase = 'done';
    left = 1.8;
    winner = player;
    note = words;
    score[player]++;
    if (words === 'Too early!') tone(240, 90, 0.3, 0.25, 'sawtooth');
    else cheer();
    if (score[player] === WIN) finish({ winner: player, score: [...score], hold: 1500 });
  }

  return {
    resize(width, height) { [w, h] = [width, height]; },

    update(dt) {
      left -= dt;
      if (phase === 'wait' && fakeAt > 0 && !fake && left < fakeAt) {
        fake = FAKES[Math.floor(Math.random() * FAKES.length)];
        tone(300, 300, 0.08, 0.2);
      }
      if (left > 0) return;
      if (phase === 'wait') {
        phase = 'go';
        left = LATE;
        since = performance.now();
        tone(880, 880, 0.2, 0.3);
      } else if (phase === 'done' || phase === 'go') {
        reset();
      }
    },

    draw(g) {
      halftone(g, w, h, phase === 'go' ? '#4be04b' : phase === 'wait' ? '#ff8a5c' : BLUE);
      for (const p of [0, 1]) {
        g.save();
        face(g, w, h, p);
        const y = h * 0.74, own = p === winner;
        if (phase === 'go') burst(g, w / 2, y, 135, 'TAP!', { fill: YELLOW });
        else if (phase === 'done') {
          burst(g, w / 2, y - 6, 110, own ? 'POINT!' : 'MISSED', { fill: own ? RED : WHITE });
          text(g, note === 'Too early!' ? (own ? 'They went early' : note) : own ? note : `They took ${note}`, w / 2, y + 96, 26, { fill: WHITE, outline: 7 });
        } else {
          text(g, fake || 'Wait for green', w / 2, y, fake ? 58 : 38, { fill: fake ? YELLOW : WHITE, outline: 10 });
        }
        for (let n = 0; n < WIN; n++) {
          g.beginPath();
          g.arc(w / 2 + (n - 2) * 30, h / 2 + 34, 10, 0, Math.PI * 2);
          g.fillStyle = n < score[p] ? PLAYERS[p] : 'rgb(255 255 255 / .55)';
          g.fill();
          g.strokeStyle = '#111';
          g.lineWidth = 3.5;
          g.stroke();
        }
        g.restore();
      }
      g.fillStyle = '#111';
      g.fillRect(0, h / 2 - 2.5, w, 5);
    },
  };
}
