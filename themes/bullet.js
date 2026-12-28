/* 총알콩 · "Brass Rounds" — 블랙·실버 리볼버 키보드에 총알 구멍이 뚫리고 노란 탄피가 비처럼 쏟아진다
   몸: 솔질한 황동 탄피 / 포인트 소품: 구리빛 탄두
   효과: 누른 키 한가운데에 총알 구멍이 뻥 뚫린다(날아오는 총알은 보이지 않는다).
         스페이스는 6발 연사이고, 이때 노란 탄피가 판 위쪽에서 비처럼 쏟아진다.
         리턴은 리볼버 장전: 실린더가 열리고 6발이 채워진 뒤 돌면서 철컥 닫힌다.
         박자(SPACE, LOAD)는 효과와 소리가 같이 쓴다 */
(function () {
const SPACE = { n: 6, gap: 48 };  // 스페이스 연사: 발 수, 발 사이 간격(ms)
// 리턴 장전(ms): 실린더 열림 open~opened, 한 발씩 load + gap*i에 들어감, close~lock 동안 돌면서 닫힘, out부터 사라짐
const LOAD = { open: 50, opened: 170, load: 215, gap: 45, close: 480, lock: 690, out: 820, end: 940 };

// 관통한 구멍: 갈라진 금, 안쪽으로 말려 들어간 쇠 테두리, 뒤가 뚫린 검은 구멍
const HOLE = `<svg viewBox="-16 -16 32 32"><path d="M0 0L-14-6M0 0L-8 13M0 0L13 9M0 0L14-7M0 0L-2-15" stroke="#07080a" stroke-width="2.4" stroke-linecap="round"/><path d="M0 0L-14-6M0 0L-8 13M0 0L13 9M0 0L14-7M0 0L-2-15" stroke="#dfe3ea" stroke-width=".9" stroke-linecap="round"/>
  <path d="M-10-2L-7-8-1-9 5-10 8-4 10 1 7 7 1 10-5 8-9 5Z" fill="#f4f6fa" stroke="#3a3d45" stroke-width=".8"/>
  <path d="M-8-1L-5-6 0-7 4-7 6-3 8 1 5 5 1 8-4 6-7 4Z" fill="#7c828e"/>
  <path d="M-6.6 0L-4-4.4 0-5.6 4-5 5-2 6.4 1 4 4.4 0 6.4-4 4.8Z" fill="#000"/></svg>`;
// 총구 불꽃처럼 번쩍이는 불똥
const SPARK = `<svg viewBox="-16 -16 32 32"><path d="M0-15L3-5 12-10 6-1 15 3 5 5 6 14 0 7-7 13-5 4-15 2-6-2-11-11-3-5Z" fill="#ffb52e"/><path d="M0-8L2-2 8 0 2 2 0 8-2 2-8 0-2-2Z" fill="#fffbe0"/></svg>`;
// 노란 탄피: 좁은 목, 몸통, 바닥 테
const CASING = `<svg viewBox="0 0 12 26"><path d="M3.5 1H8.5V6L10.5 9.5V22H1.5V9.5L3.5 6Z" fill="#ffd02e" stroke="#7d5600" stroke-width="1"/>
  <path d="M4.6 2V6.4L3 9.8V21H5V2Z" fill="#fff3a6"/><path d="M8.2 9V21.5H10V9.8Z" fill="#d99a0b"/>
  <ellipse cx="6" cy="1.6" rx="2.4" ry="1" fill="#4a3300"/><rect x="1" y="22.5" width="10" height="2.8" rx=".8" fill="#f2b61c" stroke="#7d5600" stroke-width=".9"/></svg>`;

// 리볼버 실린더(뒤에서 본 모습). 약실 6개, 사이사이 홈, 가운데 별 모양 축
const at6 = (i, rad) => { const t = ((i * 60 - 90) * Math.PI) / 180; return [(Math.cos(t) * rad).toFixed(2), (Math.sin(t) * rad).toFixed(2)]; };
const six = (fn) => [0, 1, 2, 3, 4, 5].map(fn).join('');
// 바깥 원(반지름 48)을 약실 사이마다 반지름 8로 파낸 윤곽. 0.151 = 홈이 차지하는 각도의 절반(9.07°)/60°
const FLUTED = 'M' + six((i) => `${i ? 'L' : ''}${at6(i - 0.5 + 0.151, 48)}A48 48 0 0 1 ${at6(i + 0.5 - 0.151, 48)}A8 8 0 0 0 ${at6(i + 0.5 + 0.151, 48)}`) + 'Z';
const CYLINDER = `<svg viewBox="-50 -50 100 100"><defs><linearGradient id="kk-cyl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="#b4b9c4"/><stop offset=".5" stop-color="#f1f3f7"/><stop offset=".72" stop-color="#7d838f"/><stop offset="1" stop-color="#d5d9e1"/></linearGradient></defs>
  <path d="${FLUTED}" fill="url(#kk-cyl)" stroke="#1c1e24" stroke-width="1.4" stroke-linejoin="round"/>
  ${six((i) => { const [x, y] = at6(i, 28); return `<circle cx="${x}" cy="${y}" r="11.6" fill="#050608" stroke="#5b606b" stroke-width="1.4"/><path d="M${x - 8} ${+y + 6}A10 10 0 0 0 ${+x + 8} ${+y + 6}" fill="none" stroke="#8d93a0" stroke-width="1"/>`; })}
  <circle r="10" fill="#8b909c" stroke="#33363e" stroke-width="1"/>${six((i) => `<path d="M0-9L2.4-3H-2.4Z" fill="#3c4049" transform="rotate(${i * 60})"/>`)}<circle r="3.4" fill="#e9ecf2" stroke="#33363e" stroke-width=".8"/></svg>`;
// i번 약실에 들어간 총알의 노란 바닥. 실린더와 같은 크기의 그림이라 같은 움직임을 주면 함께 돈다
const ROUND = (i) => { const [x, y] = at6(i, 28); return `<svg viewBox="-50 -50 100 100"><g transform="translate(${x} ${y})"><circle r="11" fill="#ffd02e" stroke="#7d5600" stroke-width="1.2"/>
  <path d="M-7.6-5A9 9 0 0 1 5-7.6" fill="none" stroke="#fff6bf" stroke-width="1.8" stroke-linecap="round"/><circle r="7.4" fill="none" stroke="#b98508" stroke-width="1"/><circle r="4" fill="#d98a5f" stroke="#7a3819" stroke-width="1"/></g></svg>`; };
// 리볼버 몸통(뒤에서 본 모습): 실린더가 들어가는 창, 위쪽 가늠자와 공이치기, 아래쪽 손잡이
const FRAME = `<svg viewBox="-60 -75 120 170"><path d="M-20-62H-9V-70H-4V-64H4V-70H9V-62H20Q56-54 56-16V18Q56 48 26 56L30 92H-30L-26 56Q-56 48-56 18V-16Q-56-54-20-62Z" fill="#31343b" stroke="#aab0bc" stroke-width="1.4"/>
  <path d="M-18-59H18Q52-51 53-18" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.2"/><path d="M-23 59H23L26 92H-26Z" fill="#1a1b20"/><path d="M-22 66L24 88M-23 78L10 92M22 62L-24 86M23 74L-8 92" stroke="#fff" stroke-opacity=".13"/>
  <circle r="50.5" fill="#08090b" stroke="#6d727e" stroke-width="1.2"/><circle r="5" fill="#4a4e58"/></svg>`;

KKThemes.register({
  id: 'bullet',
  name: 'Brass Rounds',
  fxNames: ['Shell rain', 'Bullet holes'],
  character: {
    name: '총알콩', en: 'Slug', label: '황동 탄피', rarity: '일반', art: 'assets/bullet.png',
    material: '솔질한 황동 탄피 한 덩어리, 포인트 소품은 구리빛 탄두',
    prompt: 'A small cute creature whose whole body is a single brass cartridge casing, made of brushed polished brass with fine micro scratches. One-piece rounded silhouette, slightly asymmetric, body and face are the same shape, no separate head. Two tiny glossy black bead eyes, a tiny simple smile. Tiny stubby fin-like arms. One small accent: a smooth copper bullet tip. Hand-sculpted high-end 3D character, physically based materials, soft studio lighting with large softbox and gentle rim light, three-quarter view, full body, centered, isolated on a transparent background, no text, no logo, no border.',
  },

  // 리볼버: 건메탈 블랙 판(그립의 마름모 체커링), 광택 블랙 글자 키, 솔질한 실버 기능키, 거울 같은 크롬 리턴
  style: {
    '--kk-board': '#111216',
    '--kk-board-image': `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath d='M0 0L12 12M12 0L0 12' stroke='%23000' stroke-opacity='.55' stroke-width='1.4'/%3E%3Cpath d='M0 1L6 7L12 1' fill='none' stroke='%23fff' stroke-opacity='.055' stroke-width='.8'/%3E%3C/svg%3E")`,
    '--kk-key': 'linear-gradient(180deg, #5a5e67 0%, #31343b 16%, #1c1e23 50%, #0c0d10 52%, #1d1f25 100%)',
    '--kk-key-fg': '#f1f3f7',
    '--kk-key-edge': 'inset 0 1px 0 rgba(255,255,255,.5), inset 0 0 0 1px rgba(196,202,214,.28), inset 0 -2px 0 #050608, 0 1px 3px rgba(0, 0, 0, 0.8)',
    '--kk-mod': 'linear-gradient(180deg, #c9cdd5 0%, #9ba0aa 48%, #7f848f 52%, #a9aeb8 100%)',
    '--kk-mod-fg': '#0e0f12',
    '--kk-mod-edge': 'inset 0 1px 0 rgba(255,255,255,.75), inset 0 -2px 0 #565a64, 0 1px 3px rgba(0, 0, 0, 0.8)',
    '--kk-ret': 'linear-gradient(180deg, #ffffff 0%, #d9dde4 40%, #a3a8b3 52%, #eef0f4 100%)',
    '--kk-ret-fg': '#0e0f12',
    '--kk-ret-edge': 'inset 0 1px 0 #ffffff, inset 0 -2px 0 #6c717c, 0 1px 3px rgba(0, 0, 0, 0.8)',
    '--kk-radius': '7px',
    '--kk-pop': '#2a2d34',
    '--kk-bar-fg': '#e6e9ef',
    '--kk-bar-div': 'rgba(230, 233, 239, 0.2)',
    '--kk-icon': '#b9bec9',
    '--kk-accent': '#d9794c',
  },
  press: '#e8a24a',
  pal: { a: '#c0673f', brass: '#ffd02e' },
  svg: {},

  fx: ({ spawn, R, kk, nudgeKey }) => {
    const side = () => (Math.random() < 0.5 ? -1 : 1);
    // 탄피 비: 판 위쪽 밖에서 x0~x1 사이로 n개가 돌면서 판 아래 밖까지 떨어진다. from~to(ms) 사이에 차례로 출발하고 end 전에 끝난다
    const rain = (n, x0, x1, from, to, end) => {
      const H = kk.offsetHeight + 40;
      for (let i = 0; i < n; i++) {
        const delay = from + ((to - from) * i) / n, a = R(-50, 50), spin = side() * R(200, 520), dx = R(-14, 14), k = R(0.85, 1.25);
        // 가로로 고르게 퍼지도록 칸을 나누되, 순서대로 내려오지 않게 칸을 건너뛴다
        const x = x0 + ((((i * 0.618) % 1) + R(0, 0.12)) % 1) * (x1 - x0);
        spawn(x, -20, { cls: 'ico', w: 10 * k, h: 21.7 * k, html: CASING }, [
          { transform: `translate(0,0) rotate(${a}deg)`, opacity: 1 },
          { transform: `translate(${dx}px,${H}px) rotate(${a + spin}deg)`, opacity: 1 },
        ], { duration: Math.min(end - delay, R(410, 500)), delay, easing: 'cubic-bezier(.35,.2,.8,.75)' });
      }
    };
    // 한 발: delay에 (x,y)가 불똥과 함께 바로 뚫리고, 구멍이 end(ms)까지 남는다
    const hit = (x, y, delay, end) => {
      const T = end - delay, at = (ms) => ms / T;
      spawn(x, y, { cls: 'ico', w: 28, h: 28, html: HOLE, style: `rotate:${R(0, 360)}deg;` }, [
        { transform: 'scale(.4)', opacity: 0, offset: 0 },
        { transform: 'scale(1.3)', opacity: 1, offset: at(16) },
        { transform: 'scale(1)', opacity: 1, offset: at(65) },
        { transform: 'scale(1)', opacity: 1, offset: 0.8 },
        { transform: 'scale(1)', opacity: 0, offset: 1 },
      ], { duration: T, delay, easing: 'linear' });
      spark(x, y, delay, 34);
    };
    const spark = (x, y, delay, size) => spawn(x, y, { cls: 'ico', w: size, h: size, html: SPARK, style: `rotate:${R(0, 90)}deg;` },
      [{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: 0.2 }, { transform: 'scale(1.25)', opacity: 0 }], { duration: 110, delay, easing: 'linear' });

    return {
      // tap3 (every key): 누른 키의 정중앙이 한 발 뚫린다. 탄피 비는 스페이스에서만 내린다
      tap3(r, prev, node) {
        const k = node && node.dataset.k;
        if (k === 'return') return; // 리턴은 send가 맡는다
        if (k === 'space') {        // 단어 뒤가 아니어도 스페이스는 항상 연사
          const step = (r.w - 36) / (SPACE.n - 1);
          for (let i = 0; i < SPACE.n; i++) {
            const x = r.x + 18 + step * i + R(-5, 5), y = r.cy + (i % 2 ? 1 : -1) * R(3, 9), t = i * SPACE.gap;
            hit(x, y, t, 545);
          }
          rain(8, 10, kk.offsetWidth - 10, 0, 130, 545);
          return;
        }
        nudgeKey(node);
        hit(r.cx, r.cy, 0, 530);
      },
      // Word: 스페이스의 탄피 비가 조금 더 이어진다
      word() { rain(5, 10, kk.offsetWidth - 10, 130, 210, 695); },
      // Send: 리볼버 장전. 실린더와 총알 6발은 같은 자리·같은 크기의 조각이라 움직임(pose)을 똑같이 준다
      send(b) {
        const L = LOAD, T = L.end, at = (ms) => ms / T, D = 150, cx = b.w / 2, cy = b.h * 0.46, X = -(cx - D / 2 - 6);
        const pose = (x, rot, k) => `translate(${x}px,0px) rotate(${rot}deg) scale(${k})`;
        const o = { duration: T, easing: 'linear' };
        // 닫히고 멈출 때까지의 공통 움직임: 한 바퀴 돌며 제자리로 → 철컥 눌림 → 사라짐
        const shut = [
          { transform: pose(X, 0, 1), opacity: 1, offset: at(L.close), easing: 'cubic-bezier(.4,0,.6,1)' },
          { transform: pose(0, 360, 1), opacity: 1, offset: at(L.lock), easing: 'ease-out' },
          { transform: pose(0, 360, 0.94), opacity: 1, offset: at(L.lock + 25), easing: 'ease-out' },
          { transform: pose(0, 360, 1), opacity: 1, offset: at(L.lock + 80) },
          { transform: pose(0, 360, 1), opacity: 1, offset: at(L.out) },
          { transform: pose(0, 360, 1), opacity: 0, offset: 1 },
        ];
        const hold = [{ opacity: 0, offset: 0 }, { opacity: 1, offset: at(L.open) }, { opacity: 1, offset: at(L.out) }, { opacity: 0, offset: 1 }];
        spawn(cx, b.h / 2, { w: b.w, h: b.h, style: 'background:rgba(0,0,0,.62);' }, hold, o);
        spawn(cx, cy + D * 0.1, { cls: 'ico', w: D * 1.2, h: D * 1.7, html: FRAME }, hold, o);
        spawn(cx, cy, { cls: 'ico', w: D, h: D, html: CYLINDER }, [
          { transform: pose(0, -60, 1), opacity: 0, offset: 0 },
          { transform: pose(0, -60, 1), opacity: 1, offset: at(L.open), easing: 'cubic-bezier(.3,0,.3,1)' },
          { transform: pose(X, 0, 1), opacity: 1, offset: at(L.opened) },
          ...shut,
        ], o);
        for (let i = 0; i < 6; i++) {
          const t = L.load + i * L.gap;
          spawn(cx, cy, { cls: 'ico', w: D, h: D, html: ROUND(i) }, [
            { transform: pose(X, 0, 1.7), opacity: 0, offset: 0 },
            { transform: pose(X, 0, 1.7), opacity: 0, offset: at(t - 45), easing: 'cubic-bezier(.5,0,1,.8)' },
            { transform: pose(X, 0, 1.45), opacity: 1, offset: at(t - 28), easing: 'linear' },
            { transform: pose(X, 0, 1), opacity: 1, offset: at(t) },
            ...shut,
          ], o);
        }
        // 철컥 잠기는 순간의 불똥
        [-1, 1].forEach((d) => spark(cx + d * D * 0.5, cy - D * 0.12, L.lock, 40));
      },
    };
  },

  // 총성: 날카로운 '탁' + 낮은 '퍽'. 연사는 위의 박자를 그대로 따르고 끝에 탄피가 '짤랑'
  sound: ({ tone, noise, jitter }) => {
    const shot = (t = 0, v = 1, p = 1) => {
      const k = jitter(p, 0.06);
      noise({ filter: 'highpass', f: 2600 * k, t, dur: 0.022, vol: 0.4 * v });
      noise({ filter: 'lowpass', f: 1700 * k, sweep: 320, t, dur: 0.075, vol: 0.6 * v });
      tone({ type: 'triangle', f: 210 * k, glide: 62, t, dur: 0.08, vol: 0.5 * v, attack: 0.001 });
    };
    const tink = (t, v = 1) => { const f = jitter(3900, 0.12); tone({ f, t, dur: 0.09, vol: 0.09 * v }); tone({ f: f * 1.52, t, dur: 0.05, vol: 0.05 * v }); };
    // 쇠가 맞물리는 '찰칵'. ms: 시작 시각, p: 음높이 배율
    const click = (ms, v, p) => {
      const t = ms / 1000, k = jitter(p, 0.04);
      noise({ f: 3200 * k, q: 2.4, t, dur: 0.02, vol: 0.6 * v });
      tone({ type: 'triangle', f: 1500 * k, glide: 900 * k, t, dur: 0.03, vol: 0.25 * v, attack: 0.001 });
    };
    const burst = ({ n, gap }, v) => { for (let i = 0; i < n; i++) shot((i * gap) / 1000, v * (i % 2 ? 0.88 : 1), 0.95); };
    return {
      letter: () => shot(0, 0.75),
      space: () => { burst(SPACE, 0.8); [0.36, 0.43, 0.49].forEach((t) => tink(t)); },
      delete: () => shot(0, 0.55, 0.8),
      mod: () => shot(0, 0.5, 1.3),
      // 장전음: 실린더 열림 '찰칵' → 총알 여섯 번 '틱' → 도는 '따르르' → '철컥'
      return: () => {
        const L = LOAD;
        click(L.open, 0.8, 0.9); click(L.opened, 0.6, 0.75);
        for (let i = 0; i < 6; i++) click(L.load + i * L.gap, 0.6, 1.25 + i * 0.05);
        for (let i = 0; i < 7; i++) click(L.close + ((L.lock - L.close - 20) * i) / 7, 0.3, 1.9);
        click(L.lock, 1, 0.7); click(L.lock + 28, 0.8, 0.5);
        tone({ f: 170, glide: 70, t: L.lock / 1000, dur: 0.12, vol: 0.5 });
        tink((L.lock + 30) / 1000, 0.8);
      },
    };
  },
});
})();
