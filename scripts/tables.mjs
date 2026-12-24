// Prints the results tables from results/*.json
import {readdirSync, readFileSync} from 'node:fs';
import {median} from './analyze.mjs';
const load = (re) => readdirSync('results').filter((f) => re.test(f)).map((f) => JSON.parse(readFileSync('results/' + f)));
const f1 = (n) => n.toFixed(1);
console.log('### Audio joins, all runs pooled (ms)\n');
console.log('| Remotion | Audio | Rate | Runs | Join off by, median | Join off by, worst | Latest join, counted from first clip | Lost at clip start, worst | Silence at join, worst | Pitch kept |');
console.log('|---|---|---|---|---|---|---|---|---|---|');
const order = ['html5', 'html5-nopitch', 'media', 'webaudio'];
const audio = load(/^audio-.*json$/).sort((a, b) => order.indexOf(a.mode) - order.indexOf(b.mode) || a.rate - b.rate || a.remotion.localeCompare(b.remotion));
for (const a of audio) {
  for (const r of a.runs) { const m = median(r.rows.map((q) => q.onset)); r.rows = r.rows.map((q) => ({...q, onset: q.onset - m})); }
  const joins = a.runs.flatMap((r) => r.rows.slice(1));
  const on = joins.map((r) => Math.abs(r.onset));
  const late = a.runs.map((r) => Math.max(...r.rows.slice(1).map((q) => q.onset - r.rows[0].onset)));
  const lost = joins.map((r) => r.lost), gap = joins.map((r) => r.gap);
  console.log(`| ${a.mode === 'webaudio' ? 'none' : a.remotion} | ${a.mode}${a.extra ? " + AAC take + video" : ""} | ${a.rate}x | ${a.runs.length} | ${f1(median(on))} | ${f1(Math.max(...on))} | ${f1(Math.max(...late))} | ${f1(Math.max(0, ...lost))} | ${f1(Math.max(...gap))} | ${a.runs.every((r) => r.pitchPreserved) ? 'yes' : 'no'} |`);
}
console.log('\n### Seeks in a paused Player\n');
console.log('| Remotion | Case | One-frame steps wrong | Jumps wrong | Wrong by |\n|---|---|---|---|---|');
const bad = (x) => x.filter((r) => r.got !== r.want);
// A case can be in two files (a full run and a single-case run). The later file wins.
const cases = new Map();
for (const d of load(/^video-.*json$/)) for (const c of d.cases) cases.set(d.remotion + '|' + c.name, {d, c});
for (const {d, c} of cases.values()) {
  const w = bad([...c.steps, ...c.jumps]);
  console.log(`| ${d.remotion} | ${c.name} | ${bad(c.steps).length}/${c.steps.length} | ${bad(c.jumps).length}/${c.jumps.length} | ${[...new Set(w.map((r) => r.got - r.want))].join(', ') || '-'} |`);
}
