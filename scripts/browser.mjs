import {createReadStream, statSync} from 'node:fs';
import {createServer} from 'node:http';
import {extname, resolve, sep} from 'node:path';
import {chromium} from 'playwright-core';
const types = {'.js': 'text/javascript', '.wav': 'audio/wav', '.mp4': 'video/mp4', '.m4a': 'audio/mp4'};
const root = resolve('.');
// Static server with byte ranges, bound to loopback only.
export const serve = () => new Promise((done) => {
  const server = createServer((req, res) => {
    const {pathname} = new URL(req.url, 'http://localhost');
    const page = pathname.match(/^\/(v\d+)\/(audio|video|latency)$/);
    if (page) {
      res.setHeader('content-type', 'text/html');
      return res.end(`<!doctype html><body><button id="go">go</button><div id="root"></div><script type="module" src="/dist/${page[1]}/${page[2]}.js"></script>`);
    }
    const file = resolve('.' + pathname);
    if (!file.startsWith(root + sep) || !/^\/(dist|media)\//.test(pathname)) { res.statusCode = 404; return res.end(); }
    let size; try { size = statSync(file).size; } catch { res.statusCode = 404; return res.end(); }
    const m = /bytes=(\d+)-(\d*)/.exec(req.headers.range ?? '');
    const start = m ? Number(m[1]) : 0;
    const end = m && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
    res.writeHead(m ? 206 : 200, {'content-type': types[extname(file)] ?? 'application/octet-stream', 'accept-ranges': 'bytes',
      'content-length': end - start + 1, ...(m ? {'content-range': `bytes ${start}-${end}/${size}`} : {})});
    createReadStream(file, {start, end}).on('error', () => res.destroy()).pipe(res);
  });
  server.listen(0, 'localhost', () => done({server, base: `http://localhost:${server.address().port}`}));
});
export const launch = () => chromium.launch({
  channel: 'chrome', headless: true, ignoreDefaultArgs: ['--mute-audio'],
  args: ['--autoplay-policy=no-user-gesture-required', '--auto-accept-this-tab-capture'],
});
