// Claude Code에서 스튜디오의 테마를 항목별로 고치는 도구. 원본은 Supabase에 있고, .kong/<id>/는 고치는 동안 쓰는 임시 사본이다.
// Claude API 키도 Supabase 키도 쓰지 않는다. 스튜디오에 로그인한 사람의 권한으로만 움직인다.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { blocks, format, PART_IDS, partName, partObj, split, steps } from '../studio/parts.js';
import { readPackage } from '../server/package.mjs';
import { markParts } from './mark-parts.mjs';

const HELP = `쓰는 법: node tools/kong.mjs <명령>
  login <코드> [스튜디오 주소]      협업 계정 화면의 "Claude Code 연결"에서 만든 일회용 코드로 로그인
  logout                          이 컴퓨터의 로그인을 지우기
  list                            볼 수 있는 테마
  open <id>                       최신 버전을 .kong/<id>/에 항목별 파일로 받기 (고친 항목은 덮지 않음)
  status <id>                     고친 항목과 스튜디오에 새로 올라온 항목
  push <id> [항목…] -m "메모"      고친 항목을 새 버전으로 저장
  history <id> [항목]              버전 기록
  restore <id> <항목> <항목 버전>   그 항목만 예전 모습으로 되돌린 새 버전 만들기 (기록에 "테마 v3"으로 나오면 t3)
  discard <id> <항목>              올리지 않은 수정을 버리고 최신으로 다시 받기
  import <id> -m "메모"            저장소의 themes/<id>.*와 assets/<id>/를 테마 전체의 새 버전으로 올리기
항목: ${PART_IDS.map((p) => `${p}(${partName(p)})`).join(', ')}`;

const ROOT = path.join(import.meta.dirname, '..'), WORK = process.env.KONG_WORK || path.join(ROOT, '.kong');
const HOME = process.env.KONG_HOME || path.join(os.homedir(), '.config/kong-studio'), SESSION = path.join(HOME, 'session.json');
const SITE = 'https://kong-studio-chi.vercel.app';
const sha = (b) => createHash('sha256').update(b).digest('hex');
const die = (msg) => { throw new Error(msg); };
const validId = (id) => (typeof id === 'string' && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(id) && id.length <= 40 ? id : die('테마 id를 적어 주세요 (소문자·숫자·하이픈).'));
const validPart = (p) => (PART_IDS.includes(p) ? p : die(`모르는 항목이에요: ${p}\n쓸 수 있는 항목: ${PART_IDS.join(', ')}`));

/* ---------- 로그인과 요청 ---------- */
const load = () => { try { return JSON.parse(fs.readFileSync(SESSION, 'utf8')); } catch { return null; } };
function store(s) { fs.mkdirSync(HOME, { recursive: true, mode: 0o700 }); fs.writeFileSync(SESSION, JSON.stringify(s), { mode: 0o600 }); fs.chmodSync(SESSION, 0o600); }
async function call(url, method = 'GET', body, s = load()) {
  if (!s) die('먼저 로그인해 주세요. 스튜디오의 협업 계정 화면에서 "Claude Code 연결"을 눌러 코드를 받으세요.');
  const res = await fetch(s.site + url, { method, redirect: 'error', headers: { Cookie: Object.entries(s.cookies).map(([k, v]) => `${k}=${v}`).join('; '), ...(body && { 'Content-Type': 'application/json' }) }, body: body && JSON.stringify(body) })
    .catch(() => die(`스튜디오에 연결하지 못했어요: ${s.site}`));
  let changed = false;
  for (const c of res.headers.getSetCookie()) {
    const [, k, v] = /^([\w-]+)=([^;]*)/.exec(c) ?? [];
    if (k) { changed = true; if (v) s.cookies[k] = v; else delete s.cookies[k]; }
  }
  if (changed) store(s); // 새로 받은 세션을 남기지 않으면 다음에 로그인이 풀린다
  const o = await res.json().catch(() => null);
  if (!res.ok || !o) throw Object.assign(new Error([o?.message ?? `스튜디오가 답하지 않았어요 (${res.status}).`, ...(o?.errors ?? []).map((e) => `  - ${e}`)].join('\n')), { data: o ?? {} });
  if (o.state === 'off') die(o.message);
  return o;
}
function site(v) {
  const u = new URL(v);
  if (u.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(u.hostname)) die('스튜디오 주소는 https여야 해요.');
  return u.origin;
}
const api = (id, more = '') => call(`/api/themes?id=${id}${more}`);

/* ---------- 임시 사본: <항목>.json, <항목>.js, assets/, .state.json ---------- */
const at = (id, ...f) => path.join(WORK, id, ...f);
const state = (id) => { try { return JSON.parse(fs.readFileSync(at(id, '.state.json'), 'utf8')); } catch { return null; } };
const text = (f) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null);
const assetPath = (id, name) => `assets/${id}/${name}`;
const mentions = (s, name) => new RegExp(`(?<![\\w-])${name.replaceAll('.', '\\.')}(?![\\w-])`).test(s);

/** 사본에서 읽은 항목 { values, code, assets, text }. 에셋은 받을 때 그 항목의 것이던 파일과, 그 항목이 이름을 부르는 새 파일이다 */
function local(id, part, st) {
  const json = text(at(id, `${part}.json`)) ?? die(`${part}.json이 없어요. discard ${id} ${part}로 다시 받으세요.`), code = text(at(id, `${part}.js`)) ?? '';
  let values;
  try { values = JSON.parse(json); } catch (e) { die(`${part}.json을 읽지 못했어요: ${e.message}`); }
  const dir = at(id, 'assets'), have = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => !f.startsWith('.')) : [];
  const owner = new Map(Object.entries(st.parts).flatMap(([p, x]) => x.assets.map((a) => [a.path.split('/').pop(), p])));
  const mine = have.filter((f) => (owner.has(f) ? owner.get(f) === part : mentions(json + code, f) || (part === 'mascot' && f === `${id}.png`))).sort();
  return { values, code, text: json, assets: mine.map((f) => ({ path: assetPath(id, f), sha256: sha(fs.readFileSync(path.join(dir, f))) })) };
}
const print = (p) => sha(JSON.stringify([p.text, p.code, p.assets.map((a) => `${a.path} ${a.sha256}`).sort()]));
const dirty = (id, st) => PART_IDS.filter((p) => { try { return print(local(id, p, st)) !== st.parts[p].print; } catch { return true; } });
function strays(id, st) {
  const dir = at(id, 'assets'), known = new Set(Object.values(st.parts).flatMap((x) => x.assets.map((a) => a.path.split('/').pop())));
  const all = PART_IDS.map((p) => (text(at(id, `${p}.json`)) ?? '') + (text(at(id, `${p}.js`)) ?? '')).join('\n');
  return fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => !f.startsWith('.') && !known.has(f) && !mentions(all, f)) : [];
}

/** 최신 버전을 받는다. keep에 든 항목은 고치던 것이라 그대로 둔다 */
async function checkout(id, keep = []) {
  const { number } = await api(id, '&head=1'), v = await api(id, `&number=${number}`), parts = split(id, v), old = state(id), st = { number, parts: {} };
  fs.mkdirSync(at(id, 'assets'), { recursive: true });
  for (const p of PART_IDS) {
    if (keep.includes(p) && old) { st.parts[p] = old.parts[p]; continue; }
    for (const a of old?.parts[p].assets ?? []) if (!parts[p].assets.some((x) => x.path === a.path)) fs.rmSync(at(id, 'assets', path.basename(a.path)), { force: true });
    fs.writeFileSync(at(id, `${p}.json`), `${format(parts[p].values)}\n`);
    if (parts[p].code) fs.writeFileSync(at(id, `${p}.js`), parts[p].code); else fs.rmSync(at(id, `${p}.js`), { force: true });
    await Promise.all(parts[p].assets.map(async (a) => {
      const to = at(id, 'assets', path.basename(a.path));
      if (fs.existsSync(to) && sha(fs.readFileSync(to)) === a.sha256) return;
      const res = await fetch(v.assets.find((x) => x.path === a.path).url);
      if (!res.ok) die(`${path.basename(a.path)}을(를) 받지 못했어요.`);
      const data = Buffer.from(await res.arrayBuffer());
      if (sha(data) !== a.sha256) die(`${path.basename(a.path)}의 내용이 저장된 것과 달라요.`);
      fs.writeFileSync(to, data);
    }));
    st.parts[p] = { n: v.parts[p], assets: parts[p].assets.map(({ path: f, sha256 }) => ({ path: f, sha256 })) };
  }
  for (const p of PART_IDS) if (!keep.includes(p)) st.parts[p].print = print(local(id, p, st));
  fs.writeFileSync(at(id, '.state.json'), JSON.stringify(st));
  return st;
}
const TYPE = { '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.wav': 'audio/wav' };
async function upload(id, assets, read) {
  const { uploads } = await call('/api/themes', 'POST', { start: { id, assets } });
  await Promise.all(uploads.map(async (u) => {
    const res = await fetch(u.url, { method: 'PUT', headers: { 'Content-Type': TYPE[path.extname(u.path)] }, body: read(u.path) }), o = res.ok ? {} : await res.json().catch(() => ({}));
    if (!res.ok && res.status !== 409 && String(o.statusCode) !== '409') die(`${path.basename(u.path)}을(를) 올리지 못했어요.`);
  }));
}
const need = (id) => state(id) ?? die(`먼저 받아 주세요: node tools/kong.mjs open ${id}`);
const view = (id) => `${load().site}/work.html#${id}`;

/* ---------- 명령 ---------- */
const COMMANDS = {
  async login([code, where = SITE]) {
    if (!code) die('협업 계정 화면에서 만든 코드를 적어 주세요.');
    const s = { site: site(where), cookies: {} };
    await call('/api/auth', 'POST', { token: code, type: 'magiclink' }, s);
    const me = await call('/api/auth', 'GET', undefined, s);
    if (me.state !== 'in') die('협업에 참여할 권한이 없는 계정이에요.');
    console.log(`${me.profile.display_name}님으로 연결했어요: ${s.site}`);
  },
  async logout() { if (load()) await call('/api/auth', 'DELETE').catch(() => {}); fs.rmSync(SESSION, { force: true }); console.log('이 컴퓨터의 로그인을 지웠어요.'); },
  async list() { for (const t of (await call('/api/themes')).themes) console.log(`${t.id}  v${t.number ?? '-'}  만든 사람 ${t.owner}${t.joined ? '  참여 중' : ''}`); },
  async open([id]) {
    validId(id);
    const was = state(id), keep = was ? dirty(id, was) : [], st = await checkout(id, keep);
    console.log(`${id} v${st.number} → ${path.relative(process.cwd(), at(id)) || '.'}/`);
    for (const p of PART_IDS) console.log(`  ${p.padEnd(7)} v${st.parts[p].n}  ${partName(p)}${fs.existsSync(at(id, `${p}.js`)) ? `  (${p}.json, ${p}.js)` : `  (${p}.json)`}${keep.includes(p) ? '  ← 올리지 않은 수정이 있어 그대로 둠' : ''}`);
    console.log(`미리보기: ${view(id)}`);
  },
  async status([id]) {
    validId(id);
    const st = need(id), now = await api(id, '&head=1'), mine = dirty(id, st), v = now.parts ?? {};
    const theirs = PART_IDS.filter((p) => v[p] > st.parts[p].n);
    console.log(mine.length ? `고친 항목: ${mine.join(', ')}` : '고친 항목이 없어요.');
    if (theirs.length) console.log(`스튜디오에 새로 올라온 항목: ${theirs.map((p) => `${p} v${v[p]}`).join(', ')} (open으로 받기)`);
    for (const p of mine.filter((x) => theirs.includes(x))) console.log(`주의: ${p}은(는) 양쪽에서 고쳤어요.`);
    for (const f of strays(id, st)) console.log(`주의: assets/${f}을(를) 부르는 항목이 없어 올라가지 않아요.`);
  },
  async push([id, ...want], note) {
    validId(id); want.forEach(validPart);
    const st = need(id), mine = dirty(id, st), list = want.length ? want : mine;
    if (!list.length) return console.log('고친 항목이 없어요.');
    // 공통에 새 자리를 만들고 그 항목을 채우는 일이 있어 공통을 먼저 올린다
    for (const p of [...list].sort((a, b) => (b === 'common') - (a === 'common'))) {
      const now = local(id, p, st);
      await upload(id, now.assets.filter((a) => !st.parts[p].assets.some((x) => x.path === a.path && x.sha256 === a.sha256)), (f) => fs.readFileSync(at(id, 'assets', path.basename(f))));
      let r;
      try { r = await call('/api/themes', 'POST', { part: { id, part: p, seen: st.parts[p].n, values: now.values, code: now.code, assets: now.assets, note } }); }
      catch (e) { if (e.data?.stale) e.message += `\n내 수정은 .kong/${id}/에 남아 있어요. 다른 곳에 옮겨 두고 discard ${id} ${p}로 새 내용을 받은 뒤 다시 적용하세요.`; throw e; }
      st.parts[p] = { n: r.parts[p], assets: now.assets, print: print(now) }; st.number = r.number;
      fs.writeFileSync(at(id, '.state.json'), JSON.stringify(st));
      console.log(`${partName(p)} v${r.parts[p]} 저장 (테마 v${r.number})`);
      for (const w of r.warnings) console.log(`  참고: ${w}`);
    }
    await checkout(id, dirty(id, st)); // 다른 사람이 고친 나머지 항목도 맞춘다
    for (const f of strays(id, st)) console.log(`주의: assets/${f}을(를) 부르는 항목이 없어 올라가지 않았어요.`);
    console.log(`미리보기: ${view(id)}`);
  },
  async history([id, part]) {
    validId(id); if (part) validPart(part);
    const { versions } = await api(id);
    const names = new Map(part && steps(versions, part).map((s) => [s.v, s.name]));
    versions.forEach((v, i) => {
      const before = versions[i + 1]?.parts, changed = PART_IDS.filter((p) => v.parts && v.parts[p] !== before?.[p]);
      if (part && !names.has(v)) return;
      console.log(`${part ? `${part} ${names.get(v)}  (테마 v${v.number})` : `v${v.number}  ${before ? changed.map((p) => `${p} v${v.parts[p]}`).join(', ') : '전체'}`}  ${v.author}  ${v.created_at.slice(0, 16).replace('T', ' ')} UTC  ${v.note.split('\n')[0]}`);
    });
  },
  async restore([id, part, n]) {
    validId(id); validPart(part);
    const { versions } = await api(id), want = /^t\d+$/.test(n) ? `테마 v${n.slice(1)}` : `v${n}`;
    const from = steps(versions, part).find((s) => (n?.[0] === 't' ? `테마 v${s.v.number}` : s.name) === want)?.v;
    if (!from) die(`${partName(part)} ${want}이(가) 없어요. history ${id} ${part}로 확인해 주세요.`);
    const st = state(id);
    if (st && dirty(id, st).includes(part)) die(`올리지 않은 ${partName(part)} 수정이 있어요. 먼저 push하거나 discard해 주세요.`);
    const r = await call('/api/themes', 'POST', { restore: { id, part, from: from.number, seen: versions[0].parts?.[part] ?? 1 } });
    console.log(`${partObj(part)} ${want}의 모습으로 되돌려 v${r.parts[part]}(으)로 저장했어요 (테마 v${r.number}).`);
    if (st) await checkout(id, dirty(id, st));
  },
  async discard([id, part]) {
    validId(id); validPart(part);
    const st = need(id);
    await checkout(id, dirty(id, st).filter((p) => p !== part));
    console.log(`${partObj(part)} 최신 내용으로 다시 받았어요.`);
  },
  async import([id], note) {
    validId(id);
    const p = readPackage(ROOT, id), code = markParts(p.code), assets = p.assets.map((a) => ({ path: a.path, sha256: sha(a.data) }));
    const seen = (await call('/api/themes')).themes.find((t) => t.id === id)?.number ?? null;
    await upload(id, assets, (f) => p.assets.find((a) => a.path === f).data);
    const r = await call('/api/themes', 'POST', { save: { id, seen, base: seen, json: p.json, code, assets, note: note || '저장소에서 가져옴' } });
    console.log(`${id} v${r.number} 올렸어요. 나눈 코드: ${[...blocks(code).keys()].join(', ') || '없음 (모두 공통)'}\n미리보기: ${view(id)}`);
  },
};

const args = process.argv.slice(2), m = args.findIndex((a) => a === '-m' || a === '--message'), note = m < 0 ? '' : args[m + 1] ?? '';
if (m >= 0) args.splice(m, 2);
const [name, ...rest] = args;
try {
  if (!Object.hasOwn(COMMANDS, name ?? '')) { console.log(HELP); process.exitCode = name && name !== 'help' ? 1 : 0; } else await COMMANDS[name](rest, note);
} catch (e) { console.error(e.code === 'ENOENT' ? `파일이 없어요: ${e.path}` : e.message); process.exitCode = 1; }
