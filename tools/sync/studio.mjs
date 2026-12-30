// 앱이 가져야 할 값을 공통 JSON(themes/<id>.json)에서 만든다. 앱(main.swift)과 같은 모양이다.
// 색·모양은 JSON 그대로이고, 소리와 효과는 스튜디오의 엔진과 테마 코드를 JSON 값으로 실행해 얻는다.
// 앱이 일부러 다르게 쓰는 값(overrides.ios)은 먼저 덮어쓰므로 "다름"으로 나오지 않는다.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { readValues, themeIds } from '../../server/themes.mjs';

const G = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'geometry.json'), 'utf8'));

// 묶음은 안쪽까지 합치고, 목록과 값은 통째로 바꾼다. null은 지운다 (앱의 ThemeValues.merge와 같다)
const isGroup = (v) => v && typeof v === 'object' && !Array.isArray(v);
export function merge(base, over = {}) {
  const out = { ...base };
  for (const [k, v] of Object.entries(over)) if (v === null) delete out[k]; else out[k] = isGroup(v) ? merge(isGroup(out[k]) ? out[k] : {}, v) : v;
  return out;
}

/** 공통 JSON이 있는 테마: { id: { values, style, sound, fx } }. 앱 전용 효과를 쓰는 테마는 fx가 null */
export function readStudio(root) {
  const dir = path.join(root, 'themes'), core = fs.readFileSync(path.join(root, 'studio/_core.js'), 'utf8');
  const themes = {};
  for (const id of themeIds(dir)) {
    const values = readValues(dir, id);
    if (!values?.keys) continue; // 키 색이 없는 JSON은 이름 정보만 둔 것이다 (앱이 원본인 bomb)
    const ios = merge(values, values.overrides?.ios);
    // 색은 웹의 테마 코드가 원래 값을 읽으므로 소리와 효과만 앱의 값으로 바꿔 실행한다
    const sandbox = vm.createContext({ console, navigator: {}, queueMicrotask: () => {}, CSS: { escape: String }, document: { createElement: () => ({}), head: { appendChild() {} } } });
    sandbox.window = sandbox;
    vm.runInContext(core, sandbox, { filename: '_core.js' });
    sandbox.KKThemes.define({ ...values, sounds: ios.sounds, effects: ios.effects ?? values.effects });
    vm.runInContext(fs.readFileSync(path.join(dir, `${id}.js`), 'utf8'), sandbox, { filename: `${id}.js` });
    const t = sandbox.KKThemes.get(id);
    themes[id] = { values, style: styleOf(ios), sound: soundOf(t), fx: ios.effects ? fxOf(t, sandbox.KKThemes.numbers(t.effects)) : null };
  }
  return themes;
}

/* ---------- 색 ---------- */
const NONE = [0, 0, 0, 0];
const color = (v) => v ? [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16)).concat(v.length > 7 ? parseInt(v.slice(7), 16) / 255 : 1) : NONE;
function face(k, bricks) {
  const b = bricks?.[k.brick];
  // 블록 키의 두께와 그림자는 양쪽의 그리기 코드에 있다 (lego.js, BrickDrawing.swift)
  if (b) k = { fill: [b.top, b.top], text: b.text, shine: b.hi, lip: { color: b.shade, height: 4 }, shadow: { color: '#00000061' } };
  const fill = k.fill.map((x, i, all) => (typeof x === 'string' ? { at: i / Math.max(1, all.length - 1), color: color(x) } : { at: x.at, color: color(x.color) }));
  return { fill, text: color(k.text), lip: color(k.lip?.color), lipHeight: k.lip?.height ?? 0, shine: color(k.shine), stroke: color(k.stroke), outer: [k.shadow, k.glow].filter(Boolean).map((x) => color(x.color)) };
}
const styleOf = ({ colors: c, keys, bricks, letters = [], pattern, radius = 0, legendShift = 0 }) => ({
  pattern, radius, shift: legendShift, letters: letters.map((row) => row.map((name) => face({ brick: name }, bricks))),
  ...Object.fromEntries(['key', 'mod', 'ret'].map((k) => [k, face(keys[k], bricks)])),
  ...Object.fromEntries(['board', 'pop', 'bar', 'icon', 'accent', 'press'].map((k) => [k, color(c[k])])),
});

/* ---------- 난수가 섞인 값은 여러 번 뽑아 최솟값과 최댓값으로 적는다 ---------- */
function sample(make) {
  const pieces = [], counts = new Set();
  for (let n = 0; n < 400; n++) {
    const made = make();
    counts.add(made.length);
    made.forEach(({ type = '', ...v }, i) => {
      if (!pieces[i]) { pieces[i] = { type, range: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, [x, x]])) }; return; }
      for (const [k, x] of Object.entries(v)) { const r = pieces[i].range[k]; r[0] = Math.min(r[0], x); r[1] = Math.max(r[1], x); }
    });
  }
  return { counts: [...counts].sort((a, b) => a - b), pieces };
}

/* ---------- 효과 ---------- */
const R = (a, b) => a + Math.random() * (b - a);
const EASE = { linear: [0, 0, 1, 1], ease: [0.25, 0.1, 0.25, 1], 'ease-in': [0.42, 0, 1, 1], 'ease-out': [0, 0, 0.58, 1], 'ease-in-out': [0.42, 0, 0.58, 1] };
function ease(name, x) {
  const [x1, y1, x2, y2] = EASE[name] ?? name.match(/-?[\d.]+/g).map(Number);
  const at = (a, b, t) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  let lo = 0, hi = 1;
  for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (at(x1, x2, m) < x) lo = m; else hi = m; }
  return at(y1, y2, lo);
}
function pose(frame) {
  const p = { x: 0, y: 0, grow: 1 };
  let scaled = null;
  for (const [, fn, args] of (frame.transform ?? '').matchAll(/(\w+)\(([^)]*)\)/g)) {
    const n = args.split(',').map(parseFloat);
    if (fn === 'translate') { p.x += n[0]; p.y += n[1] ?? 0; }
    if (fn === 'translateX') p.x += n[0];
    if (fn === 'translateY') p.y += n[0];
    if (fn.startsWith('scale')) scaled = (scaled ?? 1) * Math.max(...n.map(Math.abs));
  }
  p.grow = scaled ?? 1;
  return p;
}
function fxOf(t, n) {
  let made = [];
  const OUT = 'cubic-bezier(0.2, 0, 0, 1)';
  const node = (k) => ({ dataset: { k }, classList: { contains: (c) => c === (k === 'return' ? 'ret' : k === 'g' ? 'letter' : '') }, cloneNode: () => ({ querySelectorAll: () => [], innerHTML: '' }) });
  const kit = {
    R, OUT, pick: (a) => a[Math.floor(Math.random() * a.length)], pal: t.pal ?? {}, svg: t.svg ?? {}, n, streak: () => 0, rowIndex: () => 1, keys: () => [],
    kk: { offsetWidth: G.width, offsetHeight: G.height, querySelector: () => null, querySelectorAll: () => [] },
    nudgeKey: () => {}, lightKey: () => {}, rectOf: () => rect(G.letter),
    // studio/fx.js의 arc와 같다
    arc: (dx, dy, fall, rot = 0, s0 = 0.6, s1 = 1) => [{ transform: `scale(${s0})` }, { transform: `translate(${dx * 0.6}px,${dy}px) scale(${s1})` }, { transform: `translate(${dx}px,${dy + fall}px) scale(${s1 * 0.9})` }],
    spawn(x, y, { w = 0, h = 0 }, frames, o) {
      const poses = frames.filter((f) => f.transform).map(pose);
      if (!poses.length) poses.push(pose({}));
      const [a, z] = [poses[0], poses.at(-1)], e = o.easing ?? OUT;
      made.push({ w, h, x: x + a.x, y: y + a.y, dx: z.x - a.x, dy: z.y - a.y, top: Math.min(...poses.map((p) => p.y)) - a.y, grow: Math.max(...poses.map((p) => p.grow)),
        delay: o.delay ?? 0, dur: o.duration, ease25: ease(e, 0.25), ease50: ease(e, 0.5), ease75: ease(e, 0.75) });
      return { remove() {} };
    },
  };
  const fx = t.fx(kit);
  const rect = (r) => ({ ...r, cx: r.x + r.w / 2, cy: r.y + r.h / 2 });
  const board = { w: G.width, h: G.height, keysTop: G.keysTop, keysBottom: G.keysBottom };
  const run = (f) => sample(() => { made = []; f(); return made; });
  return {
    letter: run(() => fx.tap3(rect(G.letter), null, node('g'), 'g')),
    space: run(() => { fx.tap3(rect(G.space), null, node('space'), ' '); fx.word(rect(G.space)); }),
    return: run(() => { fx.tap3(rect(G.ret), null, node('return')); fx.send(board); }),
  };
}

/* ---------- 소리 ---------- */
function soundOf(t) {
  let made = [];
  // 기본값은 studio/sound.js와 같다
  const voice = (type, { f, end, q = 0, t = 0, dur, vol = 0.5, attack }) => made.push({ type, f, end: end ?? f, q, t: t * 1000, dur: dur * 1000, vol, attack: attack * 1000 });
  const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
  const set = t.sound({
    tone: ({ type = 'sine', glide, dur = 0.08, attack = 0.002, ...o }) => voice(type, { ...o, end: glide, dur, attack }),
    noise: ({ filter = 'bandpass', f = 2000, q = 1, sweep, dur = 0.03, attack = 0.001, ...o }) => voice(filter, { ...o, f, q, end: sweep, dur, attack }),
    jitter: (f, amt = 0.04) => f * (1 + (Math.random() * 2 - 1) * amt),
    noteOf: (key, base) => base * 2 ** (PENTA[key.charCodeAt(0) % 10] / 12),
  });
  const run = (kind, key) => sample(() => { made = []; set[kind](key); return made; });
  // 'd'와 'i'는 앱의 0번, 5번 음
  return { letter: run('letter', 'd'), letterHigh: run('letter', 'i'), space: run('space'), delete: run('delete'), mod: run('mod'), return: run('return') };
}
