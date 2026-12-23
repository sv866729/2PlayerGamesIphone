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
    id: 'ultimate-tic-tac-toe', name: 'Ultimate Tic-Tac-Toe', players: 2, turns: true, color: '#c9a7ff',
    help: [
      "Win three small boards in a row.",
      "Tap a square in a green board. Three in a row wins that board.",
      "The square you pick sends the other player to the matching board. If that board is finished, they can go anywhere.",
    ],
    art: `<rect x="6" y="6" width="88" height="88" fill="#fff"/><path class="l" stroke="#111" d="M35 6V94M65 6V94M6 35H94M6 65H94"/><path class="l" stroke="#ff3b57" d="M13 13L28 28M28 13L13 28M72 72L87 87M87 72L72 87"/><circle cx="50" cy="50" r="9" fill="#ffe600"/><circle cx="80" cy="20" r="9" fill="#ffe600"/>`,
  },
  {
    id: 'five-in-a-row', name: 'Five in a Row', players: 2, turns: true, color: '#ffb35c',
    help: [
      "Get five of your pieces in a row: across, down or diagonal.",
      "Slide to line up your piece, then let go to place it.",
      "Slide off the board to change your mind.",
    ],
    art: `<path class="l" stroke="#111" style="stroke-width:4" d="M20 0V100M50 0V100M80 0V100M0 20H100M0 50H100M0 80H100"/><circle cx="20" cy="80" r="14" fill="#ff3b57"/><circle cx="50" cy="50" r="14" fill="#ff3b57"/><circle cx="80" cy="20" r="14" fill="#ff3b57"/><circle cx="50" cy="80" r="14" fill="#ffe600"/><circle cx="20" cy="50" r="14" fill="#ffe600"/>`,
  },
  {
    id: 'mancala', name: 'Mancala', players: 2, turns: true, color: '#9df08b',
    help: [
      "Finish with more stones in your store. Red's is on the right, yellow's on the left.",
      "Tap one of your pits. Its stones drop one by one into the pits that follow.",
      "End in your store to go again. End in your own empty pit to take the stones across from it.",
    ],
    art: `<rect x="4" y="22" width="92" height="56" rx="16" fill="#d99a5b"/><circle cx="26" cy="50" r="15" fill="#8d5a2b"/><circle cx="66" cy="50" r="19" fill="#8d5a2b"/><circle cx="22" cy="48" r="5" fill="#ffe600"/><circle cx="31" cy="54" r="5" fill="#ff3b57"/><circle cx="60" cy="44" r="6" fill="#8ee3ff"/><circle cx="73" cy="46" r="6" fill="#ff3b57"/><circle cx="66" cy="58" r="6" fill="#fff"/>`,
  },
  {
    id: 'nine-mens-morris', name: "Nine Men's Morris", players: 2, turns: true, color: '#8ee3ff',
    help: [
      "Leave the other player with two pieces, or no move.",
      "Take turns placing nine pieces, then slide them along the lines. With three left, yours can jump anywhere.",
      "Get three in a line to take one of theirs.",
    ],
    art: `<rect x="10" y="10" width="80" height="80" fill="#ffe2b8"/><rect x="30" y="30" width="40" height="40" fill="#ffe2b8"/><path class="l" stroke="#111" d="M50 10V30M50 70V90M10 50H30M70 50H90"/><circle cx="10" cy="10" r="10" fill="#ff3b57"/><circle cx="50" cy="10" r="10" fill="#ff3b57"/><circle cx="90" cy="10" r="10" fill="#ff3b57"/><circle cx="70" cy="70" r="10" fill="#ffe600"/><circle cx="30" cy="50" r="10" fill="#ffe600"/>`,
  },
  {
    id: 'backgammon', name: 'Backgammon', players: 2, turns: true, color: '#ffb35c',
    help: [
      "Race all 15 pieces to your home corner on the right, then off the board.",
      "Tap a ringed piece, then a green point. Each die is one move, and doubles count four times.",
      "Land on a lone piece to send it back to the start. Two or more together are safe.",
    ],
    art: `<path fill="#fff" d="M4 6H36L20 62Z"/><path fill="#8b5cf6" d="M36 6H68L52 62Z"/><path fill="#fff" d="M68 6H98L83 62Z"/><circle cx="20" cy="19" r="13" fill="#ff3b57"/><circle cx="20" cy="42" r="13" fill="#ff3b57"/><circle cx="83" cy="19" r="13" fill="#ffe600"/><rect x="50" y="60" width="34" height="34" rx="6" fill="#fff"/><circle cx="59" cy="69" r="5" fill="#111" style="stroke-width:0"/><circle cx="75" cy="85" r="5" fill="#111" style="stroke-width:0"/><circle cx="67" cy="77" r="5" fill="#111" style="stroke-width:0"/>`,
  },
  {
    id: 'sea-battle', name: 'Sea Battle', players: 2, turns: true, color: '#8ee3ff',
    help: [
      "Sink all five of their ships.",
      "Hide your fleet in secret, then pass the phone over. After that, tap the sea on your side to fire at theirs.",
      "A hit gets you another shot.",
    ],
    art: `<path fill="#fff" d="M8 54H92L78 80H22Z"/><rect x="34" y="34" width="32" height="20" fill="#ff3b57"/><path class="l" stroke="#111" d="M50 34V12"/><path fill="#ffe600" d="M50 10L72 18L50 26Z"/><path class="l" stroke="#24a8ff" d="M4 88Q16 78 28 88T52 88T76 88T98 88"/>`,
  },
  {
    id: 'hangman', name: 'Hangman', players: 2, turns: true, color: '#ff9ec4',
    help: [
      "Finish the hidden word to win the round. First to 3 rounds wins.",
      "Tap a letter. If it's in the word, you go again.",
      "A wrong letter adds to your own drawing. Six wrong and you lose the round.",
    ],
    art: `<path class="l" stroke="#111" d="M12 92H56M24 92V10H66V22"/><circle cx="66" cy="34" r="12" fill="#ff3b57"/><path class="l" stroke="#111" d="M66 46V70M66 52L52 62M66 52L80 62M66 70L54 88M66 70L78 88"/>`,
  },
  {
    id: 'dominoes', name: 'Dominoes', players: 2, turns: true, color: '#8ee3ff',
    help: [
      "Be the first to play all your tiles.",
      "Tap a tile that matches either end of the line. The ends are green.",
      "If you can't go, draw until you can. Pass the phone so hands stay secret.",
    ],
    art: `<rect x="10" y="26" width="38" height="66" rx="6" fill="#fff"/><path class="l" stroke="#111" d="M14 59H44"/><circle cx="20" cy="36" r="5" fill="#111" style="stroke-width:0"/><circle cx="38" cy="49" r="5" fill="#111" style="stroke-width:0"/><circle cx="29" cy="75" r="5" fill="#111" style="stroke-width:0"/><rect x="54" y="8" width="38" height="66" rx="6" fill="#ffe600"/><path class="l" stroke="#111" d="M58 41H88"/><circle cx="64" cy="18" r="5" fill="#111" style="stroke-width:0"/><circle cx="82" cy="18" r="5" fill="#111" style="stroke-width:0"/><circle cx="64" cy="31" r="5" fill="#111" style="stroke-width:0"/><circle cx="82" cy="31" r="5" fill="#111" style="stroke-width:0"/><circle cx="64" cy="51" r="5" fill="#111" style="stroke-width:0"/><circle cx="73" cy="57" r="5" fill="#111" style="stroke-width:0"/><circle cx="82" cy="64" r="5" fill="#111" style="stroke-width:0"/>`,
  },
  {
    id: 'reaction-duel', name: 'Reaction Duel', players: 2, color: '#ff8a5c',
    help: [
      "Be the first to tap when the screen turns green. First to 5 points wins.",
      "Tap anywhere in your half.",
      "Tap too early and the other player gets the point. Watch out for fakes!",
    ],
    art: `<path fill="#ffe600" d="M58 4L18 56H44L36 96L82 40H54Z"/>`,
  },
  {
    id: 'sumo-push', name: 'Sumo Push', players: 2, color: '#24a8ff',
    help: [
      "Push the other wrestler out of the ring. First to 3 wins.",
      "Hold and drag in your half to move. Drag further to push harder.",
      "The ring shrinks as time goes on, so stay near the middle.",
    ],
    art: `<circle cx="50" cy="50" r="44" fill="#ffd598"/><circle cx="50" cy="69" r="19" fill="#ff3b57"/><circle cx="50" cy="31" r="19" fill="#ffe600"/><circle cx="50" cy="86" r="5" fill="#111"/><circle cx="50" cy="14" r="5" fill="#111"/>`,
  },
  {
    id: 'penalty-shootout', name: 'Penalty Shootout', players: 2, color: '#9df08b',
    help: [
      "Score more penalties. Five kicks each, then sudden death.",
      "Shooting: flick the ball toward the goal. Saving: drag to slide your gloves.",
      "You swap after every kick.",
    ],
    art: `<rect x="8" y="12" width="84" height="46" fill="#fff"/><path class="l" stroke="#111" style="stroke-width:2" d="M22 12V58M36 12V58M50 12V58M64 12V58M78 12V58M8 28H92M8 43H92"/><circle cx="50" cy="78" r="16" fill="#fff"/><circle cx="50" cy="78" r="4" fill="#111"/>`,
  },
  {
    id: 'tap-sprint', name: 'Tap Sprint', players: 2, color: '#ffb35c',
    help: [
      "Win the race. First to win 2 races takes the match.",
      "Wait for the start, then tap Left and Right in turn, as fast as you can.",
      "The same foot twice makes you stumble.",
    ],
    art: `<circle cx="62" cy="18" r="12" fill="#ff3b57"/><path class="l" stroke="#111" d="M56 34L46 60L66 70L60 92M46 60L32 74L14 72M54 40L34 40L28 54M56 38L72 50L86 42"/>`,
  },
  {
    id: 'pocket-pool', name: 'Pocket Pool', players: 2, turns: true, color: '#9df08b',
    help: [
      "Pot all the balls in your color, then the black. Potting the black early loses.",
      "Pull back from where you want to shoot, then let go. Pull further for more power.",
      "Pot your own to go again. Hitting the wrong ball first, or potting the white, gives them 2 shots.",
    ],
    art: `<rect x="4" y="4" width="92" height="92" fill="#3fc06a"/><circle cx="8" cy="8" r="15" fill="#111"/><circle cx="44" cy="42" r="14" fill="#ff3b57"/><circle cx="74" cy="42" r="14" fill="#ffe600"/><circle cx="59" cy="70" r="14" fill="#111"/>`,
  },
  {
    id: 'bowling', name: 'Bowling', players: 2, turns: true, color: '#8ee3ff',
    help: [
      "Knock down the most pins over five frames.",
      "Slide to line up the ball, then flick forward to bowl.",
      "You get two balls a frame. All ten down earns a bonus from your next rolls.",
    ],
    art: `<path fill="#fff" d="M62 4C72 4 74 16 70 26C67 36 80 50 78 70C77 84 72 94 62 94C52 94 47 84 46 70C44 50 57 36 54 26C50 16 52 4 62 4Z"/><path class="l" stroke="#ff3b57" d="M55 30H69"/><circle cx="28" cy="72" r="21" fill="#ff3b57"/><circle cx="24" cy="63" r="2" fill="#111"/><circle cx="33" cy="63" r="2" fill="#111"/>`,
  },
  {
    id: 'darts', name: 'Darts', players: 2, turns: true, color: '#c9a7ff',
    help: [
      "Count down from 201 to exactly zero before they do.",
      "Hold to bring up the sight, drag to aim, and let go to throw. You get three darts a turn.",
      "The outer ring doubles and the inner ring triples. Go below zero and that turn doesn't count.",
    ],
    art: `<circle cx="48" cy="52" r="42" fill="#fff"/><circle cx="48" cy="52" r="28" fill="#ff3b57"/><circle cx="48" cy="52" r="15" fill="#9df08b"/><circle cx="48" cy="52" r="4" fill="#111"/><path class="l" stroke="#111" d="M48 52L82 18"/><path fill="#ffe600" d="M76 24V8L90 2V10L98 10L92 24Z"/>`,
  },
  {
    id: 'archery', name: 'Archery', players: 2, turns: true, color: '#8ee3ff',
    help: [
      "Score the most with six arrows.",
      "Hold to bring up the sight, drag to aim, and let go to shoot.",
      "The arrow takes a moment to land, so aim ahead of the target. The wind carries it the way the arrow points.",
    ],
    art: `<circle cx="50" cy="50" r="44" fill="#fff"/><circle cx="50" cy="50" r="33" fill="#24a8ff"/><circle cx="50" cy="50" r="22" fill="#ff3b57"/><circle cx="50" cy="50" r="10" fill="#ffe600"/><path class="l" stroke="#111" d="M50 50L94 94M80 94H94V80"/>`,
  },
  {
    id: 'go', name: 'Go', players: 2, turns: true, color: '#ffb35c',
    help: [
      "Hold more of the board than the other player when the game ends.",
      "Drag to line up a stone, then let go. Surround stones on every side to capture them.",
      "Capture any lost stones before you both pass, because every stone left counts. Going second is worth 5.5 points.",
    ],
    art: `<rect x="4" y="4" width="92" height="92" fill="#ffd598"/><path class="l" stroke="#111" style="stroke-width:3" d="M4 26H96M4 50H96M4 74H96M26 4V96M50 4V96M74 4V96"/><circle cx="50" cy="50" r="11" fill="#ffe600"/><circle cx="50" cy="26" r="11" fill="#ff3b57"/><circle cx="26" cy="50" r="11" fill="#ff3b57"/><circle cx="74" cy="50" r="11" fill="#ff3b57"/><circle cx="74" cy="74" r="11" fill="#ffe600"/>`,
  },
  {
    id: 'fox-and-geese', name: 'Fox and Geese', players: 2, turns: true, color: '#9df08b',
    help: [
      "The fox tries to catch geese. The geese try to trap the fox so it can't move.",
      "The fox moves one step in any direction, or jumps a goose to catch it. Geese step ahead or sideways, never back.",
      "The fox wins with 5 geese left. The sides swap in a rematch.",
    ],
    art: `<path fill="#ff8a3c" d="M8 10L30 26H70L92 10V50C92 72 68 88 50 94C32 88 8 72 8 50Z"/><path fill="#fff" d="M8 50C24 48 40 60 50 94C32 88 8 72 8 50ZM92 50C76 48 60 60 50 94C68 88 92 72 92 50Z"/><circle cx="34" cy="46" r="5" fill="#111"/><circle cx="66" cy="46" r="5" fill="#111"/><circle cx="50" cy="86" r="8" fill="#111"/>`,
  },
  {
    id: 'crazy-eights', name: 'Crazy Eights', players: 2, turns: true, color: '#ff9ec4',
    help: [
      "Be the first to get rid of all your cards.",
      "Tap a card that matches the suit or the number of the one in the middle. Eights go on anything, and you pick the next suit.",
      "Nothing fits? Draw up to three cards. Pass the phone over between turns.",
    ],
    art: `<rect x="10" y="22" width="44" height="62" rx="6" fill="#24a8ff" transform="rotate(-12 32 53)"/><rect x="42" y="16" width="48" height="68" rx="6" fill="#fff" transform="rotate(8 66 50)"/><text x="66" y="66">8</text>`,
  },
  {
    id: 'pig', name: 'Pig', players: 2, turns: true, color: '#ffb35c',
    help: [
      "Be the first to reach 100 points.",
      "Tap Roll to add to your pot. Tap Bank to keep it and end your turn.",
      "Roll a 1 and you lose the whole pot. How far will you push it?",
    ],
    art: `<circle cx="50" cy="54" r="38" fill="#ff9ec4"/><path fill="#ff9ec4" d="M16 34L14 8L40 20ZM84 34L86 8L60 20Z"/><ellipse cx="50" cy="64" rx="19" ry="14" fill="#ff6f9f"/><circle cx="43" cy="64" r="3" fill="#111"/><circle cx="57" cy="64" r="3" fill="#111"/><circle cx="35" cy="42" r="4" fill="#111"/><circle cx="65" cy="42" r="4" fill="#111"/>`,
  },
  {
    id: 'shuffleboard', name: 'Shuffleboard', players: 2, turns: true, color: '#8ee3ff',
    help: [
      "Score the most over two rounds of four pucks each.",
      "Pull back anywhere, then let go to slide. Pull further to go faster.",
      "Pucks score where they stop, so knock the other player's away. Off the table scores nothing.",
    ],
    art: `<rect x="20" y="2" width="60" height="96" fill="#ffe2b8"/><rect x="20" y="28" width="60" height="44" fill="#ffb35c"/><rect x="20" y="41" width="60" height="18" fill="#ffe600"/><circle cx="38" cy="50" r="11" fill="#ff3b57"/><circle cx="63" cy="64" r="11" fill="#ffe600"/><circle cx="50" cy="86" r="11" fill="#ff3b57"/>`,
  },
  {
    id: 'nim', name: 'Nim', players: 2, turns: true, color: '#c9a7ff',
    help: [
      "Take the last match to win the round. First to win 3 rounds.",
      "Tap matches in one row to pick them, then tap Take. You can take as many as you like.",
      "You can only take from one row each turn.",
    ],
    art: `<rect x="14" y="22" width="10" height="70" fill="#ffd598"/><circle cx="19" cy="20" r="11" fill="#ff3b57"/><rect x="38" y="22" width="10" height="70" fill="#ffd598"/><circle cx="43" cy="20" r="11" fill="#ff3b57"/><rect x="62" y="22" width="10" height="70" fill="#ffd598"/><circle cx="67" cy="20" r="11" fill="#ff3b57"/><path class="l" stroke="#111" d="M88 30V84"/>`,
  },
  {
    id: 'snakes-and-ladders', name: 'Snakes and Ladders', players: 2, turns: true, color: '#9df08b',
    help: [
      "Be the first to reach square 100.",
      "Tap your sign to roll. Your counter moves by itself.",
      "Ladders take you up and snakes take you down. Roll a 6 to go again.",
    ],
    art: `<path class="l" stroke="#111" style="stroke-width:13" d="M66 92C96 74 50 58 76 40C90 30 84 16 70 16"/><path class="l" stroke="#c9a7ff" style="stroke-width:6" d="M66 92C96 74 50 58 76 40C90 30 84 16 70 16"/><circle cx="66" cy="16" r="10" fill="#c9a7ff"/><path class="l" stroke="#111" d="M12 94L24 6M36 94L48 6M15 74H39M18 52H42M21 30H45"/>`,
  },
  {
    id: 'rock-paper-scissors', name: 'Rock Paper Scissors', players: 2, color: '#8ee3ff',
    help: [
      "Rock beats scissors, scissors beat paper, and paper beats rock. First to 3 wins.",
      "Wait for \"Shoot!\", then both tap your pick at once.",
      "Be quick. If you don't pick in time, you lose the round.",
    ],
    art: `<path fill="#b9b9b9" d="M6 40L16 14L38 8L54 24L48 48L18 54Z"/><rect x="60" y="8" width="32" height="42" fill="#fff"/><path class="l" stroke="#111" d="M66 58L38 84M36 58L64 84"/><circle cx="32" cy="88" r="8" fill="#ff3b57"/><circle cx="70" cy="88" r="8" fill="#ff3b57"/>`,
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
    id: 'freecell', name: 'FreeCell', players: 1, timed: true, color: '#8ee3ff',
    help: [
      "Move every card to the four piles at the top right, from ace to king by suit.",
      "In the columns, build down in alternating colors.",
      "The four spaces at the top left each hold one card. Drag a card, or tap to send it.",
    ],
    art: '<rect x="8" y="22" width="44" height="66" fill="#fff"/><rect x="46" y="10" width="46" height="68" fill="#fff"/><path fill="#111" d="M69 26C56 39 51 44 51 51a9 9 0 0 0 16 5l-4 10h12l-4-10a9 9 0 0 0 16-5c0-7-5-12-18-25z"/>',
  },
  {
    id: 'spider', name: 'Spider', players: 1, timed: true, color: '#c9a7ff',
    help: [
      "Build eight full runs from king down to ace, each in one suit. Full runs leave the table.",
      "Drag or tap to move. Any card can go on one that's one higher, but only runs of one suit move together.",
      "Tap the deck to deal a card to every column. Fill empty columns first.",
    ],
    art: `<path class="l" stroke="#111" d="M34 40L14 26L6 36M32 52H6M34 62L14 78M66 40L86 26L94 36M68 52H94M66 62L86 78"/><circle cx="50" cy="56" r="22" fill="#ff3b57"/><circle cx="50" cy="30" r="12" fill="#111"/>`,
  },
  {
    id: 'yukon', name: 'Yukon', players: 1, timed: true, color: '#9df08b',
    help: [
      "Move every card to the four piles at the top, from ace to king by suit.",
      "Build down in alternating colors. Any face-up card can move, along with everything on it.",
      "Only a king can fill an empty column.",
    ],
    art: `<rect x="8" y="30" width="40" height="58" rx="5" fill="#fff"/><rect x="30" y="20" width="40" height="58" rx="5" fill="#24a8ff"/><rect x="52" y="34" width="40" height="58" rx="5" fill="#fff"/><path fill="#ff3b57" d="M72 52L84 66L72 80L60 66Z"/>`,
  },
  {
    id: 'scorpion', name: 'Scorpion', players: 1, timed: true, color: '#ff9ec4',
    help: [
      "Build all four suits on the table, each from king down to ace.",
      "A card goes on the next one up in the same suit. Any face-up card can move, along with everything on it.",
      "Tap the deck once for three extra cards. Only a king can fill an empty column.",
    ],
    art: `<path class="l" stroke="#111" style="stroke-width:13" d="M30 78C70 90 92 60 76 34C66 18 46 22 48 36"/><path class="l" stroke="#ff3b57" style="stroke-width:7" d="M30 78C70 90 92 60 76 34C66 18 46 22 48 36"/><path fill="#ffe600" d="M40 34L58 34L46 54Z"/><circle cx="24" cy="74" r="14" fill="#ff3b57"/>`,
  },
  {
    id: 'golf-solitaire', name: 'Golf Solitaire', players: 1, timed: true, color: '#9df08b',
    help: [
      "Clear all the cards from the table.",
      "Tap an end card that's one higher or lower than the card at the top. Aces and kings connect.",
      "No moves? Tap the deck for a new card.",
    ],
    art: `<rect x="8" y="22" width="40" height="58" rx="5" fill="#fff"/><rect x="46" y="34" width="40" height="58" rx="5" fill="#fff"/><text x="28" y="63">7</text><text x="66" y="75">8</text>`,
  },
  {
    id: 'aces-up', name: 'Aces Up', players: 1, timed: true, color: '#8ee3ff',
    help: [
      "Get rid of everything except the four aces.",
      "Tap a card to throw it out when a higher card of the same suit is showing. Aces are high.",
      "Cards can move to an empty column. Tap the deck to deal four more.",
    ],
    art: `<rect x="28" y="14" width="44" height="72" rx="5" fill="#fff"/><text x="50" y="64">A</text>`,
  },
  {
    id: 'pyramid', name: 'Pyramid', players: 1, timed: true, color: '#ffb35c',
    help: [
      "Clear the pyramid by removing pairs that add up to 13.",
      "Tap two uncovered cards. Jacks are 11, queens 12, and kings go on their own.",
      "Tap the deck for more cards. It goes around as often as you like.",
    ],
    art: `<rect x="33" y="6" width="34" height="40" rx="5" fill="#fff"/><rect x="14" y="30" width="34" height="40" rx="5" fill="#ffe600"/><rect x="52" y="30" width="34" height="40" rx="5" fill="#fff"/><rect x="-2" y="56" width="34" height="40" rx="5" fill="#fff"/><rect x="33" y="56" width="34" height="40" rx="5" fill="#ff3b57"/><rect x="68" y="56" width="34" height="40" rx="5" fill="#fff"/>`,
  },
  {
    id: 'mahjong-solitaire', name: 'Mahjong Solitaire', players: 1, timed: true, color: '#8ee3ff',
    help: [
      "Clear the board by matching pairs of tiles.",
      "Tap two matching tiles. A tile is free if nothing is on top and its left or right side is open.",
      "Stuck? Hint shows a pair, and Shuffle mixes the tiles that are left.",
    ],
    art: `<rect x="12" y="20" width="34" height="46" rx="5" fill="#fff"/><rect x="54" y="20" width="34" height="46" rx="5" fill="#fff"/><rect x="33" y="42" width="34" height="46" rx="5" fill="#ffe600"/><circle cx="50" cy="65" r="10" fill="#ff3b57"/>`,
  },
  {
    id: 'fifteen-puzzle', name: '15 Puzzle', players: 1, timed: true, color: '#24a8ff',
    help: [
      "Put the numbers in order from 1 to 15, with the gap last.",
      "Tap a tile in line with the gap to slide it. A whole row can move at once.",
      "Solve the top row first, then the left side.",
    ],
    art: `<rect x="6" y="6" width="42" height="42" fill="#ffe600"/><rect x="52" y="6" width="42" height="42" fill="#fff"/><rect x="6" y="52" width="42" height="42" fill="#fff"/><text class="s" x="27" y="38">1</text><text class="s" x="73" y="38">2</text><text class="s" x="27" y="84">3</text>`,
  },
  {
    id: 'picture-grid', name: 'Picture Grid', players: 1, timed: true, color: '#ff9ec4',
    help: [
      "Fill the right squares to reveal a hidden picture.",
      "The numbers tell you how long each group of filled squares is, in order. Tap or drag to fill.",
      "Use Cross out to mark squares you know are empty.",
    ],
    art: `<rect x="8" y="8" width="84" height="84" fill="#fff"/><path fill="#ff3b57" style="stroke-width:3" d="M22 22H43V36H57V22H78V50H64V64H57V78H43V64H36V50H22Z"/>`,
  },
  {
    id: 'peg-solitaire', name: 'Peg Solitaire', players: 1, color: '#ffb35c',
    help: [
      "Remove as many pegs as you can. The best finish is one peg in the middle.",
      "Tap a peg, then a green hole two away. The peg you jump over comes off.",
      "You score 1 for every peg removed.",
    ],
    art: `<circle cx="50" cy="50" r="45" fill="#d99a5b"/><circle cx="50" cy="22" r="9" fill="#ff3b57"/><circle cx="22" cy="50" r="9" fill="#ff3b57"/><circle cx="50" cy="50" r="9" fill="#6e431c"/><circle cx="78" cy="50" r="9" fill="#ff3b57"/><circle cx="50" cy="78" r="9" fill="#ffe600"/>`,
  },
  {
    id: 'word-search', name: 'Word Search', players: 1, timed: true, color: '#8ee3ff',
    help: [
      "Find all the words listed under the grid.",
      "Drag from the first letter to the last.",
      "Words can run across, down or diagonally.",
    ],
    art: `<rect x="6" y="6" width="88" height="88" fill="#fff"/><rect x="10" y="37" width="80" height="28" rx="14" fill="#ffe600"/><text class="s" x="22" y="31">Q</text><text class="s" x="50" y="31">T</text><text class="s" x="78" y="31">B</text><text class="s" x="22" y="61">C</text><text class="s" x="50" y="61">A</text><text class="s" x="78" y="61">T</text><text class="s" x="22" y="91">M</text><text class="s" x="50" y="91">O</text><text class="s" x="78" y="91">E</text>`,
  },
  {
    id: 'eight-queens', name: 'Eight Queens', players: 1, timed: true, color: '#c9a7ff',
    help: [
      "Place eight queens so none of them attack each other.",
      "Tap a square to add a queen, and tap her again to take her away. The gray one stays put.",
      "Queens attack along rows, columns and diagonals. Dots mark squares under attack.",
    ],
    art: `<path fill="#ffe600" d="M8 24L30 46L36 12L50 42L64 12L70 46L92 24L80 74H20Z"/><rect x="18" y="74" width="64" height="16" fill="#ffe600"/>`,
  },
  {
    id: 'knights-tour', name: "Knight's Tour", players: 1, color: '#24a8ff',
    help: [
      "Visit all 36 squares without landing on one twice.",
      "Tap any square to start, then tap a green dot. The knight moves in an L: two squares one way, one the other.",
      "Keep to the edges early, and save the middle.",
    ],
    art: `<path class="l" stroke="#ffe600" d="M16 84V28H50"/><circle cx="16" cy="84" r="9" fill="#fff"/><path fill="#ff3b57" d="M50 92V78C50 62 66 58 66 46L50 54L40 44L54 24L58 12L70 20C90 26 94 48 90 80V92Z"/>`,
  },
  {
    id: 'tower', name: 'Tower', players: 1, timed: true, color: '#8ee3ff',
    help: [
      "Move the whole tower to the post on the right.",
      "Drag a disc to another post, or tap one post and then the other.",
      "A disc can't go on a smaller one. It can be done in 31 moves.",
    ],
    art: `<rect x="45" y="8" width="10" height="78" fill="#8d5a2b"/><rect x="34" y="28" width="32" height="18" fill="#ffe600"/><rect x="24" y="46" width="52" height="18" fill="#ff3b57"/><rect x="12" y="64" width="76" height="18" fill="#9df08b"/><rect x="4" y="82" width="92" height="10" fill="#d99a5b"/>`,
  },
  {
    id: 'maze', name: 'Maze', players: 1, timed: true, color: '#9df08b',
    help: [
      "Get through three mazes as fast as you can. Each one is bigger.",
      "Drag along the path to lead the red ball to the yellow flag.",
      "Your trail rubs out when you turn back.",
    ],
    art: `<rect x="6" y="6" width="88" height="88" fill="#fff"/><path class="l" stroke="#111" d="M28 6V50H50M50 28V72H28M72 94V28M50 28H72"/><circle cx="17" cy="20" r="8" fill="#ff3b57"/><path fill="#ffe600" d="M80 64L94 71L80 78Z"/>`,
  },
  {
    id: 'word-scramble', name: 'Word Scramble', players: 1, color: '#ffb35c',
    help: [
      "Unscramble as many words as you can in two minutes.",
      "Tap the letters in order. Tap one in your answer to take it back.",
      "Stuck? Mix the letters, or skip to the next word.",
    ],
    art: `<rect x="4" y="34" width="36" height="36" fill="#fff" transform="rotate(-12 22 52)"/><rect x="34" y="20" width="36" height="36" fill="#ffe600" transform="rotate(8 52 38)"/><rect x="58" y="50" width="36" height="36" fill="#fff" transform="rotate(-6 76 68)"/><text class="s" x="22" y="62">W</text><text class="s" x="52" y="48">O</text><text class="s" x="76" y="78">R</text>`,
  },
  {
    id: 'secret-code', name: 'Secret Code', players: 1, timed: true, color: '#8ee3ff',
    help: [
      "Work out the hidden saying. Every letter has been swapped for another.",
      "Tap a letter, then type your guess. It fills in everywhere that letter appears.",
      "Start with the short words. The gray letters are given.",
    ],
    art: `<rect x="16" y="44" width="68" height="48" fill="#ffe600"/><path class="l" stroke="#111" d="M30 44V28C30 2 70 2 70 28V44"/><circle cx="50" cy="63" r="7" fill="#111"/><path class="l" stroke="#111" d="M50 63V78"/>`,
  },
  {
    id: 'number-code', name: 'Number Code', players: 1, timed: true, color: '#ff9ec4',
    help: [
      "Find the four secret digits in ten guesses. They're all different.",
      "Tap four digits, then Guess.",
      "A green dot means a digit is in the right place. A white dot means it's in the code but somewhere else.",
    ],
    art: `<rect x="4" y="26" width="44" height="48" fill="#fff"/><rect x="52" y="26" width="44" height="48" fill="#ffe600"/><text class="s" x="26" y="60">4</text><text class="s" x="74" y="60">?</text><circle cx="38" cy="88" r="7" fill="#9df08b"/><circle cx="62" cy="88" r="7" fill="#fff"/>`,
  },
  {
    id: 'magic-square', name: 'Magic Square', players: 1, timed: true, color: '#c9a7ff',
    help: [
      "Fill the grid with 1 to 16 so every row, column and long diagonal adds up to 34.",
      "Tap a square, then a number. Tap a filled square twice to empty it.",
      "The totals turn green when a line is right.",
    ],
    art: `<rect x="6" y="6" width="42" height="42" fill="#fff"/><rect x="52" y="6" width="42" height="42" fill="#ffe600"/><rect x="6" y="52" width="42" height="42" fill="#ffe600"/><rect x="52" y="52" width="42" height="42" fill="#fff"/><text class="s" x="27" y="38">16</text><text class="s" x="73" y="38">3</text><text class="s" x="27" y="84">5</text><text class="s" x="73" y="84">10</text>`,
  },
  {
    id: 'shut-the-box', name: 'Shut the Box', players: 1, color: '#9df08b',
    help: [
      "Shut all nine tiles, or as many as you can.",
      "Tap Roll, then tap tiles that add up to the dice.",
      "If nothing fits, the game ends. You score the total of the tiles you shut.",
    ],
    art: `<rect x="6" y="18" width="26" height="50" fill="#fff"/><rect x="37" y="18" width="26" height="50" fill="#fff"/><rect x="68" y="54" width="26" height="14" fill="#8d5a2b"/><text class="s" x="19" y="54">1</text><text class="s" x="50" y="54">2</text><rect x="2" y="68" width="96" height="20" fill="#d99a5b"/>`,
  },
];

/** How the home screen sorts them: tab (players), heading, games. */
export const shelves = [
  [2, 'Fast fingers', ['air-hockey', 'table-soccer', 'tug-of-war', 'sumo-push', 'reaction-duel', 'tap-sprint', 'rock-paper-scissors']],
  [2, 'Quick thinkers', ['four-in-a-row', 'tic-tac-toe', 'ultimate-tic-tac-toe', 'dots-and-boxes', 'five-in-a-row', 'nim']],
  [2, 'Board games', ['chess', 'checkers', 'reversi', 'backgammon', 'go', 'mancala', 'nine-mens-morris', 'fox-and-geese', 'snakes-and-ladders']],
  [2, 'Take aim', ['pocket-pool', 'mini-golf', 'bowling', 'darts', 'archery', 'shuffleboard', 'penalty-shootout']],
  [2, 'Cards, dice and secrets', ['crazy-eights', 'dominoes', 'pig', 'memory-match', 'sea-battle', 'hangman']],
  [1, 'Solitaire', ['klondike', 'spider', 'freecell', 'pyramid', 'golf-solitaire', 'yukon', 'scorpion', 'aces-up', 'mahjong-solitaire']],
  [1, 'Number puzzles', ['2048', 'sudoku', 'mine-finder', 'fifteen-puzzle', 'magic-square', 'number-code']],
  [1, 'Word puzzles', ['word-search', 'word-scramble', 'secret-code']],
  [1, 'Brain teasers', ['picture-grid', 'peg-solitaire', 'tower', 'eight-queens', 'knights-tour', 'maze']],
  [1, 'Quick play', ['snake', 'shut-the-box']],
];

export const gameFile = (id) => `games/${id}.js`;
