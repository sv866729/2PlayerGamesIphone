// Small synthesised effects, so there are no audio files to download.
import { load, save } from './store.js';

let audio = null;
let on = load('sound', true);

// iOS only starts (or restarts, after a call) audio from inside a touch.
function unlock() {
  if (!on) return;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  audio ??= new Ctx();
  if (audio.state !== 'running') audio.resume().catch(() => {});
}
for (const type of ['touchend', 'click']) addEventListener(type, unlock, { capture: true, passive: true });

/** Play a note that slides from one pitch to another. */
export function tone(from, to = from, seconds = 0.08, volume = 0.2, shape = 'triangle', delay = 0) {
  if (!on || audio?.state !== 'running') return;
  const start = audio.currentTime + delay;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = shape;
  osc.frequency.setValueAtTime(from, start);
  osc.frequency.exponentialRampToValueAtTime(to, start + seconds);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(gain).connect(audio.destination);
  osc.start(start);
  osc.stop(start + seconds);
}

/** The winning jingle. */
export function cheer() {
  [523, 659, 784].forEach((f, i) => tone(f, f, 0.16, 0.2, 'triangle', i * 0.09));
}

export const soundOn = () => on;
export function toggleSound() {
  on = !on;
  save('sound', on);
  unlock();
}
