// 테스트용 가짜 Supabase. DB는 진짜 Postgres(PGlite)에 supabase/migrations를 그대로 넣어 RLS까지 본다.
// HTTP 쪽(fakeSupabase)은 server/versions.mjs가 쓰는 만큼만 흉내 내므로, 진짜 Supabase와 같다는 증명은 아니다.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';

const DIR = path.join(import.meta.dirname, '../supabase/migrations');
const SUPABASE = `
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  grant usage on schema public to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
  create schema auth; grant usage on schema auth to anon, authenticated, service_role;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
  create schema storage; grant usage on schema storage to anon, authenticated, service_role;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
  alter table storage.objects enable row level security;
  grant all on all tables in schema storage to anon, authenticated, service_role;`;

export async function openDb() {
  const db = new PGlite();
  await db.exec(SUPABASE);
  for (const f of fs.readdirSync(DIR).sort()) await db.exec(fs.readFileSync(path.join(DIR, f), 'utf8'));
  return db;
}

/** 로그인 토큰은 `token-<사용자 id>`, secret 키는 sb_secret_test. files는 Storage에 든 것 (경로 → Buffer) */
export async function fakeSupabase(port = 0) {
  const db = await openDb(), files = new Map(), log = [], links = new Set();
  const run = (who, sql, args = []) => db.transaction(async (tx) => {
    await tx.query(`select set_config('request.uid', $1, true)`, [who.uid ?? '']);
    await tx.exec(`set local role ${who.role}`);
    return (await tx.query(sql, args)).rows;
  });
  const name = (s) => { if (!/^[a-z_0-9]+$/.test(s)) throw new Error(`이름: ${s}`); return s; };
  const val = (v) => (v && typeof v === 'object' ? JSON.stringify(v) : v);
  async function rest(method, table, q, body, who, prefer) {
    if (table.startsWith('rpc/')) {
      const keys = Object.keys(body);
      return (await run(who, `select public.${name(table.slice(4))}(${keys.map((k, i) => `${name(k)} => $${i + 1}`).join(', ')}) as r`, keys.map((k) => val(body[k]))))[0].r;
    }
    const args = [], where = [], cols = (q.get('select') || '*').split(',').map((c) => (c === '*' ? c : name(c.trim()))).join(', ');
    for (const [k, v] of q) if (v.startsWith('eq.')) { args.push(v.slice(3)); where.push(`${name(k)}::text = $${args.length}`); }
    const cond = where.length ? ` where ${where.join(' and ')}` : '', at = `public.${name(table)}`;
    const order = q.get('order')?.split('.'), limit = /^\d+$/.test(q.get('limit') ?? '') ? ` limit ${q.get('limit')}` : '';
    if (method === 'GET') return run(who, `select ${cols} from ${at}${cond}${order ? ` order by ${name(order[0])} ${order[1] === 'desc' ? 'desc' : 'asc'}` : ''}${limit}`, args);
    if (method === 'DELETE') return run(who, `delete from ${at}${cond}`, args).then(() => []);
    const keys = Object.keys(body);
    if (method === 'POST') return run(who, `insert into ${at} (${keys.map(name)}) values (${keys.map((_, i) => `$${i + 1}`)})${/ignore-duplicates/.test(prefer) ? ' on conflict do nothing' : ''} returning *`, keys.map((k) => val(body[k])));
    if (method === 'PATCH') return run(who, `update ${at} set ${keys.map((k, i) => `${name(k)} = $${args.length + i + 1}`).join(', ')}${cond} returning *`, [...args, ...keys.map((k) => val(body[k]))]);
    throw new Error(method);
  }
  const server = http.createServer(async (req, res) => {
    const chunks = []; for await (const c of req) chunks.push(c);
    const raw = Buffer.concat(chunks), url = new URL(req.url, 'http://x'), at = url.pathname, key = req.headers.apikey;
    const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*' };
    const reply = (code, o) => { res.writeHead(code, { ...cors, 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
    const file = (k) => { if (!files.has(k)) return reply(400, { statusCode: '404', error: 'not_found', message: 'Object not found' }); res.writeHead(200, { ...cors, 'Content-Type': 'application/octet-stream' }); res.end(files.get(k)); };
    if (req.method === 'OPTIONS') { res.writeHead(200, cors); return res.end(); }
    log.push(`${req.method} ${at}`);
    try {
      const body = () => (raw.length ? JSON.parse(raw) : {}), uid = /^Bearer token-(.+)$/.exec(req.headers.authorization || '')?.[1], secret = key === 'sb_secret_test';
      if (at === '/auth/v1/user') { const [u] = await db.query('select id, email from auth.users where id::text = $1', [uid ?? '']).then((r) => r.rows); return u ? reply(200, u) : reply(403, { message: 'bad' }); }
      if (at === '/auth/v1/token') { const id = String(body().refresh_token).replace('refresh-', ''), [u] = (await db.query('select id, email from auth.users where id::text = $1', [id])).rows; return u ? reply(200, { access_token: `token-${id}`, refresh_token: `refresh-${id}`, token_type: 'bearer', expires_in: 3600, user: u }) : reply(400, { message: 'no' }); }
      if (at === '/auth/v1/admin/users') return secret ? reply(200, { users: (await db.query('select id, email from auth.users')).rows, aud: '' }) : reply(403, { message: 'denied' });
      // 로그인 링크: 토큰은 link-<사용자 id>이고 한 번만 쓸 수 있다
      if (at === '/auth/v1/admin/generate_link') {
        if (!secret) return reply(403, { message: 'denied' });
        const [u] = (await db.query('select id, email from auth.users where email = $1', [body().email])).rows;
        if (!u) return reply(404, { message: 'no' });
        links.add(u.id); return reply(200, { ...u, action_link: '', email_otp: '', hashed_token: `link-${u.id}`, redirect_to: '', verification_type: 'magiclink' });
      }
      if (at === '/auth/v1/verify') {
        const id = String(body().token_hash).replace('link-', ''), [u] = links.delete(id) ? (await db.query('select id, email from auth.users where id::text = $1', [id])).rows : [];
        return u ? reply(200, { access_token: `token-${id}`, refresh_token: `refresh-${id}`, token_type: 'bearer', expires_in: 3600, user: u }) : reply(403, { message: 'expired' });
      }
      if (at.startsWith('/rest/v1/')) {
        const who = secret ? { role: 'service_role' } : uid ? { role: 'authenticated', uid } : { role: 'anon' };
        const rows = await rest(req.method, at.slice(9), url.searchParams, raw.length ? body() : null, who, req.headers.prefer || '');
        if (!/pgrst\.object/.test(req.headers.accept || '')) return reply(200, rows);
        return rows.length ? reply(200, rows[0]) : reply(406, { code: 'PGRST116', details: 'The result contains 0 rows', message: '' });
      }
      // 승인본의 공개 버킷. 같은 files에 public/을 앞에 붙여 둔다
      const open = /^\/storage\/v1\/object\/(public\/)?theme-public\/(.+)$/.exec(at);
      if (open && req.method === 'GET' && open[1]) return file(`public/${open[2]}`);
      if (open && req.method === 'POST') {
        if (!secret) return reply(400, { statusCode: '403', message: 'denied' });
        if (files.has(`public/${open[2]}`)) return reply(400, { statusCode: '409', error: 'Duplicate', message: 'The resource already exists' });
        files.set(`public/${open[2]}`, raw); return reply(200, { Key: open[2], Id: 'x' });
      }
      const obj = at.replace('/storage/v1/object/', '').replace(/^(upload\/sign|sign|authenticated)\//, '').replace(/^theme-assets\/?/, ''), kind = at.replace('/storage/v1/object/', '').split('/theme-assets')[0];
      const token = url.searchParams.get('token');
      if (kind === 'upload/sign' && req.method === 'PUT') {
        if (token !== `up-${obj}`) return reply(400, { message: 'bad token' });
        if (files.has(obj)) return reply(400, { statusCode: '409', error: 'Duplicate', message: 'The resource already exists' });
        files.set(obj, raw); return reply(200, { Key: `theme-assets/${obj}` });
      }
      if (kind === 'sign' && req.method === 'GET') return token === `get-${obj}` ? file(obj) : reply(400, { message: 'bad token' });
      if (!secret) return reply(400, { statusCode: '403', message: 'denied' });
      if (kind === 'upload/sign') return files.has(obj) ? reply(400, { statusCode: '409', error: 'Duplicate', message: 'The resource already exists' }) : reply(200, { url: `/object/upload/sign/theme-assets/${obj}?token=up-${obj}` });
      if (kind === 'sign') return reply(200, body().paths.map((p) => ({ error: null, path: p, signedURL: `/object/sign/theme-assets/${p}?token=get-${p}` })));
      if (req.method === 'DELETE') { for (const p of body().prefixes) files.delete(p); return reply(200, []); }
      if (req.method === 'GET') return file(obj);
      reply(404, { message: req.url });
    } catch (e) { reply(e.code ? 400 : 500, { code: e.code, message: e.message }); }
  });
  await new Promise((ok) => server.listen(port, '127.0.0.1', ok));
  return { db, files, log, url: `http://127.0.0.1:${server.address().port}`, close: () => { server.close(); server.closeAllConnections(); return db.close(); } };
}
