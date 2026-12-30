// 구성원 초대와 관리. secret 키로 움직이므로 부르는 쪽(api/members.mjs, tools/invite.mjs)이 권한을 확인한다.
import { admin, Problem } from './supabase.mjs';

export const ROLES = ['creator', 'reviewer', 'admin'];
const must = ({ data, error }) => { if (error) throw error; return data; };

/** 초대 링크를 만든다. 메일은 보내지 않고, 관리자가 링크를 직접 전한다. 링크는 한 번만 쓸 수 있다.
 *  이미 계정이 있으면 역할과 이름은 그대로 두고 로그인 링크를 새로 만든다 */
export async function invite({ email, name, role }) {
  const db = admin();
  let type = 'invite', r = await db.auth.admin.generateLink({ type, email });
  if (r.error?.code === 'email_exists') { type = 'magiclink'; r = await db.auth.admin.generateLink({ type, email }); }
  const { user, properties } = must(r);
  must(await db.from('profiles').upsert({ id: user.id, display_name: name, role }, { onConflict: 'id', ignoreDuplicates: true }));
  const profile = must(await db.from('profiles').select('display_name, role, active').eq('id', user.id).single());
  if (!profile.active) throw new Problem(409, '내보낸 사람이에요. 목록에서 먼저 되돌려 주세요.');
  // #뒤의 값은 서버 기록이나 다른 사이트로 전해지지 않는다
  return { link: `/team.html#token_hash=${properties.hashed_token}&type=${type}`, existing: type === 'magiclink', profile };
}

export async function members() {
  const db = admin(), users = new Map();
  for (let page = 1; ; page++) {
    const { users: got } = must(await db.auth.admin.listUsers({ page, perPage: 200 }));
    for (const u of got) users.set(u.id, u);
    if (got.length < 200) break;
  }
  const rows = must(await db.from('profiles').select('id, display_name, role, active').order('created_at'));
  return rows.map((p) => ({ ...p, email: users.get(p.id)?.email ?? '', joined: !!users.get(p.id)?.last_sign_in_at }));
}

export async function update(id, change) {
  const rows = must(await admin().from('profiles').update(change).eq('id', id).select('id'));
  if (!rows.length) throw new Problem(404, '없는 구성원이에요.');
}
