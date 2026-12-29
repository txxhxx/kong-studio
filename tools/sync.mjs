// 앱이 공통 JSON(themes/<id>.json)대로 움직이는지 확인한다. 기준은 JSON이고, 실제 값은 앱 코드를 컴파일해 얻는다.
//   node tools/sync.mjs            테마 전체 요약
//   node tools/sync.mjs bullet     한 테마의 다른 점
//   node tools/sync.mjs --json     전체 결과를 JSON으로
//   node tools/sync.mjs --push [id]  스튜디오의 JSON을 앱의 Shared/Themes로 복사하고 비교 (앱 저장소에 쓰는 것은 이때뿐)
//   --app <경로>                    앱 저장소 (기본 ~/Developer/KeyKong)
// 비교하지 않는 것: 효과 조각의 그림·색·회전·투명도와 중간 장면, 판 무늬의 모양, 스티커 그림. 눈으로 확인한다.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { appThemes, appValues, readApp } from './sync/app.mjs';
import { readStudio } from './sync/studio.mjs';

const ROOT = path.join(import.meta.dirname, '..');

/* ---------- 비교. 모든 차이는 "JSON → 앱" 순서로 적는다 ---------- */
const hex = ([r, g, b, a]) => a === 0 ? '없음' : '#' + [r, g, b].map((n) => Math.round(n).toString(16).padStart(2, '0')).join('') + (a < 1 ? ` ${Math.round(a * 100)}%` : '');
const sameColor = (a, b) => (a[3] === 0 && b[3] === 0) || (a.slice(0, 3).every((n, i) => Math.abs(n - b[i]) <= 3) && Math.abs(a[3] - b[3]) <= 0.06);

function compareFace(name, s, a) {
  const out = [], col = (label, x, y) => { if (!sameColor(x, y)) out.push(`${name} ${label} ${hex(x)} → ${hex(y)}`); };
  col('위쪽 색', s.fill[0].color, a.fill[0]);
  col('아래쪽 색', s.fill.at(-1).color, a.fill.at(-1));
  // 앱은 두 색을 잇기만 하므로, 중간 색이 그 사이에서 벗어나면 모양이 달라진다
  const mid = s.fill.slice(1, -1).filter(({ at, color }) => color.slice(0, 3).some((n, i) => Math.abs(n - (a.fill[0][i] + (a.fill.at(-1)[i] - a.fill[0][i]) * at)) > 5));
  if (mid.length) out.push(`${name} 중간 색 ${mid.map((m) => hex(m.color)).join(', ')} → 없음`);
  col('글자색', s.text, a.text);
  col('아래 두께 색', s.lip, a.lip);
  if (s.lipHeight !== a.lipHeight) out.push(`${name} 아래 두께 ${s.lipHeight} → ${a.lipHeight}`);
  col('윗면 빛', s.shine, a.shine);
  col('테두리', s.stroke, a.stroke);
  const lost = s.outer.filter((x) => !a.outer.some((y) => sameColor(x, y))), added = a.outer.filter((y) => !s.outer.some((x) => sameColor(x, y)));
  if (lost.length || added.length) out.push(`${name} 바깥 그림자 ${lost.map(hex).join(', ') || '없음'} → ${added.map(hex).join(', ') || '없음'}`);
  return out;
}
function compareStyle(s, a) {
  const out = [];
  for (const [k, label] of Object.entries({ board: '판', pop: '글자 풍선', bar: '막대 글자', icon: '아이콘', accent: '강조색', press: '누름 빛' }))
    if (!sameColor(s[k], a[k])) out.push(`${label} ${hex(s[k])} → ${hex(a[k])}`);
  if (s.pattern !== a.pattern) out.push(`판 무늬 ${s.pattern} → ${a.pattern}`);
  if (s.radius !== a.radius) out.push(`모서리 ${s.radius} → ${a.radius}`);
  if (s.shift !== a.shift) out.push(`글자 내림 ${s.shift} → ${a.shift}`);
  if (s.letters.length && a.letters.length) {
    const bad = s.letters.flatMap((row, r) => row.map((f, i) => compareFace('', f, a.letters[r][i % a.letters[r].length]).length)).filter(Boolean).length;
    if (bad) out.push(`키마다 다른 글자 키 ${bad}개의 색이 다름`);
  } else {
    if (s.letters.length || a.letters.length) out.push(`키마다 다른 색 ${s.letters.length ? '있음 → 없음' : '없음 → 있음'}`);
    out.push(...compareFace('글자 키', s.key, a.key));
  }
  return [...out, ...compareFace('기능키', s.mod, a.mod), ...compareFace('리턴', s.ret, a.ret)];
}

// 항목: [이름, 단위, 허용 오차, 값에 비례하는 허용 오차]
const FX = { w: ['폭', '', 1], h: ['높이', '', 1], x: ['시작 x', '', 1], y: ['시작 y', '', 1], dx: ['가로 이동', '', 1.5], dy: ['세로 이동', '', 1.5], top: ['최고 높이', '', 1.5], grow: ['최대 크기', '배', 0.05], delay: ['지연', 'ms', 5], dur: ['길이', 'ms', 5], ease25: ['빠르기 곡선', '', 0.04], ease50: ['빠르기 곡선', '', 0.04], ease75: ['빠르기 곡선', '', 0.04] };
const SOUND = { f: ['음높이', 'Hz', 1, 0.02], end: ['끝 음높이', 'Hz', 1, 0.02], q: ['필터 폭', '', 0.05], t: ['지연', 'ms', 3], dur: ['길이', 'ms', 2], vol: ['세기', '', 0.012], attack: ['시작 시간', 'ms', 1] };
const num = (n) => String(Math.abs(n) >= 10 ? Math.round(n) : Math.round(n * 100) / 100);
const span = ([lo, hi]) => num(lo) === num(hi) ? num(lo) : `${num(lo)}~${num(hi)}`;
const plain = (field) => field.startsWith('ease');

// 조각 둘이 얼마나 다른지. 값마다 오차의 몇 배인지 더한다
function distance(s, a, spec) {
  const off = [];
  let cost = s.type === a.type ? 0 : 100;
  for (const [k, [, , abs, rel = 0]] of Object.entries(spec)) {
    const [x, y] = [s.range[k], a.range[k]];
    // 뽑은 범위의 끝은 조금씩 흔들리므로 범위의 5%만큼 더 봐준다
    const tol = abs + rel * Math.abs(x[1]) + 0.05 * Math.max(x[1] - x[0], y[1] - y[0]);
    const d = Math.max(Math.abs(x[0] - y[0]), Math.abs(x[1] - y[1])) / tol;
    cost += Math.min(d, 20);
    if (d > 1) off.push(k);
  }
  return { cost, off };
}
const length = ({ pieces }, start) => Math.max(0, ...pieces.map((p) => p.range[start][1] + p.range.dur[1]));
function comparePieces(name, s, a, spec, unit) {
  const start = spec === FX ? 'delay' : 't', count = (x) => span([x.counts[0], x.counts.at(-1)]);
  if (count(s) !== count(a)) return [`${name}: ${unit} ${count(s)}개 → ${count(a)}개, 전체 길이 ${num(length(s, start))} → ${num(length(a, start))}ms`];
  // 순서가 달라도 되므로 가장 비슷한 것끼리 짝짓는다
  const pairs = s.pieces.flatMap((x, i) => a.pieces.map((y, j) => ({ i, j, ...distance(x, y, spec) }))).sort((p, q) => p.cost - q.cost);
  const usedS = new Set(), usedA = new Set(), groups = [];
  for (const p of pairs) {
    if (usedS.has(p.i) || usedA.has(p.j)) continue;
    usedS.add(p.i); usedA.add(p.j);
    if (!p.off.length && s.pieces[p.i].type === a.pieces[p.j].type) continue;
    const [x, y] = [s.pieces[p.i], a.pieces[p.j]];
    // 똑같은 조각끼리 똑같이 다르면 한 줄로 묶는다
    const same = groups.find((g) => g.off.join() === p.off.join() && alike(g.x, x, p.off, spec) && alike(g.y, y, p.off, spec));
    if (same) { same.n++; same.x = merge(same.x, x); same.y = merge(same.y, y); } else groups.push({ x, y, off: p.off, n: 1 });
  }
  return groups.map(({ x, y, off, n }) => {
    const parts = off.filter((k) => !plain(k)).map((k) => `${spec[k][0]} ${span(x.range[k])} → ${span(y.range[k])}${spec[k][1]}`);
    if (off.some(plain)) parts.push('빠르기 곡선이 다름');
    if (x.type !== y.type) parts.unshift(`종류 ${x.type} → ${y.type}`);
    return `${name}${n > 1 ? ` (${unit} ${n}개)` : ''}: ${parts.join(', ')}`;
  });
}
const alike = (p, q, keys, spec) => p.type === q.type && !distance(p, q, spec).off.some((k) => keys.includes(k));
const merge = (p, q) => ({ type: p.type, range: Object.fromEntries(Object.entries(p.range).map(([k, r]) => [k, [Math.min(r[0], q.range[k][0]), Math.max(r[1], q.range[k][1])]])) });

function compareTheme(s, a, kong) {
  const c = s.values.character;
  const info = [['이름', c.name, kong.name], ['설명', c.label, kong.label], ['등급', c.rarity, kong.rarity]]
    .filter(([, x, y]) => x !== y).map(([k, x, y]) => `${k} ${x} → ${y}`);
  const kinds = { letter: '글자', space: '스페이스', delete: '지우기', mod: '기능키', return: '리턴', letterHigh: '글자(높은 음)' };
  const sound = Object.fromEntries(Object.keys(kinds).map((k) => [k, comparePieces(kinds[k], s.sound[k], a.sound[k], SOUND, '음')]));
  if (sound.letter.length) sound.letterHigh = [];   // 같은 말을 두 번 하지 않는다
  return { info, style: compareStyle(s.style, a.style), sound: Object.values(sound).flat(), fx: !s.fx ? [] : ['letter', 'space', 'return'].flatMap((k) => comparePieces(kinds[k], s.fx[k], a.fx[k], FX, '조각')) };
}

/* ---------- 앱만 다르게 쓰는 값 (overrides.ios) ---------- */
const PART = { radius: '모서리', legendShift: '글자 내림', colors: '색', keys: '키', effects: '효과', sounds: '소리' };
const brief = (v) => v === undefined || v === null ? '없음' : Array.isArray(v) && typeof v[0] === 'object' ? `${v.length}개` : JSON.stringify(v).replaceAll('"', '');
function overrides({ overrides: o = {}, ...base }) {
  const walk = (b, v, at) => (v && typeof v === 'object' && !Array.isArray(v) && b && typeof b === 'object')
    ? Object.entries(v).flatMap(([k, x]) => walk(b[k], x, [...at, k])) : [`${[PART[at[0]] ?? at[0], at.slice(1).join('.')].filter(Boolean).join(' ')} ${at.join() === 'effects' && v === null ? '공통 수치 → 앱 코드의 전용 효과' : `${brief(b)} → ${brief(v)}`}`];
  return walk(base, o.ios ?? {}, []);
}

/* ---------- id 연결표와 JSON 파일 ---------- */
function checkMap(map, kongs, studio, copies) {
  const out = [];
  for (const k of kongs) {
    const m = map.find((x) => x.theme === k.theme);
    if (!m) { out.push(`${k.name}: 연결표에 없음`); continue; }
    const product = k.starter ? null : 'kong_' + k.kongId.replaceAll('-', '_');
    if (m.name !== k.name || m.kongId !== k.kongId || m.product !== product) out.push(`${k.name}: 연결표가 앱과 다름`);
    if (m.source === 'studio' && !studio[k.theme]) out.push(`${k.name}: 원본이 스튜디오인데 themes/${k.theme}.json이 없음`);
    if (m.source === 'app' && (studio[k.theme] || k.theme in copies)) out.push(`${k.name}: 원본이 앱인데 공통 JSON이 있음 (앱 코드의 값을 덮어쓴다)`);
  }
  for (const m of map) if (!kongs.some((k) => k.theme === m.theme)) out.push(`${m.name}: 연결표에만 있고 앱에 없음`);
  for (const id of Object.keys(copies)) if (!studio[id]) out.push(`${id}: 앱에만 JSON이 있음`);
  for (const id of Object.keys(studio)) if (!kongs.some((k) => k.theme === id)) out.push(`${id}: 스튜디오에만 있고 앱에 없음`);
  return out;
}

/* ---------- 출력 ---------- */
const width = (s) => [...s].reduce((n, c) => n + (c >= '\u1100' ? 2 : 1), 0);
const pad = (s, n) => s + ' '.repeat(Math.max(0, n - width(s)));
const git = (dir, ...args) => execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8' }).trimEnd();
const version = (dir, sub) => ({ commit: git(dir, 'rev-parse', '--short', 'HEAD'), uncommitted: git(dir, 'status', '--porcelain', '--', sub).split('\n').filter(Boolean).map((l) => l.slice(3)) });
const LABEL = { file: 'JSON', info: '정보', style: '색·모양', sound: '소리', fx: '효과' };

function run() {
  const { values: opt, positionals: [only] } = parseArgs({ allowPositionals: true, options: { json: { type: 'boolean' }, push: { type: 'boolean' }, app: { type: 'string', default: path.join(os.homedir(), 'Developer/KeyKong') } } });
  const map = JSON.parse(fs.readFileSync(path.join(ROOT, 'themes/app-map.json'), 'utf8'));
  if (only && !map.some((m) => m.theme === only)) throw new Error(`없는 테마예요: ${only}\n쓸 수 있는 id: ${map.map((m) => m.theme).join(', ')}`);
  const studio = readStudio(ROOT), source = (id) => fs.readFileSync(path.join(ROOT, 'themes', `${id}.json`), 'utf8');
  if (opt.push) {
    const list = map.filter((m) => m.source === 'studio' && studio[m.theme] && (!only || m.theme === only)), old = appValues(opt.app);
    if (!list.length) throw new Error(`${only}: 앱이 원본이라 보낼 JSON이 없어요.`);
    if (!fs.existsSync(path.join(opt.app, 'Shared'))) throw new Error(`앱 저장소를 찾지 못했어요: ${opt.app}`);
    fs.mkdirSync(appThemes(opt.app), { recursive: true });
    const sent = list.filter((m) => old[m.theme] !== source(m.theme));
    for (const m of sent) fs.writeFileSync(path.join(appThemes(opt.app), `${m.theme}.json`), source(m.theme));
    console.error(sent.length ? `앱으로 복사함: ${sent.map((m) => m.name).join(', ')}` : '앱의 JSON이 이미 최신이에요.');
  }
  const app = readApp(opt.app), copies = appValues(opt.app);

  const themes = map.filter((m) => !only || m.theme === only).map((m) => {
    const kong = app.kongs.find((k) => k.theme === m.theme);
    if (m.source === 'app' || !studio[m.theme] || !kong) return { ...m, status: m.source === 'app' ? '앱이 원본' : '비교 못 함', diffs: null };
    const file = !(m.theme in copies) ? ['앱에 JSON이 없음'] : copies[m.theme] !== source(m.theme) ? ['앱의 JSON이 스튜디오와 다름 (--push로 보내기)'] : [];
    const diffs = { file, ...compareTheme(studio[m.theme], app.themes[m.theme], kong) }, ios = overrides(studio[m.theme].values);
    return { ...m, status: Object.values(diffs).some((d) => d.length) ? '다름' : '같음', diffs, ios };
  });
  const result = { studio: version(ROOT, 'themes'), app: version(opt.app, 'Shared'), map: checkMap(map, app.kongs, studio, copies), themes };
  if (opt.json) return console.log(JSON.stringify(result, null, 2));

  for (const [name, v] of [['스튜디오', result.studio], ['앱', result.app]])
    console.log(`${pad(name, 9)}${v.commit}${v.uncommitted.length ? `  커밋 안 됨: ${v.uncommitted.join(', ')}` : ''}`);
  if (only) {
    const [t] = themes;
    console.log(`\n${t.name} (${t.theme}): ${t.status}${t.diffs ? '   JSON → 앱' : ''}`);
    for (const [k, list] of Object.entries(t.diffs ?? {})) if (list.length) console.log(`\n${LABEL[k]}\n${list.map((d) => '  ' + d).join('\n')}`);
    if (t.ios?.length) console.log(`\n앱만 일부러 다름 (overrides.ios)   스튜디오 → 앱\n${t.ios.map((d) => '  ' + d).join('\n')}`);
  } else {
    console.log(`\n${pad('테마', 14)}${pad('id', 16)}${pad('상태', 11)}${Object.values(LABEL).map((l) => pad(l, 9)).join('')}일부러 다름`);
    for (const t of themes) console.log(`${pad(t.name, 14)}${pad(t.theme, 16)}${pad(t.status, 11)}${t.diffs ? Object.keys(LABEL).map((k) => pad(t.diffs[k].length ? String(t.diffs[k].length) : '-', 9)).join('') + (t.ios.length || '-') : ''}`.trimEnd());
    console.log('\n숫자는 다른 항목 수. "일부러 다름"은 JSON의 overrides.ios에 적힌 값이다. 자세히 보기: node tools/sync.mjs <id>');
  }
  if (result.map.length) console.log(`\nid 연결표 확인 필요\n${result.map.map((x) => '  ' + x).join('\n')}`);
}
try { run(); } catch (e) { console.error(e.message); process.exitCode = 2; }
