// 테마 하나를 항목(소리, 마스코트, 키캡…)으로 나누고 다시 합친다. 서버, kong 도구, 작업 화면(work.html)이 함께 쓴다.
// 원본은 언제나 테마 전체의 버전 하나다. 항목은 그것을 나눠 본 모습이고, 나눈 것을 합치면 값이 그대로 돌아온다.
// 테마 코드(JS)는 한 파일이라, 항목의 자리를 주석으로 표시한다:  /* @part enter:send */ … /* @end */
// 표시하지 않은 코드는 모두 공통(common)에 든다. 이 모듈은 테마 코드를 실행하지 않는다.

export const PARTS = [
  { id: 'mascot', name: '마스코트', about: '캐릭터의 이름, 그림, 재질과 프롬프트' },
  { id: 'keycap', name: '키캡', about: '키의 색, 모서리, 테두리, 글자' },
  { id: 'board', name: '키보드 배경', about: '판 색과 무늬, 상단 바, 홈 배경' },
  { id: 'sound', name: '타이핑 사운드', about: '글자, 스페이스, 지우기, 기능키, 리턴 소리' },
  { id: 'typing', name: '타이핑 효과', about: '글자를 누를 때와 단어를 마칠 때의 효과' },
  { id: 'enter', name: '엔터 효과', about: '보내기를 누를 때의 효과' },
  { id: 'common', name: '공통', about: '이름, 효과 색, 함께 쓰는 코드와 그림' },
];
export const PART_IDS = PARTS.map((p) => p.id);
export const isPart = (id) => PART_IDS.includes(id);
export const partName = (id) => PARTS.find((p) => p.id === id)?.name ?? id;
/** 항목 이름에 을·를을 붙인다 */
export const partObj = (id) => { const n = partName(id), c = n.charCodeAt(n.length - 1) - 0xac00; return n + (c >= 0 && c < 11172 && c % 28 ? '을' : '를'); };

const isGroup = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
export const same = (a, b) => {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => same(x, b[i]));
  if (!isGroup(a) || !isGroup(b)) return false;
  const k = Object.keys(a);
  return k.length === Object.keys(b).length && k.every((x) => Object.hasOwn(b, x) && same(a[x], b[x]));
};

/* ---------- 값(JSON) ---------- */
const TOP = { character: 'mascot', radius: 'keycap', legendShift: 'keycap', keys: 'keycap', bricks: 'keycap', letters: 'keycap', keycapImages: 'keycap', pattern: 'board', home: 'board', sounds: 'sound' };
const COLORS = { board: 'board', bar: 'board', barDivider: 'board', icon: 'board' };
// 이 값이 어느 항목의 것인지. 모르는 것은 공통이라 새 항목이 생겨도 잃지 않는다
const owner = (k, sub) => (k === 'colors' ? COLORS[sub] ?? 'keycap' : k === 'effects' ? (sub === 'send' ? 'enter' : 'typing') : TOP[k] ?? 'common');

function splitValues(v) {
  const out = Object.fromEntries(PART_IDS.map((p) => [p, {}]));
  for (const [k, x] of Object.entries(v)) {
    if ((k === 'colors' || k === 'effects') && isGroup(x)) {
      for (const [sub, y] of Object.entries(x)) (out[owner(k, sub)][k] ??= {})[sub] = y;
    } else if (k === 'overrides' && isGroup(x?.ios)) {
      for (const [p, y] of Object.entries(splitValues(x.ios))) if (Object.keys(y).length) out[p].overrides = { ios: y };
    } else out[owner(k)][k] = x;
  }
  return out;
}
// 순서는 order(고치기 전의 값)를 따르고, 새 항목은 뒤에 붙인다. Git에 옮길 때 줄이 섞이지 않게 한다
function ordered(v, order) {
  if (!isGroup(v)) return v;
  const keys = [...Object.keys(isGroup(order) ? order : {}).filter((k) => Object.hasOwn(v, k)), ...Object.keys(v).filter((k) => !isGroup(order) || !Object.hasOwn(order, k))];
  return Object.fromEntries(keys.map((k) => [k, ordered(v[k], order?.[k])]));
}
function joinValues(parts, order) {
  const put = (to, from, at) => {
    for (const [k, v] of Object.entries(from)) {
      if (!Object.hasOwn(to, k)) to[k] = isGroup(v) && ['colors', 'effects', 'overrides', 'overrides.ios', 'overrides.ios.colors', 'overrides.ios.effects'].includes(at + k) ? put({}, v, `${at}${k}.`) : v;
      else if (isGroup(to[k]) && isGroup(v)) put(to[k], v, `${at}${k}.`);
      else throw new Error(`${at}${k}: 두 항목이 같은 값을 가지고 있어요.`);
    }
    return to;
  };
  return ordered(PART_IDS.reduce((v, p) => put(v, parts[p] ?? {}, ''), {}), order);
}
/** 항목의 값에 그 항목의 것이 아닌 게 들었으면 이름을 돌려준다 */
export function strangers(part, values) {
  if (!isGroup(values)) return ['(묶음이 아님)'];
  return Object.entries(splitValues(values)).filter(([p]) => p !== part).flatMap(([p, v]) => Object.keys(v).map((k) => `${k} → ${partName(p)}`));
}

/** 저장소의 파일과 같은 모양: 한 줄에 들어가면 한 줄로 쓴다 */
export function format(v, pad = '', first = true) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  const flat = (x) => (Array.isArray(x) ? `[${x.map(flat).join(', ')}]` : isGroup(x) ? (Object.keys(x).length ? `{ ${Object.entries(x).map(([k, y]) => `${JSON.stringify(k)}: ${flat(y)}`).join(', ')} }` : '{}') : JSON.stringify(x));
  const line = flat(v);
  if (!first && line.length + pad.length <= 140) return line;
  const inner = `${pad}  `, rows = Array.isArray(v) ? v.map((x) => inner + format(x, inner, false)) : Object.entries(v).map(([k, x]) => `${inner}${JSON.stringify(k)}: ${format(x, inner, false)}`);
  if (!rows.length) return Array.isArray(v) ? '[]' : '{}';
  return Array.isArray(v) ? `[\n${rows.join(',\n')}\n${pad}]` : `{\n${rows.join(',\n')}\n${pad}}`;
}

/* ---------- 코드(JS) ---------- */
const BLOCK = /\/\* @part ([a-z]+:[\w-]+) \*\/([\s\S]*?)\/\* @end \*\//g;
/** 코드에서 표시한 자리 → Map('enter:send' → 안쪽 글). 표시가 잘못됐으면 던진다 */
export function blocks(code) {
  const out = new Map();
  for (const [, label, text] of code.matchAll(BLOCK)) {
    if (!isPart(label.split(':')[0]) || label.startsWith('common:')) throw new Error(`코드의 @part 표시에 모르는 항목이 있어요: ${label}`);
    if (text.includes('/* @part')) throw new Error(`코드의 @part 표시가 겹쳤어요: ${label}`);
    if (out.has(label)) throw new Error(`코드의 @part 표시가 두 번 나와요: ${label}`);
    out.set(label, text);
  }
  const rest = code.replace(BLOCK, '');
  if (/\/\*\s*@(part|end)\b/.test(rest)) throw new Error('코드의 @part와 @end 짝이 맞지 않아요.');
  return out;
}
const mark = (label, text) => `/* @part ${label} */${text}/* @end */`;
function splitCode(code) {
  const out = Object.fromEntries(PART_IDS.map((p) => [p, '']));
  for (const [label, text] of blocks(code)) { const p = label.split(':')[0]; out[p] += `${out[p] && '\n'}${mark(label, text)}`; }
  for (const p of PART_IDS) if (out[p]) out[p] += '\n';
  out.common = code.replace(BLOCK, (_, label) => mark(label, '')); // 자리만 남긴 뼈대
  return out;
}
function joinCode(parts) {
  const fill = new Map(), used = new Set();
  for (const p of PART_IDS) if (p !== 'common') {
    const text = parts[p] ?? '', own = blocks(text);
    if (text.replace(BLOCK, '').trim()) throw new Error(`${partName(p)} 코드는 /* @part ${p}:이름 */ 와 /* @end */ 사이에만 적을 수 있어요.`);
    for (const [label, body] of own) {
      if (label.split(':')[0] !== p) throw new Error(`${partName(p)} 코드에 다른 항목의 자리(${label})가 있어요.`);
      fill.set(label, body);
    }
  }
  const code = parts.common.replace(BLOCK, (_, label, body) => {
    if (body.trim()) throw new Error(`공통 코드의 ${label} 자리에는 아무것도 적을 수 없어요. 그 항목에서 고쳐 주세요.`);
    used.add(label);
    return mark(label, fill.get(label) ?? '');
  });
  for (const label of fill.keys()) if (!used.has(label)) throw new Error(`공통 코드에 ${label} 자리가 없어요. 공통 코드에 /* @part ${label} *//* @end */ 를 먼저 넣어 주세요.`);
  blocks(code);
  return code;
}

/* ---------- 에셋 ---------- */
const file = (a) => a.path.split('/').pop();
// 그림과 소리는 그것을 부르는 항목의 것이다. 이름을 실행 중에 만드는 것은 알 수 없으므로 소리 파일은 소리, 나머지는 공통으로 둔다
function splitAssets(id, values, code, assets) {
  const out = Object.fromEntries(PART_IDS.map((p) => [p, []]));
  const text = Object.fromEntries(PART_IDS.map((p) => [p, `${JSON.stringify(values[p])}\n${code[p]}`]));
  const calls = (p, name) => new RegExp(`(?<![\\w-])${name.replaceAll('.', '\\.')}(?![\\w-])`).test(text[p]);
  for (const a of assets) {
    const name = file(a), p = name === `${id}.png` ? 'mascot' : PART_IDS.find((x) => x !== 'common' && calls(x, name)) ?? (name.endsWith('.wav') ? 'sound' : 'common');
    out[p].push(a);
  }
  return out;
}

/** { json, code, assets } → { 항목: { values, code, assets } }. json은 파일의 글, assets는 [{ path, sha256, … }] */
export function split(id, { json, code, assets }) {
  const values = splitValues(JSON.parse(json)), codes = splitCode(code), files = splitAssets(id, values, codes, assets);
  return Object.fromEntries(PART_IDS.map((p) => [p, { values: values[p], code: codes[p], assets: files[p] }]));
}

/** whole에서 항목 하나를 바꾼 묶음. 나머지 항목은 그대로다 */
export function replace(id, whole, part, next) {
  const parts = split(id, whole), odd = strangers(part, next.values);
  if (odd.length) throw new Error(`${partName(part)}에 다른 항목의 값이 있어요: ${odd.join(', ')}`);
  const was = JSON.parse(whole.json);
  const values = joinValues({ ...Object.fromEntries(PART_IDS.map((p) => [p, parts[p].values])), [part]: next.values }, was);
  const code = joinCode({ ...Object.fromEntries(PART_IDS.map((p) => [p, parts[p].code])), [part]: next.code });
  const kept = whole.assets.filter((a) => !parts[part].assets.includes(a)), assets = new Map(kept.map((a) => [a.path, a]));
  for (const a of next.assets) {
    const other = assets.get(a.path);
    if (other && other.sha256 !== a.sha256) throw new Error(`${file(a)}은(는) 다른 항목이 함께 쓰는 파일이에요. 다른 이름으로 넣어 주세요.`);
    assets.set(a.path, a);
  }
  return { json: same(values, was) ? whole.json : `${format(values)}\n`, code, assets: [...assets.values()].sort((a, b) => (a.path < b.path ? -1 : 1)) };
}

/** 항목의 내용이 같은지 견주는 글. 값의 순서와 파일의 순서는 상관없다 */
export function fingerprint({ values, code, assets }) {
  const sorted = (v) => (Array.isArray(v) ? v.map(sorted) : isGroup(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sorted(v[k])])) : v);
  return JSON.stringify([sorted(values), code, assets.map((a) => `${a.path} ${a.sha256}`).sort()]);
}

/** 항목의 모습이 달라진 버전만 → [{ v, name }]. versions는 최신이 먼저다.
 *  항목 번호가 없던 때의 버전은 달라졌는지 알 수 없어 모두 남긴다. 그 가운데 마지막이 번호의 기준인 v1이고, 그보다 앞은 테마 버전으로 부른다 */
export function steps(versions, part) {
  const base = versions.find((v) => !v.parts);
  return versions.filter((v, i) => { const before = versions[i + 1]; return !before || !v.parts || v.parts[part] !== (before.parts?.[part] ?? 1); })
    .map((v) => ({ v, name: v.parts || v === base ? `v${v.parts?.[part] ?? 1}` : `테마 v${v.number}` }));
}
