/* KeyKong themes — registry and the shared motion rules.

   Load order on a page:
     <script src="themes/_core.js"></script>   this file: KKThemes + KKThemes.RULES
     <script src="themes/_list.js"></script>   which theme files exist (writes one <script> per theme)
     then sound.js, fx.js, keyboard.js

   A theme is two files. themes/<id>.json holds its names and numbers (colours, sounds, effect sizes and times) and
   is shared with the iPhone app; themes/<id>.js calls KKThemes.register({ id, ... }) with what only the web can use
   (SVGs, effect code). _list.js passes the JSON to KKThemes.define first, and register joins the two.
   One object holding everything also works: that is what the web version writes. bomb.js is older and spells out
   style and sound itself. The format is documented in .claude/skills/keykong-theme/SKILL.md.
   RULES are the limits every theme must stay inside. fx.js enforces MAX_NODES; qa.html measures the rest.
*/
(function () {
  const RULES = {
    // Keys may move a little (TH, 2026-12-21; plan doc "키 움직임 기준") as long as muscle-memory typing works like iOS:
    // the touch area never moves; only the pressed key's face may shrink to 96% (never below 94%) and sink ≤ 1px,
    // back at rest within 80ms. No sideways move, no tilt, no growing past 100%, no neighbours or whole rows moving.
    // Shake goes on the background only; the letter preview popup stays where iOS puts it. Use kit.nudgeKey.
    layoutFixed: true,
    keyMotion: { pressScale: 0.96, minScale: 0.94, maxDownPx: 1, maxMs: 80 },
    tapMs: 550,          // tap: delay + duration of every node, measured from the key press
    wordMs: 700,         // word (space after a word)
    sendMs: 950,         // send (return)
    maxNodes: 90,        // effect nodes alive at once on one keyboard; extra nodes are dropped
    soundLetterMs: 90,   // recommended: letter sounds stay this short so fast typing doesn't smear
    // recommended: legend against its keycap (Apple HIG, WCAG AA). 18pt and up counts as large text.
    contrast: { small: 4.5, large: 3, largePt: 18 },
    // 임시값(provisional). 애플이 보장하는 수치가 아니다. 기기에서 Xcode Instruments로 재서 바꾼다.
    // limitBytes는 키보드 전체가 아니라 테마가 추가로 쓰는 몫이다: (실측한 한도) - (테마 없는 키보드의 사용량).
    // warnRatio: 한도의 이 비율부터 '주의'. 계산 방법은 studio/memory.js
    memory: { limitBytes: 30_000_000, warnRatio: 0.8, provisional: true },
  };
  const REQUIRED = ['id', 'name', 'fxNames', 'style', 'press', 'fx', 'sound', 'character'];
  const FX_KINDS = ['tap3', 'word', 'send']; // tap2 is optional: a smaller tap that tap3 may call
  const SOUND_KINDS = ['letter', 'space', 'delete', 'mod', 'return'];

  const list = [];
  const byId = {};
  const VALUES = {};   // themes/<id>.json by id

  /* ---------- assets: 테마는 언제나 'assets/<id>/<파일>' 경로로 부르고, 실제로 읽을 주소는 여기서만 정한다 ----------
     저장소에 없는 테마(업로드한 버전의 미리보기)는 등록하기 전에 mapAssets({ 경로: 주소 })로 주소를 알려 준다 */
  const PLACES = new Map();
  const resolve = (path) => PLACES.get(path) ?? path;
  const asset = (id, file) => resolve(`assets/${id}/${file}`);
  const mapAssets = (places) => { for (const [path, url] of Object.entries(places)) PLACES.set(path, url); };

  /* ---------- values (JSON) → what the engine uses. The app does the same in Shared/Keyboard/ThemeValues.swift ---------- */
  // Any number may be written as [min, max]: a new random value each time it is read.
  const val = (x) => (Array.isArray(x) ? x[0] + Math.random() * (x[1] - x[0]) : x);
  // effects.tap etc. as an object whose fields are picked on every read
  function numbers(effects) {
    const out = {};
    for (const [name, set] of Object.entries(effects || {})) {
      out[name] = {};
      for (const k of Object.keys(set)) Object.defineProperty(out[name], k, { enumerable: true, get: () => val(set[k]) });
    }
    return out;
  }
  // '#rrggbbaa' → rgba(), so every reader of a style value sees the same two forms: #rrggbb and rgba()
  const css = (hex) => (/^#[0-9a-f]{8}$/i.test(hex)
    ? `rgba(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')}, ${Math.round((parseInt(hex.slice(7), 16) / 255) * 1000) / 1000})` : hex);
  const fill = (stops) => `linear-gradient(180deg, ${stops.map((s) => (typeof s === 'string' ? css(s) : `${css(s.color)} ${Math.round(s.at * 1000) / 10}%`)).join(', ')})`;
  const edge = (f) => [
    f.shine && `inset 0 1px 0 ${css(f.shine)}`,
    f.stroke && `inset 0 0 0 1px ${css(f.stroke)}`,
    f.lip && `inset 0 ${-f.lip.height}px 0 ${css(f.lip.color)}`,
    f.glow && `0 0 ${f.glow.blur}px ${css(f.glow.color)}`,
    f.shadow && `0 ${f.shadow.y}px ${f.shadow.blur}px ${css(f.shadow.color)}`,
  ].filter(Boolean).join(', ') || 'none';
  function styleOf(t) {
    const out = {}, c = t.colors || {};
    const put = (k, v) => { if (v != null) out['--kk-' + k] = v; };
    for (const [k, name] of Object.entries({ board: 'board', pop: 'pop', bar: 'bar-fg', barDivider: 'bar-div', icon: 'icon', accent: 'accent' })) if (c[k]) put(name, css(c[k]));
    for (const [k, f] of Object.entries(t.keys || {})) {
      if (f.text) put(`${k}-fg`, css(f.text));
      if (f.fill) { put(k, fill(f.fill)); put(`${k}-edge`, edge(f)); }   // a face drawn by the theme itself (brick, dome) has no fill
    }
    if (t.radius != null) put('radius', t.radius + 'px');
    if (t.legendShift) put('legend-shift', t.legendShift + 'px');
    return out;
  }
  // sounds: { parts, letter, space, delete, mod, return }. Times are ms. An item is one voice, or { use: part } to play a named part
  // later (t), higher (pitch ± jitter; note: the key picks a pentatonic step) or louder (gain). A voice's `fixed` fields ignore the pitch.
  function soundOf(sounds) {
    return ({ tone, noise, sample, load, jitter, noteOf }) => {
      if (load) for (const k of SOUND_KINDS) for (const v of sounds[k] || []) if (v.sample) load(v.sample);
      const wobble = (x, j) => (j ? jitter(x, j) : x);
      const voice = (v, at, pitch, gain) => {
        if (v.sample) return sample?.({ src: v.sample, t: (at + val(v.t ?? 0)) / 1000, vol: val(v.vol) * gain }); // 길이를 재는 도구에는 없다
        const free = (k) => ((v.fixed || []).includes(k) ? 1 : pitch);
        const o = { f: wobble(val(v.f), v.jitter) * free('f'), t: (at + val(v.t ?? 0)) / 1000, dur: val(v.dur) / 1000, vol: val(v.vol) * gain };
        const to = v.to == null ? undefined : val(v.to) * free('to');
        if (v.attack != null) o.attack = v.attack / 1000;
        if (v.noise) noise({ ...o, filter: v.noise, q: v.q ?? 1, sweep: to }); else tone({ ...o, type: v.wave, glide: to });
      };
      const play = (item, key) => {
        if (!item.use) return voice(item, 0, 1, 1);
        const at = val(item.t ?? 0), pitch = wobble(val(item.pitch ?? 1), item.jitter) * (item.note ? noteOf(key, 1) : 1);
        for (const v of sounds.parts[item.use]) voice(v, at, pitch, val(item.gain ?? 1));
      };
      return Object.fromEntries(SOUND_KINDS.filter((k) => sounds[k]).map((k) => [k, (key) => sounds[k].forEach((item) => play(item, key))]));
    };
  }
  // Join a theme's JSON and code. Whatever the code spells out itself wins.
  function complete(t) {
    if (!t || t._joined) return t;
    for (const [k, v] of Object.entries(VALUES[t.id] || {})) if (t[k] == null) t[k] = v;
    t._own ??= { style: t.style, press: t.press, pal: t.pal, sound: t.sound }; // 코드가 직접 적은 것 (patch가 다시 만들 때 쓴다)
    if (t.keys || t.colors || t.radius != null || t.legendShift) t.style = { ...styleOf(t), ...t.style };
    if (t.colors) t.press ??= css(t.colors.press);
    if (t.palette) t.pal ??= Object.fromEntries(Object.entries(t.palette).map(([k, v]) => [k, css(v)]));
    if (t.sounds) t.sound ??= soundOf(t.sounds);
    if (PLACES.has(t.character?.art)) t.character = { ...t.character, art: resolve(t.character.art) };
    t._joined = true;
    return t;
  }
  let sheet = null;

  // Turn a theme's style tokens + extraCss into a stylesheet rule for .kk[data-theme="id"].
  function cssOf(t) {
    const sel = `.kk[data-theme="${t.id}"]`;
    const decl = Object.entries(t.style || {}).map(([k, v]) => `  ${k}: ${v};`).join('\n');
    let css = `${sel} {\n${decl}\n}\n`;
    if (t.callout) css += `${sel} { --kk-press: ${t.callout}; }\n`;
    if (t.extraCss) css += t.extraCss.split(':theme').join(sel) + '\n';
    return css;
  }

  function register(t) {
    if (!t || !t.id) { console.warn('[KKThemes] theme without id', t); return; }
    complete(t);
    if (byId[t.id]) list.splice(list.indexOf(byId[t.id]), 1);
    byId[t.id] = t;
    list.push(t);
    t._css = cssOf(t);
    if (!sheet) { sheet = document.createElement('style'); sheet.id = 'kk-themes'; document.head.appendChild(sheet); }
    sheet.textContent = list.map((x) => `/* ${x.id} */\n${x._css}`).join('\n');
  }

  /* ---------- 성형: 등록된 테마의 값을 바꾼다. 파일에는 쓰지 않으므로 새로고침하면 돌아온다 ---------- */
  const PATCHABLE = ['colors', 'keys', 'radius', 'legendShift', 'palette', 'effects', 'sounds', 'home']; // home: 홈 배경 (scene.js)
  const LAYOUT = /^--kk-(w|gap|row-gap|inset|key-h|bar-h|bottom-h|letter|wide|action)$/; // 키 배치를 정하는 값
  const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
  const clone = (x) => (x === undefined ? x : JSON.parse(JSON.stringify(x)));
  // 객체는 안까지 합치고, 나머지는 바꾼다. null이면 지운다. 테마 코드가 값 객체를 들고 있어서 새 객체로 갈아 끼우지 않는다
  function merge(to, from) {
    for (const [k, v] of Object.entries(from)) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      if (v === null) delete to[k];
      else if (isObj(v)) { if (!isObj(to[k])) to[k] = {}; merge(to[k], v); }
      else to[k] = v;
    }
  }
  function restore(to, from) {
    for (const k of Object.keys(to)) if (!(k in from)) delete to[k];
    for (const [k, v] of Object.entries(from)) {
      if (isObj(v) && isObj(to[k])) restore(to[k], v); else to[k] = v;
    }
  }
  function rebuild(t) {
    Object.assign(t, t._own, { _joined: false });
    register(t);
  }
  function editable(id) {
    const t = byId[id];
    const out = { id, name: t.name, fxNames: t.fxNames };
    for (const k of PATCHABLE) if (t[k] !== undefined) out[k] = t[k];
    out.home ??= { scene: id };
    out.style = t._own.style;
    out.extraCss = t.extraCss;
    return out;
  }
  // AI에게 보낼 글. 큰 그림 데이터는 고칠 수 없고 길기만 해서 뺀다
  const OMIT = '[생략된 그림]';
  const brief = (id) => JSON.stringify(editable(id), (k, v) => (typeof v === 'string' ? v.replace(/"data:[^"]{1000,}"|'data:[^']{1000,}'/g, `"${OMIT}"`) : v));
  // 지금 값을 기억해 두고, 부르면 그때로 되돌리는 함수를 준다. 여러 번 불러도 되게 되돌릴 때마다 복사본을 쓴다
  function snapshot(t) {
    const before = Object.fromEntries(PATCHABLE.map((k) => [k, clone(t[k])])), own = { ...t._own }, extraCss = t.extraCss;
    return () => {
      for (const k of PATCHABLE) {
        if (before[k] === undefined) delete t[k];
        else if (isObj(before[k]) && isObj(t[k])) restore(t[k], clone(before[k]));
        else t[k] = clone(before[k]);
      }
      t._own = { ...own }; t.extraCss = extraCss;
      rebuild(t);
    };
  }
  // 덧붙이는 css는 이 테마 안에만 걸려야 한다: 모든 선택자가 :theme으로 시작하고, 괄호·따옴표·주석이 닫혀 있어야 한다
  function lintCss(source) {
    if (source.includes('\\')) return ['css에 역슬래시는 쓸 수 없음'];
    // 주석은 지우고 따옴표 안은 비워서, 그 안의 괄호와 쉼표를 세지 않는다
    const text = source.replace(/\/\*[\s\S]*?\*\/|"[^"\n]*"|'[^'\n]*'/g, (m) => (m[0] === '/' ? ' ' : '""'));
    if (/\/\*|"|'/.test(text.replace(/""/g, ''))) return ['css의 따옴표나 주석이 닫히지 않음'];
    const scoped = (selectors) => {
      let depth = 0, from = 0;
      const parts = [];
      for (let i = 0; i < selectors.length; i++) {
        if ('(['.includes(selectors[i])) depth++;
        else if (')]'.includes(selectors[i])) depth--;
        else if (selectors[i] === ',' && !depth) { parts.push(selectors.slice(from, i)); from = i + 1; }
      }
      parts.push(selectors.slice(from));
      // :theme 자신의 형제(+ ~)는 테마 밖이다
      return !depth && parts.every((x) => /^:theme(?![\w-])/.test(x.trim()) && !/^:theme(?:[.#:]+[\w-]+(?:\([^()]*\))?|\[[^\]]*\])*\s*[+~]/.test(x.trim()));
    };
    const open = []; // 열린 블록: 'at'(@media·@supports), 'frames', 'rule'
    let from = 0;
    for (let i = 0; i < text.length; i++) {
      if (text[i] === '{') {
        const head = text.slice(from, i).trim(), inside = open[open.length - 1];
        if (inside === 'rule') return ['css에서 규칙을 겹쳐 쓸 수 없음'];
        if (inside === 'frames') open.push('rule');
        else if (/^@(media|supports)\b/.test(head)) open.push('at');
        else if (/^@keyframes\s+[\w-]+$/.test(head)) open.push('frames');
        else if (scoped(head)) open.push('rule');
        else return [`css 선택자는 :theme으로 시작해야 함: ${head.slice(0, 60)}`];
        from = i + 1;
      } else if (text[i] === '}') {
        if (!open.length) return ['css의 괄호가 맞지 않음'];
        open.pop(); from = i + 1;
      }
    }
    return open.length || text.slice(from).trim() ? ['css의 괄호가 맞지 않음'] : [];
  }

  // 바꾸고 검사한다. 문제가 있으면 되돌리고 문제를 돌려준다
  function patch(id, p) {
    const t = byId[id], own = { ...t._own }, undo = snapshot(t);
    t._reset ??= undo; // 처음 고치기 직전이 원본
    if (JSON.stringify(p).includes(OMIT)) return ['생략한 그림은 다시 적을 수 없음'];
    const badCss = typeof p.css === 'string' ? lintCss(p.css) : [];
    if (badCss.length) return badCss;
    try {
      const was = styleOf(t);
      if (p.home === null) delete t.home; // 처음 홈 배경으로
      for (const k of PATCHABLE) if (p[k] != null) {
        if (isObj(p[k])) { t[k] ??= {}; merge(t[k], p[k]); } else t[k] = p[k];
      }
      // 코드가 같은 토큰을 직접 적었으면 바꾼 값이 가려지므로 걷어 낸다
      const style = { ...t._own.style }, now = styleOf(t);
      for (const [k, v] of Object.entries(now)) if (was[k] !== v) delete style[k];
      // 값(JSON)에 키 모양이 없는 테마는 코드가 판에 그림을 덮어 두어, 걷지 않으면 새 판 색이 안 보인다
      if (p.colors?.board && !VALUES[id]?.keys) delete style['--kk-board-image'];
      for (const [k, v] of Object.entries(p.style || {})) if (k.startsWith('--kk-') && !LAYOUT.test(k) && typeof v === 'string') style[k] = v;
      t._own = { ...t._own, style };
      if (p.palette) t._own.pal = undefined;
      // 코드가 소리를 직접 적은 테마는 바꾼 종류만 덮어쓴다. 값(JSON)에 소리가 있는 테마는 코드가 그 값을 읽으므로 그대로 둔다
      if (p.sounds && !VALUES[id]?.sounds) {
        const base = own.sound;
        t._own.sound = base && ((s) => ({ ...base(s), ...soundOf(t.sounds)(s) }));
      }
      if (p.colors?.press) t._own.press = undefined;
      if (typeof p.css === 'string') t.extraCss = `${t.extraCss || ''}\n${p.css.replace(/\{/g, '{ ')}`;
      rebuild(t);
      const errors = lint(t).filter((l) => l.level === 'error').map((l) => l.msg);
      if (errors.length) undo();
      return errors;
    } catch (e) {
      undo();
      return [e.message];
    }
  }

  // 원본에서 시작해 patches를 차례로 다시 입힌다 (빈 배열이면 원본). 하나라도 걸리면 부르기 전으로 되돌리고 문제를 돌려준다
  function replay(id, patches) {
    const t = byId[id], undo = snapshot(t);
    t._reset?.();
    for (const p of patches) {
      const errors = patch(id, clone(p));
      if (errors.length) { undo(); return errors; }
    }
    return [];
  }

  // 홈 배경 값의 형식. 문제를 글로 돌려준다
  function lintHome(h) {
    if (!isObj(h)) return ['home은 객체여야 함'];
    const out = [], color = /^#[0-9a-f]{6}$/i;
    const svg = (name, v) => {
      if (typeof v !== 'string' || !/^\s*<svg[\s>]/.test(v)) out.push(`${name}는 <svg …>로 시작하는 글`);
      else if (v.length > 12000) out.push(`${name}가 너무 김 (12,000자까지)`);
      else if (new DOMParser().parseFromString(v, 'image/svg+xml').querySelector('parsererror')) out.push(`${name}의 SVG 문법 오류`);
    };
    const range = (name, v, min, max) => { if (v != null && !(typeof v === 'number' && v >= min && v <= max)) out.push(`${name}는 ${min}~${max}`); };
    if (h.scene != null && h.scene !== 'none' && !window.KKScene?.has(h.scene) && !byId[h.scene]) out.push(`home.scene에 없는 장면: ${h.scene}`);
    if (h.sky != null && !(Array.isArray(h.sky) && h.sky.length >= 1 && h.sky.length <= 4 && h.sky.every((x) => color.test(x)))) out.push('home.sky는 #rrggbb 1~4개');
    if (h.tint != null && !/^#([0-9a-f]{6}|[0-9a-f]{8})$/i.test(h.tint)) out.push('home.tint는 #rrggbb 또는 #rrggbbaa');
    if (h.image != null) svg('home.image', h.image);
    if (h.pieces != null) {
      if (!isObj(h.pieces)) return [...out, 'home.pieces는 객체여야 함'];
      svg('home.pieces.image', h.pieces.image);
      range('home.pieces.count', h.pieces.count, 1, 40); range('home.pieces.size', h.pieces.size, 8, 120); range('home.pieces.speed', h.pieces.speed, 0, 120);
      if (h.pieces.move != null && !['fall', 'rise', 'float'].includes(h.pieces.move)) out.push('home.pieces.move는 fall·rise·float');
    }
    return out;
  }

  // Static checks of a theme file: required fields and shapes. Returns [{ level: 'error'|'warn', msg }].
  function lint(t) {
    const out = [];
    const err = (msg) => out.push({ level: 'error', msg });
    const warn = (msg) => out.push({ level: 'warn', msg });
    try { complete(t); } catch (e) { err('색·소리 값을 읽지 못함: ' + e.message); return out; }
    for (const f of REQUIRED) if (t[f] == null) err(`필수 항목 없음: ${f}`);
    if (t.id && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(t.id)) err(`id는 영문 소문자·숫자·하이픈만: "${t.id}"`);
    if (t.fxNames && (!Array.isArray(t.fxNames) || t.fxNames.length !== 2)) err('fxNames는 [tap2 이름, tap3 이름] 두 개');
    if (t.style && !t.style['--kk-accent']) warn('style에 --kk-accent가 없음 (기본 파란색이 쓰임)');
    if (t.style) for (const k of Object.keys(t.style)) {
      if (/^(transform|translate|rotate|scale|margin|padding|width|height|top|left|position)$/.test(k)) err(`style에서 키 위치·크기를 바꾸는 속성은 금지: ${k}`);
    }
    if (t.extraCss && /\.kk-(key|row|keys)[^{]*\{[^}]*(^|[;\s{])(width|height|margin[\w-]*|padding[\w-]*|position|top|left|right|bottom|flex[\w-]*|gap|inset)\s*:/.test(t.extraCss)) err('extraCss가 키 배치(크기·간격·위치)를 바꿈 — 키 배치는 iOS 기본 키보드와 같아야 함');
    if (typeof t.fx === 'function') {
      try {
        const set = t.fx({ ...stubKit(), pal: t.pal || {}, svg: t.svg || {}, n: numbers(t.effects) });
        for (const k of FX_KINDS) if (typeof set[k] !== 'function') err(`fx에 ${k} 없음`);
      } catch (e) { err('fx(kit) 실행 오류: ' + e.message); }
    } else if (t.fx != null) err('fx는 function(kit) { return { tap3, word, send } } 형태');
    if (typeof t.sound === 'function') {
      try {
        const set = t.sound({ tone() {}, noise() {}, jitter: (f) => f, noteOf: () => 440 });
        for (const k of SOUND_KINDS) if (typeof set[k] !== 'function') err(`sound에 ${k} 없음`);
      } catch (e) { err('sound(s) 실행 오류: ' + e.message); }
      for (const k of SOUND_KINDS) for (const item of (t.sounds && t.sounds[k]) || []) if (item.use && !(t.sounds.parts || {})[item.use]) err(`sounds.${k}이 쓰는 묶음이 parts에 없음: ${item.use}`);
    } else if (t.sound != null) err('sound는 function(s) { return { letter, space, delete, mod, return } } 형태');
    if (t.home != null) lintHome(t.home).forEach(err);
    if (t.character) {
      for (const f of ['name', 'art']) if (!t.character[f]) err(`character.${f} 없음`);
    }
    return out;
  }
  function stubKit() {
    const noop = () => null;
    return { R: (a) => a, pick: (a) => a[0], spawn: noop, arc: () => [], lightKey: noop, rectOf: () => ({}), rowIndex: () => 0, keys: () => [], SVG: {}, streak: 0, OUT: '' };
  }

  window.KKThemes = {
    RULES, FX_KINDS, SOUND_KINDS,
    asset, resolve, mapAssets,
    register, lint, numbers, css, editable, brief, patch, replay,
    define: (v) => { VALUES[v.id] = v; },
    valuesOf: (id) => VALUES[id],
    get: (id) => byId[id],
    ids: () => list.map((t) => t.id),
    all: () => list.slice(),
  };
})();
