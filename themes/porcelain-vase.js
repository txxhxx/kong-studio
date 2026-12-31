/* 밍 · "Blue Willow" — glossy ceramic keys, cobalt legends, willow-wave board
   Send turns the keyboard itself into porcelain: from the return key outwards every key becomes a glazed tile, and together
   the tiles show one blue-and-white Blue Willow landscape. A gleam runs over the glaze and two swallows leave the painting.
   The painting is assets/porcelain-vase/porcelain-vase-mural.jpg, drawn by tools/mural/porcelain-vase.mjs. */
{
const MURAL = KKThemes.asset('porcelain-vase', 'porcelain-vase-mural.jpg');
if (typeof Image !== 'undefined') new Image().src = MURAL;   // ready before the first return
const soft = (t) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };

KKThemes.register({
  id: 'porcelain-vase',
  released: '2026-12-24',
  style: {
    '--kk-board-image': `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='40' viewBox='0 0 80 40'%3E%3Cpath d='M0 30 q10 -12 20 0 t20 0 t20 0 t20 0' fill='none' stroke='%231f3f8f' stroke-opacity='.1' stroke-width='1.4'/%3E%3Cpath d='M0 10 q10 -12 20 0 t20 0 t20 0 t20 0' fill='none' stroke='%231f3f8f' stroke-opacity='.05' stroke-width='1.4'/%3E%3C/svg%3E")`,
  },
  // A tile: the painting under a glaze that is brighter at the top and pools darker at the rim
  extraCss: `.kk-fx .kk-tile { border-radius: var(--kk-radius); background: linear-gradient(180deg, #ffffff80, #ffffff14 38%, #ffffff00 60%, #1f3f8f1f), url("${MURAL}"); background-repeat: no-repeat;
  box-shadow: inset 0 1px 0 #ffffffe6, inset 0 0 0 1px #1f3f8f4d, 0 1px 2px #1f3f8f59; }`,
  svg: {
    swallow: '<svg viewBox="0 0 64 44"><path d="M2 20C10 14 18 14 25 17C28 8 38 2 54 1C46 7 42 13 40 20C46 21 51 25 62 24C54 29 48 30 43 29C48 33 52 38 60 42C49 41 39 36 33 29C24 30 14 27 9 23Z" fill="#17398f"/><path d="M9 23C14 22 20 22 25 25C21 28 14 27 9 23Z" fill="#eef3fc"/><path d="M27 17C31 11 38 6 47 4" fill="none" stroke="#7fa0dd" stroke-width="1.5" stroke-linecap="round"/><circle cx="9" cy="19" r="1.3" fill="#fff"/></svg>',
    bird: '<svg viewBox="0 0 32 20" fill="currentColor"><path d="M1 9c5-1 9 0 12 3 2-5 7-9 18-10-6 3-9 7-10 11 3 0 6 1 8 3-4 0-8 0-11 2-3-3-9-6-17-9z"/></svg>',
  },

  fx: ({ spawn, keys, rectOf, pal, svg, n: { tap, word, send } }) => ({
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
    // Send: the keys are fired into one porcelain painting
    send(b) {
      const tiles = [...keys()].map(rectOf).filter((q) => q.w && q.y >= b.keysTop - 1 && q.y + q.h <= b.keysBottom + 1);
      if (!tiles.length) return;
      const top = Math.min(...tiles.map((q) => q.y)), bottom = Math.max(...tiles.map((q) => q.y + q.h)), h = bottom - top;
      const start = tiles[tiles.length - 1];   // the return key
      const far = Math.max(...tiles.map((q) => Math.hypot(q.cx - start.cx, q.cy - start.cy)));
      // The same painting, faint, in the gaps between the keys so the picture holds together
      spawn(b.w / 2, top + h / 2, { w: b.w, h, style: `background:url("${MURAL}") 0 0/100% 100%` },
        [{ opacity: 0 }, { opacity: send.ground, offset: 0.35 }, { opacity: send.ground, offset: 0.62 }, { opacity: 0 }], { duration: send.end - send.groundDelay, delay: send.groundDelay, easing: 'linear' });
      for (const q of tiles) {
        const d = Math.hypot(q.cx - start.cx, q.cy - start.cy) / far, delay = d * send.spread, life = send.stay + d * (send.end - send.stay) - delay;
        spawn(q.cx, q.cy, { cls: 'kk-tile', w: q.w, h: q.h, style: `background-size:100% 100%,${b.w}px ${h}px;background-position:0 0,${-q.x}px ${top - q.y}px` }, [
          { transform: `scale(${send.from})`, opacity: 0 },
          { transform: 'scale(1)', opacity: 1, offset: send.rise / life },
          { transform: 'scale(1)', opacity: 1, offset: 1 - send.fade / life },
          { transform: 'scale(1)', opacity: 0 },
        ], { duration: life, delay, easing: 'linear' });
      }
      // Light sliding over the glaze: a wide band and a thin one behind it
      for (const [w, gap, o] of [[send.gleamW, 0, 0.9], [send.gleamW * 0.22, send.gleamW * 0.8, 0.7]]) {
        const x = (v) => `translateX(${v - gap}px) skewX(${-send.tilt}deg)`;
        spawn(0, top + h / 2, { w, h, style: 'background:linear-gradient(90deg,transparent,#ffffffd9 45%,#ffffffd9 55%,transparent)' },
          [{ transform: x(-send.gleamW), opacity: o }, { transform: x(b.w + send.gleamW * 2), opacity: o }], { duration: send.gleamDur, delay: send.gleamDelay, easing: 'cubic-bezier(.45,0,.4,1)' });
      }
      // Swallows cross the sky of the painting, wings beating
      for (const [i, size] of [send.bird, send.bird * 0.72].entries()) {
        const x0 = b.w * (0.72 + i * 0.07), y0 = top + h * (0.40 - i * 0.12), frames = [];
        for (let k = 0; k <= 14; k++) {
          const t = k / 14, x = -b.w * 0.62 * t, y = -h * (0.42 * t - 0.16 * Math.sin(Math.PI * t));
          frames.push({ offset: t, transform: `translate(${x}px,${y}px) rotate(${8 - 16 * t}deg) scale(1,${0.72 + 0.28 * Math.cos(t * 19 + i * 2)})`, opacity: soft(t / 0.15) * (1 - soft((t - 0.8) / 0.2)) });
        }
        spawn(x0, y0, { cls: 'ico', html: svg.swallow, w: size, h: size * 0.69 }, frames, { duration: send.birdDur, delay: send.birdDelay + i * 40, easing: 'linear' });
      }
    },
  }),
});
}
