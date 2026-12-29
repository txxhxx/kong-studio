/* 모찌콩 · "Soft Mochi" — 딸기 찹쌀떡
   컨셉: 갓 빚어 아래로 살짝 퍼진 말랑한 딸기 찹쌀떡
   재질: 빛이 은은하게 스미는 흰 떡 + 고운 쌀가루. 흰 키는 떡, 판은 쌀가루를 뿌린 따뜻한 흰색
   포인트 소품: 위로 빼꼼 나온 딸기 하나 → 리턴 키와 accent의 딸기색
   효과: 앞에 누른 키에서 떡이 쭈욱 늘어나 따라오고, 쌀가루가 폴폴 날린다 */
(function () {
const PAL = KKThemes.valuesOf('mochi').palette;
KKThemes.register({
  id: 'mochi',
  released: '2026-12-29',
  style: {
    // 판 무늬: 흩뿌린 쌀가루와 작은 찹쌀떡
    '--kk-board-image': `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='92' height='92' viewBox='0 0 76 76'%3E%3Cg fill='%23ffffff'%3E%3Cg opacity='.75'%3E%3Cpath d='M9 22c0-6 4-10 9.5-10s9.5 4 9.5 10c0 3-3 4-9.5 4s-9.5-1-9.5-4z'/%3E%3Cpath d='M48 60c0-5 3.4-8.4 8-8.4s8 3.4 8 8.4c0 2.6-2.6 3.4-8 3.4s-8-.8-8-3.4z'/%3E%3C/g%3E%3Cg opacity='.95'%3E%3Ccircle cx='50' cy='14' r='1.6'/%3E%3Ccircle cx='62' cy='28' r='1'/%3E%3Ccircle cx='38' cy='36' r='1.3'/%3E%3Ccircle cx='14' cy='48' r='1.5'/%3E%3Ccircle cx='28' cy='66' r='1'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
  },
  svg: {
    // 가운데가 잘록하게 늘어난 떡
    pull: `<svg viewBox="0 0 100 24" preserveAspectRatio="none" width="100%" height="100%"><path d="M2 12C2 3 8 1 15 3c12 3 22 4 35 4s23-1 35-4c7-2 13 0 13 9s-6 11-13 9c-12-3-22-4-35-4s-23 1-35 4c-7 2-13 0-13-9z" fill="${PAL.pull}" stroke="${PAL.edge}" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg>`,
    mochi: '<svg viewBox="0 0 46 38"><path d="M15 15C16 7 20 2 24 2s8 5 9 13z" fill="#d5303f"/><g fill="#ffd98a"><circle cx="21" cy="9" r=".8"/><circle cx="26" cy="7.5" r=".8"/><circle cx="24" cy="11.5" r=".8"/><circle cx="29" cy="11.5" r=".8"/></g>' +
      '<path d="M2 27c0-9 9-15 21-15s21 6 21 15c0 7-8 9.5-21 9.5S2 34 2 27z" fill="#fff" stroke="' + PAL.edge + '" stroke-width="1"/><g fill="#3a0f17"><circle cx="16.5" cy="25" r="1.5"/><circle cx="29.5" cy="25" r="1.5"/></g><path d="M20.8 26.5q2.2 2.2 4.4 0" fill="none" stroke="#3a0f17" stroke-width="1.2" stroke-linecap="round"/></svg>',
  },

  fx: ({ spawn, arc, nudgeKey, pick, pal, svg, n: { tap, word, send } }) => {
    // 쌀가루 한 톨. 흰 키 위에서도 보이게 살짝 짙은 흰색과 섞는다
    const flour = (size) => ({ cls: 'dot', w: size, h: size, style: `background:${pick([pal.flour, pal.flour, pal.blush])};box-shadow:0 0 0 .5px ${pal.edge}` });
    // 바닥에 눌렸다가 튀어 올라 다시 말랑하게 내려앉는 움직임.
    // 기본 이징(OUT)은 앞부분이 너무 빨라 튀는 게 안 보이므로 쓰는 쪽에서 linear로 건다
    const hop = (h) => [
      { transform: 'translateY(0) scale(.5,.2)', opacity: 0 },
      { transform: 'translateY(0) scale(1.22,.72)', opacity: 1, offset: 0.16 },
      { transform: `translateY(${-h}px) scale(.88,1.14)`, opacity: 1, offset: 0.42 },
      { transform: 'translateY(0) scale(1.18,.78)', opacity: 1, offset: 0.68 },
      { transform: 'translateY(0) scale(.97,1.04)', opacity: 1, offset: 0.82 },
      { transform: 'translateY(0) scale(1,1)', opacity: 0 },
    ];
    return {
      // 작은 효과: 쌀가루가 폴폴
      tap2(r) {
        for (let i = 0; i < tap.puffs; i++) spawn(r.cx, r.y + tap.lift, flour(tap.size), arc(tap.reachX, -tap.rise, tap.fall), { duration: tap.dur });
      },
      tap3(r, prev, node) {
        nudgeKey(node);
        // 앞에 누른 키가 가까우면 떡이 늘어나 따라온다
        if (prev) {
          const dx = r.cx - prev.x, dy = r.cy - prev.y, d = Math.hypot(dx, dy);
          if (d > 8 && d <= tap.maxPull) {
            const at = `rotate(${Math.atan2(dy, dx) * 57.296}deg)`;
            // 앞 키 쪽 끝을 붙잡고 늘어났다가, 지금 키 쪽으로 딸려 온다
            const x = (s) => `translate(${dx * s}px,${dy * s}px) ${at}`;
            spawn(prev.x + dx / 2, prev.y + dy / 2, { cls: 'ico', html: svg.pull, w: d + tap.pullH, h: tap.pullH },
              [{ transform: `${x(-0.4)} scale(.2,1)`, opacity: 0.9 }, { transform: `${x(0)} scale(1,1)`, opacity: 0.95, offset: 0.35 }, { transform: `${x(0.05)} scale(.9,${tap.thin})`, opacity: 0.9, offset: 0.6 }, { transform: `${x(0.45)} scale(.1,.6)`, opacity: 0 }],
              { duration: tap.pullDur, easing: 'ease-out' });
          }
        }
        // 키 윗변에서 말랑한 떡 한 점이 볼록
        spawn(r.cx, r.y + tap.lift, { cls: 'dot', w: tap.blobW, h: tap.blobH, style: `background:${pal.dough};box-shadow:0 0 0 1px ${pal.edge}` },
          [{ transform: 'scale(.4,.2)', opacity: 0.95 }, { transform: 'translateY(-6px) scale(.8,1.1)', opacity: 0.95, offset: 0.35 }, { transform: 'translateY(0) scale(1.15,.5)', opacity: 0 }], { duration: tap.blobDur, easing: 'ease-out' });
        this.tap2(r);
      },
      // 단어: 미니 모찌가 스페이스 바에서 퐁 튄다
      word(r) {
        spawn(r.cx, r.cy - word.lift, { cls: 'ico', html: svg.mochi, w: word.w, h: word.h, style: 'transform-origin:50% 100%' }, hop(word.hop), { duration: word.dur, easing: 'linear' });
        for (let i = 0; i < word.puffs; i++) spawn(r.cx, r.cy + word.h / 2 - word.lift, flour(word.size), arc(word.reachX, -word.rise, word.fall), { duration: word.puffDur, delay: word.puffDelay });
      },
      // 보내기: 모찌들이 왼쪽부터 차례로 튀고, 쌀가루가 눈처럼 내린다
      send(b) {
        for (let i = 0; i < send.flakes; i++) {
          spawn(send.x, send.y, flour(send.size),
            [{ transform: 'translate(0,0)', opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: `translate(${send.driftX}px,${send.drop}px)`, opacity: 0 }],
            { duration: send.flakeDur, delay: send.flakeDelay, easing: 'cubic-bezier(.3,.1,.6,1)' });
        }
        for (let i = 0; i < send.mochis; i++) {
          spawn(b.w * (i + 0.5) / send.mochis, b.keysBottom - send.h / 2, { cls: 'ico', html: svg.mochi, w: send.w, h: send.h, style: 'transform-origin:50% 100%' },
            hop(send.hop), { duration: send.dur, delay: i * send.stagger, easing: 'linear' });
        }
      },
    };
  },
});
})();
