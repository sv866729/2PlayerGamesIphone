// Rock Paper Scissors. Both players tap on "shoot". First to 3.
import { INK, WHITE, SKY, YELLOW, PLAYERS, halftone, disc, box, text, burst, face } from '../js/comic.js';

const WINS = 3, BEAT = 0.55, OPEN = 1.6, WORDS = ['Rock', 'Paper', 'Scissors', 'Shoot!'];

/** 0, 1, or null for a tie. -1 means that player picked nothing. */
export function judge([a, b]) {
  if (a === b) return null;
  if (a < 0 || b < 0) return a < 0 ? 1 : 0;
  return (a - b + 3) % 3 === 1 ? 0 : 1;
}

export default function create({ canvas, tone, cheer, signal, finish }) {
  let w = 0, h = 0, beat = 0, clock = 0, phase = 'count', picks = [-1, -1], winner = null, over = false;
  const wins = [0, 0];
  const row = () => ({ wide: (w - 28) / 3, tall: Math.min(118, h * 0.17), y: h - 74 - Math.min(118, h * 0.17) });

  canvas.addEventListener('pointerdown', (e) => {
    const area = canvas.getBoundingClientRect();
    let x = e.clientX - area.left, y = e.clientY - area.top;
    const p = y > h / 2 ? 0 : 1;
    if (p) [x, y] = [w - x, h - y];
    const { wide, tall, y: ry } = row(), i = Math.floor((x - 14) / wide);
    if (phase !== 'open' || picks[p] >= 0 || i < 0 || i > 2 || y < ry - 10 || y > ry + tall + 10) return;
    picks[p] = i;
    tone(500, 500, 0.04, 0.16);
    if (picks[1 - p] >= 0) reveal();
  }, { signal });

  function reveal() {
    winner = judge(picks);
    phase = 'show';
    clock = 0;
    if (winner === null) return void tone(260, 260, 0.15, 0.22);
    wins[winner]++;
    if (wins[winner] < WINS) return void tone(440, 760, 0.2, 0.26);
    over = true;
    cheer();
    finish({ winner, score: [...wins], hold: 1700 });
  }

  return {
    resize(width, height) { [w, h] = [width, height]; },
    update(dt) {
      clock += dt;
      if (phase === 'count' && clock > BEAT) {
        clock = 0;
        beat++;
        tone(beat === 3 ? 880 : 440, beat === 3 ? 880 : 440, 0.09, 0.22);
        if (beat === 3) phase = 'open';
      } else if (phase === 'open' && clock > OPEN) reveal();
      else if (phase === 'show' && clock > 1.9 && !over) {
        phase = 'count';
        clock = beat = 0;
        picks = [-1, -1];
      }
    },
    draw(g) {
      halftone(g, w, h, SKY);
      g.fillStyle = 'rgb(255 255 255 / .35)';
      g.fillRect(0, 0, w, h / 2);
      g.fillStyle = INK;
      g.fillRect(0, h / 2 - 2, w, 4);
      const { wide, tall, y } = row();
      for (const p of [0, 1]) {
        g.save();
        face(g, w, h, p);
        for (let n = 0; n < WINS; n++) disc(g, w / 2 + (n - 1) * 34, h - 42, 13, n < wins[p] ? PLAYERS[p] : WHITE, { line: 3.5 });
        const mid = (h / 2 + y) / 2;
        if (phase === 'show') {
          if (winner === p) burst(g, w / 2, mid + 20, 125, '', { fill: YELLOW });
          if (picks[p] >= 0) hand(g, picks[p], w / 2, mid + 20, 96);
          text(g, picks[p] < 0 ? 'Too slow!' : winner === null ? 'Tie!' : winner === p ? 'You got it!' : 'Beaten!', w / 2, y + tall - 14, 36, { fill: WHITE, outline: 9 });
        } else {
          for (let i = 0; i < 3; i++) {
            const x = 14 + i * wide + 5;
            box(g, x, y, wide - 10, tall, phase === 'open' && picks[p] < 0 ? PLAYERS[p] : WHITE, { shadow: phase === 'open' && picks[p] < 0 ? 5 : 0 });
            hand(g, i, x + wide / 2 - 5, y + tall * 0.42, Math.min(58, tall * 0.52));
            text(g, WORDS[i], x + wide / 2 - 5, y + tall - 17, 21);
          }
          text(g, picks[p] >= 0 ? 'Locked in' : WORDS[beat], w / 2, mid, phase === 'open' ? 54 : 44, { fill: phase === 'open' ? YELLOW : WHITE, outline: 11 });
        }
        g.restore();
      }
    },
  };

  /** A rock, a sheet of paper or a pair of scissors. */
  function hand(g, kind, x, y, size) {
    g.save();
    g.translate(x, y);
    g.scale(size / 100, size / 100);
    g.lineJoin = g.lineCap = 'round';
    g.strokeStyle = INK;
    g.lineWidth = 7;
    if (kind === 0) {
      g.beginPath();
      for (const [a, b] of [[-46, 18], [-34, -26], [-2, -44], [34, -30], [48, 8], [32, 40], [-26, 42]]) g.lineTo(a, b);
      g.closePath();
      g.fillStyle = '#b9b9b9';
      g.fill();
      g.stroke();
      g.beginPath();
      g.moveTo(-34, -26);
      g.lineTo(-6, -6);
      g.lineTo(34, -30);
      g.moveTo(-6, -6);
      g.lineTo(-2, 40);
      g.lineWidth = 4;
      g.stroke();
    } else if (kind === 1) {
      box(g, -36, -46, 72, 92, WHITE, { line: 7 });
      g.lineWidth = 5;
      g.beginPath();
      for (const n of [-22, -4, 14]) {
        g.moveTo(-20, n);
        g.lineTo(20, n);
      }
      g.stroke();
    } else {
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(s * 22, -48);
        g.lineTo(-s * 16, 22);
        g.lineWidth = 17;
        g.strokeStyle = INK;
        g.stroke();
        g.lineWidth = 7;
        g.strokeStyle = WHITE;
        g.stroke();
        g.beginPath();
        g.arc(-s * 23, 34, 13, 0, Math.PI * 2);
        g.lineWidth = 18;
        g.strokeStyle = INK;
        g.stroke();
        g.lineWidth = 7;
        g.strokeStyle = '#24a8ff';
        g.stroke();
      }
      disc(g, 0, -8, 5, INK, { line: 0 });
    }
    g.restore();
  }
}
