// Air Hockey. Player 0 (red) defends the bottom, player 1 (blue) the top.
// The table is always 360 units wide; its length follows the screen.
const W = 360;
const MALLET = 30, PUCK = 18;
const GOAL_L = 105, GOAL_R = 255;
const WIN = 7;
const STEP = 1 / 240;      // physics step: small enough that nothing tunnels
const MAX_PUCK = 1150, MAX_MALLET = 2600; // units per second
const GLIDE = 0.28;        // speed lost per second
const COLORS = [
  { base: '#f4503f', dark: '#a92a1d', light: '#ffa79d' },
  { base: '#2b8be6', dark: '#14599c', light: '#7fc0ff' },
];

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export default function create({ canvas, tone, signal, finish }) {
  let H = 0, scale = 1;
  let time = 0, carry = 0, serveAt = 0, lastKnock = 0, scorer = -1;
  const score = [0, 0];
  const puck = { x: W / 2, y: 0, vx: 0, vy: 0, live: true };
  const mallets = [0, 1].map(() => ({ x: W / 2, y: 0, vx: 0, vy: 0, tx: W / 2, ty: 0, pointer: null }));

  /* ---------- Touch: each half belongs to one player ---------- */
  function aim(m, e) {
    const box = canvas.getBoundingClientRect();
    m.tx = (e.clientX - box.left) / scale;
    m.ty = (e.clientY - box.top) / scale;
  }
  canvas.addEventListener('pointerdown', (e) => {
    const y = (e.clientY - canvas.getBoundingClientRect().top) / scale;
    const m = mallets[y > H / 2 ? 0 : 1];
    if (m.pointer !== null) return;
    m.pointer = e.pointerId;
    try { canvas.setPointerCapture(e.pointerId); } catch { /* finger already lifted */ }
    aim(m, e);
  }, { signal });
  canvas.addEventListener('pointermove', (e) => {
    const m = mallets.find((it) => it.pointer === e.pointerId);
    if (m) aim(m, e);
  }, { signal });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(type, (e) => {
      const m = mallets.find((it) => it.pointer === e.pointerId);
      if (m) { m.pointer = null; m.tx = m.x; m.ty = m.y; }
    }, { signal });
  }

  /* ---------- Physics ---------- */
  function keepInHalf(m, i) {
    m.x = clamp(m.x, MALLET, W - MALLET);
    m.y = i === 0 ? clamp(m.y, H / 2 + MALLET, H - MALLET) : clamp(m.y, MALLET, H / 2 - MALLET);
  }

  function moveMallet(m, i) {
    const x0 = m.x, y0 = m.y;
    const dx = m.tx - m.x, dy = m.ty - m.y;
    const far = Math.hypot(dx, dy), reach = MAX_MALLET * STEP;
    const k = far > reach ? reach / far : 1;
    m.x += dx * k;
    m.y += dy * k;
    keepInHalf(m, i);
    // Touch events arrive slower than physics steps, so smooth the speed.
    m.vx += ((m.x - x0) / STEP - m.vx) * 0.12;
    m.vy += ((m.y - y0) / STEP - m.vy) * 0.12;
  }

  function knock(force, pitch) {
    if (force < 60 || time - lastKnock < 0.04) return;
    lastKnock = time;
    tone(pitch, pitch * 0.6, 0.06, clamp(force / 2500, 0.04, 0.3));
  }

  function hitMallet(m, i) {
    let dx = puck.x - m.x, dy = puck.y - m.y;
    let d = Math.hypot(dx, dy);
    if (d >= MALLET + PUCK) return;
    if (d < 0.001) { dx = 0; dy = i === 0 ? -1 : 1; d = 1; }
    const nx = dx / d, ny = dy / d;
    puck.x = m.x + nx * (MALLET + PUCK);
    puck.y = m.y + ny * (MALLET + PUCK);
    const into = (puck.vx - m.vx) * nx + (puck.vy - m.vy) * ny;
    if (into < 0) {
      puck.vx -= 1.85 * into * nx;
      puck.vy -= 1.85 * into * ny;
      knock(-into, 520);
    }
  }

  function bounce(axis, limit, sign) {
    const v = axis === 'x' ? 'vx' : 'vy';
    if ((puck[axis] - limit) * sign <= 0) return;
    puck[axis] = limit;
    if (puck[v] * sign > 0) {
      knock(Math.abs(puck[v]), 260);
      puck[v] *= -0.9;
    }
  }

  function hitPost(px, py) {
    const dx = puck.x - px, dy = puck.y - py;
    const d = Math.hypot(dx, dy);
    if (d >= PUCK || d < 0.001) return;
    const nx = dx / d, ny = dy / d;
    puck.x = px + nx * PUCK;
    puck.y = py + ny * PUCK;
    const into = puck.vx * nx + puck.vy * ny;
    if (into < 0) {
      puck.vx -= 1.9 * into * nx;
      puck.vy -= 1.9 * into * ny;
      knock(-into, 340);
    }
  }

  function walls() {
    if (puck.y < 0 || puck.y > H) { // inside a goal mouth
      bounce('x', GOAL_L + PUCK, -1);
      bounce('x', GOAL_R - PUCK, 1);
      return;
    }
    bounce('x', PUCK, -1);
    bounce('x', W - PUCK, 1);
    if (puck.x <= GOAL_L || puck.x >= GOAL_R) {
      bounce('y', PUCK, -1);
      bounce('y', H - PUCK, 1);
    } else {
      for (const x of [GOAL_L, GOAL_R]) { hitPost(x, 0); hitPost(x, H); }
    }
  }

  function goal(by) {
    score[by]++;
    scorer = by;
    puck.live = false;
    serveAt = time + 1;
    [523, 659, 784].forEach((f, i) => tone(f, f, 0.16, 0.2, 'triangle', i * 0.09));
    if (score[by] === WIN) finish({ winner: by, score: [...score] });
  }

  // The player who was scored on gets the puck.
  function serve() {
    const down = scorer === 0 ? -1 : 1;
    Object.assign(puck, { x: W / 2, y: H / 2 + down * 60, vx: 0, vy: 0, live: true });
  }

  function step() {
    time += STEP;
    mallets.forEach(moveMallet);
    if (!puck.live) {
      if (time >= serveAt) serve();
      return;
    }
    const drag = 1 - GLIDE * STEP;
    puck.vx *= drag;
    puck.vy *= drag;
    puck.x += puck.vx * STEP;
    puck.y += puck.vy * STEP;
    mallets.forEach(hitMallet);
    const speed = Math.hypot(puck.vx, puck.vy);
    if (speed > MAX_PUCK) {
      puck.vx *= MAX_PUCK / speed;
      puck.vy *= MAX_PUCK / speed;
    }
    walls();
    // Puck pinned against a wall: the mallet gives way, not the puck.
    mallets.forEach((m, i) => {
      const dx = m.x - puck.x, dy = m.y - puck.y, d = Math.hypot(dx, dy);
      if (d > 0.001 && d < MALLET + PUCK) {
        m.x = puck.x + (dx / d) * (MALLET + PUCK);
        m.y = puck.y + (dy / d) * (MALLET + PUCK);
        keepInHalf(m, i);
      }
    });
    if (puck.y < -PUCK) goal(0);
    else if (puck.y > H + PUCK) goal(1);
  }

  /* ---------- Drawing ---------- */
  function disc(g, x, y, r, fill) {
    g.fillStyle = fill;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }

  function drawScore(g, player) {
    g.save();
    g.translate(W - 30, H / 2 + (player === 0 ? 34 : -34));
    if (player === 1) g.rotate(Math.PI);
    const pop = !puck.live && scorer === player ? 1.5 : 1;
    g.font = `900 ${38 * pop}px ui-rounded, "SF Pro Rounded", system-ui, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = COLORS[player].base;
    g.fillText(score[player], 0, 0);
    g.restore();
  }

  return {
    resize(w, h) {
      const old = H;
      scale = w / W;
      H = h / scale;
      if (!old) {
        puck.y = H / 2;
        mallets[0].y = mallets[0].ty = H * 0.8;
        mallets[1].y = mallets[1].ty = H * 0.2;
      } else {
        for (const it of [puck, ...mallets]) it.y *= H / old;
        for (const m of mallets) m.ty *= H / old;
      }
    },

    update(dt) {
      carry += dt;
      while (carry >= STEP) {
        carry -= STEP;
        step();
        if (score.includes(WIN)) return;
      }
    },

    draw(g) {
      g.save();
      g.scale(scale, scale);
      g.fillStyle = '#eef5f8';
      g.fillRect(0, 0, W, H);

      // Goals, creases and halfway line
      g.lineWidth = 4;
      [[H, 0], [0, 1]].forEach(([y, player]) => {
        g.strokeStyle = COLORS[player].light;
        g.beginPath();
        g.arc(W / 2, y, 92, 0, Math.PI * 2);
        g.stroke();
        g.fillStyle = COLORS[player].base;
        g.fillRect(0, y ? H - 6 : 0, W, 6);
        g.fillStyle = '#0b2b25';
        g.fillRect(GOAL_L, y ? H - 8 : 0, GOAL_R - GOAL_L, 8);
      });
      g.strokeStyle = '#c3d5dd';
      g.beginPath();
      g.moveTo(0, H / 2);
      g.lineTo(W, H / 2);
      g.moveTo(W / 2 + 52, H / 2);
      g.arc(W / 2, H / 2, 52, 0, Math.PI * 2);
      g.stroke();
      drawScore(g, 0);
      drawScore(g, 1);

      if (puck.live) {
        disc(g, puck.x, puck.y + 3, PUCK, 'rgb(11 43 37 / .18)');
        disc(g, puck.x, puck.y, PUCK, '#12201d');
        disc(g, puck.x, puck.y, PUCK - 6, '#2f4640');
      }
      mallets.forEach((m, i) => {
        disc(g, m.x, m.y + 4, MALLET, 'rgb(11 43 37 / .18)');
        disc(g, m.x, m.y, MALLET, COLORS[i].dark);
        disc(g, m.x, m.y, MALLET - 5, COLORS[i].base);
        disc(g, m.x, m.y, 12, COLORS[i].light);
      });
      g.restore();
    },
  };
}
