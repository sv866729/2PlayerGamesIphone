// The comic-book look, shared by every canvas game: ink outlines, hard
// shadows, halftone dots and big lettering.
export const INK = '#111111', WHITE = '#ffffff', RED = '#ff3b57', YELLOW = '#ffe600', BLUE = '#24a8ff';
export const SKY = '#8ee3ff', PINK = '#ff9ec4', GREEN = '#9df08b', PURPLE = '#c9a7ff', ORANGE = '#ffb35c';
/** Player 0 (bottom) is red, player 1 (top) is yellow, in every game. */
export const PLAYERS = [RED, YELLOW];
export const FONT = 'Bangers, Impact, sans-serif';

const DOT = 13, SHARP = 4;
const patterns = new Map();

/** Fill the area with a colour and a halftone dot pattern. */
export function halftone(g, w, h, color, dot = 'rgb(0 0 0 / .12)') {
  g.fillStyle = color;
  g.fillRect(0, 0, w, h);
  if (!patterns.has(dot)) {
    const tile = document.createElement('canvas');
    tile.width = tile.height = DOT * SHARP;
    const t = tile.getContext('2d');
    t.fillStyle = dot;
    t.arc((DOT * SHARP) / 2, (DOT * SHARP) / 2, 2.4 * SHARP, 0, Math.PI * 2);
    t.fill();
    const pattern = t.createPattern(tile, 'repeat');
    pattern.setTransform(new DOMMatrix().scale(1 / SHARP));
    patterns.set(dot, pattern);
  }
  g.fillStyle = patterns.get(dot);
  g.fillRect(0, 0, w, h);
}

export function disc(g, x, y, r, fill, { line = 4, shadow = 0 } = {}) {
  if (shadow) {
    g.fillStyle = INK;
    g.beginPath();
    g.arc(x + shadow, y + shadow, r, 0, Math.PI * 2);
    g.fill();
  }
  g.beginPath();
  g.arc(x, y, r - line / 2, 0, Math.PI * 2);
  g.fillStyle = fill;
  g.fill();
  if (!line) return;
  g.strokeStyle = INK;
  g.lineWidth = line;
  g.stroke();
}

export function box(g, x, y, w, h, fill, { line = 4, shadow = 0 } = {}) {
  if (shadow) {
    g.fillStyle = INK;
    g.fillRect(x + shadow, y + shadow, w, h);
  }
  g.fillStyle = fill;
  g.fillRect(x, y, w, h);
  g.strokeStyle = INK;
  g.lineWidth = line;
  g.lineJoin = 'miter';
  g.strokeRect(x + line / 2, y + line / 2, w - line, h - line);
}

/** Centred lettering. Pass `outline` for a thick ink edge. */
export function text(g, words, x, y, size, { fill = INK, outline = 0, turn = 0 } = {}) {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.font = `400 ${size}px ${FONT}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  if (outline) {
    g.strokeStyle = INK;
    g.lineWidth = outline;
    g.lineJoin = 'round';
    g.strokeText(words, 0, 0);
  }
  g.fillStyle = fill;
  g.fillText(words, 0, 0);
  g.restore();
}

/** Draw a Path2D made on a 24x24 grid, centred on (x, y). */
export function shape(g, path, x, y, size, fill, line = 2) {
  g.save();
  g.translate(x - size / 2, y - size / 2);
  g.scale(size / 24, size / 24);
  g.lineJoin = 'round';
  g.fillStyle = fill;
  g.fill(path);
  if (line) {
    g.strokeStyle = INK;
    g.lineWidth = line;
    g.stroke(path);
  }
  g.restore();
}

/** A POW!-style burst with a word in it. */
export function burst(g, x, y, r, words, { fill = YELLOW, turn = 0 } = {}) {
  g.save();
  g.translate(x, y);
  g.rotate(turn - 0.1);
  g.beginPath();
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const d = i % 2 ? r * 0.72 : r * (i % 4 ? 1 : 1.15);
    g.lineTo(Math.cos(a) * d, Math.sin(a) * d * 0.8);
  }
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = 5;
  g.lineJoin = 'miter';
  g.stroke();
  text(g, words, 0, 2, (r * 2) / Math.max(words.length, 4) * 1.25, { fill: WHITE, outline: 7 });
  g.restore();
}

/** Turn-based games: a sign at each player's end, the right way up for them. */
export function turnSigns(g, w, h, top, bottom, turn, labels) {
  [(h + bottom) / 2, top / 2].forEach((y, player) => {
    const active = player === turn;
    g.save();
    g.translate(w / 2, y);
    if (player === 1) g.rotate(Math.PI);
    box(g, -85, -24, 170, 48, active ? PLAYERS[player] : WHITE, { shadow: active ? 5 : 0 });
    text(g, labels[player], 0, 2, 25);
    g.restore();
  });
}

/** Where a board of square cells sits, centred, leaving room at the ends for signs. */
export function fitBoard(w, h, cols, rows, { side = 14, ends = 92 } = {}) {
  const cell = Math.min((w - side * 2) / cols, (h - ends * 2) / rows);
  return { cell, left: (w - cell * cols) / 2, top: (h - cell * rows) / 2 };
}

/** Grid lines inside a board. */
export function gridLines(g, left, top, cell, cols, rows, line = 2) {
  g.strokeStyle = INK;
  g.lineWidth = line;
  g.beginPath();
  for (let n = 1; n < cols; n++) {
    g.moveTo(left + n * cell, top);
    g.lineTo(left + n * cell, top + rows * cell);
  }
  for (let n = 1; n < rows; n++) {
    g.moveTo(left, top + n * cell);
    g.lineTo(left + cols * cell, top + n * cell);
  }
  g.stroke();
}

/** Turn the whole picture to face a player. Wrap in g.save() and g.restore(). */
export function face(g, w, h, player) {
  if (player !== 1) return;
  g.translate(w, h);
  g.rotate(Math.PI);
}

/** A full-screen cover for games with secrets, facing the player it is for. */
export function curtain(g, w, h, player, lines) {
  g.save();
  face(g, w, h, player);
  halftone(g, w, h, PLAYERS[player]);
  burst(g, w / 2, h * 0.36, 130, player ? 'YELLOW' : 'RED', { fill: BLUE });
  lines.forEach((line, i) => text(g, line, w / 2, h * 0.62 + i * 40, i ? 24 : 32, i ? {} : { fill: WHITE, outline: 8 }));
  g.restore();
}

/** A row of equal buttons, and which one (or -1) a tap at (px, py) hit. */
export function buttonRow(g, labels, x, y, w, h, { on = -1, size = 23, off = [] } = {}) {
  const wide = (w - 10 * (labels.length - 1)) / labels.length;
  labels.forEach((label, i) => {
    const dull = off.includes(i), bx = x + i * (wide + 10);
    box(g, bx, y, wide, h, i === on ? YELLOW : WHITE, { shadow: dull || i === on ? 0 : 4 });
    text(g, label, bx + wide / 2, y + h / 2 + 2, size, { fill: dull ? '#999' : INK });
  });
}
export const buttonAt = (count, x, y, w, h, px, py) => (
  px < x || px > x + w || py < y - 4 || py > y + h + 6 ? -1 : Math.min(count - 1, Math.floor(((px - x) / (w + 10)) * count)));
