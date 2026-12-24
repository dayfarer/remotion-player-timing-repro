// 13 back-to-back clips, each a different trimmed range of one long take.
// All values are in frames at 30 fps.
export const FPS = 30;
export const PREMOUNT = 38;
const durations = [41, 47, 36, 44, 39, 48, 35, 42, 46, 37, 45, 40, 43];
// Source order differs from timeline order, as in a real edit.
const sourceOrder = [4, 0, 9, 2, 12, 6, 1, 10, 3, 8, 11, 5, 7];
const SOURCE_SLOT = 90; // each range sits in its own 3 s slot of the take
let from = 0;
export const clips = durations.map((duration, i) => {
  const clip = {from, duration, trimBefore: sourceOrder[i] * SOURCE_SLOT + 30};
  from += duration;
  return clip;
});
export const TOTAL_FRAMES = from;
export const TAKE_SECONDS = (13 * SOURCE_SLOT) / FPS + 1;
// Inside each range the take holds a rising tone, so the pitch heard at any
// moment says exactly which source position is playing.
export const F0 = 1000;
export const SLOPE = 2000; // Hz per second of source
export const PAD = 0.3; // the tone continues this long outside the range
