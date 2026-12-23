# 2 Player Games

Classic games for two people sharing one iPhone, plus a few to play alone. It is a static web app: no build step, no dependencies, no server. GitHub Pages serves the files as they are.

## Play

Open the site in Safari on an iPhone, tap **Share**, then **Add to Home Screen**. It then runs full screen and works offline.

| Game | Players | How it works |
| --- | --- | --- |
| Air Hockey | 2 | One player at each end of the phone, one finger each. First to 7. |
| Snake | 1 | Swipe anywhere to turn. Best score is saved on the phone. |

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
js/sound.js, store.js   sound effects, saved data
games/<id>.js           one file per game
```

## Add a game

1. Add an entry to `js/games.js`. The home screen and offline storage use this list.
2. Create `games/<id>.js`, which exports one function:

```js
export default function create({ canvas, tone, signal, setScore, finish }) {
  // Listen for touches on `canvas`; pass { signal } so listeners are removed on exit.
  return {
    resize(width, height) {}, // called before the first update and whenever the size changes
    update(seconds) {},       // advance the game; not called while paused
    draw(g) {},               // 2D context, in the same units as resize()
  };
}
```

- `tone(from, to, seconds, volume)` plays a sound.
- `setScore(n)` updates the score bar (single player).
- `finish({ score, title })` ends a single-player game; higher scores are better.
- `finish({ winner, score: [a, b] })` ends a two-player game. Player 0 is at the bottom of the phone, player 1 at the top.

Pause, restart, results, best scores and sound on/off come from the shell.

## Run locally

```bash
python3 -m http.server 8000
```
