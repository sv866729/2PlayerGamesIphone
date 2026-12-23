# 2 Player Games

Classic games for two people sharing one iPhone, plus a few to play alone. It is a static web app: no build step, no dependencies, no server. GitHub Pages serves the files as they are.

## Play

Open the site in Safari on an iPhone, tap **Share**, then **Add to Home Screen**. It then runs full screen and works offline.

| Game | Players | How it works |
| --- | --- | --- |
| Air Hockey | 2 | One player at each end of the phone, one finger each. First to 7. |
| Four in a Row | 2 | Slide to pick a column, let go to drop. |
| Tic-Tac-Toe | 2 | First to win 3 rounds. |
| Dots and Boxes | 2 | Tap to draw a line. Close a box to claim it and go again. |
| Checkers | 2 | Tap a piece, then a square. Jumps are compulsory. |
| Reversi | 2 | Trap the other colour between yours to flip it. |
| Tug of War | 2 | Tap your half as fast as you can. First to win 2 rounds. |
| Memory Match | 2 | Find pairs. A match earns another go. |
| Chess | 2 | All the rules, including castling, en passant and promotion. |
| Table Soccer | 2 | Slide to move all your players at once. First to 5. |
| Mini Golf | 2 | Pull back and let go to putt. Fewest strokes over 6 holes. |
| Ultimate Tic-Tac-Toe | 2 | Nine boards in one. Your square picks their next board. |
| Five in a Row | 2 | Slide to aim, let go to place. Also known as Gomoku. |
| Mancala | 2 | Sow stones around the board. End in your store to go again. |
| Nine Men's Morris | 2 | Make lines of three to take pieces. |
| Backgammon | 2 | Race your pieces home. The dice roll themselves. |
| Sea Battle | 2 | Hide your ships, then hunt theirs. |
| Hangman | 2 | Share a hidden word and take turns guessing. |
| Dominoes | 2 | Match the ends of the line. Hands stay secret. |
| Reaction Duel | 2 | Wait for green, then tap first. First to 5. |
| Sumo Push | 2 | Shove them out of a shrinking ring. First to 3. |
| Penalty Shootout | 2 | Flick to shoot, slide to save. Five kicks each. |
| Tap Sprint | 2 | Tap left, right, left, right to run. |
| Pocket Pool | 2 | Pot your color, then the black. |
| Bowling | 2 | Five frames each, with strikes and spares. |
| Darts | 2 | Count down from 201 to exactly zero. |
| Archery | 2 | A moving target and a changing wind. Six arrows each. |
| Go | 2 | Surround the most space on a 9x9 board. |
| Fox and Geese | 2 | One hungry fox against thirteen geese. |
| Crazy Eights | 2 | Match cards to empty your hand first. |
| Pig | 2 | Roll for points, but a 1 loses them. |
| Shuffleboard | 2 | Slide pucks onto the scoring bands. |
| Nim | 2 | Take matches. Whoever takes the last one wins. |
| Snakes and Ladders | 2 | Climb the ladders and dodge the snakes. |
| Rock Paper Scissors | 2 | Tap together on "Shoot!" First to 3. |
| Snake | 1 | Swipe anywhere to turn. |
| 2048 | 1 | Swipe to slide and merge tiles. |
| Mine Finder | 1 | Clear the board without digging up a mine. Hold a square to flag it. |
| Klondike | 1 | Classic solitaire, one card at a time. Drag cards or tap to send them. |
| Sudoku | 1 | A new puzzle every time, with notes and undo. |
| FreeCell | 1 | Solitaire with every card face up. |
| Spider | 1 | Solitaire with two packs and two suits. |
| Yukon | 1 | Solitaire with no deck. Move any face-up card. |
| Scorpion | 1 | Build four whole suits on the table. |
| Golf Solitaire | 1 | Clear the table one card up or down at a time. |
| Aces Up | 1 | Throw out cards until only the aces are left. |
| Pyramid | 1 | Pair up cards that make 13. |
| Mahjong Solitaire | 1 | Match pairs of free tiles. |
| 15 Puzzle | 1 | Slide the numbers into order. |
| Picture Grid | 1 | Use the number clues to reveal a picture. |
| Peg Solitaire | 1 | Jump pegs until one is left. |
| Word Search | 1 | Find the hidden words. |
| Eight Queens | 1 | Place eight queens that never meet. |
| Knight's Tour | 1 | Visit every square with a knight. |
| Tower | 1 | Move the stack, one disc at a time. The Tower of Hanoi. |
| Maze | 1 | Find the way through three mazes. |
| Word Scramble | 1 | Unscramble words against the clock. |
| Secret Code | 1 | Crack the code to read a famous saying. |
| Number Code | 1 | Find the four digits. Also known as Bulls and Cows. |
| Magic Square | 1 | Make every line add up to 34. |
| Shut the Box | 1 | Roll, then flip tiles that match the total. |

Best scores and times are saved on the phone.

## Publish

In the repository, go to **Settings > Pages**, choose **Deploy from a branch**, then `main` and `/ (root)`. Every push to `main` updates the site; phones pick it up the next time the app opens with a connection.

## Layout

```
index.html              page and iPhone home screen settings
manifest.webmanifest    app name and icons
sw.js                   offline support
css/app.css             all styling
js/app.js               shell: home screen, game loop, pause, results
js/games.js             the list of games
js/comic.js             the comic-book drawing kit for canvas games
js/cards.js             playing cards for the solitaire games
js/solitaire.js         the card table: dragging, undo, clock and win
js/discs.js             sliding, colliding discs
js/dice.js              rolling and drawing dice
js/clock.js             the clock for timed solo games
js/words.js             words for the word games
js/touch.js             two-finger, tap and swipe input
js/sound.js, store.js   sound effects, saved data
fonts/                  Bangers lettering (SIL Open Font License)
games/<id>.js           one file per game
```

## Add a game

1. Add an entry to `js/games.js`. Offline storage uses this list. Then add its id to `shelves` in the same file to put it on the home screen.
2. Create `games/<id>.js`, which exports one function:

```js
export default function create({ canvas, tone, cheer, signal, first, setScore, finish }) {
  // Listen for touches on `canvas`; pass { signal } so listeners are removed on exit.
  return {
    resize(width, height) {}, // called before the first update and whenever the size changes
    update(seconds) {},       // advance the game; not called while paused
    draw(g) {},               // 2D context, in the same units as resize()
  };
}
```

- `tone(from, to, seconds, volume)` plays a sound, and `cheer()` the winning jingle.
- `setScore(n)` updates the score bar (single player).
- `finish({ score, title })` ends a single-player game; higher scores are better.
- `finish({ winner, score: [a, b] })` ends a two-player game. Player 0 (red) is at the bottom of the phone, player 1 (yellow) at the top. Use `winner: null` for a draw. Without `score`, the result shows games won.
- `first` is the player who starts; it alternates on each rematch.
- `hold` in `finish` is how many milliseconds to show the final board before the result screen.
- In `js/games.js`, `turns: true` moves the pause button off the board, and `timed: true` makes the score a time where lower is better. Pass `won: false` to `finish` for a failed timed run.
- Draw with `js/comic.js` and read touches with `js/touch.js` so every game looks and feels the same. Give each game its own name and artwork.

The help page shown before each game comes from `help` in `js/games.js`: the goal, the controls and one tip.

Pause, restart, results, best scores and sound on/off come from the shell.

## Run locally

```bash
python3 -m http.server 8000
```
