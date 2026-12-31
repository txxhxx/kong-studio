// 승인된 협업 테마를 저장소로 가져온다: node tools/pull-theme.mjs <id>
// themes/<id>.json·js와 assets/<id>/만 바꾼다. 커밋과 PR은 사람이 내용을 보고 한다. .env의 SUPABASE_* 값이 필요하다.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { checkPackage, readPackage } from '../server/package.mjs';
import { approved } from '../server/reviews.mjs';
import { enabled } from '../server/supabase.mjs';
import { validId } from '../server/versions.mjs';

/** → { number, by, latest, changed: [경로], notes: [글] }. 문제가 있으면 아무것도 바꾸지 않고 던진다 */
export async function pull(root, id) {
  const map = JSON.parse(fs.readFileSync(path.join(root, 'themes/app-map.json'), 'utf8')), mine = map.find((m) => m.theme === id);
  if (mine?.source === 'app') throw new Error(`${id}은(는) 앱이 원본인 테마라서 여기로 가져오지 않아요.`);
  const at = [`themes/${id}.json`, `themes/${id}.js`, `assets/${id}`];
  if (execFileSync('git', ['status', '--porcelain', '--ignored', '--', ...at], { cwd: root, encoding: 'utf8' }).trim()) throw new Error(`${id}의 파일에 커밋하지 않은 변경이 있어요. 먼저 커밋하거나 되돌려 주세요.`);
  const has = at.slice(0, 2).every((f) => fs.existsSync(path.join(root, f))), now = has ? readPackage(root, id) : null;

  const v = await approved(id, now);
  if (!v) throw new Error(`${id}에는 승인된 버전이 없어요.`);
  const { errors, warnings } = checkPackage({ id, ...v }); // 승인한 뒤에 규격이 바뀌었을 수 있다
  if (errors.length) throw new Error(`v${v.number}이 지금 규격에 맞지 않아요.\n${errors.map((e) => `  - ${e}`).join('\n')}`);

  const files = new Map([[at[0], Buffer.from(v.json)], [at[1], Buffer.from(v.code)], ...v.assets.map((a) => [a.path, a.data])]), changed = [];
  for (const [f, data] of files) {
    const to = path.join(root, f);
    if (fs.existsSync(to) && fs.readFileSync(to).equals(data)) continue;
    fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, data); changed.push(f);
  }
  for (const a of now?.assets ?? []) if (!files.has(a.path)) { fs.rmSync(path.join(root, a.path)); changed.push(`${a.path} (지움)`); }

  const notes = warnings.map((w) => `참고: ${w}`);
  if (!v.known) notes.push('저장소에만 있던 수정이 있었어요. git diff에서 그 내용이 사라지지 않는지 꼭 확인해 주세요.');
  if (v.latest > v.number) notes.push(`더 새로운 v${v.latest}이 있지만 승인되지 않아서 v${v.number}을 가져왔어요.`);
  if (!mine) notes.push('새 테마예요. 앱에 넣을 때 themes/app-map.json에, 값을 매길 때 themes/prices.json에 적어 주세요.');
  return { number: v.number, by: v.by, changed, notes };
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === import.meta.filename) {
  const ROOT = path.join(import.meta.dirname, '..'), id = process.argv[2];
  try { process.loadEnvFile(path.join(ROOT, '.env')); } catch { /* 환경 변수로 줄 수도 있다 */ }
  try {
    if (!validId(id)) throw new Error('쓰는 법: node tools/pull-theme.mjs <id>');
    if (!enabled()) throw new Error('.env에 SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY를 넣어 주세요.');
    const { number, by, changed, notes } = await pull(ROOT, id);
    console.log(`${id} v${number} (승인: ${by || '알 수 없음'})`);
    console.log(changed.length ? changed.map((f) => `  ${f}`).join('\n') : '  저장소와 이미 같아요. 바뀐 파일이 없어요.');
    for (const n of notes) console.log(`· ${n}`);
    if (changed.length) console.log('\n스튜디오에서 이 테마를 열어 자동 검사를 한 뒤, 새 브랜치에서 커밋하고 PR을 열어 주세요.');
  } catch (e) { console.error(e.message); process.exitCode = 1; }
}
