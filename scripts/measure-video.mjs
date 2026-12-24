// node scripts/measure-video.mjs <531|551>
import {mkdirSync, writeFileSync} from 'node:fs';
import {launch, serve} from './browser.mjs';
const v = process.argv[2];
mkdirSync('results', {recursive: true});
const steps = Array.from({length: 36}, (_, i) => 40 + i); // one-frame steps
let seed = 7; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const jumps = [123, 246, ...Array.from({length: 22}, () => Math.floor(rnd() * 380))]; // seeks
const only = process.argv[3]; // optional: run only cases whose query contains this
const cases = [
  ['Html5Video, 1 s keyframes', 'file=gop30'],
  ['Html5Video, 1 s keyframes, trimBefore=45', 'file=gop30&trim=45'],
  ['Html5Video, 1 s keyframes, trimBefore=45.5', 'file=gop30&trim=45.5'],
  ['Html5Video, all keyframes', 'file=intra'],
  ['@remotion/media Video, 1 s keyframes', 'file=gop30&tag=media'],
  ['plain <video>, t = n/30', 'file=gop30&raw=exact'],
  ['plain <video>, t = n/30 rounded up to 1 µs', 'file=gop30&raw=ceil'],
  ['plain <video>, t = (n+0.5)/30', 'file=gop30&raw=mid'],
].filter(([, q]) => !only || q.includes(only));
const {server, base} = await serve();
const browser = await launch();
const out = [];
try {
  for (const [name, query] of cases) {
    const page = await browser.newPage();
    page.on('pageerror', (e) => console.error('pageerror', e.message));
    await page.goto(`${base}/v${v}/video?${query}`);
    await page.waitForFunction(() => window.run && document.querySelector('video, #root canvas'));
    const res = await page.evaluate((f) => window.run(f), [...steps, ...jumps]);
    if (query === 'file=gop30') {
      await page.evaluate(() => window.run([47]));
      await page.locator('video').screenshot({path: `results/video-${v}-frame47.png`});
    }
    await page.close();
    const wrong = (a) => a.filter((r) => r.got !== r.want);
    const [s, j] = [res.slice(0, 36), res.slice(36)];
    out.push({name, steps: s, jumps: j});
    console.log(`${v} | ${name} | steps wrong ${wrong(s).length}/36 | jumps wrong ${wrong(j).length}/24 | diffs ${[...new Set(wrong(res).map((r) => r.got - r.want))]} | wrong: ${wrong(res).map((r) => r.want)}`);
  }
  writeFileSync(`results/video-${v}${only ? "-" + only : ""}.json`, JSON.stringify({remotion: `4.0.${v}`, chrome: browser.version(), cases: out}, null, 1));
} finally { await browser.close(); server.close(); }
