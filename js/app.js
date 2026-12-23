// The shell: home screen, game loop, pause and result screens.
// Games only simulate and draw; see README.md for the contract.
import { games, gameFile } from './games.js';
import { load, save } from './store.js';
import { tone, soundOn, toggleSound } from './sound.js';

const $ = (id) => document.getElementById(id);
const home = $('home'), play = $('play'), stage = $('stage'), overlay = $('overlay'), notice = $('notice');

const isIPhone = /iPhone|iPod/.test(navigator.userAgent);
const installed = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

/* ---------- Home ---------- */
function buildHome() {
  for (const [players, title] of [[2, 'Two players'], [1, 'Single player']]) {
    const section = document.createElement('section');
    section.innerHTML = `<h2>${title}</h2><div class="grid"></div>`;
    for (const game of games.filter((g) => g.players === players)) {
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'tile';
      tile.innerHTML = `<svg viewBox="0 0 320 172" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${game.art}</svg><span>${game.name}</span>`;
      tile.addEventListener('click', () => open(game));
      section.lastElementChild.append(tile);
    }
    $('sections').append(section);
  }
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

async function open(game) {
  if (opening) return;
  opening = true;
  try {
    const module = await import(`../${gameFile(game.id)}`);
    home.hidden = true;
    play.hidden = false;
    play.className = game.players === 2 ? 'versus' : 'solo';
    start(game, module.default);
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

function start(game, create) {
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

  const s = session = { game, create, abort, g, running: false, over: false, frame: 0, last: 0 };
  setScore(0);
  $('best').textContent = load(`best.${game.id}`, 0);

  s.run = create({
    canvas,
    g,
    tone,
    signal: abort.signal,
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
  resume();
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

function setScore(value) {
  $('score').textContent = value;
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

const restart = () => start(session.game, session.create);

function pause() {
  if (!session?.running) return;
  halt();
  const label = () => (soundOn() ? 'Sound: on' : 'Sound: off');
  showOverlay([
    text('h2', 'Paused'),
    button('Resume', resume, true),
    button('Restart', restart),
    button(label(), (el) => { toggleSound(); drawSoundButton(); el.textContent = label(); }),
    button('All games', goHome),
  ]);
}

function finish(result) {
  const s = session;
  halt();
  s.over = true;
  $('pause').hidden = true;

  let parts;
  if (s.game.players === 2) {
    // Each player gets the result the right way up at their own end.
    const side = (player) => {
      const el = document.createElement('div');
      el.className = player === 1 ? 'side far' : 'side';
      el.append(
        text('h2', result.winner === player ? 'You win!' : 'You lose'),
        text('p', `${result.score[player]} to ${result.score[1 - player]}`),
      );
      return el;
    };
    parts = [side(1), button('Rematch', restart, true), button('All games', goHome), side(0)];
  } else {
    const best = load(`best.${s.game.id}`, 0);
    const record = result.score > best;
    if (record) save(`best.${s.game.id}`, result.score);
    $('best').textContent = Math.max(best, result.score);
    parts = [
      text('h2', result.title ?? 'Game over'),
      text('p', record ? `New best: ${result.score}` : `Score ${result.score}. Best ${best}.`),
      button('Play again', restart, true),
      button('All games', goHome),
    ];
  }
  // A beat before the buttons appear, so a mid-game tap can't press one.
  setTimeout(() => session === s && showOverlay(parts), 600);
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
