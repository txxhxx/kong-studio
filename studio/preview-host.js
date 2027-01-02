// 격리 미리보기를 여는 쪽. 믿을 수 없는 테마 코드는 이 화면에서 실행하지 않고 preview.html(sandbox iframe) 안에서만 실행한다.
// const p = KKPreviewHost.open({ title, json, code, assets: [{ path, data: ArrayBuffer }] })
// into에 요소를 주면 창을 띄우지 않고 그 안에 그린다 (work.html). state(글, 나쁨)로 상태를 받는다
// p.ready → { id, problems }: 화면이 떴거나 실행하지 못한 이유   p.test() → { issues: [{ level, msg }], rows, memory }: 자동 검사   p.close()
// 안에서 온 답은 테마 코드가 꾸며 낼 수 있다. 글로만 보여 주고, 권한이나 승인을 정하는 데 쓰지 않는다
window.KKPreviewHost = (() => {
  // 안쪽은 네트워크를 쓸 수 없어서 스튜디오 화면의 파일을 여기서 읽어 건네준다
  let shell = null;
  const text = async (url) => { const r = await fetch(url, { cache: 'no-cache' }); if (!r.ok) throw new Error('미리보기 화면을 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.'); return r.text(); };
  async function load() {
    const html = await text('./'), names = [...html.matchAll(/<script src="([\w.-]+)"><\/script>/g)].map((m) => m[1]);
    const [css, ...codes] = await Promise.all([text('keyboard.css'), ...names.map(text)]);
    return { html, css, scripts: Object.fromEntries(names.map((n, i) => [n, codes[i]])) };
  }
  const clean = (list) => (Array.isArray(list) ? list : []).slice(0, 40);
  const str = (x) => String(x).slice(0, 1000);
  const within = (promise, ms, why) => { let t; return Promise.race([promise, new Promise((_, no) => { t = setTimeout(() => no(new Error(why)), ms); })]).finally(() => clearTimeout(t)); };

  // 멈춘 코드는 같은 브라우저의 다음 미리보기까지 막는다. 탭을 닫아도 풀리지 않았다
  const STUCK = '미리보기가 응답하지 않아요. 테마 코드가 멈춘 것 같아요. 다른 미리보기도 안 열리면 브라우저를 완전히 껐다 켜 주세요.';
  let now = null;
  function open({ title, json = '', code, assets = [], into = null, state: report = null }) {
    now?.close();
    const make = (tag, props, ...kids) => { const el = Object.assign(document.createElement(tag), props); el.append(...kids); return el; };
    const state = make('p', { className: 'pv-state' }); state.setAttribute('role', 'status');
    const tell = (msg, bad = false) => { state.textContent = msg; state.classList.toggle('bad', bad); report?.(msg, bad); };
    tell('미리보기를 여는 중이에요.');
    const shut = make('button', { type: 'button', className: 'btn', textContent: '닫기' });
    const frame = make('iframe', { title: `${title} 격리 미리보기` });
    frame.setAttribute('sandbox', 'allow-scripts'); // allow-same-origin을 넣으면 격리가 풀린다
    frame.referrerPolicy = 'no-referrer';
    const dlg = into ? frame : make('dialog', { className: 'pv' }, make('div', { className: 'pv-head' }, make('div', {}, make('h2', { textContent: title }), state), shut), frame);
    if (!into) dlg.setAttribute('aria-label', `${title} 미리보기`);
    const close = () => (into ? dlg.dispatchEvent(new Event('close')) : dlg.close());
    const waits = {}; // 기다리는 답의 종류 → 받는 함수
    const answer = (type) => new Promise((ok) => { waits[type] = ok; });
    const hear = (e) => { if (e.source === frame.contentWindow && typeof e.data?.type === 'string' && Object.hasOwn(waits, e.data.type)) waits[e.data.type](e.data); };
    addEventListener('message', hear);
    const closed = new Promise((_, no) => dlg.addEventListener('close', () => { removeEventListener('message', hear); dlg.remove(); if (now === me) now = null; no(new Error('미리보기를 닫았어요.')); }, { once: true }));
    closed.catch(() => {});
    shut.addEventListener('click', close);

    const hello = answer('hello'), shown = Promise.race([answer('ready').then((m) => ({ id: str(m.id), problems: [] })), answer('broken').then((m) => ({ id: m.id == null ? null : str(m.id), problems: clean(m.problems).map(str) }))]);
    async function start() {
      shell ??= load().catch((e) => { shell = null; throw e; });
      const files = await shell; await hello;
      frame.contentWindow.postMessage({ type: 'load', ...files, json, code, assets }, '*'); // 출처가 없는 창이라 '*'로만 보낼 수 있다. 비밀은 담지 않는다
      return shown;
    }
    const me = {
      ready: Promise.race([within(start(), 30000, STUCK), closed]).then((r) => {
        tell(r.problems.length ? `실행하지 못했어요: ${r.problems.join(' / ')}` : '격리해서 실행 중이에요. 이 안에서 비밀번호나 키를 물으면 넣지 마세요.', r.problems.length > 0);
        if (!r.problems.length && !into) frame.focus(); // 작업 화면에서는 값을 고치던 칸의 초점을 뺏지 않는다
        return r;
      }, (e) => { if (now === me) tell(e.message, true); throw e; }),
      test() {
        const row = (r) => ({ label: str(r?.label), basis: str(r?.basis ?? r?.lim ?? ''), val: str(r?.val ?? ''), kind: str(r?.kind ?? ''), st: ['ok', 'warn', 'bad'].includes(r?.st) ? r.st : 'none', bytes: Number.isFinite(r?.bytes) ? r.bytes : null }), num = (x) => (Number.isFinite(x) ? x : null);
        const result = answer('result').then((m) => ({
          issues: clean(m.issues).map((i) => ({ level: ['bad', 'warn'].includes(i?.level) ? i.level : 'warn', msg: str(i?.msg) })), rows: clean(m.rows).map(row),
          memory: { rows: clean(m.memory?.rows).map(row), total: num(m.memory?.total), limit: num(m.memory?.limit) },
        }));
        frame.contentWindow.postMessage({ type: 'test' }, '*');
        return Promise.race([within(result, 90000, STUCK), closed]);
      },
      close,
    };
    me.ready.catch(() => {});
    now = me;
    frame.src = 'preview.html';
    (into ?? document.body).append(dlg); if (!into) dlg.showModal();
    return me;
  }
  return { open };
})();
