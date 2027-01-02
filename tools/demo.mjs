// 진짜 Supabase 없이 협업 기능을 해 본다: npm run demo [테마 id…]
// 데이터는 모두 메모리에만 있어 끄면 사라진다. 로컬 .env의 SUPABASE_* 값은 쓰지 않는다.
import { createHash } from 'node:crypto';
import http from 'node:http';
import path from 'node:path';
import { fakeSupabase } from '../server/fake-supabase.mjs';
import { readPackage } from '../server/package.mjs';
import { markParts } from './mark-parts.mjs';

const ROOT = path.join(import.meta.dirname, '..'), PORT = Number(process.env.PORT) || 5190, ids = process.argv.slice(2);
const fake = await fakeSupabase();
// 화면의 CSP는 같은 주소와 supabase.co에만 연결하게 한다. 데모 때문에 풀지 않고, 가짜 Supabase도 스튜디오와 같은 주소로 내보낸다
http.createServer((req, res) => {
  const to = /^\/(auth|rest|storage)\/v1\//.test(req.url) ? new URL(fake.url).port : PORT + 1;
  const up = http.request({ host: '127.0.0.1', port: to, path: req.url, method: req.method, headers: req.headers }, (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); });
  up.on('error', () => { res.writeHead(502); res.end(); }); req.pipe(up);
}).listen(PORT, '127.0.0.1');
process.env.PORT = String(PORT + 1);
// .env보다 먼저 정해 두면 server.mjs가 덮지 않는다
Object.assign(process.env, { SUPABASE_URL: `http://localhost:${PORT}`, SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test', SUPABASE_SECRET_KEY: 'sb_secret_test' });
const people = [['관리자', 'admin'], ['제작자', 'creator']].map(([name, role], i) => ({ id: `00000000-0000-4000-8000-00000000000${i + 1}`, name, role, email: `demo${i + 1}@example.com` }));
for (const p of people) {
  await fake.db.query('insert into auth.users values ($1, $2)', [p.id, p.email]);
  await fake.db.query('insert into public.profiles (id, display_name, role) values ($1, $2, $3)', [p.id, p.name, p.role]);
}
const { save, setEditor } = await import('../server/versions.mjs'), { admin } = await import('../server/supabase.mjs');
for (const id of ids.length ? ids : ['daisy', 'bullet']) {
  const p = readPackage(ROOT, id), assets = p.assets.map((a) => ({ path: a.path, sha256: createHash('sha256').update(a.data).digest('hex'), data: a.data }));
  for (const a of assets) fake.files.set(`${id}/${a.sha256}${path.extname(a.path)}`, a.data);
  await save({ id, seen: null, base: null, json: p.json, code: markParts(p.code), assets, note: '저장소에서 가져옴' }, people[0]);
  await setEditor({ id, user: people[1].id, on: true }, people[0]);
}
await import('../server.mjs');
for (const p of people) {
  const { data } = await admin().auth.admin.generateLink({ type: 'magiclink', email: p.email });
  console.log(`${p.name} 로그인: http://localhost:${PORT}/team.html#token_hash=${data.properties.hashed_token}&type=magiclink`);
}
