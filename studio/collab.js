// 협업 화면(team.html, themes.html)이 함께 쓰는 것. 이 화면들은 테마 코드를 절대 불러오지 않는다.
window.Collab = (() => {
  const $ = (id) => document.getElementById(id);
  const say = (msg, bad = false) => { $('status').textContent = msg; $('status').classList.toggle('bad', bad); };
  async function call(url, method = 'GET', body) {
    let res;
    try { res = await fetch(url, { method, ...(body && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }) }); }
    catch { throw new Error('서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.'); }
    const o = await res.json().catch(() => null);
    if (!res.ok || !o) throw Object.assign(new Error(o?.message || '서버에서 답을 받지 못했어요. 잠시 뒤 다시 시도해 주세요.'), { status: res.status, data: o ?? {} });
    return o;
  }
  // 하는 동안 버튼을 막고, 실패하면 이유를 보여 준다
  async function busy(el, doing, work) {
    el.disabled = true; say(doing);
    try { await work(); } catch (e) { say(e.message, true); } finally { el.disabled = false; }
  }
  return { $, say, call, busy };
})();
