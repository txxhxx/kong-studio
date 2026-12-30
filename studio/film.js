/* 지금 보이는 홈 화면을 툴바부터 탭바까지 그대로 짧은 영상(MP4)으로 만든다. 한 장면씩 그려서, 느린 기기에서도 끊기지 않는다.
   KKFilm.supported()  이 브라우저에서 만들 수 있는지
   KKFilm.make({ theme, home, field, resting, frame, onProgress, signal }) → { blob, framed, sound, width, height }
     home은 홈 화면 요소, field(글)는 입력줄의 HTML, resting()은 마스코트 줄이 멈췄는지, sound는 소리까지 들어갔는지
     frame { width, height, color }를 주면, 같은 영상을 그 크기의 단색 판 가운데에 통째로 놓은 framed도 함께 만든다
   - 홈 화면을 화면 밖에 하나 더 만들어 글자를 치고, 그 순간의 모습을 SVG(foreignObject)로 옮겨 찍는다
   - 720×1280, 24fps. 장면을 앞서 떠 두고(그림 읽기), 그리기·압축은 그동안 따로 돌려 겹친다
   - 화면 배율은 viewBox가 아니라 transform으로 준다 (Safari는 viewBox 배율을 foreignObject 안쪽에 적용하지 않는다)
   - 빠르게 만들려고 층을 나눈다. 툴바·마스코트·탭바는 한 번만 찍고, 키보드와 입력줄은 모습이 바뀐 장면만 다시 찍는다
   - 배경은 scene.js가 같은 장면을 영상의 시각에 맞춰 그린다
   - 소리는 sound.js가 같은 음을 한 번에 만들어 준다. 압축은 WebCodecs, 파일 묶기는 아래 mp4()가 한다 */
(function () {
const FPS = 24, RATE = 48000, FRAME = 1000 / FPS;
const TEXT = '안녕 반가워'; // 영상에서 키보드가 치는 말

/* ---------- 칠 글자를 두벌식 자리로 ---------- */
const HANGUL = Object.fromEntries([...'ㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔㅁㄴㅇㄹㅎㅗㅓㅏㅣㅋㅌㅊㅍㅠㅜㅡ'].map((j, i) => [j, 'QWERTYUIOPASDFGHJKLZXCVBNM'[i]]));
const SHIFTED = { ㅃ: 'Q', ㅉ: 'W', ㄸ: 'E', ㄲ: 'R', ㅆ: 'T', ㅒ: 'O', ㅖ: 'P' };
const PAIRS = { ㅘ: 'ㅗㅏ', ㅙ: 'ㅗㅐ', ㅚ: 'ㅗㅣ', ㅝ: 'ㅜㅓ', ㅞ: 'ㅜㅔ', ㅟ: 'ㅜㅣ', ㅢ: 'ㅡㅣ', ㄳ: 'ㄱㅅ', ㄵ: 'ㄴㅈ', ㄶ: 'ㄴㅎ', ㄺ: 'ㄹㄱ', ㄻ: 'ㄹㅁ', ㄼ: 'ㄹㅂ', ㄽ: 'ㄹㅅ', ㄾ: 'ㄹㅌ', ㄿ: 'ㄹㅍ', ㅀ: 'ㄹㅎ', ㅄ: 'ㅂㅅ' };
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ', JONG = ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ';
function strokes(text) {
  const out = [];
  for (const ch of text.normalize('NFC')) {
    const n = ch.charCodeAt(0) - 0xac00;
    const jamo = n >= 0 && n < 11172 ? [CHO[Math.floor(n / 588)], JUNG[Math.floor((n % 588) / 28)], JONG[n % 28]] : [ch];
    for (const j of jamo.filter((x) => x !== ' ' || ch === ' ').flatMap((x) => [...(PAIRS[x] || x)])) {
      const key = HANGUL[j] || SHIFTED[j];
      out.push(key ? { ch: j, code: 'Key' + key, lang: 'ko' } : { ch: j, code: '', lang: /[a-z]/i.test(j) ? 'en' : '' });
    }
  }
  return out;
}

/* ---------- 영상 속 시계: 테마 코드가 보는 시각과 타이머를 영상의 시각에 맞춘다 ---------- */
// 바꾸는 것은 run() 안에서 끝나므로 화면에 떠 있는 홈은 영향을 받지 않는다
function clock() {
  let now = 0, id = 1e9, frames = [], timers = [];
  const start = performance.now();
  function run(fn) {
    const keep = [window.requestAnimationFrame, window.setTimeout, window.clearTimeout];
    performance.now = () => start + now;
    window.requestAnimationFrame = (f) => { frames.push(f); return ++id; };
    window.setTimeout = (f, ms = 0) => { timers.push({ id: ++id, at: now + ms, f }); return id; };
    window.clearTimeout = (n) => { timers = timers.filter((x) => x.id !== n); };
    try { return fn(); } finally {
      delete performance.now;
      [window.requestAnimationFrame, window.setTimeout, window.clearTimeout] = keep;
    }
  }
  return {
    run,
    go(t) {
      now = t;
      return run(() => {
        const due = timers.filter((x) => x.at <= t); timers = timers.filter((x) => x.at > t);
        due.forEach((x) => x.f());
        const f = frames; frames = [];
        f.forEach((x) => x(start + t));
        return { timers: due.length, frames: f.length }; // 이 순간에 실행된 일
      });
    },
  };
}

/* ---------- 홈 화면을 그림으로 ---------- */
const files = new Map(); // 그림 파일 → data 주소. SVG 안에서는 바깥 파일을 읽을 수 없다
const FILE = /url\((["']?)(?!data:|#|%23|["'])([^"')]+)\1\)/g;
async function embed(css) {
  const found = [...new Set([...css.matchAll(FILE)].map((m) => m[2]))];
  await Promise.all(found.map((src) => {
    if (!files.has(src)) files.set(src, fetch(src).then((r) => { if (!r.ok) throw new Error(src); return r.blob(); }).then((b) => new Promise((ok, no) => {
      const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(b);
    })).catch(() => 'data:,'));
    return files.get(src);
  }));
  const data = new Map(await Promise.all(found.map(async (s) => [s, await files.get(s)])));
  return css.replace(FILE, (_, q, src) => `url("${data.get(src)}")`);
}
const xml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
// 화면 크기에 따른 규칙은 지금 화면에 맞는 것만 남긴다 (그림 안에서는 화면 크기가 달라진다)
const flat = (rules) => [...rules].flatMap((r) => (r instanceof CSSMediaRule ? (matchMedia(r.conditionText).matches ? flat(r.cssRules) : []) : [r.cssText]));
// 웹 글꼴은 글자 범위별로 나뉘어 있다. 화면에 나오는 글자가 든 조각만 넣는다
// few: 그 글자만 든 작은 글꼴을 받는다. 장면마다 다시 읽는 키보드와 입력줄에 쓴다 (화면에 늘 있는 글자만 보낸다)
async function fonts(text, few) {
  const used = [...new Set(text)].map((c) => c.codePointAt(0)), out = new Map();
  for (const link of document.querySelectorAll('link[rel="stylesheet"][href*="fonts.googleapis.com"]:not([data-poster])')) {
    const css = await fetch(link.href + (few ? `&text=${encodeURIComponent([...new Set(text)].sort().join(''))}` : '')).then((r) => r.text()).catch(() => '');
    for (const face of css.match(/@font-face\s*{[^}]*}/g) || []) {
      const range = /unicode-range:([^;}]+)/.exec(face)?.[1].split(',').map((x) => x.trim().slice(2).split('-').map((h) => parseInt(h, 16)));
      if (!range || used.some((c) => range.some(([a, b = a]) => c >= a && c <= b))) {
        // 굵기만 다르고 파일이 같으면(가변 글꼴) 하나로 합친다. 장면마다 다시 읽는 글꼴이 4분의 1로 준다
        const file = /url\(([^)]+)\)/.exec(face)?.[1];
        out.set(file, out.has(file) ? face.replace(/font-weight:[^;]+/, 'font-weight: 100 900') : face);
      }
    }
  }
  return [...out.values()].join('\n').replace(/font-display:[^;]+;/g, '');
}
async function styles(theme) {
  const page = [...document.styleSheets].filter((x) => x.ownerNode?.tagName === 'STYLE' && x.ownerNode.id !== 'kk-themes').flatMap((x) => flat(x.cssRules));
  const base = await fetch('keyboard.css').then((r) => r.text());
  return embed(`${base}\n${page.join('\n')}\n${KKThemes.get(theme)._css}`);
}
function picture(src) {
  return new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('그림을 읽지 못했어요')); i.src = src; });
}
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
// 큰 그림은 보이는 크기로 줄여 둔다. 장면마다 다시 읽으므로 작을수록 빠르다
async function shrink(img, k) {
  const pic = await picture(img.src), w = img.offsetWidth, h = img.offsetHeight, z = Math.min(1, Math.max(w / pic.width, h / pic.height) * k);
  const cv = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(pic.width * z)), height: Math.max(1, Math.round(pic.height * z)) });
  const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(pic, 0, 0, cv.width, cv.height);
  img.src = cv.toDataURL('image/webp', 0.95); // WebP를 못 만드는 브라우저에서는 PNG가 된다
}
async function stage(o) {
  const { theme, home } = o, seen = (i) => i.closest('.fig')?.style.visibility !== 'hidden' && i.offsetWidth;
  // 마스코트가 자리를 잡고 그림이 모두 뜰 때까지 기다린다
  for (let i = 0; i < 40; i++) {
    if (o.resting() && [...home.querySelectorAll('img')].every((x) => !seen(x) || (x.src && x.complete))) break;
    await wait(80); o.signal?.throwIfAborted();
  }
  const w = home.clientWidth, h = home.clientHeight, k = Math.min(720 / w, 1280 / h); // 720×1280: 그림을 다시 읽는 비용이 면적에 비례하므로 공유용으로 충분한 크기로
  const VW = Math.round(w * k / 2) * 2, VH = Math.round(h * k / 2) * 2;
  const wrap = document.createElement('div'), fit = home.cloneNode(true), from = getComputedStyle(home);
  wrap.style.cssText = `position:fixed;left:-9999px;top:0;width:${w}px;height:${h}px;contain:layout`;
  wrap.inert = true; wrap.setAttribute('aria-hidden', 'true');
  // 휴대폰 틀(둥근 모서리와 테두리)은 화면이 아니므로 뺀다
  fit.style.cssText = `width:${w}px;height:${h}px;min-height:0;padding-top:${from.paddingTop};border-radius:0;box-shadow:none`;
  fit.querySelectorAll('[hidden], .th.add, .shop, .promo').forEach((x) => x.remove());
  fit.classList.remove('shop-on', 'promo-on'); // 다른 탭에서 만들어도 홈 화면이 찍힌다
  fit.querySelectorAll('.tabs [aria-current]').forEach((x) => x.removeAttribute('aria-current'));
  fit.querySelectorAll('.fig').forEach((x) => { if (x.style.visibility === 'hidden') x.remove(); });
  // 지금 열려 있는 영상 패널 때문에 바뀐 표시는 되돌린다
  if (fit.querySelector('.lane')) fit.querySelector('.tabs [data-sheet=""]').setAttribute('aria-current', 'page');
  fit.querySelectorAll('[aria-expanded]').forEach((x) => x.setAttribute('aria-expanded', 'false'));
  fit.querySelectorAll('[disabled]').forEach((x) => x.removeAttribute('disabled'));
  fit.querySelectorAll('[data-sheet]').forEach((x) => x.removeAttribute('data-sheet'));
  const list = fit.querySelector('.themes'), down = home.querySelector('.themes').scrollTop;
  if (list && down) [...list.children].forEach((x) => { x.style.transform = `translateY(${-down}px)`; });
  const host = document.createElement('div'), field = fit.querySelector('#field'), scene = fit.querySelector('#scene');
  fit.querySelector('#kb').replaceChildren(host);
  scene.remove();
  field.innerHTML = o.field('');
  wrap.append(fit); document.body.append(wrap);
  const edge = fit.getBoundingClientRect();
  fit.querySelectorAll('.fig').forEach((x) => { const b = x.getBoundingClientRect(); if (b.right <= edge.left || b.left >= edge.right) x.remove(); });
  const state = { text: '' }, time = clock(), began = new WeakMap();
  const kb = KK.mount(host, {
    theme, korean: true, silent: true, getText: () => state.text,
    onInput: (e) => {
      if (e.type === 'insert') state.text += e.text;
      else if (e.type === 'replace') state.text = state.text.slice(0, state.text.length - e.del) + e.text;
      else if (e.type === 'return') state.text = '';
      field.innerHTML = o.field(state.text);
    },
  });
  const anims = () => fit.getAnimations({ subtree: true });
  // 새로 시작한 움직임은 멈춰 세우고, 영상의 시각만큼 감아 둔다
  function seek(t) {
    for (const a of anims()) {
      if (!began.has(a)) { began.set(a, t); a.pause(); }
      const age = t - began.get(a), end = a.effect.getComputedTiming().endTime;
      if (age < end) { a.currentTime = age; continue; }
      const piece = a.effect.target.closest('.fx');
      if (piece) piece.remove(); else if (!(a instanceof CSSAnimation)) a.cancel(); else a.currentTime = end;
    }
  }
  // 키보드와 입력줄에서 움직이는 것이 있는지. 없고 아무 일도 없었다면 앞 장면을 그대로 쓴다
  const moving = () => anims().some((a) => host.contains(a.effect.target) || field.contains(a.effect.target));
  let css, web, small;
  try {
    await Promise.all([...fit.querySelectorAll('img')].map((x) => (x.getAttribute('src') ? shrink(x, k) : x.remove())));
    const keyText = fit.querySelector('.phone-fit').textContent + TEXT + (() => { const d = document.createElement('div'); d.innerHTML = o.field(''); return d.textContent; })();
    [css, web, small] = await Promise.all([styles(theme), fonts(fit.textContent).then(embed), fonts(keyText, true).then(embed)]);
  } catch (e) { wrap.remove(); throw e; }
  const t0 = KKThemes.get(theme), look = { id: theme, color: String(t0.style['--kk-board'] || '').slice(0, 7), home: t0.home };
  const at = fit.getBoundingClientRect(), rect = (el) => { const b = el.getBoundingClientRect(); return { x: b.left - at.left, y: b.top - at.top, w: b.width, h: b.height }; };
  const mid = rect(fit.querySelector('.lane') || list), keys = fit.querySelector('.phone-fit'), track = fit.querySelector('.lane-track');

  // 요소를 지금 모습 그대로 복사한다. 움직이는 중이면 그 순간에서 멈춘다
  function freeze(root) {
    const copy = root.cloneNode(true), from = [root, ...root.querySelectorAll('*')], to = [copy, ...copy.querySelectorAll('*')];
    const twin = new Map(from.map((x, i) => [x, to[i]]));
    let extra = '', n = 0;
    for (const a of anims()) {
      const el = twin.get(a.effect.target), pseudo = a.effect.pseudoElement;
      if (!el) continue;
      if (pseudo) { // ::before 등은 style을 적을 수 없어 규칙으로 같은 시각을 가리킨다
        el.dataset.film = ++n;
        extra += `[data-film="${n}"]${pseudo}{animation-play-state:paused!important;animation-delay:${(a.effect.getTiming().delay || 0) - a.currentTime}ms!important}`;
        continue;
      }
      const cs = getComputedStyle(a.effect.target);
      el.style.animation = 'none'; el.style.transform = cs.transform; el.style.opacity = cs.opacity;
    }
    from.forEach((node, i) => { // canvas는 복사하면 비므로 그림으로 바꾼다
      if (node.tagName !== 'CANVAS' || !node.width || !node.height) return;
      const img = document.createElement('img'); img.src = node.toDataURL(); img.style.cssText = 'display:block;width:100%;height:100%';
      to[i].replaceWith(img);
    });
    return { copy, extra };
  }
  // 복사한 요소를 화면의 box 자리만큼 그림으로 만든다. 글꼴과 색을 물려받도록 body와 .home으로 감싼다
  // 한 층의 스타일. XML로 이스케이프한 글과 유리 렌즈 필터를 한 번만 만들어 장면마다 다시 쓴다
  const lensOf = (text) => [...new Set([...text.matchAll(/url\(["']?#([\w.-]+)["']?\)/g)].map((m) => m[1]))]
    .map((id) => document.getElementById(id)).filter((x) => x?.tagName.toLowerCase() === 'filter' && !fit.contains(x)).map((x) => new XMLSerializer().serializeToString(x)).join('');
  const sheet = (rules) => ({ css: encodeURIComponent(xml(rules)), lens: lensOf(rules) });
  const last = new Map(); // 층마다 바로 앞 장면. 모습이 같으면 그 그림을 다시 쓴다
  async function snap(name, { copy, extra }, box, sheet) {
    let inline = '';
    for (const el of [copy, ...copy.querySelectorAll('[style*="url("]')]) {
      const v = el.getAttribute('style');
      if (v?.includes('url(')) { const e = await embed(v); inline += e; el.setAttribute('style', e); }
    }
    const body = document.createElement('body');
    body.style.cssText = `display:block;width:${box.w}px;height:${box.h}px;min-height:0;margin:0;padding:0;background:none`;
    if (copy.classList.contains('home')) body.append(copy);
    else {
      const shell = fit.cloneNode(false);
      shell.style.cssText = `display:block;width:${box.w}px;height:${box.h}px;min-height:0;padding:0;border-radius:0;box-shadow:none`;
      copy.style.width = `${box.w}px`; copy.style.height = `${box.h}px`; copy.style.margin = '0';
      shell.append(copy); body.append(shell);
    }
    const html = new XMLSerializer().serializeToString(body), key = extra + html;
    if (last.get(name)?.key === key) return last.get(name).img; // 약속(Promise)이다
    // 유리 테마의 렌즈는 페이지에 있는 SVG 필터를 쓴다
    const lenses = sheet.lens + (inline ? lensOf(inline) : '');
    // Safari는 viewBox 배율을 foreignObject 안쪽에 적용하지 않아 화면이 작게 쪼그라든다. 크기를 직접 주고 transform으로 키운다
    const W = Math.round(box.w * k), H = Math.round(box.h * k);
    // 수백 KB짜리 스타일은 미리 인코딩해 둔 것을 이어 붙인다. (Blob 주소는 Safari에서 캔버스를 오염시켜 data 주소만 쓴다)
    const e = encodeURIComponent;
    const img = picture('data:image/svg+xml;charset=utf-8,' + e(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs>${lenses}</defs><style>`) + sheet.css + e(xml(extra)
      + `</style><foreignObject width="${W}" height="${H}"><div xmlns="http://www.w3.org/1999/xhtml" style="width:${box.w}px;height:${box.h}px;transform:scale(${W / box.w},${H / box.h});transform-origin:0 0">${html}</div></foreignObject></svg>`));
    last.set(name, { key, img });
    return img;
  }

  // 움직이지 않는 층은 여기서 한 번만 찍는다: 마스코트, 그 위의 글과 버튼
  // 입력줄에는 그림 배경이 없으므로 그림 데이터를 뺀 스타일을 쓴다 (장면마다 수백 KB를 덜 읽는다)
  const bare = sheet((small + css).replace(/url\("data:image\/[^"]*"\)/g, 'none')), rich = sheet(small + css);
  const all = { x: 0, y: 0, w, h }, kbox = rect(keys), fbox = rect(field), glasses = [];
  let art = null, front;
  try {
    for (const el of fit.querySelectorAll('.glass')) {
      const cs = getComputedStyle(el), f = cs.backdropFilter || cs.webkitBackdropFilter, b = rect(el);
      if (f && f !== 'none' && b.w) glasses.push({ ...b, r: Math.min(parseFloat(cs.borderTopLeftRadius) || 0, b.w / 2, b.h / 2), filter: f.replace(/([\d.]+)px/g, (_, v) => `${v * k}px`), pad: 30 });
    }
    if (track) {
      const m = freeze(fit); m.copy.style.visibility = 'hidden'; m.copy.querySelector('.lane-track').style.visibility = 'visible';
      m.copy.querySelector('.phone-fit').replaceChildren(); m.copy.querySelector('.phone-fit').style.height = `${kbox.h}px`;
      art = snap('art', m, all, sheet(css));
    }
    const m = freeze(fit), kf = m.copy.querySelector('.phone-fit');
    kf.replaceChildren(); kf.style.cssText += `;height:${kbox.h}px;visibility:hidden`;
    m.copy.querySelector('#field').replaceChildren();
    m.copy.querySelector('.lane-track')?.replaceChildren();
    front = snap('front', m, all, sheet(web + css));
    await Promise.all([art, front]); // 정적인 층은 먼저 다 읽어 둔다
  } catch (e) { wrap.remove(); throw e; }

  // t(ms)의 장면을 뜬다. 그림 읽기는 시작만 하고 기다리지 않는다 (그 사이 다음 장면을 이어서 뜬다)
  let prev = null, wasMoving = true;
  async function capture(t, ran, typed, i) {
    const now = moving(), idle = prev && !typed && !ran.timers && !ran.frames && !now && !wasMoving; wasMoving = now;
    if (idle) return { ...prev, t };
    const f = freeze(field); f.copy.style.background = 'none'; f.copy.style.fontSize = getComputedStyle(field).fontSize; // 바탕은 이미 찍었고, 글자 크기는 부모에게서 물려받는다
    // 키보드가 가장 무겁다. 키가 움직이는 동안에는 한 장면 걸러 새로 뜨고(키를 누른 순간과 멈춘 순간은 항상 새로), 사이는 앞 장면을 쓴다
    const fresh = !prev || typed || ran.timers > 0 || !now || i % 2 === 0;
    const [board, text] = await Promise.all([fresh ? snap('keys', freeze(keys), kbox, rich) : prev.board, snap('field', f, fbox, bare)]);
    return (prev = { t, board, text });
  }
  // 떠 둔 장면을 g에 그린다. 순서대로 불러야 한다
  async function paint(g, { t, board, text }) {
    [board, text] = await Promise.all([board, text]);
    const put = (img, b) => g.drawImage(img, b.x, b.y, b.w, b.h);
    g.setTransform(VW / w, 0, 0, VH / h, 0, 0);
    KKScene.draw(g, look, 6 + t / 1000, w, h, mid.x + mid.w / 2, mid.y + mid.h / 2);
    if (art) put(await art, all);
    for (const b of glasses) { // 유리 버튼 뒤의 흐림(backdrop-filter)
      const x = Math.max(0, b.x - b.pad), y = Math.max(0, b.y - b.pad), ww = Math.min(w, b.x + b.w + b.pad) - x, hh = Math.min(h, b.y + b.h + b.pad) - y;
      g.save(); g.beginPath(); g.roundRect(b.x, b.y, b.w, b.h, b.r); g.clip(); g.filter = b.filter;
      g.drawImage(g.canvas, x * VW / w, y * VH / h, ww * VW / w, hh * VH / h, x, y, ww, hh); g.restore();
    }
    put(await front, all); put(text, fbox); put(board, kbox);
  }
  return { kb, time, seek, capture, paint, width: VW, height: VH, remove: () => wrap.remove() };
}

/* ---------- MP4로 묶기: 앞에 목차(moov)를 두어 다 받기 전에도 재생된다 ---------- */
const join = (list) => { const out = new Uint8Array(list.reduce((n, x) => n + x.length, 0)); let at = 0; for (const x of list) { out.set(x, at); at += x.length; } return out; };
const u8 = (...n) => Uint8Array.from(n), u16 = (...n) => u8(...n.flatMap((v) => [v >> 8 & 255, v & 255])), u32 = (...n) => u8(...n.flatMap((v) => [v >>> 24, v >>> 16 & 255, v >>> 8 & 255, v & 255]));
const chars = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0));
const box = (type, ...body) => { const b = join(body); return join([u32(b.length + 8), chars(type), b]); };
const full = (type, flags, ...body) => box(type, u32(flags), ...body);
const MATRIX = u32(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000);
// track: { video, scale(1초의 눈금), dur(샘플 하나의 길이), samples: [{ data, key }], config }
function mp4(tracks) {
  const head = box('ftyp', chars('isom'), u32(512), chars('isomiso2avc1mp41'));
  // 영상과 소리를 1초씩 번갈아 놓는다
  const order = [];
  tracks.forEach((k) => { k.chunks = []; });
  const seconds = Math.max(...tracks.map((k) => Math.ceil(k.samples.length * k.dur / k.scale)));
  for (let s = 0; s < seconds; s++) for (const k of tracks) {
    const part = k.samples.filter((_, i) => Math.floor(i * k.dur / k.scale) === s);
    if (part.length) { const c = { n: part.length, data: join(part.map((x) => x.data)) }; k.chunks.push(c); order.push(c); }
  }
  const length = (k) => Math.round(k.samples.length * k.dur * 1000 / k.scale);
  const descriptor = (tag, ...body) => { const b = join(body); return join([u8(tag, 0x80, 0x80, 0x80, b.length), b]); };
  const entry = (k) => k.video
    ? box('avc1', new Uint8Array(6), u16(1), new Uint8Array(16), u16(k.width, k.height), u32(0x480000, 0x480000, 0), u16(1), new Uint8Array(32), u16(24, 0xffff), box('avcC', k.config))
    : box('mp4a', new Uint8Array(6), u16(1), new Uint8Array(8), u16(1, 16, 0, 0), u32(k.scale * 65536),
      full('esds', 0, descriptor(3, u16(0), u8(0), descriptor(4, u8(0x40, 0x15, 0, 0, 0), u32(128000, 128000), descriptor(5, k.config)), descriptor(6, u8(2)))));
  const trak = (k, i) => {
    const keys = k.samples.flatMap((x, n) => (x.key ? [n + 1] : []));
    const runs = k.chunks.flatMap((c, n) => (n && k.chunks[n - 1].n === c.n ? [] : [[n + 1, c.n, 1]]));
    return box('trak',
      full('tkhd', 3, u32(0, 0, i + 1, 0, length(k), 0, 0), u16(0, 0, k.video ? 0 : 0x100, 0), MATRIX, u32(k.video ? k.width * 65536 : 0, k.video ? k.height * 65536 : 0)),
      box('mdia', full('mdhd', 0, u32(0, 0, k.scale, k.samples.length * k.dur), u16(0x55c4, 0)),
        full('hdlr', 0, u32(0), chars(k.video ? 'vide' : 'soun'), u32(0, 0, 0), u8(0)),
        box('minf', k.video ? full('vmhd', 1, u32(0, 0)) : full('smhd', 0, u32(0)), box('dinf', full('dref', 0, u32(1), full('url ', 1))),
          box('stbl', full('stsd', 0, u32(1), entry(k)), full('stts', 0, u32(1, k.samples.length, k.dur)),
            ...(k.video ? [full('stss', 0, u32(keys.length, ...keys))] : []),
            full('stsc', 0, u32(runs.length, ...runs.flat())), full('stsz', 0, u32(0, k.samples.length), ...k.samples.map((x) => u32(x.data.length))),
            full('stco', 0, u32(k.chunks.length, ...k.chunks.map((c) => c.at || 0)))))));
  };
  const moov = () => box('moov', full('mvhd', 0, u32(0, 0, 1000, Math.max(...tracks.map(length)), 0x10000), u16(0x100, 0), u32(0, 0), MATRIX, new Uint8Array(24), u32(tracks.length + 1)), ...tracks.map(trak));
  let at = head.length + moov().length + 8; // 자리만 채운 목차로 길이를 먼저 잰다
  for (const c of order) { c.at = at; at += c.data.length; }
  return new Blob([head, moov(), box('mdat', ...order.map((c) => c.data))], { type: 'video/mp4' });
}

/* ---------- 압축 ---------- */
const VIDEO = { framerate: FPS, bitrate: 6e6, avc: { format: 'avc' } };
const AUDIO = { codec: 'mp4a.40.2', sampleRate: RATE, numberOfChannels: 1, bitrate: 128000 };
async function videoConfig(width = 720, height = 1280) {
  if (!window.VideoEncoder) return null;
  for (const codec of ['avc1.640028', 'avc1.4d0028', 'avc1.420028']) {
    try { if ((await VideoEncoder.isConfigSupported({ ...VIDEO, width, height, codec })).supported) return { ...VIDEO, width, height, codec }; } catch (e) { /* 다음 형식 */ }
  }
  return null;
}
function encoder(Type, config) {
  const samples = []; let extra = null, failed = null;
  const enc = new Type({
    output(chunk, meta) {
      const data = new Uint8Array(chunk.byteLength); chunk.copyTo(data);
      samples.push({ data, key: chunk.type === 'key' });
      const d = meta?.decoderConfig?.description;
      if (d && !extra) extra = new Uint8Array(ArrayBuffer.isView(d) ? d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) : d.slice(0));
    },
    error(e) { failed = e; },
  });
  enc.configure(config);
  return {
    async put(data, opts) {
      if (failed) throw failed;
      enc.encode(data, opts); data.close();
      while (enc.encodeQueueSize > 6 && !failed) await new Promise((ok) => enc.addEventListener('dequeue', ok, { once: true }));
    },
    async end() { await enc.flush(); if (failed) throw failed; enc.close(); return { samples, config: extra }; },
    stop() { if (enc.state !== 'closed') enc.close(); },
  };
}
async function audioTrack(theme, events, ms) {
  if (!window.AudioEncoder || !(await AudioEncoder.isConfigSupported(AUDIO).catch(() => ({}))).supported) return null;
  const pcm = (await KKSound.render(theme, events, ms / 1000, RATE)).getChannelData(0);
  const enc = encoder(AudioEncoder, AUDIO);
  try {
    for (let i = 0; i < pcm.length; i += 4096) {
      const data = pcm.slice(i, i + 4096);
      await enc.put(new AudioData({ format: 'f32-planar', sampleRate: RATE, numberOfFrames: data.length, numberOfChannels: 1, timestamp: Math.round(i / RATE * 1e6), data }));
    }
    const { samples, config } = await enc.end();
    return config && samples.length ? { scale: RATE, dur: 1024, samples, config } : null;
  } catch (e) { enc.stop(); throw e; }
}

/* ---------- 만들기 ---------- */
async function make(o) {
  const { theme, onProgress = () => {}, signal } = o;
  if (!await videoConfig()) throw new Error('이 브라우저에서는 영상을 만들 수 없어요. 최신 Chrome이나 Safari에서 열어 주세요.');
  // 언제 무엇을 치는지. 자모 사이는 사람이 치듯 조금씩 다르게
  const events = []; let at = 400;
  strokes(TEXT).forEach((s, i) => { events.push({ ...s, at }); at += s.ch === ' ' ? 230 : 115 + (i * 37) % 45; });
  const sent = at + 320, total = Math.ceil((sent + 1500) / FRAME);
  events.push({ ch: 'Enter', code: '', lang: '', at: sent });

  const board = await stage(o), { width, height } = board, sounds = [];
  let film = null, second = null;
  try {
    signal?.throwIfAborted();
    const cv = Object.assign(document.createElement('canvas'), { width, height }), g = cv.getContext('2d', { alpha: false });
    film = encoder(VideoEncoder, await videoConfig(width, height));
    const plate = o.frame && Object.assign(document.createElement('canvas'), { width: o.frame.width, height: o.frame.height }), pg = plate?.getContext('2d', { alpha: false });
    if (plate) {
      second = encoder(VideoEncoder, await videoConfig(plate.width, plate.height));
      pg.fillStyle = o.frame.color; pg.fillRect(0, 0, plate.width, plate.height);
      const z = Math.min(plate.width / width, plate.height / height), w = width * z, h = height * z;
      pg.translate((plate.width - w) / 2, (plate.height - h) / 2); pg.scale(z, z); pg.imageSmoothingQuality = 'high';
    }
    let next = 0, drawn = 0, tail = Promise.resolve(), AHEAD = 8; // 장면을 8개까지 앞서 떠 두고, 그림 읽기·그리기·압축은 그동안 따로 진행된다
    const jobs = [];
    function flush(scene) {
      const i = drawn++;
      tail = tail.then(async () => {
        await board.paint(g, scene);
        const when = { timestamp: Math.round(i * 1e6 / FPS), duration: Math.round(1e6 / FPS) }, key = { keyFrame: i % FPS === 0 };
        await film.put(new VideoFrame(cv, when), key);
        if (second) { pg.drawImage(cv, 0, 0); await second.put(new VideoFrame(plate, when), key); }
        onProgress((i + 1) / total);
      });
      tail.catch(() => {}); // 오류는 아래 await에서 받는다
      jobs.push(tail);
    }
    for (let i = 0; i < total; i++) {
      const t = i * FRAME;
      const ran = board.time.go(t); let typed = false;
      for (; next < events.length && events[next].at <= t; next++) {
        const e = events[next];
        const k = e.ch === 'Enter' ? 'return' : e.ch === ' ' ? 'space' : e.ch.toLowerCase();
        sounds.push({ at: t / 1000, kind: KKSound.kindOf(k), key: k });
        typed = true;
        board.time.run(() => { if (e.lang && board.kb.lang !== e.lang) board.kb.setLang(e.lang); board.kb.typeChar(e.ch, e.code); });
      }
      board.seek(t);
      flush(await board.capture(t, ran, typed, i));
      if (i >= AHEAD) await jobs[i - AHEAD]; // 너무 앞서가면 따라올 때까지 기다린다
      signal?.throwIfAborted();
    }
    await tail;
    const track = { video: true, scale: FPS * 1000, dur: 1000 }, video = { ...track, width, height, ...await film.end() };
    const video2 = second && { ...track, width: plate.width, height: plate.height, ...await second.end() };
    const sound = await audioTrack(theme, sounds, total * FRAME).catch((e) => { console.warn('[film] 소리', e); return null; });
    signal?.throwIfAborted();
    const pack = (v) => mp4(sound ? [v, sound] : [v]);
    return { blob: pack(video), framed: video2 && pack(video2), sound: !!sound, width, height };
  } finally { film?.stop(); second?.stop(); board.remove(); }
}

window.KKFilm = { make, supported: async () => !!(await videoConfig()) };
})();
