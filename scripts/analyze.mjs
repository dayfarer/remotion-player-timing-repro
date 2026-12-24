import {clips, FPS, F0, SLOPE} from '../src/clips.js';
let SR = 48000;
const N = 2048;
const cos = new Float64Array(N / 2), sin = new Float64Array(N / 2);
for (let i = 0; i < N / 2; i++) { cos[i] = Math.cos((2 * Math.PI * i) / N); sin[i] = -Math.sin((2 * Math.PI * i) / N); }
const re = new Float64Array(N), im = new Float64Array(N);
const fft = () => {
  for (let i = 1, j = 0; i < N; i++) {
    let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b;
    if (i < j) { const t = re[i]; re[i] = re[j]; re[j] = t; }
  }
  for (let len = 2; len <= N; len <<= 1) {
    const h = len >> 1, step = N / len;
    for (let i = 0; i < N; i += len) for (let k = 0; k < h; k++) {
      const wr = cos[k * step], wi = sin[k * step], a = i + k, b = a + h;
      const xr = re[b] * wr - im[b] * wi, xi = re[b] * wi + im[b] * wr;
      re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
    }
  }
};
// Strongest tone between lo and hi Hz, in a Hann window of `win` samples centred on t.
const peak = (x, t, win, lo, hi) => {
  re.fill(0); im.fill(0);
  const s = Math.round(t * SR) - win / 2;
  for (let i = 0; i < win; i++) re[i] = (x[s + i] ?? 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / win));
  fft();
  const mag = (k) => Math.hypot(re[k], im[k]);
  let best = -1, bm = 0;
  for (let k = Math.max(1, Math.ceil((lo * N) / SR)); k <= (hi * N) / SR; k++) if (mag(k) > bm) { bm = mag(k); best = k; }
  if (best < 0) return {f: 0, amp: 0};
  const [a, b, c] = [mag(best - 1), bm, mag(best + 1)].map((m) => Math.log(m + 1e-12));
  const d = (a - c) / (2 * (a - 2 * b + c) || 1);
  return {f: ((best + d) * SR) / N, amp: (4 * bm) / win};
};
export const median = (v) => { const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : NaN; };

const analyzeWith = (x, rate, pitch) => {
  const freq = (s) => (F0 + SLOPE * s) * pitch;
  let t0 = 0; // first sound
  while (t0 < x.length / SR && peak(x, t0, 480, freq(-0.05), freq(0.15)).amp < 0.0025) t0 += 0.001;
  const rows = clips.map((c) => {
    const at = t0 + c.from / FPS / rate, dur = c.duration / FPS;
    const errs = []; let slots = 0;
    for (let u = 0.2; u < 0.9; u += 0.004) {
      const t = at + (dur * u) / rate, s = dur * u; slots++;
      const p = peak(x, t, 960, freq(s - 0.25), freq(s + 0.25));
      if (p.amp > 0.0025) errs.push(t - at - (p.f / pitch - F0) / SLOPE / rate);
    }
    let on = NaN, off = NaN;
    for (let t = at - 0.2; t < at + 0.4; t += 0.0005) if (peak(x, t, 480, freq(-0.1), freq(0.3)).amp > 0.0025) { on = t; break; }
    const end = at + dur / rate;
    for (let t = end + 0.3; t > end - 0.3; t -= 0.0005) if (peak(x, t, 480, freq(dur - 0.25), freq(dur + 0.3)).amp > 0.0025) { off = t; break; }
    const e = median(errs);
    return {content: e, spread: median(errs.map((v) => Math.abs(v - e))), heard: errs.length / slots, onset: on - at, on, off};
  });
  return {rows, pitch, quality: median(rows.map((r) => r.heard)) - 10 * median(rows.map((r) => r.spread || 1))};
};
// All results in ms. "onset" (first sound) and "content" (steady position) are each
// relative to the run's own median, so constant delays are removed.
export const analyze = (x, rate, sampleRate) => {
  SR = sampleRate;
  const tries = (rate === 1 ? [1] : [1, rate]).map((p) => analyzeWith(x, rate, p));
  const best = tries.sort((a, b) => b.quality - a.quality)[0];
  const ref = median(best.rows.map((r) => r.content));
  const refOnset = median(best.rows.map((r) => r.onset));
  const rows = best.rows.map((r, i) => ({
    clip: i, content: (r.content - ref) * 1000, onset: (r.onset - refOnset) * 1000,
    lost: (r.onset - r.content) * rate * 1000, gap: i ? (r.on - best.rows[i - 1].off) * 1000 : 0, spread: r.spread * 1000, heard: r.heard,
  }));
  const joins = rows.slice(1).map((r) => Math.abs(r.onset));
  return {pitchPreserved: best.pitch === 1, medianJoin: median(joins), maxJoin: Math.max(...joins), rows};
};
