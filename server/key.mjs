// Claude API 키는 화면 오른쪽 위의 API 버튼에서 넣은 것(이 브라우저의 쿠키)만 쓴다.
// 사이트가 로그인 없이 열려 있으므로 서버의 환경 변수에 든 키로는 절대 대신하지 않는다.
// 스튜디오는 AI가 만든 테마 코드를 실행하므로, 키는 화면의 JS가 읽을 수 없는 HttpOnly 쿠키에만 둔다.
import Anthropic from '@anthropic-ai/sdk';

const NAME = 'kong_api_key';
const cookie = (value, age) => `${NAME}=${value}; Path=/api; Max-Age=${age}; HttpOnly; SameSite=Strict${process.env.VERCEL ? '; Secure' : ''}`;

export const validKey = (k) => typeof k === 'string' && /^[A-Za-z0-9_-]{20,300}$/.test(k);
export const saveCookie = (key) => cookie(key, 60 * 60 * 24 * 30);
export const clearCookie = () => cookie('', 0);

// 화면에서 넣은 키. 없으면 null
export function ownKey(request) {
  const hit = (request.headers.get('cookie') || '').split(/;\s*/).find((c) => c.startsWith(NAME + '='));
  const key = hit?.slice(NAME.length + 1);
  return validKey(key) ? key : null;
}

// 브라우저가 쿠키를 자동으로 붙이므로, 다른 사이트가 대신 보낸 요청을 가려낸다
export function foreign(request) {
  const site = request.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin') return true;
  return request.method === 'POST' && !/^application\/json\b/.test(request.headers.get('content-type') || '');
}

export function client(key, options) {
  if (!validKey(key)) throw new Error('API 키 없음'); // 키를 비우면 SDK가 환경 변수의 키를 찾아 쓴다
  return new Anthropic({ ...options, apiKey: key, authToken: null });
}

// 모델 목록을 한 번 불러 키가 통하는지 본다 (토큰을 쓰지 않는다). 'ok' | 'none' | 'bad' | 'unknown'
export async function probe(key) {
  if (!key) return 'none';
  try {
    await client(key, { maxRetries: 0, timeout: 10000 }).models.list({ limit: 1 });
    return 'ok';
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) return 'bad';
    console.error('[key]', e.name, e.status ?? '');
    return 'unknown';
  }
}
