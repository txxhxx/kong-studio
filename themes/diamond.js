/* 다이아콩 · "Brilliant Cut" — frosted crystal keys on a cool silver board, ink-black return
   몸: 투명한 브릴리언트 컷 다이아몬드 / 포인트 소품: 없음 (검은 구슬 눈이 유일한 포인트)
   효과: 별빛이 반짝이고 무지개빛 굴절이 번진다 */
KKThemes.register({
  id: 'diamond',
  released: '2026-12-24',
  style: {
    '--kk-board-image': `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='44' height='44' viewBox='0 0 44 44'%3E%3Cpath d='M22 2L42 22L22 42L2 22Z' fill='none' stroke='%238da0bd' stroke-opacity='.18' stroke-width='1.2'/%3E%3Cpath d='M22 12L32 22L22 32L12 22Z' fill='none' stroke='%238da0bd' stroke-opacity='.1' stroke-width='1'/%3E%3C/svg%3E")`,
  },
  svg: {
    star: '<svg viewBox="0 0 20 20"><path fill="currentColor" d="M10 0c.8 6.5 3.5 9.2 10 10-6.5.8-9.2 3.5-10 10-.8-6.5-3.5-9.2-10-10 6.5-.8 9.2-3.5 10-10z"/></svg>',
  },

  fx: ({ spawn, R, pal, svg, pick, n: { tap, word, send } }) => {
    const cols = [pal.a, pal.pink, pal.mint];
    return {
      // tap2 (small tap): a small star glints on the key
      tap2(r) {
        spawn(r.cx + tap.glintX, r.cy + tap.glintY, { cls: 'ico', html: svg.star, w: tap.glintSize, h: tap.glintSize, style: `color:${pal.white};filter:drop-shadow(0 0 4px ${pal.ice})` },
          [{ transform: 'scale(0) rotate(0deg)', opacity: 1 }, { transform: `scale(${tap.glintGrow}) rotate(45deg)`, opacity: 1, offset: 0.4 }, { transform: 'scale(0) rotate(90deg)', opacity: 0 }], { duration: tap.glintDur });
      },
      // tap3 (the tap you see): a ring of prismatic glints
      tap3(r) {
        this.tap2(r);
        for (let i = 0; i < tap.prisms; i++) {
          const a = (i / tap.prisms) * Math.PI * 2 + tap.turn;
          spawn(r.cx, r.cy, { cls: 'ico', html: svg.star, w: tap.prismSize, h: tap.prismSize, style: `color:${cols[i % 3]}` },
            [{ transform: 'translate(0,0) scale(0.2)', opacity: 1 }, { transform: `translate(${Math.cos(a) * tap.midX}px, ${Math.sin(a) * tap.midY}px) scale(1)`, opacity: 1, offset: 0.5 }, { transform: `translate(${Math.cos(a) * tap.endX}px, ${Math.sin(a) * tap.endY}px) scale(0)`, opacity: 0 }], { duration: tap.prismDur });
        }
      },
      // Word: a big sparkle on the space bar
      word(r) {
        spawn(r.cx, r.cy, { cls: 'ico', html: svg.star, w: word.size, h: word.size, style: `color:${pal.white};filter:drop-shadow(0 0 8px ${pal.ice})` },
          [{ transform: 'scale(0) rotate(-30deg)', opacity: 0 }, { transform: 'scale(1) rotate(0deg)', opacity: 1, offset: 0.4 }, { transform: 'scale(0.2) rotate(40deg)', opacity: 0 }], { duration: word.dur });
        [-1, 1].forEach((d, i) => spawn(r.cx + d * word.sideGap, r.cy + (i ? word.rightY : word.leftY), { cls: 'ico', html: svg.star, w: word.sideSize, h: word.sideSize, style: `color:${cols[i + 1]}` },
          [{ transform: 'scale(0)', opacity: 1 }, { transform: 'scale(1)', opacity: 1, offset: 0.4 }, { transform: 'scale(0)', opacity: 0 }], { duration: word.sideDur, delay: word.sideDelay }));
      },
      // Send: a prism sweep crosses the board and glints fall
      send(b) {
        spawn(send.bandX, b.keysTop + (b.keysBottom - b.keysTop) / 2, { cls: 'sweep rainbow', w: send.bandW, h: b.keysBottom - b.keysTop },
          [{ transform: 'translateX(0)', opacity: 1 }, { transform: `translateX(${b.w + send.bandTravel}px)`, opacity: 1 }], { duration: send.bandDur, easing: 'cubic-bezier(.4,0,.2,1)' });
        for (let i = 0; i < send.glints; i++) {
          spawn(R(send.inset, b.w - send.inset), R(b.keysTop, b.keysBottom), { cls: 'ico', html: svg.star, w: send.glintSize, h: send.glintSize, style: `color:${pick(cols)}` },
            [{ transform: 'scale(0)', opacity: 1 }, { transform: 'scale(1)', opacity: 1, offset: 0.4 }, { transform: 'scale(0)', opacity: 0 }], { duration: send.glintDur, delay: send.glintDelay });
        }
      },
    };
  },
});
