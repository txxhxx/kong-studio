// 스튜디오가 새로 배포되면 "새 버전이 나왔어요" 창을 띄운다. 배포할 때 tools/build-web.mjs가 __BUILD__를 채우고 version.json을 만든다.
// 로컬 서버에는 version.json이 없어서 아무 일도 하지 않는다. 저절로 새로고침하지 않는다: 고치던 것이 사라질 수 있다
{
const BUILD = '__BUILD__', EVERY = 60_000;
// 격리 미리보기(출처 없는 iframe) 안에서는 네트워크도 저장소도 쓸 수 없다
if (self.origin !== 'null' && !BUILD.startsWith('__')) {
  let shown = '', asked = 0;
  const make = (tag, props, ...kids) => { const el = Object.assign(document.createElement(tag), props); el.append(...kids); return el; };
  function popup({ build, title, items }) {
    shown = build;
    document.querySelector('.update')?.remove();
    const go = make('button', { type: 'button', className: 'update-go', textContent: '새로고침' }), later = make('button', { type: 'button', textContent: '나중에' });
    const list = Array.isArray(items) ? items.slice(0, 5).map((t) => make('li', { textContent: String(t) })) : [];
    const box = make('section', { className: 'update' }, make('strong', { textContent: '스튜디오 새 버전이 나왔어요' }), ...(title ? [make('p', { textContent: String(title) })] : []), ...(list.length ? [make('ul', {}, ...list)] : []), make('div', {}, go, later));
    box.setAttribute('role', 'status'); box.setAttribute('aria-label', '스튜디오 업데이트');
    go.addEventListener('click', () => location.reload());
    later.addEventListener('click', () => box.remove()); // 같은 버전으로는 다시 묻지 않는다
    document.body.append(box);
  }
  async function check() {
    if (document.hidden || Date.now() - asked < 10_000) return;
    asked = Date.now();
    const v = await fetch('version.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    if (typeof v?.build === 'string' && v.build !== BUILD && v.build !== shown) popup(v);
  }
  const css = make('link', { rel: 'stylesheet', href: 'update.css' });
  document.head.append(css);
  setInterval(check, EVERY); document.addEventListener('visibilitychange', check); check();
}
}
