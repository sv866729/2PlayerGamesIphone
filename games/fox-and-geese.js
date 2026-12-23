// Fox and Geese. One fox jumps geese like checkers; thirteen geese try to pen
// it in. Whoever goes first is the fox, so a rematch swaps the sides.
import { INK, WHITE, GREEN, PLAYERS, halftone, disc, shape, turnSigns, fitBoard } from '../js/comic.js';
import { onTap } from '../js/touch.js';

const N = 7, LEFT = 5, QUIET = 60; // the fox wins at 5 geese; 60 quiet turns is a draw
const FOX = new Path2D('M3 3l5 4h8l5-4 0 9c0 5-5 9-9 10-4-1-9-5-9-10z');
const GOOSE = new Path2D('M1 7l5-2c0-3 6-4 6 1 0 3-1 5 0 7 3-2 7-2 11-4 0 7-4 13-11 13-5 0-8-4-7-8 1-3 2-4 1-6z');

const on = (x, y) => x >= 0 && y >= 0 && x < N && y < N && ((x > 1 && x < 5) || (y > 1 && y < 5));
const WAYS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const look = (s, [dx, dy], n) => {
  const x = (s % N) + dx * n, y = Math.floor(s / N) + dy * n;
  return on(x, y) ? y * N + x : -1;
};

/** Where the fox can go, as { to, eat }. */
export function foxMoves(fox, geese, jumpsOnly = false) {
  const out = [];
  for (const way of WAYS) {
    const a = look(fox, way, 1), b = look(fox, way, 2);
    if (a < 0) continue;
    if (geese.has(a)) {
      if (b >= 0 && !geese.has(b)) out.push({ to: b, eat: a });
    } else if (!jumpsOnly) out.push({ to: a });
  }
  return out;
}
/** Where a goose can go: one step ahead or sideways, never back. */
export const gooseMoves = (s, fox, geese, ahead) => WAYS.filter(([, dy]) => dy !== -ahead)
  .map((way) => look(s, way, 1)).filter((to) => to >= 0 && to !== fox && !geese.has(to)).map((to) => ({ to }));

export default function create({ canvas, tone, cheer, signal, first, finish }) {
  let w = 0, h = 0, cell = 0, left = 0, top = 0;
  const foxer = first, gooser = 1 - first, ahead = gooser ? 1 : -1;
  let fox = 24, turn = foxer, picked = fox, chain = false, over = false, winner = null, quiet = 0;
  const geese = new Set();
  for (let y = 0; y < 3; y++) for (let x = 0; x < N; x++) if (on(x, y)) geese.add((gooser ? y : N - 1 - y) * N + x);

  const moves = () => {
    if (over || picked < 0) return [];
    return turn === foxer ? foxMoves(fox, geese, chain) : gooseMoves(picked, fox, geese, ahead);
  };

  onTap(canvas, signal, (px, py) => {
    const x = Math.floor((px - left) / cell), y = Math.floor((py - top) / cell), s = y * N + x;
    if (over || !on(x, y)) return;
    const move = moves().find((m) => m.to === s);
    if (!move) {
      if (turn === gooser && geese.has(s)) {
        picked = s;
        tone(420, 420, 0.04, 0.14);
      }
      return;
    }
    quiet++;
    if (turn === foxer) {
      fox = picked = s;
      if (move.eat !== undefined) {
        geese.delete(move.eat);
        quiet = 0;
        tone(300, 620, 0.16, 0.25);
        if (geese.size <= LEFT) return end(foxer);
        chain = foxMoves(fox, geese, true).length > 0;
        if (chain) return;
      } else tone(330, 280, 0.08, 0.22);
    } else {
      if (Math.abs(s - picked) > 1) quiet = 0;
      geese.delete(picked);
      geese.add(s);
      tone(392, 330, 0.08, 0.22);
    }
    chain = false;
    turn = 1 - turn;
    picked = turn === foxer ? fox : -1;
    if (turn === foxer && !foxMoves(fox, geese).length) end(gooser);
    else if (turn === gooser && ![...geese].some((goose) => gooseMoves(goose, fox, geese, ahead).length)) end(foxer);
    else if (quiet >= QUIET) end(null);
  });

  function end(who) {
    over = true;
    winner = who;
    picked = -1;
    if (who !== null) cheer();
    finish({ winner: who, hold: 1500 });
  }

  return {
    resize(width, height) {
      [w, h] = [width, height];
      ({ cell, left, top } = fitBoard(w, h, N, N));
    },
    update() {},
    draw(g) {
      halftone(g, w, h, GREEN);
      const at = (s) => [left + ((s % N) + 0.5) * cell, top + (Math.floor(s / N) + 0.5) * cell];
      const outline = [[2, 0], [5, 0], [5, 2], [7, 2], [7, 5], [5, 5], [5, 7], [2, 7], [2, 5], [0, 5], [0, 2], [2, 2]];
      for (const [shift, fill] of [[6, INK], [0, '#fff3d6']]) {
        g.beginPath();
        for (const [x, y] of outline) g.lineTo(left + x * cell + shift, top + y * cell + shift);
        g.closePath();
        g.fillStyle = fill;
        g.fill();
        g.strokeStyle = INK;
        g.lineWidth = 5;
        g.stroke();
      }
      g.lineWidth = 3;
      g.beginPath();
      for (let s = 0; s < N * N; s++) {
        if (!on(s % N, Math.floor(s / N))) continue;
        for (const way of [WAYS[0], WAYS[2]]) {
          const n = look(s, way, 1);
          if (n < 0) continue;
          g.moveTo(...at(s));
          g.lineTo(...at(n));
        }
      }
      g.stroke();
      for (let s = 0; s < N * N; s++) if (on(s % N, Math.floor(s / N))) disc(g, ...at(s), 5, INK, { line: 0 });
      const piece = (s, player, path, size) => {
        const [x, y] = at(s);
        disc(g, x, y, cell * 0.42, PLAYERS[player], { line: 3.5, shadow: 2.5 });
        g.save();
        g.translate(x, y);
        if (player) g.rotate(Math.PI);
        shape(g, path, 0, 0, cell * size, WHITE, 2.2);
        g.restore();
      };
      for (const s of geese) piece(s, gooser, GOOSE, 0.56);
      piece(fox, foxer, FOX, 0.5);
      if (picked >= 0) {
        g.strokeStyle = WHITE;
        g.lineWidth = 3;
        g.beginPath();
        g.arc(...at(picked), cell * 0.47, 0, Math.PI * 2);
        g.stroke();
      }
      for (const m of moves()) disc(g, ...at(m.to), cell * 0.2, GREEN, { line: 3 });
      const role = (p) => (p === foxer ? 'fox' : 'geese');
      const words = (p) => (over ? (winner === null ? 'Draw' : winner === p ? 'You win!' : p === foxer ? 'Trapped!' : 'Too few left')
        : p !== turn ? (p === gooser ? `${geese.size} geese` : 'Wait') : chain ? 'Jump again' : `Move a ${role(p) === 'fox' ? 'fox' : 'goose'}`.replace('a fox', 'the fox'));
      turnSigns(g, w, h, top - 5, top + cell * N + 11, over ? winner ?? -1 : turn, [0, 1].map(words));
    },
  };
}
