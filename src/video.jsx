import {Video as MediaVideo} from '@remotion/media';
import {Player} from '@remotion/player';
import React, {useRef, useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {AbsoluteFill, Html5Video} from 'remotion';

const params = new URLSearchParams(location.search);
const file = params.get('file') ?? 'gop30';
const trim = Number(params.get('trim') ?? 0); // trimBefore, in frames
const raw = params.get('raw'); // null | exact | ceil | mid : plain <video>, no Remotion
const media = params.get('tag') === 'media'; // use @remotion/media instead
const src = new URL(`/media/${file}.mp4`, location.href).href;
const FPS = 30;

const Comp = () => (
  <AbsoluteFill>
    {media ? <MediaVideo src={src} muted trimBefore={trim || undefined} /> : <Html5Video src={src} muted trimBefore={trim || undefined} />}
  </AbsoluteFill>
);
const App = () => {
  const ref = useRef(null);
  useEffect(() => { window.player = ref.current; }, []);
  if (raw) return <video src={src} muted preload="auto" />;
  return <Player ref={ref} component={Comp} durationInFrames={400} fps={FPS} compositionWidth={640} compositionHeight={360} controls style={{width: 640}} />;
};
createRoot(document.getElementById('root')).render(<App />);

const canvas = document.createElement('canvas'); canvas.width = 640; canvas.height = 360;
const g = canvas.getContext('2d', {willReadFrequently: true});
const readFrame = (video) => {
  g.drawImage(video, 0, 0, 640, 360);
  let n = 0;
  for (let b = 0; b < 12; b++) if (g.getImageData(40 + b * 44 + 22, 50, 1, 1).data[0] > 125) n |= 1 << b;
  return n;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rawTime = {
  exact: (n) => n / FPS,
  ceil: (n) => Math.ceil((n / FPS) * 1e6 - 1e-3) / 1e6,
  mid: (n) => (n + 0.5) / FPS,
};
// Seeks to each composition frame and returns the picture that is on screen.
window.run = async (frames) => {
  let video;
  while (!(video = document.querySelector(media ? '#root canvas' : 'video')) || video.readyState < 3) await sleep(50);
  if (media) await sleep(1000);
  const out = [];
  for (const n of frames) {
    if (raw) video.currentTime = rawTime[raw](n); else window.player.seekTo(n);
    await sleep(40);
    while (video.seeking) await sleep(5);
    await sleep(60);
    out.push({want: n + Math.floor(trim), got: readFrame(video), currentTime: video.currentTime});
  }
  return out;
};
