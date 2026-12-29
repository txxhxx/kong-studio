// Vercel에서 모든 요청(화면, 그림, API)보다 먼저 실행되어 접속 비밀번호를 확인한다
import { next, rewrite } from '@vercel/functions';
import { denied } from './server/auth.mjs';

export const config = { runtime: 'nodejs' };

// 링크 미리보기를 만드는 크롤러. 이름은 누구나 흉내 낼 수 있으니 공개해도 되는 og.html과 og.png만 보여 준다
const PREVIEW_BOT = /facebookexternalhit|kakaotalk-scrap|Twitterbot|Slackbot|Discordbot|LinkedInBot|TelegramBot|WhatsApp/i;

export default function middleware(request) {
  const no = denied(request.headers.get('authorization'));
  if (!no) return next();
  if (request.method === 'GET' || request.method === 'HEAD') {
    const { pathname } = new URL(request.url);
    if (pathname === '/og.png') return next();
    // 스튜디오 화면 대신 제목·설명·이미지 태그만 든 og.html(tools/build-web.mjs가 만든다)을 준다
    if (pathname === '/' && PREVIEW_BOT.test(request.headers.get('user-agent') || '')) return rewrite(new URL('/og.html', request.url));
  }
  return no;
}
