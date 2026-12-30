/* KeyKong keyboard — iOS layout and typing behaviour; themes come from keyboard.css.
   KK.mount(el, { theme, shape, interactive, getText, onInput, onFx })
   onFx (optional) receives every typing effect as it is measured by fx.js (used by qa.html)
   onInput receives { type: 'insert', text } | { type: 'delete' } | { type: 'return' }
                    | { type: 'replace', del, text }   (del = chars to remove before inserting)
*/
(function () {
  // Theme ids come from the theme files (themes/_list.js → KKThemes).
  const THEMES = window.KKThemes ? KKThemes.ids() : [];

  const LAYERS = {
    letters: [[...'qwertyuiop'], [...'asdfghjkl'], [...'zxcvbnm']],
    numbers: [[...'1234567890'], ['-', '/', ':', ';', '(', ')', '$', '&', '@', '"'], ['.', ',', '?', '!', "'"]],
    symbols: [['[', ']', '{', '}', '#', '%', '^', '*', '+', '='], ['_', '\\', '|', '~', '<', '>', '€', '£', '¥', '•'], ['.', ',', '?', '!', "'"]],
  };

  const I = {
    shift: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M12 3.8l8.2 8.4h-4.6v7.3H8.4v-7.3H3.8z"/></svg>',
    shiftOn: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M12 3.8l8.2 8.4h-4.6v7.3H8.4v-7.3H3.8z"/></svg>',
    shiftLock: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M12 2.6l8.2 8.4h-4.6v5.4H8.4V11H3.8z"/><rect x="8.4" y="19" width="7.2" height="2" rx=".6" stroke="none"/></svg>',
    del: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="M8.6 5.2H19.5a1.5 1.5 0 011.5 1.5v10.6a1.5 1.5 0 01-1.5 1.5H8.6L2.8 12z"/><path d="M11.6 9.3l5.4 5.4M17 9.3l-5.4 5.4"/></svg>',
    globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.5 3.8 5.5 3.8 9s-1.2 6.5-3.8 9c-2.6-2.5-3.8-5.5-3.8-9S9.4 5.5 12 3z"/></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><rect x="9" y="2.8" width="6" height="11.4" rx="3"/><path d="M5.6 11a6.4 6.4 0 0012.8 0M12 17.4v3.8"/></svg>',
  };

  // 두벌식 (앱 홈의 한글 자판). opts.korean을 켠 화면에서만 쓴다
  const HANGUL = [[...'ㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔ'], [...'ㅁㄴㅇㄹㅎㅗㅓㅏㅣ'], [...'ㅋㅌㅊㅍㅠㅜㅡ']];
  const SHIFTED = { ㅂ: 'ㅃ', ㅈ: 'ㅉ', ㄷ: 'ㄸ', ㄱ: 'ㄲ', ㅅ: 'ㅆ', ㅐ: 'ㅒ', ㅔ: 'ㅖ' };
  // 컴퓨터 키보드의 자리(e.code의 글자) → 두벌식
  const CODE = Object.fromEntries([...'qwertyuiopasdfghjklzxcvbnm'].map((c, i) => [c, 'ㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔㅁㄴㅇㄹㅎㅗㅓㅏㅣㅋㅌㅊㅍㅠㅜㅡ'[i]]));
  const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
  const JONG = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];
  const VV = { ㅗㅏ: 'ㅘ', ㅗㅐ: 'ㅙ', ㅗㅣ: 'ㅚ', ㅜㅓ: 'ㅝ', ㅜㅔ: 'ㅞ', ㅜㅣ: 'ㅟ', ㅡㅣ: 'ㅢ' };
  const CC = { ㄱㅅ: 'ㄳ', ㄴㅈ: 'ㄵ', ㄴㅎ: 'ㄶ', ㄹㄱ: 'ㄺ', ㄹㅁ: 'ㄻ', ㄹㅂ: 'ㄼ', ㄹㅅ: 'ㄽ', ㄹㅌ: 'ㄾ', ㄹㅍ: 'ㄿ', ㄹㅎ: 'ㅀ', ㅂㅅ: 'ㅄ' };
  const split = (table, v) => Object.keys(table).find((k) => table[k] === v);
  const syl = (cho, jung, jong = 0) => String.fromCharCode(0xac00 + (cho * 21 + jung) * 28 + jong);
  const parts = (ch) => { const n = ch.charCodeAt(0) - 0xac00; return n >= 0 && n < 11172 ? [Math.floor(n / 588), Math.floor((n % 588) / 28), n % 28] : null; };
  // 마지막 글자와 새 자모를 합친다. 합쳐지면 마지막 글자를 대신할 문자열, 아니면 null
  function compose(last, j) {
    const p = parts(last), v = JUNG.indexOf(j);
    if (v >= 0) {
      if (!p) {
        if (CHO.includes(last)) return syl(CHO.indexOf(last), v);
        return VV[last + j] || null;
      }
      const [cho, jung, jong] = p;
      if (!jong) { const d = VV[JUNG[jung] + j]; return d ? syl(cho, JUNG.indexOf(d)) : null; }
      const two = split(CC, JONG[jong]); // 받침이 다음 글자의 첫소리로 넘어간다
      return syl(cho, jung, two ? JONG.indexOf(two[0]) : 0) + syl(CHO.indexOf(two ? two[1] : JONG[jong]), v);
    }
    if (!p) return null;
    const [cho, jung, jong] = p;
    const next = jong ? CC[JONG[jong] + j] : j;
    return next && JONG.indexOf(next) > 0 ? syl(cho, jung, JONG.indexOf(next)) : null;
  }
  // 조합 중인 글자에서 자모 하나를 지운다
  function decompose(last) {
    const p = parts(last);
    if (!p) return split(VV, last)?.[0] || '';
    const [cho, jung, jong] = p;
    if (jong) { const two = split(CC, JONG[jong]); return syl(cho, jung, two ? JONG.indexOf(two[0]) : 0); }
    const two = split(VV, JUNG[jung]);
    return two ? syl(cho, JUNG.indexOf(two[0])) : CHO[cho];
  }

  // Tiny suggestion lexicon — enough for the onboarding chat.
  const WORDS = ('i im the you your yours hello hey hi how are what when where why who this that there they them then than ' +
    'cat cats cute keyboard key keys kong mochi meow good great go going gonna love like lol okay ok on of one out ' +
    'so sorry sure snack sleep see soon thanks thank time today tomorrow typing type yes yeah yep no not now nice ' +
    'just know new night morning more much my me mine maybe make made with will would want was we well ' +
    'and all also an any about after again am as at be back because been but by can cool do does did dont ' +
    'for from fun get got had has have he her here him his hungry if in is it its let lets little look lot ').split(' ').filter(Boolean);
  const NICE = { i: 'I', im: "I'm", dont: "don't", lets: "let's" };
  const DEFAULTS = ['I', 'The', "I'm"];

  const RET = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19.5 6.5v5.2c0 1-.7 1.8-1.8 1.8H5M8.8 9.7 5 13.5l3.8 3.8"/></svg>';
  const SPEAKER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4.5 4.5 0 010 6M18 6.8a8 8 0 010 10.4"/></svg>';
  const MUTED = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9.5l5 5M20.5 9.5l-5 5"/></svg>';

  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

  function mount(el, opts) {
    const o = Object.assign({ theme: 'black-cat', shape: 'soft', interactive: false, getText: () => '', onInput: () => {} }, opts);
    // korean: true면 앱 홈처럼 한/영 자판·소리 버튼을 둔다. 없으면 영문 자판 그대로
    const st = { layer: 'letters', shift: 'off', lastShiftAt: 0, lang: o.korean ? 'ko' : 'en', composing: false };
    const ko = () => st.lang === 'ko';
    const shifted = (k) => (ko() ? SHIFTED[k] || k : k.toUpperCase());
    el.classList.add('kk');
    el.dataset.theme = o.theme;
    el.dataset.shape = o.shape;

    el.innerHTML = `
      <div class="kk-bar" role="group" aria-label="Suggestions">
        <button class="kk-sug" type="button" data-s="0"></button><button class="kk-sug" type="button" data-s="1"></button><button class="kk-sug" type="button" data-s="2"></button>
      </div>
      <div class="kk-keys"></div>
      <div class="kk-bottom">${o.korean
        ? `<button class="kk-ico kk-lang" type="button" aria-label="한글·영문 전환">한/영</button><button class="kk-ico kk-snd" type="button" aria-label="키 소리"></button>`
        : `<button class="kk-ico" type="button" aria-label="Next keyboard">${I.globe}</button>
        <button class="kk-ico" type="button" aria-label="Dictate">${I.mic}</button>`}
      </div>`;
    const keysEl = el.querySelector('.kk-keys');
    const sugs = [...el.querySelectorAll('.kk-sug')];
    const tab = o.interactive ? '' : ' tabindex="-1"';
    if (!o.interactive) el.querySelectorAll('button').forEach((b) => (b.tabIndex = -1));

    const key = (k, label, cls, aria) =>
      `<button class="kk-key ${cls}" type="button" data-k="${esc(k)}" aria-label="${esc(aria || k)}"${tab}>${label}</button>`;

    function render() {
      const L = st.layer === 'letters' && ko() ? HANGUL : LAYERS[st.layer];
      const upper = st.layer === 'letters' && st.shift !== 'off';
      const ch = (c) => key(c, esc(upper ? shifted(c) : c), 'letter', upper ? shifted(c) : c);
      let left;
      if (st.layer === 'letters') {
        const icon = st.shift === 'lock' ? I.shiftLock : st.shift === 'on' ? I.shiftOn : I.shift;
        left = key('shift', icon, 'mod w-wide' + (st.shift !== 'off' ? ' is-on' : ''), st.shift === 'lock' ? 'Caps lock' : 'Shift');
      } else {
        left = st.layer === 'numbers' ? key('symbols', '#+=', 'mod w-wide', 'More symbols') : key('numbers', '123', 'mod w-wide', 'Numbers');
      }
      const row3 = st.layer === 'letters' ? L[2].map(ch).join('') : L[2].map((c) => key(c, esc(c), 'letter w-sym', c)).join('');
      keysEl.innerHTML = `
        <div class="kk-row">${L[0].map(ch).join('')}</div>
        <div class="kk-row">${L[1].map(ch).join('')}</div>
        <div class="kk-row split">${left}<div class="grp">${row3}</div>${key('delete', I.del, 'mod w-wide', 'Delete')}</div>
        <div class="kk-row">${key('layer', st.layer === 'letters' ? '123' : ko() ? '가' : 'ABC', 'mod w-action', st.layer === 'letters' ? 'Numbers' : 'Letters')}${o.korean ? key('🙂', '🙂', 'mod w-emoji', '이모지') : ''}${key('space', esc(window.KKThemes?.get(el.dataset.theme)?.legends?.space || (ko() ? '스페이스' : 'space')), 'space w-space', 'Space')}${key('return', o.korean ? RET : 'return', 'ret w-action', 'Return')}</div>`;
    }

    function suggestions() {
      const text = o.getText();
      if (ko()) return ['안녕', '좋아', 'ㅋㅋㅋ'].map((w) => ({ label: w, word: w, del: 0 }));
      const m = /([A-Za-z']+)$/.exec(text);
      if (!m) return DEFAULTS.map((w) => ({ label: w, word: w, del: 0 }));
      const w = m[1];
      const lw = w.toLowerCase().replace(/'/g, '');
      const cap = (s) => (w[0] === w[0].toUpperCase() ? s[0].toUpperCase() + s.slice(1) : s);
      const pool = WORDS.filter((x) => x.startsWith(lw) && x !== lw).slice(0, 2).map((x) => cap(NICE[x] || x));
      if (NICE[lw] && !pool.includes(NICE[lw])) pool.unshift(NICE[lw]);
      while (pool.length < 2) pool.push('');
      return [{ label: `“${w}”`, word: w, del: w.length }, ...pool.slice(0, 2).map((x) => ({ label: x, word: x, del: w.length }))];
    }

    let sugState = [];
    function refresh() {
      const text = o.getText();
      // Auto-capitalisation: start of text or after sentence punctuation + space
      if (st.layer === 'letters' && st.shift !== 'lock' && !ko()) {
        const want = text.length === 0 || /[.!?]\s$/.test(text) ? 'on' : 'off';
        if (want !== st.shift) { st.shift = want; render(); }
      }
      sugState = suggestions();
      sugs.forEach((b, i) => {
        const s = sugState[i];
        b.textContent = s && s.label ? s.label : '';
        b.disabled = !(s && s.label);
      });
    }

    function emit(ev) { o.onInput(ev); refresh(); }

    // Key sound for the current theme (sound.js); silent when Key sounds is off.
    // Called once for every keystroke, from every input path (touch, repeat, keyboard, suggestions, demo).
    const click = (k) => {
      const kind = window.KKSound ? window.KKSound.kindOf(k) : '';
      if (!o.silent) window.KKSound?.play(el.dataset.theme, kind, k); // silent: 상점의 미리보기
      fx?.press(k);
      // Characters, space and return get their tap effect from act(); the other keys get it here.
      if (kind === 'mod' || kind === 'delete') fx?.tap(k);
    };

    function flash(b) {
      if (!b) return;
      b.classList.add('is-down');
      if (b.classList.contains('letter') && !b.querySelector('.kk-pop')) {
        const p = document.createElement('span');
        p.className = 'kk-pop';
        p.setAttribute('aria-hidden', 'true');
        p.textContent = b.textContent;
        b.appendChild(p);
      }
    }
    function release(b) {
      if (!b) return;
      setTimeout(() => {
        b.classList.remove('is-down');
        b.querySelector('.kk-pop')?.remove();
      }, 70);
    }

    // 글자 하나를 넣는다. 한글 자모는 앞 글자와 합친다
    function put(c) {
      const last = o.getText().slice(-1);
      const joined = st.composing && last ? compose(last, c) : null;
      st.composing = CHO.includes(c) || JUNG.includes(c);
      emit(joined ? { type: 'replace', del: 1, text: joined } : { type: 'insert', text: c });
    }

    function act(k) {
      const text = o.getText();
      if (k !== 'delete' && !CHO.includes(k) && !JUNG.includes(k) && k !== 'shift') st.composing = false;
      if (k === 'shift') {
        const t = performance.now();
        if (st.shift === 'lock') st.shift = 'off';
        else if (t - st.lastShiftAt < 320) st.shift = 'lock';
        else st.shift = st.shift === 'on' ? 'off' : 'on';
        st.lastShiftAt = t;
        render();
        return;
      }
      if (k === 'layer') { st.layer = st.layer === 'letters' ? 'numbers' : 'letters'; st.shift = 'off'; render(); refresh(); return; }
      if (k === 'symbols' || k === 'numbers') { st.layer = k; render(); return; }
      if (k === 'delete') {
        const rest = st.composing && text ? decompose(text.slice(-1)) : '';
        st.composing = !!rest;
        return emit(rest ? { type: 'replace', del: 1, text: rest } : { type: 'delete' });
      }
      if (k === 'return') { fx?.tap('return'); fx?.send(); return emit({ type: 'return' }); }
      if (k === 'space') {
        const endsWord = /[A-Za-z0-9'ㄱ-ㅣ가-힣]$/.test(text);
        if (/[A-Za-z0-9ㄱ-ㅣ가-힣] $/.test(text)) emit({ type: 'replace', del: 1, text: '. ' });
        else emit({ type: 'insert', text: ' ' });
        fx?.tap('space', ' ');
        if (endsWord) fx?.word();
        if (st.layer !== 'letters' && text && !/\s$/.test(text)) { st.layer = 'letters'; render(); refresh(); }
        return;
      }
      // character
      const c = st.layer === 'letters' && st.shift !== 'off' ? shifted(k) : k;
      if (st.shift === 'on') { st.shift = 'off'; render(); }
      put(c);
      fx?.tap(k, c);
      if (st.layer !== 'letters' && k === "'") { st.layer = 'letters'; render(); refresh(); }
    }

    // Pointer input: the key acts on press (instant feedback), delete repeats while held.
    let repeat = null;
    function stopRepeat() { clearTimeout(repeat); clearInterval(repeat); repeat = null; }
    if (o.interactive) {
      keysEl.addEventListener('pointerdown', (e) => {
        const b = e.target.closest('.kk-key');
        if (!b) return;
        e.preventDefault();
        flash(b);
        const k = b.dataset.k;
        click(k);
        act(k);
        const live = keysEl.querySelector(`[data-k="${CSS.escape(k)}"]`) || b; // re-render may replace the node
        if (live !== b) flash(live);
        const up = () => { release(live); release(b); stopRepeat(); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
        addEventListener('pointerup', up);
        addEventListener('pointercancel', up);
        if (k === 'delete') repeat = setTimeout(() => { repeat = setInterval(() => { click('delete'); act('delete'); }, 90); }, 450);
      });
      keysEl.addEventListener('click', (e) => {
        // Keyboard (Enter/Space on a focused key) activation — pointer clicks already acted on pointerdown
        const b = e.target.closest('.kk-key');
        if (!b || e.detail !== 0) return;
        click(b.dataset.k);
        act(b.dataset.k);
      });
      // Like the real keyboard, nothing here steals focus from the text field.
      el.querySelector('.kk-bar').addEventListener('pointerdown', (e) => e.preventDefault());
      el.querySelector('.kk-bottom').addEventListener('pointerdown', (e) => e.preventDefault());
      el.querySelector('.kk-bar').addEventListener('click', (e) => {
        const b = e.target.closest('.kk-sug');
        if (!b || b.disabled) return;
        const s = sugState[+b.dataset.s];
        if (!s) return;
        click('space');
        st.composing = false;
        emit({ type: 'replace', del: s.del, text: s.word + ' ' });
      });
      el.querySelector('.kk-lang')?.addEventListener('click', () => setLang(ko() ? 'en' : 'ko'));
      el.querySelector('.kk-snd')?.addEventListener('click', () => { window.KKSound.enabled = !window.KKSound.enabled; showSound(); });
    }

    function showSound() {
      const b = el.querySelector('.kk-snd'), on = window.KKSound?.enabled !== false;
      if (!b) return;
      b.innerHTML = on ? SPEAKER : MUTED;
      b.setAttribute('aria-pressed', String(on));
    }
    function setLang(lang) {
      st.lang = lang; st.layer = 'letters'; st.shift = 'off'; st.composing = false;
      render(); refresh();
    }

    function typeChar(ch, code) {
      // Physical keyboard: insert the literal character and light the matching key if it's on screen.
      // 한글 자판이면 자리(code)로 자모를 고른다. 컴퓨터의 입력기 상태와 상관없이 앱처럼 조합된다
      const phys = ko() && st.layer === 'letters' && /^Key([A-Z])$/.exec(code || '');
      if (phys) {
        const base = CODE[phys[1].toLowerCase()];
        const jamo = ch !== ch.toLowerCase() || /[ㅃㅉㄸㄲㅆㅒㅖ]/.test(ch) ? SHIFTED[base] || base : base;
        const b = keysEl.querySelector(`[data-k="${CSS.escape(base)}"]`);
        flash(b); release(b);
        click(base);
        put(jamo);
        fx?.tap(base, jamo);
        return;
      }
      const lower = ch.length === 1 ? ch.toLowerCase() : ch;
      const map = { ' ': 'space', Backspace: 'delete', Enter: 'return' };
      const k = map[ch] || lower;
      const b = keysEl.querySelector(`[data-k="${CSS.escape(k)}"]`);
      flash(b); release(b);
      click(k);
      if (map[ch]) return act(k);
      if (st.shift === 'on') { st.shift = 'off'; render(); }
      emit({ type: 'insert', text: ch });
      fx?.tap(k, ch);
    }

    // Ghost typing for previews: lights keys and plays the theme's effects without emitting input.
    let demoTimers = [];
    function stopDemo() {
      demoTimers.forEach(clearTimeout);
      demoTimers = [];
      fx?.clear();
    }
    function demo(text) {
      stopDemo();
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const step = 125;
      [...text].forEach((ch, i) => demoTimers.push(setTimeout(() => {
        const k = ch === ' ' ? 'space' : ch.toLowerCase();
        const b = keysEl.querySelector(`[data-k="${CSS.escape(k)}"]`);
        flash(b); release(b);
        click(k);
        fx?.tap(k, ch);
        if (ch === ' ') fx?.word();
      }, 250 + i * step)));
      const end = 250 + text.length * step + 120;
      demoTimers.push(setTimeout(() => { const b = keysEl.querySelector('[data-k="return"]'); flash(b); release(b); click('return'); fx?.send(); }, end));
    }
    function setTheme(t) {
      fx?.clear();
      el.dataset.theme = t;
      render(); // 테마가 스페이스의 글자를 바꿀 수 있다 (legends)
      if (!o.silent) window.KKSound?.prepare(t);
    }
    function setShape(s) { el.dataset.shape = s; }

    if (!o.silent) window.KKSound?.prepare(o.theme);
    render();
    const fx = window.KKFX ? window.KKFX.create(el, { onEvent: o.onFx }) : null;
    setTheme(o.theme);
    refresh();
    showSound();
    return { setTheme, setShape, setLang, get lang() { return st.lang; }, refresh, typeChar, demo, stopDemo, showSound, el, fx };
  }

  window.KK = { mount, THEMES };
})();
