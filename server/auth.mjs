// 접속 비밀번호 확인 (HTTP Basic). 사용자 이름은 아무 값이나 되고 비밀번호만 KONG_PASSWORD와 비교한다.
// middleware.js(배포된 사이트 전체), api/theme.mjs(생성 요청), server.mjs(로컬)가 함께 쓴다.
import { createHash, timingSafeEqual } from 'node:crypto';

const sha = (s) => createHash('sha256').update(s).digest();

// 통과하면 null, 아니면 그대로 돌려줄 Response
export function denied(authorization) {
  const text = (status, body, headers) => new Response(body, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', ...headers } });
  const password = process.env.KONG_PASSWORD;
  if (!password) return text(503, '접속 비밀번호(KONG_PASSWORD)가 설정되지 않았어요.'); // 비밀번호 없이 열리지 않게 막는다
  const [, b64] = /^Basic ([A-Za-z0-9+/=]+)$/i.exec(authorization || '') || [];
  const given = b64 ? Buffer.from(b64, 'base64').toString('utf8') : '';
  if (given.includes(':') && timingSafeEqual(sha(given.slice(given.indexOf(':') + 1)), sha(password))) return null;
  return text(401, '비밀번호가 필요해요.', { 'WWW-Authenticate': 'Basic realm="Kong Studio", charset="UTF-8"' });
}

// 브라우저가 비밀번호와 쿠키를 자동으로 붙이므로, 다른 사이트가 대신 보낸 요청을 가려낸다
export function foreign(request) {
  const site = request.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin') return true;
  return request.method === 'POST' && !/^application\/json\b/.test(request.headers.get('content-type') || '');
}
