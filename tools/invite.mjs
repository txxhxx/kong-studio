// 첫 관리자를 만들 때 쓴다 (그다음부터는 /team.html에서 초대한다). .env의 SUPABASE_* 값이 필요하다.
//   node tools/invite.mjs <이메일> <이름> [creator|reviewer|admin] [스튜디오 주소]
import path from 'node:path';
import { invite, ROLES } from '../server/members.mjs';
import { email as clean, enabled } from '../server/supabase.mjs';

try { process.loadEnvFile(path.join(import.meta.dirname, '../.env')); } catch { /* 환경 변수로 줄 수도 있다 */ }
const [address, name, role = 'creator', site = 'http://localhost:5173'] = process.argv.slice(2);
try {
  if (!enabled()) throw new Error('.env에 SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY를 넣어 주세요.');
  if (!name || !ROLES.includes(role)) throw new Error('쓰는 법: node tools/invite.mjs <이메일> <이름> [creator|reviewer|admin] [스튜디오 주소]');
  const { link, existing, profile } = await invite({ email: clean(address), name, role });
  console.log(`${existing ? '이미 있는 계정이라 로그인 링크를 새로 만들었어요' : '초대했어요'}: ${profile.display_name} (${profile.role})`);
  console.log(`한 번만 쓸 수 있는 링크예요. 본인에게만 전해 주세요.\n${new URL(link, site)}`);
} catch (e) { console.error(e.message); process.exitCode = 1; }
