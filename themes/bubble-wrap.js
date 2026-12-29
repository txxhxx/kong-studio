/* 뽁뽁이콩 · "Pop Pop" — translucent ice-blue keys with bubble dimples on a pale packing-film board
   몸: 투명한 푸른빛 에어캡 / 포인트 소품: 볼의 연한 분홍 홍조
   키: 하나하나가 빵빵한 비닐 방울. 누르면 버티다 뽁 꺼져 흐물흐물한 비닐이 남고, 공기가 차오르며 다시 빵빵해진다
   효과: 엔터를 치면 판을 덮은 에어캡이 리턴 키부터 뽁뽁뽁 터진다 */
(() => {
const rnd = (a, b) => a + Math.random() * (b - a);
// 빵빵한 방울: 가운데는 맑고 가장자리로 갈수록 진하며, 왼쪽 위에 또렷한 빛, 오른쪽 아래에 되비친 빛이 맺힌다
const { keys } = KKThemes.valuesOf('bubble-wrap');
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',');
const DOME = Object.fromEntries(Object.entries(keys).map(([k, { dome }]) => [k, { ...dome, line: rgb(dome.line) }]));
const domeBg = ({ mid, rim }) => `radial-gradient(ellipse 27% 11% at 37% 17%, rgba(255,255,255,1) 45%, rgba(255,255,255,0) 100%), radial-gradient(ellipse 15% 6% at 70% 87%, rgba(255,255,255,.95) 25%, rgba(255,255,255,0) 100%), radial-gradient(ellipse 66% 62% at 50% 47%, ${mid} 45%, ${rim} 100%)`;
const domeEdge = ({ line }) => `inset 0 0 0 1.2px rgba(255,255,255,.9), inset 0 0 6px 1px rgba(${line},.5), inset 0 -5px 6px -3px rgba(255,255,255,.95), 0 0 0 1px rgba(${line},.5), 0 2px 4px rgba(45,86,117,.3)`;
// 바람 빠진 방울: 테두리만 남고 속은 타원으로 꺼진 얇은 비닐 (빛의 방향이 빵빵할 때와 반대)
const flatCss = ({ mid, rim, line }) => `background:radial-gradient(ellipse 60% 56% at 50% 60%, ${mid}, ${rim} 100%);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.85), inset 0 5px 7px rgba(${line},.7), inset 0 -2px 3px rgba(${line},.25), 0 0 0 1px rgba(${line},.55)`;
// 늘어진 비닐에 어리는 빛: 양 끝이 가늘어지는 초승달 몇 개가 안쪽 벽을 따라 부드럽게 흐른다. 누를 때마다 자리와 크기가 다르다
const sheen = (w, h) => {
  // 긴 키는 양 끝을 원으로 보고 빛을 나눠 놓는다
  const c = h / 2, left = Math.min(w, h) / 2, right = w - left, f = (n) => n.toFixed(1);
  const moon = (cx, a, len, k, thick, o) => {
    const p = (t, q) => `${f(cx + Math.cos(t) * left * q)} ${f(c + Math.sin(t) * c * q)}`, b = a + len, m = a + len / 2, out = 1 / Math.cos(len / 2);
    return `<path d="M${p(a, k)}Q${p(m, k * out)} ${p(b, k)}Q${p(m, k * out - thick)} ${p(a, k)}z" fill-opacity="${o}"/>`;
  };
  const j = rnd(-0.35, 0.35);
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="position:absolute;inset:0;filter:blur(.35px)" fill="#fff">` +
    moon(right, 0.35 + j, rnd(1.1, 1.5), 0.8, rnd(0.2, 0.3), 0.95) +   // 오른쪽 아래: 가장 크고 밝은 빛
    moon(left, 2.5 + j, rnd(0.8, 1.2), 0.78, rnd(0.14, 0.22), 0.8) +    // 왼쪽
    moon(right, -1.1 + j, rnd(0.5, 0.8), 0.7, rnd(0.12, 0.18), 0.7) +   // 오른쪽 위
    `<ellipse cx="${f(w * rnd(0.36, 0.46))}" cy="${f(h * rnd(0.66, 0.74))}" rx="${f(w * 0.2)}" ry="${f(h * 0.09)}" transform="rotate(${w > 60 ? 0 : f(rnd(-28, -8))} ${c} ${c})" fill-opacity=".4"/></svg>`;
};
// 엔터 효과의 에어캡: 같은 방울인데 뒤의 키가 비친다
const dome = ({ line }, core) => `border-radius:50%;background:radial-gradient(ellipse 30% 15% at 36% 20%, rgba(255,255,255,1) 40%, rgba(255,255,255,0) 100%), radial-gradient(ellipse 14% 8% at 70% 84%, rgba(255,255,255,.95) 20%, rgba(255,255,255,0) 100%), radial-gradient(circle at 50% 46%, ${core} 40%, rgba(${line},.42) 100%);box-shadow:inset 0 0 0 1.2px rgba(255,255,255,.9), inset 0 -5px 7px -3px rgba(255,255,255,.95), 0 0 0 1px rgba(${line},.45), 0 1.5px 3px rgba(45,86,117,.28)`;
const popped = ({ line }, core) => `border-radius:50%;background:radial-gradient(circle at 50% 62%, ${core}, rgba(${line},.3) 100%);box-shadow:inset 0 0 0 1.2px rgba(255,255,255,.8), inset 0 5px 7px rgba(${line},.5), 0 0 0 1px rgba(${line},.45)`;
const ICE = [DOME.key, 'rgba(222,240,252,.55)'], BLUSH = [DOME.ret, 'rgba(255,226,232,.6)'];
KKThemes.register({
  id: 'bubble-wrap',
  released: '2026-12-24',
  style: {
    '--kk-key': domeBg(DOME.key), '--kk-key-edge': domeEdge(DOME.key),
    '--kk-mod': domeBg(DOME.mod), '--kk-mod-edge': domeEdge(DOME.mod),
    '--kk-ret': domeBg(DOME.ret), '--kk-ret-edge': domeEdge(DOME.ret),
    '--kk-board-image': `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='36' height='36' viewBox='0 0 36 36'%3E%3Cg fill='none' stroke='%237fa9cc' stroke-opacity='.22' stroke-width='1.2'%3E%3Ccircle cx='9' cy='9' r='7'/%3E%3Ccircle cx='27' cy='27' r='7'/%3E%3C/g%3E%3C/svg%3E")`,
  },
  // 글자 풍선은 키 위에 뜬 작은 방울로 그린다. 기본 풍선은 아래 기둥이 키를 가려 방울이 꺼지는 순간이 보이지 않는다
  extraCss: `:theme .kk-pop { bottom: calc(100% + 5px); height: 47px; padding-top: 5px; clip-path: none; border-radius: 20px; background: ${domeBg({ mid: '#ffffff', rim: '#cfe4f2' })}; box-shadow: ${domeEdge(DOME.key)}; }
:theme .kk-pop::after { display: none; }`,

  fx: ({ spawn, R, pal, kk, n: { tap, word, send } }) => {
    // 화면에 떠 있는 키 효과. 같은 키를 다시 누르거나 엔터를 치면 바로 치운다
    const live = new Map();
    const drop = (k) => { (live.get(k) || []).forEach((n) => n && n.remove()); live.delete(k); };
    const dropAll = () => [...live.keys()].forEach(drop);
    // 누르면 글자나 색이 바뀌는 키. ' 는 치고 나면 글자판으로 돌아간다
    const LAYER_KEYS = ['shift', 'layer', 'numbers', 'symbols', "'"];
    const legendOf = (node) => {
      const c = node.cloneNode(true);
      c.querySelectorAll('.kk-pop').forEach((n) => n.remove());
      c.querySelectorAll('svg').forEach((n) => { n.style.width = n.style.height = '23px'; });
      return c.innerHTML;
    };
    // 방울 하나가 꺼졌다 차오르는 과정. 진짜 키는 움직이지 않고, 똑같이 생긴 방울을 위에 그려 움직인다
    // 버팀(0~45ms) → 뽁 꺼짐(70ms) → 늘어진 비닐이 출렁이고 머묾(~360ms) → 공기가 차오름(~550ms, 탭 한도)
    const squeeze = (r, node) => {
      const T = tap.dur, at = (ms) => ms / T, o = { duration: T, easing: 'linear' }, k = node.dataset.k;
      const kind = node.classList.contains('ret') ? 'ret' : node.classList.contains('mod') && !node.classList.contains('is-on') ? 'mod' : 'key';
      const box = { w: r.w, h: r.h }, round = 'border-radius:var(--kk-radius);';
      drop(k);
      live.set(k, [
        spawn(r.cx, r.cy, { ...box, style: round + flatCss(DOME[kind]) }, [{ opacity: 1 }, { opacity: 1 }], o),
        spawn(r.cx, r.cy, { ...box, html: sheen(r.w, r.h) }, [
          { transform: 'scale(.86)', opacity: 0 },
          { transform: 'scale(.86)', opacity: 0, offset: at(50), easing: 'ease-out' },
          { transform: 'scale(1.04)', opacity: 1, offset: at(95), easing: 'ease-in-out' },
          { transform: 'scale(.96)', opacity: 1, offset: at(150), easing: 'ease-in-out' },
          { transform: 'scale(1)', opacity: 1, offset: at(210) },
          { transform: 'scale(1)', opacity: 1, offset: at(tap.refill) },
          { transform: 'scale(1.03)', opacity: 0, offset: at(tap.full) },
          { transform: 'scale(1.03)', opacity: 0 }], o),
        spawn(r.cx, r.cy, { ...box, style: `${round}background:var(--kk-${kind});box-shadow:var(--kk-${kind}-edge)` }, [
          { transform: 'none', opacity: 1, easing: 'ease-out' },
          { transform: 'scale(.97, .9)', opacity: 1, offset: at(tap.squash), easing: 'ease-in' },
          { transform: 'scale(.88, .66)', opacity: 0, offset: at(tap.pop) },
          { transform: 'scale(.86, .74)', opacity: 0, offset: at(tap.refill), easing: 'ease-in-out' },
          { transform: 'scale(.93, .86)', opacity: 0.6, offset: at(429), easing: 'ease-in-out' },
          { transform: 'none', opacity: 1, offset: at(tap.full), easing: 'ease-in-out' },
          { transform: 'scale(.97, .955)', opacity: 1, offset: at(515), easing: 'ease-in-out' },
          { transform: 'none', opacity: 1 }], o),
        spawn(r.cx, r.cy, { ...box, html: `<span>${legendOf(node)}</span>`, style: `display:grid;place-items:center;font-style:normal;line-height:1;font-size:${node.classList.contains('letter') ? 22.5 : 16}px;color:var(--kk-${kind}-fg)` }, [
          { transform: 'none', easing: 'ease-in' },
          { transform: 'translateY(1.5px) scale(.92)', offset: at(tap.pop) },
          { transform: 'translateY(1.5px) scale(.92)', offset: at(377), easing: 'ease-in-out' },
          { transform: 'none', offset: at(504) },
          { transform: 'none' }], o),
      ]);
    };
    return {
    // tap3 (the tap you see): 누른 키의 방울이 뽁 꺼졌다가 다시 빵빵해진다
    tap3(r, prev, node) {
      const k = node.dataset.k;
      if (LAYER_KEYS.includes(k)) {
        // 옛 글자가 새 글자판 위에 남지 않게 치우고, 글자판이 바뀐 뒤의 키를 그린다
        dropAll();
        queueMicrotask(() => {
          const now = kk.querySelector(`.kk-key[data-k="${CSS.escape(k)}"]`) || (k !== "'" && kk.querySelector('.kk-key[data-k="numbers"], .kk-key[data-k="symbols"]'));
          if (now) squeeze(r, now);
        });
        return;
      }
      if (k === 'space' && [...live.keys()].some((x) => x.length === 1 && !/[a-z]/.test(x))) dropAll();
      squeeze(r, node);
    },
    // Word: a little cluster of bubbles floats up from the space bar
    word(r) {
      for (let i = 0; i < word.bubbles; i++) {
        const s = word.size;
        spawn(r.cx + word.spreadX, r.cy, { cls: 'ring', w: s, h: s, style: `--c:${pal.soft};background:rgba(255,255,255,.4)` },
          [{ transform: 'translateY(0) scale(0.6)', opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: `translateY(${word.rise}px) scale(${word.grow})`, opacity: 0 }], { duration: word.dur, delay: word.delay });
      }
    },
    // Send: 에어캡 한 장이 판을 덮으며 부풀고(~190ms), 리턴 키 쪽부터 방울이 차례로 뽁뽁 터져 납작해진 뒤(210~650ms) 비닐이 걷힌다.
    // 터지는 시간은 bubble-wrap.json의 effects.send(popFrom·popTo)에 있고 sounds.return과 맞춰져 있으니 같이 고친다
    send(b) {
      dropAll();
      const T = send.dur, at = (ms) => ms / T, H = b.keysBottom - b.keysTop + 16;
      const { cols, rows, popFrom, popTo } = send, px = b.w / cols, py = H / rows, size = Math.min(px, py) - 3;
      const o = { duration: T, easing: 'linear' };
      spawn(b.w / 2, b.keysTop - 8 + H / 2, { w: b.w, h: H, style: 'background:linear-gradient(115deg, rgba(222,239,250,.62), rgba(255,255,255,.72) 35%, rgba(200,226,244,.62) 60%, rgba(232,245,253,.66));box-shadow:0 0 0 1px rgba(123,166,200,.4)' },
        [{ opacity: 0 }, { opacity: 1, offset: at(100) }, { opacity: 1, offset: at(send.clear) }, { opacity: 0 }], o);
      const far = Math.hypot(b.w, H);
      for (let ri = 0; ri < rows; ri++) {
        const odd = ri % 2; // 벌집처럼 엇갈린 줄
        for (let i = 0; i < cols - odd; i++) {
          const x = (i + 0.5 + odd * 0.5) * px, y = b.keysTop - 8 + (ri + 0.5) * py;
          const d = Math.hypot(b.w - x, H - (ri + 0.5) * py) / far; // 리턴 키(오른쪽 아래)에서 떨어진 정도
          const rise = 20 + (1 - d) * 50, pop = Math.min(popTo, Math.max(popFrom, popFrom + d * (popTo - popFrom) + send.popJitter));
          const c = (i + ri * 3) % 9 === 4 ? BLUSH : ICE;
          spawn(x, y, { w: size, h: size, style: dome(...c) }, [
            { transform: 'scale(.3)', opacity: 0 },
            { transform: 'scale(.3)', opacity: 0, offset: at(rise), easing: 'ease-out' },
            { transform: 'scale(1)', opacity: 1, offset: at(rise + 110) },
            { transform: 'scale(1)', opacity: 1, offset: at(pop - 28), easing: 'ease-out' },
            { transform: 'scale(1.06, .9)', opacity: 1, offset: at(pop) },
            { transform: 'scale(.9, .7)', opacity: 0, offset: at(pop + 18) },
            { transform: 'scale(.9, .7)', opacity: 0 }], o);
          const tilt = R(-14, 14);
          spawn(x, y, { w: size, h: size, style: popped(...c), html: sheen(size, size) }, [
            { transform: 'scale(1)', opacity: 0 },
            { transform: 'scale(1)', opacity: 0, offset: at(pop - 2) },
            { transform: `rotate(${tilt}deg) scale(1.05, .98)`, opacity: 1, offset: at(pop + 8), easing: 'ease-out' },
            { transform: `rotate(${tilt}deg) scale(.86, .8)`, opacity: 1, offset: at(pop + 70) },
            { transform: `rotate(${tilt}deg) scale(.88, .82)`, opacity: 1, offset: at(760) },
            { transform: `rotate(${tilt}deg) scale(.88, .82)`, opacity: 0 }], o);
        }
      }
    },
    };
  },
});
})();
