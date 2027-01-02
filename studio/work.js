// 테마 작업 화면. 주소의 #뒤가 테마 id다. 항목마다 고치고, 저장하고, 되돌린다.
// 몇 초마다 새 버전이 있는지 보고, Claude Code(kong 도구)나 다른 사람이 저장하면 미리보기를 바꾼다.
// 테마 코드는 글로만 다루고 격리 미리보기에서만 실행한다.
import { PARTS, PART_IDS, partName, partObj, replace, same, split } from './parts.js';

const { $, say, call, busy } = window.Collab;
const make = (tag, props = {}, ...kids) => { const el = Object.assign(document.createElement(tag), props); el.append(...kids.filter((k) => k != null)); return el; };
const when = (t) => new Date(t).toLocaleString('ko-KR', { dateStyle: 'medium', timeStyle: 'short' });
const name = (a) => a.path.split('/').pop();
const mb = (n) => `${(n / 1e6).toFixed(2)} MB`;
const url = (id, more = '') => `/api/themes?id=${encodeURIComponent(id)}${more}`;
const POLL = 4000, TYPE = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', wav: 'audio/wav' };

let id = '', theme = null, latest = null, part = 'sound', turn = 0; // latest: 최신 버전의 { number, json, code, assets, parts }
let looking = null;             // 기록에서 골라 보는 중인 예전 모습 { part, n, whole }
const drafts = new Map();       // 항목 → { seen, next: { values, code, assets } } 아직 저장하지 않은 것
const files = new Map();        // sha256 → ArrayBuffer. 한 번 받은 그림과 소리는 다시 받지 않는다
const report = new Map();       // 자동 검사 결과. 미리보기가 바뀌면 비운다

/* ---------- 열기 ---------- */
async function open() {
  const mine = ++turn;
  id = decodeURIComponent(location.hash.slice(1)); drafts.clear(); looking = null; latest = null; theme = null; $('desk').hidden = true; report.clear();
  try {
    const s = await call('/api/auth');
    if (mine !== turn) return;
    if (s.state !== 'in') return $('status').replaceChildren(...(s.state === 'off' ? [s.message] : s.state === 'out' ? [make('a', { href: 'team.html', textContent: '협업 계정' }), '에서 먼저 로그인해 주세요.'] : ['협업에 참여할 권한이 없어요. 관리자에게 물어봐 주세요.']));
    const { themes } = await call('/api/themes');
    if (mine !== turn) return;
    $('theme').replaceChildren(...(themes.some((t) => t.id === id) ? [] : [new Option('테마 고르기', '', true, true)]), ...themes.map((t) => new Option(t.id, t.id, false, t.id === id)));
    $('theme').hidden = !themes.length;
    if (!themes.length) return say('아직 볼 수 있는 테마가 없어요. 협업 테마 화면에서 첫 테마를 올려 주세요.');
    if (!id) return say('작업할 테마를 골라 주세요.');
    await refresh(mine);
    if (mine !== turn) return;
    $('title').textContent = '테마 작업'; $('desk').hidden = false; say(''); draw(); show();
  } catch (e) { if (mine === turn) say(e.message, true); }
}
async function refresh(mine = turn) {
  const t = await call(url(id)), v = await call(url(id, `&number=${t.versions[0].number}`));
  if (mine !== turn) return false;
  theme = t; latest = { number: t.versions[0].number, ...v };
  return true;
}

/* ---------- 새 버전 지켜보기 ---------- */
let asking = false;
async function watch() {
  if (!latest || asking || document.hidden) return;
  asking = true; const mine = turn, before = latest;
  try {
    const h = await call(url(id, '&head=1'));
    if (mine !== turn || latest !== before || h.number === before.number) return;
    if (!await refresh(mine)) return;
    const changed = PART_IDS.filter((p) => latest.parts[p] !== before.parts[p]), by = theme.versions[0].author;
    const clash = changed.filter((p) => drafts.has(p));
    draw(changed.includes(part) && !drafts.has(part));
    if (!looking) show();
    say(clash.length ? `${by}님이 먼저 고친 항목이 있어요: ${clash.map(partName).join(', ')}. 지금 고친 것은 저장할 수 없으니 필요한 값을 옮겨 적고 버려 주세요.` : `${by}님이 ${changed.map((p) => `${partName(p)} v${latest.parts[p]}`).join(', ') || `v${latest.number}`} 저장했어요.`, clash.length > 0);
  } catch { /* 잠깐 끊긴 것은 다음에 다시 물어본다 */ } finally { asking = false; }
}
setInterval(watch, POLL); document.addEventListener('visibilitychange', watch);

/* ---------- 미리보기 ---------- */
function whole() {
  let w = latest;
  for (const [p, d] of drafts) w = { ...w, ...replace(id, w, p, d.next) };
  return w;
}
async function bytes(a) {
  if (!files.has(a.sha256)) {
    const res = await fetch(a.url).catch(() => null);
    if (!res?.ok) throw new Error(`${name(a)}을(를) 받지 못했어요. 다시 시도해 주세요.`);
    files.set(a.sha256, await res.arrayBuffer());
  }
  return files.get(a.sha256);
}
let pv = null, showing = 0;
async function show() {
  const mine = ++showing; report.clear(); if (part === 'memory') drawMemory();
  $('showing').textContent = looking ? `${partName(looking.part)} v${looking.n} 입혀 보는 중` : `${id} v${latest.number}${drafts.size ? ' + 저장하지 않은 수정' : ''}`;
  $('back').hidden = !looking;
  const state = (msg, bad) => { if (mine === showing) { $('view-state').textContent = msg; $('view-state').classList.toggle('bad', !!bad); } };
  try {
    const w = looking?.whole ?? whole(), assets = await Promise.all(w.assets.map(async (a) => ({ path: a.path, data: await bytes(a) })));
    if (mine !== showing) return;
    pv = window.KKPreviewHost.open({ title: id, json: w.json, code: w.code, assets, into: $('view'), state });
    await pv.ready;
  } catch (e) { state(e.message, true); }
}
let timer = 0;
const later = () => { clearTimeout(timer); timer = setTimeout(show, 700); };
$('back').addEventListener('click', () => { looking = null; draw(false); show(); });
$('check').addEventListener('click', () => busy($('check'), '검사하고 있어요. 20초쯤 걸려요.', async () => {
  const p = pv, r = await p.test();
  if (p !== pv) return;
  report.set('now', r); const bad = r.issues.filter((i) => i.level === 'bad').length, warn = r.issues.length - bad;
  choose('memory'); say(bad ? `위반 ${bad}건, 주의 ${warn}건이 있어요.` : warn ? `위반은 없고 주의가 ${warn}건 있어요.` : '모두 통과했어요.', bad > 0);
}));

/* ---------- 항목 목록 ---------- */
function choose(p) { part = p; $('errors').hidden = true; draw(); }
function lastOf(p) { return theme.versions.find((v, i) => v.parts?.[p] !== theme.versions[i + 1]?.parts?.[p]) ?? theme.versions.at(-1); }
function draw(form = true) {
  $('rail').replaceChildren(...[...PARTS, { id: 'memory', name: '검사와 메모리' }].map((p) => {
    const v = p.id === 'memory' ? null : lastOf(p.id), b = make('button', { type: 'button' }, p.name, v && make('span', { className: 'n', textContent: `v${latest.parts[p.id]}` }),
      make('small', { className: drafts.has(p.id) ? 'mine' : '', textContent: drafts.has(p.id) ? '저장하지 않음' : v ? `${v.author}, ${new Date(v.created_at).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })}` : '어림한 사용량' }));
    if (p.id === part) b.setAttribute('aria-current', 'true');
    b.addEventListener('click', () => choose(p.id));
    return make('li', {}, b);
  }));
  const mem = part === 'memory', info = PARTS.find((p) => p.id === part);
  $('h-part').textContent = mem ? '검사와 메모리' : `${info.name} v${latest.parts[part]}`;
  $('about').textContent = mem ? '메모리는 그림과 소리에서 저절로 정해지는 값이라 직접 고치지 않아요. 큰 그림의 픽셀 수나 소리 길이를 줄이면 내려가요.' : info.about;
  $('memory').hidden = !mem; $('editor').hidden = mem;
  if (mem) return drawMemory();
  $('ask').textContent = `${id} 테마의 ${partObj(part)} 스튜디오에서 고쳐 줘: `;
  $('save-box').hidden = !theme.editable;
  if (form) drawForm();
  buttons(); drawHistory();
}
$('copy').addEventListener('click', async () => { try { await navigator.clipboard.writeText($('ask').textContent); say('복사했어요. Claude Code에 붙여 넣고 고칠 내용을 이어 적어 주세요.'); } catch { getSelection().selectAllChildren($('ask')); say('글을 선택했어요. 복사 단축키를 눌러 주세요.'); } });

function drawMemory() {
  const r = report.get('now');
  if (!r) return $('memory').replaceChildren(make('p', { textContent: '미리보기 위의 자동 검사를 누르면 결과가 나와요.' }));
  const row = (label, basis, value, cls = '') => make('tr', { className: cls }, make('th', { scope: 'row' }, label, basis && make('small', { textContent: basis })), make('td', { textContent: value }));
  const { rows, total, limit } = r.memory;
  $('memory').replaceChildren(make('h3', { textContent: '문제와 확인할 것' }), r.issues.length ? make('ul', {}, ...r.issues.map((i) => make('li', { className: i.level, textContent: i.msg }))) : make('p', { textContent: '없어요.' }),
    make('h3', { textContent: '메모리 어림' }), make('table', {}, make('tbody', {}, ...rows.map((x) => row(x.label, [x.basis, x.kind].filter(Boolean).join(' · '), x.bytes == null ? '–' : mb(x.bytes))), row('합계', limit ? `임시 한도 ${mb(limit)}` : '', total == null ? '–' : mb(total), `sum${total > limit ? ' bad' : ''}`))),
    make('h3', { textContent: '규칙 검사' }), make('table', {}, make('tbody', {}, ...r.rows.map((x) => row(x.label, x.basis, x.val, x.st)))));
}

/* ---------- 고치기 ---------- */
const KO = { sounds: '소리', letter: '글자', space: '스페이스', delete: '지우기', mod: '기능키', return: '리턴', parts: '소리 묶음', wave: '파형', noise: '잡음', f: '높이 (Hz)', to: '끝 높이 (Hz)', dur: '길이 (ms)', vol: '크기', t: '늦게 시작 (ms)', jitter: '높이 흔들림', attack: '커지는 시간 (ms)', pitch: '높이 배율', gain: '크기 배율', use: '부를 묶음', sample: '소리 파일', note: '키마다 다른 음', fixed: '고정할 값',
  colors: '색', keys: '키', key: '글자 키', ret: '리턴 키', fill: '바탕 (위→아래)', text: '글자색', lip: '아래 두께', shadow: '그림자', shine: '윗면 빛', stroke: '테두리', glow: '번지는 빛', color: '색', height: '높이', blur: '흐림', at: '위치', y: '아래로', radius: '모서리', legendShift: '글자 올림', pop: '글자 확대 창', accent: '강조색', press: '누른 빛', board: '판', bar: '상단 바 글자', barDivider: '상단 바 선', icon: '아이콘', pattern: '앱의 판 무늬', home: '홈 배경',
  character: '캐릭터', name: '이름', en: '영어 이름', label: '설명', rarity: '등급', art: '그림', material: '재질', prompt: '그림 프롬프트', names: '다른 언어 이름', effects: '효과', tap: '탭', word: '단어', send: '보내기', size: '크기', palette: '효과 색', fxNames: '효과 이름', overrides: '앱만 다른 값', ios: 'iOS', schemaVersion: '규격', id: 'id', ext: '이 테마만 쓰는 값', delay: '늦게 시작 (ms)' };
const FIXED = new Set(['schemaVersion', 'id']); // 바꾸면 다른 테마가 되는 값
const isColor = (v) => typeof v === 'string' && /^#([0-9a-f]{6}|[0-9a-f]{8})$/i.test(v);
const current = () => drafts.get(part)?.next ?? split(id, latest)[part];

/** 값을 바꾼 새 항목으로 초안을 만든다. 처음과 같아지면 초안을 지운다 */
function change(edit) {
  const original = split(id, latest)[part], d = drafts.get(part) ?? { seen: latest.parts[part], next: structuredClone(original) };
  edit(d.next);
  const list = (x) => x.assets.map((a) => `${a.path} ${a.sha256}`).sort().join();
  if (d.seen === latest.parts[part] && same(d.next.values, original.values) && d.next.code === original.code && list(d.next) === list(original)) drafts.delete(part); else drafts.set(part, d);
  looking = null; $('errors').hidden = true;
  draw(false); later();
}
const set = (at, v) => change((next) => { let to = next.values; for (const k of at.slice(0, -1)) to = to[k]; to[at.at(-1)] = v; });
let serial = 0;
function field(at, v, label) {
  const fid = `f${++serial}`, off = !theme.editable || FIXED.has(at.join('.')), lab = make('label', { htmlFor: fid, textContent: label });
  const input = (props, on, ev = 'input') => { const el = make('input', { id: fid, disabled: off, autocomplete: 'off', ...props }); el.addEventListener(ev, () => on(el)); return el; };
  const number = (n, on, extra = {}) => input({ type: 'number', step: 'any', value: n, ...extra }, (el) => { const x = el.valueAsNumber; el.setAttribute('aria-invalid', Number.isNaN(x)); if (!Number.isNaN(x)) on(x); });
  if (typeof v === 'boolean') return make('div', { className: 'field' }, lab, input({ type: 'checkbox', checked: v }, (el) => set(at, el.checked), 'change'));
  if (typeof v === 'number') return make('div', { className: 'field' }, lab, number(v, (x) => set(at, x)));
  if (isColor(v)) {
    const alpha = v.slice(7), txt = input({ value: v, maxLength: 9, spellcheck: false }, (el) => { const ok = isColor(el.value); el.setAttribute('aria-invalid', !ok); if (ok) { pick.value = el.value.slice(0, 7); set(at, el.value); } });
    const pick = make('input', { type: 'color', value: v.slice(0, 7), disabled: off }); pick.setAttribute('aria-label', `${label} 고르기`);
    pick.addEventListener('input', () => { txt.value = pick.value + alpha; set(at, txt.value); });
    return make('div', { className: 'field' }, lab, make('div', { className: 'pair' }, pick, txt));
  }
  if (typeof v === 'string') {
    if (v.length <= 60) return make('div', { className: 'field' }, lab, input({ value: v }, (el) => set(at, el.value)));
    const area = make('textarea', { id: fid, value: v, disabled: off }); area.addEventListener('input', () => set(at, area.value));
    return make('div', { className: 'field tall' }, lab, area);
  }
  if (Array.isArray(v) && v.length === 2 && v.every((n) => typeof n === 'number')) {
    const two = [...v], a = number(v[0], (x) => { two[0] = x; set(at, [...two]); }), b = number(v[1], (x) => { two[1] = x; set(at, [...two]); }, { id: `${fid}b` });
    a.setAttribute('aria-label', `${label} 최소`); b.setAttribute('aria-label', `${label} 최대`);
    return make('div', { className: 'field' }, lab, make('div', { className: 'pair' }, a, b));
  }
  if (v && typeof v === 'object') return group(at, v, label);
  return make('div', { className: 'field' }, lab, make('span', { textContent: String(v) }));
}
function group(at, v, label) {
  const box = make('details', {}, make('summary', { textContent: label }));
  // 펼칠 때 그린다. 항목이 수백 개인 테마도 있다
  box.addEventListener('toggle', () => { if (box.open && box.childElementCount === 1) box.append(...fields(at, v)); });
  return box;
}
const fields = (at, v) => Object.entries(v).map(([k, x]) => field([...at, k], x, Array.isArray(v) ? `${Number(k) + 1}` : KO[k] ?? k));
let links = [];
function drawForm() {
  for (const l of links) URL.revokeObjectURL(l);
  links = []; serial = 0;
  const p = current(), out = [];
  for (const [k, v] of Object.entries(p.values)) {
    const el = field([k], v, KO[k] ?? k); out.push(el);
    if (el.tagName === 'DETAILS' && Object.keys(p.values).length <= 3) el.open = true;
  }
  if (p.assets.length || part !== 'common') out.push(assetBox(p));
  if (p.code) {
    const area = make('textarea', { className: 'code', value: p.code, spellcheck: false, disabled: !theme.editable }); area.setAttribute('aria-label', `${partName(part)} 코드`);
    area.addEventListener('input', () => change((n) => { n.code = area.value; }));
    out.push(make('details', {}, make('summary', { textContent: '코드' }), area));
  }
  $('form').replaceChildren(...out);
}
function assetBox(p) {
  const box = make('details', { open: part === 'mascot' }, make('summary', { textContent: `그림과 소리 파일 (${p.assets.length})` }));
  for (const a of p.assets) {
    const img = /\.wav$/.test(a.path) ? make('span') : make('img', { alt: '' }), li = make('div', { className: 'asset' }, img, name(a));
    if (img.src !== undefined) bytes(a).then((d) => { const u = URL.createObjectURL(new Blob([d], { type: TYPE[a.path.split('.').pop()] })); links.push(u); img.src = u; }).catch(() => {});
    if (theme.editable) li.append(chooser('바꾸기', `.${a.path.split('.').pop()}`, (f) => put(f, name(a))));
    box.append(li);
  }
  if (theme.editable && part !== 'mascot') box.append(chooser('파일 더하기', '.png,.jpg,.webp,.wav', (f) => put(f, f.name)));
  return box;
}
function chooser(label, accept, on) {
  const file = make('input', { type: 'file', accept, hidden: true }), b = make('button', { type: 'button', className: 'btn', textContent: label });
  b.addEventListener('click', () => file.click());
  file.addEventListener('change', () => { const f = file.files[0]; file.value = ''; if (f) on(f).then(() => drawForm()).catch((e) => say(e.message, true)); });
  return make('span', {}, b, file);
}
async function put(f, as) {
  if (!/^[a-z0-9][a-z0-9-]*\.(png|jpg|webp|wav)$/.test(as)) throw new Error('파일 이름은 소문자·숫자·하이픈이어야 해요.');
  if (f.size > 8e6) throw new Error(`${as}이(가) 너무 커요 (8MB까지).`);
  const data = await f.arrayBuffer(), sha256 = [...new Uint8Array(await crypto.subtle.digest('SHA-256', data))].map((b) => b.toString(16).padStart(2, '0')).join(''), path = `assets/${id}/${as}`;
  files.set(sha256, data);
  change((n) => { n.assets = [...n.assets.filter((a) => a.path !== path), { path, sha256 }]; });
}

/* ---------- 저장과 되돌리기 ---------- */
function buttons() { const on = drafts.has(part); $('save').disabled = !on; $('undo').disabled = !on; }
function problems(list = []) { $('errors').replaceChildren(...list.map((t) => make('li', { textContent: t }))); $('errors').hidden = !list.length; }
async function commit(body) {
  let r;
  try { r = await call('/api/themes', 'POST', body); } catch (e) { problems(e.data?.errors); throw e; }
  await refresh(); return r;
}
$('save').addEventListener('click', () => { const p = part, d = drafts.get(p), old = new Set(latest.assets.map((a) => a.sha256)); busy($('save'), '저장하고 있어요.', async () => {
  const assets = d.next.assets.map(({ path, sha256 }) => ({ path, sha256 })), fresh = assets.filter((a) => !old.has(a.sha256));
  if (fresh.length) {
    const { uploads } = await call('/api/themes', 'POST', { start: { id, assets: fresh } });
    for (const u of uploads) {
      const a = fresh.find((x) => x.path === u.path), res = await fetch(u.url, { method: 'PUT', headers: { 'Content-Type': TYPE[u.path.split('.').pop()] }, body: files.get(a.sha256) }).catch(() => null);
      const o = res?.ok ? {} : await res?.json().catch(() => ({})) ?? {};
      if (!res?.ok && res?.status !== 409 && String(o.statusCode) !== '409') throw new Error(`${name(u)}을(를) 올리지 못했어요. 다시 저장해 주세요.`);
    }
  }
  const r = await commit({ part: { id, part: p, seen: d.seen, values: d.next.values, code: d.next.code, assets, note: $('note').value } });
  if (drafts.get(p) === d) drafts.delete(p);
  $('note').value = ''; say(`${partName(p)} v${r.parts[p]} 저장했어요.`); draw(p === part); show();
}).finally(buttons); });
$('undo').addEventListener('click', () => { if (!confirm(`${partName(part)}에서 저장하지 않은 수정을 버릴까요?`)) return; drafts.delete(part); problems(); say(''); draw(); show(); });

function drawHistory() {
  const rows = theme.versions.filter((v, i) => { const before = theme.versions[i + 1]; return !before || (v.parts?.[part] ?? 1) !== (before.parts?.[part] ?? 1); });
  $('history').replaceChildren(...rows.map((v, i) => {
    const n = v.parts?.[part] ?? 1, acts = make('div', { className: 'actions' });
    if (i > 0) {
      const see = make('button', { type: 'button', className: 'btn', textContent: '입혀 보기' }), back = make('button', { type: 'button', className: 'btn', textContent: '되돌리기' });
      see.setAttribute('aria-label', `${partName(part)} v${n} 입혀 보기`); back.setAttribute('aria-label', `${partName(part)} v${n}(으)로 되돌리기`);
      see.addEventListener('click', () => busy(see, '예전 모습을 불러오고 있어요.', async () => {
        const p = part, old = await call(url(id, `&number=${v.number}`)), w = { ...latest, ...replace(id, latest, p, split(id, old)[p]) };
        looking = { part: p, n, whole: w }; say(''); show();
      }));
      back.addEventListener('click', () => {
        if (drafts.has(part)) return say('저장하지 않은 수정이 있어요. 먼저 저장하거나 버려 주세요.', true);
        const p = part;
        busy(back, '되돌리고 있어요.', async () => { const r = await commit({ restore: { id, part: p, from: v.number, seen: latest.parts[p] } }); looking = null; say(`${partObj(p)} v${n}의 모습으로 되돌려 v${r.parts[p]}(으)로 저장했어요.`); draw(p === part); show(); });
      });
      acts.append(see, ...(theme.editable ? [back] : []));
    }
    return make('li', { className: 'row' }, make('div', {}, make('span', { className: i ? '' : 'now', textContent: `v${n}${i ? '' : ' (지금)'}` }), v.note && make('p', { textContent: v.note }), make('small', { textContent: `${v.author}, ${when(v.created_at)}, 테마 v${v.number}` })), i ? acts : null);
  }));
}

$('theme').addEventListener('change', () => { if (!$('theme').value) return; if (drafts.size && !confirm('저장하지 않은 수정이 있어요. 다른 테마로 옮길까요?')) { $('theme').value = id; return; } location.hash = $('theme').value; });
$('form').addEventListener('submit', (e) => e.preventDefault());
addEventListener('hashchange', open);
addEventListener('beforeunload', (e) => { if (drafts.size) e.preventDefault(); });
open();
