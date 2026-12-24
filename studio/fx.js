/* KeyKong typing effects — earned with the mascot's level, drawn in the mascot's theme.

   Every level: PRESS — the key you touch lights up in the theme colour (opacity only).
   Lv.1  just the press light. Plain iOS typing otherwise.
   Lv.2  TAP    — a small themed reaction on every key you press.
   Lv.3  TAP+   — a richer tap that links to the previous key (trails, ripples, glyphs)
         WORD   — finishing a word (space) gets its own moment on the space bar
         SEND   — return sweeps the whole board, the one expressive moment per message
         STREAK — keep typing without pausing: ×N on the badge, mascots hop every 10

   Rules: the key layout (touch area) never changes and the key acts on press with no delay; only the
   pressed key's face may press in (96%, never below 94%, ≤ 1px down, back within 80ms — KKThemes.RULES.keyMotion,
   via kit.nudgeKey) so muscle-memory typing still works; no sideways, tilt, growing, neighbours or rows moving; effects sit on a layer that takes no input, only
   transform/opacity animate, taps live ≤ 550ms, word ≤ 700ms, send ≤ 950ms. With reduced motion every
   effect becomes a short opacity glow in place: no travel, no scale.

   This file is the engine only. Each theme's effects, colours and SVGs live in themes/<id>.js
   (see themes/README.md); the limits above live in KKThemes.RULES (themes/_core.js).
   KKFX.create(kk, getState, { onEvent }) — onEvent({ kind, theme, ms, nodes, dropped, props })
   reports every effect as it is spawned, which is how qa.html measures a theme.
*/
(function () {
  const R = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const OUT = 'cubic-bezier(0.2, 0, 0, 1)';
  const RULES = (window.KKThemes && KKThemes.RULES) || {};
  const MAX_NODES = RULES.maxNodes || 90;
  const ANIMATABLE = new Set(['transform', 'opacity', 'offset', 'easing', 'composite']);

  function create(kk, getState, opts = {}) {
    const layer = document.createElement('div');
    layer.className = 'kk-fx';
    layer.setAttribute('aria-hidden', 'true');
    kk.appendChild(layer);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let last = null; // previous tap {x, y, t}
    let streak = 0, lastAt = 0;
    let cur = null;  // measurement of the effect being spawned right now

    const theme = () => kk.dataset.theme;
    const T = () => (window.KKThemes && KKThemes.get(theme())) || null;
    const scale = () => (kk.getBoundingClientRect().width / kk.offsetWidth) || 1;
    function rectOf(node) {
      const s = scale();
      const k = kk.getBoundingClientRect();
      const r = node.getBoundingClientRect();
      return { x: (r.left - k.left) / s, y: (r.top - k.top) / s, w: r.width / s, h: r.height / s, cx: (r.left - k.left + r.width / 2) / s, cy: (r.top - k.top + r.height / 2) / s };
    }
    const keyNode = (k) => kk.querySelector(`.kk-key[data-k="${CSS.escape(k)}"]`);
    const rowIndex = (node) => [...node.closest('.kk-keys').children].indexOf(node.closest('.kk-row'));

    // One node, one animation, removed when done. Positions are the node's centre.
    function spawn(x, y, { cls = '', html = '', w, h, style = '' }, frames, o) {
      if (layer.childElementCount > MAX_NODES) { if (cur) cur.dropped++; return null; }
      const n = document.createElement('i');
      n.className = 'fx ' + cls;
      n.style.cssText = `left:${x}px;top:${y}px;${w ? `width:${w}px;` : ''}${h ? `height:${h}px;` : ''}${style}`;
      if (html) n.innerHTML = html;
      layer.appendChild(n);
      const op = Object.assign({ easing: OUT, fill: 'both' }, o);
      const a = n.animate(frames, op);
      a.onfinish = a.oncancel = () => n.remove();
      if (cur) {
        cur.nodes++;
        cur.ms = Math.max(cur.ms, (op.delay || 0) + (op.duration || 0));
        for (const f of frames) for (const p of Object.keys(f)) if (!ANIMATABLE.has(p)) cur.props.add(p);
        cur.peak = Math.max(cur.peak, layer.childElementCount);
      }
      return n;
    }
    // Reduced motion: an opacity-only glow in place.
    function glow(r, color, dur = 260, round = true) {
      spawn(r.cx, r.cy, { cls: 'glow', w: r.w, h: r.h, style: `--c:${color};${round ? '' : 'border-radius:4px;'}` },
        [{ opacity: 0 }, { opacity: 1, offset: 0.25 }, { opacity: 0 }], { duration: dur, easing: 'ease-out' });
    }
    // A particle thrown from (x,y) by (dx,dy) that falls by `fall` — an arc in three frames.
    const arc = (dx, dy, fall, rot = 0, s0 = 0.6, s1 = 1) => [
      { transform: `translate(0,0) rotate(0deg) scale(${s0})`, opacity: 1 },
      { transform: `translate(${dx * 0.6}px,${dy}px) rotate(${rot * 0.6}deg) scale(${s1})`, opacity: 1, offset: 0.45 },
      { transform: `translate(${dx}px,${dy + fall}px) rotate(${rot}deg) scale(${s1 * 0.9})`, opacity: 0 },
    ];
    // Light one key from below (on the effect layer — the key itself never changes).
    function lightKey(q, color, delay = 0, strength = 1) {
      spawn(q.cx, q.cy, { cls: 'underglow', w: q.w, h: q.h, style: `--c:${color}` },
        [{ opacity: 0 }, { opacity: strength, offset: 0.3 }, { opacity: 0 }], { duration: 340, delay, easing: 'ease-out' });
    }

    // Press a key's face in: shrink (≥ minScale) and sink (≤ maxDownPx), back at rest within maxMs.
    // Values are clamped to KKThemes.RULES.keyMotion, and the letter preview popup is counter-moved so it stays put.
    const KM = RULES.keyMotion || { pressScale: 0.96, minScale: 0.94, maxDownPx: 1, maxMs: 80 };
    function nudgeKey(node, { scale = KM.pressScale, down = 1, ms = 70 } = {}) {
      if (!node || reduced.matches) return null;
      const s = Math.min(1, Math.max(KM.minScale, scale));
      const y = Math.min(KM.maxDownPx, Math.max(0, down));
      const d = Math.min(KM.maxMs, ms);
      const op = { duration: d, easing: 'ease-out' };
      if (cur) cur.ms = Math.max(cur.ms, d);
      const a = node.animate([{ transform: `translateY(${y}px) scale(${s})` }, { transform: 'none' }], op);
      const pop = node.querySelector('.kk-pop');
      if (pop) pop.animate([{ transform: `scale(${1 / s}) translateY(${-y}px)` }, { transform: 'none' }], op);
      return a;
    }

    /* ---------------- Theme effects (from themes/<id>.js) ---------------- */
    // The kit a theme's fx(kit) receives. pal and svg are the theme's own.
    const sets = {};
    function fxOf(id) {
      if (sets[id]) return sets[id];
      const t = window.KKThemes && KKThemes.get(id);
      if (!t || typeof t.fx !== 'function') return null;
      const kit = {
        spawn, arc, R, pick, OUT, lightKey, rectOf, rowIndex, kk, nudgeKey,
        keys: () => kk.querySelectorAll('.kk-key'),
        streak: () => streak,
        pal: t.pal || {}, svg: t.svg || {},
      };
      return (sets[id] = t.fx(kit));
    }
    // Run one effect and report what it spawned.
    function run(kind, fn) {
      cur = { kind, theme: theme(), ms: 0, nodes: 0, dropped: 0, peak: layer.childElementCount, props: new Set() };
      try { fn(); } catch (e) { cur.error = e.message; console.error(`[KKFX] ${cur.theme}.${kind}`, e); }
      const m = cur; cur = null;
      m.props = [...m.props];
      if (opts.onEvent) opts.onEvent(m);
    }

    function board() {
      const keys = kk.querySelector('.kk-keys');
      const r = rectOf(keys);
      return { w: kk.offsetWidth, h: kk.offsetHeight, keysTop: r.y, keysBottom: r.y + r.h };
    }

    /* ---------------- Streak ---------------- */
    function bumpStreak() {
      const t = performance.now();
      streak = t - lastAt < 800 ? streak + 1 : 1;
      lastAt = t;
      const st = getState();
      if (st.level < 3) return;
      const count = kk.querySelector('.kk-level .count');
      if (streak >= 5) count.textContent = `×${streak}`;
      clearTimeout(bumpStreak.t);
      bumpStreak.t = setTimeout(() => { if (getState().level >= 3) count.textContent = 'max'; streak = 0; }, 1400);
      if (streak % 10 === 0 && !reduced.matches) {
        kk.querySelectorAll('.kk-pet').forEach((p, i) => p.animate(
          [{ transform: 'translateY(0)' }, { transform: 'translateY(-10px)', offset: 0.4 }, { transform: 'translateY(0)' }],
          { duration: 360, delay: i * 80, easing: OUT }));
      }
    }

    /* ---------------- Press (every key, every level) ---------------- */
    // The base layer of feedback: the key you touch lights up in the theme's colour.
    function pressColor(node) {
      const p = T() && T().press;
      if (typeof p === 'function') return p(rowIndex(node));
      return p || 'var(--kk-accent)';
    }

    /* ---------------- Public ---------------- */
    return {
      press(k) {
        const node = keyNode(k);
        if (!node) return;
        const r = rectOf(node);
        // Drawn a little larger than the key so the glow shows around the letter callout too.
        spawn(r.cx, r.cy, { cls: 'press', w: r.w + 6, h: r.h + 6, style: `--c:${pressColor(node)}` },
          [{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 0 }], { duration: 240, easing: 'ease-out' });
      },
      tap(k, ch) {
        const st = getState();
        bumpStreak();
        if (st.level < 2) return;
        const node = keyNode(k);
        if (!node) return;
        const r = rectOf(node);
        const fx = fxOf(theme());
        const t = performance.now();
        const prev = last && t - last.t < 900 ? last : null;
        last = { x: r.cx, y: r.cy, t };
        if (reduced.matches) return glow(r, `color-mix(in oklab, var(--kk-accent) 55%, transparent)`);
        if (!fx) return;
        const kind = st.level >= 3 ? 'tap3' : 'tap2';
        run(kind, () => fx[kind].call(fx, r, prev, node, ch));
      },
      word() {
        if (getState().level < 3) return;
        const node = keyNode('space');
        if (!node) return;
        const r = rectOf(node);
        if (reduced.matches) return glow(r, `color-mix(in oklab, var(--kk-accent) 55%, transparent)`, 420);
        const fx = fxOf(theme());
        if (fx) run('word', () => fx.word.call(fx, r));
      },
      send() {
        if (getState().level < 3) return;
        last = null;
        const b = board();
        if (reduced.matches) return glow({ cx: b.w / 2, cy: b.h / 2, w: b.w, h: b.h }, `color-mix(in oklab, var(--kk-accent) 28%, transparent)`, 520, false);
        const fx = fxOf(theme());
        if (fx) run('send', () => fx.send.call(fx, b));
      },
      // Level-up is the one big moment: play the send effect even before Lv.3 rules apply.
      levelUp() {
        const b = board();
        if (reduced.matches) return glow({ cx: b.w / 2, cy: b.h / 2, w: b.w, h: b.h }, `color-mix(in oklab, var(--kk-accent) 28%, transparent)`, 600, false);
        const fx = fxOf(theme());
        if (fx) run('levelUp', () => fx.send.call(fx, b));
      },
      clear() { layer.replaceChildren(); last = null; },
      // Forget cached effect sets (qa.html calls this after a theme file is reloaded).
      reload() { for (const k in sets) delete sets[k]; },
    };
  }

  // Lv.2 / Lv.3 effect names per theme, read from the theme files.
  const NAMES = new Proxy({}, { get: (_, id) => (window.KKThemes && KKThemes.get(id) || {}).fxNames });
  window.KKFX = { create, NAMES };
})();
