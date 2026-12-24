import {Audio as MediaAudio} from '@remotion/media';
import {Player} from '@remotion/player';
import React, {useRef, useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {AbsoluteFill, Html5Audio, Html5Video, Sequence} from 'remotion';
import {clips, FPS, PREMOUNT, TOTAL_FRAMES} from './clips.js';

const params = new URLSearchParams(location.search);
const mode = params.get('mode') ?? 'html5'; // html5 | html5-nopitch | media | webaudio
const rate = Number(params.get('rate') ?? 1);
const src = new URL('/media/' + (params.get('take') ?? 'take.wav'), location.href).href;
const withVideo = params.get('video') === '1'; // also show a muted Html5Video in each Sequence
const videoSrc = new URL('/media/gop30.mp4', location.href).href;

const Comp = () => (
  <AbsoluteFill>
    {clips.map((c, i) => (
      <Sequence key={i} from={c.from} durationInFrames={c.duration} premountFor={PREMOUNT} postmountFor={PREMOUNT}>
        {withVideo ? <Html5Video src={videoSrc} muted trimBefore={(c.trimBefore * 7) % 500} /> : null}
        {mode === 'media' ? (
          <MediaAudio src={src} trimBefore={c.trimBefore} trimAfter={c.trimBefore + c.duration} />
        ) : (
          <Html5Audio src={src} trimBefore={c.trimBefore} trimAfter={c.trimBefore + c.duration} preservePitch={mode !== 'html5-nopitch'} />
        )}
      </Sequence>
    ))}
  </AbsoluteFill>
);

// Control: the same ranges scheduled up front on the Web Audio clock (1x only).
const prepareWebAudio = async () => {
  const ctx = new AudioContext({sampleRate: 48000});
  const buffer = await ctx.decodeAudioData(await (await fetch(src)).arrayBuffer());
  return () => {
    const t0 = ctx.currentTime + 0.2;
    for (const c of clips) {
      const node = ctx.createBufferSource();
      node.buffer = buffer;
      node.connect(ctx.destination);
      node.start(t0 + c.from / FPS, c.trimBefore / FPS, c.duration / FPS);
    }
  };
};

const App = () => {
  const ref = useRef(null);
  useEffect(() => { window.player = ref.current; }, []);
  return (
    <Player ref={ref} component={Comp} durationInFrames={TOTAL_FRAMES} fps={FPS} compositionWidth={640} compositionHeight={360}
      playbackRate={rate} controls style={{width: 640}} />
  );
};
if (mode !== 'webaudio') createRoot(document.getElementById('root')).render(<App />);

// Records what the tab really outputs (tab capture), as raw float samples.
// Every block carries a capture timestamp, so lost blocks show up as gaps
// instead of silently shifting everything after them.
document.getElementById('go').onclick = async () => {
  const stream = await navigator.mediaDevices.getDisplayMedia({
    video: true, preferCurrentTab: true,
    audio: {echoCancellation: false, noiseSuppression: false, autoGainControl: false},
  });
  const {readable} = new MediaStreamTrackProcessor({track: stream.getAudioTracks()[0]});
  window.blocks = [];
  (async () => {
    const reader = readable.getReader();
    for (;;) {
      const {value, done} = await reader.read();
      if (done) return;
      const data = new Float32Array(value.numberOfFrames);
      value.copyTo(data, {planeIndex: 0, format: 'f32-planar'});
      window.blocks.push({t: value.timestamp / 1e6, sr: value.sampleRate, data});
      value.close();
    }
  })();
  const startWebAudio = mode === 'webaudio' ? await prepareWebAudio() : null;
  await new Promise((r) => setTimeout(r, 2000)); // let premounted tags load
  if (startWebAudio) startWebAudio(); else window.player.play();
  window.started = true;
};
window.collect = () => {
  const {blocks} = window, sr = blocks[0].sr, t0 = blocks[0].t;
  const last = blocks[blocks.length - 1];
  const all = new Float32Array(Math.ceil((last.t - t0) * sr) + last.data.length + sr);
  let pos = 0, jumps = [];
  for (const b of blocks) {
    const want = Math.round((b.t - t0) * sr);
    if (Math.abs(want - pos) > 0.002 * sr) { jumps.push([pos / sr, ((want - pos) / sr) * 1000]); pos = Math.max(0, want); }
    all.set(b.data, pos); pos += b.data.length;
  }
  const bytes = new Uint8Array(all.buffer, 0, pos * 4);
  let s = ''; for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return {sr, jumps, pcm: btoa(s)};
};
