// node scripts/measure-audio.mjs <531|551> <mode> <rate> [runs] [extra query, e.g. 'take=take.m4a&video=1']
import {mkdirSync, writeFileSync} from 'node:fs';
import {TOTAL_FRAMES, FPS} from '../src/clips.js';
import {analyze} from './analyze.mjs';
import {launch, serve} from './browser.mjs';
const [v, mode, rateArg, runsArg = '1', extra = ''] = process.argv.slice(2);
const rate = Number(rateArg);
mkdirSync('results', {recursive: true});
const {server, base} = await serve();
const browser = await launch();
const runs = [];
const tag = `${v}-${mode}${extra ? "-" + extra.replace(/[^a-z0-9]+/g, "_") : ""}-${rate}`;
try {
  for (let i = 0; i < Number(runsArg); i++) {
    const page = await browser.newPage();
    page.on('pageerror', (e) => console.error('pageerror', e.message));
    await page.goto(`${base}/v${v}/audio?mode=${mode}&rate=${rate}&${extra}`);
    await page.waitForFunction((m) => m === 'webaudio' || window.player, mode);
    await page.click('#go');
    await page.waitForFunction(() => window.started, null, {timeout: 15000});
    await page.waitForTimeout((TOTAL_FRAMES / FPS / rate) * 1000 + 900);
    const rec = await page.evaluate(() => window.collect());
    const buf = Buffer.from(rec.pcm, 'base64');
    await page.close();
    const x = new Float32Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
    mkdirSync('recordings', {recursive: true});
    writeFileSync(`recordings/${tag}-${i + 1}-${rec.sr}.f32`, buf);
    const r = {...analyze(x, rate, rec.sr), captureJumps: rec.jumps};
    if (Number.isNaN(r.medianJoin)) throw new Error('no sound recorded');
    runs.push(r);
    console.log(`${v} ${mode} ${extra} ${rate}x run ${i + 1}: join error median ${r.medianJoin.toFixed(1)} max ${r.maxJoin.toFixed(1)} ms, pitch kept: ${r.pitchPreserved}, capture jumps: ${JSON.stringify(rec.jumps.map((j) => j.map((q) => Number(q.toFixed(1)))))}`);
    console.log('  onset  ' + r.rows.map((q) => q.onset.toFixed(1)).join(' '));
    console.log('  content' + r.rows.map((q) => q.content.toFixed(1)).join(' '));
    console.log('  lost   ' + r.rows.map((q) => q.lost.toFixed(1)).join(' '));
    console.log('  gap    ' + r.rows.map((q) => q.gap.toFixed(1)).join(' '));
    console.log('  heard  ' + r.rows.map((q) => q.heard.toFixed(2)).join(' '));
  }
  writeFileSync(`results/audio-${tag}.json`, JSON.stringify({remotion: `4.0.${v}`, chrome: browser.version(), mode, extra, rate, runs}, null, 1));
} finally { await browser.close(); server.close(); }
