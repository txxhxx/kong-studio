/* 도자기콩 · "Blue Willow" — glossy ceramic keys, cobalt legends, willow-wave board */
KKThemes.register({
  id: 'porcelain-vase',
  released: '2026-12-24',
  style: {
    '--kk-board-image': `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='40' viewBox='0 0 80 40'%3E%3Cpath d='M0 30 q10 -12 20 0 t20 0 t20 0 t20 0' fill='none' stroke='%231f3f8f' stroke-opacity='.1' stroke-width='1.4'/%3E%3Cpath d='M0 10 q10 -12 20 0 t20 0 t20 0 t20 0' fill='none' stroke='%231f3f8f' stroke-opacity='.05' stroke-width='1.4'/%3E%3C/svg%3E")`,
  },
  svg: {
    bird: '<svg viewBox="0 0 32 20" fill="currentColor"><path d="M1 9c5-1 9 0 12 3 2-5 7-9 18-10-6 3-9 7-10 11 3 0 6 1 8 3-4 0-8 0-11 2-3-3-9-6-17-9z"/></svg>',
  },

  fx: ({ spawn, pal, svg, n: { tap, word, send } }) => ({
    // tap2 (small tap): a cobalt ink ripple spreads from the key
    tap2(r) {
      spawn(r.cx, r.cy, { cls: 'ring', w: tap.size, h: tap.size, style: `--c:${pal.soft}` },
        [{ transform: `scale(${tap.from})`, opacity: 0.9 }, { transform: `scale(${tap.firstTo})`, opacity: 0 }], { duration: tap.firstDur });
    },
    tap3(r) {
      this.tap2(r);
      spawn(r.cx, r.cy, { cls: 'ring', w: tap.size, h: tap.size, style: `--c:${pal.soft}` },
        [{ transform: `scale(${tap.from})`, opacity: 0.7 }, { transform: `scale(${tap.secondTo})`, opacity: 0 }], { duration: tap.secondDur, delay: tap.secondDelay });
    },
    // Word: the willow-pattern swallows take off from the space bar
    word(r) {
      [[-1, 0], [1, word.delay]].forEach(([dir, delay]) => {
        spawn(r.cx + dir * word.gap, r.y, { cls: 'ico', html: svg.bird, w: word.w, h: word.h, style: `color:${pal.a}` },
          [{ transform: `translate(0,0) scaleX(${dir}) scale(.5)`, opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: `translate(${dir * word.flyX}px,${-word.flyY}px) scaleX(${dir}) scale(1)`, opacity: 0 }], { duration: word.dur, delay });
      });
    },
    // Send: a willow wave washes across
    send(b) {
      spawn(send.x, b.h * send.y, { cls: 'wave', w: send.w, h: send.h },
        [{ transform: 'translateX(0)', opacity: 0.8 }, { transform: `translateX(${send.travel}px)`, opacity: 0.8 }], { duration: send.dur, easing: 'cubic-bezier(.4,0,.2,1)' });
    },
  }),
});
