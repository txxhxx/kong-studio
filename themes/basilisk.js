/* 바실리스크 · "Stone Gaze" — 눈빛으로 상대를 돌로 만든다는 전설의 뱀
   압도하는 장면: 보내면 거대한 바실리스크가 키 뒤로 기어들어 와 토네이도처럼 나선으로 키보드를 휘감고(뒤→앞→뒤), 화면 밖으로 사라진다. 지나간 키는 돌로 굳었다가 부서진다
   컨셉: 깊은 초록과 은색의 지하 석실. 키보드 밑으로 뱀의 몸통이 지나간다
   키캡: 3D로 렌더한 그림. 안에서 초록 LED가 켜진 투명 키캡 → 글자 키와 스페이스, 밑에서 빛이 새는 회색 키캡 → 기능키,
         에메랄드 레진 위에 은빛 뱀이 똬리를 튼 아티산 키캡 → 리턴 (아이콘은 가운데 고리 안에 놓인다). 판은 3D로 렌더한 뱀 비늘
   효과: 뱀은 3D로 렌더한 몸통과 머리를 길을 따라 이어 그린다. 길마다 깊이(z)가 있어 뒤에서는 키에 가려지고 작고 어둡게, 앞에서는 크고 그림자가 멀리 진다.
         칠 때는 작은 뱀이 앞 키 밑에서 나와 지금 키 밑으로 파고들고, 비늘 틈으로 빛이 번진다
   ※ 모든 효과는 canvas 한 장에 그린다. 다음 글자를 치면 거대한 뱀은 바로 물러난다 */
(function () {
const BOARD = KKThemes.asset('basilisk', 'basilisk-board.webp'), BODY = KKThemes.asset('basilisk', 'basilisk-body.webp'), HEAD = KKThemes.asset('basilisk', 'basilisk-head.webp');
const PIC = {};
if (typeof Image !== 'undefined') for (const src of [BOARD, BODY, HEAD]) { PIC[src] = new Image(); PIC[src].src = src; } // 첫 화면 전에 미리 읽는다
const ready = (src) => PIC[src]?.complete && PIC[src].naturalWidth > 0;
const V = KKThemes.valuesOf('basilisk');

// ---------- 키캡: 한 줄로 늘어놓은 그림에서 자기 것만 보여 준다 (원본은 tools/mascot/basilisk-keys.html의 PARTS, 순서와 폭이 같아야 한다) ----------
const KEYS = KKThemes.asset('basilisk', 'basilisk-keys.webp');
if (typeof Image !== 'undefined') new Image().src = KEYS;
const PARTS = [['clear', 33.3], ['sym', 49.26], ['on', 42], ['mod', 42], ['wide', 92], ['space', 201], ['spaceEn', 191], ['ret', 84], ['retEn', 92]], GAP = 8, HIGH = 50, AT = {};
let edge = 4;
for (const [k, w] of PARTS) { AT[k] = { x: edge, w }; edge += w + GAP; }
const SHEET = edge - 4, pc = (v) => `${Math.round(v * 1e4) / 100}%`;
const part = (sel, k) => `:theme ${sel} { background-size: ${pc(SHEET / AT[k].w)} ${pc(HIGH / 42)}; background-position: ${pc(AT[k].x / (SHEET - AT[k].w))} 50%; }`;
const LAST = '.kk-row:nth-child(4):has(.w-emoji)'; // 한글 자판의 맨 아랫줄
const DIM = 'linear-gradient(180deg, #04100ad9 0, #04100aa6 40px, #04100a26 56px, #04100a26 252px, #04100a99 100%)'; // 추천 단어와 아래 아이콘이 잘 보이게 어둡게

/* ---------- 그림: 크기에 맞춰 한 번만 줄여 두고 다시 쓴다 ---------- */
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.ceil(w), height: Math.ceil(h) });
const PERIOD = 3.84, TALL = 1.08; // 몸통 그림의 길이와 높이 (몸의 지름이 1). 원본은 tools/mascot/basilisk.html
const skins = new Map();
function skin(px) { // px: 몸의 지름(기기 픽셀)
  if (!skins.has(px)) {
    const w = Math.round(PERIOD * px), h = Math.ceil(TALL * px), more = Math.ceil(px), body = canvas(w + more, h), b = body.getContext('2d'), head = canvas(2.4 * px, 1.68 * px), g = head.getContext('2d');
    b.imageSmoothingQuality = g.imageSmoothingQuality = 'high';
    b.drawImage(PIC[BODY], 0, 0, w, h); b.drawImage(PIC[BODY], w, 0, w, h); // 이어 붙는 자리에서 끊기지 않게 앞부분을 덧댄다
    g.drawImage(PIC[HEAD], 0, 0, head.width, head.height);
    skins.set(px, { body, head, w, h, px });
  }
  return skins.get(px);
}
let shade = null, rock = null;
function shadow() { // 부드러운 그림자 한 점
  if (!shade) { shade = canvas(64, 64); const g = shade.getContext('2d'), f = g.createRadialGradient(32, 32, 4, 32, 32, 32); f.addColorStop(0, '#000000'); f.addColorStop(0.55, '#00000080'); f.addColorStop(1, '#00000000'); g.fillStyle = f; g.fillRect(0, 0, 64, 64); }
  return shade;
}
function stone() { // 거친 돌의 결: 크기가 다른 잡음을 겹치고 왼쪽 위에서 빛을 준다
  if (rock) return rock;
  const n = 256, lay = [4, 9, 21, 60].map((k) => Array.from({ length: (k + 1) * (k + 1) }, Math.random)), at = (i, x, y) => {
    const k = [4, 9, 21, 60][i], u = (x / n) * k, v = (y / n) * k, a = Math.floor(u), b = Math.floor(v), s = u - a, t = v - b, z = lay[i], w = k + 1;
    return (z[b * w + a] * (1 - s) + z[b * w + a + 1] * s) * (1 - t) + (z[(b + 1) * w + a] * (1 - s) + z[(b + 1) * w + a + 1] * s) * t; };
  const high = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) high[y * n + x] = at(0, x, y) * 0.35 + at(1, x, y) * 0.3 + at(2, x, y) * 0.22 + at(3, x, y) * 0.13;
  rock = canvas(n, n); const g = rock.getContext('2d'), im = g.createImageData(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, d = high[i] - high[Math.min(n - 1, y + 1) * n + Math.min(n - 1, x + 1)], l = 88 + high[i] * 70 + d * 620; im.data.set([l * 0.94, l, l * 0.96, 255], i * 4); }
  g.putImageData(im, 0, 0);
  return rock;
}

/* ---------- 길: 점들을 부드럽게 이은 뒤 같은 간격으로 다시 나눈다. 점은 [x, y, z]이고 z는 -1(키 뒤) ~ 1(키 앞) ---------- */
const GRID = 3;
function track(points, sway = 0, wave = 1, phase = 0) {
  const raw = [], P = (i) => points[clamp(i, 0, points.length - 1)];
  for (let i = 0; i < points.length - 1; i++) for (let k = 0; k < 24; k++) {
    const t = k / 24, [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)];
    raw.push([0, 1, 2].map((n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3)));
  }
  raw.push(points.at(-1));
  const even = (line) => { const out = [line[0]]; let need = GRID; for (let i = 1; i < line.length; i++) { let [x0, y0, z0] = line[i - 1]; const [x1, y1, z1] = line[i]; let d = Math.hypot(x1 - x0, y1 - y0); while (d >= need) { const k = need / d; x0 += (x1 - x0) * k; y0 += (y1 - y0) * k; z0 += (z1 - z0) * k; out.push([x0, y0, z0]); d -= need; need = GRID; } need -= d; } return out; };
  let line = even(raw);
  const dir = (l, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); };
  if (sway) { // 몸을 좌우로 흔들며 간다. 양 끝은 제자리에 둔다
    const end = line.length * GRID;
    line = even(line.map(([x, y, z], i) => { const s = i * GRID, a = dir(line, i), k = Math.sin((s / wave) * TAU + phase) * sway * smooth(0, 24, s) * smooth(0, 24, end - s); return [x - Math.sin(a) * k, y + Math.cos(a) * k, z]; }));
  }
  const ang = line.map((_, i) => dir(line, i)), len = (line.length - 1) * GRID;
  return { len, line, at(s) { // 길의 앞뒤로 벗어나면 곧게 이어진다
    const i = clamp(Math.floor(s / GRID), 0, line.length - 2), k = s / GRID - i, a = line[i], b = line[i + 1];
    let turn = ang[i + 1] - ang[i]; if (turn > Math.PI) turn -= TAU; if (turn < -Math.PI) turn += TAU;
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, ang[i] + turn * clamp(k), clamp(a[2] + (b[2] - a[2]) * clamp(k), -1, 1)];
  } };
}

/* ---------- 뱀 한 마리: head는 길 위에서 머리가 있는 자리. side가 -1이면 키 뒤에 있는 부분만, 1이면 앞에 있는 부분만 그린다. end를 지난 부분은 그리지 않는다 ---------- */
const near = (z) => 1 + (z > 0 ? 0.26 : 0.30) * z; // 앞으로 나올수록 크다
function snake(g, way, head, side, { w, len, scale, end = Infinity }) {
  const s = skin(Math.max(8, Math.round(w * 1.2 * scale))), k = 1.2 * w / s.px, step = Math.max(1.6, w * 0.055), n = Math.ceil(len / step), dark = shadow(), ahead = Math.round((w * 1.05) / step), every = Math.max(1, Math.round((w * 0.2) / step));
  const thick = (u) => (0.03 + 0.97 * smooth(-0.04, 0.62, 1 - u / len)) * (1 - 0.13 * smooth(w * 3, w * 0.8, u)); // 꼬리로 갈수록 가늘고 목에서 살짝 잘록하다
  const base = g.getTransform(), alpha = g.globalAlpha, here = (z) => (side < 0 ? z < 0 : z >= 0);
  const drop = (u) => { // 높이 떠 있을수록 그림자가 멀리, 옅고 넓게 진다
    const at = head - u; if (at > end || u < -w * 0.5) return;
    const [x, y, , z] = way.at(at); if (!here(z)) return;
    const up = Math.max(0, z), d = w * near(z) * (1.5 + 0.5 * up) * (u < 0 ? 0.9 : thick(u)); g.globalAlpha = alpha * (0.24 - 0.10 * up); g.drawImage(dark, x - d / 2 + w * (0.05 + 0.13 * up), y - d / 2 + w * (0.10 + 0.34 * up), d, d); g.globalAlpha = alpha;
  };
  for (let i = n; i > 0; i--) {
    const u = i * step, at = head - u;
    if (i % every === 0) drop(u - ahead * step); // 몸보다 조금 앞에 그림자를 깔아, 먼저 지나간 몸 위에도 그림자가 진다
    if (u < w * 0.72 || at > end) continue;
    const [x, y, a, z] = way.at(at); if (!here(z)) continue;
    const t = thick(u) * near(z), long = step * 2.1, take = Math.min(s.body.width - s.w, (long / w) * s.px), sx = s.w - (((u / w) * s.px) % s.w), c = Math.cos(a), d = Math.sin(a), high = (s.h * k * t) / 1.2;
    g.transform(c, d, -d, c, x, y);
    g.drawImage(s.body, sx, 0, take, s.h, -long / 2, -high / 2, long, high);
    g.setTransform(base);
  }
  const [x, y, a, z] = way.at(head);
  if (head < end + w * 0.5 && here(z)) {
    const m = near(z) * w;
    g.translate(x, y); g.rotate(a);
    g.drawImage(s.head, -1.32 * m, -0.84 * m, 2.4 * m, 1.68 * m);
    g.setTransform(base);
  }
}

KKThemes.register({
  id: 'basilisk',
  released: '2026-12-30',
  style: { '--kk-board-image': `${DIM}, url("${BOARD}")` },
  extraCss: [
    ':theme { background-size: 100% 336px; background-repeat: no-repeat; }',
    // 상점의 미리보기에는 추천 단어 줄이 없다
    '.shop-kb :theme { background-position: 0 -44px; }',
    // 모양과 두께는 그림에 들어 있다. CSS는 키 밑에서 새어 나오는 빛과 판에 지는 그림자만 맡는다
    `:theme .kk-key { background-color: transparent; background-image: url("${KEYS}"); background-repeat: no-repeat; box-shadow: 0 0 7px 1px #1fe08a8c, 0 2px 3px #000000b3; }`,
    ':theme .kk-key.letter, :theme .kk-key.space { font-weight: 600; }',
    ':theme .kk-key.mod svg { scale: .88; }',
    ':theme .kk-key.w-emoji { font-size: 15px; }',
    ':theme .kk-key.ret { font-size: 11px; font-weight: 700; text-shadow: 0 0 3px #00140a, 0 0 2px #00140a, 0 1px 1px #00140a; }',
    ':theme .kk-key.ret svg { translate: 0 2.5px; scale: .68; stroke-width: 2.8; filter: drop-shadow(0 0 2px #00140a) drop-shadow(0 0 1px #00140a); }',
    `:theme .kk-key.mod.is-on { color: ${V.keys.key.text}; }`,
    part('.letter', 'clear'), part('.letter.w-sym', 'sym'), // 기호 자판의 셋째 줄은 키가 넓다
    part('.mod', 'mod'), part('.mod.is-on', 'on'), part('.mod[data-k="layer"]', 'wide'), part(`${LAST} .mod[data-k="layer"]`, 'mod'),
    part('.space', 'spaceEn'), part('.ret', 'retEn'), part(`${LAST} .space`, 'space'), part(`${LAST} .ret`, 'ret'),
    ':theme .kk-pop { background: linear-gradient(180deg, #b6ffd9 0%, #4fe59a 30%, #2bc478 100%); font-weight: 600; box-shadow: inset 0 1px 0 #ffffffcc, inset 0 0 0 1px #d9fff080, 0 4px 10px #000000b3; }',
  ].join('\n'),

  fx: ({ spawn, nudgeKey, rectOf, keys, kk, pal, n: { tap, word, send } }) => {
    /* ---------- 무대: canvas 한 장을 모든 효과가 같이 쓴다. 시각은 효과마다 띄운 조각의 재생 시각을 따른다 ---------- */
    let cv = null, g = null, tmp = null, raf = 0, actors = [], giant = null;
    const size = () => ({ w: kk?.offsetWidth || 393, h: kk?.offsetHeight || 336 });
    const scale = () => Math.min(2, Math.max(1.5, window.devicePixelRatio || 1));
    function act(dur, draw) {
      const { w, h } = size(), node = spawn(w / 2, h / 2, { w, h }, [{ opacity: 1 }, { opacity: 1 }], { duration: dur, easing: 'linear' });
      if (!node?.getAnimations || ![BOARD, BODY, HEAD].every(ready)) return null;
      const a = { node, time: node.getAnimations()[0], draw };
      actors.push(a);
      if (!cv) { cv = canvas(1, 1); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; g = cv.getContext('2d'); }
      paint(); // 누른 바로 그 순간에 첫 장면이 보인다
      if (!raf) raf = requestAnimationFrame(loop);
      return a;
    }
    function loop() { raf = 0; paint(); if (actors.length) raf = requestAnimationFrame(loop); }
    function paint() {
      actors = actors.filter((a) => a.node.isConnected);
      if (!actors.length) { cv.remove(); return; }
      if (!actors.some((a) => a.node === cv.parentNode)) actors.at(-1).node.append(cv);
      const { w, h } = size(), z = scale();
      if (cv.width !== Math.round(w * z) || cv.height !== Math.round(h * z)) { cv.width = Math.round(w * z); cv.height = Math.round(h * z); }
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(z, 0, 0, z, 0, 0);
      for (const a of actors) { g.save(); a.draw(g, a.time.currentTime || 0, a); g.restore(); }
    }

    /* ---------- 비늘 틈의 빛: 판의 비늘을 밝힌 그림에서 키 자리를 도려내 두고, 고리 모양으로 비춘다 ---------- */
    let lit = null, litFor = '', caps = null, back = null; // caps: 키의 모양만 남긴 그림, back: 키 뒤의 층
    function glowing() {
      const { w, h } = size(), z = scale(), all = [...keys()], sign = [w, h, z, all.map((k) => k.dataset.k).join('')].join();
      if (litFor === sign) return lit;
      litFor = sign; caps = canvas(w * z, h * z); { const c = caps.getContext('2d'); c.scale(z, z); c.fillStyle = '#04100a'; for (const k of all) { const q = rectOf(k); c.beginPath(); c.roundRect(q.x, q.y, q.w, q.h, V.radius); c.fill(); } }
      lit = canvas(w * z, h * z); const c = lit.getContext('2d'); c.scale(z, z);
      const top = kk.querySelector('.kk-bar')?.offsetHeight ? 0 : -44;
      c.drawImage(PIC[BOARD], 0, top, w, 336); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) c.drawImage(PIC[BOARD], 0, top, w, 336);
      c.globalCompositeOperation = 'multiply'; c.fillStyle = pal.gaze; c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = 'destination-out'; c.drawImage(caps, 0, 0, w, h);
      return lit;
    }
    function wave(c, x, y, far, t, power) { // t: 0~1
      if (t >= 1) return;
      const z = scale(), r = far * (0.25 + 0.75 * (1 - (1 - t) ** 2)), { w, h } = size(), x0 = Math.max(0, x - r), y0 = Math.max(0, y - r), x1 = Math.min(w, x + r), y1 = Math.min(h, y + r), W = Math.ceil((x1 - x0) * z), H = Math.ceil((y1 - y0) * z);
      if (W < 2 || H < 2) return;
      tmp ??= canvas(1, 1); if (tmp.width < W || tmp.height < H) { tmp.width = Math.max(tmp.width, W); tmp.height = Math.max(tmp.height, H); }
      const m = tmp.getContext('2d'); m.globalCompositeOperation = 'copy'; m.drawImage(glowing(), x0 * z, y0 * z, W, H, 0, 0, W, H);
      const f = m.createRadialGradient((x - x0) * z, (y - y0) * z, 0, (x - x0) * z, (y - y0) * z, r * z); f.addColorStop(0, `rgba(0,0,0,${0.75 * (1 - t)})`); f.addColorStop(0.62, 'rgba(0,0,0,.35)'); f.addColorStop(0.84, 'rgba(0,0,0,1)'); f.addColorStop(1, 'rgba(0,0,0,0)');
      m.globalCompositeOperation = 'destination-in'; m.fillStyle = f; m.fillRect(0, 0, tmp.width, tmp.height);
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = power * (1 - t) ** 0.8; c.drawImage(tmp, 0, 0, W, H, x0, y0, W / z, H / z); c.restore();
    }
    // 키 뒤를 지나는 부분: 따로 그려 어둡게 가라앉히고, 키의 그림자를 드리운 뒤 키 자리를 도려낸다. box는 다시 그릴 범위 [x, y, w, h]
    function behind(c, box, dim, draw) {
      glowing();
      const z = scale(), { w, h } = size(), x = Math.max(0, Math.floor(box[0])), y = Math.max(0, Math.floor(box[1])), W = Math.min(w - x, Math.ceil(box[2])), H = Math.min(h - y, Math.ceil(box[3]));
      if (W < 1 || H < 1) return;
      back ??= canvas(1, 1); if (back.width !== caps.width || back.height !== caps.height) { back.width = caps.width; back.height = caps.height; }
      const m = back.getContext('2d'), cut = [x * z, y * z, W * z, H * z];
      m.setTransform(z, 0, 0, z, 0, 0); m.globalCompositeOperation = 'source-over'; m.clearRect(x, y, W, H);
      m.save(); m.beginPath(); m.rect(x, y, W, H); m.clip(); draw(m);
      m.globalCompositeOperation = 'source-atop'; m.fillStyle = '#04100a'; m.globalAlpha = dim; m.fillRect(x, y, W, H);
      m.globalAlpha = dim; for (const [dx, dy] of [[0, 2], [1, 4], [2, 6]]) m.drawImage(caps, ...cut, x + dx, y + dy, W, H);
      m.globalAlpha = 1; m.globalCompositeOperation = 'destination-out'; m.drawImage(caps, ...cut, x, y, W, H); m.restore();
      c.drawImage(back, ...cut, x, y, W, H);
    }
    const around = (way, pad) => { const xs = way.line.map((p) => p[0]), ys = way.line.map((p) => p[1]), x = Math.min(...xs) - pad, y = Math.min(...ys) - pad; return [x, y, Math.max(...xs) + pad - x, Math.max(...ys) + pad - y]; };

    /* ---------- 돌이 된 키 ---------- */
    function petrify(q) {
      const z = scale(), one = canvas(q.w * z, q.h * z), c = one.getContext('2d'); c.scale(z, z);
      c.beginPath(); c.roundRect(0, 0, q.w, q.h, V.radius); c.clip();
      const sx = Math.random() * 100, sy = Math.random() * 100; c.drawImage(stone(), sx, sy, Math.min(156, q.w * 1.5), q.h * 1.5, 0, 0, q.w, q.h);
      const f = c.createLinearGradient(0, 0, 0, q.h); f.addColorStop(0, '#ffffff3d'); f.addColorStop(0.12, '#ffffff00'); f.addColorStop(0.7, '#00000000'); f.addColorStop(1, '#0000008c'); c.fillStyle = f; c.fillRect(0, 0, q.w, q.h);
      // 금: 한 점에서 가장자리로 갈라져 나간다. 밝은 선을 1px 어긋나게 겹쳐 깊이를 낸다
      const ox = q.w * (0.3 + Math.random() * 0.4), oy = q.h * (0.3 + Math.random() * 0.4), count = q.w > 60 ? 9 : 5, lines = Array.from({ length: count }, (_, i) => { let a = (i / count) * TAU + Math.random(), x = ox, y = oy; const p = [[x, y]]; while (x > -4 && x < q.w + 4 && y > -4 && y < q.h + 4) { a += (Math.random() - 0.5) * 1.1; x += Math.cos(a) * 7; y += Math.sin(a) * 7; p.push([x, y]); } return p; });
      for (const [dx, color, thick] of [[0.7, '#ffffff4d', 0.8], [0, pal.crack, 1.3]]) { c.strokeStyle = color; c.lineWidth = thick; c.beginPath(); for (const p of lines) p.forEach(([x, y], i) => (i ? c.lineTo(x + dx, y + dx) : c.moveTo(x + dx, y + dx))); c.stroke(); }
      return one;
    }

    // 첫 타가 늦지 않게, 쉬는 틈에 그림을 미리 줄여 둔다
    if (kk && typeof window !== 'undefined') Promise.all([BOARD, BODY, HEAD].map((src) => PIC[src]?.decode?.())).then(() => {
      const jobs = [() => glowing(), () => stone(), ...[tap, word, send].map((e) => () => skin(Math.max(8, Math.round(e.w * 1.2 * scale()))))], idle = window.requestIdleCallback || ((f) => setTimeout(f, 60));
      const next = () => { if (!kk.isConnected || !jobs.length) return; jobs.shift()(); idle(next); };
      setTimeout(() => idle(next), 200);
    }).catch(() => {}); // 그림을 못 읽으면 효과 없이 친다

    return {
      tap3(r, prev, node) {
        nudgeKey(node);
        if (giant) { giant.flee ??= giant.time.currentTime; giant = null; } // 다시 치기 시작하면 거대한 뱀은 바로 물러난다
        if (node && node.dataset.k === 'return') return; // 리턴은 send가 맡는다
        const { w, dur, len, sway, light, lightR, lightDur } = tap;
        if (node && node.dataset.k === 'space') { act(lightDur, (c, ms) => wave(c, r.cx, r.cy, lightR, ms / lightDur, light)); return; } // 스페이스의 뱀은 word가 맡는다
        const dx = prev ? r.cx - prev.x : 0, dy = prev ? r.cy - prev.y : 0, d = Math.hypot(dx, dy), side = Math.random() < 0.5 ? -1 : 1;
        let way;
        if (d > 12 && d <= tap.maxJump) { // 앞에 누른 키 밑에서 솟아 나와 지금 키 밑으로 파고든다
          const nx = (-dy / d) * side, ny = (dx / d) * side, k = Math.min(sway, d * 0.2);
          way = track([[0, 0, -1], [0.3, 1, 0.35], [0.5, 0, 1], [0.7, -0.8, 0.35], [1, 0, -1]].map(([u, v, z]) => [r.cx - dx * (1 - u) + nx * k * v, r.cy - dy * (1 - u) + ny * k * v, z]));
        } else { // 이어질 키가 없으면 키 하나를 고리처럼 감는다. 위쪽은 키 뒤로, 아래쪽은 키 앞으로 지나고 글자는 가리지 않는다
          const a0 = Math.random() * TAU, rx = r.w / 2 + 5, ry = r.h / 2 + 3;
          way = track(Array.from({ length: 11 }, (_, i) => { const a = a0 + side * i * 0.72; return [r.cx + Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.6 * rx, r.cy + Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.6 * ry, Math.sin(a) * 1.4]; }));
        }
        const long = Math.min(len, way.len + 14), box = around(way, w * 1.6), o = { w, len: long, scale: scale(), end: way.len };
        act(dur, (c, ms) => {
          const t = ms / dur;
          wave(c, r.cx, r.cy, lightR, ms / lightDur, light);
          // 앞부분은 번개처럼 빠르고, 몸이 키 밑으로 빨려 들어가며 끝난다
          const go = t < tap.arrive ? way.len * (1 - (1 - t / tap.arrive) ** 2.4) : way.len + (long + w) * smooth(0, 1, (t - tap.arrive) / (1 - tap.arrive));
          behind(c, box, 0.06, (m) => snake(m, way, go, -1, o));
          snake(c, way, go, 1, o);
        });
      },
      // 단어: 뱀이 왼쪽 키 뒤에서 나와 스페이스 바를 타고 넘고, 리턴 키 뒤로 빠져 화면 밖으로 나간다
      word(r) {
        const { w, dur, len, light, lightR } = word, W = size().w, y = r.cy;
        const way = track([[-30, y + 4, -1], [r.x - 40, y + 3, -0.9], [r.x - 3, y, 0], [r.x + 40, y, 0.9], [r.cx, y, 1], [r.x + r.w - 40, y, 0.9], [r.x + r.w + 3, y, 0], [r.x + r.w + 40, y - 2, -0.9], [W + 30, y - 4, -1]], word.sway, word.wave, Math.random() * TAU);
        const o = { w, len, scale: scale() }, box = around(way, w * 1.6);
        act(dur, (c, ms) => {
          const t = ms / dur, head = 40 + (way.len + len) * (0.85 * t + 0.15 * t * t), [x, y0] = way.at(Math.min(head, way.len));
          wave(c, x, y0, lightR, 0.35 + t * 0.65, light);
          behind(c, box, 0.12, (m) => snake(m, way, head, -1, o));
          snake(c, way, head, 1, o);
        });
      },
      // 보내기: 거대한 바실리스크가 키 뒤로 기어들어 토네이도처럼 나선을 그리며 키 뒤(뒤) ↔ 키 앞(앞)을 오가며 휘감고, 위에서 다시 뒤로 빠져 사라진다
      send(b) {
        const { w, dur, len, turn, light, lightR, lightDur, stoneFade, shards, shardDur, flee } = send, W = b.w, high = b.keysBottom - b.keysTop, row = (k) => b.keysTop + high * k, low = b.keysBottom;
        // 토네이도: 시프트·백스페이스 바깥까지 넓게 도는 나선(위로 갈수록 살짝 넓어진다). 위쪽 반 바퀴는 키 뒤(z<0), 아래쪽 반 바퀴는 키 앞(z>0)으로 지나며 키보드를 휘감는다
        const cx = W / 2, turns = 2, count = 26, a0 = -Math.PI / 2, pts = [[W + 40, low + 6, -1]];
        for (let i = 0; i <= count; i++) {
          const p = i / count, a = a0 + p * turns * TAU, R = W * (0.56 + 0.12 * p), yc = low - 6 - (high - 10) * p, ry = 20 + R * 0.1;
          pts.push([cx + Math.cos(a) * R, yc + Math.sin(a) * ry, clamp(Math.sin(a) * 1.5, -1, 1)]);
        }
        pts.push([W + 60, b.keysTop - 14, -1]);
        const way = track(pts, 0);
        const total = way.len + len + w, speed = (t) => 0.62 * t + 0.38 * t * t, when = (s) => { const v = clamp(s / total); return ((-0.62 + Math.sqrt(0.62 ** 2 + 4 * 0.38 * v)) / 0.76) * dur; }; // when: 머리가 s에 닿는 시각
        const START = w * 0.9;
        const slabs = [...keys()].map(rectOf).filter((q) => q.w && q.y >= b.keysTop - 1).map((q) => {
          let a = Infinity, z = 0;
          way.line.forEach(([x, y, high], i) => { if (high > 0.2 && Math.abs(x - q.cx) < q.w / 2 + w * 0.4 && Math.abs(y - q.cy) < q.h / 2 + w * 0.4) { a = Math.min(a, i * GRID); z = Math.max(z, i * GRID); } });
          if (a === Infinity) { // 뱀이 앞으로 지나지 않은 키도 돌이 된다: 길에서 가장 가까운 자리에 뱀이 닿는 때에 맞춘다
            let best = Infinity; way.line.forEach(([x, y], i) => { const d = Math.hypot(x - q.cx, y - q.cy); if (d < best) { best = d; a = z = i * GRID; } });
          }
          const from = when(a - w - START), to = Math.min(when(z + len * 0.80 - START), dur - Math.max(stoneFade, shardDur) - 4);
          const bits = Array.from({ length: shards }, () => ({ x: q.x + Math.random() * q.w, y: q.y + (0.3 + Math.random() * 0.7) * q.h, vx: (Math.random() - 0.5) * 150, vy: -40 - Math.random() * 130, a: Math.random() * TAU, v: (Math.random() - 0.5) * 24, s: 1.5 + Math.random() * 3.4, l: 70 + Math.random() * 90 }));
          return { q, from, to, bits, pic: null };
        }).filter(Boolean);
        // 백라이트: 누르는 순간 모든 키의 빛이 꺼졌다가, 더 밝고 크게 번쩍인 뒤 천천히 원래대로 돌아온다
        const rest = '0 0 7px 1px #1fe08a8c, 0 2px 3px #000000b3', dark = '0 0 0 0 #1fe08a00, 0 2px 3px #000000b3', blaze = '0 0 14px 3px #6dffb8, 0 0 30px 7px #1fe08acc, 0 2px 3px #000000b3';
        const F = (v) => `brightness(${v})`;
        for (const k of keys()) k.animate?.([{ boxShadow: rest, filter: F(1), offset: 0 }, { boxShadow: dark, filter: F(0.08), offset: 0.06 }, { boxShadow: dark, filter: F(0.08), offset: 0.6 }, { boxShadow: blaze, filter: F(1.35), offset: 0.84 }, { boxShadow: blaze, filter: F(1.25), offset: 0.92 }, { boxShadow: rest, filter: F(1), offset: 1 }], { duration: dur, easing: 'ease-in-out' });
        const o = { w, len, scale: scale() };
        const me = act(dur, (c, ms, self) => {
          if (self.flee != null) { const k = 1 - (ms - self.flee) / flee; if (k <= 0) { self.node.remove(); return; } c.globalAlpha = k; }
          const head = START + total * speed(ms / dur);
          wave(c, W - 40, low - 14, lightR, ms / lightDur, light);
          behind(c, [0, 0, W, size().h], 0.2, (m) => snake(m, way, head, -1, o));
          for (const s of slabs) if (ms > s.from && ms < s.to + stoneFade) {
            s.pic ??= petrify(s.q); const a = c.globalAlpha, gone = clamp((ms - s.to) / stoneFade);
            c.globalAlpha = a * clamp((ms - s.from) / 50) * (1 - gone); c.drawImage(s.pic, s.q.x, s.q.y + gone * 5, s.q.w, s.q.h); c.globalAlpha = a;
          }
          snake(c, way, head, 1, o);
          const a = c.globalAlpha;
          for (const s of slabs) if (ms > s.to && ms < s.to + shardDur) { // 부서진 조각이 튀었다 떨어진다
            const t = (ms - s.to) / 1000, k = (ms - s.to) / shardDur;
            c.globalAlpha = a * (1 - k * k);
            for (const p of s.bits) { c.save(); c.translate(p.x + p.vx * t, p.y + p.vy * t + 620 * t * t); c.rotate(p.a + p.v * t); c.fillStyle = `rgb(${p.l * 0.94},${p.l},${p.l * 0.96})`; c.beginPath(); c.moveTo(-p.s, -p.s * 0.6); c.lineTo(p.s * 0.7, -p.s); c.lineTo(p.s, p.s * 0.5); c.lineTo(-p.s * 0.3, p.s); c.fill(); c.restore(); }
          }
          c.globalAlpha = a;
        });
        giant = me;
        if (me) me.time.addEventListener('finish', () => { if (giant === me) giant = null; });
      },
    };
  },
});

// 글자 소리는 셋을 섞어 쓴다. 같은 소리가 되풀이되면 기계처럼 들린다 (파일의 원본은 tools/sound/basilisk.mjs)
// 성형으로 글자 소리를 바꾼 뒤에는 바꾼 소리를 그대로 쓴다
const TICK_LETTER = JSON.stringify(KKThemes.valuesOf('basilisk').sounds.letter);
const theme = KKThemes.get('basilisk'), base = theme.sound;
theme.sound = theme._own.sound = (s) => {
  const set = base(s);
  if (!s.sample) return set; // 길이를 재는 도구에는 없다
  const { ticks, tickVol: [lo, hi] } = KKThemes.valuesOf('basilisk').sounds;
  ticks.forEach((src) => s.load(src));
  let last = -1;
  return { ...set, letter(key) {
    if (JSON.stringify(KKThemes.valuesOf('basilisk').sounds.letter) !== TICK_LETTER) return set.letter(key);
    last = (last + 1 + Math.floor(Math.random() * (ticks.length - 1))) % ticks.length;
    s.sample({ src: ticks[last], vol: lo + Math.random() * (hi - lo) });
  } };
};
})();
