// Counts the seconds of a timed solo game and shows them in the score bar.
export function stopwatch(setScore) {
  let time = 0, shown = 0;
  return {
    tick(dt) {
      time += dt;
      if (Math.floor(time) !== shown) setScore(shown = Math.floor(time));
    },
    get seconds() { return Math.max(1, shown); },
  };
}
