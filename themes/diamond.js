/* 다이아 · "Brilliant Cut" — 칠흑 위에서 번쩍이는 무색 다이아몬드
   컨셉: 색 없이 빛만으로 반짝인다. 검정·흰색·은색만 쓰고, 광채는 깎인 면의 강한 명암에서 나온다
   재질: 모서리를 깎은 무색 다이아 → 글자 키, 스모키 다이아 → 기능키, 크게 깎은 검은 크리스털 → 판
   포인트: 빛. 리턴 키는 면이 가장 많고 스스로 빛나는 가장 눈부신 돌
   효과: 돌을 돌릴 때처럼 깎인 면의 명암이 뒤바뀌며 번쩍이고, 모서리에서 별빛이 터진다 */
(function () {
const uri = (w, h, body) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}' preserveAspectRatio='none'>${body}</svg>`)}")`;
const random = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const f1 = (n) => Math.round(n * 100) / 100;
const STAR = 'M0-20C.7-3 3-.7 20 0 3 .7.7 3 0 20-.7 3-3 .7-20 0-3-.7-.7-3 0-20Z';

// 면의 밝기 단계. 새하얀 면 사이로 은색과 짙은 회색 면이 드문드문 끼어든다
const STONES = {
  clear: { tones: [255, 255, 248, 234, 214, 184, 138, 72], table: ['#ffffff', '#e9ebef'], line: 1, gloss: 0.9 },
  smoky: { tones: [176, 120, 92, 70, 50, 34, 24, 16], table: ['#3b3d43', '#24262b'], line: 0.4, gloss: 0.08 },
  blaze: { tones: [255, 255, 255, 250, 238, 212, 160, 84], table: ['#ffffff', '#f4f5f8'], line: 1, gloss: 1 },
};
// 다이아 한 알. 바깥 팔각형과 테이블(글자가 놓이는 매끈한 윗면) 사이를 두 겹의 삼각형 면으로 깎는다.
// 키 너비마다 따로 그려서 모서리 각도가 늘어나지 않는다. rim이면 테이블 없이 깎인 면만 그린다(번쩍임용).
function cut(w, h, kind, seed, { rim = false, facet = 11 } = {}) {
  const S = STONES[kind], rnd = random(seed);
  rnd(); rnd();
  const oct = (i, c) => [[i + c, i], [w - i - c, i], [w - i, i + c], [w - i, h - i - c], [w - i - c, h - i], [i + c, h - i], [i, h - i - c], [i, i + c]];
  const d = (pts) => 'M' + pts.map((p) => p.map(f1).join(' ')).join('L') + 'Z';
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const out = oct(0.4, 7), inn = oct(6.4, 4.5);
  let body = '', last = -1;
  for (let i = 0; i < 8; i++) {
    const a = out[i], b = out[(i + 1) % 8], p = inn[i], q = inn[(i + 1) % 8];
    const parts = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / facet));
    const lit = i === 7 || i < 2 ? 0 : i === 3 || i === 4 || i === 5 ? 2.4 : 1.2;   // 빛은 왼쪽 위에서 온다
    const cuts = Array.from({ length: parts + 1 }, (_, k) => (k % parts ? (k + (rnd() - 0.5) * 0.7) / parts : k / parts));   // 면 너비를 고르지 않게
    for (let k = 0; k < parts; k++) {
      const o0 = mix(a, b, cuts[k]), o1 = mix(a, b, cuts[k + 1]), i0 = mix(p, q, cuts[k]), i1 = mix(p, q, cuts[k + 1]);
      const m = mix(mix(o0, o1, 0.5), mix(i0, i1, 0.5), 0.35 + rnd() * 0.4);
      for (const tri of [[o0, o1, m], [o1, i1, m], [i1, i0, m], [i0, o0, m]]) {
        let n = Math.min(7, Math.floor(rnd() * 5.6 + lit));
        if (Math.abs(n - last) < 2) n = (n + 3) % 8;   // 붙어 있는 면끼리는 밝기가 확 달라지게
        last = n;
        const v = S.tones[n];
        body += `<path d='${d(tri)}' fill='rgb(${v},${v},${Math.min(255, v + 4)})'/>`;
      }
    }
  }
  const edge = `<path d='${d(inn)}' fill='none' stroke='#fff' stroke-opacity='${S.line}' stroke-width='.9'/><path d='${d(out)}' fill='none' stroke='#fff' stroke-opacity='${S.line}' stroke-width='.8'/>`;
  if (rim) return uri(w, h, body + edge);
  // 테이블에 비친 창문 빛: 비스듬한 반사 두 줄
  const x = w * 0.5, band = (l, r) => `<path d='${d([[x + l + 8, 6.4], [x + r + 8, 6.4], [x + r - 8, h - 6.4], [x + l - 8, h - 6.4]])}' fill='#fff' fill-opacity='${S.gloss}'/>`;
  return uri(w, h, `<defs><linearGradient id='t' x2='.4' y2='1'><stop stop-color='${S.table[0]}'/><stop offset='1' stop-color='${S.table[1]}'/></linearGradient></defs>`
    + `${body}<path d='${d(inn)}' fill='url(#t)'/>${band(-4, 3)}${band(5, 6.5)}${edge}`);
}
// 돌은 키의 배경으로만 놓는다. 색 견본과 앱은 JSON의 fill을 쓴다.
const face = (sel, img, more = 'box-shadow: none;') => `:theme .kk-key${sel} { background: ${img} center / 100% 100% no-repeat; ${more} }`;
const stones = [
  face('.letter', cut(33.3, 42, 'clear', 11)),
  face('.letter:nth-child(3n+2)', cut(33.3, 42, 'clear', 29)),
  face('.letter:nth-child(3n)', cut(33.3, 42, 'clear', 53)),
  face('.letter.w-sym', cut(48, 42, 'clear', 17)),
  face('.space', cut(185, 42, 'clear', 71)),
  face('.mod.w-wide', cut(42, 42, 'smoky', 5)),
  face('.mod.w-action', cut(92, 42, 'smoky', 23)),
  face('.mod.is-on', cut(42, 42, 'clear', 37)),
  face('.ret', cut(92, 42, 'blaze', 41, { facet: 8 }), 'box-shadow: 0 0 14px rgba(255, 255, 255, .55);'),
].join('\n');
// 번쩍임: 같은 모양에 명암만 다른 깎인 면. 키 위에 잠깐 겹치면 돌이 돌아간 것처럼 보인다
const TURN = [[33.3, 101], [42, 103], [48, 107], [92, 109], [185, 113]].map(([w, seed]) => ({ w, img: cut(w, 42, 'blaze', seed, { rim: true }) }));
const turned = (w) => TURN.reduce((a, b) => (Math.abs(b.w - w) < Math.abs(a.w - w) ? b : a)).img;

// 판: 크게 깎은 검은 크리스털. 격자점이 타일 끝에서 되돌아와 이음매가 없다
const onyx = (() => {
  const rnd = random(23), C = 4, W = 264, step = W / C;
  const jit = Array.from({ length: C * C }, () => [(rnd() - 0.5) * 40, (rnd() - 0.5) * 40]);
  const at = (x, y) => { const j = jit[(y % C) * C + (x % C)]; return [f1(x * step + j[0]), f1(y * step + j[1])]; };
  const tones = [5, 9, 13, 18, 24, 33];
  let tris = '';
  const tri = (...p) => { const v = tones[Math.floor(rnd() * 6)]; tris += `<path d='M${p.join('L')}Z' fill='rgb(${v},${v},${v + 2})' stroke='#fff' stroke-opacity='.09' stroke-width='.7'/>`; };
  for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) {
    const [a, b, c, d] = [at(x, y), at(x + 1, y), at(x + 1, y + 1), at(x, y + 1)];
    if (rnd() < 0.5) { tri(a, b, c); tri(a, c, d); } else { tri(a, b, d); tri(b, c, d); }
  }
  // 타일 밖으로 삐져나간 면은 반대쪽에서 다시 그린다
  const copies = [-W, 0, W].flatMap((x) => [-W, 0, W].map((y) => `<use href='#o' x='${x}' y='${y}'/>`)).join('');
  return uri(W, W, `<defs><g id='o'>${tris}</g></defs>${copies}`);
})();

KKThemes.register({
  id: 'diamond',
  released: '2026-12-24',
  style: { '--kk-board-image': onyx },
  extraCss: stones,
  svg: {
    // 네 갈래 별빛과, 사이에 짧은 갈래가 더 있는 큰 별빛
    star: `<svg viewBox="-20 -20 40 40"><path fill="currentColor" d="${STAR}"/></svg>`,
    flare: `<svg viewBox="-20 -20 40 40"><path fill="currentColor" d="${STAR}"/><path fill="currentColor" transform="rotate(45) scale(.5)" d="${STAR}"/><circle r="2.6" fill="currentColor"/></svg>`,
  },

  fx: ({ spawn, nudgeKey, keys, rectOf, R, pal, svg, n: { tap, word, send } }) => {
    // 지연 시간 동안 첫 장면이 미리 보이지 않게 투명하게 시작한다
    const late = (frames) => [{ ...frames[0], opacity: 0 }, { ...frames[0], offset: 0.001 }, ...frames.slice(1)];
    // 흰 키 위에서도 보이도록 별빛 둘레에 옅은 그늘을 둔다
    const shine = `color:${pal.white};filter:drop-shadow(0 0 1px ${pal.shade}) drop-shadow(0 0 5px ${pal.glow})`;
    const star = (x, y, size, dur, delay = 0, html = svg.star) =>
      spawn(x, y, { cls: 'ico', html, w: size, h: size, style: shine },
        late([{ transform: 'rotate(-30deg) scale(0)', opacity: 1 }, { transform: 'rotate(0deg) scale(1)', opacity: 1, offset: 0.4 }, { transform: 'rotate(20deg) scale(0)', opacity: 1 }]), { duration: dur, delay, easing: 'ease-out' });
    // 깎인 면의 명암이 두 번 뒤바뀐다
    const twinkle = (r, dur, delay = 0) =>
      spawn(r.cx, r.cy, { cls: 'ico', w: r.w, h: r.h, style: `background:${turned(r.w)} center / 100% 100% no-repeat` },
        [{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 0.1, offset: 0.45 }, { opacity: 1, offset: 0.65 }, { opacity: 0 }], { duration: dur, delay, easing: 'linear' });

    return {
      // 작은 효과: 면이 번쩍이고 모서리에서 별빛이 터진다
      tap2(r) {
        twinkle(r, tap.turnDur);
        star(r.x + r.w - tap.corner, r.y + tap.corner, tap.star, tap.starDur, 0, svg.flare);
      },
      // 탭: 번쩍임에 더해 잔별이 돌 둘레로 튄다
      tap3(r, prev, node) {
        nudgeKey(node);
        if (node && node.dataset.k === 'return') return;   // 리턴은 send가 맡는다
        this.tap2(r);
        const turn = R(0, Math.PI * 2);
        for (let i = 0; i < tap.sparks; i++) {
          const a = turn + (i / tap.sparks) * Math.PI * 2, x = Math.cos(a) * (r.w / 2 + tap.reach), y = Math.sin(a) * (r.h / 2 + tap.reach);
          spawn(r.cx, r.cy, { cls: 'ico', html: svg.star, w: tap.spark, h: tap.spark, style: shine },
            [{ transform: `translate(${x * 0.6}px,${y * 0.6}px) scale(.2)`, opacity: 1 }, { transform: `translate(${x * 0.9}px,${y * 0.9}px) scale(1)`, opacity: 1, offset: 0.45 }, { transform: `translate(${x}px,${y}px) scale(0)`, opacity: 1 }], { duration: tap.sparkDur });
        }
      },
      // 단어: 긴 돌의 윗변을 따라 별빛이 차례로 켜진다
      word(r) {
        for (let i = 0; i < word.stars; i++) {
          const t = i / (word.stars - 1), mid = 1 - Math.abs(t - 0.5) * 2;
          star(r.x + word.inset + (r.w - word.inset * 2) * t, r.y + (i % 2 ? word.low : 0), word.star + mid * word.grow, word.starDur, t * word.sweep, i % 2 ? svg.star : svg.flare);
        }
      },
      // 보내기: 리턴에서 눈부신 섬광이 터지고, 그 빛이 퍼져 나가며 모든 돌이 차례로 번쩍인다
      send(b) {
        const x = b.w - 49, y = b.keysBottom - 21, far = Math.hypot(x, y - b.keysTop);
        spawn(x, y, { cls: 'dot', w: send.halo, h: send.halo, style: `background:radial-gradient(circle,${pal.white},${pal.glow} 30%,transparent 70%)` },
          [{ transform: 'scale(.1)', opacity: 1 }, { transform: 'scale(1)', opacity: 0.9, offset: 0.35 }, { transform: 'scale(1.25)', opacity: 0 }], { duration: send.haloDur });
        star(x, y, send.flare, send.flareDur, 0, svg.flare);
        let i = 0;
        for (const key of keys()) {
          const r = rectOf(key), delay = (Math.hypot(r.cx - x, r.cy - y) / far) * send.wave;
          twinkle(r, send.turnDur, delay);
          if (i++ % 4 === 0) star(r.x + r.w - 4, r.y + 4, send.star, send.starDur, delay + send.starDelay, svg.flare);
        }
      },
    };
  },
});
})();
