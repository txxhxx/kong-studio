/* 골드 · "Fine Gold" — 검은 옻칠 위에 놓인 거울광 24K 순금
   컨셉: 노란색이 아니라 금속. 흰 하이라이트와 짙은 호박색이 맞닿는 강한 명암으로 순금 광택을 낸다
   재질: 모서리를 깎은 유광 골드바 → 글자 키·스페이스, 금테를 두른 검은 옻칠 → 기능키, 금박이 흩어진 옻칠 → 판
   포인트: 빛. 모든 키가 같은 조명을 비춰서 판 전체가 금 한 장처럼 이어져 보이고, 가끔 빛줄기가 훑고 지나간다
   효과: 키 위로 빛이 미끄러지고 금박이 튄다. 리턴은 섬광이 터지며 금빛이 판 전체로 번진다 */
(function () {
const uri = (w, h, body) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}' preserveAspectRatio='none'>${body}</svg>`)}")`;
const random = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const f1 = (n) => Math.round(n * 10) / 10;
const STAR = 'M0-20C.7-3 3-.7 20 0 3 .7.7 3 0 20-.7 3-3 .7-20 0-3-.7-.7-3 0-20Z';
const RAY = 'M0-20L.55-.55 20 0 .55.55 0 20-.55.55-20 0-.55-.55Z';   // 섬광용 가는 빛살
// 별 둘레의 빛 번짐. CSS 필터는 연타할 때 느려져서 그림 안에 그려 둔다
const GLOW = '<radialGradient id="goldbar-glow"><stop stop-color="#ffe07a" stop-opacity=".9"/><stop offset="1" stop-color="#ffb400" stop-opacity="0"/></radialGradient><circle r="13" fill="url(#goldbar-glow)"/>';
const stops = (list) => list.map(([at, c]) => `<stop offset='${at}' stop-color='${c}'/>`).join('');

// 금에 비친 조명. 판 전체에 걸친 그라데이션 하나를 키마다 자기 자리만큼 잘라 쓴다
const ROOM = [[0, '#ffcc2a'], [0.07, '#fff3b4'], [0.1, '#fffdf0'], [0.13, '#ffd850'], [0.22, '#edab08'], [0.3, '#ffc935'], [0.38, '#ffe88a'], [0.42, '#f2b414'],
  [0.5, '#ffcb38'], [0.56, '#fffbe2'], [0.6, '#fff0a6'], [0.64, '#f6bc1e'], [0.74, '#e0a006'], [0.8, '#ffd040'], [0.87, '#fff6c6'], [0.9, '#ffce3c'], [1, '#ecb010']];
// 골드바 하나: 네 옆면(위는 밝고 아래는 짙다)과 거울 같은 윗면
function bar(w, h, x, y, bright = 0) {
  const i = 3, b = 5;   // 옆면 너비, 아래 옆면은 더 두껍게
  const side = (pts, c) => `<path d='M${pts}Z' fill='${c}'/>`;
  return uri(w, h, `<defs><clipPath id='c'><rect width='${w}' height='${h}' rx='6'/></clipPath>`
    + `<linearGradient id='g' gradientUnits='userSpaceOnUse' x1='${f1(-x)}' y1='${f1(-y)}' x2='${f1(380 - x)}' y2='${f1(170 - y)}'>${stops(ROOM)}</linearGradient>`
    + `<linearGradient id='v' x2='0' y2='1'><stop stop-color='#fff' stop-opacity='.55'/><stop offset='.3' stop-color='#fff' stop-opacity='0'/><stop offset='.62' stop-color='#a87200' stop-opacity='.3'/><stop offset='1' stop-color='#ffe27a' stop-opacity='.35'/></linearGradient>`
    + `<linearGradient id='t' x2='1' y2='0'>${stops([[0, '#ffe88f'], [0.3, '#fffef2'], [0.65, '#ffe06a'], [1, '#fff6c8']])}</linearGradient>`
    + `<linearGradient id='u' x2='1' y2='0'>${stops([[0, '#a45c04'], [0.35, '#6b3500'], [0.7, '#c47a0c'], [1, '#5a2b00']])}</linearGradient></defs>`
    + `<g clip-path='url(#c)'><rect width='${w}' height='${h}' fill='#e0a006'/>${side(`0 0H${w}L${w - i} ${i}H${i}`, 'url(#t)')}${side(`0 0L${i} ${i}V${h - b}L0 ${h}`, '#ffd24a')}${side(`${w} 0V${h}L${w - i} ${h - b}V${i}`, '#a87406')}${side(`0 ${h}L${i} ${h - b}H${w - i}L${w} ${h}`, 'url(#u)')}`
    + `<rect x='${i}' y='${i}' width='${f1(w - 2 * i)}' height='${h - i - b}' rx='2.5' fill='url(#g)'/><rect x='${i}' y='${i}' width='${f1(w - 2 * i)}' height='${h - i - b}' rx='2.5' fill='url(#v)'/>`
    + (bright ? `<rect x='${i}' y='${i}' width='${f1(w - 2 * i)}' height='${h - i - b}' rx='2.5' fill='#fff3b0' fill-opacity='${bright}'/>` : '')
    + `<rect x='${i + 0.3}' y='${i + 0.3}' width='${f1(w - 2 * i - 0.6)}' height='${h - i - b - 0.6}' rx='2.3' fill='none' stroke='#fffbe0' stroke-opacity='.75' stroke-width='.6'/></g>`);
}
// 기능키: 금테를 두른 검은 옻칠
const onyx = (w, h) => uri(w, h, `<defs><linearGradient id='r' x2='1' y2='1'>${stops([[0, '#fff3b4'], [0.25, '#edab08'], [0.5, '#ffe07a'], [0.75, '#a86206'], [1, '#ffd24a']])}</linearGradient>`
  + `<linearGradient id='k' x2='0' y2='1'>${stops([[0, '#4a3210'], [0.45, '#241505'], [0.46, '#180d02'], [1, '#2a1906']])}</linearGradient></defs>`
  + `<rect width='${w}' height='${h}' rx='6' fill='#6b3f04'/><rect x='.9' y='.9' width='${w - 1.8}' height='${h - 3.3}' rx='5.2' fill='url(#k)' stroke='url(#r)' stroke-width='1.8'/>`);

const LIFT = 'box-shadow: 0 2px 5px rgba(0, 0, 0, .8), 0 0 9px rgba(255, 176, 32, .22);';
const face = (sel, img, more = LIFT) => `:theme ${sel} { background: ${img} center / 100% 100% no-repeat; ${more} }`;
const faces = [];
// 글자 키는 놓인 자리(x, y)에 맞는 조명을 비춘다: [첫 키의 x, y]
[[3, 0], [22.6, 54], [61.2, 108]].forEach(([x0, y], row) => {
  for (let i = 0; i < 10; i++) faces.push(face(`.kk-row:nth-child(${row + 1}) .letter:nth-child(${i + 1})`, bar(33.3, 42, x0 + i * 39.3, y)));
});
faces.push(
  face('.space', bar(191, 42, 101, 162)),
  face('.mod.w-wide', onyx(42, 42)),
  face('.mod.w-action', onyx(92, 42)),
  face('.mod.is-on', bar(42, 42, 3, 108)),
  face('.ret', bar(92, 42, 150, 60, 0.25), 'box-shadow: 0 2px 5px rgba(0, 0, 0, .8), 0 0 16px rgba(255, 190, 50, .6);'),
);

// 판: 검은 옻칠에 흩어진 금박
const lacquer = (() => {
  const rnd = random(77), W = 330, tones = ['#ffd24a', '#c98412', '#fff0a8', '#8a5406'];
  let out = '';
  for (let n = 0; n < 84; n++) {
    const big = n % 12 === 0, s = big ? 1.6 + rnd() * 1.1 : 0.4 + rnd() * 0.9, x = 5 + rnd() * (W - 10), y = 5 + rnd() * (W - 10);
    const pts = Array.from({ length: 5 }, (_, k) => { const a = (k / 5) * Math.PI * 2 + rnd(), r = s * (0.5 + rnd() * 0.7); return `${f1(x + Math.cos(a) * r)} ${f1(y + Math.sin(a) * r)}`; });
    out += `<path d='M${pts.join('L')}Z' fill='${tones[big ? 1 : Math.floor(rnd() * 4)]}' fill-opacity='${f1(0.35 + rnd() * 0.45)}'/>`;
  }
  return uri(W, W, out);
})();

// 판을 훑는 금빛 줄기. 위아래 끝은 흐려진다
const ray = uri(130, 212, `<linearGradient id='h'>${[[0, '#ffc21f', 0], [0.38, '#ffcf4a', 0.16], [0.5, '#fff0b0', 0.42], [0.62, '#ffcf4a', 0.16], [1, '#ffc21f', 0]].map(([at, c, o]) => `<stop offset='${at}' stop-color='${c}' stop-opacity='${o}'/>`).join('')}</linearGradient>`
  + `<linearGradient id='f' x2='0' y2='1'><stop stop-color='#000'/><stop offset='.14' stop-color='#fff'/><stop offset='.86' stop-color='#fff'/><stop offset='1' stop-color='#000'/></linearGradient><mask id='m'><rect width='130' height='212' fill='url(#f)'/></mask>`
  + `<g mask='url(#m)'><path transform='matrix(1 0 -.35 1 74 0)' d='M0 0H56V212H0Z' fill='url(#h)'/></g>`);

KKThemes.register({
  id: 'goldbar',
  released: '2026-12-24',
  style: { '--kk-board-image': lacquer },
  extraCss: `${faces.join('\n')}
/* 금에 새긴 글자: 아래쪽 모서리에 빛이 맺힌다 */
:theme .letter, :theme .space, :theme .ret, :theme .mod.is-on { color: #2b1500; font-weight: 500; text-shadow: 0 1px 0 rgba(255, 250, 215, .85); }
:theme .kk-pop { background: linear-gradient(165deg, #fffbe2 0%, #ffd850 22%, #f2b414 42%, #ffe88a 56%, #ffcc2a 100%); }
/* 가끔 판을 훑는 빛줄기 */
:theme::after { content: ""; position: absolute; left: 0; top: 44px; bottom: 80px; width: 130px; pointer-events: none; opacity: 0; will-change: transform, opacity;
  background: ${ray} center / 100% 100% no-repeat; animation: goldbar-idle 5.5s ease-in-out infinite; }
@keyframes goldbar-idle { 0%, 60% { transform: none; opacity: 0; } 68%, 92% { opacity: 1; } 100% { transform: translateX(calc(var(--kk-w) - 130px)); opacity: 0; } }
/* 키 하나 위로 미끄러지는 빛 */
:theme .sheen { overflow: hidden; }
:theme .sheen::before { content: ""; position: absolute; inset: -10% 0; background: linear-gradient(105deg, transparent 12%, rgba(255, 236, 160, .75) 35%, #fff 46%, #fff 54%, rgba(255, 236, 160, .75) 65%, transparent 88%); animation: goldbar-sheen var(--d) var(--l) cubic-bezier(.35, 0, .3, 1) both; }
@keyframes goldbar-sheen { from { transform: translateX(-100%); } to { transform: translateX(100%); } }
@media (prefers-reduced-motion: reduce) { :theme::after { animation: none; } }`,
  svg: {
    star: `<svg viewBox="-20 -20 40 40">${GLOW}<path fill="currentColor" stroke="#8a5200" stroke-opacity=".55" stroke-width=".7" d="${STAR}"/></svg>`,
    flare: `<svg viewBox="-20 -20 40 40">${GLOW}<path fill="currentColor" transform="rotate(45) scale(.45)" d="${STAR}"/><path fill="currentColor" stroke="#8a5200" stroke-opacity=".55" stroke-width=".7" d="${STAR}"/></svg>`,
    burst: `<svg viewBox="-20 -20 40 40"><radialGradient id="goldbar-core"><stop stop-color="#fff"/><stop offset=".35" stop-color="#fff6cf" stop-opacity=".9"/><stop offset="1" stop-color="#ffcc2a" stop-opacity="0"/></radialGradient><circle r="5" fill="url(#goldbar-core)"/><g fill="currentColor"><path d="${RAY}"/><path transform="rotate(45) scale(.55)" d="${RAY}"/><path transform="rotate(22) scale(.32)" d="${RAY}"/><path transform="rotate(67) scale(.32)" d="${RAY}"/></g></svg>`,
  },

  fx: ({ spawn, nudgeKey, keys, rectOf, R, pick, pal, svg, n: { tap, word, send } }) => {
    const late = (frames) => [{ ...frames[0], opacity: 0 }, { ...frames[0], offset: 0.001 }, ...frames.slice(1)];
    const shine = `color:${pal.white}`;
    const star = (x, y, size, dur, delay = 0, html = svg.flare) =>
      spawn(x, y, { cls: 'ico', html, w: size, h: size, style: shine },
        late([{ transform: 'rotate(-25deg) scale(0)', opacity: 1 }, { transform: 'rotate(0deg) scale(1)', opacity: 1, offset: 0.35 }, { transform: 'rotate(20deg) scale(0)', opacity: 1 }]), { duration: dur, delay, easing: 'ease-out' });
    // 골드바의 윗면(옆면을 뺀 안쪽)에만 비춘다
    const sheen = (r, dur, delay = 0) =>
      spawn(r.cx, r.cy - 1, { cls: 'sheen', w: r.w - 6, h: r.h - 8, style: `--d:${dur}ms;--l:${delay}ms` }, [{ opacity: 1 }, { opacity: 1 }], { duration: dur, delay });
    // 금박 한 조각: 뒤집힐 때마다 폭이 0이 되어 반짝반짝 팔랑인다
    const LEAF = ['8 20 62 0 100 45 70 100 15 82', '0 45 38 0 100 18 84 90 30 100', '20 0 92 12 100 70 48 100 0 60'].map((p, i) =>
      `<svg viewBox="0 0 100 100"><linearGradient id="goldbar-leaf${i}" x2="1" y2="1"><stop stop-color="${pal.white}"/><stop offset=".45" stop-color="${pal.gold}"/><stop offset="1" stop-color="${pal.amber}"/></linearGradient><polygon points="${p}" fill="url(#goldbar-leaf${i})"/></svg>`);
    const leaf = (x, y, dx, dy, fall, size, dur, delay = 0) => {
      const turn = R(-160, 160);
      spawn(x, y, { cls: 'ico', html: pick(LEAF), w: size, h: size * R(0.7, 1.1) },
        late([
          { transform: 'translate(0,0) rotate(0deg) scaleX(1)', opacity: 1 },
          { transform: `translate(${dx * 0.5}px,${dy * 0.8}px) rotate(${turn * 0.35}deg) scaleX(-.15)`, opacity: 1, offset: 0.25 },
          { transform: `translate(${dx * 0.8}px,${dy}px) rotate(${turn * 0.65}deg) scaleX(-1)`, opacity: 1, offset: 0.5 },
          { transform: `translate(${dx * 0.93}px,${dy + fall * 0.4}px) rotate(${turn * 0.85}deg) scaleX(.15)`, opacity: 1, offset: 0.75 },
          { transform: `translate(${dx}px,${dy + fall}px) rotate(${turn}deg) scale(0)`, opacity: 1 },
        ]), { duration: dur, delay, easing: 'cubic-bezier(.15,.6,.4,1)' });
    };

    return {
      // 작은 효과: 키 위로 빛이 미끄러지고 모서리에서 반짝인다
      tap2(r) {
        sheen(r, tap.sheenDur);
        star(r.x + r.w - tap.corner, r.y + tap.corner, tap.star, tap.starDur, tap.starDelay);
      },
      // 탭: 빛과 함께 금박이 튄다
      tap3(r, prev, node) {
        nudgeKey(node);
        if (node && node.dataset.k === 'return') return;   // 리턴은 send가 맡는다
        this.tap2(r);
        for (let i = 0; i < tap.leaves; i++) {
          const side = i / (tap.leaves - 1) * 2 - 1;
          leaf(r.cx + side * r.w * 0.3, r.y + tap.lift, side * tap.reach + R(-5, 5), tap.rise, tap.fall, tap.leaf, tap.leafDur);
        }
      },
      // 단어: 긴 골드바를 따라 빛이 지나가고, 빛이 닿는 자리마다 별빛이 켜진다
      word(r) {
        sheen(r, word.sheenDur);
        for (let i = 0; i < word.stars; i++) {
          const t = i / (word.stars - 1);
          star(r.x + word.inset + (r.w - word.inset * 2) * t, i % 2 ? r.y + r.h - 5 : r.y + 3, word.star, word.starDur, t * word.sweep, i % 2 ? svg.star : svg.flare);
        }
      },
      // 보내기: 리턴에서 섬광이 터지고, 금빛이 퍼지며 모든 골드바를 차례로 훑고, 금박이 부채꼴로 솟는다
      send(b) {
        const x = b.w - 49, y = b.keysBottom - 21, far = Math.hypot(x, y - b.keysTop);
        spawn(x, y, { cls: 'dot', w: send.halo, h: send.halo, style: `background:radial-gradient(circle,${pal.white},${pal.glow} 22%,${pal.haze} 45%,transparent 70%)` },
          [{ transform: 'scale(.1)', opacity: 1 }, { transform: 'scale(1)', opacity: 0.9, offset: 0.3 }, { transform: 'scale(1.3)', opacity: 0 }], { duration: send.haloDur });
        star(x, y, send.flare, send.flareDur, 0, svg.burst);
        let i = 0;
        for (const key of keys()) {
          const r = rectOf(key), delay = (Math.hypot(r.cx - x, r.cy - y) / far) * send.wave;
          if (!key.classList.contains('mod')) sheen(r, send.sheenDur, delay);   // 검은 기능키에는 비치지 않는다
          if (i++ % 6 === 0) star(r.x + r.w - 4, r.y + 4, send.star, send.starDur, delay + send.starDelay);
        }
        for (let k = 0; k < send.leaves; k++) {
          const a = (send.from + (send.to - send.from) * (k + R(0, 1)) / send.leaves) * Math.PI / 180, d = send.reach;
          leaf(x, y, Math.cos(a) * d, -Math.sin(a) * d * send.flat, send.fall, send.leaf, send.leafDur, send.leafDelay);
        }
      },
    };
  },
});
})();
