/* 블록콩 · "Brick Party" — 키 하나하나가 스터드 달린 블록: 빨강·노랑·파랑·흰색·초록을 섞은 1×1 글자 키, 검정 기능키, 노랑 스페이스, 빨강 리턴, 뒤가 비치는 Liquid Glass 판
   몸: 빨강·파랑·노랑·흰색 조립 블록 한 덩어리 / 포인트 소품: 없음 (흰 얼굴 블록)
   효과: 작은 블록 조각이 튀어 오르고, 엔터를 치면 블록 벽이 쌓였다 흩어진다
   ※ assets/lego.png 의 스터드에 브랜드 글자가 새겨져 있음 — 그림 교체 권장 */
(() => {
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
const YELLOW = { hi: '#ffe45c', top: '#fccb0a', side: '#dba600', shade: '#a87900' };
const BLUE = { hi: '#3d8be6', top: '#0a5fc4', side: '#064a9e', shade: '#033270', rim: 0.25 };
const RED = { hi: '#ff5a49', top: '#da1f12', side: '#ab130a', shade: '#780a04', rim: 0.25 };
const WHITE = { hi: '#ffffff', top: '#f4f4f1', side: '#d3d5d4', shade: '#9ba0a2' };
const GREEN = { hi: '#35ab58', top: '#00812a', side: '#00641f', shade: '#004314', rim: 0.25 };
const BLACK = { hi: '#565c61', top: '#2a2e32', side: '#1b1e21', shade: '#0a0b0c', rim: 0.2 };
// 글자 키 색 배치 (줄마다 왼쪽부터). 옆·위아래로 같은 색이 붙지 않게 고정해 둔다
const INK = '#1b1400';
const C = { R: [RED, '#ffffff'], Y: [YELLOW, INK], B: [BLUE, '#ffffff'], W: [WHITE, INK], G: [GREEN, '#ffffff'] };
const MIX = ['RYBWGRYBWR', 'BGRYWBGRY', 'WBGRYWB'];
const keyStyle = (row, i) => {
  const [c, fg] = C[MIX[row][i]];
  return { '--kk-key': brick(c), '--kk-key-fg': fg, '--kk-key-edge': edge(c), '--kk-pop': c.top };
};
// 엔터 효과의 벽: 아랫줄부터, 숫자는 블록의 스터드 수(한 줄 합계 10). 이음매가 위아래로 겹치지 않게 엇갈린다
const WALL = [[3, 4, 3], [2, 3, 3, 2], [4, 2, 4], [2, 3, 3, 2], [3, 4, 3]];
const BRICKS = [RED, YELLOW, BLUE, WHITE, GREEN];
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
  name: 'Brick Party',
  fxNames: ['Snap', 'Build up'],
  character: {
    name: '블록콩', en: 'Brick', label: '조립 블록', rarity: '일반', art: 'assets/lego.png',
    material: '매끈한 ABS 조립 블록(빨강·파랑·노랑·흰색), 포인트 소품 없음',
    prompt: 'A small cute creature whose whole body is a single cube built from interlocking toy bricks in red, blue, yellow and white, made of smooth satin ABS plastic with crisp edges. One-piece cube silhouette, slightly asymmetric, a white brick plate as the face, no limbs. Two tiny glossy dark brown bead eyes, a tiny simple smile. Plain studs with no lettering. Hand-sculpted high-end 3D character, physically based materials, soft studio lighting with large softbox and gentle rim light, three-quarter view, full body, centered, isolated on a transparent background, no text, no logo, no border.',
  },

  style: {
    '--kk-board': 'rgba(255, 255, 255, 0.05)',
    '--kk-board-image': 'linear-gradient(180deg, rgba(255,255,255,.2) 0%, rgba(255,255,255,.02) 18%, rgba(255,255,255,0) 80%, rgba(255,255,255,.08) 100%)',
    '--kk-key': brick(YELLOW),
    '--kk-key-fg': INK,
    '--kk-key-edge': edge(YELLOW),
    '--kk-mod': brick(BLACK),
    '--kk-mod-fg': '#ffffff',
    '--kk-mod-edge': edge(BLACK),
    '--kk-ret': brick(RED),
    '--kk-ret-fg': '#ffffff',
    '--kk-ret-edge': edge(RED),
    '--kk-legend-shift': '10px', // 글자를 스터드 윗면 한가운데로
    '--kk-radius': '3px',
    '--kk-pop': YELLOW.top,
    '--kk-bar-fg': '#05131d',
    '--kk-bar-div': 'rgba(5, 19, 29, 0.25)',
    '--kk-icon': '#05131d',
    '--kk-accent': RED.top,
  },
  // 키별 색. keyStyle은 스튜디오의 공유 이미지에서도 쓴다
  keyStyle,
  // 판이 투명하다는 표시. 스튜디오는 이 테마의 키보드 뒤에 배경 화면을 깔아 비침을 보여준다
  glass: true,
  extraCss: `:theme { -webkit-backdrop-filter: blur(2px) saturate(1.25); backdrop-filter: blur(2px) saturate(1.25); border-radius: 26px 26px 18px 18px;
    box-shadow: inset 0 1px 0 rgba(255,255,255,.95), inset 1px 0 0 rgba(255,255,255,.55), inset -1px 0 0 rgba(255,255,255,.55), inset 0 -1px 0 rgba(255,255,255,.5), inset 0 0 10px rgba(255,255,255,.25), 0 -6px 22px rgba(20,30,70,.14); }\n` + MIX.map((r, row) => [...r].map((_, i) =>
    `:theme .kk-row:nth-child(${row + 1}) .letter:nth-child(${i + 1}) { ${Object.entries(keyStyle(row, i)).map(([k, v]) => `${k}: ${v};`).join(' ')} }`).join('\n')).join('\n'),
  press: '#ffffff',
  pal: { red: RED.top, blue: BLUE.top, yellow: YELLOW.top, white: '#ffffff', green: GREEN.top },
  svg: {},

  fx: ({ spawn, arc, R, pal, pick }) => {
    const cols = [RED.top, YELLOW.top, BLUE.top, '#ffffff', GREEN.top];
    const bit = (c) => `background:${c};border-radius:2px;box-shadow:inset 0 -2px 0 rgba(0,0,0,.2), 0 0 0 1px rgba(0,0,0,.18)`;
    return {
      // Lv.2: a small brick pops up and falls back
      tap2(r) {
        spawn(r.cx + R(-8, 8), r.y + 4, { cls: 'chip', w: 9, h: 9, style: bit(pick(cols)) },
          arc(R(-22, 22), R(-30, -18), 22, R(-120, 120), 0.7, 1), { duration: 480 });
      },
      // Lv.3: three bricks of different colours
      tap3(r) {
        [-1, 0, 1].forEach((d, i) => spawn(r.cx, r.y + 4, { cls: 'chip', w: 10, h: 10, style: bit(cols[i]) },
          arc(d * 26 + R(-6, 6), R(-36, -22), 24, d * 140, 0.7, 1), { duration: R(440, 500), delay: i * 20 }));
      },
      // Word: a stud-shaped ring snaps onto the space bar
      word(r) {
        [RED.top, YELLOW.top, BLUE.top].forEach((c, i) => spawn(r.cx + (i - 1) * 26, r.cy, { cls: 'dot', w: 16, h: 16, style: `background:${c};box-shadow:inset 0 -3px 0 rgba(0,0,0,.2), 0 0 0 1px rgba(0,0,0,.2)` },
          [{ transform: 'translateY(-34px) scale(1.2)', opacity: 0 }, { transform: 'translateY(0) scale(1)', opacity: 1, offset: 0.4 }, { transform: 'translateY(0) scale(1)', opacity: 1, offset: 0.7 }, { transform: 'translateY(6px) scale(.8)', opacity: 0 }], { duration: 640, delay: i * 30 }));
      },
      // Send: 큰 블록이 아랫줄부터 떨어져 벽으로 쌓이고(70~386ms), 한 번에 꾹 눌려 맞물린 뒤(470ms) 와르르 흩어진다.
      // 시간은 아래 sound.return의 딸깍 소리와 맞춰져 있으니 같이 고친다
      send(b) {
        const T = 900, at = (ms) => ms / T;
        const u = b.w / 10, rowH = (b.keysBottom - b.keysTop) / WALL.length, shift = Math.floor(R(0, 5));
        WALL.forEach((row, ri) => {
          let x = 0;
          const y = b.keysBottom - rowH * (ri + 0.5) - STUD_H / 2;
          row.forEach((n, i) => {
            const w = n * u, land = 70 + ri * 70 + i * 12, start = Math.max(0, land - 170), side = (x + w / 2) / b.w - 0.5;
            const dx = side * 150 + R(-20, 20), rot = side * 70 + R(-18, 18);
            spawn(x + w / 2, y, { w, h: rowH + STUD_H, html: wallBrick(n, u, rowH, BRICKS[(ri * 2 + i + shift) % 5]) }, [
              { transform: 'translateY(-150px)', opacity: 0, offset: 0 },
              { transform: 'translateY(-150px)', opacity: 0, offset: at(start), easing: 'cubic-bezier(.5,0,1,.7)' },
              { transform: 'translateY(-90px)', opacity: 1, offset: at(start + (land - start) * 0.45), easing: 'cubic-bezier(.4,.2,1,1)' },
              { transform: 'translateY(0) scaleY(.93)', opacity: 1, offset: at(land), easing: 'ease-out' },
              { transform: 'translateY(0) scaleY(1)', opacity: 1, offset: at(land + 45) },
              { transform: 'translateY(0) scaleY(1)', opacity: 1, offset: at(450), easing: 'ease-in' },
              { transform: `translateY(${2 + ri}px) scaleY(.97)`, opacity: 1, offset: at(470), easing: 'ease-out' },
              { transform: 'translateY(0) scaleY(1)', opacity: 1, offset: at(530), easing: 'cubic-bezier(.2,.6,.5,1)' },
              { transform: `translate(${dx * 0.5}px, ${R(-34, -14)}px) rotate(${rot * 0.45}deg)`, opacity: 1, offset: at(680), easing: 'cubic-bezier(.5,0,.9,.6)' },
              { transform: `translate(${dx}px, ${R(90, 150)}px) rotate(${rot}deg) scale(.85)`, opacity: 0, offset: 1 },
            ], { duration: T, easing: 'linear' });
            x += w;
          });
        });
      },
    };
  },

  // 블록이 끼워지는 소리: 스터드가 닿는 '틱' → 꽉 물리는 '딱' + 속이 빈 플라스틱의 짧은 울림. 멜로디는 쓰지 않는다
  sound: ({ tone, noise, jitter }) => {
    // t: 시작(초), p: 음높이 배율(작은 블록일수록 높다), v: 세기
    const snap = (t = 0, p = 1, v = 1) => {
      const k = jitter(p, 0.06);
      noise({ filter: 'highpass', f: 5200, t, dur: 0.008, vol: 0.22 * v });
      noise({ f: 3100 * k, q: 2.2, t: t + 0.014, dur: 0.018, vol: 0.6 * v });
      tone({ type: 'triangle', f: 1240 * k, glide: 980 * k, t: t + 0.014, dur: 0.026, vol: 0.26 * v, attack: 0.001 });
      tone({ f: 520 * k, glide: 330 * k, t: t + 0.015, dur: 0.042, vol: 0.32 * v, attack: 0.001 });
    };
    // 큰 판을 손바닥으로 눌러 한꺼번에 맞물리는 '철컥'
    const clunk = (t) => {
      snap(t, 0.62, 1);
      snap(t + 0.022, 0.8, 0.6);
      tone({ f: 190, glide: 95, t: t + 0.012, dur: 0.11, vol: 0.55 });
      noise({ filter: 'lowpass', f: 900, t: t + 0.012, dur: 0.05, vol: 0.4 });
    };
    // 블록 더미가 와르르 흩어지는 소리
    const spill = (t, n, len) => { for (let i = 0; i < n; i++) snap(t + (i / n) * len + Math.random() * 0.02, 0.9 + Math.random() * 0.8, 0.34 * (1 - i / n / 1.6)); };
    return {
      letter: () => snap(),
      space: () => { snap(0, 0.66, 1); snap(0.038, 0.78, 0.6); },
      // 블록을 떼어낼 때: 살짝 당겨지다 '톡'
      delete: () => { tone({ f: jitter(300), glide: 760, dur: 0.034, vol: 0.28 }); noise({ f: jitter(2300), q: 1.8, t: 0.028, dur: 0.02, vol: 0.5 }); },
      mod: () => snap(0, 1.35, 0.7),
      // send 효과와 같은 박자: 다섯 줄이 쌓이고 470ms에 철컥, 530ms부터 와르르
      return: () => { [0, 1, 2, 3, 4].forEach((i) => snap(0.056 + i * 0.07, 0.72 + i * 0.1, 0.8)); clunk(0.456); spill(0.56, 7, 0.26); },
      levelup: () => { [0, 1, 2, 3, 4].forEach((i) => snap(0.056 + i * 0.07, 0.8 + i * 0.14, 0.85)); clunk(0.456); snap(0.53, 1.5, 0.7); spill(0.6, 9, 0.3); },
    };
  },
});
})();
