// Does "currentTime read back is before the frame's start" explain every miss?
import {readFileSync} from 'node:fs';
for (const v of ['531', '551']) {
  const d = JSON.parse(readFileSync(`results/video-${v}.json`));
  console.log(`Remotion ${d.remotion}, Chrome ${d.chrome}`);
  for (const c of d.cases) {
    const all = [...c.steps, ...c.jumps].map((r) => ({...r, us: Math.round(r.currentTime * 1e6) - Math.round((r.want * 1e6) / 30)}));
    const wrong = all.filter((r) => r.got !== r.want);
    const early = all.filter((r) => r.us < 0);
    console.log(`  ${c.name}: wrong ${wrong.length}, early ${early.length}, early and wrong ${early.filter((r) => r.got !== r.want).length}, offset of early ones (µs): ${[...new Set(early.map((r) => r.us))]}`);
  }
}
