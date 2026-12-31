// 업로드와 버전 API를 가짜 Supabase(진짜 Postgres 위)에 붙여 본다: npm test
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import path from 'node:path';
import test, { after } from 'node:test';
import { fakeSupabase } from './fake-supabase.mjs';
import { readPackage } from './package.mjs';

const fake = await fakeSupabase();
after(() => fake.close());
Object.assign(process.env, { SUPABASE_URL: fake.url, SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test', SUPABASE_SECRET_KEY: 'sb_secret_test' });
const api = await import('../api/themes.mjs');

const uid = (n) => `00000000-0000-4000-8000-00000000000${n}`;
const [ADMIN, OWNER, HELPER, OTHER, REVIEWER, GONE] = [1, 2, 3, 4, 5, 6].map(uid);
for (const [id, role, active] of [[ADMIN, 'admin', true], [OWNER, 'creator', true], [HELPER, 'creator', true], [OTHER, 'creator', true], [REVIEWER, 'reviewer', true], [GONE, 'creator', false]]) {
  await fake.db.query('insert into auth.users values ($1, $2)', [id, `${id.slice(-1)}@example.com`]);
  await fake.db.query('insert into public.profiles (id, display_name, role, active) values ($1, $2, $3, $4)', [id, `사람${id.slice(-1)}`, role, active]);
}
async function call(as, method, arg, cookie = `kong_access=token-${as}`) {
  const r = await api[method](new Request(`http://localhost/api/themes${method === 'GET' ? arg ?? '' : ''}`, { method, headers: { cookie, ...(method === 'POST' && { 'content-type': 'application/json' }) }, body: method === 'POST' ? JSON.stringify(arg) : undefined }));
  return { status: r.status, o: await r.json(), cookies: r.headers.getSetCookie() };
}
const sha = (b) => createHash('sha256').update(b).digest('hex');
// 저장소의 daisy를 새 id로 바꾼 묶음
function pack(id) {
  const p = readPackage(path.join(import.meta.dirname, '..'), 'daisy'), re = (s) => s.replaceAll('assets/daisy/daisy', `assets/${id}/${id}`).replaceAll('assets/daisy/', `assets/${id}/`).replace(/(["']?id["']?\s*:\s*["'])daisy/, `$1${id}`).replaceAll("asset('daisy'", `asset('${id}'`);
  return { id, json: re(p.json), code: re(p.code), files: p.assets.map((a) => ({ path: a.path.replace('assets/daisy/daisy', `assets/${id}/${id}`).replace('assets/daisy/', `assets/${id}/`), data: a.data })) };
}
const refs = (p) => p.files.map((f) => ({ path: f.path, sha256: sha(f.data) }));
async function upload(as, p) {
  const r = await call(as, 'POST', { start: { id: p.id, assets: refs(p) } });
  for (const u of r.o.uploads ?? []) assert.equal((await fetch(u.url, { method: 'PUT', body: p.files.find((f) => f.path === u.path).data })).status, 200);
  return r;
}
const save = (as, p, more = {}) => call(as, 'POST', { save: { id: p.id, seen: null, base: null, json: p.json, code: p.code, assets: refs(p), note: '', ...more } });
const mint = pack('mint');

test('올리고 저장하면 1번 버전이 되고, 내려받으면 올린 그대로다', async () => {
  assert.equal((await upload(OWNER, mint)).o.uploads.length, mint.files.length);
  const r = await save(OWNER, mint, { note: ' 첫 버전 ' });
  assert.deepEqual([r.status, r.o.number], [200, 1], JSON.stringify(r.o));
  const v = (await call(OWNER, 'GET', '?id=mint&number=1')).o;
  assert.equal(v.json, mint.json); assert.equal(v.code, mint.code);
  for (const a of v.assets) assert.equal(sha(Buffer.from(await (await fetch(a.url)).arrayBuffer())), a.sha256);
  const d = (await call(OWNER, 'GET', '?id=mint')).o;
  assert.deepEqual([d.versions[0].note, d.versions[0].author, d.versions[0].status, d.manage], ['첫 버전', '사람2', 'draft', true]);
});

test('이미 있는 에셋은 다시 올리지 않고, 늦게 저장한 사람은 덮어쓰지 못한다', async () => {
  assert.deepEqual((await upload(OWNER, mint)).o.uploads, []);
  assert.equal((await save(OWNER, mint, { seen: 1, base: 1 })).o.number, 2);
  const late = await save(OWNER, mint, { seen: 1, base: 1 });
  assert.deepEqual([late.status, late.o.stale], [409, true]);
  // 동시에 저장해도 하나만 된다
  const both = await Promise.all([save(OWNER, mint, { seen: 2, base: 1 }), save(OWNER, mint, { seen: 2, base: 2 })]);
  assert.deepEqual(both.map((r) => r.status).sort(), [200, 409]);
});

test('규격에 맞지 않으면 이유를 알려 주고 아무것도 남기지 않는다', async () => {
  const p = pack('broken'); await upload(OWNER, p);
  for (const [bad, why] of [[{ json: '{' }, /JSON/], [{ code: p.code + '\nfetch("/x")' }, /JS/], [{ assets: [] }, /없는 파일/]]) {
    const r = await save(OWNER, p, bad);
    assert.equal(r.status, 422); assert.match(r.o.errors.join('\n'), why);
  }
  assert.equal((await call(OWNER, 'GET', '?id=broken')).status, 404);
});

test('올라간 내용이 해시와 다르면 버리고 다시 올리게 한다', async () => {
  const p = pack('fake'), [first] = (await call(OWNER, 'POST', { start: { id: 'fake', assets: refs(p) } })).o.uploads;
  await fetch(first.url, { method: 'PUT', body: 'x' });
  await upload(OWNER, p);
  const r = await save(OWNER, p);
  assert.equal(r.status, 409); assert.match(r.o.message, /잘못 올라갔어요/);
  assert.equal((await upload(OWNER, p)).o.uploads.length, 1);
  assert.equal((await save(OWNER, p)).status, 200);
  const missing = pack('missing');
  assert.match((await save(OWNER, missing)).o.message, /다 올라가지 않았어요/);
});

test('참여하지 않은 사람은 보거나 고치지 못한다', async () => {
  assert.equal((await call(null, 'GET', '', '')).status, 401);
  assert.equal((await call(GONE, 'GET')).status, 403);
  assert.deepEqual((await call(OTHER, 'GET')).o.themes, []);
  for (const q of ['?id=mint', '?id=mint&number=1']) assert.equal((await call(OTHER, 'GET', q)).status, 404);
  for (const as of [OTHER, REVIEWER]) {
    assert.equal((await upload(as, mint)).status, 403);
    assert.equal((await save(as, mint, { seen: 3, base: 3 })).status, 403);
    assert.equal((await call(as, 'POST', { editor: { id: 'mint', user: as, on: true } })).status, 403);
  }
  const seen = (await call(REVIEWER, 'GET', '?id=mint')).o;
  assert.deepEqual([seen.editable, seen.manage, seen.people], [false, false, []]);
});

test('편집자로 넣으면 고칠 수 있고, 빼면 다시 못 본다', async () => {
  const set = (as, user, on) => call(as, 'POST', { editor: { id: 'mint', user, on } });
  assert.equal((await set(OWNER, HELPER, true)).status, 200);
  assert.equal((await set(OWNER, HELPER, true)).status, 200);
  assert.equal((await save(HELPER, mint, { seen: 3, base: 3 })).o.number, 4);
  assert.equal((await set(HELPER, OTHER, true)).status, 403);
  assert.equal((await set(OWNER, GONE, true)).status, 400);
  assert.equal((await set(OWNER, HELPER, false)).status, 200);
  assert.equal((await call(HELPER, 'GET', '?id=mint')).status, 404);
});

test('정식 테마의 id는 관리자만 시작한다', async () => {
  const p = pack('daisy');
  assert.match((await upload(OTHER, p)).o.message, /이미 있는 테마/);
  assert.equal((await upload(ADMIN, p)).status, 200);
  assert.equal((await save(ADMIN, p)).status, 200);
});

test('경로와 요청 형식', async () => {
  const h = 'a'.repeat(64), start = (id, assets) => call(OWNER, 'POST', { start: { id, assets } });
  for (const [id, assets] of [['../x', []], ['Mint', []], ['mint', [{ path: 'assets/lego/a.png', sha256: h }]], ['mint', [{ path: 'assets/mint/../a.png', sha256: h }]], ['mint', [{ path: 'assets/mint/a.svg', sha256: h }]], ['mint', [{ path: 'assets/mint/a.png', sha256: '../x' }]], ['mint', Array(41).fill({ path: 'assets/mint/a.png', sha256: h })]]) assert.equal((await start(id, assets)).status, 400, JSON.stringify([id, assets[0]]));
  for (const bad of [{ seen: 1, base: 2 }, { json: 1 }, { note: 'x'.repeat(2001) }]) assert.equal((await save(OWNER, mint, bad)).status, 400);
  assert.equal((await call(OWNER, 'GET', '?id=mint&number=0')).status, 400);
});

test('오류로 끝나도 새로 받은 세션을 돌려준다', async () => {
  const r = await call(OTHER, 'GET', '?id=mint', `kong_refresh=refresh-${OTHER}`);
  assert.equal(r.status, 404); assert.equal(r.cookies.length, 2);
});
