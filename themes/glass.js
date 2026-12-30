/* 글라스 · "Liquid Glass" — 뒤가 그대로 비치는 두꺼운 유리판 위에 맑은 유리 키가 떠 있다
   컨셉: 색이 아니라 굴절과 테두리 빛으로 보이는 유리. 물방울·꽃은 쓰지 않는다
   재질: 맑은 유리 → 글자 키·스페이스, 더 얇은 유리 → 기능키, 짙푸른 색유리 → 리턴
   효과: 유리 렌즈가 직전 키에서 미끄러져 와 출렁이며 자리 잡고, 보내기는 유리 조각이 메시지처럼 날아오른다
   ※ 굴절은 Chromium에서만 보인다. 다른 브라우저는 옅은 흐림과 테두리 빛으로 대신한다 */
(() => {
const RADIUS = 13;
const LIQUID = !!navigator.userAgentData?.brands.some((b) => b.brand === 'Chromium');
const PLAIN = 'blur(2px) saturate(1.5)';

/* ---------- 굴절: 가장자리로 갈수록 안쪽 그림을 끌어오는 볼록 렌즈 ---------- */
// 크기마다 변위 지도를 한 번만 그린다 (빨강 = 가로, 초록 = 세로, 128 = 그대로)
function lensMap(w, h, r, bezel) {
  const cv = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = cv.getContext('2d'), im = g.createImageData(w, h);
  const sd = (x, y) => { const a = Math.abs(x - w / 2) - w / 2 + r, b = Math.abs(y - h / 2) - h / 2 + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r; };
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
    const px = x + 0.5, py = y + 0.5, nx = sd(px + 0.5, py) - sd(px - 0.5, py), ny = sd(px, py + 0.5) - sd(px, py - 0.5);
    const t = Math.min(1, Math.max(0, 1 + sd(px, py) / bezel)), k = t * t * 127;
    im.data[i] = 128 - nx * k; im.data[i + 1] = 128 - ny * k; im.data[i + 2] = 128; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  return cv.toDataURL();
}
let defs = null;
const made = new Set();
// spread: 빨강·초록·파랑이 꺾이는 정도의 차이. 큰 렌즈의 테두리에만 옅은 무지개가 생긴다
function lens(w, h, r, { bezel = 11, power = 26, spread = 0 } = {}) {
  if (!LIQUID) return PLAIN;
  w = Math.round(w); h = Math.round(h);
  const id = `kk-glass-${w}x${h}`;
  if (!made.has(id)) {
    made.add(id);
    if (!defs) {
      defs = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      defs.setAttribute('aria-hidden', 'true');
      defs.style.cssText = 'position:absolute;width:0;height:0;pointer-events:none';
      const add = () => document.body.append(defs);
      document.body ? add() : addEventListener('DOMContentLoaded', add);
    }
    const bend = (s, out) => `<feDisplacementMap in="SourceGraphic" in2="m" scale="${s}" xChannelSelector="R" yChannelSelector="G" result="${out}"/>`;
    const only = (from, row, out) => `<feColorMatrix in="${from}" values="${[0, 1, 2].map((i) => (i === row ? [0, 1, 2].map((j) => +(j === i)).join(' ') + ' 0 0' : '0 0 0 0 0')).join(' ')} 0 0 0 1 0" result="${out}"/>`;
    const body = spread
      ? bend(power - spread, 'a') + only('a', 0, 'r') + bend(power, 'b') + only('b', 1, 'g') + bend(power + spread, 'c') + only('c', 2, 'l')
        + '<feBlend in="r" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="l" mode="screen"/>'
      : bend(power, 'a');
    defs.insertAdjacentHTML('beforeend', `<filter id="${id}" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feImage href="${lensMap(w, h, r, bezel)}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="m"/>${body}</filter>`);
  }
  return `url(#${id}) saturate(1.35)`;
}

/* ---------- 테두리 빛: 왼쪽 위와 오른쪽 아래가 밝고, 안쪽 가장자리에 유리 두께가 비친다 ---------- */
const rim = (thick, lit = 1) => [
  `inset 0 0 0 .5px rgba(255,255,255,${0.6 * lit})`,
  `inset 1.4px 1.6px 1px -.6px rgba(255,255,255,${lit})`,
  `inset -1.4px -1.6px 1px -.6px rgba(255,255,255,${0.9 * lit})`,
  `inset 0 -${thick}px ${thick * 1.4}px -${thick * 0.7}px rgba(255,255,255,${0.75 * lit})`,
  `inset 0 0 ${thick}px rgba(20,40,90,.16)`,
].join(', ');
const lift = '0 0 0 .5px rgba(20,40,90,.14), 0 1px 2px rgba(20,40,90,.16), 0 4px 9px -2px rgba(20,40,90,.26)';

const bent = (sel, w, opt) => { const f = lens(w, 42, RADIUS, opt); return `:theme .kk-key${sel} { -webkit-backdrop-filter: ${f}; backdrop-filter: ${f}; }`; };

// 효과가 쓰는 렌즈. 처음 누를 때 멈칫하지 않도록 한가할 때 미리 만들어 둔다 (너비는 393pt 화면의 키 + effects.tap.grow)
const { tap: TAP, word: WORD, send: SEND } = KKThemes.valuesOf('glass').effects;
const LENS = {
  tap: (w, h) => lens(w, h, 19),
  word: (w, h) => lens(w, h, h / 2, { bezel: 16, power: 34, spread: 5 }),
  send: (w, h) => lens(w, h, h / 2, { bezel: 15, power: 30, spread: 4 }),
};
if (LIQUID) {
  const jobs = [33.3, 42, 48, 92, 191].map((w) => () => LENS.tap(Math.round(w + TAP.grow), 42 + TAP.grow)).concat(() => LENS.word(WORD.w, 42 + WORD.grow), () => LENS.send(SEND.w, SEND.h));
  const next = () => { jobs.shift()?.(); if (jobs.length) requestIdleCallback(next); };
  requestIdleCallback(next);
}

KKThemes.register({
  id: 'glass',
  released: '2026-12-24',
  // 판이 투명하다는 표시. 스튜디오가 키보드 뒤에 배경 화면을 깔아 비침을 보여준다
  glass: true,
  style: {
    '--kk-board-image': 'linear-gradient(180deg, rgba(255,255,255,.24) 0%, rgba(255,255,255,.04) 16%, rgba(255,255,255,0) 78%, rgba(255,255,255,.12) 100%)',
    '--kk-key-edge': `${rim(6)}, ${lift}`,
    '--kk-mod-edge': `${rim(6, 0.85)}, ${lift}`,
    '--kk-ret-edge': `${rim(7, 0.7)}, 0 0 0 .5px rgba(8,50,130,.3), 0 4px 11px -2px rgba(10,60,150,.5)`,
  },
  // 판의 흐림은 ::before에 둔다. 판 자체에 걸면 키의 유리가 그 뒤의 배경을 볼 수 없다
  extraCss: [
    `:theme { isolation: isolate; border-radius: 28px 28px 18px 18px; box-shadow: ${rim(12)}, 0 -6px 22px rgba(20,30,70,.14); }`,
    ':theme::before { content: ""; position: absolute; inset: 0; z-index: -1; border-radius: inherit; -webkit-backdrop-filter: blur(1.5px) saturate(1.3); backdrop-filter: blur(1.5px) saturate(1.3); }',
    bent('.letter', 33.3), bent('.letter.w-sym', 48), bent('.w-wide', 42), bent('.w-action', 92, { spread: 4 }), bent('.space', 185, { spread: 4 }),
    ':theme .kk-pop { box-shadow: inset 0 0 0 1px #fff, inset 0 -8px 12px -6px rgba(95,150,255,.3); }',
  ].join('\n'),

  fx: ({ spawn, nudgeKey, pal, n: { tap, word, send } }) => {
    // 손끝을 따라다니는 맑은 렌즈. 아래 글자와 키가 테두리에서 휘어 보인다
    const glass = (r, f) => `border-radius:${r}px;background:linear-gradient(160deg,${pal.clear},transparent 45%,${pal.clear});-webkit-backdrop-filter:${f};backdrop-filter:${f};box-shadow:${rim(9)},inset 2.5px 0 2px -1.5px ${pal.cool},inset -2.5px 0 2px -1.5px ${pal.warm},0 0 0 .5px ${pal.edge},0 6px 14px -3px ${pal.edge}`;
    // 키 테두리를 따라 빛이 번쩍인다
    const glint = (r, dur, delay = 0) =>
      spawn(r.cx, r.cy, { w: r.w, h: r.h, style: `border-radius:${RADIUS}px;background:linear-gradient(125deg,${pal.rim},transparent 38%,transparent 66%,${pal.rim});box-shadow:inset 0 0 0 1.5px ${pal.rim},0 0 10px ${pal.rim}` },
        [{ opacity: 0 }, { opacity: 0.95, offset: 0.2 }, { opacity: 0 }], { duration: dur, delay, easing: 'ease-out' });

    return {
      // 작은 효과: 테두리 빛
      tap2(r) { glint(r, tap.glintDur); },
      // 탭: 렌즈가 직전 키에서 흘러와 늘어났다가, 출렁이며 누른 키 위에 자리 잡고 사라진다
      tap3(r, prev, node) {
        nudgeKey(node);
        if (node && node.dataset.k === 'return') return;   // 리턴은 send가 맡는다
        this.tap2(r);
        const w = Math.round(r.w + tap.grow), h = Math.round(r.h + tap.grow);
        const dx = prev ? prev.x - r.cx : 0, dy = prev ? prev.y - r.cy : 0, d = Math.hypot(dx, dy) || 1;
        const pull = tap.stretch * Math.min(1, d / 160), ax = Math.abs(dx) / d, ay = Math.abs(dy) / d;
        const at = (k, sx, sy) => `translate(${dx * k}px,${dy * k}px) scale(${sx},${sy})`;
        spawn(r.cx, r.cy, { w, h, style: glass(19, LENS.tap(w, h)) }, [
          { transform: at(1, tap.from, tap.from), opacity: 0 },
          { transform: at(0.5, 1 + pull * (ax - ay * 0.4), 1 + pull * (ay - ax * 0.4)), opacity: 1, offset: 0.16 },
          { transform: at(0, 0.92, 1.1), opacity: 1, offset: 0.36 },
          { transform: at(0, 1.06, 0.95), opacity: 1, offset: 0.54 },
          { transform: at(0, 1, 1), opacity: 1, offset: 0.7 },
          { transform: at(0, 0.94, 0.94), opacity: 0 },
        ], { duration: tap.lensDur, easing: 'linear' });
      },
      // 단어: 긴 렌즈가 스페이스 바를 미끄러져 지나간다
      word(r) {
        glint(r, word.glintDur);
        const w = Math.round(word.w), h = Math.round(r.h + word.grow), run = (r.w - w) / 2 + 6;
        spawn(r.cx, r.cy, { w, h, style: glass(h / 2, LENS.word(w, h)) }, [
          { transform: `translateX(${-run}px) scale(.8)`, opacity: 0 },
          { transform: `translateX(${-run}px) scale(1)`, opacity: 1, offset: 0.18 },
          { transform: `translateX(0) scale(${1 + word.stretch},.9)`, opacity: 1, offset: 0.42 },
          { transform: `translateX(${run}px) scale(.9,1.08)`, opacity: 1, offset: 0.64 },
          { transform: `translateX(${run}px) scale(1)`, opacity: 1, offset: 0.78 },
          { transform: `translateX(${run}px) scale(.9)`, opacity: 0 },
        ], { duration: word.dur, easing: 'linear' });
      },
      // 보내기: 리턴에서 유리 조각이 살짝 눌렸다가 떨어져 나와 메시지처럼 위로 날아가고, 그 뒤로 빛이 판을 훑는다
      send(b) {
        const x = b.w - 49, y = b.keysBottom - 21, w = send.w, h = send.h, up = y + h;
        glint({ cx: x, cy: y, w: 92, h: 42 }, send.glintDur);
        spawn(b.w / 2, b.keysBottom, { w: b.w * 1.3, h: send.band, style: `background:linear-gradient(180deg,transparent,${pal.sheen} 32%,${pal.clear} 58%,transparent)` }, [
          { transform: 'translateY(40px) rotate(-7deg)', opacity: 0 },
          { transform: `translateY(${-b.keysBottom * 0.3}px) rotate(-7deg)`, opacity: 1, offset: 0.3 },
          { transform: `translateY(${-b.keysBottom * 0.8}px) rotate(-7deg)`, opacity: 0.8, offset: 0.75 },
          { transform: `translateY(${-b.keysBottom - 20}px) rotate(-7deg)`, opacity: 0 },
        ], { duration: send.bandDur, delay: send.bandDelay, easing: 'ease-in-out' });
        spawn(x, y, { w, h, style: glass(h / 2, LENS.send(w, h)) }, [
          { transform: 'translateY(0) scale(.86,.8)', opacity: 0 },
          { transform: 'translateY(2px) scale(1.06,.88)', opacity: 1, offset: 0.16, easing: 'cubic-bezier(.5,0,.7,.4)' },
          { transform: `translate(${send.drift * 0.35}px,${-up * 0.35}px) scale(.9,1.16)`, opacity: 1, offset: 0.48 },
          { transform: `translate(${send.drift}px,${-up}px) scale(.84,1.06)`, opacity: 1 },
        ], { duration: send.dur, easing: 'linear' });
      },
    };
  },
});
})();
