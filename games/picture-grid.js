// Picture Grid. The numbers give the lengths of the filled runs in each row and
// column. Fill them all to reveal a picture.
import { INK, WHITE, YELLOW, PINK, halftone, box, text, burst, buttonRow, buttonAt } from '../js/comic.js';
import { stopwatch } from '../js/clock.js';

const N = 10;
export const PICTURES = {
  Heart: '.##....##. #########. ########## ########## ########## .########. ..######.. ...####... ....##.... ....##....',
  House: '....##.... ...####... ..######.. .########. ########## .########. .##.##.##. .##.##.##. .#####.##. .#####.##.',
  Fish: '.......... ...####..# ..######.## .##.######. ########## #########. .########. ..######.## ...####..# ..........',
  Boat: '....#..... ....##.... ....###... ....####.. ....#####. ....#..... ########## .########. ..######.. ..........',
  Tree: '....##.... ...####... ..######.. ...####... ..######.. .########. ########## ....##.... ....##.... ...####...',
  Mug: '.......... ..#.#.#... .#.#.#.... ########.. ########## ########.# ########.# ########## ########.. .######...',
  Rocket: '....##.... ...####... ...####... ..##..##.. ..##..##.. ..######.. .########. ##.####.## #..####..# ....##....',
  Umbrella: '....##.... ..######.. .########. ########## ##.####.## ....##.... ....##.... ....##.... .#..##.... .####.....',
  Key: '..####.... .##..##... .#....#... .##..##... ..####.... ...##..... ...##..... ...####... ...##..... ...#####..',
  Cat: '#........# ##......## ########## #..####..# #..####..# ########## ####..#### .########. ..######.. ...####...',
  Star: '....##.... ....##.... ...####... ########## .########. ..######.. ..######.. .########. .###..###. ##......##',
  Duck: '..###..... .#####.... .#.###.... ######.... .#####...# ..####..## ..######## .########. .########. ..######..',
};
export const parse = (art) => art.split(' ').flatMap((row) => [...row.padEnd(N, '.').slice(0, N)].map((c) => c === '#'));
export function runs(line) {
  const out = [];
  let n = 0;
  for (const on of [...line, false]) {
    if (on) n++;
    else if (n) { out.push(n); n = 0; }
  }
  return out;
}
const row = (grid, y) => grid.slice(y * N, y * N + N);
const column = (grid, x) => Array.from({ length: N }, (_, y) => grid[y * N + x]);

let lately = ''; // don't show the same picture twice running

export default function create({ canvas, tone, cheer, signal, setScore, finish }) {
  let w = 0, h = 0, cell = 0, left = 0, top = 0, over = false, crossing = false;
  const names = Object.keys(PICTURES).filter((n) => n !== lately);
  const name = lately = names[Math.floor(Math.random() * names.length)];
  let answer = parse(PICTURES[name]);
  if (Math.random() < 0.5) answer = answer.map((_, i) => answer[i - (i % N) + N - 1 - (i % N)]);
  const across = [...Array(N).keys()].map((y) => runs(row(answer, y))), down = [...Array(N).keys()].map((x) => runs(column(answer, x)));
  const grid = Array(N * N).fill(0); // 0 empty, 1 filled, 2 crossed out
  const clock = stopwatch(setScore);
  let stroke = null; // { id, to, last }: dragging paints every square the same
  const TOOLS = ['Fill', 'Cross out'];

  const place = (e) => {
    const area = canvas.getBoundingClientRect();
    return [e.clientX - area.left, e.clientY - area.top];
  };
  const spotAt = (px, py) => {
    const x = Math.floor((px - left) / cell), y = Math.floor((py - top) / cell);
    return x < 0 || y < 0 || x >= N || y >= N ? -1 : y * N + x;
  };
  function paint(spot) {
    if (spot < 0 || spot === stroke.last) return;
    stroke.last = spot;
    if (stroke.to && grid[spot] && grid[spot] !== stroke.to && !stroke.first) return; // don't smudge other marks
    stroke.first = false;
    if (grid[spot] === stroke.to) return;
    grid[spot] = stroke.to;
    tone(stroke.to === 1 ? 420 : 280, stroke.to === 1 ? 480 : 260, 0.04, 0.14);
    const on = grid.map((v) => v === 1);
    if (across.some((r, y) => `${r}` !== `${runs(row(on, y))}`) || down.some((r, x) => `${r}` !== `${runs(column(on, x))}`)) return;
    over = true;
    stroke = null;
    cheer();
    finish({ score: clock.seconds, title: `${name}!`, hold: 1500 });
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (over || stroke) return;
    const [x, y] = place(e), spot = spotAt(x, y), tool = buttonAt(2, 14, h - 62, w - 28, 46, x, y);
    if (tool >= 0) crossing = tool === 1;
    if (spot < 0) return;
    const mark = crossing ? 2 : 1;
    stroke = { id: e.pointerId, to: grid[spot] === mark ? 0 : mark, last: -1, first: true };
    paint(spot);
  }, { signal });
  canvas.addEventListener('pointermove', (e) => { if (stroke?.id === e.pointerId) paint(spotAt(...place(e))); }, { signal });
  for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, (e) => { if (stroke?.id === e.pointerId) stroke = null; }, { signal });

  return {
    resize(width, height) {
      [w, h] = [width, height];
      cell = Math.min((w - 20) / (N + 2.6), (h - 90) / (N + 3));
      left = (w - cell * (N + 2.6)) / 2 + cell * 2.6;
      top = (h - 76 - cell * (N + 3)) / 2 + cell * 3 + 4;
    },
    update(dt) { if (!over) clock.tick(dt); },
    draw(g) {
      halftone(g, w, h, PINK);
      const size = cell * N, on = grid.map((v) => v === 1);
      box(g, left - 4, top - 4, size + 8, size + 8, WHITE, { shadow: 5 });
      grid.forEach((v, i) => {
        const x = left + (i % N) * cell, y = top + Math.floor(i / N) * cell;
        if (v === 1) {
          g.fillStyle = over ? '#ff3b57' : INK;
          g.fillRect(x + (over ? 0 : 1.5), y + (over ? 0 : 1.5), cell - (over ? 0 : 3), cell - (over ? 0 : 3));
        } else if (v === 2 && !over) text(g, 'x', x + cell / 2, y + cell / 2, cell * 0.62, { fill: '#999' });
      });
      if (!over) for (let n = 1; n < N; n++) {
        g.strokeStyle = n === 5 ? INK : 'rgb(17 17 17 / .3)';
        g.lineWidth = n === 5 ? 3 : 1.2;
        g.beginPath();
        g.moveTo(left + n * cell, top);
        g.lineTo(left + n * cell, top + size);
        g.moveTo(left, top + n * cell);
        g.lineTo(left + size, top + n * cell);
        g.stroke();
      }
      // Clues turn pale once their line matches.
      const pale = 'rgb(17 17 17 / .32)', s = cell * 0.68;
      across.forEach((r, y) => {
        const fill = `${runs(row(on, y))}` === `${r}` ? pale : INK, list = r.length ? r : [0];
        list.forEach((n, i) => text(g, String(n), left - 12 - (list.length - 1 - i) * cell * 0.56, top + (y + 0.5) * cell + 1, s, { fill }));
      });
      down.forEach((r, x) => {
        const fill = `${runs(column(on, x))}` === `${r}` ? pale : INK, list = r.length ? r : [0];
        list.forEach((n, i) => text(g, String(n), left + (x + 0.5) * cell, top - 14 - (list.length - 1 - i) * cell * 0.68, s, { fill }));
      });
      if (over) burst(g, w / 2, top + size * 0.5, 100, name.toUpperCase(), { fill: YELLOW });
      else buttonRow(g, TOOLS, 14, h - 62, w - 28, 46, { on: crossing ? 1 : 0, size: 26 });
    },
  };
}
