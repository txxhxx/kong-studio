// Supabase 연결과 로그인 세션. 브라우저는 Supabase를 직접 부르지 않고 api/를 거친다.
// 스튜디오는 테마 코드를 실행하므로, 세션은 Claude API 키처럼 화면의 JS가 읽을 수 없는 HttpOnly 쿠키에만 둔다.
// 읽기는 로그인한 사람의 권한(RLS)으로, 쓰기는 권한을 확인한 뒤 secret 키로 한다. secret 키는 응답과 기록에 남기지 않는다.
import { createClient } from '@supabase/supabase-js';
import { foreign } from './key.mjs';

const env = () => ({ url: process.env.SUPABASE_URL, open: process.env.SUPABASE_PUBLISHABLE_KEY, secret: process.env.SUPABASE_SECRET_KEY });
/** 셋 다 있어야 협업 기능이 켜진다. 없으면 스튜디오의 나머지는 그대로 쓴다 */
export const enabled = () => Object.values(env()).every(Boolean);

const OPTIONS = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } };
export const guest = () => createClient(env().url, env().open, OPTIONS);
/** RLS를 건너뛴다. 부르기 전에 반드시 권한을 확인한다 */
export const admin = () => createClient(env().url, env().secret, OPTIONS);
const asUser = (token) => createClient(env().url, env().open, { ...OPTIONS, global: { headers: { Authorization: `Bearer ${token}` } } });

/* ---------- 쿠키 ---------- */
const ACCESS = 'kong_access', REFRESH = 'kong_refresh', DAYS = 60 * 60 * 24;
const cookie = (name, value, age) => `${name}=${value}; Path=/api; Max-Age=${age}; HttpOnly; SameSite=Strict${process.env.VERCEL ? '; Secure' : ''}`;
export const saveSession = (s) => [cookie(ACCESS, s.access_token, s.expires_in), cookie(REFRESH, s.refresh_token, 30 * DAYS)];
export const clearSession = () => [cookie(ACCESS, '', 0), cookie(REFRESH, '', 0)];
const read = (request, name) => {
  const v = (request.headers.get('cookie') || '').split(/;\s*/).find((c) => c.startsWith(name + '='))?.slice(name.length + 1);
  return v && /^[\w.-]{1,4000}$/.test(v) ? v : null;
};
export const accessToken = (request) => read(request, ACCESS);

// 요청을 처리하다 새로 받은 세션. 오류로 끝나도 응답에 담아야 로그인이 풀리지 않는다 (예전 것은 이미 못 쓴다)
const renewed = new WeakMap();
/** 로그인한 사람: { user: { id, email }, profile, db }. 로그인하지 않았으면 user가 null.
 *  로그인했어도 초대받지 않았거나 내보낸 계정이면 profile이 null이다 */
export async function session(request) {
  const none = { user: null, profile: null };
  let token = read(request, ACCESS), user = null;
  if (token) {
    const { data, error } = await guest().auth.getUser(token);
    if (error && !denied(error)) throw error;
    user = data?.user ?? null;
  }
  if (!user) {
    const refresh = read(request, REFRESH);
    if (!refresh) { if (token) renewed.set(request, clearSession()); return none; }
    const { data, error } = await guest().auth.refreshSession({ refresh_token: refresh });
    if (error && !denied(error)) throw error;
    if (!data?.session) { renewed.set(request, clearSession()); return none; }
    ({ user } = data); token = data.session.access_token; renewed.set(request, saveSession(data.session));
  }
  const db = asUser(token);
  const { data: profile, error } = await db.from('profiles').select('id, display_name, role, active').eq('id', user.id).maybeSingle();
  if (error) throw error;
  return { user: { id: user.id, email: user.email }, profile, db };
}
/** 초대받은 구성원만 지나간다 */
export async function member(request) {
  const s = await session(request);
  if (!s.user) throw new Problem(401, '먼저 로그인해 주세요.');
  if (!s.profile) throw new Problem(403, '협업에 참여할 권한이 없어요. 관리자에게 물어봐 주세요.');
  return s;
}
// 세션이 틀렸다는 답(4xx)과 Supabase에 닿지 못한 것을 가른다. 잠깐 끊긴 것으로 로그아웃시키지 않는다
export const denied = (e) => e.status >= 400 && e.status < 500 && e.status !== 429;

/* ---------- 응답 ---------- */
export function json(body, { status = 200, cookies = [] } = {}) {
  const headers = new Headers({ 'Cache-Control': 'no-store' });
  for (const c of cookies) headers.append('Set-Cookie', c);
  return Response.json(body, { status, headers });
}
/** 화면에 그대로 보여 줄 수 있는 오류 */
export class Problem extends Error {
  constructor(status, message, more) { super(message); this.status = status; this.more = more; }
}
/** 다른 사이트의 요청을 거르고, 오류를 화면에 보일 글로 바꾼다. 자세한 내용은 서버 기록에만 남긴다 */
export const route = (name, handler) => async (request) => {
  if (foreign(request)) return json({ message: '스튜디오 화면에서 보낸 요청만 받아요.' }, { status: 403 });
  if (!enabled()) return json({ state: 'off', message: '이 스튜디오에는 협업 기능이 연결되어 있지 않아요.' }, { status: request.method === 'GET' ? 200 : 503 });
  const res = await handler(request).catch((e) => {
    if (e instanceof Problem) return json({ message: e.message, ...e.more }, { status: e.status });
    console.error(`[${name}]`, e.name, e.status ?? '', e.code ?? '', e.message);
    return json({ message: '협업 서버에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요.' }, { status: 502 });
  });
  for (const c of renewed.get(request) ?? []) res.headers.append('Set-Cookie', c);
  return res;
};
export async function body(request) {
  try { const b = await request.json(); if (b && typeof b === 'object') return b; } catch { /* 아래에서 거절한다 */ }
  throw new Problem(400, '요청 형식이 맞지 않아요.');
}
export function email(v) {
  const s = typeof v === 'string' ? v.trim().toLowerCase() : '';
  if (s.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) throw new Problem(400, '이메일 주소를 확인해 주세요.');
  return s;
}
