import {execFileSync, spawn} from 'node:child_process';
import {mkdirSync, writeFileSync} from 'node:fs';
import {clips, FPS, TAKE_SECONDS, F0, SLOPE, PAD} from '../src/clips.js';
mkdirSync('media', {recursive: true});

// --- take.wav: 48 kHz mono. Quiet on purpose (about -46 dBFS).
const sr = 48000;
const n = Math.round(TAKE_SECONDS * sr);
const wav = Buffer.alloc(44 + n * 2);
wav.write('RIFF', 0); wav.writeUInt32LE(36 + n * 2, 4); wav.write('WAVEfmt ', 8);
wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
wav.writeUInt32LE(sr, 24); wav.writeUInt32LE(sr * 2, 28); wav.writeUInt16LE(2, 32);
wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(n * 2, 40);
for (const c of clips) {
  const start = c.trimBefore / FPS;
  const a = Math.round((start - PAD) * sr);
  const b = Math.round((start + c.duration / FPS + PAD) * sr);
  for (let i = a; i < b; i++) {
    const t = i / sr - start;
    const v = 0.005 * Math.sin(2 * Math.PI * (F0 * t + (SLOPE / 2) * t * t));
    wav.writeInt16LE(Math.round(v * 32767), 44 + i * 2);
  }
}
writeFileSync('media/take.wav', wav);
// Optional compressed copy (Apple's encoder: ffmpeg's own AAC encoder can hang
// on a tone this quiet). Only needed for the take=take.m4a variant.
try {
  execFileSync('ffmpeg', ['-nostdin', '-y', '-loglevel', 'error', '-i', 'media/take.wav', '-c:a', 'aac_at', '-b:a', '192k', '-movflags', '+faststart', 'media/take.m4a'], {timeout: 20000});
} catch { console.warn('skipped take.m4a (needs macOS aac_at)'); }

// --- video: 30 fps H.264, frame number as a 12-bit barcode plus digits.
const W = 640, H = 360, FRAMES = 600;
const font = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001001001', '111101111101111', '111101111001111'];
const rect = (buf, x, y, w, h, v) => {
  for (let j = y; j < y + h; j++) buf.fill(v, j * W + x, j * W + x + w);
};
const drawFrame = (f) => {
  const buf = Buffer.alloc(W * H, 90);
  for (let b = 0; b < 12; b++) rect(buf, 40 + b * 44, 20, 44, 60, (f >> b) & 1 ? 235 : 16);
  String(f).padStart(4, '0').split('').forEach((d, i) => {
    [...font[Number(d)]].forEach((on, p) => {
      if (on === '1') rect(buf, 120 + i * 104 + (p % 3) * 26, 130 + Math.floor(p / 3) * 26, 26, 26, 235);
    });
  });
  rect(buf, (f * 7) % (W - 40), 310, 40, 30, 200);
  return buf;
};
const encode = async (file, gop) => {
  const p = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'gray', '-s', `${W}x${H}`, '-r', '30', '-i', '-',
    '-c:v', 'libx264', '-threads', '2', '-pix_fmt', 'yuv420p', '-g', String(gop), '-keyint_min', String(gop), '-sc_threshold', '0', '-crf', '18', '-movflags', '+faststart', file],
    {stdio: ['pipe', 'inherit', 'inherit']});
  for (let f = 0; f < FRAMES; f++) {
    if (!p.stdin.write(drawFrame(f))) await new Promise((r) => p.stdin.once('drain', r));
  }
  p.stdin.end();
  const code = await new Promise((r) => p.on('close', r));
  if (code !== 0) throw new Error('ffmpeg failed for ' + file);
};
await encode('media/gop30.mp4', 30); // keyframe every 1 s
await encode('media/intra.mp4', 1); // every frame a keyframe
console.log('media ready');
