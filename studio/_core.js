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
  };
  const REQUIRED = ['id', 'name', 'fxNames', 'style', 'press', 'fx', 'sound', 'character'];
  const FX_KINDS = ['tap3', 'word', 'send']; // tap2 is optional: a smaller tap that tap3 may call
  const SOUND_KINDS = ['letter', 'space', 'delete', 'mod', 'return'];

  const list = [];
  const byId = {};
  const VALUES = {};   // themes/<id>.json by id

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
    for (const [k, f] of Object.entries(t.keys)) {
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
    return ({ tone, noise, jitter, noteOf }) => {
      const wobble = (x, j) => (j ? jitter(x, j) : x);
      const voice = (v, at, pitch, gain) => {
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
    if (t.keys) t.style = { ...styleOf(t), ...t.style };
    if (t.colors) t.press ??= css(t.colors.press);
    if (t.palette) t.pal ??= Object.fromEntries(Object.entries(t.palette).map(([k, v]) => [k, css(v)]));
    if (t.sounds) t.sound ??= soundOf(t.sounds);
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
    register, lint, numbers, css,
    define: (v) => { VALUES[v.id] = v; },
    valuesOf: (id) => VALUES[id],
    get: (id) => byId[id],
    ids: () => list.map((t) => t.id),
    all: () => list.slice(),
  };
})();
