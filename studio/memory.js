/* 테마 메모리 어림 — "지금 스튜디오의 그림과 소리를 그대로 앱의 키보드 확장에 옮기면" 테마가 추가로 쓰는 몫.
   브라우저에서만 계산한다 (로컬 서버와 웹 배포가 같다). 기기에서 잰 값은 하나도 없다.

   계산: 파일을 읽어 크기를 알아낸 것 (그림은 가로 × 세로 × 4, 소리 파일은 프레임 × 채널 × 4)
   어림: 앱의 방식을 흉내 낸 모형 (효과 조각 그림, 합성 소리 버퍼)
   미측정: 알 수 없는 것. 합계에 넣지 않는다
   참고: 키보드 확장이 불러오지 않아 합계에서 빼는 것 (마스코트)

   키 종류·눌림 상태마다 그림 파일이 따로 있는 테마는 themes/<id>.json에 이렇게 적는다 (한 장짜리 모음 그림은 적지 않아도 찾는다):
     "keycapImages": [{ "src": "assets/<id>/q.webp", "key": "letter", "state": "normal" }, ...]
   같은 파일은 한 번만 센다. 파일이 없으면 미측정이다. */
(function () {
  const RATE = 44100;          // 앱 SoundEngine의 합성 주파수 (Float32 1채널)
  const VARIANTS = 4, NOTES = 10; // 앱 SoundEngine: 변형 4개, 글자 키는 음 10개
  const SPRITE_SCALE = 3;      // 앱 FXSprite가 조각 그림을 만드는 배율
  const SPRITE_CAP = 6_000_000;  // 앱 FXSprite가 확장에서 캐시를 비우는 크기
  const CANVAS_SCALE = 2;      // 앱 확장이 효과를 그리는 배율
  const ASSET = /KKThemes\.asset\(\s*['"]([\w-]+)['"]\s*,\s*['"]([\w.-]+)['"]\s*\)/g; // 테마 코드가 에셋을 부르는 방법
  const IMAGE = /assets\/[\w./-]+\.(?:png|jpe?g|webp|gif|avif)/gi;

  const name = (src) => src.split('/').pop();
  const imageSize = (src) => new Promise((ok) => {
    const img = new Image();
    img.onload = () => ok({ w: img.naturalWidth, h: img.naturalHeight });
    img.onerror = () => ok(null);
    img.src = KKThemes.resolve(src);
  });
  const text = (url) => fetch(url).then((r) => (r.ok ? r.text() : '')).catch(() => '');

  /* ---------- 그림 ---------- */
  async function images(t) {
    // 테마가 쓰는 그림: 파일(themes/<id>.js·json)과 지금 등록된 css에서 찾는다. 주석의 경로는 뺀다
    const [js, json] = await Promise.all([text(`themes/${t.id}.js`), text(`themes/${t.id}.json`)]);
    const code = js.replace(/\/\*[\s\S]*?\*\/|(^|[^:'"`])\/\/.*$/gm, '$1').replace(ASSET, '"assets/$1/$2"');
    const all = [code, json, t._css || ''].join('\n');
    const mascot = t.character?.art;
    const keycaps = Array.isArray(t.keycapImages) ? t.keycapImages : [];
    const srcs = new Set([...(all.match(IMAGE) || []), ...keycaps.map((k) => k.src)].filter((s) => KKThemes.resolve(s) !== mascot)); // 미리보기에서는 mascot이 이미 바뀐 주소다
    const inline = new Set(all.match(/data:image\/(?:png|jpe?g|webp);base64,[A-Za-z0-9+/=]+/g) || []);
    const out = [];
    for (const src of [...srcs, ...inline]) {
      const size = await imageSize(src), isKeycap = keycaps.some((k) => k.src === src);
      if (isKeycap) continue;
      const label = src.startsWith('data:') ? 'css에 담긴 그림' : name(src);
      out.push(size ? { label, basis: `${size.w}×${size.h}×4`, bytes: size.w * size.h * 4, kind: '계산' }
        : { label, basis: '파일을 열 수 없음', bytes: null, kind: '미측정' });
    }
    if (keycaps.length) {
      const files = new Map();
      for (const k of keycaps) if (!files.has(k.src)) files.set(k.src, await imageSize(k.src));
      const found = [...files.values()].filter(Boolean), lost = files.size - found.length;
      const count = (f) => new Set(keycaps.map((k) => k[f] ?? '-')).size;
      out.push({ label: '키캡 렌더 이미지', basis: `${found.length}장 · 키 종류 ${count('key')} · 상태 ${count('state')}${lost ? ` · 못 연 파일 ${lost}장` : ''}`,
        bytes: found.length ? found.reduce((s, z) => s + z.w * z.h * 4, 0) : null, kind: found.length ? '계산' : '미측정' });
      if (lost && found.length) out.push({ label: '못 연 키캡 이미지', basis: `${lost}장`, bytes: null, kind: '미측정' });
    }
    if (/(?:assets\/|KKThemes\.asset\([^`\n]*`)[^'"`\n]*\$\{[^'"`\n]*\.(?:png|jpe?g|webp)/.test(code)) out.push({ label: '이름을 실행 중에 만드는 그림', basis: '경로를 알 수 없음', bytes: null, kind: '미측정' });
    if (all.includes('data:image/svg') || t.svg && Object.keys(t.svg).length) out.push({ label: 'SVG 그림', basis: '그리는 크기를 알 수 없음', bytes: null, kind: '미측정' });
    if (/createElement\(['"]canvas|OffscreenCanvas|\bcanvas\(/.test(code)) out.push({ label: '화면 밖 캔버스 (그림 캐시)', basis: '코드가 실행 중에 만듦', bytes: null, kind: '미측정' });
    let ref = null;
    if (mascot) {
      const z = await imageSize(mascot);
      ref = z ? { label: `마스코트 ${mascot.startsWith('blob:') ? `${t.id}.png` : name(mascot)}`, basis: `${z.w}×${z.h}×4 · 합계에서 뺌`, bytes: z.w * z.h * 4, kind: '참고' }
        : { label: '마스코트', basis: '파일을 열 수 없음', bytes: null, kind: '참고' };
    }
    return { out, ref };
  }

  /* ---------- 소리 ---------- */
  async function sounds(t) {
    if (typeof t.sound !== 'function') return [];
    const files = new Set(), dur = {};
    let kind = '', failed = false;
    const voice = (o) => { dur[kind] = Math.max(dur[kind] || 0, (o.t || 0) + (o.dur || 0.08)); };
    const file = (src) => { if (src) files.add(src); };
    try {
      const set = t.sound({ tone: voice, noise: voice, load: file, sample: (o) => file(o.src), loop: (o) => o.layers.forEach((l) => file(l.src)), now: () => 0, jitter: (f) => f, noteOf: () => 440 });
      // 길이가 무작위인 소리가 있어 여러 번 불러 가장 긴 값을 쓴다
      for (const k of KKThemes.SOUND_KINDS) { kind = k; for (let i = 0; i < 12; i++) set[k]?.('a'); }
    } catch (e) { failed = true; console.warn('[memory] sound', t.id, e); }
    const out = [];
    if (failed) out.push({ label: '합성 소리 버퍼', basis: '소리 코드 실행 오류', bytes: null, kind: '미측정' });
    else {
      let bytes = 0, clips = 0;
      for (const [k, d] of Object.entries(dur)) {
        const n = VARIANTS * (k === 'letter' ? NOTES : 1);
        bytes += Math.floor((d + 0.01) * RATE) * 4 * n; clips += n;
      }
      if (clips) out.push({ label: '합성 소리 버퍼', basis: `${clips}개 · 44.1kHz Float32`, bytes, kind: '어림' });
    }
    if (files.size) {
      const Off = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      let bytes = 0, lost = 0;
      for (const src of files) {
        try {
          const r = await fetch(KKThemes.resolve(src));
          if (!r.ok) throw new Error(src);
          const b = await new Off(1, 1, RATE).decodeAudioData(await r.arrayBuffer());
          bytes += b.length * b.numberOfChannels * 4;
        } catch { lost++; }
      }
      out.push({ label: '소리 파일 (디코딩)', basis: `${files.size - lost}개 · 프레임×채널×4${lost ? ` · 못 읽은 파일 ${lost}개` : ''}`, bytes: lost === files.size ? null : bytes, kind: lost === files.size ? '미측정' : '계산' });
      if (lost && lost < files.size) out.push({ label: '못 읽은 소리 파일', basis: `${lost}개`, bytes: null, kind: '미측정' });
    }
    out.push({ label: '시스템 효과음 (확장)', basis: '시스템이 쓰는 몫', bytes: null, kind: '미측정' });
    return out;
  }

  /* ---------- 파일에서 알 수 있는 것: 테마마다 한 번 계산하고, 성형으로 바뀌면 다시 한다 ---------- */
  const cache = new Map();
  function analyze(t, done) {
    const was = cache.get(t.id);
    if (was && was.sound === t.sound && was.css === t._css) return was;
    const entry = { sound: t.sound, css: t._css, data: null };
    cache.set(t.id, entry);
    entry.ready = Promise.all([images(t), sounds(t)])
      .then(([i, s]) => { entry.data = { images: i.out, ref: i.ref, sounds: s }; })
      .catch((e) => { console.warn('[memory]', t.id, e); entry.data = { images: [{ label: '계산 오류', basis: e.message, bytes: null, kind: '미측정' }], ref: null, sounds: [] }; })
      .then(() => done?.());
    return entry;
  }

  /* ---------- 효과: 검사하거나 치는 동안 화면에 뜬 조각에서 모은다 ---------- */
  function watch(kk, r) {
    let canvas = 0;
    for (const n of kk.querySelectorAll('.kk-fx > i')) {
      const own = n.querySelectorAll('canvas');
      if (own.length) {
        const d = window.devicePixelRatio || 1;
        for (const c of own) canvas += c.width * c.height * 4 * (CANVAS_SCALE / d) ** 2;
        continue;
      }
      const w = n.offsetWidth, h = n.offsetHeight;
      if (w && h) r.sprites.set(`${n.className}|${w}|${h}|${n.style.getPropertyValue('--c')}`, w * h * SPRITE_SCALE ** 2 * 4);
    }
    r.canvas = Math.max(r.canvas, Math.round(canvas));
  }
  function effects(r) {
    if (!r.tested) return [{ label: '효과', basis: '자동 검사를 하면 나옴', bytes: null, kind: '미측정' }];
    const sum = [...r.sprites.values()].reduce((s, x) => s + x, 0);
    const out = [{ label: '효과 조각 그림', basis: `동시 최대 ${r.peak}개 · 모양 ${r.sprites.size}종 · ${SPRITE_SCALE}배${sum > SPRITE_CAP ? ' · 앱 캐시 상한에서 자름' : ''}`, bytes: Math.min(sum, SPRITE_CAP), kind: '어림' }];
    if (r.canvas) out.push({ label: '효과 캔버스', basis: `동시 최대 · ${CANVAS_SCALE}배 환산`, bytes: r.canvas, kind: '어림' });
    out.push({ label: '애니메이션 프레임 이미지', basis: '쓰는 형식 없음', bytes: 0, kind: '계산' });
    return out;
  }

  // r: 검사 측정값 { tested, peak, sprites, canvas }. st: 'ok' | 'warn' | 'bad' | 'none'
  function evaluate(t, r, done) {
    const { limitBytes, warnRatio } = KKThemes.RULES.memory;
    const { data } = analyze(t, done);
    if (!data) return { rows: [], total: null, st: 'none' };
    const rows = [...data.images, ...effects(r), ...data.sounds];
    const total = rows.reduce((s, x) => s + (x.bytes || 0), 0);
    // 일부만 알아도 이미 넘었으면 알린다. 검사 전에는 '통과'라고 하지 않는다
    const st = total > limitBytes ? 'bad' : total >= limitBytes * warnRatio ? 'warn' : r.tested ? 'ok' : 'none';
    return { rows: data.ref ? [...rows, data.ref] : rows, total, st, missing: rows.filter((x) => x.kind === '미측정').length };
  }

  window.KKMemory = { analyze, evaluate, watch };
})();
