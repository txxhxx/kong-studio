// /api/members — 구성원 관리. 관리자만 쓴다. 화면은 studio/team.html
// GET: { members: [{ id, display_name, role, active, email, joined }] }
// POST { invite: { email, name, role } }: 초대 링크 만들기. 이미 있는 사람이면 새 로그인 링크를 만든다 → { link }
// POST { update: { id, role?, active? } }: 역할 바꾸기, 내보내기와 되돌리기
import { body, email, json, member, Problem, route } from '../server/supabase.mjs';
import { invite, members, ROLES, update } from '../server/members.mjs';

async function boss(request) {
  const s = await member(request);
  if (s.profile.role !== 'admin') throw new Problem(403, '관리자만 할 수 있어요.');
  return s;
}

export const GET = route('members', async (request) => {
  await boss(request);
  return json({ members: await members() });
});

export const POST = route('members', async (request) => {
  const { profile } = await boss(request), b = await body(request);
  if (b.invite) {
    const name = typeof b.invite.name === 'string' ? b.invite.name.trim() : '';
    if (!name || name.length > 40) throw new Problem(400, '이름은 1~40자로 적어 주세요.');
    if (!ROLES.includes(b.invite.role)) throw new Problem(400, '요청 형식이 맞지 않아요.');
    return json(await invite({ email: email(b.invite.email), name, role: b.invite.role }));
  }
  const { id, role, active } = b.update ?? {};
  if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/.test(id) || (role === undefined && active === undefined) || (role !== undefined && !ROLES.includes(role)) || (active !== undefined && typeof active !== 'boolean')) throw new Problem(400, '요청 형식이 맞지 않아요.');
  if (id === profile.id) throw new Problem(400, '내 역할은 다른 관리자가 바꿀 수 있어요.'); // 관리자가 한 명도 남지 않는 일을 막는다
  await update(id, { ...(role !== undefined && { role }), ...(active !== undefined && { active }) });
  return json({ ok: true });
});
