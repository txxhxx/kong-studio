// 항목별 버전, 승인본 공개, kong 도구를 가짜 Supabase에 붙여 본다: npm test
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import test, { after } from 'node:test';
import { markParts } from '../tools/mark-parts.mjs';
import { blocks, PART_IDS, replace, split, steps } from '../studio/parts.js';
import { fakeSupabase } from './fake-supabase.mjs';
import { readPackage } from './package.mjs';
import { themeIds } from './themes.mjs';

const ROOT = path.join(import.meta.dirname, '..'), fake = await fakeSupabase();
Object.assign(process.env, { SUPABASE_URL: fake.url, SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test', SUPABASE_SECRET_KEY: 'sb_secret_test' });
const api = await import('../api/themes.mjs'), auth = await import('../api/auth.mjs');
const uid = (n) => `00000000-0000-4000-8000-00000000000${n}`, [ADMIN, OWNER, HELPER, OTHER] = [1, 2, 3, 4].map(uid);
for (const [id, role] of [[ADMIN, 'admin'], [OWNER, 'creator'], [HELPER, 'creator'], [OTHER, 'creator']]) {
  await fake.db.query('insert into auth.users values ($1, $2)', [id, `${id.slice(-1)}@example.com`]);
  await fake.db.query('insert into public.profiles (id, display_name, role) values ($1, $2, $3)', [id, `사람${id.slice(-1)}`, role]);
}
const sha = (b) => createHash('sha256').update(b).digest('hex');
async function call(as, method, arg) {
  const r = await api[method](new Request(`http://localhost/api/themes${method === 'GET' ? arg : ''}`, { method, headers: { cookie: `kong_access=token-${as}`, 'content-type': 'application/json' }, body: method === 'POST' ? JSON.stringify(arg) : undefined }));
  return { status: r.status, o: await r.json() };
}
function pack(id) {
  const p = readPackage(ROOT, 'daisy'), re = (s) => s.replaceAll('assets/daisy/daisy', `assets/${id}/${id}`).replace(/(["']?id["']?\s*:\s*["'])daisy/, `$1${id}`);
  return { json: re(p.json), code: markParts(re(p.code)), files: p.assets.map((a) => ({ path: a.path.replace('assets/daisy/daisy', `assets/${id}/${id}`), data: a.data })) };
}
async function create(as, id) {
  const p = pack(id), assets = p.files.map((f) => ({ path: f.path, sha256: sha(f.data) }));
  for (const u of (await call(as, 'POST', { start: { id, assets } })).o.uploads) await fetch(u.url, { method: 'PUT', body: p.files.find((f) => f.path === u.path).data });
  const r = await call(as, 'POST', { save: { id, seen: null, base: null, json: p.json, code: p.code, assets, note: '' } });
  assert.equal(r.status, 200, JSON.stringify(r.o));
  return r.o;
}
const read = async (id, number, as = OWNER) => { const v = (await call(as, 'GET', `?id=${id}&number=${number}`)).o; return { v, parts: split(id, v) }; };
const put = (as, id, part, seen, next) => call(as, 'POST', { part: { id, part, seen, values: next.values, code: next.code, assets: next.assets, note: '' } });

test('모든 테마는 나눴다가 합쳐도 그대로다', () => {
  for (const id of themeIds(path.join(ROOT, 'themes'))) {
    const p = readPackage(ROOT, id), whole = { json: p.json, code: markParts(p.code), assets: p.assets.map((a) => ({ path: a.path, sha256: sha(a.data) })) }, parts = split(id, whole);
    assert.equal(whole.code.replace(/^[ \t]*\/\* @(part [\w:-]+|end) \*\/\n/gm, ''), p.code, id);
    for (const part of PART_IDS) assert.deepEqual(replace(id, whole, part, parts[part]), whole, `${id} ${part}`);
    assert.ok(blocks(whole.code).has('enter:send'), id);
  }
});

test('항목 밖의 것은 고치지 못한다', () => {
  const p = pack('mint'), whole = { json: p.json, code: p.code, assets: [] }, { enter, sound, common } = split('mint', whole);
  assert.throws(() => replace('mint', whole, 'sound', { ...sound, values: { ...sound.values, radius: 3 } }), /radius → 키캡/);
  assert.throws(() => replace('mint', whole, 'sound', { ...sound, code: enter.code }), /다른 항목의 자리/);
  assert.throws(() => replace('mint', whole, 'enter', { ...enter, code: `${enter.code}alert(1)` }), /사이에만/);
  assert.throws(() => replace('mint', whole, 'common', { ...common, code: common.code.replace('/* @part enter:send *//* @end */', '') }), /자리가 없어요/);
  assert.throws(() => blocks('/* @part enter:send */ x'), /짝/);
});

test('고친 항목의 번호만 올라가고, 다른 항목은 동시에 고쳐도 합쳐진다', async () => {
  assert.deepEqual(Object.values((await create(OWNER, 'mint')).parts), PART_IDS.map(() => 1));
  await call(OWNER, 'POST', { editor: { id: 'mint', user: HELPER, on: true } });
  const { parts } = await read('mint', 1);
  parts.sound.values.sounds.letter[0].f = 777; parts.keycap.values.radius = 12; parts.enter.code = parts.enter.code.replace('send() {', 'send() { /* 고침 */');
  const all = await Promise.all([put(OWNER, 'mint', 'sound', 1, parts.sound), put(HELPER, 'mint', 'keycap', 1, parts.keycap), put(OWNER, 'mint', 'enter', 1, parts.enter)]);
  assert.deepEqual(all.map((r) => r.status), [200, 200, 200], JSON.stringify(all.map((r) => r.o)));
  const now = await read('mint', 4), v = JSON.parse(now.v.json);
  assert.deepEqual([v.sounds.letter[0].f, v.radius, /고침/.test(now.v.code)], [777, 12, true]);
  assert.deepEqual(now.v.parts, { mascot: 1, keycap: 2, board: 1, sound: 2, typing: 1, enter: 2, common: 1 });
  assert.deepEqual((await call(OWNER, 'GET', '?id=mint&head=1')).o, { number: 4, parts: now.v.parts });
});

test('같은 항목을 먼저 고친 사람이 있으면 덮지 않는다', async () => {
  const { parts } = await read('mint', 4);
  const late = await put(HELPER, 'mint', 'sound', 1, parts.sound);
  assert.deepEqual([late.status, late.o.stale, late.o.part, late.o.now], [409, true, 'sound', 2]);
  parts.sound.values.sounds.letter[0].f = 800;
  const other = structuredClone(parts.sound); other.values.sounds.letter[0].f = 900;
  assert.deepEqual((await Promise.all([put(OWNER, 'mint', 'sound', 2, parts.sound), put(HELPER, 'mint', 'sound', 2, other)])).map((r) => r.status).sort(), [200, 409]);
});

test('항목 하나만 예전으로 되돌린다', async () => {
  const r = await call(OWNER, 'POST', { restore: { id: 'mint', part: 'sound', from: 1, seen: 3 } });
  assert.deepEqual([r.status, r.o.parts.sound, r.o.parts.keycap], [200, 4, 2], JSON.stringify(r.o));
  const v = JSON.parse((await read('mint', r.o.number)).v.json);
  assert.deepEqual([v.sounds.letter[0].f, v.radius], [980, 12]);
  assert.equal((await call(OWNER, 'GET', '?id=mint')).o.versions[0].note, '타이핑 사운드를 v1의 모습으로 되돌림');
});

test('틀린 값, 바뀐 것 없음, 권한 없음은 저장하지 않는다', async () => {
  const { parts } = await read('mint', 6), before = (await call(OWNER, 'GET', '?id=mint&head=1')).o.number;
  assert.equal((await put(OWNER, 'mint', 'sound', 4, parts.sound)).status, 400);
  const bad = structuredClone(parts.keycap); bad.values.radius = 99;
  const r = await put(OWNER, 'mint', 'keycap', 2, bad);
  assert.equal(r.status, 422); assert.match(r.o.errors[0], /radius/);
  bad.values.radius = 5;
  assert.equal((await put(OTHER, 'mint', 'keycap', 2, bad)).status, 403);
  assert.equal((await call(OTHER, 'POST', { restore: { id: 'mint', part: 'sound', from: 1, seen: 4 } })).status, 403);
  assert.equal((await call(OTHER, 'GET', '?id=mint&head=1')).status, 404);
  assert.equal((await put(OWNER, 'mint', 'memory', 1, parts.sound)).status, 400);
  assert.equal((await call(OWNER, 'GET', '?id=mint&head=1')).o.number, before);
});

test('항목 번호가 없던 때의 버전도 이어서 쓴다', async () => {
  await create(OWNER, 'old');
  await fake.db.exec(`alter table public.theme_versions disable trigger guard_version; update public.theme_versions set parts = null where theme_id = 'old'; alter table public.theme_versions enable trigger guard_version`);
  const { v, parts } = await read('old', 1);
  assert.equal(v.parts.sound, 1);
  parts.sound.values.sounds.letter[0].f = 500;
  assert.deepEqual((await put(OWNER, 'old', 'sound', 1, parts.sound)).o.parts, { mascot: 1, keycap: 1, board: 1, sound: 2, typing: 1, enter: 1, common: 1 });
});

test('항목 번호가 없던 때의 버전이 여럿이어도 하나씩 고르고 되돌린다', async () => {
  await create(OWNER, 'legacy');
  for (const f of [501, 502]) {
    const { v, parts } = await read('legacy', f - 500);
    parts.sound.values.sounds.letter[0].f = f;
    assert.equal((await put(OWNER, 'legacy', 'sound', v.parts.sound, parts.sound)).status, 200);
  }
  await fake.db.exec(`alter table public.theme_versions disable trigger guard_version; update public.theme_versions set parts = null where theme_id = 'legacy'; alter table public.theme_versions enable trigger guard_version`);
  const { parts } = await read('legacy', 3);
  parts.sound.values.sounds.letter[0].f = 503;
  assert.equal((await put(OWNER, 'legacy', 'sound', 1, parts.sound)).o.parts.sound, 2);
  const names = async (p) => steps((await call(OWNER, 'GET', '?id=legacy')).o.versions, p).map((s) => [s.v.number, s.name]);
  assert.deepEqual(await names('sound'), [[4, 'v2'], [3, 'v1'], [2, '테마 v2'], [1, '테마 v1']]);
  assert.deepEqual(await names('keycap'), [[3, 'v1'], [2, '테마 v2'], [1, '테마 v1']]); // 고치지 않은 항목의 지금은 기준인 v1이다
  const a = person('legacy', OWNER), sound = async (n) => (await read('legacy', n)).parts.sound.values.sounds.letter[0].f;
  const one = await a.run('restore', 'legacy', 'sound', '1');
  assert.equal(one.code, 0, one.err); assert.equal(await sound(5), 502);
  const mid = await a.run('restore', 'legacy', 'sound', 't2');
  assert.equal(mid.code, 0, mid.err); assert.equal(await sound(6), 501);
  assert.match((await a.run('history', 'legacy', 'sound')).out, /sound 테마 v2 /);
});

test('승인본의 에셋만 공개 주소로 나간다', async () => {
  const pub = () => [...fake.files.keys()].filter((k) => k.startsWith('public/'));
  assert.deepEqual(pub(), []);
  assert.doesNotMatch((await read('old', 2)).v.assets[0].url, /theme-public/);
  assert.equal((await call(OWNER, 'POST', { publish: { id: 'old', number: 2 } })).status, 403);
  assert.equal((await call(ADMIN, 'POST', { publish: { id: 'old', number: 2 } })).status, 409);
  await call(OWNER, 'POST', { review: { id: 'old', number: 2, action: 'submit', body: '' } });
  assert.deepEqual((await call(ADMIN, 'POST', { review: { id: 'old', number: 2, action: 'approve', body: '' } })).o, { status: 'approved', published: true });
  const { v } = await read('old', 2);
  for (const a of v.assets) { assert.match(a.url, /\/public\/theme-public\//); assert.equal(sha(Buffer.from(await (await fetch(a.url)).arrayBuffer())), a.sha256); }
  assert.equal(pub().length, v.assets.length);
  await assert.rejects(fake.db.query(`update public.theme_versions set published = true where theme_id = 'mint' and number = 1`), /승인한 버전만/);
});

/* ---------- kong 도구: 진짜 HTTP로 붙여 본다 ---------- */
const site = http.createServer(async (req, res) => {
  const chunks = []; for await (const c of req) chunks.push(c);
  const mod = req.url.startsWith('/api/auth') ? auth : api, r = await mod[req.method](new Request(`http://localhost${req.url}`, { method: req.method, headers: req.headers, body: req.method === 'POST' ? Buffer.concat(chunks) : undefined }));
  res.writeHead(r.status, { 'Content-Type': 'application/json', 'Set-Cookie': r.headers.getSetCookie() }); res.end(await r.text());
});
await new Promise((ok) => site.listen(0, '127.0.0.1', ok));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kong-'));
after(() => { site.close(); site.closeAllConnections(); fs.rmSync(tmp, { recursive: true, force: true }); return fake.close(); });
const person = (who, as) => {
  const env = { ...process.env, KONG_HOME: path.join(tmp, who, 'home'), KONG_WORK: path.join(tmp, who, 'work') };
  fs.mkdirSync(env.KONG_HOME, { recursive: true });
  fs.writeFileSync(path.join(env.KONG_HOME, 'session.json'), JSON.stringify({ site: `http://127.0.0.1:${site.address().port}`, cookies: { kong_access: `token-${as}` } }));
  const run = (...args) => new Promise((ok) => execFile(process.execPath, [path.join(ROOT, 'tools/kong.mjs'), ...args], { env }, (e, out, err) => ok({ code: e?.code ?? 0, out, err })));
  const file = (...f) => path.join(env.KONG_WORK, ...f);
  const edit = (f, fn) => fs.writeFileSync(f, fn(fs.readFileSync(f, 'utf8')));
  return { run, file, edit };
};

test('kong: 받고, 고친 항목만 올리고, 서로의 수정을 합치고, 되돌린다', async () => {
  const a = person('a', OWNER), b = person('b', HELPER);
  const [oa, ob] = await Promise.all([a.run('open', 'mint'), b.run('open', 'mint')]);
  assert.deepEqual([oa.code, ob.code], [0, 0], oa.err + ob.err);
  a.edit(a.file('mint', 'sound.json'), (s) => s.replace('"f": 980', '"f": 640'));
  b.edit(b.file('mint', 'enter.js'), (s) => s.replace('send() {', 'send() { /* 도우미 */'));
  const pa = await a.run('push', 'mint', '-m', '소리를 낮춤'), pb = await b.run('push', 'mint');
  assert.match(pa.out, /타이핑 사운드 v5 저장/, pa.err); assert.match(pb.out, /엔터 효과 v3 저장/, pb.err);
  assert.match(fs.readFileSync(b.file('mint', 'sound.json'), 'utf8'), /640/); // 올리면서 상대의 수정도 받는다
  assert.match((await b.run('status', 'mint')).out, /고친 항목이 없어요/);
  // 같은 항목: 늦은 쪽은 막히고 고친 것은 남는다
  a.edit(a.file('mint', 'keycap.json'), (s) => s.replace('"radius": 12', '"radius": 7'));
  b.edit(b.file('mint', 'keycap.json'), (s) => s.replace('"radius": 12', '"radius": 8'));
  assert.equal((await a.run('push', 'mint')).code, 0);
  const late = await b.run('push', 'mint');
  assert.equal(late.code, 1); assert.match(late.err, /다른 사람이 키캡/);
  await b.run('open', 'mint');
  assert.match(fs.readFileSync(b.file('mint', 'keycap.json'), 'utf8'), /"radius": 8/);
  assert.equal((await b.run('push', 'mint')).code, 1); // 다시 받아도 모르는 사이에 덮지 않는다
  await b.run('discard', 'mint', 'keycap');
  assert.match(fs.readFileSync(b.file('mint', 'keycap.json'), 'utf8'), /"radius": 7/);
  assert.match((await a.run('history', 'mint', 'sound')).out, /sound v5 .*소리를 낮춤/);
  const back = await a.run('restore', 'mint', 'sound', '2');
  assert.match(back.out, /v6/, back.err); assert.match(fs.readFileSync(a.file('mint', 'sound.json'), 'utf8'), /777/);
});

test('kong: 화면에서 만든 일회용 코드로 로그인한다', async () => {
  const ask = (cookie) => auth.POST(new Request('http://localhost/api/auth', { method: 'POST', headers: { 'content-type': 'application/json', cookie }, body: '{"code":true}' }));
  assert.equal((await ask('')).status, 401);
  const { code } = await (await ask(`kong_access=token-${OWNER}`)).json(), a = person('d', OTHER), where = `http://127.0.0.1:${site.address().port}`;
  const first = await a.run('login', code, where);
  assert.match(first.out, /사람2님으로 연결/, first.err);
  assert.equal(fs.statSync(path.join(tmp, 'd/home/session.json')).mode & 0o777, 0o600);
  assert.equal((await a.run('login', code, where)).code, 1);
  assert.match((await a.run('list')).out, /mint/);
  assert.match((await a.run('login', code, 'http://example.com')).err, /https/);
});

test('kong: 새 그림을 넣고, 부르지 않는 파일은 알려 준다', async () => {
  const a = person('c', OWNER), png = readPackage(ROOT, 'daisy').assets[0].data;
  await a.run('open', 'mint');
  fs.writeFileSync(a.file('mint', 'assets/extra.png'), png);
  assert.match((await a.run('status', 'mint')).out, /extra\.png.*부르는 항목이 없어/);
  a.edit(a.file('mint', 'keycap.json'), (s) => s.replace(/\n}\s*$/, ',\n  "keycapImages": [{ "src": "assets/mint/extra.png" }]\n}\n'));
  const r = await a.run('push', 'mint');
  assert.equal(r.code, 0, r.err);
  const { number } = (await call(OWNER, 'GET', '?id=mint&head=1')).o;
  assert.ok((await read('mint', number)).parts.keycap.assets.some((x) => x.path.endsWith('extra.png')));
});
