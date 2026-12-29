/* 번개콩 · "Volt Rush" — sunny yellow soft keys on a dusk-violet board, hot-white return
   몸: 말랑하게 부푼 노란 번개 한 덩어리 / 포인트 소품: 주변에서 튀는 작은 전기 불꽃
   효과: 지그재그 번개와 전기 불꽃이 튄다 */
KKThemes.register({
  id: 'lightning',
  released: '2026-12-24',
  style: {
    '--kk-board-image': `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64' viewBox='0 0 64 64'%3E%3Cg fill='%23ffe24a' fill-opacity='.12'%3E%3Cpath d='M14 6l-6 12h5l-3 10 9-14h-6z'/%3E%3Cpath d='M48 38l-5 10h4l-2 8 7-11h-5z'/%3E%3C/g%3E%3C/svg%3E")`,
  },
  svg: {
    bolt: '<svg viewBox="0 0 20 28"><path fill="currentColor" d="M12 0L1 16h7l-3 12L19 10h-8z"/></svg>',
    zig: '<svg viewBox="0 0 24 40" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M14 1L6 14l10 4-8 13 4 8"/></svg>',
  },

  fx: ({ spawn, arc, R, pal, svg, n: { tap, word, send } }) => ({
    // tap2 (small tap): a small bolt zaps up from the key
    tap2(r) {
      spawn(r.cx + R(-6, 6), r.y, { cls: 'ico', html: svg.bolt, w: 12, h: 17, style: `color:${pal.a};filter:drop-shadow(0 0 4px ${pal.soft})` },
        [{ transform: 'translateY(4px) scale(.5)', opacity: 1 }, { transform: 'translateY(-14px) scale(1.1)', opacity: 1, offset: 0.35 }, { transform: 'translateY(-26px) scale(.8)', opacity: 0 }], { duration: 380 });
      spawn(r.cx, r.cy, { cls: 'dot', w: 4, h: 4, style: `background:${pal.hot};box-shadow:0 0 6px ${pal.a}` },
        arc(R(-22, 22), R(-20, -8), 12, 0, 1, 0.3), { duration: 330 });
    },
    // tap3 (the tap you see): a zig-zag bolt strikes through the key
    tap3(r) {
      spawn(r.cx, r.cy - tap.boltLift, { cls: 'ico', html: svg.zig, w: tap.boltW, h: tap.boltH, style: `color:${pal.hot};filter:drop-shadow(0 0 5px ${pal.a})` },
        [{ transform: 'scaleY(0.2)', opacity: 1 }, { transform: 'scaleY(1)', opacity: 1, offset: 0.25 }, { transform: 'scaleY(1)', opacity: 0, offset: 0.7 }, { transform: 'scaleY(1)', opacity: 0 }], { duration: tap.boltDur });
      for (let i = 0; i < tap.sparks; i++) {
        spawn(r.cx, r.cy, { cls: 'dot', w: tap.sparkSize, h: tap.sparkSize, style: `background:${pal.a};box-shadow:0 0 6px ${pal.a}` },
          arc(tap.reachX, tap.rise, tap.fall, 0, 1, 0.3), { duration: tap.sparkDur });
      }
    },
    // Word: two crossing bolts flash over the space bar
    word(r) {
      [[-1, 0], [1, word.delay]].forEach(([d, delay]) => spawn(r.cx + d * word.gap, r.cy - word.lift, { cls: 'ico', html: svg.zig, w: word.w, h: word.h, style: `color:${d < 0 ? pal.hot : pal.a};filter:drop-shadow(0 0 6px ${pal.a})` },
        [{ transform: `scale(${d * 0.3},0.3) rotate(${d * word.tilt}deg)`, opacity: 0 }, { transform: `scale(${d},1.1) rotate(${d * word.tilt}deg)`, opacity: 1, offset: 0.25 }, { transform: `scale(${d},1) rotate(${d * word.tilt}deg)`, opacity: 0 }], { duration: word.dur, delay }));
    },
    // Send: a flash and a rain of bolts across the board
    send(b) {
      spawn(b.w / 2, b.keysTop + (b.keysBottom - b.keysTop) / 2, { cls: 'ring', w: send.ringSize, h: send.ringSize, style: `--c:${pal.a}` },
        [{ transform: `scale(${send.ringFrom})`, opacity: 1 }, { transform: `scale(${send.ringTo})`, opacity: 0 }], { duration: send.ringDur });
      for (let i = 0; i < send.bolts; i++) {
        spawn(R(send.inset, b.w - send.inset), b.keysTop + send.y, { cls: 'ico', html: svg.zig, w: send.w, h: send.h, style: `color:${i % 2 ? pal.hot : pal.a};filter:drop-shadow(0 0 5px ${pal.a})` },
          [{ transform: 'scaleY(0.2)', opacity: 1 }, { transform: 'scaleY(1)', opacity: 1, offset: 0.3 }, { transform: 'scaleY(1)', opacity: 0 }], { duration: send.boltDur, delay: send.boltDelay });
      }
    },
  }),
});
