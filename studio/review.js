// 협업 테마의 검토 칸: 바뀐 코드, 의견, 승인과 돌려보내기. 코드는 글로만 보여 주고 실행하지 않는다.
// Review.panel({ version, now, before, reviewer, act }) → <section>. now와 before는 서버가 준 버전 파일, act(action, body)는 서버에 보내는 함수
window.Review = (() => {
  const make = (tag, props = {}, ...kids) => { const el = Object.assign(document.createElement(tag), props); el.append(...kids); return el; };
  const when = (t) => new Date(t).toLocaleString('ko-KR', { dateStyle: 'medium', timeStyle: 'short' });
  const DID = { approve: '승인', reject: '돌려보냄', comment: '의견' };
  // 보이지 않거나 글의 방향을 뒤집는 글자로 코드를 숨기지 못하게 드러낸다
  const plain = (s) => s.replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u00ad\u061c\u180e\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, (c) => `⟨U+${c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')}⟩`);

  /** 줄 비교 → [[' ' | '-' | '+', 줄]] */
  function diff(was, now) {
    const a = was === '' ? [] : was.split('\n'), b = now.split('\n');
    let s = 0, e = 0;
    while (s < a.length && s < b.length && a[s] === b[s]) s++;
    while (e < a.length - s && e < b.length - s && a[a.length - 1 - e] === b[b.length - 1 - e]) e++;
    const x = a.slice(s, a.length - e), y = b.slice(s, b.length - e), n = x.length, m = y.length, mid = [];
    let i = 0, j = 0;
    if (n * m <= 4e6) { // 더 크면 바뀐 부분을 통째로 지우고 넣은 것으로 보여 준다
      const w = m + 1, t = new Uint32Array((n + 1) * w); // t[i,j]: x[i…]와 y[j…]에서 순서대로 같은 줄의 수
      for (let p = n - 1; p >= 0; p--) for (let q = m - 1; q >= 0; q--) t[p * w + q] = x[p] === y[q] ? t[(p + 1) * w + q + 1] + 1 : Math.max(t[(p + 1) * w + q], t[p * w + q + 1]);
      while (i < n && j < m) {
        if (x[i] === y[j]) { mid.push([' ', x[i++]]); j++; }
        else if (t[(i + 1) * w + j] >= t[i * w + j + 1]) mid.push(['-', x[i++]]);
        else mid.push(['+', y[j++]]);
      }
    }
    while (i < n) mid.push(['-', x[i++]]);
    while (j < m) mid.push(['+', y[j++]]);
    return [...a.slice(0, s).map((l) => [' ', l]), ...mid, ...a.slice(a.length - e).map((l) => [' ', l])];
  }

  const NEAR = 3; // 바뀐 줄 앞뒤로 보여 줄 줄 수
  function file(name, was, now) {
    const lines = diff(was, now), count = (k) => lines.filter(([x]) => x === k).length, box = make('div', { className: 'code', tabIndex: 0 });
    box.setAttribute('role', 'region'); box.setAttribute('aria-label', `${name} 바뀐 내용`);
    const row = ([k, l]) => make('div', { className: k === '+' ? 'add' : k === '-' ? 'del' : '', textContent: `${k} ${plain(l)}` });
    for (let i = 0; i < lines.length;) {
      let j = i; while (j < lines.length && (lines[j][0] === ' ') === (lines[i][0] === ' ')) j++;
      const from = i === 0 ? i : i + NEAR, to = j === lines.length ? j : j - NEAR;
      if (lines[i][0] === ' ' && to - from > 1) box.append(...lines.slice(i, from).map(row), make('details', {}, make('summary', { textContent: `같은 줄 ${to - from}개` }), ...lines.slice(from, to).map(row)), ...lines.slice(to, j).map(row));
      else box.append(...lines.slice(i, j).map(row));
      i = j;
    }
    const same = was === now;
    return make('div', { className: 'file' }, make('h3', { textContent: `${name} · ${same ? '그대로' : `+${count('+')} −${count('-')}`}` }), ...(same ? [] : [box]));
  }
  function assets(was, now) {
    const a = new Map(was.map((x) => [x.path, x.sha256])), b = new Map(now.map((x) => [x.path, x.sha256])), out = [];
    for (const [p, h] of b) if (a.get(p) !== h) out.push(`${a.has(p) ? '바뀜' : '새 파일'}: ${p}`);
    for (const p of a.keys()) if (!b.has(p)) out.push(`뺌: ${p}`);
    return make('div', { className: 'file' }, make('h3', { textContent: `에셋 · ${out.length ? `${out.length}개 바뀜` : '그대로'}` }), make('ul', {}, ...out.map((t) => make('li', { textContent: t }))));
  }

  function panel({ id, version: v, now, before, reviewer, act }) {
    const box = make('section', { className: 'review' }), body = make('textarea', { rows: 3, maxLength: 4000, id: `say-${v.number}` });
    box.setAttribute('aria-label', `v${v.number} 검토`);
    const button = (label, action, cls = '', need = true) => {
      const b = make('button', { type: 'button', className: `btn ${cls}`, textContent: label });
      b.addEventListener('click', () => { if (need && !body.value.trim()) { body.focus(); return act(null, '이유나 의견을 먼저 적어 주세요.'); } act(action, body.value, b); });
      return b;
    };
    const decide = reviewer && v.status === 'submitted';
    box.append(
      make('ul', { className: 'said' }, ...now.reviews.map((r) => make('li', { className: 'row' }, make('div', {}, make('p', { textContent: r.body || '(의견 없음)' }), make('small', { textContent: `${DID[r.decision]} · ${r.author} · ${when(r.created_at)}` }))))),
      make('p', { className: 'help', textContent: before ? `마지막으로 승인된 v${before.number}과 비교했어요.` : '앞서 승인된 버전이 없어서 전체를 새 내용으로 보여 줘요.' }),
      file(`${id}.js`, before?.code ?? '', now.code), file(`${id}.json`, before?.json ?? '', now.json), assets(before?.assets ?? [], now.assets),
      ...(decide ? [make('p', { className: 'help', textContent: '승인하면 정식 테마로 가져올 수 있어요. 미리보기의 검사 결과는 코드가 꾸며 낼 수 있으니, 위의 코드를 직접 읽고 정해 주세요.' })] : []),
      ...(decide && !v.approvable ? [make('p', { className: 'help', textContent: '자기가 만든 버전은 다른 검토자가 승인해야 해요.' })] : []),
      make('label', { htmlFor: body.id, textContent: '의견' }), body,
      make('div', { className: 'actions' }, ...(decide && v.approvable ? [button('승인하기', 'approve', 'primary', false)] : []), ...(decide ? [button('돌려보내기', 'reject')] : []), button('의견 남기기', 'comment')),
    );
    return box;
  }
  return { panel, diff };
})();
