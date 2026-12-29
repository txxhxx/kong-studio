// 어떤 Claude API 키를 쓸지 정한다. 화면에서 넣은 키(이 브라우저의 쿠키)가 있으면 그것을, 없으면 서버의 ANTHROPIC_API_KEY를 쓴다.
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

export const client = (key, options) => new Anthropic({ ...(key ? { apiKey: key } : {}), ...options });

// 모델 목록을 한 번 불러 키가 통하는지 본다 (토큰을 쓰지 않는다). 'ok' | 'none' | 'bad' | 'unknown'
export async function probe(key) {
  try {
    await client(key, { maxRetries: 0, timeout: 10000 }).models.list({ limit: 1 });
    return 'ok';
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) return 'bad';
    if (!key && !process.env.ANTHROPIC_API_KEY) return 'none';
    console.error('[key]', e.name, e.status ?? '');
    return 'unknown';
  }
}
