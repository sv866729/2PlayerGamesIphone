// The game list. To add a game: create games/<id>.js and add an entry here.
//   players  2 = two people on one phone, 1 = single player
//   turns    true for turn-based games: moves the pause button off the board
//   timed    true when the score is a time in seconds and lower is better
//   color    tile background
//   help     how to play: the goal first, then the controls, then one tip
//   art      the inside of a 100x100 SVG; shapes get an ink outline from the CSS
const X = (x, y, s = 9) => `<path class="l" stroke="#ff3b57" stroke-width="8" d="M${x - s} ${y - s}l${2 * s} ${2 * s}M${x + s} ${y - s}l${-2 * s} ${2 * s}"/>`;

export const games = [
  {
    id: 'air-hockey', name: 'Air Hockey', players: 2, color: '#8ee3ff',
    help: [
      "Knock the puck into the goal at the far end. First to 7 wins.",
      "Drag one finger in your half to move your mallet.",
      "After a goal, whoever let it in gets the puck.",
    ],
    art: '<circle cx="32" cy="34" r="24" fill="#ff3b57"/><circle cx="32" cy="34" r="9" fill="#fff"/><circle cx="70" cy="73" r="20" fill="#ffe600"/><circle cx="70" cy="73" r="7" fill="#fff"/><circle cx="76" cy="28" r="9" fill="#111"/>',
  },
  {
    id: 'four-in-a-row', name: 'Four in a Row', players: 2, turns: true, color: '#ff9ec4',
    help: [
      "Get four of your pieces in a row: across, down or diagonal.",
      "Slide to pick a column, then let go to drop your piece.",
      "Take turns. Block the other player when they have three.",
    ],
    art: `<rect x="4" y="4" width="92" height="92" fill="#24a8ff"/>${['..y.', '.ry.', 'yrry', 'ryyr'].map((row, y) => [...row].map((c, x) => `<circle cx="${17 + x * 22}" cy="${17 + y * 22}" r="8.5" fill="${{ r: '#ff3b57', y: '#ffe600', '.': '#fff' }[c]}"/>`).join('')).join('')}`,
  },
  {
    id: 'tic-tac-toe', name: 'Tic-Tac-Toe', players: 2, turns: true, color: '#ffffff',
    help: [
      "Get three of your marks in a row.",
      "Take turns tapping an empty square.",
      "First to win 3 rounds wins the match.",
    ],
    art: `<path class="l" stroke="#111" d="M36 6V94M64 6V94M6 36H94M6 64H94"/>${X(20, 20)}${X(50, 50)}<circle cx="80" cy="20" r="11" fill="#ffe600"/><circle cx="20" cy="80" r="11" fill="#ffe600"/>`,
  },
  {
    id: 'paddle-duel', name: 'Paddle Duel', players: 2, color: '#9df08b',
    help: [
      "Get the ball past the other player. First to 7 wins.",
      "Drag in your half to slide your paddle.",
      "Hit the ball near the end of your paddle for a sharper angle.",
    ],
    art: '<rect x="16" y="8" width="46" height="15" fill="#ffe600"/><rect x="38" y="77" width="46" height="15" fill="#ff3b57"/><circle cx="56" cy="50" r="10" fill="#fff"/>',
  },
  {
    id: 'dots-and-boxes', name: 'Dots and Boxes', players: 2, turns: true, color: '#ffb35c',
    help: [
      "Claim more boxes than the other player.",
      "Tap between two dots to draw a line.",
      "Draw the last side of a box to claim it and go again.",
    ],
    art: '<rect x="14" y="14" width="36" height="36" fill="#ff3b57"/><rect x="50" y="50" width="36" height="36" fill="#ffe600"/><path class="l" stroke="#111" d="M50 14H86M14 50V86"/><g fill="#111"><circle cx="14" cy="14" r="6"/><circle cx="50" cy="14" r="6"/><circle cx="86" cy="14" r="6"/><circle cx="14" cy="50" r="6"/><circle cx="50" cy="50" r="6"/><circle cx="86" cy="50" r="6"/><circle cx="14" cy="86" r="6"/><circle cx="50" cy="86" r="6"/><circle cx="86" cy="86" r="6"/></g>',
  },
  {
    id: 'checkers', name: 'Checkers', players: 2, turns: true, color: '#c9a7ff',
    help: [
      "Take all their pieces, or leave them with no move.",
      "Tap a piece with a white ring, then tap a green square.",
      "If you can jump, you must. Reach the far side to make a king, which also moves backward.",
    ],
    art: '<rect x="6" y="6" width="88" height="88" fill="#fff"/><path fill="#111" stroke="none" d="M6 6h44v44H6zM50 50h44v44H50z"/><circle cx="28" cy="28" r="15" fill="#ffe600"/><circle cx="72" cy="72" r="15" fill="#ff3b57"/>',
  },
  {
    id: 'reversi', name: 'Reversi', players: 2, turns: true, color: '#8ee3ff',
    help: [
      "Have the most pieces when the board is full.",
      "Tap a small dot to play there.",
      "Any line of theirs trapped between two of yours flips to you.",
    ],
    art: '<rect x="6" y="6" width="88" height="88" fill="#9df08b"/><path class="l" stroke="#111" d="M50 6V94M6 50H94"/><circle cx="28" cy="28" r="14" fill="#ff3b57"/><circle cx="72" cy="28" r="14" fill="#ffe600"/><circle cx="28" cy="72" r="14" fill="#ffe600"/><circle cx="72" cy="72" r="14" fill="#ff3b57"/>',
  },
  {
    id: 'tug-of-war', name: 'Tug of War', players: 2, color: '#ffb35c',
    help: [
      "Drag the flag over the line in your color. First to win 2 rounds.",
      "Wait for the countdown, then tap your half as fast as you can.",
      "Each player can use two fingers.",
    ],
    art: '<path class="l" stroke="#111" stroke-width="17" d="M50 22V78"/><path class="l" stroke="#fff" d="M50 22V78"/><path fill="#24a8ff" d="M50 42H82L72 51L82 60H50Z"/><circle cx="50" cy="16" r="15" fill="#ffe600"/><circle cx="50" cy="84" r="15" fill="#ff3b57"/>',
  },
  {
    id: 'memory-match', name: 'Memory Match', players: 2, turns: true, color: '#ff9ec4',
    help: [
      "Find more pairs than the other player.",
      "Tap two cards to turn them over.",
      "If they match, you keep them and go again. If not, remember them!",
    ],
    art: '<rect x="6" y="16" width="40" height="58" fill="#24a8ff"/><circle cx="26" cy="45" r="8" fill="#fff"/><rect x="52" y="26" width="42" height="60" fill="#fff"/><path fill="#ff3b57" d="M73 72C60 61 58 56 58 51a7.5 7.5 0 0 1 15-3a7.5 7.5 0 0 1 15 3c0 5-2 10-15 21z"/>',
  },
  {
    id: 'chess', name: 'Chess', players: 2, turns: true, color: '#9df08b',
    help: [
      "Trap their king so it can't escape: checkmate.",
      "Tap a piece, then tap a marked square.",
      "To castle, move your king two squares toward a rook.",
    ],
    art: '<path fill="#ffe600" d="M50 4h12v10h10v12H62v8c16-4 30 4 30 18c0 9-8 17-12 21h4v19H28V73h4c-4-4-12-12-12-21c0-14 14-22 30-18V26H40V14h10z"/><path class="l" stroke="#111" d="M34 73H78"/>',
  },
  {
    id: 'table-soccer', name: 'Table Soccer', players: 2, color: '#ffb35c',
    help: [
      "Get the ball in the far goal. First to 5 wins.",
      "Drag left and right in your half. All your players move together.",
      "They kick on their own. Slide as they hit it to aim.",
    ],
    art: '<path class="l" stroke="#111" d="M0 24H100M0 76H100"/><rect x="12" y="13" width="28" height="22" fill="#ffe600"/><rect x="58" y="13" width="28" height="22" fill="#ffe600"/><rect x="34" y="65" width="28" height="22" fill="#ff3b57"/><circle cx="66" cy="50" r="10" fill="#fff"/>',
  },
  {
    id: 'mini-golf', name: 'Mini Golf', players: 2, turns: true, color: '#8ee3ff',
    help: [
      "Finish 6 holes in fewer strokes than the other player.",
      "Drag back from where you want the ball to go, then let go. Pull further for more power.",
      "Water costs an extra stroke. The most you can take on a hole is 7.",
    ],
    art: '<ellipse cx="50" cy="78" rx="42" ry="17" fill="#9df08b"/><path class="l" stroke="#111" d="M60 78V10"/><path fill="#ff3b57" d="M60 8L94 22L60 37Z"/><circle cx="29" cy="75" r="9" fill="#fff"/>',
  },
  {
    id: 'snake', name: 'Snake', players: 1, color: '#c9a7ff',
    help: [
      "Eat the red dots to grow and score.",
      "Swipe in any direction to turn.",
      "Don't hit a wall or yourself. You speed up as you grow.",
    ],
    art: '<path class="l" stroke="#111" stroke-width="25" d="M16 80H56V50H28V22H60"/><path class="l" stroke="#9df08b" stroke-width="17" d="M16 80H56V50H28V22H60"/><circle cx="60" cy="18" r="1.5"/><circle cx="60" cy="26" r="1.5"/><circle cx="87" cy="22" r="8" fill="#ff3b57"/>',
  },
  {
    id: '2048', name: '2048', players: 1, color: '#ffb35c',
    help: [
      "Join tiles to reach 2048, then keep going.",
      "Swipe to slide every tile at once.",
      "Two tiles with the same number join into one. It ends when nothing can move.",
    ],
    art: [[6, 6, '2', '#ff3b57'], [52, 6, '0', '#fff'], [6, 52, '4', '#ffe600'], [52, 52, '8', '#24a8ff']]
      .map(([x, y, n, fill]) => `<rect x="${x}" y="${y}" width="42" height="42" fill="${fill}"/><text x="${x + 21}" y="${y + 32}">${n}</text>`).join(''),
  },
  {
    id: 'mine-finder', name: 'Mine Finder', players: 1, timed: true, color: '#8ee3ff',
    help: [
      "Dig every square that isn't a mine, as fast as you can.",
      "Tap to dig. A number tells you how many mines touch that square.",
      "Hold a square, or switch to Flag, to mark a mine.",
    ],
    art: '<path class="l" stroke="#111" d="M50 14V88M13 51H87M24 25L76 77M76 25L24 77"/><circle cx="50" cy="51" r="25" fill="#ff3b57"/><circle cx="42" cy="43" r="6" fill="#fff"/>',
  },
  {
    id: 'brick-breaker', name: 'Brick Breaker', players: 1, color: '#9df08b',
    help: [
      "Break every brick to reach the next wall.",
      "Drag to move the paddle. Let go to launch the ball.",
      "Bricks with a white outline take two hits. You have 3 lives.",
    ],
    art: '<rect x="6" y="8" width="42" height="16" fill="#ff3b57"/><rect x="52" y="8" width="42" height="16" fill="#ffe600"/><rect x="6" y="28" width="42" height="16" fill="#24a8ff"/><circle cx="66" cy="55" r="9" fill="#fff"/><rect x="26" y="78" width="50" height="14" fill="#ffb35c"/>',
  },
  {
    id: 'klondike', name: 'Klondike', players: 1, timed: true, color: '#ffb35c',
    help: [
      "Move every card to the four piles at the top left, from ace to king by suit.",
      "In the columns, build down in alternating colors. Only a king can fill an empty column.",
      "Drag a card, or tap it to send it somewhere it fits. Tap the deck for a new card.",
    ],
    art: '<rect x="12" y="8" width="46" height="66" fill="#24a8ff"/><rect x="40" y="24" width="48" height="68" fill="#fff"/><path fill="#ff3b57" d="M64 76C50 64 48 59 48 53a8 8 0 0 1 16-3a8 8 0 0 1 16 3c0 6-2 11-16 23z"/>',
  },
  {
    id: 'sudoku', name: 'Sudoku', players: 1, timed: true, color: '#ff9ec4',
    help: [
      "Fill the grid so every row, column and 3x3 box has 1 to 9 once each.",
      "Tap a square, then tap a number.",
      "Turn on Notes to pencil in guesses. Numbers that clash turn red.",
    ],
    art: `<rect x="6" y="6" width="88" height="88" fill="#fff"/><rect x="35" y="35" width="30" height="30" fill="#ffe600"/><path class="l" stroke="#111" style="stroke-width:4" d="M35 6V94M65 6V94M6 35H94M6 65H94"/><text class="s" x="21" y="30">5</text><text class="s" x="50" y="59">9</text><text class="s" x="80" y="88">2</text>`,
  },
  {
    id: 'bubble-shooter', name: 'Bubbles', players: 1, color: '#c9a7ff',
    help: [
      "Clear all the bubbles before they reach the dashed line.",
      "Drag to aim and let go to fire. Match three or more to pop them.",
      "Let go down by the shooter to swap bubbles. After 5 misses, a new row drops in.",
    ],
    art: '<circle cx="18" cy="20" r="15" fill="#ff3b57"/><circle cx="50" cy="20" r="15" fill="#ffe600"/><circle cx="82" cy="20" r="15" fill="#24a8ff"/><circle cx="34" cy="48" r="15" fill="#9df08b"/><circle cx="66" cy="48" r="15" fill="#ff3b57"/><circle cx="50" cy="86" r="13" fill="#ff3b57"/>',
  },
  {
    id: 'freecell', name: 'FreeCell', players: 1, timed: true, color: '#8ee3ff',
    help: [
      "Move every card to the four piles at the top right, from ace to king by suit.",
      "In the columns, build down in alternating colors.",
      "The four spaces at the top left each hold one card. Drag a card, or tap to send it.",
    ],
    art: '<rect x="8" y="22" width="44" height="66" fill="#fff"/><rect x="46" y="10" width="46" height="68" fill="#fff"/><path fill="#111" d="M69 26C56 39 51 44 51 51a9 9 0 0 0 16 5l-4 10h12l-4-10a9 9 0 0 0 16-5c0-7-5-12-18-25z"/>',
  },
];

export const gameFile = (id) => `games/${id}.js`;
