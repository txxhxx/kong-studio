// 협업 테마 화면. 주소의 #뒤가 테마 id고, 없으면 목록이다. 올린 코드는 이 화면에서 실행하지 않고 격리 미리보기에서만 실행한다.
{
const { $, say, call, busy } = window.Collab;
const STATUS = { draft: '작업 중', submitted: '검토 기다림', approved: '승인됨', rejected: '돌려보냄' };
const make = (tag, props = {}, ...kids) => { const el = Object.assign(document.createElement(tag), props); el.append(...kids); return el; };
const when = (t) => new Date(t).toLocaleString('ko-KR', { dateStyle: 'medium', timeStyle: 'short' });
const size = (n) => (n < 1e6 ? `${Math.max(1, Math.round(n / 1e3))}KB` : `${(n / 1e6).toFixed(1)}MB`);
const show = (...ids) => { for (const id of ['v-list', 'v-upload', 'v-versions', 'v-people']) $(id).hidden = !ids.includes(id); };
const url = (id, number) => `/api/themes?id=${encodeURIComponent(id)}${number ? `&number=${number}` : ''}`;
function problems(list = []) { $('errors').replaceChildren(...list.map((t) => make('li', { textContent: t }))); $('errors').hidden = !list.length; }

let theme = null;  // 서버가 준 테마 정보 (목록 화면에서는 null)
let base = null;   // 고치기 시작한 버전의 파일 { number, json, code, assets }
let picks = new Map(), dropped = new Set(); // 새로 고른 파일: 'json' | 'code' | 파일 이름 → { text } 또는 { file, sha256 }, 빼기로 한 에셋 이름

/* ---------- 목록과 테마 ---------- */
let turn = 0; // 화면을 빨리 옮겨도 늦게 온 답이 덮지 않게 한다
async function open(done = '') {
  const mine = ++turn, id = decodeURIComponent(location.hash.slice(1));
  if (id !== (theme?.id ?? '')) { picks.clear(); dropped.clear(); base = null; $('note').value = ''; problems(); }
  try {
    const s = await call('/api/auth');
    if (mine !== turn) return;
    if (s.state !== 'in') { show(); $('status').classList.remove('bad'); return $('status').replaceChildren(...(s.state === 'off' ? [s.message] : s.state === 'out' ? [make('a', { href: 'team.html', textContent: '협업 계정' }), '에서 먼저 로그인해 주세요.'] : ['협업에 참여할 권한이 없어요. 관리자에게 물어봐 주세요.'])); }
    if (!id) {
      const { themes } = await call('/api/themes');
      if (mine !== turn) return;
      theme = null; drawList(themes);
    } else {
      const t = await call(url(id));
      if (mine !== turn) return;
      theme = t; await drawTheme();
      if (mine !== turn) return;
    }
    say(done);
  } catch (e) { if (mine === turn) { if (!theme) show(); say(e.message, true); } }
}
function drawList(themes) {
  $('title').textContent = '협업 테마'; $('to-list').hidden = true; $('to-work').hidden = true;
  $('themes').replaceChildren(...(themes.length ? themes.map((t) => make('li', { className: 'row' },
    make('div', {}, make('a', { href: `#${t.id}`, textContent: t.id }), ' · ', make('a', { href: `work.html#${t.id}`, textContent: '항목별로 작업하기' }), make('small', { textContent: [`만든 사람 ${t.owner}`, t.number ? `v${t.number}, ${when(t.saved_at)}` : '', t.waiting.length ? `검토 기다림 ${t.waiting.map((n) => `v${n}`).join(', ')}` : '', t.joined ? '참여 중' : ''].filter(Boolean).join(' · ') }))))
    : [make('li', { textContent: '아직 볼 수 있는 테마가 없어요. 아래에서 첫 테마를 올려 보세요.' })]));
  $('h-upload').textContent = '새 테마 올리기'; $('base-row').hidden = true;
  $('up-help').textContent = '<id>.json과 <id>.js, 그리고 에셋(png·jpg·webp·wav)이 필요해요. id는 JSON에 적힌 것을 써요.';
  drawPicked(); show('v-list', 'v-upload');
}
async function drawTheme() {
  $('title').textContent = theme.id; $('to-list').hidden = false; $('to-work').hidden = false; $('to-work').href = `work.html#${theme.id}`;
  const latest = theme.versions[0]?.number ?? null;
  $('versions').replaceChildren(...theme.versions.map((v) => {
    const btns = [['미리보기', preview], ...(theme.reviewer && v.status === 'approved' && !v.published ? [['CDN에 공개', share]] : []), ['코드와 의견', toggleReview], ['내려받기', download], ...(theme.editable && v.status === 'draft' ? [['검토 요청', (n) => review(n, 'submit')]] : [])].map(([label, act]) => {
      const btn = make('button', { className: 'btn', type: 'button', textContent: label });
      btn.setAttribute('aria-label', `v${v.number} ${label}`);
      if (act === toggleReview) btn.setAttribute('aria-expanded', 'false');
      btn.addEventListener('click', () => busy(btn, act === toggleReview || act === preview || act === download ? `v${v.number} 파일을 모으고 있어요.` : '검토를 요청하고 있어요.', () => act(v.number, btn)));
      return btn;
    });
    return make('li', { className: 'row', id: `v${v.number}` }, make('div', {}, `v${v.number} · ${STATUS[v.status]}`, ...(v.note ? [make('p', { textContent: v.note })] : []),
      make('small', { textContent: [v.author, when(v.created_at), v.base_number && v.base_number !== v.number - 1 ? `v${v.base_number}에서 고침` : ''].filter(Boolean).join(' · ') }),
      ...v.warnings.map((w) => make('small', { textContent: `참고: ${w}` }))), make('div', { className: 'actions' }, ...btns));
  }));
  drawPeople();
  if (theme.editable) {
    $('h-upload').textContent = '새 버전 올리기'; $('up-help').textContent = '바꾼 파일만 골라도 돼요. 나머지는 고치기 시작한 버전의 것을 그대로 써요.';
    $('base').replaceChildren(...theme.versions.map((v) => new Option(`v${v.number}${v.number === latest ? ' (최신)' : ''}`, v.number)));
    $('base-row').hidden = !latest;
    if (latest) { const n = base?.number ?? latest; $('base').value = n; if (base?.number !== n) await loadBase(n); }
    warnBase(); drawPicked();
  }
  show('v-versions', 'v-people', ...(theme.editable ? ['v-upload'] : []));
}
async function loadBase(number) { const id = theme.id, b = await call(url(id, number)); if (theme?.id === id) base = { number, ...b }; }
function warnBase() {
  const latest = theme?.versions[0]?.number, old = !!base && base.number < latest;
  $('base-warn').hidden = !old;
  if (old) $('base-warn').textContent = `더 새로운 버전(v${latest})이 있어요. 이대로 저장하면 v${base.number} 뒤에 바뀐 내용은 새 버전에 들어가지 않아요.`;
}
$('base').addEventListener('change', () => busy($('base'), '버전을 불러오고 있어요.', async () => {
  try { await loadBase(Number($('base').value)); } finally { $('base').value = base.number; }
  dropped.clear(); warnBase(); drawPicked(); say('');
}));

/* ---------- 사람 ---------- */
function drawPeople() {
  $('people').replaceChildren(make('li', { className: 'row' }, make('div', {}, theme.owner.name, make('small', { textContent: '만든 사람' }))), ...theme.editors.map((p) => {
    const li = make('li', { className: 'row' }, make('div', {}, p.name, make('small', { textContent: '편집자' })));
    if (theme.manage) {
      const b = make('button', { className: 'btn', type: 'button', textContent: '빼기' });
      b.setAttribute('aria-label', `${p.name} 빼기`);
      b.addEventListener('click', () => { if (confirm(`${p.name}님을 편집자에서 뺄까요? 올린 버전은 남아요.`)) editor(b, p, false); });
      li.append(b);
    }
    return li;
  }));
  $('add').hidden = !theme.people.length;
  $('who').replaceChildren(...theme.people.map((p) => new Option(p.name, p.id)));
}
const editor = (el, p, on) => busy(el, '저장하고 있어요.', async () => { await call('/api/themes', 'POST', { editor: { id: theme.id, user: p.id, on } }); await open(on ? `${p.name}님을 편집자로 넣었어요.` : `${p.name}님을 편집자에서 뺐어요.`); });
$('add').addEventListener('submit', (e) => { e.preventDefault(); editor(e.submitter, theme.people.find((p) => p.id === $('who').value), true); });

/* ---------- 파일 고르기 ---------- */
const hex = async (buf) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', buf))].map((b) => b.toString(16).padStart(2, '0')).join('');
async function pick(files) {
  const list = files.filter((f) => !f.name.startsWith('.')), of = (ext) => list.filter((f) => f.name.toLowerCase().endsWith(ext)), next = new Map();
  if (!list.length) return;
  if (of('.json').length > 1 || of('.js').length > 1) throw new Error('JSON과 JS가 여러 개예요. 테마 하나의 파일만 골라 주세요.');
  const skipped = [];
  for (const f of list) {
    if (f.size > 8e6) throw new Error(`${f.name}이(가) 너무 커요 (8MB까지).`);
    if (/\.json$/i.test(f.name)) next.set('json', { text: await f.text(), name: f.name });
    else if (/\.js$/i.test(f.name)) next.set('code', { text: await f.text(), name: f.name });
    else if (/^[a-z0-9][a-z0-9-]*\.(png|jpg|webp|wav)$/.test(f.name)) next.set(f.name, { file: f, sha256: await hex(await f.arrayBuffer()) });
    else skipped.push(f.name);
  }
  for (const [k, v] of next) { picks.set(k, v); dropped.delete(k); }
  problems(); drawPicked();
  say(skipped.length ? `쓸 수 없는 파일은 뺐어요: ${skipped.join(', ')}. 에셋 이름은 소문자·숫자·하이픈이어야 해요.` : '', skipped.length > 0);
}
const choose = (files) => pick([...files]).catch((e) => say(e.message, true));
for (const id of ['dir', 'files']) { $(`pick-${id}`).addEventListener('click', () => $(id).click()); $(id).addEventListener('change', () => { const f = [...$(id).files]; $(id).value = ''; choose(f); }); }
// 끌어다 놓은 폴더 안까지 읽는다
async function walk(entry) {
  if (entry.isFile) return [await new Promise((ok, no) => entry.file(ok, no))];
  const reader = entry.createReader(), out = [];
  for (;;) { const some = await new Promise((ok, no) => reader.readEntries(ok, no)); if (!some.length) return out; for (const e of some) out.push(...await walk(e)); }
}
for (const [ev, over] of [['dragover', true], ['dragleave', false], ['drop', false]]) $('drop').addEventListener(ev, (e) => { e.preventDefault(); $('drop').classList.toggle('over', over); });
$('drop').addEventListener('drop', (e) => {
  const entries = [...e.dataTransfer.items].map((i) => i.webkitGetAsEntry()).filter(Boolean); // 기다리기 전에 꺼내야 한다
  Promise.all(entries.map(walk)).then((f) => choose(f.flat()), () => say('파일을 읽지 못했어요. 다시 골라 주세요.', true));
});

// 저장할 묶음: 고치기 시작한 버전에 고른 파일을 덮은 것
function bundle() {
  const json = picks.get('json')?.text ?? base?.json, code = picks.get('code')?.text ?? base?.code;
  let id = theme?.id;
  if (!id && json) try { id = JSON.parse(json).id; } catch { /* 서버의 검사가 이유를 알려 준다 */ }
  const assets = new Map((base?.assets ?? []).map((a) => [a.path.split('/').pop(), a.sha256]));
  for (const [k, v] of picks) if (v.file) assets.set(k, v.sha256);
  for (const k of dropped) assets.delete(k);
  const old = new Map((base?.assets ?? []).map((a) => [a.path.split('/').pop(), a.sha256]));
  const changed = !base || json !== base.json || code !== base.code || assets.size !== old.size || [...assets].some(([k, h]) => old.get(k) !== h);
  return { id, json, code, changed, assets: [...assets].map(([name, sha256]) => ({ path: `assets/${id}/${name}`, sha256 })) };
}
function drawPicked() {
  const rows = [], state = (isNew, same) => (isNew ? '새 파일' : same ? '그대로' : '바뀜');
  for (const [k, name] of [['json', `${theme?.id ?? '<id>'}.json`], ['code', `${theme?.id ?? '<id>'}.js`]]) {
    const p = picks.get(k);
    if (p || base) rows.push([p?.name ?? name, state(!base, !p || p.text === base?.[k]), p && (() => picks.delete(k)), '고르기 취소']);
  }
  const old = new Map((base?.assets ?? []).map((a) => [a.path.split('/').pop(), a]));
  for (const name of [...new Set([...old.keys(), ...[...picks].filter(([, v]) => v.file).map(([k]) => k)])].sort()) {
    const p = picks.get(name), o = old.get(name), gone = dropped.has(name);
    rows.push([`${name} (${size(p?.file.size ?? o.size)})`, gone ? '뺌' : state(!o, !p || p.sha256 === o?.sha256), p ? () => picks.delete(name) : () => (gone ? dropped.delete(name) : dropped.add(name)), p ? '고르기 취소' : gone ? '되돌리기' : '빼기', gone]);
  }
  $('picked').replaceChildren(...rows.map(([name, st, act, label, gone]) => {
    const li = make('li', { className: `row${gone ? ' gone' : ''}` }, make('div', {}, name, make('small', { textContent: st })));
    if (act) { const b = make('button', { className: 'btn', type: 'button', textContent: label }); b.setAttribute('aria-label', `${name} ${label}`); b.addEventListener('click', () => { act(); problems(); drawPicked(); }); li.append(b); }
    return li;
  }));
  const b = bundle(); $('save').disabled = !(b.json && b.code && b.changed);
}

/* ---------- 저장 ---------- */
$('save').addEventListener('click', async () => {
  await busy($('save'), '올릴 파일을 확인하고 있어요.', async () => {
    problems();
    const { id, json, code, assets } = bundle(), seen = theme?.versions[0]?.number ?? null;
    if (typeof id !== 'string') throw new Error('JSON에서 id를 찾지 못했어요. JSON 형식을 확인해 주세요.');
    const { uploads } = await call('/api/themes', 'POST', { start: { id, assets } });
    let n = 0; const queue = [...uploads];
    const work = async () => { for (let u; (u = queue.shift());) { say(`에셋을 올리고 있어요 (${++n}/${uploads.length}).`); await put(u); } };
    await Promise.all([work(), work(), work(), work()]);
    say('규격을 검사하고 저장하고 있어요.');
    let r;
    try { r = await call('/api/themes', 'POST', { save: { id, seen, base: base?.number ?? null, json, code, assets, note: $('note').value } }); }
    catch (e) {
      if (e.data?.stale && theme) { await open(); throw e; } // 고른 파일은 그대로 두고 버전 목록만 새로 읽는다
      problems(e.data?.errors); throw e;
    }
    picks.clear(); dropped.clear(); base = null; $('note').value = '';
    const done = `새 버전(v${r.number})을 저장했어요.${r.warnings.length ? ` 참고할 것이 ${r.warnings.length}개 있어요.` : ''}`;
    if (theme) await open(done); else { after = done; location.hash = id; }
  });
  drawPicked(); // 저장할 것이 남았는지에 따라 버튼을 다시 켠다
});
const TYPE = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', wav: 'audio/wav' };
async function put({ path, url: to }) {
  const name = path.split('/').pop(), bad = new Error(`${name}을(를) 올리지 못했어요. 다시 저장해 주세요.`);
  const res = await fetch(to, { method: 'PUT', headers: { 'Content-Type': TYPE[name.split('.').pop()] }, body: picks.get(name)?.file }).catch(() => { throw bad; });
  if (res.ok) return;
  const o = await res.json().catch(() => ({}));
  if (res.status !== 409 && String(o.statusCode) !== '409') throw bad; // 409: 방금 다른 사람이 같은 파일을 올렸다
}

/* ---------- 미리보기와 내려받기 ---------- */
async function version(id, number) {
  const v = await call(url(id, number));
  const assets = await Promise.all(v.assets.map(async (a) => {
    const res = await fetch(a.url).catch(() => null);
    if (!res?.ok) throw new Error(`${a.path.split('/').pop()}을(를) 받지 못했어요. 다시 시도해 주세요.`);
    return { path: a.path, data: await res.arrayBuffer() };
  }));
  return { json: v.json, code: v.code, assets };
}
async function preview(number) {
  const { id } = theme, v = await version(id, number);
  if (theme?.id !== id) return; // 파일을 받는 사이에 다른 화면으로 옮겼다
  say(''); window.KKPreviewHost.open({ title: `${id} v${number}`, ...v });
}
/* ---------- 검토 ---------- */
async function toggleReview(number, btn = $(`v${number}`)?.querySelector('[aria-expanded]')) {
  const { id } = theme, v = theme.versions.find((x) => x.number === number), old = $(`v${number}`)?.querySelector('.review');
  if (old) { old.remove(); btn.setAttribute('aria-expanded', 'false'); return say(''); }
  const last = theme.versions.find((x) => x.number < number && x.status === 'approved')?.number;
  const [now, before] = await Promise.all([call(url(id, number)), last ? call(url(id, last)) : null]);
  const li = theme?.id === id && $(`v${number}`);
  if (!li || li.querySelector('.review')) return; // 받는 사이에 화면이 바뀌었다
  li.append(window.Review.panel({ id, version: v, now, before: before && { number: last, ...before }, reviewer: theme.reviewer, act: (action, body, el) => {
    if (!action) return say(body, true);
    if (action === 'approve' && !confirm(`v${number}을(를) 승인할까요? 승인은 되돌릴 수 없어요.`)) return;
    return busy(el, '저장하고 있어요.', () => review(number, action, body));
  } }));
  btn.setAttribute('aria-expanded', 'true'); say('');
}
const DONE = { submit: '검토를 요청했어요. 고칠 것이 생기면 새 버전을 올려 주세요.', approve: '승인했어요.', reject: '돌려보냈어요.', comment: '의견을 남겼어요.' };
async function review(number, action, body = '') {
  try { await call('/api/themes', 'POST', { review: { id: theme.id, number, action, body } }); }
  catch (e) { if (e.data?.stale) await open(); throw e; }
  await open(`v${number}: ${DONE[action]}`);
  if (action === 'comment') { await toggleReview(number); say(DONE.comment); }
}

async function share(number) { await call('/api/themes', 'POST', { publish: { id: theme.id, number } }); await open(`v${number}의 그림과 소리를 CDN에 공개했어요.`); }
async function download(number) {
  const { id } = theme, v = await version(id, number), text = (s) => new TextEncoder().encode(s);
  const assets = v.assets.map((a) => ({ name: a.path, data: new Uint8Array(a.data) }));
  // 저장소와 같은 자리에 놓아서 그대로 풀어 쓸 수 있다
  const link = make('a', { href: URL.createObjectURL(window.zip([{ name: `themes/${id}.json`, data: text(v.json) }, { name: `themes/${id}.js`, data: text(v.code) }, ...assets])), download: `${id}-v${number}.zip` });
  link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  say(`v${number} 파일을 내려받았어요.`);
}

let after = '';
$('to-list').addEventListener('click', (e) => { e.preventDefault(); location.hash = ''; });
addEventListener('hashchange', () => { const m = after; after = ''; open(m); });
open();
}
