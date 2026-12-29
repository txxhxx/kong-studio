// 콩 스튜디오 로컬 서버: node server.mjs  →  http://localhost:5173
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { denied } from './server/auth.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
try { process.loadEnvFile(path.join(ROOT, '.env')); } catch { /* .env는 없어도 된다 */ }
const PORT = Number(process.env.PORT) || 5173;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.md': 'text/plain' };

// themes/*.js 목록이 곧 테마 목록 (_list.js는 요청 때마다 만든다)
const listJs = () => {
  const ids = fs.readdirSync(path.join(ROOT, 'themes')).filter((f) => f.endsWith('.js') && !f.startsWith('_')).map((f) => f.slice(0, -3)).sort();
  return `(function () {
  const THEMES = ${JSON.stringify(ids)};
  const base = (document.currentScript && document.currentScript.src.replace(/_list\\.js.*$/, '')) || 'themes/';
  for (const id of THEMES) document.write('<script src="' + base + id + '.js"><\\/script>');
})();`;
};

// 배포판의 api/theme.mjs를 로컬에서도 그대로 부른다
async function api(req, res) {
  const { POST } = await import('./api/theme.mjs');
  const chunks = []; let size = 0;
  for await (const c of req) { if ((size += c.length) > 1e6) { res.writeHead(413); return res.end(); } chunks.push(c); }
  const stop = new AbortController();
  res.on('close', () => stop.abort());
  const r = await POST(new Request('http://localhost/api/theme', { method: 'POST', headers: req.headers, body: Buffer.concat(chunks), signal: stop.signal }));
  res.writeHead(r.status, Object.fromEntries(r.headers));
  Readable.fromWeb(r.body).on('error', () => res.destroy()).pipe(res);
}

http.createServer((req, res) => {
  const send = (code, body, type = 'text/plain') => { res.writeHead(code, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(body); };
  let url;
  try { url = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { return send(400, 'bad request'); }
  if (url.includes('\0')) return send(400, 'bad request');
  // KONG_PASSWORD를 정해 두면 로컬에서도 접속할 때 묻는다. 테마 생성은 비밀번호가 있어야만 열린다.
  const no = process.env.KONG_PASSWORD ? denied(req.headers.authorization) : null;
  if (no) { res.writeHead(no.status, Object.fromEntries(no.headers)); return no.text().then((t) => res.end(t)); }
  if (url === '/api/theme') {
    if (req.method !== 'POST') return send(405, 'POST only');
    return void api(req, res).catch((e) => { console.error(e); res.headersSent ? res.destroy() : send(500, 'server error'); });
  }
  if (url === '/themes/_list.js') return send(200, listJs(), 'text/javascript');
  const rel = url === '/' ? 'index.html' : url.slice(1);
  // 외부에 공개할 수 있으니 이 폴더들 밖(.git 등)과 숨김 파일은 절대 내보내지 않는다 (%2f로 넣은 ../ 포함)
  const within = (dir, p) => { const f = path.join(ROOT, dir, p); return f.startsWith(path.join(ROOT, dir) + path.sep) ? [f] : []; };
  const pub = /^(themes|assets|lottie)\/(.*)$/s.exec(rel);
  const candidates = rel.split(/[\\/]/).some((x) => x.startsWith('.')) ? [] : [...(pub ? within(pub[1], pub[2]) : []), ...within('studio', rel)];
  for (const f of candidates) {
    if (!fs.existsSync(f) || !fs.statSync(f).isFile()) continue;
    res.writeHead(200, { 'Content-Type': (TYPES[path.extname(f)] || 'application/octet-stream') + (path.extname(f) === '.png' ? '' : '; charset=utf-8'), 'Cache-Control': 'no-store' });
    return fs.createReadStream(f).pipe(res);
  }
  send(404, 'not found: ' + url);
}).listen(PORT, '127.0.0.1', () => console.log(`콩 스튜디오: http://localhost:${PORT}`));
