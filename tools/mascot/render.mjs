// 마스코트를 3D로 렌더한다: node tools/mascot/render.mjs lightning <저장할 png> [크기=1280] [샘플=1500] [덧붙일 주소 값, 예: part=keys]
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
const [id, out, n = 1280, spp = 1500, extra = ''] = process.argv.slice(2);
if (!id || !out) { console.error('사용법: node tools/mascot/render.mjs <id> <저장할 png> [크기] [샘플]'); process.exit(1); }
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kong-render-'));
let chrome;
const end = (code) => { chrome.once('exit', () => { fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); process.exit(code); }); chrome.kill(); };
const srv = http.createServer(async (q, r) => {
  if (q.method === 'GET') { r.setHeader('Content-Type', 'text/html; charset=utf-8'); return r.end(q.url.startsWith('/?') ? fs.readFileSync(new URL(`./${id}.html`, import.meta.url)) : ''); }
  const c = []; for await (const x of q) c.push(x); r.end();
  if (q.url === '/fail') { console.error(Buffer.concat(c).toString()); return end(1); }
  fs.writeFileSync(out, Buffer.concat(c)); console.log('저장:', out); end(0);
}).listen(0, '127.0.0.1', () => {
  chrome = spawn(CHROME, ['--headless=new', '--use-angle=metal', '--no-first-run', `--user-data-dir=${tmp}`, `http://127.0.0.1:${srv.address().port}/?n=${n}&spp=${spp}&${extra}`], { stdio: 'ignore' });
});
