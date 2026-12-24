/* KeyKong themes — registry and the shared motion rules.

   Load order on a page:
     <script src="themes/_core.js"></script>   this file: KKThemes + KKThemes.RULES
     <script src="themes/_list.js"></script>   which theme files exist (writes one <script> per theme)
     then sound.js, fx.js, keyboard.js

   Each theme file calls KKThemes.register({...}). The format is documented in themes/README.md.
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
    tapMs: 550,          // tap2 / tap3: delay + duration of every node, measured from the key press
    wordMs: 700,         // word (space after a word)
    sendMs: 950,         // send (return) and level-up
    maxNodes: 90,        // effect nodes alive at once on one keyboard; extra nodes are dropped
    soundLetterMs: 90,   // recommended: letter sounds stay this short so fast typing doesn't smear
  };
  const REQUIRED = ['id', 'name', 'fxNames', 'style', 'press', 'fx', 'sound', 'character'];
  const FX_KINDS = ['tap2', 'tap3', 'word', 'send'];
  const SOUND_KINDS = ['letter', 'space', 'delete', 'mod', 'return', 'levelup'];

  const list = [];
  const byId = {};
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
    for (const f of REQUIRED) if (t[f] == null) err(`필수 항목 없음: ${f}`);
    if (t.id && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(t.id)) err(`id는 영문 소문자·숫자·하이픈만: "${t.id}"`);
    if (t.fxNames && (!Array.isArray(t.fxNames) || t.fxNames.length !== 2)) err('fxNames는 [Lv.2 이름, Lv.3 이름] 두 개');
    if (t.style && !t.style['--kk-accent']) warn('style에 --kk-accent가 없음 (기본 파란색이 쓰임)');
    if (t.style) for (const k of Object.keys(t.style)) {
      if (/^(transform|translate|rotate|scale|margin|padding|width|height|top|left|position)$/.test(k)) err(`style에서 키 위치·크기를 바꾸는 속성은 금지: ${k}`);
    }
    if (t.extraCss && /\.kk-(key|row|keys)[^{]*\{[^}]*(^|[;\s{])(width|height|margin[\w-]*|padding[\w-]*|position|top|left|right|bottom|flex[\w-]*|gap|inset)\s*:/.test(t.extraCss)) err('extraCss가 키 배치(크기·간격·위치)를 바꿈 — 키 배치는 iOS 기본 키보드와 같아야 함');
    if (typeof t.fx === 'function') {
      try {
        const set = t.fx(stubKit());
        for (const k of FX_KINDS) if (typeof set[k] !== 'function') err(`fx에 ${k} 없음`);
      } catch (e) { err('fx(kit) 실행 오류: ' + e.message); }
    } else if (t.fx != null) err('fx는 function(kit) { return { tap2, tap3, word, send } } 형태');
    if (typeof t.sound === 'function') {
      try {
        const set = t.sound({ tone() {}, noise() {}, jitter: (f) => f, noteOf: () => 440 });
        for (const k of SOUND_KINDS) if (typeof set[k] !== 'function') err(`sound에 ${k} 없음`);
      } catch (e) { err('sound(s) 실행 오류: ' + e.message); }
    } else if (t.sound != null) err('sound는 function(s) { return { letter, space, delete, mod, return, levelup } } 형태');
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
    register, lint,
    get: (id) => byId[id],
    ids: () => list.map((t) => t.id),
    all: () => list.slice(),
  };
})();
