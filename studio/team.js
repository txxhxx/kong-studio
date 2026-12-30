// 협업 계정 화면. 로그인 상태는 HttpOnly 쿠키에 있어 여기서는 읽을 수 없고, /api/auth에 물어본다.
{
const $ = (id) => document.getElementById(id);
const ROLE = { creator: '제작자', reviewer: '검토자', admin: '관리자' };
const say = (msg, bad = false) => { $('status').textContent = msg; $('status').classList.toggle('bad', bad); };
const show = (...ids) => { for (const id of ['v-link', 'v-out', 'v-in', 'v-admin']) $(id).hidden = !ids.includes(id); };

async function call(url, method = 'GET', body) {
  let res;
  try { res = await fetch(url, { method, ...(body && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }) }); }
  catch { throw new Error('서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.'); }
  const o = await res.json().catch(() => null);
  if (!res.ok || !o) throw new Error(o?.message || '서버에서 답을 받지 못했어요. 잠시 뒤 다시 시도해 주세요.');
  return o;
}
// 하는 동안 버튼을 막고, 실패하면 이유를 보여 준다
async function busy(el, doing, work) {
  el.disabled = true; say(doing);
  try { await work(); } catch (e) { say(e.message, true); } finally { el.disabled = false; }
}

let me = null;
async function refresh(done = '') {
  const s = await call('/api/auth');
  me = s.profile ?? null;
  if (s.state === 'off') { show(); return say(s.message); }
  if (s.state === 'out') { show('v-out'); return say(done); }
  $('me-email').textContent = s.email;
  $('me-name').textContent = me?.display_name ?? '없음'; $('me-role').textContent = me ? ROLE[me.role] : '없음';
  const boss = me?.role === 'admin';
  show('v-in', ...(boss ? ['v-admin'] : []));
  say(me ? done : '로그인했지만 협업에 참여할 권한이 없어요. 관리자에게 물어봐 주세요.', !me);
  if (boss) await list();
}

/* ---------- 로그인 ---------- */
// 메일의 보안 검사가 링크를 미리 열어 보기도 하므로, 여는 것만으로 쓰지 않고 버튼을 눌러야 로그인한다
const hash = new URLSearchParams(location.hash.slice(1)), token = hash.get('token_hash'), type = hash.get('type');
if (token) history.replaceState(null, '', location.pathname); // 주소와 방문 기록에 토큰을 남기지 않는다
$('link-go').addEventListener('click', () => busy($('link-go'), '로그인하고 있어요.', async () => {
  try { await call('/api/auth', 'POST', { token, type }); } catch (e) { await refresh(); throw e; }
  await refresh('로그인했어요.');
}));
$('v-out').addEventListener('submit', (e) => { e.preventDefault(); busy(e.submitter, '메일을 보내고 있어요.', async () => {
  await call('/api/auth', 'POST', { email: $('email').value });
  say('초대받은 주소라면 로그인 링크를 보냈어요. 몇 분이 지나도 오지 않으면 스팸함을 보거나 관리자에게 새 링크를 부탁해 주세요.');
}); });
$('logout').addEventListener('click', () => busy($('logout'), '로그아웃하고 있어요.', async () => { await call('/api/auth', 'DELETE'); $('made').hidden = true; $('made-link').value = ''; await refresh('로그아웃했어요.'); }));

/* ---------- 구성원 ---------- */
async function list() {
  const { members } = await call('/api/members');
  $('members').replaceChildren(...members.map((m) => {
    const li = document.createElement('li'), who = document.createElement('div'), small = document.createElement('small');
    who.className = 'who'; li.classList.toggle('off', !m.active);
    small.textContent = [m.email, !m.active ? '내보냄' : m.joined ? '' : '아직 로그인하지 않음'].filter(Boolean).join(' · ');
    who.append(m.display_name, small);
    li.append(who);
    if (m.id === me.id) { li.append(ROLE[m.role]); return li; }
    const role = document.createElement('select'), out = document.createElement('button');
    role.setAttribute('aria-label', `${m.display_name}의 역할`);
    role.append(...Object.entries(ROLE).map(([v, label]) => new Option(label, v, v === m.role, v === m.role)));
    role.disabled = !m.active;
    role.addEventListener('change', () => change(role, { id: m.id, role: role.value }, `${m.display_name}의 역할을 바꿨어요.`));
    out.type = 'button'; out.className = 'btn'; out.textContent = m.active ? '내보내기' : '되돌리기';
    out.setAttribute('aria-label', `${m.display_name} ${out.textContent}`);
    out.addEventListener('click', () => {
      if (m.active && !confirm(`${m.display_name}을(를) 내보낼까요? 바로 협업 테마를 볼 수 없게 돼요. 만든 테마는 남고, 나중에 되돌릴 수 있어요.`)) return;
      change(out, { id: m.id, active: !m.active }, m.active ? `${m.display_name}을(를) 내보냈어요.` : `${m.display_name}을(를) 되돌렸어요.`);
    });
    li.append(role, out);
    return li;
  }));
}
const change = (el, update, done) => busy(el, '저장하고 있어요.', async () => {
  try { await call('/api/members', 'POST', { update }); } catch (e) { await list(); throw e; }
  await list(); say(done);
});
$('invite').addEventListener('submit', (e) => { e.preventDefault(); busy(e.submitter, '링크를 만들고 있어요.', async () => {
  const r = await call('/api/members', 'POST', { invite: { email: $('in-email').value, name: $('in-name').value, role: $('in-role').value } });
  $('made-label').textContent = `${r.profile.display_name}님의 ${r.existing ? '새 로그인' : '초대'} 링크`;
  $('made-link').value = location.origin + r.link; $('made').hidden = false;
  e.target.reset(); await list();
  say(r.existing ? '이미 있는 구성원이라 역할은 그대로 두고 로그인 링크를 새로 만들었어요.' : '초대 링크를 만들었어요.');
}); });
$('copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('made-link').value); say('링크를 복사했어요.'); } catch { $('made-link').select(); say('복사하지 못했어요. 링크를 길게 눌러 직접 복사해 주세요.', true); }
});

if (token) { show('v-link'); say(''); } else refresh().catch((e) => say(e.message, true));
}
