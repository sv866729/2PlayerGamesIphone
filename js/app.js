// The shell: home screen, game loop, pause and result screens.
// Games only simulate and draw; see README.md for the contract.
import { games, shelves, gameFile } from './games.js';
import { load, save } from './store.js';
import { tone, cheer, soundOn, toggleSound } from './sound.js';

const $ = (id) => document.getElementById(id);
const home = $('home'), play = $('play'), stage = $('stage'), overlay = $('overlay'), notice = $('notice');

const isIPhone = /iPhone|iPod/.test(navigator.userAgent);
const installed = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

/* ---------- Home ---------- */
const tabs = [$('tab-2'), $('tab-1')];

function buildHome() {
  for (const [players, title, ids] of shelves) {
    const section = document.createElement('section');
    section.dataset.players = players;
    section.innerHTML = `<h2>${title}</h2><div class="grid"></div>`;
    for (const id of ids) {
      const game = games.find((g) => g.id === id);
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'tile';
      tile.dataset.id = id;
      tile.style.backgroundColor = game.color;
      tile.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true">${game.art}</svg><span>${game.name}</span>`;
      tile.addEventListener('click', () => open(game));
      section.lastElementChild.append(tile);
    }
    $('sections').append(section);
  }
  for (const tab of tabs) {
    tab.addEventListener('click', () => {
      showTab(tab);
      home.scrollTop = 0;
      save('tab', tab.id);
    });
  }
  showTab(tabs.find((tab) => tab.id === load('tab')) ?? tabs[0]);
}

function showTab(chosen) {
  for (const tab of tabs) tab.setAttribute('aria-pressed', tab === chosen);
  for (const section of $('sections').children) section.hidden = `tab-${section.dataset.players}` !== chosen.id;
}

function showNotice() {
  notice.innerHTML = isIPhone
    ? 'Play full screen and offline: tap <b>Share</b>, then <b>Add to Home Screen</b>.'
    : 'Made for iPhone. Open this page in Safari on yours to play.';
  notice.hidden = installed;
}

function drawSoundButton() {
  const button = $('home-sound');
  button.setAttribute('aria-label', soundOn() ? 'Turn sound off' : 'Turn sound on');
  button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18V6L7.5 9.5z"/>${
    soundOn() ? '<path d="M15.5 9.5a4 4 0 0 1 0 5M18.5 7a8 8 0 0 1 0 10"/>' : '<path d="M16 9.5l5 5M21 9.5l-5 5"/>'}</svg>`;
}

/* ---------- Session: one run of one game ---------- */
let session = null;
let opening = false;
let series = null; // wins and who goes first, across rematches

async function open(game) {
  if (opening) return;
  opening = true;
  try {
    const [module] = await Promise.all([
      import(`../${gameFile(game.id)}`),
      // Canvas text needs the font ready; play on in the fallback if it isn't.
      document.fonts.load('20px Bangers').catch(() => {}),
    ]);
    home.hidden = true;
    play.hidden = false;
    play.className = game.players === 1 ? 'solo' : game.turns ? 'versus turns' : 'versus';
    $('score-label').textContent = game.timed ? 'Time' : 'Score';
    series = { wins: [0, 0], first: 0 };
    start(game, module.default, true);
  } catch (error) {
    console.error(error);
    notice.textContent = `${game.name} couldn't load. Check your connection and reopen the app.`;
    notice.hidden = false;
    home.scrollTop = 0;
    goHome();
  } finally {
    opening = false;
  }
}

function start(game, create, explain = false) {
  stop();
  overlay.hidden = true;
  $('pause').hidden = false;

  const canvas = document.createElement('canvas');
  const g = canvas.getContext('2d');
  const abort = new AbortController();
  // Stops Safari's edge swipe, magnifier and scrolling from stealing touches.
  for (const type of ['touchstart', 'touchmove']) {
    canvas.addEventListener(type, (e) => e.cancelable && e.preventDefault(), { passive: false });
  }
  stage.replaceChildren(canvas);

  const s = session = { game, create, abort, g, running: false, over: false, format: game.timed ? clock : String, frame: 0, last: 0 };
  setScore(0);
  const best = load(`best.${game.id}`, null);
  $('best').textContent = best === null ? '-' : s.format(best);

  s.run = create({
    canvas,
    g,
    tone,
    cheer,
    signal: abort.signal,
    first: series.first,
    setScore,
    finish: (result) => session === s && finish(result),
  });

  const fit = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio || 1, 3);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    s.run.resize(w, h);
    s.run.draw(g);
  };
  fit();
  s.observer = new ResizeObserver(fit);
  s.observer.observe(stage);
  if (explain) showHelp('Play', resume);
  else resume();
}

function stop() {
  if (!session) return;
  halt();
  session.observer?.disconnect();
  session.abort.abort();
  session = null;
}

function halt() {
  session.running = false;
  cancelAnimationFrame(session.frame);
}

function resume() {
  const s = session;
  if (!s || s.over || s.running) return;
  overlay.hidden = true;
  $('pause').hidden = false;
  s.running = true;
  s.last = 0;
  const tick = (now) => {
    if (!s.running) return;
    // Cap the step so a stutter slows the game instead of making it jump.
    const dt = s.last ? Math.min((now - s.last) / 1000, 0.05) : 0;
    s.last = now;
    s.run.update(dt);
    s.run.draw(s.g);
    if (s.running) s.frame = requestAnimationFrame(tick);
  };
  s.frame = requestAnimationFrame(tick);
}

const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

function setScore(value) {
  $('score').textContent = session.format(value);
}

/* ---------- Pause and result screens ---------- */
function showOverlay(parts) {
  overlay.replaceChildren(...parts);
  overlay.hidden = false;
  $('pause').hidden = true;
}

function button(label, action, main = false) {
  const el = document.createElement('button');
  el.type = 'button';
  el.textContent = label;
  if (main) el.className = 'main';
  el.addEventListener('click', () => action(el));
  return el;
}

function text(tag, content) {
  const el = document.createElement(tag);
  el.textContent = content;
  return el;
}

/** How to play. In two-player games each player gets a copy facing them. */
function showHelp(label, next) {
  const { game } = session;
  const card = (player) => {
    const el = document.createElement('div');
    el.className = player === 1 ? 'help far' : 'help';
    el.append(text('h3', game.name));
    if (game.players === 2) el.append(text('span', player === 0 ? "You're red" : "You're yellow"));
    const list = document.createElement('ul');
    list.append(...game.help.map((line) => text('li', line)));
    el.append(list);
    return el;
  };
  const go = button(label, next, true);
  showOverlay(game.players === 2 ? [card(1), go, card(0)] : [card(0), go]);
}

const restart = () => start(session.game, session.create);

function pause() {
  if (!session?.running) return;
  halt();
  showPause();
}

function showPause() {
  const label = () => (soundOn() ? 'Sound: on' : 'Sound: off');
  showOverlay([
    text('h2', 'Paused'),
    button('Resume', resume, true),
    button('Restart', restart),
    button('How to play', () => showHelp('Back', showPause)),
    button(label(), (el) => { toggleSound(); drawSoundButton(); el.textContent = label(); }),
    button('All games', goHome),
  ]);
}

function finish(result) {
  const s = session;
  halt();
  s.over = true;
  $('pause').hidden = true;
  // The loop has stopped; draw once more so the final move is on screen.
  queueMicrotask(() => session === s && s.run.draw(s.g));

  let parts;
  if (s.game.players === 2) {
    const { winner } = result; // null for a draw
    if (winner !== null) series.wins[winner]++;
    series.first = 1 - series.first;
    const [tally, label] = result.score ? [result.score, ''] : [series.wins, 'Games: '];
    // Each player gets the result the right way up at their own end.
    const side = (player) => {
      const el = document.createElement('div');
      el.className = player === 1 ? 'side far' : 'side';
      el.append(
        text('h2', winner === null ? 'Draw!' : winner === player ? 'You win!' : 'You lose'),
        text('p', `${label}${tally[player]} to ${tally[1 - player]}`),
      );
      return el;
    };
    parts = [side(1), button('Rematch', restart, true), button('All games', goHome), side(0)];
  } else {
    const { format } = s;
    const best = load(`best.${s.game.id}`, null);
    const counts = result.won !== false; // a failed timed run sets no best
    const record = counts && (best === null || (s.game.timed ? result.score < best : result.score > best));
    if (record) {
      save(`best.${s.game.id}`, result.score);
      $('best').textContent = format(result.score);
    }
    const scored = s.game.timed ? `Time ${format(result.score)}.` : `Score ${format(result.score)}.`;
    const line = record ? `New best: ${format(result.score)}`
      : [counts && scored, best !== null && `Best ${format(best)}.`].filter(Boolean).join(' ') || 'Try again!';
    parts = [
      text('h2', result.title ?? 'Game over'),
      text('p', line),
      button('Play again', restart, true),
      button('All games', goHome),
    ];
  }
  // A beat before the buttons appear, so a mid-game tap can't press one.
  // Turn-based games ask for longer, to show the winning move.
  setTimeout(() => session === s && showOverlay(parts), result.hold ?? 600);
}

function goHome() {
  stop();
  stage.replaceChildren();
  play.hidden = true;
  overlay.hidden = true;
  home.hidden = false;
}

/* ---------- Page events ---------- */
$('pause').addEventListener('click', pause);
$('home-sound').addEventListener('click', () => { toggleSound(); drawSoundButton(); });
document.addEventListener('visibilitychange', () => document.hidden && pause());
addEventListener('pagehide', pause);
matchMedia('(orientation: landscape) and (pointer: coarse) and (max-height: 500px)')
  .addEventListener('change', (e) => e.matches && pause());
// Safari ignores user-scalable=no; this is what actually blocks pinch zoom.
document.addEventListener('gesturestart', (e) => e.preventDefault());

buildHome();
drawSoundButton();
showNotice();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js')
    .then(() => navigator.serviceWorker.ready)
    // Save every game now, so all of them work offline, not just those played.
    .then(() => caches.open('2pgames'))
    .then((cache) => cache.addAll(games.map((game) => gameFile(game.id))))
    .catch((error) => console.warn('Offline play unavailable:', error));
}
