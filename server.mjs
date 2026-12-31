// 콩 스튜디오 로컬 서버: node server.mjs  →  http://localhost:5173
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { PREVIEW_CSP } from './server/headers.mjs';
import { listJs, TEMPLATE_DIR, TEMPLATES } from './server/themes.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
try { process.loadEnvFile(path.join(ROOT, '.env')); } catch { /* .env는 없어도 된다 */ }
const PORT = Number(process.env.PORT) || 5173;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.wav': 'audio/wav', '.md': 'text/plain' };

// 배포판의 api/*.mjs를 로컬에서도 그대로 부른다. names와 prices는 파일을 고치므로 로컬에만 있다
const API = { '/api/theme': () => import('./api/theme.mjs'), '/api/key': () => import('./api/key.mjs'), '/api/auth': () => import('./api/auth.mjs'), '/api/members': () => import('./api/members.mjs'), '/api/themes': () => import('./api/themes.mjs'), '/api/names': () => import('./server/names.mjs'), '/api/prices': () => import('./server/prices.mjs') };
async function api(url, req, res) {
  const handler = (await API[url]())[req.method];
  if (!handler) { res.writeHead(405); return res.end(); }
  const chunks = []; let size = 0;
  for await (const c of req) { if ((size += c.length) > 1e6) { res.writeHead(413); return res.end(); } chunks.push(c); }
  const stop = new AbortController();
  res.on('close', () => stop.abort());
  const r = await handler(new Request('http://localhost' + url + new URL(req.url, 'http://x').search, { method: req.method, headers: req.headers, body: req.method === 'POST' ? Buffer.concat(chunks) : undefined, signal: stop.signal }));
  for (const [k, v] of r.headers) if (k !== 'set-cookie') res.setHeader(k, v);
  if (r.headers.getSetCookie().length) res.setHeader('Set-Cookie', r.headers.getSetCookie()); // 쿠키는 여러 개일 수 있다
  res.writeHead(r.status);
  Readable.fromWeb(r.body).on('error', () => res.destroy()).pipe(res);
}

http.createServer((req, res) => {
  const send = (code, body, type = 'text/plain') => { res.writeHead(code, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(body); };
  let url;
  try { url = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { return send(400, 'bad request'); }
  if (url.includes('\0')) return send(400, 'bad request');
  if (Object.hasOwn(API, url)) {
    return void api(url, req, res).catch((e) => { console.error(e); res.headersSent ? res.destroy() : send(500, 'server error'); });
  }
  if (url === '/themes/_list.js') return send(200, listJs(path.join(ROOT, 'themes')), 'text/javascript'); // 요청 때마다 만든다
  const rel = url === '/' ? 'index.html' : url.slice(1);
  // 제작자가 받는 시작 파일. 원본은 테마 스킬에 하나만 둔다 (배포는 tools/build-web.mjs가 복사한다)
  const start = TEMPLATES.find((f) => rel === `template/${f}`);
  // 외부에 공개할 수 있으니 이 폴더들 밖(.git 등)과 숨김 파일은 절대 내보내지 않는다 (%2f로 넣은 ../ 포함)
  const within = (dir, p) => { const f = path.join(ROOT, dir, p); return f.startsWith(path.join(ROOT, dir) + path.sep) ? [f] : []; };
  const pub = /^(themes|assets|lottie)\/(.*)$/s.exec(rel);
  const candidates = start ? [path.join(ROOT, TEMPLATE_DIR, start)] : rel.split(/[\\/]/).some((x) => x.startsWith('.')) ? [] : [...(pub ? within(pub[1], pub[2]) : []), ...within('studio', rel)];
  for (const f of candidates) {
    if (!fs.existsSync(f) || !fs.statSync(f).isFile()) continue;
    res.writeHead(200, { 'Content-Type': (TYPES[path.extname(f)] || 'application/octet-stream') + (/\.(png|webp|wav)$/.test(f) ? '' : '; charset=utf-8'), 'Cache-Control': 'no-store', ...(path.basename(f) === 'preview.html' && { 'Content-Security-Policy': PREVIEW_CSP }) });
    return fs.createReadStream(f).pipe(res);
  }
  send(404, 'not found: ' + url);
}).listen(PORT, '127.0.0.1', () => console.log(`콩 스튜디오: http://localhost:${PORT}`));
