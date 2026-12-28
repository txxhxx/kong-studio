// 스튜디오 테마(themes/<id>.js)를 실제로 실행해 앱(main.swift)과 같은 모양의 값으로 만든다.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const G = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'geometry.json'), 'utf8'));

export function readStudio(root) {
  const css = fs.readFileSync(path.join(root, 'studio/keyboard.css'), 'utf8');
  const defaults = {};
  for (const [, k, v] of css.matchAll(/^\s+(--kk-[a-z-]+):\s*([^;]+);/gm)) defaults[k] ??= v;
  const themes = {};
  for (const f of fs.readdirSync(path.join(root, 'themes')).filter((f) => f.endsWith('.js')).sort()) {
    let t;
    const KKThemes = { register: (x) => { t = x; } };
    vm.runInNewContext(fs.readFileSync(path.join(root, 'themes', f), 'utf8'), { KKThemes, queueMicrotask: () => {}, CSS: { escape: String } }, { filename: f });
    const s = { ...defaults, ...t.style };
    themes[t.id] = { character: t.character, style: styleOf(t, s), fx: fxOf(t), sound: soundOf(t) };
  }
  return themes;
}

/* ---------- 색 ---------- */
// 괄호 밖의 쉼표에서만 나눈다
const split = (v) => v.split(/,(?![^(]*\))/).map((x) => x.trim());
export function color(v) {
  v = v.trim();
  if (v === 'transparent') return [0, 0, 0, 0];
  let m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(v);
  if (m) { const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1]; return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).concat(1); }
  m = /^rgba?\(([^)]+)\)$/.exec(v);
  if (m) { const n = m[1].split(',').map(Number); return [n[0], n[1], n[2], n[3] ?? 1]; }
  return null;
}
// 한 색 또는 위에서 아래로 가는 그라데이션. 둥근 그라데이션처럼 이 모양이 아니면 null
function fill(v) {
  if (v.includes('radial-gradient')) return null;
  const flat = color(v);
  if (flat) return [{ at: 0, color: flat }, { at: 1, color: flat }];
  const m = /linear-gradient\(180deg, *(.+)\)$/.exec(v);   // 그림이 위에 얹혀 있으면 맨 아래 층
  if (!m) return null;
  const stops = split(m[1]).map((x) => { const p = / ([\d.]+)%$/.exec(x); return { at: p ? p[1] / 100 : null, color: color(p ? x.slice(0, p.index) : x) }; });
  if (stops.some((x) => !x.color)) return null;
  stops.forEach((x, i) => { x.at ??= i / (stops.length - 1); });
  return stops;
}
// box-shadow를 앱의 KeyFace가 나누는 대로 나눈다
function edge(v) {
  const out = { lip: [0, 0, 0, 0], lipHeight: 0, shine: [0, 0, 0, 0], stroke: [0, 0, 0, 0], outer: [], extra: 0 };
  for (const part of split(v)) {
    const c = color(/(#[0-9a-f]+|rgba?\([^)]+\))/i.exec(part)?.[0] ?? '');
    const [x = 0, y = 0, blur = 0, spread = 0] = part.replace(/#[0-9a-f]+|rgba?\([^)]+\)/gi, '').match(/-?[\d.]+/g)?.map(Number) ?? [];
    if (!c) out.extra++;
    else if (!part.startsWith('inset')) out.outer.push(c);
    else if (y < 0 && !blur && !x) { out.lip = c; out.lipHeight = -y; }
    else if (y > 0 && !blur && !x) out.shine = c;
    else if (!x && !y && !blur && spread) out.stroke = c;
    else if (!x) out.extra++;   // 앱에 자리가 없는 안쪽 그림자. 옆면의 옅은 빛은 넘어간다
  }
  return out;
}
const face = (s, k) => {
  const get = (part) => s[`--kk-${k}${part}`].replace(/var\((--kk-[a-z-]+)\)/g, (_, n) => s[n]);
  return { fill: fill(get('')), text: color(get('-fg')), ...edge(get('-edge')) };
};
function styleOf(t, s) {
  const get = (k) => color(s[k].replace(/^var\((--kk-[a-z-]+)\)$/, (_, n) => s[n]));
  return {
    board: get('--kk-board'), pattern: !!t.style['--kk-board-image'], key: face(s, 'key'), mod: face(s, 'mod'), ret: face(s, 'ret'),
    letters: t.keyStyle ? [10, 9, 7].map((n, row) => Array.from({ length: n }, (_, i) => face({ ...s, ...t.keyStyle(row, i) }, 'key'))) : [],
    radius: parseFloat(s['--kk-radius']), shift: parseFloat(s['--kk-legend-shift'] ?? 0),
    pop: get('--kk-pop'), bar: get('--kk-bar-fg'), icon: get('--kk-icon'), accent: get('--kk-accent'),
    press: color(typeof t.press === 'function' ? t.press(1) : t.press),
  };
}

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
function fxOf(t) {
  let made = [];
  const OUT = 'cubic-bezier(0.2, 0, 0, 1)';
  const node = (k) => ({ dataset: { k }, classList: { contains: (c) => c === (k === 'return' ? 'ret' : k === 'g' ? 'letter' : '') }, cloneNode: () => ({ querySelectorAll: () => [], innerHTML: '' }) });
  const kit = {
    R, OUT, pick: (a) => a[Math.floor(Math.random() * a.length)], pal: t.pal ?? {}, svg: t.svg ?? {}, streak: () => 0, rowIndex: () => 1, keys: () => [],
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
