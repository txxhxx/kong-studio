/* 멜로지 · "Marshmallow Jelly" — 말랑한 실리콘 키캡
   컨셉: 마시멜로와 젤리 사이의 말랑퐁신한 키캡. 누르면 퍼졌다가 탱글하게 돌아온다
   재질: 라벤더 심지에 씌운 우윳빛 무광 실리콘. 두꺼운 윗면은 희고 얇은 옆면에는 라벤더색이 고인다
   포인트 소품: 톤온톤 컵케이크 무늬 → 리턴 키와 accent의 라벤더색. 판에는 베이커리 무늬
   효과: 키 둘레로 젤리가 출렁이고, 파스텔 미니 키캡이 퐁 튀어나온다 */
(function () {
const PAL = KKThemes.valuesOf('mello').palette;
const FLAVORS = ['lavender', 'rose', 'ice', 'butter'];
// 직접 그린 베이커리 무늬 (24×24)
const ICONS = [
  '<path d="M6.5 13.5h11l-1.6 6h-7.8zM6.3 12.2a2.9 2.9 0 0 1 1-5.4 4.9 4.9 0 0 1 9.4 0 2.9 2.9 0 0 1 1 5.4z"/>',               // 컵케이크
  '<path d="M12 19.5S4.5 15 4.5 9.8A3.9 3.9 0 0 1 12 8a3.9 3.9 0 0 1 7.5 1.8C19.5 15 12 19.5 12 19.5z"/>',              // 하트 쿠키
  '<path fill-rule="evenodd" d="M3.5 8.5C3.5 6 7.3 4.5 12 4.5s8.5 1.5 8.5 4v7c0 2.5-3.8 4-8.5 4s-8.5-1.5-8.5-4zM12 6.3c-3.6 0-6.3 1-6.3 2.2s2.7 2.2 6.3 2.2 6.3-1 6.3-2.2-2.7-2.2-6.3-2.2z"/>', // 마시멜로
];
// 우윳빛 윗면 + 색이 고인 옆면의 미니 키캡
const cap = (f, icon) => `<svg viewBox="0 0 44 42"><path d="M10.5 5Q22 2.5 33.5 5 37 6 38 10l4 22q1 7.5-6 8Q22 41.5 8 40q-7-.5-6-8L6 10q1-4 4.5-5z" fill="${PAL[f + 'Deep']}"/>` +
  `<path d="M10.5 4.5Q22 2 33.5 4.5 37 5.5 38 9.5l3 18.5q.8 6.5-5.5 7Q22 36.5 8.5 35q-6.3-.5-5.5-7L6 9.5q1-4 4.5-5z" fill="${PAL[f]}"/>` +
  `<path d="M13 6.5q9-1.5 18 0 3 .7 3.5 3.7l1.7 12q.5 4.3-3.7 4.7-10.5 1-21 0-4.2-.4-3.7-4.7l1.7-12q.5-3 3.5-3.7z" fill="${PAL.milk}" fill-opacity=".82"/>` +
  `<g transform="translate(11.5 5.5) scale(.88)" fill="${PAL[f + 'Deep']}">${icon}</g></svg>`;
const CAPS = Object.fromEntries(FLAVORS.map((f) => [f, ICONS.map((i) => cap(f, i))]));
// 스페이스에서 튀는 멜로지: 무늬 대신 얼굴
const face = `<g transform="translate(-11.5 -5.5)"><g fill="${PAL.ink}"><circle cx="25" cy="28" r="1.9"/><circle cx="42" cy="28" r="1.9"/></g><path d="M31 29.5q2.5 2.6 5 0" fill="none" stroke="${PAL.ink}" stroke-width="1.5" stroke-linecap="round"/></g>`;
const MELLO = cap('lavender', '').replace('</svg>', `${face}</svg>`);

// 키 바탕: 가운데는 우윳빛 실리콘, 네 옆면으로 갈수록 심지의 색이 비친다
const silicone = (core, mid, rim) => `radial-gradient(ellipse 34% 9% at 40% 12%, rgba(255,255,255,.95) 20%, rgba(255,255,255,0) 100%), radial-gradient(ellipse 72% 70% at 50% 40%, ${core} 48%, ${mid} 74%, ${rim} 100%)`;
const tile = (body) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='108' height='108' viewBox='0 0 108 108'><g fill='#ffffff' fill-opacity='.42'>${body}</g></svg>`)}")`;

KKThemes.register({
  id: 'mello',
  released: '2026-12-29',
  style: {
    '--kk-key': silicone('#ffffff', '#fbf8fe', '#e6d8f5'),
    '--kk-mod': silicone('#f1e9fb', '#e8dcf7', '#cfb9ea'),
    '--kk-ret': silicone('#d2b9f3', '#c6a9ec', '#ac87dc'),
    // 판 무늬: 베이커리 모양들이 흩어진 라벤더 천
    '--kk-board-image': tile(
      `<g transform='rotate(-12 20 20) translate(6 6)'>${ICONS[0]}</g><g transform='translate(60 12) rotate(14 12 12) scale(.85)'>${ICONS[1]}</g>` +
      `<g transform='translate(30 58) rotate(18 12 12) scale(.85)'>${ICONS[2]}</g><g transform='translate(78 66) rotate(-10 12 12)'>${ICONS[0]}</g>` +
      `<circle cx='50' cy='46' r='2'/><circle cx='96' cy='46' r='2.6'/><circle cx='12' cy='92' r='2.4'/><circle cx='66' cy='98' r='1.8'/>`),
  },
  svg: { mello: MELLO },

  fx: ({ spawn, arc, nudgeKey, pick, pal, svg, n: { tap, word, send } }) => {
    let turn = 0;
    const next = () => FLAVORS[turn++ % FLAVORS.length];
    const bit = (size, f) => ({ cls: 'dot', w: size, h: size * 0.86, style: `border-radius:42%;background:${pick([pal.milk, pal[f]])};box-shadow:0 0 0 .8px ${pal[f + 'Deep']}` });
    // 키 둘레로 젤리가 납작하게 퍼졌다가 출렁이며 돌아온다. 가운데는 비워 글자를 가리지 않는다
    const jelly = (r, f, dur) => {
      const w = r.w + tap.grow, h = r.h + tap.grow, sx = 1 + 7 / w;
      spawn(r.cx, r.cy, { w, h, style: `border-radius:calc(var(--kk-radius) + 4px);box-shadow:inset 0 0 0 3px ${pal[f]}, inset 0 0 9px 2px ${pal[f + 'Deep']}` }, [
        { transform: 'scale(.92,.92)', opacity: 0 },
        { transform: `scale(${sx},.9)`, opacity: 0.95, offset: 0.16 },
        { transform: 'scale(.97,1.07)', opacity: 0.9, offset: 0.38 },
        { transform: `scale(${1 + 3 / w},.96)`, opacity: 0.75, offset: 0.6 },
        { transform: 'scale(1,1.02)', opacity: 0.4, offset: 0.8 },
        { transform: 'scale(1,1)', opacity: 0 }], { duration: dur, easing: 'linear' });
    };
    // 눌렸다가 퐁 튀고, 내려앉으며 두 번 탱글거린다
    const boing = (h, dx = 0) => [
      { transform: 'translate(0,0) scale(.5,.25)', opacity: 0, easing: 'ease-out' },
      { transform: 'translate(0,0) scale(1.26,.64)', opacity: 1, offset: 0.14, easing: 'ease-out' },
      { transform: `translate(${dx * 0.6}px,${-h}px) scale(.88,1.16)`, opacity: 1, offset: 0.4, easing: 'ease-in' },
      { transform: `translate(${dx}px,0) scale(1.22,.72)`, opacity: 1, offset: 0.64, easing: 'ease-in-out' },
      { transform: `translate(${dx}px,0) scale(.93,1.09)`, opacity: 1, offset: 0.77, easing: 'ease-in-out' },
      { transform: `translate(${dx}px,0) scale(1.04,.96)`, opacity: 0.9, offset: 0.88 },
      { transform: `translate(${dx}px,0) scale(1,1)`, opacity: 0 },
    ];
    const FOOT = 'transform-origin:50% 100%';
    return {
      // 작은 효과: 마시멜로 조각이 톡톡
      tap2(r, f = next()) {
        for (let i = 0; i < tap.bits; i++) spawn(r.cx, r.y + 3, bit(tap.size, f), arc(tap.reachX, -tap.rise, tap.fall), { duration: tap.bitDur });
      },
      tap3(r, prev, node) {
        const f = next();
        nudgeKey(node);
        jelly(r, f, tap.jellyDur);
        this.tap2(r, f);
        spawn(r.cx, r.y - 4, { cls: 'ico', html: pick(CAPS[f]), w: tap.cap, h: tap.cap, style: FOOT }, boing(tap.hop, tap.driftX), { duration: tap.capDur, easing: 'linear' });
      },
      // 단어: 멜로지가 스페이스 바를 폭신하게 밟고, 양옆의 미니 키캡이 따라 튄다
      word(r) {
        jelly(r, 'lavender', word.jellyDur);
        for (let i = 0; i < word.caps; i++) {
          const side = i % 2 ? 1 : -1, step = Math.floor(i / 2) + 1;
          spawn(r.cx + side * step * word.spread, r.cy + 4, { cls: 'ico', html: pick(CAPS[FLAVORS[(i + 1) % 4]]), w: word.cap, h: word.cap, style: FOOT }, boing(word.capHop), { duration: word.capDur, delay: step * word.stagger, easing: 'linear' });
        }
        spawn(r.cx, r.cy - 6, { cls: 'ico', html: svg.mello, w: word.w, h: word.h, style: FOOT }, boing(word.hop), { duration: word.dur, easing: 'linear' });
      },
      // 보내기: 파스텔 키캡이 왼쪽 아래부터 물결치며 튀고, 마시멜로가 둥실 떠오른다
      send(b) {
        const rowH = (b.keysBottom - b.keysTop) / send.rows;
        for (let y = 0; y < send.rows; y++) for (let x = 0; x < send.cols; x++) {
          const f = FLAVORS[(x + y) % 4];
          spawn(b.w * (x + (y % 2 ? 0.7 : 0.3)) / (send.cols), b.keysBottom - rowH * (y + 0.42), { cls: 'ico', html: CAPS[f][(x + y * 2) % 3], w: send.cap, h: send.cap, style: FOOT },
            boing(send.hop), { duration: send.dur, delay: x * send.colStep + y * send.rowStep, easing: 'linear' });
        }
        for (let i = 0; i < send.bits; i++) {
          const dx = send.driftX, up = send.rise;
          spawn(b.w * (i + 0.5) / send.bits, b.keysBottom, bit(send.size, next()), [
            { transform: 'translate(0,0) scale(.5)', opacity: 0 },
            { transform: `translate(${-dx * 0.4}px,${-up * 0.35}px) scale(1.1,.9)`, opacity: 1, offset: 0.3 },
            { transform: `translate(${dx * 0.5}px,${-up * 0.75}px) scale(.92,1.08)`, opacity: 1, offset: 0.7 },
            { transform: `translate(${dx}px,${-up}px) scale(1)`, opacity: 0 }], { duration: send.bitDur, delay: send.bitDelay, easing: 'ease-out' });
        }
      },
    };
  },
});
})();
