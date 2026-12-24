import {build} from 'esbuild';
import {resolve} from 'node:path';
await Promise.all(['531', '551'].map((v) => build({
  entryPoints: ['src/audio.jsx', 'src/video.jsx', 'src/latency.js'], outdir: `dist/v${v}`, bundle: true, format: 'esm', jsx: 'automatic',
  define: {'process.env.NODE_ENV': '"production"'}, nodePaths: [resolve(`v${v}/node_modules`)], logLevel: 'warning',
})));
console.log('built');
