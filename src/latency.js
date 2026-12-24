// Plain <audio>, no Remotion: how long after play() does currentTime start to
// move, and how far behind the wall clock does the element stay?
const src = new URL('/media/take.wav', location.href).href;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
window.runLatency = async (rate, preservesPitch, times) => {
  const out = [];
  for (let i = 0; i < times; i++) {
    const a = new Audio(src);
    a.playbackRate = rate; a.preservesPitch = preservesPitch; a.preload = 'auto';
    await new Promise((r) => a.addEventListener('canplaythrough', r, {once: true}));
    a.currentTime = 1 + i * 3;
    await new Promise((r) => a.addEventListener('seeked', r, {once: true}));
    await sleep(150);
    const from = a.currentTime, t0 = performance.now();
    a.play();
    const lags = [];
    while (performance.now() - t0 < 900) {
      await new Promise(requestAnimationFrame);
      const el = performance.now() - t0;
      if (el > 500) lags.push(el - ((a.currentTime - from) / rate) * 1000);
    }
    a.pause(); a.removeAttribute('src'); a.load();
    lags.sort((x, y) => x - y);
    out.push(lags[lags.length >> 1]);
  }
  return out;
};
