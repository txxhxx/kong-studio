/* 상점 탭. 앱의 ShopView.swift와 같은 구성: 할인, 전체 키콩, 등급 필터, 스스로 타이핑하는 키보드 카드.
   앱과 다른 점은 가격을 누르면 고칠 수 있다는 것. 가격은 themes/prices.json에 있다.
   KKShop.mount(el, { items(), canEdit(id), onPick(id), onEdit(id) }) → { load(), show(), hide(), price(id), set(id, price) } */
(function () {
const RARITY = ['전설', '희귀', '일반'];
// 가격을 아직 정하지 않은 테마는 앱의 등급별 정가(Shared/Kong.swift의 Rarity)로 본다
const TIER = { 전설: { krw: 4400, usd: 3.99 }, 희귀: { krw: 3300, usd: 2.99 }, 일반: { krw: 2500, usd: 1.99 } };
const TILT = [5, 14, 13, 8];
const HELLO = 'ㅇㅏㄴㄴㅕㅇ ';
const LOOP = 4600;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (p, cur) => (cur === 'krw' ? `₩${p.krw.toLocaleString('ko-KR')}` : `$${p.usd.toFixed(2)}`);
// 앱의 AppStore.sale처럼 소수점 아래는 버린다
const percent = (p, cur) => (p.sale ? Math.floor(((p[cur] - p.sale[cur]) / p[cur]) * 100 + 1e-9) : 0);

function mount(el, { items, canEdit, onPick, onEdit }) {
  let prices = {}, rarity = '', cur = 'krw', boards = [], shown = false, problem = '';
  el.innerHTML = `
    <div class="shop-head"><h1>상점</h1><div class="seg" role="group" aria-label="통화"><button type="button" data-cur="krw" aria-pressed="true" aria-label="원화">₩</button><button type="button" data-cur="usd" aria-pressed="false" aria-label="달러">$</button></div></div>
    <p class="shop-msg" role="alert"></p>
    <section class="shop-sale" aria-labelledby="h-sale" hidden><div class="shop-sub"><h2 id="h-sale">할인</h2><span class="num"></span></div><ul class="shop-list"></ul></section>
    <section class="shop-all" aria-labelledby="h-all"><div class="shop-sub"><h2 id="h-all">전체 키콩</h2><span class="num"></span></div>
      <div class="shop-filter" role="group" aria-label="등급">${['', ...RARITY].map((r) => `<button type="button" data-rarity="${r}" aria-pressed="${!r}">${r || '전체'}</button>`).join('')}</div>
      <ul class="shop-list"></ul><p class="shop-empty" hidden>이 등급의 키콩은 아직 없어요.</p></section>`;
  const q = (s) => el.querySelector(s);

  const price = (t) => prices[t.id] || TIER[t.character?.rarity] || TIER.일반;

  function card(t, i) {
    const ch = t.character || {}, p = price(t), off = percent(p, cur), title = ch.label || t.name || t.id, name = ch.name || t.id;
    const now = p.free ? '무료' : money(p.sale || p, cur);
    const tag = `${off ? `<s class="num"><span class="sr-only">정가 </span>${money(p, cur)}</s>` : ''}<b class="num">${now}</b>`;
    const li = document.createElement('li');
    li.className = 'shop-card';
    li.innerHTML = `<div class="shop-kb${t.glass ? ' wall' : ''}" inert aria-hidden="true"><div></div></div>
      <img class="shop-art" alt="" style="rotate:${TILT[i % TILT.length]}deg" hidden>
      ${off ? `<span class="shop-off num">${off}%<span class="sr-only"> 할인</span></span>` : ''}
      <div class="shop-info"><div><h3>${esc(title)}</h3><p>${esc(name)} <small${ch.rarity === '전설' ? ' class="legend"' : ''}>${esc(ch.rarity || '')}</small></p></div>
      ${canEdit(t.id) ? `<button class="shop-price" type="button" data-price="${esc(t.id)}">${tag}<span>가격 설정<span class="sr-only">: ${esc(name)}</span></span></button>` : `<div class="shop-price">${tag}</div>`}</div>
      <button class="shop-open" type="button" data-open="${esc(t.id)}" aria-label="${esc(`${title}, ${name} 홈에서 써 보기`)}"></button>`;
    if (ch.art) KKLane.sticker(ch.art).then((url) => { const img = li.querySelector('.shop-art'); if (url) { img.src = url; img.hidden = false; } });
    const host = li.querySelector('.shop-kb > div');
    boards.push({ box: host.parentElement, kb: KK.mount(host, { theme: t.id, korean: true, silent: true }), i });
    return li;
  }

  /* 보이는 키보드만 소리 없이 되풀이해 친다. 이웃한 카드는 시작을 어긋나게 한다 */
  const seen = new IntersectionObserver((list) => list.forEach((e) => {
    const b = boards.find((x) => x.box === e.target);
    if (b) e.isIntersecting ? play(b) : stop(b);
  }), { root: el, threshold: 0.5 });
  function play(b) {
    if (b.wait) return;
    const loop = () => { b.kb.demo(HELLO); b.wait = setTimeout(loop, LOOP); };
    b.wait = setTimeout(loop, 300 + (b.i % 4) * 750);
  }
  function stop(b) { clearTimeout(b.wait); b.wait = 0; b.kb.stopDemo(); }
  function clear() { seen.disconnect(); boards.forEach(stop); boards = []; }

  // 성형으로 값이 바뀌었을 수 있어 열 때마다 키보드를 새로 만든다
  function render() {
    clear();
    const all = items(), sale = all.filter((t) => percent(price(t), cur) > 0);
    const rows = all.filter((t) => !rarity || t.character?.rarity === rarity);
    const sorted = [...rows.filter((t) => !price(t).free), ...rows.filter((t) => price(t).free)]; // 앱처럼 파는 것부터
    q('.shop-msg').textContent = problem;
    q('.shop-sale').hidden = !sale.length;
    q('.shop-sale .num').textContent = `${sale.length}마리`;
    q('.shop-sale .shop-list').replaceChildren(...sale.map(card));
    q('.shop-all .num').textContent = `${rows.length}마리`;
    q('.shop-all .shop-list').replaceChildren(...sorted.map(card));
    q('.shop-empty').hidden = rows.length > 0;
    boards.forEach((b) => seen.observe(b.box));
  }

  el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.open) return onPick(b.dataset.open);
    if (b.dataset.price) return onEdit(b.dataset.price);
    if (b.dataset.cur) cur = b.dataset.cur; else if (b.dataset.rarity != null) rarity = b.dataset.rarity; else return;
    b.parentElement.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    render();
  });

  return {
    async load() {
      try {
        const res = await fetch('themes/prices.json');
        if (!res.ok) throw new Error(res.status);
        prices = await res.json(); problem = '';
      } catch (e) { problem = '저장된 가격을 불러오지 못해 등급별 기본 가격을 보여 주고 있어요.'; }
      if (shown) render();
    },
    show() { shown = true; el.hidden = false; render(); },
    hide() { shown = false; clear(); el.hidden = true; el.querySelectorAll('.shop-list').forEach((x) => x.replaceChildren()); },
    price: (id) => price(KKThemes.get(id)),
    set(id, p) {
      prices[id] = p;
      if (!shown) return;
      const top = el.scrollTop;
      render();
      el.scrollTop = top;
      el.querySelector(`.shop-all [data-price="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
    },
  };
}

window.KKShop = { mount, percent };
})();
