// 로그인과 구성원 API를 가짜 Supabase 서버에 붙여 본다: npm test
// 진짜 Supabase의 동작을 증명하지는 않는다. 쿠키, 권한 확인, 오류 처리를 본다
import assert from 'node:assert/strict';
import http from 'node:http';
import test, { after, beforeEach } from 'node:test';

const uid = (n) => `00000000-0000-4000-8000-00000000000${n}`;
let users, profiles, seen, down;
const fake = http.createServer(async (req, res) => {
  const chunks = []; for await (const c of req) chunks.push(c);
  const text = Buffer.concat(chunks).toString(), url = new URL(req.url, 'http://x'), b = text ? JSON.parse(text) : {};
  const reply = (code, o) => { res.writeHead(code, { 'Content-Type': 'application/json', 'X-Supabase-Api-Version': '2024-01-01' }); res.end(JSON.stringify(o)); };
  const secret = req.headers.apikey === 'sb_secret_test', bearer = (req.headers.authorization || '').replace('Bearer ', '');
  seen.push({ at: `${req.method} ${url.pathname}`, secret, b, q: url.searchParams });
  if (down) return reply(503, { message: 'down' });
  const byToken = users.find((u) => bearer === `token-${u.id}`), grant = (u) => ({ access_token: `token-${u.id}`, refresh_token: `refresh-${u.id}`, token_type: 'bearer', expires_in: 3600, user: u });
  switch (`${req.method} ${url.pathname}`) {
    case 'GET /auth/v1/user': return byToken ? reply(200, byToken) : reply(403, { code: 'bad_jwt', message: 'bad' });
    case 'POST /auth/v1/token': { const u = users.find((x) => b.refresh_token === `refresh-${x.id}`); return u ? reply(200, grant(u)) : reply(400, { code: 'refresh_token_not_found', message: 'no' }); }
    case 'POST /auth/v1/otp': return users.some((u) => u.email === b.email) ? reply(200, {}) : reply(422, { code: 'otp_disabled', message: 'Signups not allowed for otp' });
    case 'POST /auth/v1/verify': { const u = users.find((x) => b.token_hash === `hash-${x.id}`); return u ? reply(200, grant(u)) : reply(403, { code: 'otp_expired', message: 'expired' }); }
    case 'POST /auth/v1/logout': return reply(204, {});
    case 'GET /auth/v1/admin/users': return secret ? reply(200, { users }) : reply(401, {});
    case 'POST /auth/v1/admin/generate_link': {
      if (!secret) return reply(401, {});
      let u = users.find((x) => x.email === b.email);
      if (u && b.type === 'invite') return reply(422, { code: 'email_exists', message: 'exists' });
      if (!u) users.push(u = { id: uid(9), email: b.email });
      return reply(200, { ...u, action_link: '', email_otp: '', hashed_token: `hash-${u.id}`, redirect_to: '', verification_type: b.type });
    }
  }
  if (url.pathname === '/rest/v1/profiles') {
    const id = url.searchParams.get('id')?.slice(3), one = /pgrst\.object/.test(req.headers.accept || '');
    if (req.method === 'POST') { if (!secret) return reply(403, {}); if (!profiles.some((p) => p.id === b.id)) profiles.push({ active: true, ...b }); return reply(201, []); }
    // RLS를 흉내 낸다: 켜진 구성원만 읽는다
    let rows = secret || profiles.some((p) => p.id === byToken?.id && p.active) ? profiles.filter((p) => !id || p.id === id) : [];
    if (req.method === 'PATCH') { if (!secret) return reply(403, {}); rows.forEach((p) => Object.assign(p, b)); }
    return one ? (rows.length ? reply(200, rows[0]) : reply(406, { code: 'PGRST116', details: 'The result contains 0 rows', message: '' })) : reply(200, rows);
  }
  reply(404, { message: req.url });
});
await new Promise((ok) => fake.listen(0, '127.0.0.1', ok));
after(() => { fake.close(); fake.closeAllConnections(); });
Object.assign(process.env, { SUPABASE_URL: `http://127.0.0.1:${fake.address().port}`, SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test', SUPABASE_SECRET_KEY: 'sb_secret_test' });
const auth = await import('../api/auth.mjs'), team = await import('../api/members.mjs');
console.error = () => {};

const [ADMIN, MAKER, STRANGER, GONE] = [1, 2, 3, 4].map(uid);
beforeEach(() => {
  down = false; seen = [];
  users = [[ADMIN, 'admin'], [MAKER, 'maker'], [STRANGER, 'stranger'], [GONE, 'gone']].map(([id, n]) => ({ id, email: `${n}@example.com` }));
  profiles = [{ id: ADMIN, display_name: '관리', role: 'admin', active: true }, { id: MAKER, display_name: '제작', role: 'creator', active: true }, { id: GONE, display_name: '나감', role: 'admin', active: false }];
});
async function call(api, method, { as, cookie = as ? `kong_access=token-${as}` : '', body, headers } = {}) {
  const r = await api[method](new Request('http://localhost/api', { method, headers: { cookie, ...(body && { 'content-type': 'application/json' }), ...headers }, body: body && JSON.stringify(body) }));
  return { status: r.status, o: await r.json(), cookies: r.headers.getSetCookie() };
}

test('로그인 상태', async () => {
  assert.equal((await call(auth, 'GET')).o.state, 'out');
  assert.equal((await call(auth, 'GET', { as: MAKER })).o.profile.role, 'creator');
  for (const as of [STRANGER, GONE]) assert.equal((await call(auth, 'GET', { as })).o.state, 'uninvited');
});

test('세션은 HttpOnly 쿠키로만 주고 응답 본문에는 담지 않는다', async () => {
  const r = await call(auth, 'POST', { body: { token: `hash-${MAKER}`, type: 'invite' } });
  assert.deepEqual(r.o, { ok: true });
  assert.equal(r.cookies.length, 2);
  for (const c of r.cookies) assert.match(c, /Path=\/api; .*HttpOnly; SameSite=Strict/);
  assert.equal((await call(auth, 'POST', { body: { token: 'hash-expired-one', type: 'invite' } })).status, 400);
  assert.equal((await call(auth, 'POST', { body: { token: `hash-${MAKER}`, type: 'recovery' } })).status, 400);
});

test('만료된 세션은 이어 가고, 틀린 세션은 지우고, 서버가 끊기면 그대로 둔다', async () => {
  const again = await call(auth, 'GET', { cookie: `kong_refresh=refresh-${MAKER}` });
  assert.equal(again.o.state, 'in'); assert.match(again.cookies[0], /^kong_access=token-/);
  const wrong = await call(auth, 'GET', { cookie: 'kong_access=x; kong_refresh=y' });
  assert.equal(wrong.o.state, 'out'); for (const c of wrong.cookies) assert.match(c, /Max-Age=0/);
  down = true;
  const lost = await call(auth, 'GET', { as: MAKER });
  assert.equal(lost.status, 502); assert.deepEqual(lost.cookies, []);
});

test('로그인 메일은 계정이 있는지 알려 주지 않고 계정도 만들지 않는다', async () => {
  const yes = await call(auth, 'POST', { body: { email: ' Maker@Example.com ' } }), no = await call(auth, 'POST', { body: { email: 'nobody@example.com' } });
  assert.deepEqual([yes.status, yes.o], [no.status, no.o]);
  for (const s of seen) assert.equal(s.b.create_user, false);
});

test('구성원 관리는 켜진 관리자만 한다', async () => {
  const invite = { body: { invite: { email: 'new@example.com', name: '새 사람', role: 'admin' } } };
  assert.equal((await call(team, 'GET')).status, 401);
  assert.equal((await call(team, 'POST', invite)).status, 401);
  for (const as of [MAKER, STRANGER, GONE]) {
    assert.equal((await call(team, 'GET', { as })).status, 403);
    assert.equal((await call(team, 'POST', { as, ...invite })).status, 403);
    assert.equal((await call(team, 'POST', { as, body: { update: { id: as, role: 'admin' } } })).status, 403);
  }
  assert.ok(seen.every((s) => !s.secret), '거절한 요청에 secret 키를 쓰지 않는다');
});

test('초대', async () => {
  const r = await call(team, 'POST', { as: ADMIN, body: { invite: { email: 'new@example.com', name: '새 사람', role: 'creator' } } });
  assert.equal(r.o.link, `/team.html#token_hash=hash-${uid(9)}&type=invite`);
  assert.equal(profiles.at(-1).display_name, '새 사람');
  // 이미 있는 사람은 역할을 바꾸지 않고 링크만 새로 만든다
  const again = await call(team, 'POST', { as: ADMIN, body: { invite: { email: 'maker@example.com', name: '다른 이름', role: 'admin' } } });
  assert.deepEqual([again.o.existing, again.o.profile.role, again.o.profile.display_name], [true, 'creator', '제작']);
  assert.equal((await call(team, 'POST', { as: ADMIN, body: { invite: { email: 'gone@example.com', name: 'x', role: 'creator' } } })).status, 409);
  for (const bad of [{ email: 'x', name: 'a', role: 'creator' }, { email: 'a@b.co', name: ' ', role: 'creator' }, { email: 'a@b.co', name: 'a', role: 'owner' }]) assert.equal((await call(team, 'POST', { as: ADMIN, body: { invite: bad } })).status, 400);
});

test('역할 바꾸기와 내보내기', async () => {
  assert.equal((await call(team, 'POST', { as: ADMIN, body: { update: { id: MAKER, role: 'reviewer' } } })).status, 200);
  assert.equal((await call(team, 'POST', { as: ADMIN, body: { update: { id: MAKER, active: false } } })).status, 200);
  assert.equal((await call(auth, 'GET', { as: MAKER })).o.state, 'uninvited');
  assert.equal((await call(team, 'POST', { as: ADMIN, body: { update: { id: ADMIN, active: false } } })).status, 400);
  assert.equal((await call(team, 'POST', { as: ADMIN, body: { update: { id: uid(8), active: false } } })).status, 404);
});

test('다른 사이트의 요청은 거절한다', async () => {
  const headers = { 'sec-fetch-site': 'cross-site' };
  for (const [api, m] of [[auth, 'GET'], [auth, 'DELETE'], [team, 'GET']]) assert.equal((await call(api, m, { as: ADMIN, headers })).status, 403);
  assert.deepEqual(seen, []);
});
