// 검토와 승인본 가져오기를 가짜 Supabase(진짜 Postgres 위)와 임시 Git 저장소에서 본다: npm test
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { after } from 'node:test';
import vm from 'node:vm';
import { fakeSupabase } from './fake-supabase.mjs';
import { readPackage } from './package.mjs';

const ROOT = path.join(import.meta.dirname, '..'), fake = await fakeSupabase(), repo = fs.mkdtempSync(path.join(os.tmpdir(), 'kong-pull-'));
after(() => { fs.rmSync(repo, { recursive: true, force: true }); return fake.close(); });
Object.assign(process.env, { SUPABASE_URL: fake.url, SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test', SUPABASE_SECRET_KEY: 'sb_secret_test' });
const api = await import('../api/themes.mjs'), { pull } = await import('../tools/pull-theme.mjs');

const uid = (n) => `00000000-0000-4000-8000-00000000000${n}`, [ADMIN, OWNER, HELPER, OTHER, REVIEWER, GONE] = [1, 2, 3, 4, 5, 6].map(uid);
for (const [id, role, active] of [[ADMIN, 'admin', true], [OWNER, 'creator', true], [HELPER, 'creator', true], [OTHER, 'creator', true], [REVIEWER, 'reviewer', true], [GONE, 'reviewer', false]]) {
  await fake.db.query('insert into auth.users values ($1, $2)', [id, `${id.slice(-1)}@example.com`]);
  await fake.db.query('insert into public.profiles (id, display_name, role, active) values ($1, $2, $3, $4)', [id, `사람${id.slice(-1)}`, role, active]);
}
async function call(as, method, arg) {
  const r = await api[method](new Request(`http://localhost/api/themes${method === 'GET' ? arg : ''}`, { method, headers: { cookie: `kong_access=token-${as}`, 'content-type': 'application/json' }, body: method === 'POST' ? JSON.stringify(arg) : undefined }));
  return { status: r.status, o: await r.json() };
}
const act = async (as, number, action, body = '', id = 'mint') => { const r = await call(as, 'POST', { review: { id, number, action, body } }); return r.status === 200 ? r.o.status : r.status; };

const base = readPackage(ROOT, 'daisy'), re = (s, id) => s.replaceAll('assets/daisy/daisy', `assets/${id}/${id}`).replaceAll('assets/daisy/', `assets/${id}/`).replace(/(["']?id["']?\s*:\s*["'])daisy/, `$1${id}`).replaceAll("asset('daisy'", `asset('${id}'`);
const pack = (id) => ({ id, json: re(base.json, id), code: re(base.code, id), files: base.assets.map((a) => ({ path: re(a.path, id), data: a.data })) });
async function save(as, p, seen) {
  const assets = p.files.map((f) => ({ path: f.path, sha256: createHash('sha256').update(f.data).digest('hex') }));
  const { status, o } = await call(as, 'POST', { start: { id: p.id, assets } }), { uploads } = o;
  assert.equal(status, 200, JSON.stringify(o));
  for (const u of uploads) await fetch(u.url, { method: 'PUT', body: p.files.find((f) => f.path === u.path).data });
  const r = await call(as, 'POST', { save: { id: p.id, seen, base: seen, json: p.json, code: p.code, assets, note: '' } });
  assert.equal(r.status, 200, JSON.stringify(r.o));
}
const mint = pack('mint');
await save(OWNER, mint, null);
await call(OWNER, 'POST', { editor: { id: 'mint', user: HELPER, on: true } });

test('요청하고, 돌려보내고, 새 버전을 승인한다', async () => {
  assert.equal(await act(REVIEWER, 1, 'approve'), 409); // 요청하기 전
  assert.equal(await act(HELPER, 1, 'submit'), 'submitted');
  assert.equal(await act(OWNER, 1, 'submit'), 409);
  assert.deepEqual((await call(REVIEWER, 'GET', '')).o.themes[0].waiting, [1]);
  assert.equal(await act(REVIEWER, 1, 'reject', '  '), 400);
  assert.equal(await act(REVIEWER, 1, 'reject', ' 색이 흐려요 '), 'rejected');
  assert.equal(await act(REVIEWER, 1, 'approve'), 409);
  assert.equal(await act(OWNER, 1, 'comment', '고칠게요'), 'rejected');
  const { reviews } = (await call(OWNER, 'GET', '?id=mint&number=1')).o;
  assert.deepEqual(reviews.map((r) => [r.author, r.decision, r.body]), [['사람5', 'reject', '색이 흐려요'], ['사람2', 'comment', '고칠게요']]);
  await save(OWNER, { ...mint, code: `${mint.code}// 2\n` }, 1);
  assert.equal(await act(OWNER, 2, 'submit'), 'submitted');
  assert.equal(await act(REVIEWER, 2, 'approve'), 'approved');
  assert.deepEqual((await call(OWNER, 'GET', '?id=mint')).o.versions.map((v) => v.status), ['approved', 'rejected']);
});

test('권한이 없으면 검토하지 못하고 기록도 남지 않는다', async () => {
  await save(OWNER, { ...mint, code: `${mint.code}// 3\n` }, 2);
  assert.equal(await act(REVIEWER, 3, 'submit'), 403);
  assert.equal(await act(OWNER, 3, 'submit'), 'submitted');
  for (const [as, action, want] of [[OWNER, 'approve', 403], [HELPER, 'reject', 403], [OTHER, 'approve', 404], [OTHER, 'comment', 404], [GONE, 'approve', 403]]) assert.equal(await act(as, 3, action, 'x'), want, `${as} ${action}`);
  assert.equal(await act(REVIEWER, 9, 'approve'), 404);
  for (const bad of [{ number: '3' }, { action: 'delete' }, { body: 1 }, { body: 'x'.repeat(4001) }]) assert.equal((await call(REVIEWER, 'POST', { review: { id: 'mint', number: 3, action: 'comment', body: 'x', ...bad } })).status, 400);
  assert.deepEqual((await call(REVIEWER, 'GET', '?id=mint&number=3')).o.reviews, []);
  // 동시에 정하면 하나만 된다
  assert.deepEqual((await Promise.all([act(REVIEWER, 3, 'reject', 'x'), act(ADMIN, 3, 'approve')])).filter((x) => x === 409).length, 1);
});

test('자기가 만든 버전은 관리자만 스스로 승인한다', async () => {
  for (const [as, id, want] of [[REVIEWER, 'own-r', 403], [ADMIN, 'own-a', 'approved']]) {
    await save(as, pack(id), null);
    assert.equal(await act(as, 1, 'submit', '', id), 'submitted');
    assert.equal((await call(as, 'GET', `?id=${id}`)).o.versions[0].approvable, want !== 403);
    assert.equal(await act(as, 1, 'approve', '', id), want);
  }
});

test('로그인한 사람도 검토 함수를 직접 부르지 못한다', async () => {
  await assert.rejects(fake.db.transaction(async (tx) => { await tx.exec('set local role authenticated'); await tx.query(`select public.review_version('mint', 1, '${ADMIN}', 'comment', 'x')`); }), /permission denied/);
});

test('승인본만 저장소로 가져온다', async () => {
  const git = (...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...a], { cwd: repo, encoding: 'utf8' }), read = (f) => fs.readFileSync(path.join(repo, f), 'utf8');
  fs.mkdirSync(path.join(repo, 'themes')); fs.copyFileSync(path.join(ROOT, 'themes/app-map.json'), path.join(repo, 'themes/app-map.json'));
  git('init', '-q'); git('add', '.'); git('commit', '-qm', 'x');
  const p = pack('leaf');
  await save(OWNER, p, null);
  await assert.rejects(pull(repo, 'leaf'), /승인된 버전이 없어요/); await assert.rejects(pull(repo, 'nope'), /승인된 버전이 없어요/); await assert.rejects(pull(repo, 'bomb'), /앱이 원본/);
  assert.equal(git('status', '--porcelain'), '');
  await act(OWNER, 1, 'submit', '', 'leaf'); await act(REVIEWER, 1, 'approve', '', 'leaf');
  await save(OWNER, { ...p, code: `${p.code}// 아직\n` }, 1);

  const first = await pull(repo, 'leaf');
  assert.deepEqual([first.number, first.by, first.changed.length], [1, '사람5', 2 + p.files.length]);
  assert.match(first.notes.join('\n'), /v2이 있지만 승인되지 않아서/);
  assert.equal(read('themes/leaf.json'), p.json); assert.equal(read('themes/leaf.js'), p.code);
  for (const f of p.files) assert.ok(fs.readFileSync(path.join(repo, f.path)).equals(f.data));
  await assert.rejects(pull(repo, 'leaf'), /커밋하지 않은 변경/);

  git('add', '.'); git('commit', '-qm', 'x');
  const clean = await pull(repo, 'leaf');
  assert.deepEqual(clean.changed, []); assert.doesNotMatch(clean.notes.join('\n'), /저장소에만 있던 수정/);
  // 에셋만 고치거나 더한 것도 알린다
  for (const [f, change] of [[p.files[0].path, `${p.files[0].path}`], ['assets/leaf/more.png', 'assets/leaf/more.png (지움)']]) {
    fs.appendFileSync(path.join(repo, f), 'x'); git('add', '.'); git('commit', '-qm', 'x');
    const r = await pull(repo, 'leaf');
    assert.deepEqual(r.changed, [change]); assert.match(r.notes.join('\n'), /저장소에만 있던 수정/);
    git('add', '.'); git('commit', '-qm', 'x');
  }
  // 저장소에서만 고친 것과 남은 에셋
  fs.appendFileSync(path.join(repo, 'themes/leaf.js'), '// 저장소\n'); fs.writeFileSync(path.join(repo, 'assets/leaf/old.png'), 'x'); git('add', '.'); git('commit', '-qm', 'x');
  const again = await pull(repo, 'leaf');
  assert.deepEqual(again.changed, ['themes/leaf.js', 'assets/leaf/old.png (지움)']); assert.match(again.notes.join('\n'), /저장소에만 있던 수정/);
  git('checkout', '-q', '.');

  // 저장된 파일이 바뀌었으면 아무것도 바꾸지 않는다
  for (const k of fake.files.keys()) if (k.startsWith('leaf/')) fake.files.set(k, Buffer.from('x'));
  await assert.rejects(pull(repo, 'leaf'), /승인한 내용과 달라요/);
  assert.equal(git('status', '--porcelain'), '');
});

test('코드 비교는 양쪽 글을 그대로 되돌릴 수 있다', () => {
  const window = {}; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'studio/review.js'), 'utf8'), { window });
  const { diff } = window.Review, big = (s) => Array.from({ length: 2500 }, (_, i) => `${s}${i}`).join('\n');
  for (const [a, b] of [['a\nb\nc', 'a\nx\nc\nd'], ['a', 'a'], ['', 'a\nb'], ['a\nb\na', 'a'], ['a\na', 'a\na\na'], [big('p'), big('q')]]) {
    const d = diff(a, b);
    assert.equal(d.filter(([k]) => k !== '+').map(([, l]) => l).join('\n'), a); assert.equal(d.filter(([k]) => k !== '-').map(([, l]) => l).join('\n'), b);
  }
  assert.equal(diff('a\nb\nc', 'a\nc').filter(([k]) => k !== ' ').length, 1);
});
