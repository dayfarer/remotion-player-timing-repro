// node scripts/measure-latency.mjs : start delay of a plain <audio> element
import {mkdirSync, writeFileSync} from 'node:fs';
import {median} from './analyze.mjs';
import {launch, serve} from './browser.mjs';
mkdirSync('results', {recursive: true});
const {server, base} = await serve();
const browser = await launch();
const out = [];
try {
  for (const [rate, pitch] of [[1, true], [1.25, true], [1.25, false]]) {
    const page = await browser.newPage();
    await page.goto(`${base}/v551/latency`);
    await page.waitForFunction(() => window.runLatency);
    const lag = await page.evaluate(([r, p]) => window.runLatency(r, p, 12), [rate, pitch]);
    await page.close();
    out.push({rate, preservesPitch: pitch, lag});
    console.log(`plain <audio> ${rate}x preservesPitch=${pitch}: behind by median ${median(lag).toFixed(1)} ms, range ${Math.min(...lag).toFixed(1)} to ${Math.max(...lag).toFixed(1)}`);
  }
  writeFileSync('results/latency.json', JSON.stringify({chrome: browser.version(), out}, null, 1));
} finally { await browser.close(); server.close(); }
