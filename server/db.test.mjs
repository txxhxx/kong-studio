// supabase/migrations의 권한을 실제 Postgres(PGlite)에서 본다: npm test. Supabase가 미리 만들어 두는 것만 아래에서 흉내 낸다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';

const DIR = path.join(import.meta.dirname, '../supabase/migrations');
const SUPABASE = `
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  grant usage on schema public to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  create schema auth; grant usage on schema auth to anon, authenticated, service_role;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
  create schema storage; grant usage on schema storage to anon, authenticated, service_role;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
  alter table storage.objects enable row level security;
  grant all on all tables in schema storage to anon, authenticated, service_role;`;

const id = (n) => `00000000-0000-0000-0000-00000000000${n}`;
const WHO = { owner: 1, helper: 2, other: 3, reviewer: 4, admin: 5, gone: 6, stranger: 7 }; // stranger는 초대받지 않은 계정
const TABLES = ['profiles', 'themes', 'theme_members', 'theme_versions', 'theme_assets', 'theme_reviews'];
const db = new PGlite();
await db.exec(SUPABASE);
for (const f of fs.readdirSync(DIR).sort()) await db.exec(fs.readFileSync(path.join(DIR, f), 'utf8'));

// role로 바꿔 실행하고, 끝나면 되돌린다
const as = (role, who, sql) => db.transaction(async (tx) => {
  await tx.query(`select set_config('request.uid', $1, true)`, [who ? id(WHO[who]) : '']);
  await tx.exec(`set local role ${role}`);
  const { rows } = await tx.query(sql);
  await tx.rollback();
  return rows;
});
const count = async (role, who, table) => (await as(role, who, `select * from public.${table}`)).length;

const sha = 'a'.repeat(64);
for (const [who, n] of Object.entries(WHO)) await db.query('insert into auth.users values ($1, $2)', [id(n), `${who}@example.com`]);
await db.exec(`
  set role service_role;
  insert into public.profiles (id, display_name, role, active) values
    ('${id(1)}', '주인', 'creator', true), ('${id(2)}', '도우미', 'creator', true), ('${id(3)}', '남', 'creator', true),
    ('${id(4)}', '검토', 'reviewer', true), ('${id(5)}', '관리', 'admin', true), ('${id(6)}', '나간 사람', 'admin', false);
  insert into public.themes (id, owner_id) values ('mint', '${id(1)}');
  insert into public.theme_members values ('mint', '${id(2)}');
  insert into public.theme_versions (id, theme_id, number, values_json, code, created_by) values ('${id(8)}', 'mint', 1, '{}', 'x', '${id(1)}');
  insert into public.theme_assets values ('${id(8)}', 'assets/mint/mint.png', '${sha}', 10);
  insert into public.theme_reviews (version_id, author_id, decision) values ('${id(8)}', '${id(4)}', 'comment');
  insert into storage.objects (bucket_id, name) values ('theme-assets', 'mint/${sha}.png');
  reset role;`);

test('모든 테이블에 RLS가 켜져 있다', async () => {
  const { rows } = await db.query(`select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity`);
  assert.deepEqual(rows, []);
});

test('참여한 사람과 검토자만 테마를 읽는다', async () => {
  for (const who of ['owner', 'helper', 'reviewer', 'admin']) for (const t of TABLES.slice(1)) assert.equal(await count('authenticated', who, t), 1, `${who} ${t}`);
  for (const t of TABLES.slice(1)) assert.equal(await count('authenticated', 'other', t), 0, `other ${t}`);
  assert.equal(await count('authenticated', 'other', 'profiles'), 6);
});

test('초대받지 않은 계정과 내보낸 계정은 아무것도 못 읽는다', async () => {
  for (const who of ['stranger', 'gone', null]) for (const t of TABLES) assert.equal(await count('authenticated', who, t), 0, `${who} ${t}`);
});

test('로그인하지 않으면 거절된다', async () => {
  for (const t of TABLES) await assert.rejects(count('anon', null, t), /permission denied/, t);
});

test('관리자라도 직접 쓸 수 없다', async () => {
  const writes = [
    `update public.profiles set role = 'admin' where id = '${id(1)}'`,
    `insert into public.profiles (id, display_name, role) values ('${id(7)}', 'x', 'admin')`,
    `insert into public.themes (id, owner_id) values ('x', '${id(1)}')`,
    `insert into public.theme_members values ('mint', '${id(3)}')`,
    `update public.theme_versions set status = 'submitted'`,
    `insert into public.theme_reviews (version_id, author_id, decision) values ('${id(8)}', '${id(1)}', 'approve')`,
    `delete from public.theme_assets`,
  ];
  for (const who of ['owner', 'other', 'admin']) for (const sql of writes) await assert.rejects(as('authenticated', who, sql), /permission denied/, `${who}: ${sql}`);
});

test('에셋 파일은 로그인해도 직접 읽거나 올릴 수 없다', async () => {
  const { rows } = await db.query(`select public from storage.buckets where id = 'theme-assets'`);
  assert.deepEqual(rows, [{ public: false }]);
  for (const [role, who] of [['anon', null], ['authenticated', 'owner'], ['authenticated', 'admin']]) {
    assert.deepEqual(await as(role, who, 'select * from storage.objects'), []);
    await assert.rejects(as(role, who, `insert into storage.objects (bucket_id, name) values ('theme-assets', 'mint/x.png')`), /row-level security/);
  }
});

test('버전은 서버도 고칠 수 없고 상태만 정해진 순서로 바뀐다', async () => {
  const server = (sql) => as('service_role', null, sql);
  const status = (s) => `update public.theme_versions set status = '${s}';`;
  await assert.rejects(server(`update public.theme_versions set code = 'y'`), /고칠 수 없습니다/);
  await assert.rejects(server(status('approved')), /draft에서 approved/);
  await assert.rejects(server(`update public.theme_assets set size = 11`), /고칠 수 없습니다/);
  await assert.rejects(server(`insert into public.theme_assets values ('${id(8)}', 'assets/lego/a.png', '${sha}', 1)`), /다른 테마의 에셋/);
  await db.exec(status('submitted'));
  await assert.rejects(server(status('draft')), /submitted에서 draft/);
  await assert.rejects(server(`update public.theme_versions set checks = '{"a":1}'`), /검사 결과/);
  await assert.rejects(server(`insert into public.theme_assets values ('${id(8)}', 'assets/mint/b.png', '${sha}', 1)`), /더할 수 없습니다/);
  await assert.rejects(server('delete from public.theme_assets'), /지울 수 없습니다/);
  await server(status('approved'));
  await server('delete from public.themes'); // 통째로 지우는 것은 된다
});
