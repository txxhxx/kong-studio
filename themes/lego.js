/* 블록 · "Brick Party" — 키 하나하나가 스터드 달린 블록: 빨강·노랑·파랑·흰색·초록을 섞은 1×1 글자 키, 검정 기능키, 노랑 스페이스, 빨강 리턴, 뒤가 비치는 Liquid Glass 판
   몸: 빨강·파랑·노랑·흰색 조립 블록 한 덩어리 / 포인트 소품: 없음 (흰 얼굴 블록)
   효과: 작은 블록 조각이 튀어 오르고, 엔터를 치면 블록 벽이 쌓였다 흩어진다
   ※ assets/lego/lego.png 의 스터드에 브랜드 글자가 새겨져 있음 — 그림 교체 권장 */
(() => {
const { bricks, letters, keys } = KKThemes.valuesOf('lego');
// 위에서 살짝 내려다본 스터드 하나: 바닥 그림자 → 옆면(기둥) → 볼록한 윗면 → 테두리 빛. 글자는 새기지 않는다
const svgUrl = (w, h, body) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>${body}</svg>`).replace(/'/g, '%27')}")`;
const stud = (cx, cy, r, d, { hi, top, side, shade }, rim = 0.45) =>
  `<defs><linearGradient id='t' x1='0' y1='0' x2='.35' y2='1'><stop offset='0' stop-color='${hi}'/><stop offset='.55' stop-color='${top}'/></linearGradient>` +
  `<linearGradient id='s' x1='0' x2='1'><stop offset='0' stop-color='${side}'/><stop offset='.3' stop-color='${top}'/><stop offset='.62' stop-color='${side}'/><stop offset='1' stop-color='${shade}'/></linearGradient></defs>` +
  `<ellipse cx='${cx + d * 0.35}' cy='${cy + d * 1.5}' rx='${r + 1.1}' ry='${r}' fill='${shade}' opacity='.7'/>` +
  `<path d='M${cx - r} ${cy}v${d}a${r} ${r} 0 0 0 ${2 * r} 0v${-d}z' fill='url(#s)'/>` +
  `<circle cx='${cx}' cy='${cy}' r='${r}' fill='url(#t)'/>` +
  `<circle cx='${cx}' cy='${cy}' r='${r - 0.5}' fill='none' stroke='#fff' stroke-opacity='${rim}' stroke-width='.9'/>`;
// 키 = 블록 윗면. 'round' 반복이라 글자 키는 스터드 1개, 긴 키는 폭에 맞춰 여러 개가 된다
const brick = (c) => `${svgUrl(33, 42, stud(16.5, 15.2, 12.6, 4.6, c, c.rim))} left top / 33px 100% round no-repeat, linear-gradient(180deg, ${c.top}, ${c.top})`;
const edge = (c) => `inset 0 1px 0 ${c.hi}, inset 1px 0 0 rgba(255,255,255,.18), inset 0 -4px 0 ${c.shade}, 0 2px 3px rgba(0, 0, 0, .38)`;
// 키별 색과 배치는 lego.json의 bricks·letters. 옆·위아래로 같은 색이 붙지 않게 고정해 둔 배치다
const face = (kind, c) => ({ [`--kk-${kind}`]: brick(c), [`--kk-${kind}-fg`]: c.text, [`--kk-${kind}-edge`]: edge(c) });
const keyStyle = (row, i) => { const c = bricks[letters[row][i]]; return { ...face('key', c), '--kk-pop': c.top }; };
// 엔터 효과의 벽: 아랫줄부터, 숫자는 블록의 스터드 수(한 줄 합계 10). 이음매가 위아래로 겹치지 않게 엇갈린다
const WALL = [[3, 4, 3], [2, 3, 3, 2], [4, 2, 4], [2, 3, 3, 2], [3, 4, 3]];
const BRICKS = ['red', 'yellow', 'blue', 'white', 'green'].map((k) => bricks[k]);
const STUD_H = 7;
// 옆에서 본 블록: 위로 솟은 스터드 + 몸통
const wallBrick = (n, u, h, c) => {
  const w = n * u, H = h + STUD_H;
  const studs = Array.from({ length: n }, (_, i) => { const x = (i + 0.2) * u, sw = u * 0.6;
    return `<rect x="${x}" y="0.5" width="${sw}" height="${STUD_H + 2}" rx="2" fill="${c.top}"/><rect x="${x + sw * 0.72}" y="1" width="${sw * 0.28}" height="${STUD_H}" fill="${c.side}"/><rect x="${x + 1}" y="0.8" width="${sw - 2}" height="1.6" rx=".8" fill="${c.hi}"/>`; }).join('');
  return `<svg width="${w}" height="${H}" viewBox="0 0 ${w} ${H}" style="display:block">${studs}<rect x=".5" y="${STUD_H}" width="${w - 1}" height="${h - 0.5}" rx="2.5" fill="${c.top}" stroke="${c.shade}" stroke-opacity=".55"/><rect x="2" y="${STUD_H + 1}" width="${w - 4}" height="2.2" rx="1" fill="${c.hi}"/><rect x="1" y="${H - 5.5}" width="${w - 2}" height="4.5" rx="2" fill="${c.side}"/></svg>`;
};

KKThemes.register({
  id: 'lego',
  released: '2026-12-24',
  style: {
    ...Object.assign({}, ...Object.entries(keys).map(([kind, f]) => face(kind, bricks[f.brick]))),
    '--kk-board-image': 'linear-gradient(180deg, rgba(255,255,255,.2) 0%, rgba(255,255,255,.02) 18%, rgba(255,255,255,0) 80%, rgba(255,255,255,.08) 100%)',
  },
  // 키별 색. keyStyle은 스튜디오의 공유 이미지에서도 쓴다
  keyStyle,
  // 판이 투명하다는 표시. 스튜디오는 이 테마의 키보드 뒤에 배경 화면을 깔아 비침을 보여준다
  glass: true,
  extraCss: `:theme { -webkit-backdrop-filter: blur(2px) saturate(1.25); backdrop-filter: blur(2px) saturate(1.25); border-radius: 26px 26px 18px 18px;
    box-shadow: inset 0 1px 0 rgba(255,255,255,.95), inset 1px 0 0 rgba(255,255,255,.55), inset -1px 0 0 rgba(255,255,255,.55), inset 0 -1px 0 rgba(255,255,255,.5), inset 0 0 10px rgba(255,255,255,.25), 0 -6px 22px rgba(20,30,70,.14); }\n` + letters.map((r, row) => r.map((_, i) =>
    `:theme .kk-row:nth-child(${row + 1}) .letter:nth-child(${i + 1}) { ${Object.entries(keyStyle(row, i)).map(([k, v]) => `${k}: ${v};`).join(' ')} }`).join('\n')).join('\n'),

  fx: ({ spawn, arc, R, pal, pick, n: { tap, word, send } }) => {
    const cols = [pal.red, pal.yellow, pal.blue, pal.white, pal.green];
    const bit = (c) => `background:${c};border-radius:2px;box-shadow:inset 0 -2px 0 rgba(0,0,0,.2), 0 0 0 1px rgba(0,0,0,.18)`;
    return {
      // tap2 (small tap): a small brick pops up and falls back
      tap2(r) {
        spawn(r.cx + R(-8, 8), r.y + 4, { cls: 'chip', w: 9, h: 9, style: bit(pick(cols)) },
          arc(R(-22, 22), R(-30, -18), 22, R(-120, 120), 0.7, 1), { duration: 480 });
      },
      // tap3 (the tap you see): three bricks of different colours
      tap3(r) {
        [-1, 0, 1].forEach((d, i) => spawn(r.cx, r.y + tap.lift, { cls: 'chip', w: tap.size, h: tap.size, style: bit(cols[i]) },
          arc(d * tap.reachX + tap.jitterX, tap.rise, tap.fall, d * tap.spin, 0.7, 1), { duration: tap.dur, delay: i * tap.stagger }));
      },
      // Word: a stud-shaped ring snaps onto the space bar
      word(r) {
        [pal.red, pal.yellow, pal.blue].forEach((c, i) => spawn(r.cx + (i - 1) * word.gap, r.cy, { cls: 'dot', w: word.size, h: word.size, style: `background:${c};box-shadow:inset 0 -3px 0 rgba(0,0,0,.2), 0 0 0 1px rgba(0,0,0,.2)` },
          [{ transform: `translateY(${-word.fallFrom}px) scale(1.2)`, opacity: 0 }, { transform: 'translateY(0) scale(1)', opacity: 1, offset: 0.4 }, { transform: 'translateY(0) scale(1)', opacity: 1, offset: 0.7 }, { transform: `translateY(${word.sink}px) scale(.8)`, opacity: 0 }], { duration: word.dur, delay: i * word.stagger }));
      },
      // Send: 큰 블록이 아랫줄부터 떨어져 벽으로 쌓이고(70~386ms), 한 번에 꾹 눌려 맞물린 뒤(470ms) 와르르 흩어진다.
      // 시간은 lego.json의 effects.send에 있고 sounds.return의 딸깍 소리와 맞춰져 있으니 같이 고친다
      send(b) {
        const T = send.dur, at = (ms) => ms / T;
        const u = b.w / 10, rowH = (b.keysBottom - b.keysTop) / WALL.length, shift = Math.floor(R(0, 5));
        WALL.forEach((row, ri) => {
          let x = 0;
          const y = b.keysBottom - rowH * (ri + 0.5) - STUD_H / 2;
          row.forEach((n, i) => {
            const w = n * u, land = send.land + ri * send.rowStep + i * send.brickStep, start = Math.max(0, land - send.fallTime), side = (x + w / 2) / b.w - 0.5;
            const dx = side * send.spreadX + send.jitterX, rot = side * send.spin + send.jitterSpin;
            spawn(x + w / 2, y, { w, h: rowH + STUD_H, html: wallBrick(n, u, rowH, BRICKS[(ri * 2 + i + shift) % 5]) }, [
              { transform: 'translateY(-150px)', opacity: 0, offset: 0 },
              { transform: 'translateY(-150px)', opacity: 0, offset: at(start), easing: 'cubic-bezier(.5,0,1,.7)' },
              { transform: 'translateY(-90px)', opacity: 1, offset: at(start + (land - start) * 0.45), easing: 'cubic-bezier(.4,.2,1,1)' },
              { transform: 'translateY(0) scaleY(.93)', opacity: 1, offset: at(land), easing: 'ease-out' },
              { transform: 'translateY(0) scaleY(1)', opacity: 1, offset: at(land + 45) },
              { transform: 'translateY(0) scaleY(1)', opacity: 1, offset: at(send.hold), easing: 'ease-in' },
              { transform: `translateY(${2 + ri}px) scaleY(.97)`, opacity: 1, offset: at(send.press), easing: 'ease-out' },
              { transform: 'translateY(0) scaleY(1)', opacity: 1, offset: at(send.burst), easing: 'cubic-bezier(.2,.6,.5,1)' },
              { transform: `translate(${dx * 0.5}px, ${send.apexY}px) rotate(${rot * 0.45}deg)`, opacity: 1, offset: at(send.apex), easing: 'cubic-bezier(.5,0,.9,.6)' },
              { transform: `translate(${dx}px, ${send.drop}px) rotate(${rot}deg) scale(.85)`, opacity: 0, offset: 1 },
            ], { duration: T, easing: 'linear' });
            x += w;
          });
        });
      },
    };
  },
});
})();
