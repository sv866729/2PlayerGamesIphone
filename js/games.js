// The game list. To add a game: create games/<id>.js and add an entry here.
//   players  2 = two people on one phone, 1 = single player
//   turns    true for turn-based games: moves the pause button off the board
//   timed    true when the score is a time in seconds and lower is better
//   color    tile background
//   art      the inside of a 100x100 SVG; shapes get an ink outline from the CSS
const X = (x, y, s = 9) => `<path class="l" stroke="#ff3b57" stroke-width="8" d="M${x - s} ${y - s}l${2 * s} ${2 * s}M${x + s} ${y - s}l${-2 * s} ${2 * s}"/>`;

export const games = [
  {
    id: 'air-hockey', name: 'Air Hockey', players: 2, color: '#8ee3ff',
    art: '<circle cx="32" cy="34" r="24" fill="#ff3b57"/><circle cx="32" cy="34" r="9" fill="#fff"/><circle cx="70" cy="73" r="20" fill="#ffe600"/><circle cx="70" cy="73" r="7" fill="#fff"/><circle cx="76" cy="28" r="9" fill="#111"/>',
  },
  {
    id: 'four-in-a-row', name: 'Four in a Row', players: 2, turns: true, color: '#ff9ec4',
    art: `<rect x="4" y="4" width="92" height="92" fill="#24a8ff"/>${['..y.', '.ry.', 'yrry', 'ryyr'].map((row, y) => [...row].map((c, x) => `<circle cx="${17 + x * 22}" cy="${17 + y * 22}" r="8.5" fill="${{ r: '#ff3b57', y: '#ffe600', '.': '#fff' }[c]}"/>`).join('')).join('')}`,
  },
  {
    id: 'tic-tac-toe', name: 'Tic-Tac-Toe', players: 2, turns: true, color: '#ffffff',
    art: `<path class="l" stroke="#111" d="M36 6V94M64 6V94M6 36H94M6 64H94"/>${X(20, 20)}${X(50, 50)}<circle cx="80" cy="20" r="11" fill="#ffe600"/><circle cx="20" cy="80" r="11" fill="#ffe600"/>`,
  },
  {
    id: 'paddle-duel', name: 'Paddle Duel', players: 2, color: '#9df08b',
    art: '<rect x="16" y="8" width="46" height="15" fill="#ffe600"/><rect x="38" y="77" width="46" height="15" fill="#ff3b57"/><circle cx="56" cy="50" r="10" fill="#fff"/>',
  },
  {
    id: 'dots-and-boxes', name: 'Dots and Boxes', players: 2, turns: true, color: '#ffb35c',
    art: '<rect x="14" y="14" width="36" height="36" fill="#ff3b57"/><rect x="50" y="50" width="36" height="36" fill="#ffe600"/><path class="l" stroke="#111" d="M50 14H86M14 50V86"/><g fill="#111"><circle cx="14" cy="14" r="6"/><circle cx="50" cy="14" r="6"/><circle cx="86" cy="14" r="6"/><circle cx="14" cy="50" r="6"/><circle cx="50" cy="50" r="6"/><circle cx="86" cy="50" r="6"/><circle cx="14" cy="86" r="6"/><circle cx="50" cy="86" r="6"/><circle cx="86" cy="86" r="6"/></g>',
  },
  {
    id: 'checkers', name: 'Checkers', players: 2, turns: true, color: '#c9a7ff',
    art: '<rect x="6" y="6" width="88" height="88" fill="#fff"/><path fill="#111" stroke="none" d="M6 6h44v44H6zM50 50h44v44H50z"/><circle cx="28" cy="28" r="15" fill="#ffe600"/><circle cx="72" cy="72" r="15" fill="#ff3b57"/>',
  },
  {
    id: 'reversi', name: 'Reversi', players: 2, turns: true, color: '#8ee3ff',
    art: '<rect x="6" y="6" width="88" height="88" fill="#9df08b"/><path class="l" stroke="#111" d="M50 6V94M6 50H94"/><circle cx="28" cy="28" r="14" fill="#ff3b57"/><circle cx="72" cy="28" r="14" fill="#ffe600"/><circle cx="28" cy="72" r="14" fill="#ffe600"/><circle cx="72" cy="72" r="14" fill="#ff3b57"/>',
  },
  {
    id: 'tug-of-war', name: 'Tug of War', players: 2, color: '#ffb35c',
    art: '<path class="l" stroke="#111" stroke-width="17" d="M50 22V78"/><path class="l" stroke="#fff" d="M50 22V78"/><path fill="#24a8ff" d="M50 42H82L72 51L82 60H50Z"/><circle cx="50" cy="16" r="15" fill="#ffe600"/><circle cx="50" cy="84" r="15" fill="#ff3b57"/>',
  },
  {
    id: 'memory-match', name: 'Memory Match', players: 2, turns: true, color: '#ff9ec4',
    art: '<rect x="6" y="16" width="40" height="58" fill="#24a8ff"/><circle cx="26" cy="45" r="8" fill="#fff"/><rect x="52" y="26" width="42" height="60" fill="#fff"/><path fill="#ff3b57" d="M73 72C60 61 58 56 58 51a7.5 7.5 0 0 1 15-3a7.5 7.5 0 0 1 15 3c0 5-2 10-15 21z"/>',
  },
  {
    id: 'snake', name: 'Snake', players: 1, color: '#c9a7ff',
    art: '<path class="l" stroke="#111" stroke-width="25" d="M16 80H56V50H28V22H60"/><path class="l" stroke="#9df08b" stroke-width="17" d="M16 80H56V50H28V22H60"/><circle cx="60" cy="18" r="1.5"/><circle cx="60" cy="26" r="1.5"/><circle cx="87" cy="22" r="8" fill="#ff3b57"/>',
  },
  {
    id: '2048', name: '2048', players: 1, color: '#ffb35c',
    art: [[6, 6, '2', '#ff3b57'], [52, 6, '0', '#fff'], [6, 52, '4', '#ffe600'], [52, 52, '8', '#24a8ff']]
      .map(([x, y, n, fill]) => `<rect x="${x}" y="${y}" width="42" height="42" fill="${fill}"/><text x="${x + 21}" y="${y + 32}">${n}</text>`).join(''),
  },
  {
    id: 'mine-finder', name: 'Mine Finder', players: 1, timed: true, color: '#8ee3ff',
    art: '<path class="l" stroke="#111" d="M50 14V88M13 51H87M24 25L76 77M76 25L24 77"/><circle cx="50" cy="51" r="25" fill="#ff3b57"/><circle cx="42" cy="43" r="6" fill="#fff"/>',
  },
  {
    id: 'brick-breaker', name: 'Brick Breaker', players: 1, color: '#9df08b',
    art: '<rect x="6" y="8" width="42" height="16" fill="#ff3b57"/><rect x="52" y="8" width="42" height="16" fill="#ffe600"/><rect x="6" y="28" width="42" height="16" fill="#24a8ff"/><circle cx="66" cy="55" r="9" fill="#fff"/><rect x="26" y="78" width="50" height="14" fill="#ffb35c"/>',
  },
  {
    id: 'klondike', name: 'Klondike', players: 1, timed: true, color: '#ffb35c',
    art: '<rect x="12" y="8" width="46" height="66" fill="#24a8ff"/><rect x="40" y="24" width="48" height="68" fill="#fff"/><path fill="#ff3b57" d="M64 76C50 64 48 59 48 53a8 8 0 0 1 16-3a8 8 0 0 1 16 3c0 6-2 11-16 23z"/>',
  },
];

export const gameFile = (id) => `games/${id}.js`;
