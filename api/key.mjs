// /api/key — 화면 오른쪽 위 API 버튼이 쓴다. 키 자체는 어떤 응답에도 담지 않는다.
// GET: 연결 상태  POST { key }: 확인하고 이 브라우저에 저장  DELETE: 저장한 키 지우기
// 응답: { state: 'ok' | 'none' | 'bad' | 'unknown', mine: 화면에서 넣은 키인지 } | { message }
import { denied, foreign } from '../server/auth.mjs';
import { clearCookie, ownKey, probe, saveCookie, validKey } from '../server/key.mjs';

const json = (body, status = 200, headers = {}) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
const guard = (request) => denied(request.headers.get('authorization')) || (foreign(request) ? json({ message: '스튜디오 화면에서 보낸 요청만 받아요.' }, 403) : null);

export async function GET(request) {
  const no = guard(request);
  if (no) return no;
  const key = ownKey(request);
  return json({ state: await probe(key), mine: !!key });
}

export async function POST(request) {
  const no = guard(request);
  if (no) return no;
  let key;
  try { key = (await request.json()).key.trim(); } catch { return json({ message: '요청 형식이 맞지 않아요.' }, 400); }
  if (!validKey(key)) return json({ message: 'API 키 형식이 아니에요. sk-ant-로 시작하는 키 전체를 붙여 넣어 주세요.' }, 400);
  const state = await probe(key);
  if (state === 'bad') return json({ message: '이 키로는 연결할 수 없어요. 키가 맞는지, 삭제된 키는 아닌지 확인해 주세요.' }, 400);
  if (state !== 'ok') return json({ message: 'Claude API에 연결하지 못해 키를 확인하지 못했어요. 잠시 뒤 다시 시도해 주세요.' }, 502);
  return json({ state, mine: true }, 200, { 'Set-Cookie': saveCookie(key) });
}

export async function DELETE(request) {
  const no = guard(request);
  if (no) return no;
  return json({ state: await probe(null), mine: false }, 200, { 'Set-Cookie': clearCookie() });
}
