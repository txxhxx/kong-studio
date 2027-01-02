// /api/auth — 협업 계정의 로그인. 화면은 studio/team.html
// GET: 지금 상태 { state: 'off' | 'out' | 'uninvited' | 'in', email?, profile? }
// POST { code: true }: 내 컴퓨터의 kong 도구를 연결할 일회용 코드 { code } (로그인한 구성원만)
// POST { email }: 로그인 메일 보내기   POST { token, type }: 메일이나 초대 링크의 토큰으로 로그인   DELETE: 로그아웃
import { accessToken, admin, body, clearSession, denied, email, guest, json, member, Problem, route, saveSession, session } from '../server/supabase.mjs';

const state = ({ user, profile }) => (!user ? { state: 'out' } : !profile ? { state: 'uninvited', email: user.email } : { state: 'in', email: user.email, profile });

export const GET = route('auth', async (request) => {
  return json(state(await session(request)));
});

export const POST = route('auth', async (request) => {
  const b = await body(request);
  if (b.code === true) {
    const { user } = await member(request), { data, error } = await admin().auth.admin.generateLink({ type: 'magiclink', email: user.email });
    if (error) throw error;
    return json({ code: data.properties.hashed_token });
  }
  if ('email' in b) {
    const { error } = await guest().auth.signInWithOtp({ email: email(b.email), options: { shouldCreateUser: false } });
    if (error?.status === 429) throw new Problem(429, '메일을 너무 자주 요청했어요. 잠시 뒤 다시 시도해 주세요.');
    if (error && !denied(error)) throw error;
    // 없는 계정이어도 같은 답을 한다. 누가 구성원인지 밖에서 알아낼 수 없게
    if (error) console.error('[auth] 메일을 보내지 않음', error.code ?? error.status);
    return json({ sent: true });
  }
  if (typeof b.token !== 'string' || !/^[\w-]{10,200}$/.test(b.token) || !['invite', 'magiclink', 'email'].includes(b.type)) throw new Problem(400, '로그인 링크가 잘렸어요. 링크 전체를 다시 열어 주세요.');
  const { data, error } = await guest().auth.verifyOtp({ token_hash: b.token, type: b.type });
  if (error && !denied(error)) throw error;
  if (!data?.session) throw new Problem(400, '이미 썼거나 기한이 지난 링크예요. 새 링크를 받아 주세요.');
  return json({ ok: true }, { cookies: saveSession(data.session) });
});

export const DELETE = route('auth', async (request) => {
  const token = accessToken(request);
  // 이 브라우저의 세션만 끊는다. 실패해도 쿠키는 지운다
  if (token) await admin().auth.admin.signOut(token, 'local').catch((e) => console.error('[auth] 로그아웃', e.message));
  return json({ state: 'out' }, { cookies: clearSession() });
});
