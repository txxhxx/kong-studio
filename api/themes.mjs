// /api/themes — 협업 테마의 업로드와 버전. 화면은 studio/themes.html
// GET: 볼 수 있는 테마 { themes }   GET ?id=: 테마의 버전과 편집자   GET ?id=&number=: 그 버전의 파일과 검토 기록 { json, code, assets: [{ path, sha256, size, url }], reviews: [{ author, decision, body, created_at }] }
// POST { start: { id, assets: [{ path, sha256 }] } }: 아직 없는 에셋의 업로드 주소 { uploads }
// POST { save: { id, seen, base, json, code, assets, note } }: 검사하고 새 버전으로 저장. seen은 화면에서 본 최신 번호, base는 고치기 시작한 번호 (첫 버전이면 null)
// POST { editor: { id, user, on } }: 편집자 넣기와 빼기
// POST { review: { id, number, action: submit|approve|reject|comment, body } }: 검토 요청, 승인, 돌려보내기, 의견
import { body, json, member, Problem, route } from '../server/supabase.mjs';
import { review } from '../server/reviews.mjs';
import { contents, detail, list, save, setEditor, start, validId } from '../server/versions.mjs';

export const GET = route('themes', async (request) => {
  const { db, profile } = await member(request), q = new URL(request.url).searchParams, id = q.get('id'), number = q.get('number');
  if (id === null) return json({ themes: await list(db, profile) });
  if (!validId(id) || (number !== null && !/^[1-9]\d{0,8}$/.test(number))) throw new Problem(400, '요청 형식이 맞지 않아요.');
  return json(number === null ? await detail(db, profile, id) : await contents(db, id, Number(number)));
});

export const POST = route('themes', async (request) => {
  const { profile } = await member(request), b = await body(request);
  if (b.start) return json(await start(b.start, profile));
  if (b.save) return json(await save(b.save, profile));
  if (b.editor) { await setEditor(b.editor, profile); return json({ ok: true }); }
  if (b.review) return json(await review(b.review, profile));
  throw new Problem(400, '요청 형식이 맞지 않아요.');
});
