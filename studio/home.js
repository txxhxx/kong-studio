/* 홈의 마스코트 줄. 앱의 HomeView.swift `KongLane`과 같은 규칙: 양 끝 없이 돌고,
   가운데에서 한 칸 멀어지는 동안 부드럽게 작아지며, 그 바깥은 간격이 좁아진다.
   KKLane.mount(el, { onChange(id) }) → { set(items, id), show(id), step(n), hop() } */
(function () {
const STEP = 176, SIDE = 0.62, OUTER = 0.74;
const wrap = (a, b) => a - b * Math.floor(a / b);

/* 앱의 스티커(Tools/make-sticker.swift)처럼 마스코트 둘레에 홀로그램 테두리를 두른다 */
const cache = new Map();
function sticker(src) {
  if (!cache.has(src)) cache.set(src, new Promise((res) => {
    const img = new Image();
    img.onload = () => {
      try { res(draw(img)); } catch (e) { res(src); }
    };
    img.onerror = () => res('');
    img.src = src;
  }));
  return cache.get(src);
}
// 일부 원본 그림은 맨 가장자리 열에 찌꺼기 픽셀이 있어 잘라 낸다
function trimmed(img) {
  const e = 4, c = Object.assign(document.createElement('canvas'), { width: img.naturalWidth - e * 2, height: img.naturalHeight - e * 2 });
  c.getContext('2d').drawImage(img, -e, -e);
  return c;
}
function draw(source) {
  const img = trimmed(source);
  const s = 520 / Math.max(img.width, img.height);
  const w = Math.round(img.width * s), h = Math.round(img.height * s), edge = 16, pad = edge + 6;
  const make = () => Object.assign(document.createElement('canvas'), { width: w + pad * 2, height: h + pad * 2 });
  // 둘레: 그림을 원 모양으로 여러 번 찍어 넓힌 실루엣
  const spread = (radius) => {
    const c = make(), g = c.getContext('2d');
    for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2; g.drawImage(img, pad + Math.cos(a) * radius, pad + Math.sin(a) * radius, w, h); }
    g.drawImage(img, pad, pad, w, h);
    return c;
  };
  const holo = spread(edge), g = holo.getContext('2d');
  g.globalCompositeOperation = 'source-in';
  const conic = g.createConicGradient(0, holo.width / 2, holo.height / 2);
  const hues = ['#ff9ec4', '#ffe38a', '#a8f58c', '#8ae6ff', '#b9a4ff', '#ff9ec4', '#ffe38a', '#a8f58c', '#8ae6ff', '#b9a4ff', '#ff9ec4'];
  hues.forEach((color, i) => conic.addColorStop(i / (hues.length - 1), color));
  g.fillStyle = conic; g.fillRect(0, 0, holo.width, holo.height);
  g.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 900; i++) { // 반짝이 알갱이
    const x = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1, y = Math.abs(Math.sin(i * 78.233) * 43758.5453) % 1;
    g.fillStyle = i % 3 ? '#ffffffb0' : '#ffffff';
    g.fillRect(x * holo.width, y * holo.height, i % 7 ? 2 : 3.5, i % 7 ? 2 : 3.5);
  }
  g.globalCompositeOperation = 'source-over';
  const rim = spread(5), rg = rim.getContext('2d');
  rg.globalCompositeOperation = 'source-in'; rg.fillStyle = '#ffffffd9'; rg.fillRect(0, 0, rim.width, rim.height);
  g.drawImage(rim, 0, 0);
  g.drawImage(img, pad, pad, w, h);
  return holo.toDataURL('image/png');
}

function mount(el, { onChange }) {
  let items = [], figs = [], pos = 0, target = 0, raf = 0, last = 0, current = '', drag = null;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const track = document.createElement('div');
  track.className = 'lane-track';
  el.prepend(track);

  const index = () => wrap(Math.round(target), items.length);
  function layout() {
    const n = items.length;
    if (!n) return;
    const art = Math.max(90, Math.min(STEP, el.clientHeight));
    figs.forEach((f, i) => {
      let d = wrap(i - pos + n / 2, n) - n / 2;
      const a = Math.abs(d), near = Math.min(a, 1), t = near * near * (3 - 2 * near);
      // 한 칸까지는 STEP, 그 바깥은 좁은 간격
      const x = Math.sign(d) * (near * (art === STEP ? STEP : art * 0.9 + 8) + Math.max(a - 1, 0) * art * OUTER);
      f.style.width = f.style.height = `${art}px`;
      f.style.transform = `translate(-50%,-50%) translateX(${x}px) scale(${1 - (1 - SIDE) * t})`;
      f.style.visibility = a > 2.5 ? 'hidden' : '';
      f.style.zIndex = a < 0.5 ? 1 : 0;
    });
  }
  function tick(now) {
    const dt = Math.min((now - last) / 1000 || 0.016, 0.05); last = now;
    pos = still.matches ? target : target + (pos - target) * Math.exp(-dt * 9);
    if (Math.abs(target - pos) < 0.001) pos = target;
    layout();
    raf = pos === target ? 0 : requestAnimationFrame(tick);
  }
  const run = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  function settle(next) {
    target = Math.round(next);
    run();
    const id = items[index()]?.id;
    if (id && id !== current) { current = id; onChange(id); }
  }

  el.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    drag = { x: e.clientX, pos, moved: 0 };
    el.setPointerCapture(e.pointerId);
  });
  el.addEventListener('pointermove', (e) => {
    if (!drag) return;
    drag.moved = e.clientX - drag.x;
    pos = target = drag.pos - drag.moved / STEP;
    layout();
  });
  const up = (e) => {
    if (!drag) return;
    const { moved, pos: from } = drag;
    drag = null;
    if (Math.abs(moved) > 6) { // 조금만 밀어도 다음 칸으로
      const steps = -moved / STEP;
      return settle(from + (Math.round(steps) || Math.sign(steps) * (Math.abs(moved) > 30 ? 1 : 0)));
    }
    // 옆의 작은 마스코트를 누르면 그쪽으로 간다
    const box = el.getBoundingClientRect(), dx = e.clientX - box.left - box.width / 2;
    settle(from + (Math.abs(dx) < STEP / 2 ? 0 : Math.sign(dx) * (1 + Math.max(0, Math.round((Math.abs(dx) - STEP) / (STEP * OUTER))))));
  };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  new ResizeObserver(layout).observe(el);

  return {
    set(next, id) {
      items = next; current = id;
      track.replaceChildren();
      figs = items.map((t) => {
        const img = document.createElement('img');
        img.alt = ''; img.draggable = false;
        const src = t.character?.art;
        if (src) sticker(src).then((url) => { if (url) img.src = url; else img.style.visibility = 'hidden'; });
        const f = document.createElement('div');
        f.className = 'fig';
        f.appendChild(img);
        track.appendChild(f);
        return f;
      });
      pos = target = Math.max(0, items.findIndex((t) => t.id === id));
      layout();
    },
    // 바깥(테마 목록)에서 고른 테마를 가운데로: 가까운 쪽으로 돈다
    show(id) {
      const i = items.findIndex((t) => t.id === id);
      if (i < 0 || id === current) return;
      current = id;
      target += wrap(i - index() + items.length / 2, items.length) - items.length / 2;
      target = Math.round(target);
      run();
    },
    step: (n) => settle(target + n),
    get resting() { return !raf && !drag; }, // 미끄러지지 않고 멈춰 있는지
    hop() {
      const img = figs[index()]?.firstChild;
      if (img && !still.matches) img.animate([{ transform: 'none' }, { transform: 'translateY(-12px) rotate(-6deg) scale(1.08)' }, { transform: 'rotate(3deg) scale(.98)' }, { transform: 'none' }], { duration: 530, easing: 'ease-in-out' });
    },
    index,
  };
}

window.KKLane = { mount, sticker };
})();
