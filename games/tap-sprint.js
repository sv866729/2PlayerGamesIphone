// Tap Sprint. Tap left, right, left, right as fast as you can to run the length
// of the track. The same foot twice makes you stumble. First to win 2 races.
import { INK, WHITE, RED, YELLOW, ORANGE, SKY, PLAYERS, halftone, disc, box, text, burst, face } from '../js/comic.js';

const WIN = 2, STRIDE = 0.0135; // how much one good step adds to speed

export default function create({ canvas, tone, cheer, signal, finish }) {
  let w = 0, h = 0, phase = 'count', clock = 0, winner = -1;
  const score = [0, 0];
  const run = [0, 1].map(() => ({ at: 0, speed: 0, foot: -1, trip: 0, pose: 0 }));

  canvas.addEventListener('pointerdown', (e) => {
    const area = canvas.getBoundingClientRect();
    const p = e.clientY - area.top > area.height / 2 ? 0 : 1;
    const right = e.clientX - area.left > area.width / 2 ? 1 : 0;
    const foot = p ? 1 - right : right, r = run[p];
    if (phase !== 'run' || r.trip) return;
    if (foot === r.foot) {
      r.trip = 0.35;
      r.speed *= 0.4;
      tone(160, 90, 0.12, 0.2);
      return;
    }
    r.foot = foot;
    r.pose++;
    r.speed += STRIDE;
    tone(p ? 300 : 240, p ? 260 : 200, 0.03, 0.12);
  }, { signal });

  function runner(g, x, y, p) {
    const r = run[p], swing = r.trip ? 0.2 : r.pose % 2 ? 1 : -1;
    g.save();
    g.translate(x, y);
    if (r.trip) g.rotate(0.7);
    g.strokeStyle = INK;
    g.lineWidth = 6;
    g.lineCap = g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(0, -14);
    g.lineTo(-2, 6);
    g.moveTo(-2, 6);
    g.lineTo(11 * swing, 13);
    g.lineTo(11 * swing - 6, 24);
    g.moveTo(-2, 6);
    g.lineTo(-9 * swing, 14);
    g.lineTo(-9 * swing - 8, 21);
    g.moveTo(0, -9);
    g.lineTo(-11 * swing, -2);
    g.moveTo(0, -9);
    g.lineTo(11 * swing, -4);
    g.stroke();
    disc(g, 3, -22, 11, PLAYERS[p], { line: 4 });
    g.restore();
  }

  return {
    resize(width, height) { [w, h] = [width, height]; },
    update(dt) {
      clock += dt;
      if (phase === 'count' && clock > 2.4) {
        phase = 'run';
        clock = 0;
        tone(880, 880, 0.2, 0.3);
      } else if (phase === 'won' && clock > 1.7) {
        run.forEach((r) => Object.assign(r, { at: 0, speed: 0, foot: -1, trip: 0 }));
        phase = 'count';
        clock = 0;
      }
      if (phase !== 'run') return;
      for (const r of run) {
        r.trip = Math.max(0, r.trip - dt);
        r.speed *= Math.exp(-1.15 * dt);
        r.at += r.speed * dt;
      }
      const lead = Math.max(run[0].at, run[1].at);
      if (lead < 1) return;
      winner = run[0].at >= run[1].at ? 0 : 1;
      run.forEach((r) => { r.at = Math.min(1, r.at); });
      score[winner]++;
      phase = 'won';
      clock = 0;
      cheer();
      if (score[winner] === WIN) finish({ winner, score: [...score], hold: 1500 });
    },
    draw(g) {
      halftone(g, w, h, SKY);
      const tall = 66, x0 = 72, x1 = w - 34;
      g.fillStyle = ORANGE;
      g.fillRect(0, h / 2 - tall, w, tall * 2);
      for (let n = 0; n < 6; n++) for (let c = 0; c < 2; c++) { // finish line
        g.fillStyle = (n + c) % 2 ? INK : WHITE;
        g.fillRect(x1 + c * 9, h / 2 - tall + n * 22, 9, 22);
      }
      g.fillStyle = WHITE;
      g.fillRect(x0, h / 2 - tall, 4, tall * 2);
      g.fillRect(0, h / 2 - 2, w, 4);
      g.fillStyle = INK;
      g.fillRect(0, h / 2 - tall - 5, w, 5);
      g.fillRect(0, h / 2 + tall, w, 5);
      // Both run left to right, so the race reads the same from either end.
      for (const p of [1, 0]) runner(g, x0 + (x1 - x0) * run[p].at, h / 2 + (p ? -tall / 2 : tall / 2), p);
      for (const p of [0, 1]) {
        g.save();
        face(g, w, h, p);
        const y = h / 2 + tall + 16, bh = h / 2 - tall - 84;
        for (const f of [0, 1]) {
          const on = phase === 'run' && run[p].foot !== f;
          box(g, 14 + f * (w / 2 - 4), y, w / 2 - 24, bh, on ? PLAYERS[p] : WHITE, { shadow: on ? 6 : 0 });
          text(g, f ? 'Right' : 'Left', 14 + f * (w / 2 - 4) + (w / 2 - 24) / 2, y + bh / 2, 40);
        }
        text(g, `Races won: ${score[p]}`, w / 2, h - 36, 26);
        if (phase === 'count') text(g, clock < 0.8 ? 'Ready' : clock < 1.6 ? 'Set' : '...', w / 2, y + 26, 44, { fill: YELLOW, outline: 10 });
        if (phase === 'won') burst(g, w / 2, h * 0.79, 100, p === winner ? 'WINNER!' : 'SO CLOSE', { fill: p === winner ? RED : YELLOW });
        g.restore();
      }
    },
  };
}
