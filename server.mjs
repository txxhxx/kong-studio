// 콩 스튜디오 로컬 서버: node server.mjs  →  http://localhost:5173
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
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

http.createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const send = (code, body, type = 'text/plain') => { res.writeHead(code, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(body); };
  if (url === '/themes/_list.js') return send(200, listJs(), 'text/javascript');
  const rel = url === '/' ? 'index.html' : url.slice(1);
  const candidates = [path.join(ROOT, 'studio', rel)];
  if (/^(themes|assets|lottie)\//.test(rel)) candidates.unshift(path.join(ROOT, rel));
  for (const f of candidates) {
    if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) continue;
    res.writeHead(200, { 'Content-Type': (TYPES[path.extname(f)] || 'application/octet-stream') + (path.extname(f) === '.png' ? '' : '; charset=utf-8'), 'Cache-Control': 'no-store' });
    return fs.createReadStream(f).pipe(res);
  }
  send(404, 'not found: ' + url);
}).listen(PORT, '127.0.0.1', () => console.log(`콩 스튜디오: http://localhost:${PORT}`));
