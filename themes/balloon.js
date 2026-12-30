/* 퐁이 · "Pop Balloon" — 분홍 풍선
   컨셉: 알록달록한 볼풀. 글자 키는 줄마다 빨강·노랑·초록 공, 기능키는 반투명 공, 판은 옅은 공 무늬
   포인트 소품: 매듭에 묶은 파란 리본 → 리턴 키와 accent
   효과: 누른 키에서 풍선이 훅 부풀었다 폭 터져 고무 조각이 튄다. 단어는 풍선 다발이, 보내기는 화면 가득한 풍선이 떠오르다 폭폭폭 터진다
   터지는 시간은 balloon.json의 effects(popAt·stagger·popFrom·popTo)에 있고 sounds와 맞춰져 있으니 같이 고친다 */
(function () {
const PAL = KKThemes.valuesOf('balloon').palette;
// [키 색, 아래 두께, 글자] 위에서부터 빨강·노랑·초록
const ROWS = [['#d91f27', '#9c1219', '#ffffff'], ['#ffcc14', '#d39e00', '#2b1d00'], ['#14843b', '#0b5c27', '#ffffff']];
// 몸, 윗쪽 윤기, 매듭, 꼬불 리본
const balloon = (body) => '<svg viewBox="0 0 40 60" width="100%" height="100%">' +
  `<path d="M20 42q-6 4 0 8t0 9" fill="none" stroke="${PAL.string}" stroke-width="1.6" stroke-linecap="round"/>` +
  `<path d="M20 2C9.5 2 3 10 3 19c0 11 10 20 17 21 7-1 17-10 17-21C37 10 30.500 2 20 2z" fill="${body}"/>` +
  `<path d="M17 39.500h6l2 4.500q-5 2-10 0z" fill="${body}"/>` +
  '<ellipse cx="12.500" cy="13" rx="4" ry="6.500" transform="rotate(32 12.500 13)" fill="#fff" opacity=".65"/></svg>';

// 터질 때의 번쩍임: 끝이 뾰족한 별
const FLASH = `<svg viewBox="-20 -20 40 40"><path d="M${Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * Math.PI * 2, q = i % 2 ? 9 : i % 4 ? 15 : 19; return `${(Math.cos(a) * q).toFixed(1)} ${(Math.sin(a) * q).toFixed(1)}`; }).join('L')}z" fill="#fff" stroke="${PAL.yellow}" stroke-width="2" stroke-linejoin="round"/></svg>`;
// 찢어진 고무 조각: 한쪽은 둥글고 한쪽은 들쭉날쭉하다
const SHREDS = Object.fromEntries(['red', 'yellow', 'green', 'blue'].map((c) => [c, ['M2 6Q9 0 18 4L14 9L17 13L10 12L6 18L6 11z', 'M3 3Q14 2 17 12L12 11L11 17L7 11L2 12z', 'M1 9Q8 3 19 8L13 11L9 15L8 11z']
  .map((d) => `<path d="${d}" fill="${PAL[c]}"/><path d="M6 6Q10 4 14 6" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.5" stroke-linecap="round"/>`)]));

KKThemes.register({
  id: 'balloon',
  released: '2026-12-30',
  style: {
    // 판 무늬: 옅게 깔린 볼풀 공
    '--kk-board-image': `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='118' height='102' viewBox='0 0 118 102'%3E%3Ccircle cx='16' cy='18' r='13' fill='%23e8232a' opacity='0.2'/%3E%3Ccircle cx='12.1' cy='13.45' r='3.25' fill='%23ffffff' opacity='.8'/%3E%3Ccircle cx='58' cy='8' r='9' fill='%23ffcc14' opacity='0.2'/%3E%3Ccircle cx='55.3' cy='4.85' r='2.25' fill='%23ffffff' opacity='.8'/%3E%3Ccircle cx='92' cy='30' r='14' fill='%231763d6' opacity='0.2'/%3E%3Ccircle cx='87.8' cy='25.1' r='3.5' fill='%23ffffff' opacity='.8'/%3E%3Ccircle cx='40' cy='48' r='11' fill='%231fae4b' opacity='0.2'/%3E%3Ccircle cx='36.7' cy='44.15' r='2.75' fill='%23ffffff' opacity='.8'/%3E%3Ccircle cx='12' cy='70' r='9' fill='%23ffcc14' opacity='0.2'/%3E%3Ccircle cx='9.3' cy='66.85' r='2.25' fill='%23ffffff' opacity='.8'/%3E%3Ccircle cx='70' cy='66' r='13' fill='%23e8232a' opacity='0.2'/%3E%3Ccircle cx='66.1' cy='61.45' r='3.25' fill='%23ffffff' opacity='.8'/%3E%3Ccircle cx='104' cy='82' r='9' fill='%231fae4b' opacity='0.2'/%3E%3Ccircle cx='101.3' cy='78.85' r='2.25' fill='%23ffffff' opacity='.8'/%3E%3Ccircle cx='42' cy='90' r='12' fill='%23ffffff' opacity='0.9'/%3E%3Ccircle cx='38.4' cy='85.8' r='3.0' fill='%23ffffff' opacity='.8'/%3E%3Ccircle cx='108' cy='4' r='8' fill='%23ffffff' opacity='0.9'/%3E%3Ccircle cx='105.6' cy='1.2000000000000002' r='2.0' fill='%23ffffff' opacity='.8'/%3E%3C/svg%3E")`,
  },
  // 글자 키는 줄마다 다른 색 공. 윗면에 동그란 윤기를 얹는다
  extraCss: ROWS.map(([fill, lip, text], i) => `:theme .kk-row:nth-child(${i + 1}) .kk-key.letter {
    --kk-key: radial-gradient(ellipse 45% 26% at 32% 17%, rgba(255,255,255,.55), rgba(255,255,255,0) 100%), ${fill};
    --kk-key-fg: ${text};
    --kk-key-edge: inset 0 -4px 0 ${lip}, 0 2px 4px rgba(28,61,110,.22);
  }`).join('\n') + `
/* 글자 풍선은 키 위에 따로 띄운다. 기본 모양은 아래 기둥이 키를 덮어 풍선이 터지는 순간이 보이지 않는다 */
:theme .kk-pop { bottom: calc(100% + 6px); height: 46px; padding-top: 4px; clip-path: none; border-radius: 50% 50% 48% 48% / 56% 56% 44% 44%; box-shadow: inset 0 -3px 0 #c5d3e8, 0 2px 6px rgba(28,61,110,.28); }
:theme .kk-pop::after { display: none; }`,
  svg: { red: balloon(PAL.red), yellow: balloon(PAL.yellow), green: balloon(PAL.green), blue: balloon(PAL.blue) },

  fx: ({ spawn, nudgeKey, rowIndex, R, pick, pal, svg, n: { tap, word, send } }) => {
    const COLORS = ['red', 'yellow', 'green', 'blue'];
    // 터지기 전(delay)에는 보이지 않게 opacity:0으로 두고 fill은 forwards만 쓴다
    // 터지는 순간: 하얀 번쩍임과 찢어진 고무 조각. 조각은 빠르게 튀어 나갔다가 힘없이 떨어진다
    const burst = (x, y, color, { flash, bits, bitSize, reach, bitDur }, delay) => {
      spawn(x, y, { cls: 'ico', html: FLASH, w: flash, h: flash, style: 'opacity:0' },
        [{ transform: 'scale(.45)', opacity: 1 }, { transform: 'scale(1)', opacity: 1, offset: 0.4 }, { transform: 'scale(1.15)', opacity: 0 }], { duration: 130, delay, fill: 'forwards', easing: 'ease-out' });
      // 조각마다 따로 띄우면 연타할 때 상한(90개)에 걸리므로, 여러 조각을 한 장에 그린 묶음 둘을 서로 다르게 벌린다
      const turn = R(0, 360), size = reach * 2;
      for (let g = 0; g < 2; g++) {
        const spin = R(12, 30) * (g ? 1 : -1), far = g ? 1 : 0.72, from = turn + (g * 180) / bits;
        const html = `<svg viewBox="${-reach} ${-reach} ${size} ${size}" style="overflow:visible">${Array.from({ length: bits }, (_, i) => {
          const s = (bitSize / 20) * R(0.75, 1.25) / far, at = from + ((i + R(-0.25, 0.25)) / bits) * 360;
          return `<g transform="rotate(${at}) translate(${reach * R(0.8, 1.1)} 0) rotate(${R(0, 360)}) scale(${s}) translate(-10 -10)">${pick(SHREDS[color])}</g>`;
        }).join('')}</svg>`;
        spawn(x, y, { cls: 'ico', html, w: size, h: size, style: 'opacity:0' }, [
          { transform: `rotate(0deg) scale(${far * 0.3})`, opacity: 1, easing: 'cubic-bezier(.1,.8,.3,1)' },
          { transform: `rotate(${spin}deg) scale(${far})`, opacity: 1, offset: 0.45, easing: 'ease-in' },
          { transform: `translateY(18px) rotate(${spin * 1.3}deg) scale(${far * 1.06})`, opacity: 0 },
        ], { duration: bitDur, delay, fill: 'forwards' });
      }
    };
    // 떠오르다 빵빵해지는 순간 사라지고, 그 자리에서 터진다. popAt은 효과가 시작된 때부터 잰다
    const floatPop = (x, y, w, rise, drift, start, popAt, bits) => {
      const color = pick(COLORS), h = w * 1.5, dur = popAt - start;
      spawn(x, y, { cls: 'ico', html: svg[color], w, h }, [
        { transform: 'translate(0,0) scale(.3)', opacity: 0 },
        { transform: `translate(${drift * 0.3}px,${-rise * 0.35}px) rotate(${R(-8, 8)}deg) scale(.95)`, opacity: 1, offset: 0.3 },
        { transform: `translate(${drift * 0.9}px,${-rise * 0.92}px) rotate(0deg) scale(1)`, opacity: 1, offset: 0.85 },
        { transform: `translate(${drift}px,${-rise}px) scale(1.22)`, opacity: 1 },
      ], { duration: dur, delay: start, easing: 'linear' });
      burst(x + drift, y - rise - h * 0.15, color, bits, popAt); // 매듭과 리본을 뺀 몸의 가운데
    };
    return {
      // 글자: 누른 키와 같은 색 풍선이 훅 부풀었다가 폭
      tap3(r, prev, node) {
        nudgeKey(node);
        const color = node.classList.contains('letter') ? COLORS[rowIndex(node)] || 'blue' : 'blue';
        const w = tap.w, h = w * 1.5, y = r.cy - tap.lift;
        spawn(r.cx, y + h * 0.15, { cls: 'ico', html: svg[color], w, h },
          [{ transform: 'scale(.55)', opacity: 1 }, { transform: 'scale(1.15)', opacity: 1 }], { duration: tap.popAt, easing: 'ease-out' });
        burst(r.cx, y, color, tap, tap.popAt);
      },
      // 단어: 스페이스 바에서 풍선 다발이 떠올라 차례로 폭폭폭
      word(r) {
        const mid = (word.count - 1) / 2;
        for (let i = 0; i < word.count; i++)
          floatPop(r.cx + (i - mid) * word.spread, r.cy - word.w * 0.5, word.w, word.rise, word.drift + (i - mid) * 10, 0, word.popAt + i * word.stagger, word);
      },
      // 보내기: 풍선이 한꺼번에 날아올라 리턴 키 쪽(오른쪽)부터 하나도 남김없이 터진다
      send(b) {
        const { balloons, popFrom, popTo } = send;
        for (let i = 0; i < balloons; i++) {
          const w = send.w, u = i / (balloons - 1);
          floatPop(b.w * (1 - (i + 0.5) / balloons), b.keysBottom - w * 0.4, w, send.rise, send.drift, send.delay, popFrom + u * (popTo - popFrom), send);
        }
      },
    };
  },
});
})();
