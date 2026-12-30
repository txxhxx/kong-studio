// 격리 미리보기(studio/preview.html)의 응답 헤더. 배포판은 vercel.json에 같은 값이 있어야 한다 (headers.test.mjs가 본다).
// sandbox가 출처를 없애서 쿠키·저장소·바깥 화면에 닿지 못하고, 나머지가 네트워크를 막는다. allow-same-origin은 절대 넣지 않는다
export const PREVIEW_CSP = [
  "default-src 'none'", "script-src 'unsafe-inline' blob:", "style-src 'unsafe-inline' https://fonts.googleapis.com/css2", 'font-src https://fonts.gstatic.com',
  'img-src data: blob:', 'media-src data: blob:', 'connect-src data: blob:', "form-action 'none'", "base-uri 'none'", "frame-ancestors 'self'", 'sandbox allow-scripts',
].join('; ');
