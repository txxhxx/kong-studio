// 검토와 승인본 가져오기. 권한과 상태는 DB(review_version)가 한 번에 본다.
import { createHash } from 'node:crypto';
import { admin, Problem } from './supabase.mjs';
import { key, must, publish, store, validId } from './versions.mjs';

const sha = (data) => createHash('sha256').update(data).digest('hex');
const ACTIONS = ['submit', 'approve', 'reject', 'comment'];
const WHY = {
  KK400: [400, '이유나 의견을 적어 주세요.'], KK403: [403, '이 버전에 할 수 없는 일이에요. 자기가 만든 버전은 다른 검토자가 승인해야 해요.'],
  KK404: [404, '없는 버전이거나 볼 권한이 없어요.'], KK409: [409, '그사이 이 버전의 상태가 바뀌었어요. 다시 확인해 주세요.', { stale: true }],
};

/** 검토 요청, 승인, 돌려보내기, 의견 → { status } */
export async function review({ id, number, action, body = '' }, me) {
  if (!validId(id) || !Number.isInteger(number) || number < 1 || number > 999999999 || !ACTIONS.includes(action) || typeof body !== 'string' || /\0/.test(body)) throw new Problem(400, '요청 형식이 맞지 않아요.');
  if (body.length > 4000) throw new Problem(400, '의견은 4000자까지 적을 수 있어요.');
  const { data, error } = await admin().rpc('review_version', { p_theme: id, p_number: number, p_user: me.id, p_action: action, p_body: body.trim() });
  if (WHY[error?.code]) throw new Problem(...WHY[error.code]);
  if (error) throw error;
  if (action !== 'approve') return { status: data };
  // 승인은 이미 됐다. 공개에 실패해도 되돌리지 않고, 화면에서 다시 공개할 수 있게 알려 준다
  try { await publish(id, number); return { status: data, published: true }; }
  catch (e) { console.error('[publish]', e.message); return { status: data, published: false }; }
}

/** 가장 새로운 승인본. 없으면 null. 저장소로 가져오는 tools/pull-theme.mjs만 쓴다 (secret 키로 읽는다)
 *  known: 지금 저장소의 묶음 { json, code, assets }가 이 테마의 버전 가운데 하나인지 */
export async function approved(id, now) {
  const db = admin();
  const versions = must(await db.from('theme_versions').select('id, number, status, values_json, code').eq('theme_id', id).order('number', { ascending: false }));
  const v = versions.find((x) => x.status === 'approved');
  if (!v) return null;
  const [assets, reviews, people] = (await Promise.all([
    db.from('theme_assets').select('path, sha256').eq('version_id', v.id).order('path'),
    db.from('theme_reviews').select('author_id').eq('version_id', v.id).eq('decision', 'approve'), db.from('profiles').select('id, display_name'),
  ])).map(must);
  // 에셋만 고친 것도 저장소에만 있는 수정이다
  const list = (all) => all.map((a) => `${a.path} ${a.sha256}`).sort().join('\n'), mine = now && list(now.assets.map((a) => ({ path: a.path, sha256: sha(a.data) })));
  const same = now ? versions.filter((x) => x.values_json === now.json && x.code === now.code) : [];
  const known = !now || (await Promise.all(same.map(async (x) => list(must(await db.from('theme_assets').select('path, sha256').eq('version_id', x.id)))))).includes(mine);
  const files = await Promise.all(assets.map(async (a) => {
    const data = Buffer.from(await must(await store().download(key(id, a))).arrayBuffer());
    if (sha(data) !== a.sha256) throw new Error(`${a.path}: 저장된 파일이 승인한 내용과 달라요. 가져오지 않았어요.`);
    return { path: a.path, data };
  }));
  return {
    number: v.number, json: v.values_json, code: v.code, assets: files, latest: versions[0].number,
    by: people.find((p) => p.id === reviews[0]?.author_id)?.display_name ?? '',
    known,
  };
}
