// 협업 테마의 업로드와 버전. 올라온 코드는 글로만 다루고 절대 실행하지 않는다.
// 에셋은 브라우저가 서명 주소로 Storage에 바로 올린다 (배포판 API의 본문은 4.5MB까지다). 저장할 때 서버가 받아서 내용을 확인한다.
import { createHash } from 'node:crypto';
import path from 'node:path';
import { isPart, partName, partObj } from '../studio/parts.js';
import { checkPackage, LIMITS } from './package.mjs';
import { apply, first, number as partNumbers, readParts } from './parts.mjs';
import { admin, Problem } from './supabase.mjs';
import { themeIds } from './themes.mjs';

const BUCKET = 'theme-assets', PUBLIC = 'theme-public', READ_SECONDS = 600, YEAR = '31536000';
export const must = ({ data, error }) => { if (error) throw error; return data; };
export const store = () => admin().storage.from(BUCKET);
const cdn = () => admin().storage.from(PUBLIC);
// 이름이 내용의 해시라서 같은 파일은 한 번만 올라가고, 한 번 확인한 파일은 바뀌지 않는다
export const key = (id, a) => `${id}/${a.sha256}${path.extname(a.path)}`;

export const validId = (id) => typeof id === 'string' && id.length <= 40 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(id);
function assetList(id, list) {
  if (!Array.isArray(list) || list.length > LIMITS.files) throw new Problem(400, `에셋은 ${LIMITS.files}개까지 올릴 수 있어요.`);
  const seen = new Set();
  for (const a of list) {
    const m = typeof a?.path === 'string' && /^assets\/([a-z0-9-]+)\/[a-z0-9][a-z0-9-]*\.(?:png|jpg|webp|wav)$/.exec(a.path);
    if (!m || m[1] !== id) throw new Problem(400, '에셋은 png·jpg·webp·wav만 올릴 수 있고, 이름은 소문자·숫자·하이픈이어야 해요.');
    if (seen.has(a.path) || typeof a.sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(a.sha256)) throw new Problem(400, '요청 형식이 맞지 않아요.');
    seen.add(a.path);
  }
  return list.map(({ path: p, sha256 }) => ({ path: p, sha256 }));
}

/** 이 사람이 이 id에 버전을 올릴 수 있는지. 저장할 때 DB(add_version)가 한 번 더 본다 */
async function writable(id, me) {
  if (!validId(id)) throw new Problem(400, 'id는 소문자·숫자·하이픈으로 40자까지 쓸 수 있어요.');
  const db = admin(), theme = must(await db.from('themes').select('owner_id').eq('id', id).maybeSingle());
  if (me.role === 'admin') return;
  if (!theme) {
    // 정식 테마의 id를 아무나 먼저 차지하지 못하게 한다
    if (themeIds(path.join(import.meta.dirname, '../themes')).includes(id)) throw new Problem(403, '스튜디오에 이미 있는 테마예요. 관리자가 먼저 올린 뒤 편집자로 넣어 줘야 해요.');
    return;
  }
  if (theme.owner_id === me.id) return;
  if (!must(await db.from('theme_members').select('user_id').eq('theme_id', id).eq('user_id', me.id).maybeSingle())) throw new Problem(403, '이 테마를 고칠 권한이 없어요. 새 테마라면 다른 id를 써 주세요.');
}

/** 아직 없는 에셋의 업로드 주소 → { uploads: [{ path, url }] } */
export async function start({ id, assets }, me) {
  await writable(id, me);
  const list = assetList(id, assets), uploads = [], asked = new Set();
  await Promise.all(list.map(async (a) => {
    const k = key(id, a);
    if (asked.has(k)) return;
    asked.add(k);
    const { data, error } = await store().createSignedUploadUrl(k);
    if (!error) uploads.push({ path: a.path, url: data.signedUrl });
    else if (!duplicate(error)) throw error; // 이미 있는 파일은 다시 올리지 않는다
  }));
  return { uploads };
}
const duplicate = (e) => String(e.statusCode ?? e.status) === '409' || /already exists/i.test(e.message);

async function fetchAsset(id, a) {
  const { data, error } = await store().download(key(id, a));
  if (error) {
    if ([400, 404].includes(Number(error.status ?? error.originalError?.status))) throw new Problem(409, `${path.basename(a.path)}이(가) 다 올라가지 않았어요. 다시 저장해 주세요.`);
    throw error;
  }
  const buf = Buffer.from(await data.arrayBuffer());
  if (createHash('sha256').update(buf).digest('hex') !== a.sha256) {
    await store().remove([key(id, a)]); // 이름과 내용이 다른 파일이 자리를 차지하지 않게 한다
    throw new Problem(409, `${path.basename(a.path)}이(가) 잘못 올라갔어요. 다시 저장해 주세요.`);
  }
  return { path: a.path, data: buf };
}

/** 검사를 통과하면 새 버전으로 저장한다 → { number, warnings } */
export async function save({ id, seen, base, json, code, assets, note = '' }, me) {
  await writable(id, me);
  const whole = (n) => n === null || (Number.isInteger(n) && n > 0);
  if (typeof json !== 'string' || typeof code !== 'string' || typeof note !== 'string' || !whole(seen) || !whole(base) || (base ?? 0) > (seen ?? 0)) throw new Problem(400, '요청 형식이 맞지 않아요.');
  if (note.length > 2000) throw new Problem(400, '메모는 2000자까지 적을 수 있어요.');
  if (/\0/.test(json + code + note)) throw new Problem(400, '파일에 글이 아닌 내용이 있어요.');
  const files = await Promise.all(assetList(id, assets).map(async (a) => ({ ...a, ...await fetchAsset(id, a) })));
  const was = seen === null ? null : await snapshot(id);
  if ((was?.number ?? null) !== seen) throw stale();
  return add(id, me, { seen, base, whole: { json, code, assets: files }, was, note });
}
const stale = () => new Problem(409, '그사이 다른 사람이 새 버전을 올렸어요. 버전 목록을 확인하고 다시 저장해 주세요.', { stale: true });

/** 검사하고 새 버전 하나를 넣는다. assets에는 data(방금 받은 것)나 size(이미 확인한 것)가 있다 */
async function add(id, me, { seen, base, whole, was, note }) {
  const { json, code, assets: files } = whole;
  const { errors, warnings } = checkPackage({ id, json, code, assets: files });
  if (errors.length) throw new Problem(422, '규격에 맞지 않아 저장하지 않았어요. 아래를 고쳐 주세요.', { errors, warnings });
  const parts = partNumbers(id, whole, was);
  const { data, error } = await admin().rpc('add_version', {
    p_theme: id, p_user: me.id, p_seen: seen, p_base: base, p_json: json, p_code: code, p_checks: { warnings }, p_note: note.trim(),
    p_assets: files.map((f) => ({ path: f.path, sha256: f.sha256, size: f.data?.length ?? f.size })), p_parts: parts,
  });
  if (error?.code === 'KK403') throw new Problem(403, '이 테마를 고칠 권한이 없어요.');
  if (error?.code === 'KK409') throw stale();
  if (error) throw error;
  return { number: data, parts: count(parts), warnings };
}
const count = (parts) => Object.fromEntries(Object.entries(parts).map(([p, x]) => [p, x.n]));

/* ---------- 항목 하나만 저장하고 되돌리기 ---------- */
// 저장된 한 버전. number가 없으면 최신. 권한은 부르는 쪽(writable)이 먼저 본다
async function snapshot(id, number = null) {
  const db = admin(), q = db.from('theme_versions').select('id, number, values_json, code, parts').eq('theme_id', id);
  const v = must(await (number === null ? q.order('number', { ascending: false }).limit(1) : q.eq('number', number)))[0];
  if (!v) throw new Problem(404, '없는 버전이거나 볼 권한이 없어요.');
  const assets = must(await db.from('theme_assets').select('path, sha256, size').eq('version_id', v.id).order('path'));
  return { number: v.number, parts: v.parts, whole: { json: v.values_json, code: v.code, assets } };
}
// 다른 항목이 동시에 저장되면 최신 버전 위에 다시 얹는다. 같은 항목이면 apply가 멈춘다
async function onLatest(id, me, note, change) {
  for (let tries = 0; ; tries++) {
    const was = await snapshot(id), whole = apply(id, was, await change(was));
    try { return await add(id, me, { seen: was.number, base: was.number, whole, was, note }); }
    catch (e) { if (!e.more?.stale || tries >= 4) throw e; }
  }
}
function memo(note) {
  if (typeof note !== 'string' || /\0/.test(note)) throw new Problem(400, '요청 형식이 맞지 않아요.');
  if (note.length > 2000) throw new Problem(400, '메모는 2000자까지 적을 수 있어요.');
  return note;
}
/** 항목 하나를 새 버전으로 → { number, parts, warnings }. seen은 고치기 시작할 때 본 그 항목의 번호 */
export async function savePart({ id, part, seen, values, code, assets, note = '' }, me) {
  await writable(id, me); memo(note);
  if (!values || typeof values !== 'object' || Array.isArray(values) || typeof code !== 'string' || /\0/.test(code)) throw new Problem(400, '요청 형식이 맞지 않아요.');
  const list = assetList(id, assets), got = new Map();
  return onLatest(id, me, note, async (was) => {
    const known = new Map(was.whole.assets.map((a) => [key(id, a), a.size]));
    const files = await Promise.all(list.map(async (a) => {
      const k = key(id, a);
      if (known.has(k)) return { ...a, size: known.get(k) }; // 앞 버전에 있는 파일은 이미 확인했다
      if (!got.has(k)) got.set(k, (await fetchAsset(id, a)).data);
      return { ...a, data: got.get(k) };
    }));
    return { part, seen, next: { values, code, assets: files } };
  });
}
/** 항목 하나를 예전 버전(from)의 모습으로. 나머지 항목은 그대로 두고 새 버전을 만든다 */
export async function restorePart({ id, part, from, seen, note = '' }, me) {
  await writable(id, me); memo(note);
  if (!isPart(part) || !Number.isInteger(from) || from < 1) throw new Problem(400, '요청 형식이 맞지 않아요.');
  const old = await snapshot(id, from), name = old.parts ? `v${old.parts[part].n}` : `테마 v${from}`; // 항목 번호가 없던 때의 버전은 테마 버전으로 부른다
  return onLatest(id, me, note.trim() || `${partObj(part)} ${name}의 모습으로 되돌림`, () => ({ part, seen, next: readParts(id, old.whole)[part] }));
}

/** 승인한 버전의 에셋을 공개 버킷에 복사한다. 이름이 내용의 해시라 한 번 올린 파일은 바뀌지 않고, 오래 캐시해도 된다.
 *  다 올라간 뒤에만 published를 켠다. 여러 번 불러도 된다 */
export async function publish(id, number) {
  const db = admin(), v = must(await db.from('theme_versions').select('id, status, published').eq('theme_id', id).eq('number', number).maybeSingle());
  if (!v) throw new Problem(404, '없는 버전이에요.');
  if (v.status !== 'approved') throw new Problem(409, '승인한 버전만 공개할 수 있어요.');
  if (v.published) return;
  const assets = must(await db.from('theme_assets').select('path, sha256').eq('version_id', v.id));
  await Promise.all(assets.map(async (a) => {
    const { data } = await fetchAsset(id, a);
    const { error } = await cdn().upload(key(id, a), data, { contentType: TYPES[path.extname(a.path)], cacheControl: YEAR });
    if (error && !duplicate(error)) throw error;
  }));
  must(await db.from('theme_versions').update({ published: true }).eq('id', v.id));
}
const TYPES = { '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.wav': 'audio/wav' };

/* ---------- 읽기: 로그인한 사람의 권한(db)으로 읽어 RLS가 거른다 ---------- */
export async function list(db, me) {
  const [themes, members, versions, people] = (await Promise.all([
    db.from('themes').select('id, owner_id'), db.from('theme_members').select('theme_id, user_id'),
    db.from('theme_versions').select('theme_id, number, status, created_at').order('created_at', { ascending: false }), db.from('profiles').select('id, display_name'),
  ])).map(must);
  const name = new Map(people.map((p) => [p.id, p.display_name])), last = new Map();
  for (const v of versions) if (!last.has(v.theme_id)) last.set(v.theme_id, v);
  return themes.map((t) => ({
    id: t.id, owner: name.get(t.owner_id) ?? '', number: last.get(t.id)?.number ?? null, saved_at: last.get(t.id)?.created_at ?? null,
    waiting: versions.filter((v) => v.theme_id === t.id && v.status === 'submitted').map((v) => v.number).sort((a, b) => a - b),
    joined: t.owner_id === me.id || members.some((m) => m.theme_id === t.id && m.user_id === me.id),
  })).sort((a, b) => String(b.saved_at).localeCompare(String(a.saved_at)));
}

export async function detail(db, me, id) {
  const theme = must(await db.from('themes').select('id, owner_id').eq('id', id).maybeSingle());
  if (!theme) throw new Problem(404, '없는 테마이거나 볼 권한이 없어요.');
  const [members, versions, people] = (await Promise.all([
    db.from('theme_members').select('user_id').eq('theme_id', id),
    db.from('theme_versions').select('number, base_number, status, checks, note, created_by, created_at, parts, published').eq('theme_id', id).order('number', { ascending: false }),
    db.from('profiles').select('id, display_name, active'),
  ])).map(must);
  const who = (uid) => { const p = people.find((x) => x.id === uid); return { id: uid, name: p?.display_name ?? '' }; };
  const editors = members.map((m) => who(m.user_id)), manage = theme.owner_id === me.id || me.role === 'admin';
  return {
    id, owner: who(theme.owner_id), editors, manage, editable: manage || editors.some((e) => e.id === me.id), reviewer: ['reviewer', 'admin'].includes(me.role),
    people: manage ? people.filter((p) => p.active && p.id !== theme.owner_id && !editors.some((e) => e.id === p.id)).map((p) => who(p.id)) : [],
    versions: versions.map(({ created_by, checks, parts, ...v }) => ({ ...v, parts: parts && count(parts), author: who(created_by).name, approvable: created_by !== me.id || me.role === 'admin', warnings: checks?.warnings ?? [] })),
  };
}

/** 최신 버전의 번호만. 작업 화면이 몇 초마다 물어보므로 가볍게 둔다 */
export async function head(db, id) {
  const v = must(await db.from('theme_versions').select('number, parts').eq('theme_id', id).order('number', { ascending: false }).limit(1))[0];
  if (!v) throw new Problem(404, '없는 테마이거나 볼 권한이 없어요.');
  return { number: v.number, parts: v.parts && count(v.parts) };
}

/** 한 버전의 파일과 검토 기록. 에셋은 잠깐만 열리는 주소로 준다 */
export async function contents(db, id, number) {
  const v = must(await db.from('theme_versions').select('id, values_json, code, parts, published').eq('theme_id', id).eq('number', number).maybeSingle());
  if (!v) throw new Problem(404, '없는 버전이거나 볼 권한이 없어요.');
  const [assets, reviews, people] = (await Promise.all([
    db.from('theme_assets').select('path, sha256, size').eq('version_id', v.id).order('path'),
    db.from('theme_reviews').select('author_id, decision, body, created_at').eq('version_id', v.id).order('created_at'), db.from('profiles').select('id, display_name'),
  ])).map(must);
  // 승인본은 주소가 늘 같은 공개 CDN에서, 작업 중인 것은 잠깐만 열리는 주소로 받는다
  const urls = !assets.length ? [] : v.published ? assets.map((a) => ({ signedUrl: cdn().getPublicUrl(key(id, a)).data.publicUrl })) : must(await store().createSignedUrls(assets.map((a) => key(id, a)), READ_SECONDS));
  return { json: v.values_json, code: v.code, parts: count(v.parts ?? first(id, { json: v.values_json, code: v.code, assets })), assets: assets.map((a, i) => ({ ...a, url: urls[i].signedUrl })), reviews: reviews.map(({ author_id, ...r }) => ({ ...r, author: people.find((p) => p.id === author_id)?.display_name ?? '' })) };
}

export async function setEditor({ id, user, on }, me) {
  if (!validId(id) || typeof user !== 'string' || !/^[0-9a-f-]{36}$/.test(user) || typeof on !== 'boolean') throw new Problem(400, '요청 형식이 맞지 않아요.');
  const db = admin(), theme = must(await db.from('themes').select('owner_id').eq('id', id).maybeSingle());
  if (!theme || (theme.owner_id !== me.id && me.role !== 'admin')) throw new Problem(403, '테마를 만든 사람과 관리자만 편집자를 바꿀 수 있어요.');
  if (!on) return void must(await db.from('theme_members').delete().eq('theme_id', id).eq('user_id', user));
  if (user === theme.owner_id || !must(await db.from('profiles').select('id').eq('id', user).eq('active', true).maybeSingle())) throw new Problem(400, '편집자로 넣을 수 없는 사람이에요.');
  must(await db.from('theme_members').upsert({ theme_id: id, user_id: user }, { onConflict: 'theme_id,user_id', ignoreDuplicates: true }));
}
